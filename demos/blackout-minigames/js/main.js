/*
  BLACKOUT – Demo
  ===============
  Diese Datei steuert nur die Navigation:
  - Menü mit den 5 Minigames anzeigen
  - ein Minigame starten
  - nach dem Lösen den "Geschafft"-Bildschirm zeigen

  Die Minigames selbst stehen in js/games/.
  Jedes Minigame ist ein Objekt in der Liste GAMES mit:
    name   – Anzeigename
    start  – Funktion(area, onSolved), zeichnet das Spiel in "area"
             und ruft onSolved() auf, sobald alles gelöst ist
*/

// Die HTML-Elemente, die wir öfter brauchen
const menuScreen = document.getElementById('menu-screen');
const gameScreen = document.getElementById('game-screen');
const menuCards = document.getElementById('menu-cards');
const gameArea = document.getElementById('game-area');
const topbarTitle = document.getElementById('topbar-title');
const restartButton = document.getElementById('restart-button');
const backButton = document.getElementById('back-button');

// Welches Minigame gerade läuft (null = keins)
let currentGame = null;


// ---------- Menü ----------

function showMenu() {
  currentGame = null;
  gameArea.innerHTML = '';

  topbarTitle.textContent = 'Minigame-Auswahl';
  restartButton.classList.add('hidden');
  backButton.classList.add('hidden');

  gameScreen.classList.add('hidden');
  menuScreen.classList.remove('hidden');
}

function buildMenuCards() {
  menuCards.innerHTML = '';

  for (const game of GAMES) {
    const card = document.createElement('button');
    card.className = 'menu-card';
    card.innerHTML = `
      <span class="menu-card-name">${game.name}</span>
      <span class="menu-card-play">▸ Play</span>
    `;
    card.addEventListener('click', function () {
      startGame(game);
    });
    menuCards.appendChild(card);
  }
}


// ---------- Minigame ----------

function startGame(game) {
  currentGame = game;

  topbarTitle.textContent = 'Minigame · ' + game.name;
  restartButton.classList.remove('hidden');
  backButton.classList.remove('hidden');

  menuScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');

  gameArea.innerHTML = '';
  game.start(gameArea, function () {
    showSolved(game);
  });
}

function showSolved(game) {
  gameArea.innerHTML = `
    <div class="solved">
      <p class="kicker">// CHALLENGE STATUS: GELÖST</p>
      <h2 class="solved-title">${game.name} geschafft!</h2>
      <div class="solved-buttons">
        <button class="button" id="again-button">↺ Nochmal spielen</button>
        <button class="button" id="menu-button">◂ Zur Auswahl</button>
      </div>
    </div>
  `;
  document.getElementById('again-button').addEventListener('click', function () {
    startGame(game);
  });
  document.getElementById('menu-button').addEventListener('click', showMenu);
}


// ---------- Buttons oben rechts ----------

restartButton.addEventListener('click', function () {
  if (currentGame) {
    startGame(currentGame);
  }
});

backButton.addEventListener('click', showMenu);


// ---------- Start ----------

buildMenuCards();
showMenu();
