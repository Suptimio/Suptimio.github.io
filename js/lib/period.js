// "2026-08" wird zu "08/2026", "2015" bleibt "2015".
export const month = (date) => date.split("-").reverse().join("/");
export const period = ({ from, to }) => (to ? `${month(from)} bis ${month(to)}` : `seit ${month(from)}`);
