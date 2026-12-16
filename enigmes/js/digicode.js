// Énigme « Digicode de la capsule » (enigmes/interface-digicode.html).
// Taper le code sur le clavier : les tubes Nixie l'affichent, le pêne recule si c'est le bon.
import { $, plusTard, dessiner, demarrerEnigme, terminer, secouer, son } from "./commun.js";

/* =========================================================
   CONFIGURATION
   code        : le bon code (sa longueur = nombre de tubes)
   maxErrors   : erreurs avant blocage du clavier (0 = jamais bloqué)
   lockSeconds : durée du blocage
   ========================================================= */
const CONFIG = {
  taskId: "digicode-capsule",
  code: "418",
  maxErrors: 3,
  lockSeconds: 10,
};
demarrerEnigme(CONFIG.taskId);

// Points d'un hexagone (têtes de boulons)
function hex(cx, cy, r) {
  const points = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i;
    points.push((cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1));
  }
  return points.join(" ");
}
// Hasard répétable (les coulures sont toujours les mêmes)
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- Décor ---------- */
// boulons sur le bord de l'écoutille
for (let i = -12; i <= 12; i++) {
  const a = i * Math.PI / 60, x = -500 + 586 * Math.cos(a), y = 340 + 586 * Math.sin(a);
  dessiner("rimBolts", `
    <polygon points="${hex(x, y, 6)}" fill="#262d24"/>
    <circle cx="${x - 1}" cy="${y - 1}" r="2" fill="#6d7a67"/>`);
}
// boulons du boîtier + coulures sous ceux du haut
[[516, 88], [894, 88], [516, 576], [894, 576]].forEach(([x, y]) => {
  dessiner("boxBolts", `
    <polygon points="${hex(x, y, 7)}" fill="#2a3028"/>
    <circle cx="${x - 1}" cy="${y - 1}" r="2.5" fill="#7c8878"/>`);
  if (y < 100) dessiner("streaks", `<rect x="${x - 2}" y="${y + 8}" width="4" height="${40 + rnd() * 50}" fill="url(#streak)"/>`);
});

/* ---------- Tubes Nixie ---------- */
const L = CONFIG.code.length;
const tubeW = Math.min(76, 250 / L - 8);
const nixieDigits = [];
for (let i = 0; i < L; i++) {
  const cx = 705 + (i - (L - 1) / 2) * (tubeW + 10);
  const verre = `x="${cx - tubeW / 2}" y="142" width="${tubeW}" height="96" rx="${tubeW / 2.6}"`;
  // chiffres fantômes empilés (cathodes éteintes)
  const fantomes = [...Array(10).keys()].map((d) =>
    `<text x="${cx}" y="212" text-anchor="middle" font-size="62" fill="none" stroke="#6a5440" stroke-width="1" opacity=".22">${d}</text>`).join("");
  const tube = dessiner("nixies", `
    <g>
      <rect ${verre} fill="#14110e"/>
      ${fantomes}
      <text class="allume" x="${cx}" y="212" text-anchor="middle" font-size="62" fill="none" stroke="#ffb04a" stroke-width="2.6" filter="url(#nixieGlow)"></text>
      <rect ${verre} fill="url(#mesh)"/>
      <rect ${verre} fill="url(#tubeGlass)"/>
      <rect x="${cx - tubeW / 2 + 6}" y="148" width="5" height="70" rx="2.5" fill="#fff" opacity=".12"/>
    </g>`);
  nixieDigits.push(tube.querySelector(".allume"));
}

/* ---------- Voyants ---------- */
// Dessine un voyant dans le groupe g ; renvoie une fonction allumer(true / false)
function makeLamp(g, color, label) {
  dessiner(g, `
    <circle class="halo" r="26" fill="${color}" opacity="0" filter="url(#glow)"/>
    <circle r="19" fill="url(#chrome)"/>
    <circle class="lentille" r="13" fill="#1c1512"/>
    <circle cx="-4" cy="-4" r="4" fill="#fff" opacity=".3"/>
    <text x="0" y="38" text-anchor="middle" font-weight="bold" font-size="10" fill="#d9dccf" letter-spacing="1">${label}</text>`);
  const halo = g.querySelector(".halo"), lentille = g.querySelector(".lentille");
  return (on) => { lentille.setAttribute("fill", on ? color : "#1c1512"); halo.setAttribute("opacity", on ? .6 : 0); };
}
const setRed = makeLamp($("lampRed"), "#ff3a22", "ЗАКРЫТО");
const setGreen = makeLamp($("lampGreen"), "#7ddc5a", "ОТКРЫТО");

