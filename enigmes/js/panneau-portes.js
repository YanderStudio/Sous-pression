// Énigme « Panneau de commande des portes » (enigmes/interface-panneau-portes.html).
// Huit interrupteurs ouvrent / ferment les portes étanches ; le schéma montre le sous-marin vu de dessus.
import { gsap } from "gsap";
import { $, dessiner, PARAMS, REDUIT, demarrerEnigme, envoyer, dire, secouer, son } from "./commun.js";

/* =========================================================
   CONFIGURATION
   taskId : identifiant envoyé au jeu
   doors  : portes commandées par le pupitre (clé envoyée au jeu, numéro, nom sur la plaque)
   leak   : compartiment qui fait eau (voyant rouge sur le tableau)

   Le pupitre n'a pas de « solution » à lui seul : il envoie au jeu l'état des portes
   à chaque changement, { type: "doorState", id, closed: ["comp6", …] }.
   L'énigme 1 (purge du couloir, interface-porte-etanche.html) ne réussit que si la porte
   du compartiment 6 (salle inondée) est fermée. Une porte fermée ici est verrouillée dans
   le jeu jusqu'à ce qu'on la rouvre ici. Rouvrir le compartiment 6 une fois le couloir
   vidé le noie de nouveau.

   Adresse : ?fermees=comp6,batteries (portes déjà fermées), ?purge=1 (couloir déjà vidé),
             ?son=0 (sans son), ?reduit=1 (mouvements réduits)
   ========================================================= */
const CONFIG = {
  taskId: "panneau-portes",
  doors: [
    { key: "commandes",     num: "1", name: "COMMANDES" },
    { key: "poste-central", num: "2", name: "POSTE CENTRAL" },
    { key: "batteries",     num: "3", name: "BATTERIES" },
    { key: "machines",      num: "4", name: "MACHINES" },
    { key: "capsules",      num: "5", name: "CAPSULES" },
    { key: "comp6",         num: "6", name: "COMPARTIMENT 6" },
    { key: "comp7",         num: "7", name: "COMPARTIMENT 7" },
    { key: "sas",           num: "S", name: "SAS DE LA SOUTE" },
  ],
  leak: "comp6",
};
demarrerEnigme(CONFIG.taskId);
if (REDUIT) document.documentElement.classList.add("reduce");

/* ---------- État ---------- */
const closed = new Set((PARAMS.get("fermees") || "").split(",").filter((k) => CONFIG.doors.some((d) => d.key === k)));
let purged = PARAMS.get("purge") === "1"; // couloir vidé (énigme 1 réussie)

/* ---------- Schéma vu de dessus ----------
   Même disposition que le modèle 3D (models/salles/*.glb) et la carte du jeu (img/carte/plan-dessus.svg),
   à l'échelle : 12 unités du schéma par mètre, poupe à gauche.
   Couloir au milieu ; côté bâbord (haut) : 1, 6, 7 (salle vide, avec le sas S de l'échelle de la soute) ;
   côté tribord (bas) : 2, 4 ; 3 (batteries) à la poupe, 5 (capsules) à la proue.
   Seuls les numéros y figurent : c'est sur les plaques des interrupteurs qu'on retrouve les noms.
   d = contour de la salle ; lx, ly = position du numéro. */
const ROOMS = {
  batteries:       { num: "3", d: "M203 156 H188 L104 180 V272 L188 296 H203 Z", lx: 150, ly: 234 },
  commandes:       { num: "1", d: "M203 156 H377 V216 H203 Z", lx: 290, ly: 194 },
  comp6:           { num: "6", d: "M377 156 H548 V216 H377 Z", lx: 462, ly: 194 },
  sas:             { num: "S", d: "M548 190 H582 V216 H548 Z", lx: 565, ly: 201 },
  comp7:           { num: "7", d: "M548 156 H743 V216 H582 V190 H548 Z", lx: 662, ly: 194 },
  "poste-central": { num: "2", d: "M203 236 H499 V296 H203 Z", lx: 351, ly: 274 },
  machines:        { num: "4", d: "M499 236 H801 V296 H499 Z", lx: 650, ly: 274 },
  capsules:        { num: "5", d: "M743 156 H800 C864 156 908 186 908 226 C908 266 864 296 801 296 V216 H743 Z", lx: 850, ly: 234 },
};
const LEAK = { x: 534, y: 170 }; // voyant de la voie d'eau (salle inondée)
// Porte de chaque salle sur le couloir, à sa place dans le modèle 3D : segment [x1, y1, x2, y2]
const DOORS = {
  batteries:       [203, 219, 203, 233],
  commandes:       [262, 216, 284, 216],
  comp6:           [511, 216, 533, 216],
  sas:             [557, 216, 577, 216],
  comp7:           [586, 216, 608, 216],
  "poste-central": [262, 236, 284, 236],
  machines:        [511, 236, 533, 236],
  capsules:        [801, 219, 801, 233],
};

