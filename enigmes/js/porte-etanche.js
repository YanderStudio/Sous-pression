// Énigme « Vannes de purge du couloir » (enigmes/interface-porte-etanche.html).
// Ouvrir les bonnes vannes pour chasser l'eau du couloir avec l'air comprimé, puis ouvrir la porte étanche.
import { gsap } from "gsap";
import { $, polaire, dessiner, PARAMS, REDUIT, demarrerEnigme, terminer, estReussie, dire, son } from "./commun.js";

/* =========================================================
   CONFIGURATION
   taskId  : identifiant envoyé au jeu (taskComplete / taskClose / taskLine)
   flooded : compartiments inondés → pilote la plaque « ARRIVÉES D'EAU »
             (voyant allumé + « EAU ≈ » ; sinon voyant éteint + « SEC »)

   SOLUTION : В1 + В2 ouvertes, В3 В4 В5 fermées.
     air = (В1 && В2) || (В4 && В5)
     eau = (В3 && В1 && В2) || В5
       – В3 ouverte : le ballast 2 (inondé) remonte vers А quand А→sas est ouvert
       – В5 ouverte : l'eau de la cale (inondée) passe par Б vers le sas
     Piège : passer par В4+В5 (côté cale), ou laisser В3 ouverte.
   ========================================================= */
const CONFIG = {
  taskId: "porte-etanche",
  compartments: ["BALLAST 1", "BALLAST 2", "CALE", "COULOIR"],
  flooded: ["BALLAST 2", "CALE", "COULOIR"],
  startPressure: 5.2, // kgf/cm² dans le sas à l'ouverture (au-delà du trait rouge)
  redLine: 4,         // trait rouge du manomètre
  donePressure: 1,    // pression une fois le sas équilibré
  // Porte de la salle inondée (compartiment 6) fermée depuis le panneau de commande des portes ?
  // Si elle est ouverte, la purge marche… puis l'eau revient aussitôt par cette salle.
  // Adresse : ?etanche=0 / ?etanche=1 (salle inondée ouverte / fermée)
  sealed: true,
};
if (PARAMS.get("etanche") === "0" || PARAMS.get("etanche") === "1") CONFIG.sealed = PARAMS.get("etanche") === "1";
demarrerEnigme(CONFIG.taskId);

/* ---------- Logique (fonction pure) ---------- */
// v = [В1, В2, В3, В4, В5] (true = ouverte) → "water" | "none" | "air"
function evaluate(v) {
  const [v1, v2, v3, v4, v5] = v;
  if ((v3 && v1 && v2) || v5) return "water";
  if ((v1 && v2) || (v4 && v5)) return "air";
  return "none";
}

/* ---------- Ce qui bouge, animé par GSAP et redessiné à chaque image (voir la boucle) ---------- */
// eau : hauteur de l'eau dans la case COULOIR (plein = 76, vide = 0) ; le couloir est inondé au départ
const EAU_PLEIN = 76, EAU_COULOIR = 56;
const etat = {
  eau: EAU_COULOIR,
  pression: CONFIG.startPressure, // aiguille du manomètre
  air: 0,                         // voile d'air dans le couloir (opacité)
  porte: 0,                       // rotation du volant de la porte (degrés)
};
const EASE = "power1.inOut";

/* ---------- Plaque des voies d'eau ---------- */
CONFIG.compartments.forEach((name, i) => {
  const y = 104 + i * 64, wet = CONFIG.flooded.includes(name);
  // voyant : allumé + vagues = eau ; éteint + trait = sec
  const signe = wet
    ? `<path d="M151 ${y + 1} q2.25 -3 4.5 0 t4.5 0 t4.5 0 t4.5 0 M151 ${y + 7} q2.25 -3 4.5 0 t4.5 0 t4.5 0 t4.5 0" stroke="#0e2f40" stroke-width="1.8" fill="none"/>`
    : `<line x1="153" y1="${y + 4}" x2="167" y2="${y + 4}" stroke="#8a8a80" stroke-width="2.4" stroke-linecap="round"/>`;
  const separation = i < CONFIG.compartments.length - 1
    ? `<line x1="20" y1="${y + 36}" x2="182" y2="${y + 36}" stroke="#4a3a12" stroke-width=".8" opacity=".6"/>`
    : "";
  dessiner("waterTable", `
    <text x="20" y="${y}" font-weight="bold" font-size="14" fill="#2a1f08">${name}</text>
    <text x="20" y="${y + 22}" font-weight="bold" font-size="13" fill="${wet ? "#0e2f40" : "#4a3a12"}" letter-spacing="2">${wet ? "EAU ≈" : "SEC"}</text>
    <circle cx="160" cy="${y + 4}" r="17" fill="url(#chrome)"/>
    <circle cx="160" cy="${y + 4}" r="12" fill="${wet ? "#7fd8ef" : "#2a2e2a"}"/>
    ${signe}${separation}`);
});

