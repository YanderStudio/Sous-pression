// Énigme « Casier du chef mécanicien » (enigmes/interface-casier.html).
// Trouver la combinaison du cadenas à molettes, tirer sur l'anse : le casier s'ouvre sur un cric.
import { $, plusTard, dessiner, REDUIT, demarrerEnigme, terminer, dire, son } from "./commun.js";

/* =========================================================
   CONFIGURATION
   taskId : identifiant envoyé au jeu
   code   : combinaison du cadenas (le nombre de molettes suit sa longueur)
   item   : objet obtenu à l'ouverture
   ========================================================= */
const CONFIG = {
  taskId: "casier-chef",
  code: "0347",
  item: "cric",
};
demarrerEnigme(CONFIG.taskId);

const mod10 = (n) => ((n % 10) + 10) % 10;

/* ---------- Validation (pure) ---------- */
function isRight(entered, code) { return entered === code; }

/* ---------- Décor ---------- */
// coulures de rouille
[[60, 200, 90], [884, 300, 130], [910, 52, 70], [70, 470, 110]].forEach(([x, y, h]) =>
  dessiner("welds", `<path d="M${x} ${y} q2 ${h / 2} -1 ${h}" stroke="url(#rust)" stroke-width="5" fill="none"/>`));

// bosses et éclats de peinture sur la porte
[[230, 120, 40, 18], [610, 300, 50, 26], [520, 470, 34, 20], [180, 560, 28, 14]].forEach(([x, y, rx, ry]) => dessiner("doorDents", `
  <ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#000" opacity=".28" filter="url(#soft)"/>
  <ellipse cx="${x - 4}" cy="${y - 5}" rx="${rx * .7}" ry="${ry * .5}" fill="#9aa596" opacity=".14" filter="url(#soft)"/>`));
[[470, 210], [640, 160], [130, 300], [700, 600], [460, 560], [610, 420]].forEach(([x, y], i) =>
  dessiner("doorDents", `<path d="M${x} ${y} l${6 + i} -3 l4 5 l-3 6 l-8 1 z" fill="#a7ad9c" opacity=".45"/>`));
[[120, 90], [740, 90], [120, 640], [740, 640]].forEach(([x, y]) => dessiner("doorDents", `
  <circle cx="${x}" cy="${y}" r="4" fill="#2a312a"/>
  <circle cx="${x - 1}" cy="${y - 1}" r="1.6" fill="#7d897a"/>`));

// fentes d'aération
for (let i = 0; i < 6; i++) {
  const y = 92 + i * 18;
  dessiner("vents", `
    <rect x="150" y="${y}" width="300" height="9" rx="4" fill="#0d100d"/>
    <rect x="150" y="${y + 9}" width="300" height="3" rx="1.5" fill="#6d7b6e" opacity=".6"/>`);
}

// journal de bord : lignes réglées + entrées
const LOG = [["23:00", "prise de quart — Lenkov"], ["00:30", "pression normale"], ["01:15", "diesel n° 2 vérifié"],
             ["02:20", "charge des batteries"], ["03:40", "plongée, tout est normal"]];
LOG.forEach(([heure, texte], i) => {
  const y = 82 + i * 36;
  dessiner("logLines", `
    <line x1="10" y1="${y + 6}" x2="280" y2="${y + 6}" stroke="#9fb0bd" stroke-width=".8"/>
    <text x="16" y="${y}" class="manuscrit" font-size="14" fill="#1f2a55">${heure}</text>
    <text x="70" y="${y}" class="manuscrit" font-size="13.5" fill="#1f2a55">${texte}</text>`);
});

// filetage de l'anse
for (let y = 406; y < 456; y += 6) dessiner("thread", `<line x1="546" y1="${y}" x2="574" y2="${y + 3}" stroke="#3a3b37" stroke-width="1.5"/>`);

/* ---------- Cadenas & molettes ---------- */
const N = CONFIG.code.length, PX = 795, STEP = 80, CY = 440, RAD = 70;
const bodyW = N * STEP + 40, bx = PX - bodyW / 2, x0 = PX - (N - 1) * STEP / 2;
const body = $("lockBody");

// corps en laiton
const visLaiton = (x, y) => `
  <circle cx="${x}" cy="${y}" r="5" fill="#6b4b1a"/>
  <line x1="${x - 3.5}" y1="${y - 1}" x2="${x + 3.5}" y2="${y + 1}" stroke="#2e1f08" stroke-width="1.4"/>`;
