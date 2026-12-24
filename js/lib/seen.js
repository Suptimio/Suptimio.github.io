// Ruft run einmal auf, sobald das Element gut zu sehen ist.
export function whenSeen(element, run) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    run();
  }, { rootMargin: "-25% 0px" });
  observer.observe(element);
}
export const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });
