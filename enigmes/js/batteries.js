// Énigme « Tableau des batteries » (enigmes/interface-batteries.html).
// Brancher les bons groupes de batteries pour envoyer 220 V aux pompes, sans les bacs chlorés.
import { $, plusTard, polaire, dessiner, REDUIT, demarrerEnigme, terminer, estReussie, dire, secouer, son } from "./commun.js";

/* =========================================================
   CONFIGURATION
   groups : les six groupes de batteries, dans l'ordre affiché (№1 à №6).
            Correspondance avec le dossier de conception : A=№1, B=№2, C=№3, D=№4, E=№5, F=№6.
            v = tension du groupe (В), chlorine = le bac a pris l'eau et dégage du chlore.
   target : tension exacte exigée par les pompes (somme des groupes branchés, en série).
   Solution : №1 + №2 + №6 = 220 В. Piège : №2 + №3 + №5 = 220 В, mais chloré.
   ========================================================= */
const CONFIG = {
  taskId: "batteries",
  groups: [
    { v: 40,  chlorine: false },  // №1 (A)
    { v: 60,  chlorine: false },  // №2 (B)
    { v: 70,  chlorine: true  },  // №3 (C)
    { v: 80,  chlorine: false },  // №4 (D)
    { v: 90,  chlorine: true  },  // №5 (E)
    { v: 120, chlorine: false },  // №6 (F)
  ],
  target: 220,
  vMax: 300, // pleine échelle du voltmètre
};
demarrerEnigme(CONFIG.taskId);

/* ---------- Logique de validation (pure) ---------- */
function evaluate(groups, on, target) {
  if (groups.some((g, i) => on[i] && g.chlorine)) return "chlorine";
  const sum = groups.reduce((a, g, i) => a + (on[i] ? g.v : 0), 0);
  return sum === target ? "ok" : "wrong";
}

/* ---------- Décor : coulures de rouille ---------- */
[[56, 90], [208, 60], [284, 140], [626, 30], [702, 26], [968, 120], [436, 18]].forEach(([x, h], i) => {
  dessiner("rustDrips", `<path d="M${x - 4} 37 Q${x - 3} ${37 + h * .6} ${x - 1 + (i % 2)} ${37 + h} Q${x + 1} ${37 + h * .6} ${x + 4} 37 Z" fill="url(#rust)"/>`);
});

/* ---------- Vis ---------- */
const vis = (x, y, r) => `
  <circle cx="${x}" cy="${y}" r="${r}" fill="url(#chrome)"/>
  <line x1="${x - r * .7}" y1="${y - 1}" x2="${x + r * .7}" y2="${y + 1}" stroke="#222" stroke-width="${r * .3}"/>`;
[[338, 68], [972, 68], [338, 396], [972, 396]].forEach(([x, y]) => dessiner("panelScrews", vis(x, y, 5)));
[[64, 432], [266, 432], [64, 608], [266, 608]].forEach(([x, y]) => dessiner("pumpScrews", vis(x, y, 4)));

