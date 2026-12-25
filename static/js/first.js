// Without this script the page shows Huntu turned on, as a picture.
document.documentElement.classList.add("js");
if (!new URLSearchParams(location.search).has("on")) document.documentElement.classList.remove("on");
// The reader's system, so that the page offers what runs on it. It is read
// from what the browser says of itself, and goes nowhere. An unknown one, and
// a browser without scripts, get the page for a Mac.
const system = (() => {
  const says = navigator.userAgent;
  if (/Android/.test(says)) return "android";
  // An iPad says that it is a Mac, but no Mac has a touch screen.
  if (/iPhone|iPad|iPod/.test(says) || (/Macintosh/.test(says) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Windows/.test(says)) return "windows";
  if (/Linux|X11/.test(says) && !/CrOS/.test(says)) return "linux";
  return "mac";
})();
document.documentElement.dataset.os = document.documentElement.dataset.pick = system;
// The five runes of faldr as strokes, since not every system has them.
const FALDR = [
  "M3 0V16M3 7L9 1M3 11L9.5 4.5",
  "M5 0V16M1.5 10L8.5 6",
  "M3 16V0L8.5 5",
  "M5 16V0M0.5 5L5 0L9.5 5",
  "M2.5 16V0L8 3.5L2.5 8L8.5 16",
];
