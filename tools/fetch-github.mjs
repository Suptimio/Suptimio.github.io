import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { profile } from "../content/profile.js";

const LOGIN = process.argv[2] || process.env.GH_LOGIN || profile.github?.login;
if (!LOGIN || !/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(LOGIN)) {
  console.error("Kein gültiger GitHub-Login (content/profile.js → github.login).");
  process.exit(1);
}
const TOKEN = process.env.GITHUB_TOKEN || "";
const API = "https://api.github.com";
const DAYS = 371;
const MAX_PAGES = 10;
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "github.json");

async function gh(path) {
  const response = await fetch(API + path, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "portfolio-activity-snapshot",
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (response.status === 409) return [];
  if (!response.ok) throw new Error(`GitHub ${response.status} für ${path}`);
  return response.json();
}

async function paged(path) {
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const sep = path.includes("?") ? "&" : "?";
    const items = await gh(`${path}${sep}per_page=100&page=${page}`);
    if (!Array.isArray(items)) break;
    all.push(...items);
    if (items.length < 100) break;
  }
  return all;
}

const firstLine = (text, max = 96) => {
  const line = String(text ?? "").split("\n")[0].trim();
  return line.length > max ? `${line.slice(0, max - 1)}…` : line;
};

async function main() {
  const since = new Date(Date.now() - DAYS * 864e5).toISOString();
  const user = await gh(`/users/${encodeURIComponent(LOGIN)}`);
  const repos = (await paged(`/users/${encodeURIComponent(LOGIN)}/repos?type=owner&sort=pushed`)).filter(
    (repo) => !repo.fork && !repo.private && !repo.archived,
  );

  const days = {};
  const recent = [];
  const languages = {};

  for (const repo of repos) {
    const [commits, langs] = await Promise.all([
      paged(`/repos/${repo.full_name}/commits?author=${encodeURIComponent(LOGIN)}&since=${since}`),
      gh(`/repos/${repo.full_name}/languages`),
    ]);
    for (const commit of commits) {
      const date = commit.commit?.author?.date;
      if (!date) continue;
      const day = date.slice(0, 10);
      days[day] = (days[day] || 0) + 1;
      recent.push({
        repo: repo.name,
        message: firstLine(commit.commit.message),
        date,
        url: `https://github.com/${repo.full_name}/commit/${commit.sha}`,
      });
    }
    for (const [name, bytes] of Object.entries(langs || {})) {
      languages[name] = (languages[name] || 0) + bytes;
    }
  }

  const events = (await gh(`/users/${encodeURIComponent(LOGIN)}/events/public?per_page=100`))
    .filter((event) => event && event.repo && event.created_at)
    .slice(0, 30)
    .map((event) => ({ type: event.type, repo: event.repo.name, date: event.created_at }));

  recent.sort((a, b) => b.date.localeCompare(a.date));

  const snapshot = {
    schema: 1,
    login: user.login,
    generatedAt: new Date().toISOString(),
    profile: {
      publicRepos: user.public_repos,
      followers: user.followers,
      createdAt: user.created_at,
      url: `https://github.com/${user.login}`,
    },
    days,
    languages: Object.entries(languages)
      .map(([name, bytes]) => ({ name, bytes }))
      .sort((a, b) => b.bytes - a.bytes),
    repos: repos.slice(0, 12).map((repo) => ({
      name: repo.name,
      description: firstLine(repo.description, 140),
      language: repo.language,
      stars: repo.stargazers_count,
      pushedAt: repo.pushed_at,
      url: repo.html_url,
    })),
    recent: recent.slice(0, 8),
    events,
  };

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, `${JSON.stringify(snapshot, null, 2)}\n`);
  const total = Object.values(days).reduce((a, b) => a + b, 0);
  console.log(
    `github.json: ${repos.length} Repos, ${total} Commits an ${Object.keys(days).length} Tagen, ${events.length} Events`,
  );
}

main().catch((error) => {
  console.error(`Snapshot fehlgeschlagen: ${error.message}`);
  process.exitCode = process.env.CI ? 0 : 1;
});