/* ---------- Voltmètre ---------- */
const VM = { cx: 165, cy: 255, a0: -135, a1: 135 };
const vToDeg = (v) => VM.a0 + (VM.a1 - VM.a0) * Math.max(-4, Math.min(CONFIG.vMax + 6, v)) / CONFIG.vMax;
{
  // graduations tous les 10 V, chiffres tous les 50 V
  for (let v = 0; v <= CONFIG.vMax; v += 10) {
    const d = vToDeg(v), major = v % 50 === 0;
    const [x1, y1] = polaire(VM.cx, VM.cy, 90, d), [x2, y2] = polaire(VM.cx, VM.cy, major ? 77 : 84, d);
    dessiner("vmTicks", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f1a10" stroke-width="${major ? 2.4 : 1.1}"/>`);
    if (major) {
      const [tx, ty] = polaire(VM.cx, VM.cy, 64, d);
      dessiner("vmTicks", `<text x="${tx}" y="${ty + 5}" text-anchor="middle" font-weight="bold" font-size="14" fill="#1f1a10">${v}</text>`);
    }
  }
  // trait rouge peint à 220 + nombre « 220 »
  const d = vToDeg(CONFIG.target);
  const [x1, y1] = polaire(VM.cx, VM.cy, 93, d), [x2, y2] = polaire(VM.cx, VM.cy, 70, d);
  const [tx, ty] = polaire(VM.cx, VM.cy, 45, d);
  const [sx, sy] = polaire(VM.cx, VM.cy, 86, vToDeg(-6)); // butée
  dessiner("vmTicks", `
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ff3a22" stroke-width="9" opacity=".3" filter="url(#glow)"/>
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c4150a" stroke-width="4.5" stroke-linecap="round"/>
    <text x="${tx}" y="${ty + 5}" text-anchor="middle" class="manuscrit" font-weight="bold" font-size="15" fill="#b3170c" transform="rotate(-6 ${tx} ${ty})">${CONFIG.target}</text>
    <circle cx="${sx}" cy="${sy}" r="2.5" fill="#333"/>`);
}

/* ---------- Interrupteurs à couteau (rubilniks) & bacs ---------- */
const COLX = [385, 495, 605, 715, 825, 935];
const HINGE_Y = 270, OFF_DEG = 160;
const blades = [], sparks = [], swNodes = [];

// Interrupteur du groupe n, centré en cx
function dessinerInterrupteur(cx, n, grp) {
  const g = dessiner("switches", `
    <g class="focusable" tabindex="0" role="switch" aria-checked="false"
       aria-label="Interrupteur du groupe ${n}, ${grp.v} V${grp.chlorine ? ", CHLORE !" : ""}">
      <rect x="${cx - 53}" y="110" width="106" height="296" fill="transparent"/>
      <rect x="${cx - 40}" y="114" width="80" height="288" rx="4" fill="#15181a"/>
      <rect x="${cx - 38}" y="116" width="76" height="284" rx="4" fill="url(#slate)"/>
      <rect x="${cx - 38}" y="116" width="76" height="284" rx="4" fill="#000" filter="url(#grain)" opacity=".3"/>
      <circle cx="${cx - 31}" cy="124" r="3" fill="url(#chrome)"/><circle cx="${cx + 31}" cy="124" r="3" fill="url(#chrome)"/>
      <circle cx="${cx - 31}" cy="393" r="3" fill="url(#chrome)"/><circle cx="${cx + 31}" cy="393" r="3" fill="url(#chrome)"/>

      <!-- plaquette numéro -->
      <rect x="${cx - 20}" y="120" width="40" height="18" rx="4" fill="#b08d3e"/>
      <text x="${cx}" y="134" text-anchor="middle" font-weight="bold" font-size="13" fill="#2a1e08">№${n}</text>
      <text x="${cx}" y="151" text-anchor="middle" font-weight="bold" font-size="9" fill="#d8cfb8" letter-spacing=".5">▲ MARCHE</text>
      <text x="${cx - 6}" y="392" text-anchor="end" font-weight="bold" font-size="7" fill="#d8cfb8">ARRÊT▼</text>

      <!-- mâchoires (contacts fixes) -->
      ${[-10, 10].map((dx) => `
        <rect x="${cx + dx - 6}" y="180" width="12" height="30" rx="1.5" fill="url(#copper)"/>
        <rect x="${cx + dx - 1}" y="182" width="2" height="26" fill="#2a1408"/>`).join("")}
      <rect x="${cx - 18}" y="208" width="36" height="6" fill="#1a1816"/>

      <!-- charnière (socle) et bande de cuivre vers le câble -->
      ${[-10, 10].map((dx) => `<rect x="${cx + dx - 6}" y="${HINGE_Y - 8}" width="12" height="22" rx="1.5" fill="url(#copper)"/>`).join("")}
      <rect x="${cx - 4}" y="${HINGE_Y + 12}" width="8" height="118" fill="url(#copper)" opacity=".85"/>

      <!-- étincelle -->
      <circle class="spark" cx="${cx}" cy="196" r="16" fill="#bfe4ff" opacity="0" filter="url(#glow)"/>

      <!-- couteau mobile -->
      <g class="blade" style="transform-origin: ${cx}px ${HINGE_Y}px">
        ${[-10, 10].map((dx) => `
          <rect x="${cx + dx - 2.5}" y="186" width="5" height="${HINGE_Y - 182}" fill="url(#copper)"/>
          <rect x="${cx + dx - 2.5}" y="186" width="1.5" height="${HINGE_Y - 186}" fill="#f6c49a" opacity=".5"/>`).join("")}
        <rect x="${cx - 15}" y="192" width="30" height="7" rx="2" fill="#1b1816"/>
        <rect x="${cx - 3.5}" y="168" width="7" height="28" fill="#1b1816"/>
        <circle cx="${cx}" cy="165" r="11" fill="url(#knobG)"/>
        <circle cx="${cx - 3}" cy="161" r="3" fill="#fff" opacity=".25"/>
      </g>

      <!-- axe de la charnière (au-dessus du couteau) -->
      <line x1="${cx - 17}" y1="${HINGE_Y}" x2="${cx + 17}" y2="${HINGE_Y}" stroke="#5a3018" stroke-width="4" stroke-linecap="round"/>
      <circle cx="${cx - 17}" cy="${HINGE_Y}" r="3" fill="url(#chrome)"/>
      <circle cx="${cx + 17}" cy="${HINGE_Y}" r="3" fill="url(#chrome)"/>
      <rect class="ring" x="${cx - 50}" y="112" width="100" height="292" rx="6" fill="none" stroke="#ffd36a" stroke-width="3" stroke-dasharray="8 5"/>
    </g>`);
  swNodes.push(g);
  sparks.push(g.querySelector(".spark"));
  blades.push(g.querySelector(".blade"));
  return g;
}

// Câble caoutchouc de l'interrupteur vers la borne + du bac
function dessinerCable(cx) {
  const d = `M${cx} 404 C${cx} 418 ${cx - 28} 410 ${cx - 28} 428`;
  dessiner("cables", `
    <path d="${d}" stroke="#0c0c0b" stroke-width="7" fill="none"/>
    <path d="${d}" stroke="#4a4640" stroke-width="1.5" fill="none" opacity=".6" transform="translate(-1.5,-1)"/>`);
}

// Bac en ébonite du groupe n
function dessinerBac(cx, n, grp) {
  const x = cx - 50;
  const borne = (tx, signe) => `
    <rect x="${tx - 6}" y="424" width="12" height="16" fill="url(#lead)"/>
    <rect x="${tx - 9}" y="432" width="18" height="6" rx="1" fill="url(#lead)"/>
    <ellipse cx="${tx}" cy="424" rx="6" ry="2" fill="#b8bab6"/>
    <text x="${tx}" y="452" text-anchor="middle" font-weight="bold" font-size="11" fill="#9a9080">${signe}</text>
    ${grp.chlorine // bornes rongées : croûte vert-blanc
      ? [[-7, 2, 4.5], [5, 5, 4], [-2, 10, 5], [8, -1, 3], [-9, 9, 3.5], [2, -2, 3]].map(([dx, dy, r], k) =>
        `<circle cx="${tx + dx}" cy="${428 + dy}" r="${r}" fill="${k % 2 ? "#cfdcb6" : "#7fa278"}" opacity=".9"/>`).join("")
      : ""}`;
  // réglette de niveau : graduations
  let graduations = "";
  for (let y = 578; y <= 610; y += 4) graduations += `<line x1="${cx - 4}" y1="${y}" x2="${cx + (y % 8 === 2 ? 14 : 8)}" y2="${y}" stroke="#1f1f1e" stroke-width="1"/>`;
  const flotteurY = grp.chlorine ? 575 : 596; // au trop-plein si le bac a pris l'eau

  const bac = dessiner("bacs", `
    <g>
      <rect x="${x + 4}" y="448" width="100" height="182" fill="#000" opacity=".55" filter="url(#soft)"/>
      <rect x="${x}" y="450" width="100" height="177" rx="4" fill="url(#ebonite)"/>
      <rect x="${x}" y="450" width="100" height="177" rx="4" fill="#000" filter="url(#grain)" opacity=".35"/>
      <rect x="${x + 7}" y="462" width="1.5" height="160" fill="#3c3833" opacity=".7"/>
      <rect x="${x + 91}" y="462" width="1.5" height="160" fill="#3c3833" opacity=".7"/>
      <!-- couvercle -->
      <rect x="${x - 4}" y="438" width="108" height="18" rx="4" fill="#1a1816"/>
      <rect x="${x - 4}" y="438" width="108" height="2.5" rx="1" fill="#4a443d" opacity=".8"/>
      <!-- bornes -->
      ${borne(cx - 28, "+")}
      ${borne(cx + 28, "−")}
      <!-- plaque « GROUPE n » -->
      <rect x="${cx - 42}" y="466" width="84" height="20" rx="4" fill="#b08d3e"/>
      <circle cx="${cx - 38}" cy="476" r="1.6" fill="#5a4210"/>
      <circle cx="${cx + 38}" cy="476" r="1.6" fill="#5a4210"/>
      <text x="${cx}" y="480" text-anchor="middle" font-weight="bold" font-size="10.5" fill="#2a1e08" letter-spacing=".5">GROUPE ${n}</text>
      <!-- tension peinte au pochoir -->
      <text x="${cx}" y="523" text-anchor="middle" font-weight="bold" font-size="27" fill="#e6dcc0" letter-spacing="1" opacity=".92">${grp.v} V</text>
      <!-- réglette de niveau métallique : curseur du flotteur -->
      <text x="${cx}" y="569" text-anchor="middle" font-size="7" fill="#8a8070" letter-spacing="1">NIVEAU</text>
      <rect x="${cx - 38}" y="572" width="76" height="44" rx="4" fill="url(#lead)" stroke="#1a1816" stroke-width="1.5"/>
      ${graduations}
      <text x="${cx - 8}" y="581" text-anchor="end" font-weight="bold" font-size="7" fill="#1f1f1e">MAX</text>
      <text x="${cx - 8}" y="612" text-anchor="end" font-weight="bold" font-size="7" fill="#1f1f1e">MIN</text>
      <path d="M${cx + 16} ${flotteurY} l10 -5 v10 Z" fill="${grp.chlorine ? "#7fa278" : "#a8832f"}" stroke="#1a1816" stroke-width="1"/>
    </g>`);

  if (grp.chlorine) dessinerChlore(bac, cx);
}

// Bac qui a pris l'eau : sel au trop-plein, tête de mort à la craie, flaque et vapeur
function dessinerChlore(bac, cx) {
  const sx = cx - 31, sy = 546;
  dessiner(bac, `
    <path d="M${cx + 28} 573 q3 4 0 8 q-3 4 0 8" stroke="#cfdcb6" stroke-width="1.6" fill="none" opacity=".9"/>
    <g transform="rotate(-5 ${cx} 548)" stroke="#e9e5d6" fill="none" stroke-width="1.6" opacity=".9" stroke-linecap="round">
      <path d="M${sx - 8} ${sy + 2} a8 8 0 1 1 16 0 l-2 4 l0 4 l-12 0 l0 -4 Z"/>
      <circle cx="${sx - 3}" cy="${sy}" r="2" fill="#e9e5d6"/>
      <circle cx="${sx + 3}" cy="${sy}" r="2" fill="#e9e5d6"/>
      <path d="M${sx - 3} ${sy + 7} v3 M${sx} ${sy + 7} v3 M${sx + 3} ${sy + 7} v3 M${sx - 10} ${sy + 13} L${sx + 10} ${sy + 19} M${sx + 10} ${sy + 13} L${sx - 10} ${sy + 19}"/>
      <text x="${cx + 14}" y="555" text-anchor="middle" class="manuscrit" font-weight="bold" font-size="11.5" fill="#e9e5d6" stroke="none">CHLORE !</text>
      <path d="M${cx - 14} 561 l54 -3" stroke-width="1.2"/>
    </g>`);
  dessiner("puddles", `
    <ellipse cx="${cx}" cy="631" rx="72" ry="6" fill="#3b4734" opacity=".85"/>
    <path d="M${cx - 50} 629 q25 -2 50 0" stroke="#9aa888" stroke-width="1" fill="none" opacity=".6"/>`);
  // vapeur jaune-verdâtre qui s'échappe du couvercle
  [[-22, 0], [8, 1.5], [26, 3]].forEach(([dx, delai]) => {
    const d = `M${cx + dx} 436 c-10 -12 10 -24 0 -36 c-10 -12 10 -24 0 -36`;
    dessiner(bac, `
      <g class="vapor" style="animation-delay: ${delai}s">
        <path d="${d}" stroke="#c9d24e" stroke-width="16" fill="none" opacity=".28" stroke-linecap="round"/>
        <path d="${d}" stroke="#dfe47a" stroke-width="6" fill="none" opacity=".45" stroke-linecap="round"/>
      </g>`);
  });
}

CONFIG.groups.forEach((grp, i) => {
  const cx = COLX[i], n = i + 1;
  dessinerInterrupteur(cx, n, grp).addEventListener("click", () => { son.demarrer() && ambiance(); toggle(i); });
  dessinerCable(cx);
  dessinerBac(cx, n, grp);
});

/* ---------- Nuage de chlore (caché) ---------- */
[[120, 520, 230], [330, 560, 240], [560, 520, 260], [800, 560, 240], [960, 480, 200], [220, 300, 220], [480, 280, 250],
 [740, 300, 240], [940, 220, 200], [80, 140, 200], [340, 100, 220], [620, 90, 240], [880, 80, 200]].forEach(([x, y, r]) =>
  dessiner("cloud", `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#gasPuff)"/>`));

/* ---------- État ---------- */
const on = CONFIG.groups.map(() => false);
let busy = false, sag = 1;
const sumOn = () => CONFIG.groups.reduce((a, g, i) => a + (on[i] ? g.v : 0), 0);

function render(i) {
  blades[i].style.transform = on[i] ? "none" : `rotate(${OFF_DEG}deg)`;
  swNodes[i].setAttribute("aria-checked", on[i] ? "true" : "false");
}
CONFIG.groups.forEach((_, i) => render(i));

function toggle(i, value) {
  if (busy || estReussie()) return;
  const v = value === undefined ? !on[i] : value;
  if (v === on[i]) return;
  on[i] = v; render(i); clack(v);
  if (v && !REDUIT) { sparks[i].setAttribute("opacity", .9); plusTard(70, () => sparks[i].setAttribute("opacity", 0)); }
}

function resetSwitches() {
  let k = 0;
  on.forEach((v, i) => { if (v) plusTard(k++ * 110, () => { on[i] = false; render(i); clack(false); }); });
  return k * 110;
}

/* ---------- DÉMARRER LES POMPES ---------- */
const btnCap = $("btnCap");
function startPumps() {
  son.demarrer() && ambiance();
  if (busy || estReussie()) return;
  const s = sumOn(), r = evaluate(CONFIG.groups, on, CONFIG.target);
  busy = true; btnCap.classList.add("pressed"); clack(true);
  const done = (ms) => plusTard(ms, () => { btnCap.classList.remove("pressed"); busy = false; });

  if (r === "chlorine") {
    hiss(); alarm();
    $("cloud").classList.add("on"); secouer();
    plusTard(400, () => dire("GEO-10", "Du chlore ! Débranche, vite !"));
    plusTard(2600, () => { const t = resetSwitches(); plusTard(t + 500, () => $("cloud").classList.remove("on")); done(t + 1200); });
  } else if (r === "ok") {
    motorRun();
    plusTard(250, () => sag = .95);
    plusTard(900, () => sag = 1);
    plusTard(1300, lightUp);
    plusTard(1800, () => dire("GEO-12", "La lumière. Enfin."));
    plusTard(2200, () => { $("pumpState").textContent = "POMPES : MARCHE"; terminer({ powered: true }); });
  } else if (s === 0) {
    done(300); // rien de branché : le bouton claque dans le vide
  } else {
    motorStall(s);
    plusTard(300, () => sag = .75);
    plusTard(900, () => { sag = .3; secouer(); });
    plusTard(1000, () => dire("GEO-11", "Ça cale. Il faut deux cent vingt, pas un volt de plus."));
    plusTard(2300, () => { const t = resetSwitches(); plusTard(t + 200, () => sag = 1); done(t + 400); });
  }
}
$("startBtn").addEventListener("click", startPumps);

function setLamp(v) {
  $("bulb").setAttribute("fill", v ? "#fff1b8" : "#4b4a40");
  $("bulbGlow").setAttribute("opacity", v ? .85 : 0);
  $("lampOn").setAttribute("opacity", v);
}
function lightUp() {
  tink();
  if (REDUIT) return setLamp(1);
  [[0, .4], [70, 0], [160, .8], [230, 0], [380, 1]].forEach(([t, v]) => plusTard(t, () => setLamp(v)));
}

/* ---------- Clavier ---------- */
const focusables = [...swNodes, $("startBtn")];
document.addEventListener("keydown", (e) => {
  const k = e.key, idx = focusables.indexOf(document.activeElement);
  if (k >= "1" && k <= String(CONFIG.groups.length)) { son.demarrer() && ambiance(); toggle(+k - 1); swNodes[+k - 1].focus(); return; }
  if (k === "Enter" || k === " ") {
    if (idx < 0) return;
    e.preventDefault(); son.demarrer() && ambiance();
    if (idx < swNodes.length) toggle(idx); else startPumps();
  }
  if ((k === "ArrowRight" || k === "ArrowLeft") && idx >= 0) {
    e.preventDefault();
    focusables[(idx + (k === "ArrowRight" ? 1 : focusables.length - 1)) % focusables.length].focus();
  }
  if ((k === "ArrowUp" || k === "ArrowDown") && idx >= 0 && idx < swNodes.length) {
    e.preventDefault(); son.demarrer() && ambiance(); toggle(idx, k === "ArrowUp");
  }
});

/* ---------- Sons (Tone.js, voir js/commun.js) ---------- */
// Fond : ronflement 50 Hz + léger sifflement du chlore qui fuit
function ambiance() {
  son.fondNote({ frequence: 50, volume: .015 });
  son.fondBruit({ filtre: "highpass", frequence: 4000, volume: .006 });
}
// Clac de l'interrupteur (plus aigu quand on le monte)
function clack(up) {
  son.bruit({ frequence: up ? 2200 : 1500, duree: .06, volume: .45, attaque: .003 });
  son.note({ frequence: up ? 160 : 120, vers: 50, duree: .1, volume: .3 });
}
const hiss = () => son.bruit({ filtre: "highpass", frequence: 2600, duree: 2.8, volume: .3, attaque: .25 });
const tink = () => son.note({ frequence: 1900, duree: .25, volume: .06 });

// Alarme : deux notes carrées qui alternent pendant 3 s
function alarm() {
  if (!son.pret) return;
  const { Tone } = son, t = son.maintenant();
  const volume = new Tone.Gain(0).connect(son.sortie);
  const osc = new Tone.Oscillator(520, "square").connect(new Tone.Filter(1800, "lowpass").connect(volume));
  for (let k = 0; k < 10; k++) osc.frequency.setValueAtTime(k % 2 ? 780 : 520, t + .3 + k * .3);
  volume.gain.setValueAtTime(.08, t + .3);
  volume.gain.setValueAtTime(.08, t + 3.2);
  volume.gain.exponentialRampToValueAtTime(.0001, t + 3.4);
  osc.start(t).stop(t + 3.5);
}

// Moteur des pompes : deux oscillateurs graves filtrés
function moteur() {
  const { Tone } = son;
  const volume = new Tone.Gain(.0001).connect(son.sortie);
  const filtre = new Tone.Filter(380, "lowpass").connect(volume);
  const o1 = new Tone.Oscillator(16, "sawtooth").connect(filtre);
  const o2 = new Tone.Oscillator(32, "square").connect(new Tone.Gain(.35).connect(filtre));
  o1.start(); o2.start();
  // regler((frequence, multiplicateur) => …) : même courbe pour les deux oscillateurs
  return { o1, o2, volume, regler(f) { f(o1.frequency, 1); f(o2.frequency, 2); } };
}
function motorStall(sum) {
  if (!son.pret) return;
  const m = moteur(), t = son.maintenant(), pic = .16 * Math.min(1, .4 + sum / CONFIG.target);
  m.regler((p, k) => { p.setValueAtTime(16 * k, t); p.linearRampToValueAtTime(44 * k, t + .9); p.exponentialRampToValueAtTime(5 * k, t + 2.1); });
  m.volume.gain.exponentialRampToValueAtTime(pic, t + .3);
  m.volume.gain.setValueAtTime(pic, t + .9);
  m.volume.gain.exponentialRampToValueAtTime(.0001, t + 2.1);
  m.o1.stop(t + 2.2); m.o2.stop(t + 2.2);
  plusTard(900, () => son.bruit({ filtre: "lowpass", frequence: 300, duree: .35, volume: .25, attaque: .02 })); // hoquet du moteur qui s'étouffe
}
function motorRun() {
  if (!son.pret) return;
  const m = moteur(), t = son.maintenant();
  m.regler((p, k) => { p.setValueAtTime(16 * k, t); p.linearRampToValueAtTime(62 * k, t + 1.6); p.setTargetAtTime(55 * k, t + 1.6, .4); });
  m.volume.gain.exponentialRampToValueAtTime(.16, t + .4);
  m.volume.gain.setTargetAtTime(.09, t + 1.6, .5);
}

/* ---------- Boucle : aiguille du voltmètre ---------- */
const vmNeedle = $("vmNeedle");
let last = performance.now(), vShown = 0;
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  const s = sumOn();
  let target = s * sag;
  if (s > 0 && !REDUIT) target += (Math.random() - .5) * 1.4; // l'aiguille frémit sous tension
  vShown += (target - vShown) * Math.min(1, dt * 5);
  vmNeedle.setAttribute("transform", `rotate(${vToDeg(vShown)} ${VM.cx} ${VM.cy})`);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- Auto-vérification (console uniquement) ---------- */
{
  const G = CONFIG.groups, pick = (ns) => G.map((_, i) => ns.includes(i + 1));
  console.assert(evaluate(G, pick([1, 2, 6]), 220) === "ok", "№1+№2+№6 doit réussir");
  console.assert(evaluate(G, pick([2, 3, 5]), 220) === "chlorine", "piège №2+№3+№5 doit être chloré");
  console.assert(evaluate(G, pick([1, 2]), 220) === "wrong", "100 В doit caler");
  let n = 0;
  for (let m = 0; m < 1 << G.length; m++) if (evaluate(G, G.map((_, i) => !!(m >> i & 1)), 220) === "ok") n++;
  console.assert(n === 1, "une seule bonne combinaison");
}
