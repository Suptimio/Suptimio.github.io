// Sekunden seit dem 1. Januar 1970
export default function clock(el) {
  const show = () => { el.textContent = Math.floor(Date.now() / 1000); };
  show();
  setInterval(show, 1000);
  el.parentElement.hidden = false;
}