/* ---------- Horloge cassée ---------- */
for (let i = 0; i < 60; i++) {
  const [x1, y1] = polaire(133, 514, 40, i * 6), [x2, y2] = polaire(133, 514, i % 5 ? 37.5 : 34, i * 6);
  dessiner("clockFace", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f1a10" stroke-width="${i % 5 ? .7 : 1.8}"/>`);
}
[[12, 0], [3, 90], [6, 180], [9, 270]].forEach(([n, d]) => {
  const [x, y] = polaire(133, 514, 27, d);
  dessiner("clockFace", `<text x="${x}" y="${y + 4.5}" text-anchor="middle" font-weight="bold" font-size="12" fill="#1f1a10">${n}</text>`);
});
// arrêtée à 3 h 47
dessiner("clockHands", `
  <path d="M131 518 L133 492 L135 518 Z" fill="#141414" transform="rotate(${(3 + 47 / 60) * 30} 133 514)"/>
  <path d="M132 519 L132.6 494 L138 482 L133.6 494 L134 519 Z" fill="#141414" transform="rotate(${47 * 6} 133 514)"/>`);

/* ---------- Schéma : tuyaux, nœuds ---------- */
// segments orientés de la source vers la destination (sens du flux animé)
const SEG = {
  s1: "M335 290 V245 H500", // salle → В1 → А
  s2: "M500 245 H675 V290", // А → В2 → sas
  s3: "M500 148 V245",      // ballast 2 → В3 → А
  s4: "M335 370 V415 H500", // salle → В4 → Б
  s5: "M500 415 H675 V370", // Б → В5 → sas
  s6: "M500 470 V415",      // cale → Б (sans vanne)
};
Object.values(SEG).forEach((d) => dessiner("pipes", `
  <path d="${d}" stroke="#1e201c" stroke-width="12" fill="none" stroke-linejoin="round"/>
  <path d="${d}" stroke="#4a4d45" stroke-width="4" fill="none" stroke-linejoin="round" opacity=".7" transform="translate(-1,-1.5)"/>`));
// jonctions А et Б
[[500, 245, "A", 516, 268], [500, 415, "B", 516, 404]].forEach(([x, y, lettre, lx, ly]) => dessiner("pipes", `
  <circle cx="${x}" cy="${y}" r="11" fill="#1e201c"/>
  <circle cx="${x}" cy="${y}" r="5" fill="#d8d2bc"/>
  <text x="${lx}" y="${ly}" font-weight="bold" font-size="17" fill="#1e201c">${lettre}</text>`));

// Cases du schéma (réserve d'air, couloir, ballast, cale)
function nodeBox(x, y, w, h, lines, sizes) {
  dessiner("nodes", `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#d8d2bc" stroke="#1e201c" stroke-width="3"/>`);
  const cy = y + h / 2 - (lines.length - 1) * 8;
  lines.forEach((s, i) => dessiner("nodeLabels",
    `<text x="${x + w / 2}" y="${cy + i * 16 + 5}" text-anchor="middle" font-weight="bold" font-size="${sizes[i]}" fill="#1e201c" letter-spacing="1">${s}</text>`));
}
nodeBox(275, 290, 120, 80, ["RÉSERVE", "AIR HP"], [15, 15]);
nodeBox(615, 290, 120, 80, ["COULOIR"], [17]);
nodeBox(440, 106, 120, 42, ["BALLAST 2"], [15]);
nodeBox(440, 470, 120, 40, ["CALE"], [15]);

/* ---------- Vannes à volant ---------- */
const VALVES = [ // [x, y, tuyau vertical ?]
  [418, 245, false], [590, 245, false], [500, 196, true], [418, 415, false], [590, 415, false],
];
const open = [false, false, false, false, false];
const vannes = VALVES.map(([x, y, vert], i) => {
  const rayons = [60, 180, 300].map((d) => {
    const [sx, sy] = polaire(x, y, 19, d);
    return `<line x1="${x}" y1="${y}" x2="${sx}" y2="${sy}" stroke="#8e1c12" stroke-width="4" stroke-linecap="round"/>`;
  }).join("");
  const nom = vert
    ? `<text x="${x - 30}" y="${y + 6}" text-anchor="end" font-weight="bold" font-size="17" fill="#1e201c">V${i + 1}</text>`
    : `<text x="${x - 30}" y="${y - 14}" text-anchor="end" font-weight="bold" font-size="17" fill="#1e201c">V${i + 1}</text>`;
  const ex = vert ? x + 44 : x - 28, ey = vert ? y - 9 : y + 31; // étiquette OUVERT / FERMÉ
  const g = dessiner("valves", `
    <g class="hot" tabindex="0" role="button" data-act="v${i}">
      <circle cx="${x}" cy="${y}" r="36" fill="transparent"/>
      <circle class="ring" cx="${x}" cy="${y}" r="38"/>
      <rect x="${x - 15}" y="${y - 15}" width="30" height="30" rx="4" fill="#2a2c28" stroke="#111"/>
      <!-- repères peints : F en haut (fermé), O à droite (ouvert) — la poignée blanche pointe vers l'un ou l'autre -->
      <text x="${x}" y="${y - 29}" text-anchor="middle" font-weight="bold" font-size="10" fill="#1e201c">F</text>
      <text x="${x + 34}" y="${y + 4}" text-anchor="middle" font-weight="bold" font-size="10" fill="#1e201c">O</text>
      <circle cx="${x + 2}" cy="${y + 3}" r="24" fill="#000" opacity=".45" filter="url(#soft)"/>
      <g class="volant">
        <circle cx="${x}" cy="${y}" r="21" fill="none" stroke="#4a0c06" stroke-width="9"/>
        <circle cx="${x}" cy="${y}" r="21" fill="none" stroke="url(#redWheel)" stroke-width="6"/>
        ${rayons}
        <circle cx="${x}" cy="${y}" r="6.5" fill="#6e140c" stroke="#2a0805"/>
        <circle cx="${x - 1.5}" cy="${y - 1.5}" r="2" fill="#f08a70" opacity=".6"/>
      </g>
      ${nom}
      <rect class="etiquette" x="${ex}" y="${ey}" width="56" height="17" rx="4" stroke="#1e201c"/>
      <text class="etat" x="${ex + 28}" y="${ey + 12.5}" text-anchor="middle" font-weight="bold" font-size="10" letter-spacing=".5"></text>
    </g>`);
  return { x, y, ang: 0, g, volant: g.querySelector(".volant"), etiquette: g.querySelector(".etiquette"), texte: g.querySelector(".etat") };
});
function drawValve(i) {
  const v = vannes[i];
  v.volant.setAttribute("transform", `rotate(${v.ang} ${v.x} ${v.y})`);
  v.etiquette.setAttribute("fill", open[i] ? "#ece6d4" : "#1e201c");
  v.texte.setAttribute("fill", open[i] ? "#1e201c" : "#ece6d4");
  v.texte.textContent = open[i] ? "OUVERT" : "FERMÉ";
  v.g.setAttribute("aria-label", `Vanne V${i + 1} : ${open[i] ? "ouverte" : "fermée"}`);
}
vannes.forEach((_, i) => drawValve(i));

/* ---------- Manomètre ---------- */
const G = { cx: 870, cy: 162, a0: -135, a1: 135, max: 6 };
const pToDeg = (p) => G.a0 + (G.a1 - G.a0) * p / G.max;
{
  // arc rouge au-delà du trait
  const [ax, ay] = polaire(G.cx, G.cy, 52, pToDeg(CONFIG.redLine)), [bx, by] = polaire(G.cx, G.cy, 52, G.a1);
  dessiner("gaugeTicks", `<path d="M${ax} ${ay} A52 52 0 0 1 ${bx} ${by}" stroke="#b3170c" stroke-width="5" fill="none" opacity=".8"/>`);
  // graduations
  for (let p = 0; p <= G.max; p += .5) {
    const d = pToDeg(p), major = p % 1 === 0;
    const [x1, y1] = polaire(G.cx, G.cy, 56, d), [x2, y2] = polaire(G.cx, G.cy, major ? 46 : 51, d);
    dessiner("gaugeTicks", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f1a10" stroke-width="${major ? 2.2 : 1}"/>`);
    if (major) {
      const [tx, ty] = polaire(G.cx, G.cy, 37, d);
      dessiner("gaugeTicks", `<text x="${tx}" y="${ty + 4.5}" text-anchor="middle" font-weight="bold" font-size="13" fill="#1f1a10">${p}</text>`);
    }
  }
  // trait rouge peint
  const [x1, y1] = polaire(G.cx, G.cy, 60, pToDeg(CONFIG.redLine)), [x2, y2] = polaire(G.cx, G.cy, 42, pToDeg(CONFIG.redLine));
  dessiner("gaugeTicks", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c4150a" stroke-width="4" stroke-linecap="round"/>`);
}

/* ---------- Porte : verrous + volant ---------- */
[[788, 330], [788, 530], [952, 330], [952, 530]].forEach(([x, y]) => dessiner("doorDogs", `
  <rect x="${x - 10}" y="${y - 14}" width="20" height="28" rx="4" fill="#2a2c28" stroke="#111"/>
  <rect x="${x - 4}" y="${y - 20}" width="8" height="40" rx="3" fill="url(#chrome)" opacity=".7"/>`));
dessiner("doorRot", `
  <circle cx="870" cy="444" r="60" fill="none" stroke="#1a1c18" stroke-width="14"/>
  <circle cx="870" cy="444" r="60" fill="none" stroke="#9a9c94" stroke-width="9"/>`);
for (let d = 0; d < 360; d += 60) {
  const [x, y] = polaire(870, 444, 56, d), [kx, ky] = polaire(870, 444, 60, d + 30);
  dessiner("doorRot", `
    <line x1="870" y1="444" x2="${x}" y2="${y}" stroke="#1a1c18" stroke-width="9" stroke-linecap="round"/>
    <line x1="870" y1="444" x2="${x}" y2="${y}" stroke="#7c7f76" stroke-width="4" stroke-linecap="round"/>
    <circle cx="${kx}" cy="${ky}" r="4" fill="#2a2c28"/>`);
}
dessiner("doorRot", `
  <circle cx="870" cy="444" r="16" fill="#9a9c94" stroke="#111" stroke-width="2"/>
  <circle cx="870" cy="444" r="6" fill="#2a2c28"/>`);

/* ---------- Flux animés dans les tuyaux ---------- */
function showFlow(ids, kind) { ids.forEach((id) => dessiner("flow", `<path d="${SEG[id]}" class="flow ${kind}"/>`)); }
function clearFlow() { $("flow").replaceChildren(); }
const attendre = (secondes) => new Promise((r) => setTimeout(r, secondes * 1000));

/* ---------- Interactions ---------- */
let busy = false;

function toggleValve(i) {
  if (busy || estReussie()) return;
  open[i] = !open[i];
  sndValve();
  drawValve(i);
  gsap.to(vannes[i], { ang: open[i] ? 90 : 0, duration: .26, ease: EASE, onUpdate: () => drawValve(i) });
}
// Referme toutes les vannes (après un essai raté)
function resetValves() {
  open.fill(false);
  if (vannes.some((v) => v.ang)) sndValve();
  return gsap.to(vannes, { ang: 0, duration: .4, ease: EASE, onUpdate: () => vannes.forEach((_, i) => drawValve(i)) });
}
// L'eau du couloir revient à son niveau de départ
const eauDeDepart = () => gsap.to(etat, { eau: EAU_COULOIR, duration: .6, ease: "none" });

async function purge() {
  if (busy || estReussie()) return;
  busy = true;
  sndClunk();
  const cap = $("purgeCap");
  cap.setAttribute("transform", "translate(0,3)"); setTimeout(() => cap.removeAttribute("transform"), 180);
  const result = evaluate(open);

  if (result === "water") {
    // De l'eau arrive par le ballast 2 ou la cale : le couloir se remplit
    const w = [];
    if (open[2] && open[0] && open[1]) w.push("s3", "s2");
    if (open[4]) w.push("s6", "s5");
    showFlow(w, "water");
    sndGargle();
    $("scene").classList.add("shake");
    dire("TXT-01", "De l'eau ! Pas par là… Il faut de l'air pour chasser l'eau.");
    await gsap.to(etat, { eau: EAU_PLEIN, duration: 2.2, ease: EASE });
    await attendre(.5);
    $("scene").classList.remove("shake");
    clearFlow();
    await Promise.all([resetValves(), eauDeDepart()]);
    busy = false;

  } else if (result === "none") {
    // Pas de chemin jusqu'au couloir : l'air s'arrête en route
    const a = [];
    if (open[0]) a.push("s1");
    if (open[3]) a.push("s4");
    showFlow(a, "air");
    sndHissDie();
    dire("TXT-02", "Rien ne passe. Il faut un chemin jusqu'au couloir.");
    await gsap.to("#flow", { opacity: 0, duration: 1.6, ease: "none" });
    clearFlow(); gsap.set("#flow", { clearProps: "opacity" });
    await resetValves();
    busy = false;

  } else if (!CONFIG.sealed) {
    // L'air chasse l'eau… mais la salle inondée est restée ouverte : l'eau revient
    showFlow(open[0] && open[1] ? ["s1", "s2"] : ["s4", "s5"], "air");
    sndPressure();
    await gsap.to(etat, { air: .35, duration: .7, ease: "none" });
    dire("TXT-03", "L'aiguille retombe… Ça tourne !");
    await gsap.to(etat, { pression: 2.4, eau: 0, duration: 1.4, ease: EASE });
    clearFlow();
    showFlow(["s2", "s5"], "water");
    sndGargle();
    $("scene").classList.add("shake");
    dire("GEO-05", "Ça ne sert à rien, elle rentre aussi vite que je la vide.");
    await Promise.all([
      gsap.to(etat, { eau: EAU_PLEIN, pression: CONFIG.startPressure, duration: 2.2, ease: EASE }),
      gsap.to(etat, { air: 0, duration: 2.2, ease: "none" }),
    ]);
    await attendre(1.2);
    $("scene").classList.remove("shake");
    clearFlow();
    await Promise.all([resetValves(), eauDeDepart()]);
    busy = false;

  } else {
    // Réussite : l'air chasse l'eau, la pression retombe, le volant de la porte tourne
    // (busy reste vrai → interface figée). Validée tout de suite : quitter pendant l'animation ne perd rien
    terminer({ valves: open.slice() });
    showFlow(open[0] && open[1] ? ["s1", "s2"] : ["s4", "s5"], "air");
    sndPressure();
    await gsap.to(etat, { air: .35, duration: .7, ease: "none" });
    dire("TXT-03", "L'aiguille retombe… Ça tourne !");
    await gsap.to(etat, { pression: CONFIG.donePressure, eau: 0, duration: 1.8, ease: EASE });
    dire("GEO-06", "Sous la ligne… Le verrou a lâché !");
    sndClunk();
    await gsap.to(etat, { porte: 540, duration: 2, ease: EASE });
    sndClunk();
    document.querySelectorAll(".flow").forEach((f) => f.classList.add("still"));
  }
}

// Volant de la porte : bloqué tant que le couloir est inondé (il tressaute)
async function doorClick() {
  if (busy || estReussie()) return;
  busy = true;
  sndCreak();
  dire("GEO-03", "Verrouillée. Tant que l'eau est au-dessus de la ligne, elle ne s'ouvrira pas.");
  const secousse = { k: 0 };
  await gsap.to(secousse, {
    k: 1, duration: .7, ease: "none",
    onUpdate: () => { etat.porte = Math.sin(secousse.k * Math.PI * 3) * 5 * (1 - secousse.k); },
  });
  etat.porte = 0;
  busy = false;
}

function act(name) {
  if (name === "purge") purge();
  else if (name === "door") doorClick();
  else if (name && name[0] === "v") toggleValve(+name.slice(1));
}
document.querySelectorAll("[data-act]").forEach((n) => n.addEventListener("click", () => act(n.getAttribute("data-act"))));
const focusables = [...vannes.map((v) => v.g), $("purge"), $("doorWheel")];
document.addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "5") { toggleValve(+e.key - 1); return; }
  const cur = document.activeElement;
  if ((e.key === "Enter" || e.key === " ") && cur?.getAttribute?.("data-act")) {
    e.preventDefault(); act(cur.getAttribute("data-act")); return;
  }
  const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (dir) {
    e.preventDefault();
    const i = focusables.indexOf(cur);
    focusables[(i < 0 ? 0 : i + dir + focusables.length) % focusables.length].focus();
  }
});
// Le son démarre au premier clic ou à la première touche
document.addEventListener("pointerdown", () => son.demarrer() && ambiance());
document.addEventListener("keydown", () => son.demarrer() && ambiance());