dessiner(body, `
  <rect x="${bx + 6}" y="306" width="${bodyW}" height="285" rx="24" fill="#000" opacity=".6" filter="url(#soft)"/>
  <rect x="${bx}" y="300" width="${bodyW}" height="285" rx="24" fill="#b08d3e"/>
  <rect x="${bx}" y="300" width="${bodyW}" height="285" rx="24" fill="#000" filter="url(#grain)" opacity=".25"/>
  <rect x="${bx}" y="300" width="${bodyW}" height="285" rx="24" fill="#000" filter="url(#stains)" opacity=".35"/>
  <rect x="${bx + 8}" y="308" width="${bodyW - 16}" height="269" rx="18" fill="none" stroke="#f3dc9c" stroke-width="1.5" opacity=".45"/>
  <path d="M${bx + 30} 304 L${bx + bodyW - 30} 304" stroke="#fff3c8" stroke-width="3" opacity=".5"/>
  ${visLaiton(bx + 16, 316)}${visLaiton(bx + bodyW - 16, 316)}${visLaiton(bx + 16, 569)}${visLaiton(bx + bodyW - 16, 569)}`);

const wheels = [], tgt = Array(N).fill(0), pos = Array(N).fill(0);
const fleche = (cx, cy, sens) => `
  <g class="arrow">
    <circle cx="${cx}" cy="${cy}" r="17" fill="#4a3412" stroke="#2e1f08" stroke-width="2"/>
    <path d="M${cx - 9} ${cy + 5 * sens} L${cx} ${cy - 8 * sens} L${cx + 9} ${cy + 5 * sens} Z" fill="#f0dca6"/>
  </g>`;

for (let i = 0; i < N; i++) {
  const cx = x0 + i * STEP;
  // zone visible du tambour
  dessiner(document.querySelector("defs"), `<clipPath id="wc${i}"><rect x="${cx - 30}" y="${CY - 88}" width="60" height="176" rx="4"/></clipPath>`);
  const g = dessiner(body, `
    <g class="wheel" tabindex="0" role="spinbutton" aria-label="Molette ${i + 1}" aria-valuemin="0" aria-valuemax="9" aria-valuenow="0">
      <rect x="${cx - 34}" y="${CY - 92}" width="68" height="184" rx="4" fill="#1a1206"/>
      <g clip-path="url(#wc${i})">
        <rect x="${cx - 30}" y="${CY - 88}" width="60" height="176" fill="url(#drum)"/>
        ${'<text text-anchor="middle" dominant-baseline="central" font-weight="bold" font-size="44" fill="#2a1b06">0</text>'.repeat(7)}
        <rect x="${cx - 30}" y="${CY - 88}" width="60" height="176" fill="url(#drumShade)"/>
      </g>
    </g>`);
  const up = dessiner(body, fleche(cx, CY - 112, 1));
  const dn = dessiner(body, fleche(cx, CY + 112, -1));
  wheels.push({ g, cx, digits: [...g.querySelectorAll("text")] });

  // glisser verticalement sur la molette
  let lastY = null, acc = 0;
  g.addEventListener("pointerdown", (e) => {
    e.stopPropagation(); son.demarrer() && ambiance(); sel = i;
    g.setPointerCapture(e.pointerId); lastY = svgPoint(e).y; acc = 0;
    document.body.classList.add("dragging");
  });
  g.addEventListener("pointermove", (e) => {
    if (lastY === null) return;
    const y = svgPoint(e).y; acc += y - lastY; lastY = y;
    while (acc <= -28) { turn(i, 1); acc += 28; }
    while (acc >= 28) { turn(i, -1); acc -= 28; }
  });
  const end = () => { lastY = null; document.body.classList.remove("dragging"); };
  g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
  // molette de la souris
  let wAcc = 0;
  g.addEventListener("wheel", (e) => {
    e.preventDefault(); e.stopPropagation(); son.demarrer() && ambiance(); sel = i;
    wAcc += e.deltaY;
    if (Math.abs(wAcc) >= 40) { turn(i, wAcc < 0 ? 1 : -1); wAcc = 0; }
  }, { passive: false });
  g.addEventListener("focus", () => { sel = i; });
  [[up, 1], [dn, -1]].forEach(([b, d]) => b.addEventListener("pointerdown", (e) => { e.stopPropagation(); son.demarrer() && ambiance(); turn(i, d); }));
}

// cadre de lecture (métal, sans vitre)
const largeurCadre = (N - 1) * STEP + 80, xDroite = x0 + (N - 1) * STEP;
dessiner(body, `
  <rect x="${x0 - 40}" y="${CY - 28}" width="${largeurCadre}" height="56" rx="4" fill="none" stroke="#000" stroke-width="9" opacity=".45"/>
  <rect x="${x0 - 40}" y="${CY - 28}" width="${largeurCadre}" height="56" rx="4" fill="none" stroke="url(#chrome)" stroke-width="5"/>
  <path d="M${x0 - 52} ${CY - 9} L${x0 - 42} ${CY} L${x0 - 52} ${CY + 9} Z M${xDroite + 52} ${CY - 9} L${xDroite + 42} ${CY} L${xDroite + 52} ${CY + 9} Z" fill="#2e1f08"/>`);