/* ---------- Clavier ---------- */
const KEYS = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["СБР", "0", "ВВОД"]];
const keyEls = {};
KEYS.forEach((row, r) => row.forEach((k, c) => {
  const x = 615 + c * 90, y = 365 + r * 66;
  const special = k.length > 1;
  const capuchon = k === "СБР" ? "url(#capRed)" : k === "ВВОД" ? "url(#capGreen)" : "url(#cap)";
  const g = dessiner("keypad", `
    <g class="key">
      <circle cx="${x + 2}" cy="${y + 4}" r="29" fill="#000" opacity=".55" filter="url(#soft)"/>
      <circle cx="${x}" cy="${y}" r="29" fill="url(#chrome)"/>
      <circle class="cap" cx="${x}" cy="${y}" r="23" fill="${capuchon}"/>
      <ellipse cx="${x - 7}" cy="${y - 9}" rx="8" ry="4" fill="#fff" opacity=".12" transform="rotate(-25 ${x - 7} ${y - 9})"/>
      <text x="${x}" y="${y + (special ? 4 : 8)}" text-anchor="middle" font-weight="bold" font-size="${special ? 11 : 22}" fill="#e9e3d0" pointer-events="none">${k}</text>
    </g>`);
  const key = k === "СБР" ? "C" : k === "ВВОД" ? "E" : k;
  keyEls[key] = g;
  g.addEventListener("pointerdown", () => { g.classList.add("down"); press(key); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => g.addEventListener(ev, () => g.classList.remove("down")));
}));
document.addEventListener("keydown", (e) => {
  let k = null;
  if (/^[0-9]$/.test(e.key)) k = e.key;
  else if (e.key === "Enter") k = "E";
  else if (e.key === "Backspace" || e.key === "Escape" || e.key === "Delete") k = "C";
  if (!k) return;
  keyEls[k].classList.add("down"); plusTard(120, () => keyEls[k].classList.remove("down"));
  press(k);
});

/* ---------- Logique ---------- */
const wrap = $("wrap");
let entry = "", errors = 0, busy = false, solved = false, lockedUntil = 0;

function showDigits(s) { nixieDigits.forEach((t, i) => t.textContent = s[i] ?? ""); }

function press(k) {
  son.demarrer();
  if (solved || busy) return;
  if (Date.now() < lockedUntil) { buzz(.15); return; }
  if (k === "C") { entry = ""; beep(700, .06); showDigits(entry); return; }
  if (k === "E") { check(); return; }
  if (entry.length >= L) { buzz(.1); return; }
  entry += k; beep(1100, .05); showDigits(entry);
  if (entry.length === L) plusTard(350, check); // validation automatique quand tous les tubes sont remplis
}

function check() {
  if (busy || solved) return;
  if (entry.length < L) { buzz(.2); return; }
  busy = true;
  if (entry === CONFIG.code) return unlock();
  // mauvais code : les chiffres clignotent avec le voyant rouge
  errors++;
  buzz(.6);
  secouer(1500);
  let n = 0;
  const blink = setInterval(() => {
    n++; showDigits(n % 2 ? "" : entry); setRed(n % 2 === 0);
    if (n >= 6) {
      clearInterval(blink); entry = ""; showDigits(""); setRed(true); busy = false;
      if (CONFIG.maxErrors && errors >= CONFIG.maxErrors) lockout();
    }
  }, 150);
}

// Trop d'erreurs : clavier bloqué, voyant rouge qui clignote
function lockout() {
  errors = 0;
  lockedUntil = Date.now() + CONFIG.lockSeconds * 1000;
  alarm();
  const t = setInterval(() => {
    setRed(Math.floor(Date.now() / 250) % 2 === 0);
    if (Date.now() >= lockedUntil) { clearInterval(t); setRed(true); }
  }, 80);
}

function unlock() {
  solved = true;
  relay();
  plusTard(250, () => { setRed(false); setGreen(true); });
  // le pêne recule
  const bolt = $("bolt"), start = performance.now();
  plusTard(450, () => {
    clunk(); hiss();
    (function anim(now) {
      const k = Math.min(1, (now - start - 450) / 700);
      if (k > 0) bolt.setAttribute("transform", `translate(${(1 - Math.pow(1 - k, 3)) * 70} 0)`);
      if (k < 1) return requestAnimationFrame(anim);
      $("boltState").textContent = "ОТКРЫТ"; $("boltState").setAttribute("fill", "#8fe06a");
      wrap.classList.add("done", "locked");
      terminer();
    })(performance.now());
  });
}

setRed(true); setGreen(false); showDigits("");

/* ---------- Sons (Tone.js, voir js/commun.js) ---------- */
// Touche mécanique + bip
function beep(frequence, duree) {
  son.bruit({ frequence: 3000, duree: .02, volume: .4 });
  son.note({ forme: "square", frequence, duree, volume: .06 });
}
// Bourdonnement d'erreur
function buzz(duree) {
  son.note({ forme: "sawtooth", frequence: 140, duree, volume: .12 });
  son.note({ forme: "sawtooth", frequence: 147, duree, volume: .1 });
}
// Relais qui claque deux fois
function relay() {
  son.bruit({ frequence: 1800, duree: .04, volume: .8 });
  son.bruit({ frequence: 1800, duree: .04, volume: .6, dans: .12 });
}
function clunk() {
  son.note({ frequence: 90, vers: 35, duree: .45, volume: .55 });
  son.bruit({ frequence: 900, duree: .12, volume: .7 });
}
const hiss = () => son.bruit({ filtre: "highpass", frequence: 4000, duree: 1.4, volume: .18, dans: .1 });
// Alarme : six bips alternés
function alarm() {
  for (let k = 0; k < 6; k++) son.note({ forme: "square", frequence: k % 2 ? 620 : 880, duree: .22, volume: .08, dans: k * .25 });
}