/* ---------- Sons (Tone.js, voir js/commun.js) ---------- */
// Fond : ronflement 50 Hz + grondement sourd de la coque
function ambiance() {
  son.fondNote({ frequence: 50, volume: .015 });
  son.fondBruit({ filtre: "lowpass", frequence: 140, q: .7, volume: .07 });
}
const PORTE_METAL = "../sons/effets/porte-metal.mp3"; // chemin depuis enigmes/
// Vanne qu'on tourne : un morceau du son de porte métallique (debut / duree en secondes)
const sndValve = () => son.fichier(PORTE_METAL, { debut: .9, duree: .7, volume: .6, vitesse: 1.15 });
// Coup sourd (bouton, verrou)
function sndClunk() {
  son.bruit({ frequence: 300, q: 1.2, duree: .22, volume: .6 });
  son.note({ forme: "square", frequence: 70, vers: 40, duree: .2, volume: .2 });
}
const sndGargle = () => son.gargouillis();
// Sifflement d'air qui s'éteint
function sndHissDie() {
  if (!son.pret) return;
  const { Tone } = son, t = son.maintenant();
  const volume = new Tone.Gain(.22).connect(son.sortie);
  const filtre = new Tone.Filter({ type: "highpass", frequency: 3000, Q: .7 }).connect(volume);
  const bruit = new Tone.Noise("white").connect(filtre);
  volume.gain.exponentialRampToValueAtTime(.001, t + 1.7);
  filtre.frequency.exponentialRampToValueAtTime(1200, t + 1.7);
  bruit.start(t).stop(t + 1.8);
}
// Gros sifflement de pression qui retombe
const sndPressure = () => son.bruit({ filtre: "highpass", frequence: 2200, q: .6, duree: 2.3, volume: .32, attaque: .1 });
// Grincement du volant bloqué
function sndCreak() {
  if (!son.pret) return;
  const { Tone } = son, t = son.maintenant();
  const volume = new Tone.Gain(.0001).connect(son.sortie);
  const osc = new Tone.Oscillator(120, "sawtooth").connect(new Tone.Filter({ type: "bandpass", frequency: 800, Q: 5 }).connect(volume));
  const vibrato = new Tone.LFO(11, 90, 150).connect(osc.frequency); // 120 Hz ± 30, 11 fois par seconde
  volume.gain.linearRampToValueAtTime(.3, t + .1);
  volume.gain.exponentialRampToValueAtTime(.001, t + .8);
  osc.start(t).stop(t + .85);
  vibrato.start(t).stop(t + .85);
  son.note({ forme: "square", frequence: 60, vers: 45, duree: .15, volume: .15, dans: .65 });
}