// repère de la molette choisie (cadre pointillé, pas seulement une couleur)
const selFrame = dessiner(body, `<rect x="0" y="${CY - 98}" width="76" height="196" rx="4" fill="none" stroke="#fff3c8" stroke-width="2.5" stroke-dasharray="7 5" opacity=".85" pointer-events="none"/>`);

/* ---------- État ---------- */
let sel = 0, busy = false, done = false;
let pullY = 0, shakeT = -1, shackleY = 0, shackleTarget = 0, fallY = 0, fallV = 0, fallRot = 0, falling = false, doorT0 = -1;
const svg = $("scene");
function svgPoint(e) {
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
function turn(i, d) {
  if (busy || done) return;
  sel = i; tgt[i] += d; tick();
  wheels[i].g.setAttribute("aria-valuenow", mod10(tgt[i]));
}
function setDigit(i, d) {
  let diff = mod10(d - mod10(tgt[i])); if (diff > 5) diff -= 10;
  if (diff) turn(i, diff);
}
const entered = () => tgt.map(mod10).join("");

/* ---------- Tirer sur l'anse ---------- */
const lock = $("lock");
let pullStart = null;
lock.addEventListener("pointerdown", (e) => {
  if (busy || done) return;
  son.demarrer() && ambiance(); lock.setPointerCapture(e.pointerId);
  pullStart = svgPoint(e).y; document.body.classList.add("dragging");
});
lock.addEventListener("pointermove", (e) => {
  if (pullStart === null) return;
  pullY = Math.max(0, Math.min(16, (svgPoint(e).y - pullStart) * .4));
});
lock.addEventListener("pointerup", () => {
  if (pullStart === null) return;
  pullStart = null; pullY = 0; document.body.classList.remove("dragging");
  tryOpen(); // simple clic ou glisser vers le bas : on tire sur l'anse
});
lock.addEventListener("pointercancel", () => { pullStart = null; pullY = 0; document.body.classList.remove("dragging"); });

function tryOpen() {
  if (busy || done) return;
  son.demarrer() && ambiance();
  if (isRight(entered(), CONFIG.code)) success(); else fail();
}
function fail() {
  busy = true; rattle(); shakeT = performance.now();
  dire("GEO-14", "Non. Qu'est-ce qui s'est arrêté, Pavel ?");
  plusTard(700, () => {
    for (let i = 0; i < N; i++) { tgt[i] = Math.round(tgt[i] / 10) * 10; wheels[i].g.setAttribute("aria-valuenow", 0); }
    [0, 70, 140, 210].forEach((t) => plusTard(t, tick));
    sel = 0;
    plusTard(500, () => { busy = false; });
  });
}
function success() {
  done = true; busy = true; unlockSound(); shackleTarget = -30;
  plusTard(450, () => { falling = true; fallV = -3; });
  plusTard(950, thud);
  plusTard(1100, () => { doorT0 = performance.now(); creak(); });
  plusTard(1700, () => dire("GEO-15", "Un cric. De quoi soulever une poutre."));
  plusTard(2600, () => terminer({ item: CONFIG.item }));
}

/* ---------- Clavier ---------- */
document.addEventListener("keydown", (e) => {
  if (e.target === $("close")) return;
  const k = e.key;
  if (k === "ArrowLeft") { sel = Math.max(0, sel - 1); son.demarrer() && ambiance(); e.preventDefault(); }
  else if (k === "ArrowRight") { sel = Math.min(N - 1, sel + 1); son.demarrer() && ambiance(); e.preventDefault(); }
  else if (k === "ArrowUp") { son.demarrer() && ambiance(); turn(sel, 1); e.preventDefault(); }
  else if (k === "ArrowDown") { son.demarrer() && ambiance(); turn(sel, -1); e.preventDefault(); }
  else if (/^[0-9]$/.test(k)) { son.demarrer() && ambiance(); if (!busy && !done) { setDigit(sel, +k); sel = Math.min(N - 1, sel + 1); } }
  else if (k === "Enter" || k === " ") { e.preventDefault(); tryOpen(); }
});

/* ---------- Sons (Tone.js, voir js/commun.js) ---------- */
// Fond : grondement de la salle des machines
function ambiance() {
  son.fondBruit({ filtre: "lowpass", frequence: 220, volume: .07 });
  son.fondNote({ frequence: 50, volume: .03 });
  son.fondNote({ frequence: 100, volume: .012 });
}
// Cran de la molette
function tick() {
  son.bruit({ frequence: 3500, q: 6, duree: .025, volume: .25 });
  son.note({ forme: "square", frequence: 2600, vers: 2400, duree: .02, volume: .02 });
}
// Cadenas secoué (mauvaise combinaison)
function rattle() {
  for (let k = 0; k < 6; k++) son.bruit({ frequence: 2200 + Math.random() * 1800, q: 9, duree: .05, volume: .35, dans: k * .055 });
  son.note({ frequence: 180, vers: 90, duree: .12, volume: .25 });
}
// Anse qui se libère
function unlockSound() {
  son.bruit({ frequence: 1800, q: 5, duree: .04, volume: .5 });
  son.bruit({ frequence: 1200, q: 4, duree: .06, volume: .6, dans: .09 });
  son.note({ forme: "triangle", frequence: 950, vers: 620, duree: .35, volume: .08, dans: .09 });
}
// Cadenas qui tombe par terre
function thud() {
  son.note({ frequence: 110, vers: 38, duree: .35, volume: .6 });
  son.bruit({ filtre: "lowpass", frequence: 400, duree: .25, volume: .4 });
  son.bruit({ frequence: 2600, q: 7, duree: .08, volume: .2, dans: .02 });
}
// Grincement de la porte
function creak() {
  if (!son.pret) return;
  const { Tone } = son, t = son.maintenant(), duree = 1.5;
  const volume = new Tone.Gain(0).connect(son.sortie);
  const osc = new Tone.Oscillator(120, "sawtooth").connect(new Tone.Filter({ type: "bandpass", frequency: 900, Q: 3 }).connect(volume));
  const courbe = Array.from({ length: 40 }, (_, i) => 120 + 50 * Math.sin(i * .7) + Math.random() * 40);
  osc.frequency.setValueCurveAtTime(courbe, t, duree);
  volume.gain.setValueAtTime(0, t);
  volume.gain.linearRampToValueAtTime(.22, t + .15);
  volume.gain.linearRampToValueAtTime(.12, t + 1);
  volume.gain.linearRampToValueAtTime(0, t + duree);
  osc.start(t).stop(t + duree);
}

/* ---------- Boucle ---------- */
const door = $("door"), doorShade = $("doorShade"), shackle = $("shackle");
let last = performance.now();
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  // molettes : tambour qui tourne
  for (let i = 0; i < N; i++) {
    pos[i] += (tgt[i] - pos[i]) * Math.min(1, dt * 14);
    const base = Math.floor(pos[i]), w = wheels[i];
    w.digits.forEach((t, k) => {
      const n = base + k - 3, a = (n - pos[i]) * 36 * Math.PI / 180;
      if (Math.abs(a) >= Math.PI / 2) { t.setAttribute("opacity", 0); return; }
      t.textContent = mod10(n);
      t.setAttribute("opacity", Math.cos(a));
      t.setAttribute("transform", `translate(${w.cx} ${CY + RAD * Math.sin(a)}) scale(1 ${Math.max(.05, Math.cos(a))})`);
    });
  }
  selFrame.setAttribute("x", x0 + sel * STEP - 38);
  selFrame.setAttribute("visibility", busy || done ? "hidden" : "visible");

  // cadenas : traction, tressautement, chute
  let sx = 0, sy = 0;
  if (shakeT >= 0) {
    const e = (now - shakeT) / 500;
    if (e >= 1) shakeT = -1;
    else if (!REDUIT) { sx = Math.sin(e * 60) * 7 * (1 - e); sy = Math.abs(Math.sin(e * 45)) * -5 * (1 - e); }
  }
  shackleY += (shackleTarget - shackleY) * Math.min(1, dt * 18);
  shackle.setAttribute("transform", `translate(0 ${shackleY})`);
  if (falling) { fallV += 1600 * dt; fallY += fallV * dt; fallRot += 40 * dt; }
  lock.setAttribute("transform", `translate(${sx} ${pullY + sy + fallY}) rotate(${fallRot} ${PX} 200)`);

  // porte qui pivote sur ses gonds (à gauche)
  if (doorT0 >= 0) {
    const k = Math.min(1, (now - doorT0) / 1400), e = 1 - Math.pow(1 - k, 3);
    door.setAttribute("transform", `translate(104 360) scale(${1 - .86 * e} ${1 + .08 * e}) translate(-104 -360)`);
    doorShade.setAttribute("opacity", .55 * e);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- Auto-vérification (console uniquement) ---------- */
console.assert(isRight("0347", "0347"), "la bonne combinaison doit ouvrir");
console.assert(!isRight("0340", "0347"), "le piège (journal) ne doit pas ouvrir");
console.assert(!isRight("0000", "0347"), "un code faux ne doit pas ouvrir");
console.assert(mod10(-3) === 7 && mod10(13) === 3, "rotation des molettes");