// Couloir (inondé tant que la purge n'est pas faite)
dessiner("map", `<rect x="203" y="216" width="598" height="20" fill="#f1ead6"/>`);
const corridorWater = dessiner("map", `
  <g clip-path="url(#corrClip)">
    <rect class="water" x="203" y="216" width="630" height="20" fill="url(#wavePat)" opacity=".85"/>
  </g>`);
dessiner("map", `<text x="640" y="230" text-anchor="middle" font-weight="bold" font-size="10" fill="#1e201c" letter-spacing="3" opacity=".75">COULOIR</text>`);

// Salles, numéros et portes
const doorMarks = {};
for (const [key, r] of Object.entries(ROOMS)) {
  const inondee = key === CONFIG.leak;
  if (inondee) {
    dessiner(document.querySelector("defs"), `<clipPath id="leakClip"><path d="${r.d}"/></clipPath>`);
    dessiner("map", `<g clip-path="url(#leakClip)"><rect class="water" x="90" y="150" width="840" height="160" fill="url(#wavePat)" opacity=".85"/></g>`);
  }
  dessiner("map", `<path d="${r.d}" fill="none" stroke="#1e201c" stroke-width="2" stroke-linejoin="round"/>`);
  if (inondee) {
    dessiner("map", `
      <circle class="leak" cx="${LEAK.x}" cy="${LEAK.y}" r="9" fill="#c8241a" opacity=".5" filter="url(#glow)"/>
      <circle class="leak" cx="${LEAK.x}" cy="${LEAK.y}" r="6" fill="#e0352a" stroke="#3a0a06"/>`);
  }
  dessiner("map", `<text x="${r.lx}" y="${r.ly + 8}" text-anchor="middle" font-weight="900" font-size="${r.num === "S" ? 16 : 22}" fill="#1e201c">${r.num}</text>`);
  // ouverture dans la cloison (porte ouverte) / trait épais (porte fermée)
  const [x1, y1, x2, y2] = DOORS[key];
  dessiner("map", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f1ead6" stroke-width="4"/>`);
  doorMarks[key] = dessiner("map", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1e201c" stroke-width="7"/>`);
}

/* ---------- Interrupteurs ---------- */
// Les 8 interrupteurs côte à côte. Dans chaque colonne, de haut en bas :
// numéro de la salle, voyant (vert = fermée, ambre = ouverte), OUV., levier, FERM.
const COL = { x: 66, y: 346, largeur: 101, ecart: 8.5, hauteur: 240 };
const switches = {};
CONFIG.doors.forEach((d, i) => {
  const x = COL.x + i * (COL.largeur + COL.ecart), y = COL.y, w = COL.largeur, h = COL.hauteur, cx = x + w / 2;
  const py = y + 160; // pivot du levier, au milieu de la fente
  const g = dessiner("switches", `
    <g class="hot" tabindex="0" role="switch" data-key="${d.key}">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>
      <rect class="ring" x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="8"/>
      <rect x="${x + 3}" y="${y + 5}" width="${w}" height="${h}" rx="8" fill="#000" opacity=".35" filter="url(#soft)"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#3d4538" stroke="#1a1e17" stroke-width="2"/>
      <!-- plaque du numéro -->
      <rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="34" rx="2" fill="url(#paper)" stroke="#2a2c26"/>
      <text x="${cx}" y="${y + 36}" text-anchor="middle" font-weight="bold" font-size="24" fill="#1e201c">${d.num}</text>
      <!-- voyant d'état, fin anneau noir autour -->
      <circle class="voyant" cx="${cx}" cy="${y + 76}" r="13" stroke="#111" stroke-width="2.5"/>
      <!-- levier : OUV. en haut, FERM. en bas -->
      <text x="${cx}" y="${y + 113}" text-anchor="middle" font-weight="bold" font-size="11" fill="#d8d2bf" letter-spacing="1">OUV.</text>
      <rect x="${cx - 8}" y="${y + 122}" width="16" height="76" rx="4" fill="#141512"/>
      <text x="${cx}" y="${y + 222}" text-anchor="middle" font-weight="bold" font-size="11" fill="#d8d2bf" letter-spacing="1">FERM.</text>
      <g class="levier">
        <rect x="${cx - 3}" y="${py - 28}" width="6" height="28" rx="2" fill="#2a2c28"/>
        <circle cx="${cx}" cy="${py - 28}" r="9" fill="#a5251a" stroke="#3a0a06" stroke-width="1.5"/>
      </g>
    </g>`);
  switches[d.key] = {
    d, g,
    lever: g.querySelector(".levier"),
    lamp: g.querySelector(".voyant"),
    ang: closed.has(d.key) ? 180 : 0,
    px: cx, py,
  };
  g.addEventListener("click", () => { son.demarrer() && ambiance(); toggle(d.key); });
});

function drawSwitch(key) {
  const s = switches[key], isClosed = closed.has(key);
  s.lever.setAttribute("transform", `rotate(${s.ang} ${s.px} ${s.py})`);
  s.lamp.setAttribute("fill", isClosed ? "#5fbf4a" : "#e0a63a"); // voyant vert = fermée, ambre = ouverte
  s.g.setAttribute("aria-checked", isClosed ? "true" : "false");
  s.g.setAttribute("aria-label", `Porte ${s.d.num}, ${s.d.name.toLowerCase()} : ${isClosed ? "fermée" : "ouverte"}`);
  doorMarks[key].setAttribute("opacity", isClosed ? 1 : 0);
}
function drawCorridor() { corridorWater.setAttribute("opacity", purged ? 0 : 1); }
CONFIG.doors.forEach((d) => drawSwitch(d.key));
drawCorridor();

/* ---------- Interactions ---------- */
const busy = new Set();
async function toggle(key) {
  if (busy.has(key)) return;
  busy.add(key);
  const s = switches[key];
  const closing = !closed.has(key);
  if (closing) closed.add(key); else closed.delete(key);
  sndLever();
  sndDoor(closing);
  // le levier bascule (animation GSAP)
  await gsap.to(s, { ang: closing ? 180 : 0, duration: REDUIT ? 0 : .22, ease: "power1.inOut", onUpdate: () => drawSwitch(key) });
  drawSwitch(key);
  envoyer({ type: "doorState", id: CONFIG.taskId, closed: [...closed] });

  if (key === CONFIG.leak) {
    if (closing) {
      dire("TXT-04", "Le compartiment 6 est fermé. L'eau ne viendra plus de là.", { duree: 3800 });
    } else if (purged) {
      // La salle inondée rouverte : l'eau envahit de nouveau le couloir
      purged = false;
      drawCorridor();
      sndGargle();
      secouer(1400);
      dire("TXT-05", "Non ! L'eau de la salle inondée envahit de nouveau le couloir…", { duree: 3800 });
    }
  }
  busy.delete(key);
}

/* ---------- Clavier ---------- */
const order = CONFIG.doors.map((d) => switches[d.key].g);
document.addEventListener("keydown", (e) => {
  son.demarrer() && ambiance();
  const cur = document.activeElement;
  const i = order.indexOf(cur);
  const n = CONFIG.doors.findIndex((d) => d.num.toLowerCase() === e.key.toLowerCase());
  if (n >= 0) { toggle(CONFIG.doors[n].key); order[n].focus(); return; }
  if ((e.key === "Enter" || e.key === " ") && i >= 0) { e.preventDefault(); toggle(cur.getAttribute("data-key")); return; }
  const dir = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (dir) {
    e.preventDefault();
    order[((i < 0 ? 0 : i + dir) % order.length + order.length) % order.length].focus();
  }
});
document.addEventListener("pointerdown", () => son.demarrer() && ambiance());

/* ---------- Sons (Tone.js, voir js/commun.js) ---------- */
const ambiance = () => son.fondNote({ frequence: 50, volume: .015 }); // ronflement électrique

// Clac du levier
function sndLever() {
  son.bruit({ frequence: 1800, q: 2, duree: .1, volume: .5 });
  son.note({ forme: "square", frequence: 160, vers: 90, duree: .08, volume: .12 });
}
// Vérins hydrauliques au loin, puis porte qui claque (en fermant)
function sndDoor(closing) {
  if (!son.pret) return;
  const { Tone } = son, t = son.maintenant() + .15;
  const volume = new Tone.Gain(.0001).connect(son.sortie);
  const filtre = new Tone.Filter(closing ? 500 : 900, "lowpass").connect(volume);
  const bruit = new Tone.Noise("white").connect(filtre);
  volume.gain.linearRampToValueAtTime(.18, t + .3);
  volume.gain.exponentialRampToValueAtTime(.001, t + 1.3);
  filtre.frequency.setValueAtTime(closing ? 500 : 900, t);
  filtre.frequency.linearRampToValueAtTime(closing ? 900 : 500, t + 1.2);
  bruit.start(t).stop(t + 1.4);
  if (closing) {
    son.bruit({ filtre: "lowpass", frequence: 220, duree: .45, volume: .7, dans: 1.4 });
    son.note({ frequence: 60, vers: 38, duree: .5, volume: .4, dans: 1.4 });
  }
}
// L'eau envahit le couloir (son commun, voir js/commun.js)
const sndGargle = () => son.gargouillis();