/* ---------- Boucle : redessine ce qui bouge ---------- */
const needle = $("gaugeNeedle"), sasFill = $("sasFill"), sasAir = $("sasAir"), doorRot = $("doorRot");
function loop(now) {
  // l'aiguille tremble tant que la pression est haute
  const jitter = (REDUIT || estReussie()) ? 0 : (Math.sin(now / 90) + Math.sin(now / 37)) * .03 * etat.pression / CONFIG.startPressure;
  needle.setAttribute("transform", `rotate(${pToDeg(etat.pression + jitter)} ${G.cx} ${G.cy})`);
  // eau et air dans la case COULOIR
  sasFill.setAttribute("y", 368 - etat.eau);
  sasFill.setAttribute("height", etat.eau);
  sasAir.setAttribute("opacity", etat.air);
  doorRot.setAttribute("transform", `rotate(${etat.porte} 870 444)`);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- Auto-vérification de la logique (console uniquement) ---------- */
console.assert(evaluate([true, true, false, false, false]) === "air", "solution В1+В2");
console.assert(evaluate([false, false, false, true, true]) === "water", "piège В4+В5 (cale)");
console.assert(evaluate([true, true, true, false, false]) === "water", "piège В3 laissée ouverte");
console.assert(evaluate([false, false, false, false, false]) === "none", "tout fermé");
console.assert(evaluate([true, false, true, true, false]) === "none", "pas de chemin");
console.assert(evaluate([false, false, false, false, true]) === "water", "В5 seule");
