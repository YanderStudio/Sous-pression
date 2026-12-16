// Énigme « Fuite de la conduite d'air » (enigmes/interface-fuite.html), dans la soute.
// Réussie, elle rend du temps avant l'implosion (voir js/salles/soute.js et js/commun/pression.js).
import { gsap } from "gsap";
import { $, polaire, dessiner, REDUIT, demarrerEnigme, terminer, estReussie, dire, son } from "./commun.js";

/* =========================================================
   CONFIGURATION
   tours        : tours de volant pour fermer complètement la vanne d'arrêt
   pression     : pression de la conduite, vanne ouverte (kgf/cm²)
   seuilCollier : pression maximale pour pouvoir poser le collier (au-delà, le jet le repousse)

   SOLUTION : fermer la vanne (2 tours dans le sens des aiguilles d'une montre),
              poser le collier sur la fissure, puis rouvrir la vanne.
     – collier posé vanne ouverte : le jet le repousse (FUI-01)
   ========================================================= */
const CONFIG = {
  taskId: "fuite-soute",
  tours: 2,
  pression: 150,
  seuilCollier: 10,
};
demarrerEnigme(CONFIG.taskId);

const FERME = CONFIG.tours * 360; // angle du volant vanne fermée
const VOLANT = { cx: 231, cy: 180 };
const FISSURE = { x: 682, y: 334 };
const CAISSE = { x: 875, y: 442 }; // centre du collier posé sur la caisse

/* ---------- État ---------- */
let angle = 0;           // 0 = vanne grande ouverte, FERME = fermée
let collierPose = false;
let ditFermee = false;   // FUI-02 déjà dit

const ouverture = () => 1 - angle / FERME;
const pression = () => CONFIG.pression * ouverture();
// Débit de la fuite (0 à 1) : collier posé = plus rien
const debit = () => collierPose ? 0 : ouverture();

/* ---------- Décor ---------- */
// membrures de la coque
for (let x = 40; x < 1000; x += 120) dessiner("membrures", `
  <rect x="${x}" y="0" width="16" height="560" fill="#2c3429" opacity=".7"/>
  <rect x="${x}" y="0" width="3" height="560" fill="#5c6a58" opacity=".4"/>`);
// brides et colliers de fixation de la conduite
[90, 380, 560, 830].forEach((x) => dessiner("brides", `
  <rect x="${x - 7}" y="304" width="14" height="60" rx="3" fill="url(#steel)"/>
`));
// rayons du volant
[0, 72, 144, 216, 288].forEach((d) => {
  const [x, y] = polaire(VOLANT.cx, VOLANT.cy, 60, d);
  dessiner("rayons", `<line x1="${VOLANT.cx}" y1="${VOLANT.cy}" x2="${x}" y2="${y}" stroke="#8e1c12" stroke-width="7" stroke-linecap="round"/>`);
});
// graduations du manomètre : 0 à 200 kgf/cm², trait rouge à partir de 160
const MANO = { cx: 470, cy: 190, a0: -120, a1: 120, max: 200 };
const pToDeg = (p) => MANO.a0 + (MANO.a1 - MANO.a0) * p / MANO.max;
for (let p = 0; p <= MANO.max; p += 10) {
  const majeur = p % 50 === 0;
  const [x1, y1] = polaire(MANO.cx, MANO.cy, 50, pToDeg(p)), [x2, y2] = polaire(MANO.cx, MANO.cy, majeur ? 41 : 46, pToDeg(p));
  dessiner("manoTicks", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${p >= 160 ? "#b3170c" : "#1f1a10"}" stroke-width="${majeur ? 2.2 : 1}"/>`);
  if (majeur) {
    const [tx, ty] = polaire(MANO.cx, MANO.cy, 31, pToDeg(p));
    dessiner("manoTicks", `<text x="${tx}" y="${ty + 4}" text-anchor="middle" font-weight="bold" font-size="11" fill="#1f1a10">${p}</text>`);
  }
}

/* ---------- Affichage ---------- */
const volantRot = $("volantRot"), volant = $("volant"), aiguille = $("manoNeedle"), jet = $("jet"), etatVanne = $("etatVanne");
let sifflement = null; // son de la fuite (créé au premier clic)
let pressionAffichee = pression();

function maj() {
  volantRot.setAttribute("transform", `rotate(${angle} ${VOLANT.cx} ${VOLANT.cy})`);
  const pourcent = Math.round(angle / FERME * 100);
  volant.setAttribute("aria-valuenow", pourcent);
  volant.setAttribute("aria-valuetext", pourcent >= 100 ? "vanne fermée" : pourcent <= 0 ? "vanne ouverte" : `fermée à ${pourcent} %`);
  etatVanne.textContent = pourcent >= 100 ? "FERMÉE" : pourcent <= 0 ? "OUVERTE" : `FERMÉE ${pourcent} %`;

  // jet : plus petit et plus pâle quand le débit baisse
  const d = debit();
  jet.setAttribute("transform", `translate(${FISSURE.x} 312) scale(${0.15 + 0.85 * d}) translate(${-FISSURE.x} -312)`);
  jet.setAttribute("opacity", d < 0.02 ? 0 : Math.min(1, 0.35 + d));
  sifflement?.volume.rampTo(0.22 * d, 0.1);
}

// L'aiguille du manomètre suit la pression avec un peu de retard (et tremble tant que ça fuit)
gsap.ticker.add(() => {
  pressionAffichee += (pression() - pressionAffichee) * 0.08;
  const tremble = REDUIT ? 0 : (Math.random() - 0.5) * 3 * debit();
  aiguille.setAttribute("transform", `rotate(${pToDeg(pressionAffichee) + tremble} ${MANO.cx} ${MANO.cy})`);
});

/* ---------- Règles ---------- */
function verifier() {
  if (estReussie()) return;
  if (angle >= FERME && !collierPose && !ditFermee) {
    ditFermee = true;
    dire("FUI-02", "L'air est coupé, la pression retombe. Je peux poser le collier.");
  }
  if (collierPose && ouverture() >= 0.98) reussir();
}

function reussir() {
  terminer({});
  sifflement?.volume.rampTo(0, 0.4);
  son.note({ frequence: 520, vers: 780, duree: 0.25, volume: 0.08 });
  dire("FUI-04", "Plus un sifflement. Ça nous laisse un peu de temps.");
}

/* ---------- Volant (souris, doigt, molette, clavier) ---------- */
const svg = $("scene");
function pointSvg(e) {
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
let grince = 0;
function tourner(delta) {
  if (estReussie()) return;
  const avant = angle;
  angle = Math.max(0, Math.min(FERME, angle + delta));
  if (angle === avant) return;
  grince += Math.abs(angle - avant);
  if (grince > 40) { grince = 0; sndVolant(); }
  if (angle === FERME || angle === 0) sndButee();
  maj();
  verifier();
}
let dernierAngle = null;
volant.addEventListener("pointerdown", (e) => {
  volant.setPointerCapture(e.pointerId);
  const p = pointSvg(e);
  dernierAngle = Math.atan2(p.y - VOLANT.cy, p.x - VOLANT.cx);
  document.body.classList.add("dragging");
});
volant.addEventListener("pointermove", (e) => {
  if (dernierAngle === null) return;
  const p = pointSvg(e), a = Math.atan2(p.y - VOLANT.cy, p.x - VOLANT.cx);
  let d = (a - dernierAngle) * 180 / Math.PI;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  dernierAngle = a;
  tourner(d); // sens des aiguilles d'une montre = fermer
});
const lacher = () => { dernierAngle = null; document.body.classList.remove("dragging"); };
volant.addEventListener("pointerup", lacher);
volant.addEventListener("pointercancel", lacher);
volant.addEventListener("wheel", (e) => { e.preventDefault(); tourner(e.deltaY > 0 ? 20 : -20); }, { passive: false });
volant.addEventListener("keydown", (e) => {
  const d = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30, End: FERME, Home: -FERME }[e.key];
  if (d) { e.preventDefault(); tourner(d); }
});

/* ---------- Collier ---------- */
const collier = $("collier");
async function poserCollier() {
  if (collierPose || estReussie()) return;
  if (pression() > CONFIG.seuilCollier) {
    // le jet repousse le collier
    sndClac();
    dire("FUI-01", "Ça souffle trop fort, impossible de poser le collier. Il faut couper l'air.");
    if (!REDUIT) {
      gsap.timeline()
        .to("#collierCorps", { x: FISSURE.x - CAISSE.x + 40, y: FISSURE.y - CAISSE.y, duration: 0.35, ease: "power2.out" })
        .to("#collierCorps", { x: 0, y: 0, rotation: 8, svgOrigin: `${CAISSE.x} ${CAISSE.y}`, duration: 0.3, ease: "power2.in" })
        .to("#collierCorps", { rotation: 0, svgOrigin: `${CAISSE.x} ${CAISSE.y}`, duration: 0.4, ease: "elastic.out(1, .4)" });
    }
    return;
  }
  collierPose = true;
  collier.setAttribute("aria-label", "Collier posé sur la fissure");
  collier.removeAttribute("tabindex");
  collier.classList.remove("hot");
  await gsap.to("#collierCorps", { x: FISSURE.x - CAISSE.x, y: FISSURE.y - CAISSE.y, duration: REDUIT ? 0 : 0.6, ease: "power2.inOut" });
  sndClac();
  dire("FUI-03", "Le collier tient. Il reste à rouvrir la vanne.");
  volant.focus();
  maj();
  verifier();
}
collier.addEventListener("click", poserCollier);
collier.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); poserCollier(); } });

/* ---------- Sons (Tone.js, voir js/commun.js) ---------- */
function ambiance() {
  son.fondBruit({ filtre: "lowpass", frequence: 140, q: 0.7, volume: 0.06 });           // grondement de la coque
  sifflement = son.fondBruit({ filtre: "highpass", frequence: 2600, q: 0.7, volume: 0 }); // la fuite
  maj();
}
// Le sifflement démarre dès l'ouverture (sinon au premier clic, si le navigateur bloque le son)
if (son.demarrer()) ambiance();
document.addEventListener("pointerdown", () => son.demarrer() && ambiance());
document.addEventListener("keydown", () => son.demarrer() && ambiance());
const sndVolant = () => son.bruit({ frequence: 700 + Math.random() * 400, q: 5, duree: 0.12, volume: 0.12, attaque: 0.02 });
const sndButee = () => son.note({ forme: "square", frequence: 90, vers: 60, duree: 0.12, volume: 0.15 });
function sndClac() {
  son.bruit({ frequence: 1200, q: 2, duree: 0.08, volume: 0.4 });
  son.note({ forme: "square", frequence: 180, vers: 120, duree: 0.1, volume: 0.12 });
}

maj();
