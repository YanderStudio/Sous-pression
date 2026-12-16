// Énigme « Collecteur des pompes » (enigmes/interface-collecteur-pompes.html).
// Ouvrir le refoulement à la mer et la bonne aspiration, puis démarrer la pompe pour vider un compartiment.
import { $, plusTard, polaire, dessiner, PARAMS, REDUIT, demarrerEnigme, terminer, estReussie, dire, son } from "./commun.js";

/* =========================================================
   CONFIGURATION
   taskId        : identifiant envoyé au jeu
   powered       : courant présent (batteries rétablies à l'E3). true par défaut pour tester.
                   Surchargé par ?power=1 / ?power=0, ou par postMessage { type:"setPower", on:true }
   drainTime     : durée de vidange d'un compartiment (s)
   compartiments : état de chaque compartiment desservi par une aspiration
                   flooded = inondé ; sealed = étanche (false = ouvert à la mer, l'eau revient)
   Solution (avec la config par défaut) : REFOULEMENT À LA MER ouvert + aspiration 5 seule, puis MARCHE.
   ========================================================= */
const CONFIG = {
  taskId: "pompes-collecteur",
  powered: true,
  drainTime: 6,
  compartiments: {
    3: { flooded: false },
    4: { flooded: false },
    5: { flooded: true, sealed: true },
    6: { flooded: true, sealed: false },
  },
};
if (PARAMS.get("power") === "1" || PARAMS.get("power") === "0") CONFIG.powered = PARAMS.get("power") === "1";
demarrerEnigme(CONFIG.taskId);

/* ---------- Logique (fonction pure) ---------- */
// open : numéros des aspirations ouvertes ; comps : CONFIG.compartiments
function outcome(powered, outlet, open, comps) {
  if (!powered) return "nopower";
  if (!outlet) return "hammer";                                                // refoulement fermé
  if (open.some((n) => comps[n].flooded && !comps[n].sealed)) return "lost";   // l'eau revient de la mer
  if (!open.length || open.some((n) => !comps[n].flooded)) return "dry";       // la pompe aspire de l'air
  return "ok";
}

/* ---------- Décor ---------- */
// coulures de rouille, soudures, crasse au sol
[[56, 70], [208, 120], [436, 90], [664, 150], [778, 60], [968, 110]].forEach(([x, len]) =>
  dessiner("wallDirt", `<path d="M${x} 38 q2 ${len / 2} -1 ${len}" stroke="#7a3e14" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/>`));
dessiner("wallDirt", `
  <path d="M0 300 L600 300" stroke="#2a3229" stroke-width="3" stroke-dasharray="5 3" opacity=".6"/>
  <path d="M600 48 L600 222" stroke="#2a3229" stroke-width="3" stroke-dasharray="5 3" opacity=".5"/>
  <rect x="0" y="580" width="1000" height="60" fill="#0b0d09" opacity=".35" filter="url(#soft)"/>`);

// brides du collecteur
[110, 190, 310, 430, 550, 630].forEach((x) => dessiner("collectorBolts", `
  <rect x="${x - 5}" y="464" width="10" height="52" rx="2" fill="#2a3229"/>
  <circle cx="${x}" cy="469" r="2.5" fill="url(#chrome)"/>
  <circle cx="${x}" cy="511" r="2.5" fill="url(#chrome)"/>`));
[[684, 252], [716, 252], [684, 328], [716, 328]].forEach(([x, y]) =>
  dessiner("sightBolts", `<circle cx="${x}" cy="${y}" r="2.5" fill="#5a4416"/>`));
// ailettes du moteur
for (let x = 790; x < 930; x += 9) dessiner("motorFins", `<line x1="${x}" y1="455" x2="${x}" y2="525" stroke="#2a3329" stroke-width="3"/>`);

// indicateur de débit : graduations + aiguille (0 en bas à gauche)
for (let i = 0; i <= 5; i++) {
  const a = -120 + 36 * i, [x1, y1] = polaire(700, 290, 15, a), [x2, y2] = polaire(700, 290, i % 5 ? 12 : 10, a);
  dessiner("flowDial", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f1a10" stroke-width="${i % 5 ? 1 : 1.8}"/>`);
}
const flowNeedle = dessiner("flowDial", `<path d="M698.8 293 L700 276 L701.2 293 Z" fill="#b3170c"/>`);
dessiner("flowDial", `<circle cx="700" cy="290" r="2.5" fill="#1c1a18"/>`);

// accouplement (tourne avec le moteur)
const coup = dessiner("coupling", `
  <g>
    <circle cx="765" cy="490" r="14" fill="url(#chrome)"/>
    ${[0, 90, 180, 270].map((a) => { const [x, y] = polaire(765, 490, 12, a); return `<line x1="765" y1="490" x2="${x}" y2="${y}" stroke="#222" stroke-width="2.5"/>`; }).join("")}
    <circle cx="765" cy="490" r="3" fill="#222"/>
  </g>`);

/* ---------- Commandes accessibles ---------- */
function ctl(g, fn) {
  g.setAttribute("class", "ctl"); g.setAttribute("tabindex", "0"); g.setAttribute("role", "button");
  g.addEventListener("click", fn);
  g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } });
}
// Volant à 5 rayons + repère clair sur la jante ; renvoie le groupe qui tourne
function wheel(parent, cx, cy, r, rim, spoke) {
  const [mx, my] = polaire(cx, cy, r, 0);
  const rayons = [0, 72, 144, 216, 288].map((a) => {
    const [x, y] = polaire(cx, cy, r, a);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${spoke}" stroke-width="5" stroke-linecap="round"/>`;
  }).join("");
  dessiner(parent, `<circle cx="${cx + 3}" cy="${cy + 4}" r="${r}" fill="none" stroke="#000" stroke-width="9" opacity=".45" filter="url(#soft)"/>`);
  return dessiner(parent, `
    <g class="turn" style="transform-origin: ${cx}px ${cy}px">
      ${rayons}
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${rim}" stroke-width="7"/>
      <circle cx="${cx}" cy="${cy}" r="${r + 1}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".2" stroke-dasharray="28 300"/>
      <circle cx="${cx}" cy="${cy}" r="8" fill="${spoke}"/>
      <circle cx="${mx}" cy="${my}" r="4.5" fill="#e8dfcc" stroke="#111" stroke-width="1"/>
    </g>`);
}
// Étiquette d'état OUVERT / FERMÉ (le texte porte l'information, pas la couleur)
function stateTag(parent, cx, y) {
  const r = dessiner(parent, `<rect x="${cx - 30}" y="${y}" width="60" height="18" rx="4" fill="#3a2f1a" stroke="#111" stroke-width="1"/>`);
  const t = dessiner(parent, `<text x="${cx}" y="${y + 13}" text-anchor="middle" font-weight="bold" font-size="10" fill="#e8dfcc" letter-spacing=".5">FERMÉ</text>`);
  return { r, t };
}

/* ---------- Cadrans (manomètre, ampèremètre, niveaux) ---------- */
// Renvoie une fonction qui place l'aiguille sur une valeur
function gauge(cx, cy, r, max, step, labelEvery, unit, redFrom, parent = $("gauges")) {
  const ang = (v) => -120 + 240 * v / max;
  let graduations = "";
  for (let v = 0; v <= max; v += step) {
    const major = v % labelEvery === 0, red = redFrom != null && v >= redFrom;
    const [x1, y1] = polaire(cx, cy, r - 3, ang(v)), [x2, y2] = polaire(cx, cy, r - (major ? 10 : 7), ang(v));
    graduations += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${red ? "#b3170c" : "#1f1a10"}" stroke-width="${red ? 3 : major ? 1.8 : 1}"/>`;
    if (major) {
      const [tx, ty] = polaire(cx, cy, r - 17, ang(v));
      graduations += `<text x="${tx}" y="${ty + 3}" text-anchor="middle" font-weight="bold" font-size="8" fill="#1f1a10">${v}</text>`;
    }
  }
  dessiner(parent, `
    <circle cx="${cx + 3}" cy="${cy + 4}" r="${r + 5}" fill="#000" opacity=".5" filter="url(#soft)"/>
    <circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="url(#chrome)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#dialFace)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#000" filter="url(#paperStain)" opacity=".35"/>
    ${graduations}
    <text x="${cx}" y="${cy + r * .55}" text-anchor="middle" font-style="italic" font-size="9" fill="#3a2a10">${unit}</text>`);
  const aiguille = dessiner(parent, `<g><path d="M${cx - 1.6} ${cy + 6} L${cx} ${cy - r + 7} L${cx + 1.6} ${cy + 6} Z" fill="#141414"/></g>`);
  dessiner(parent, `<circle cx="${cx}" cy="${cy}" r="4" fill="#1c1a18"/>`);
  return (v) => aiguille.setAttribute("transform", `rotate(${ang(Math.max(0, Math.min(max, v)))} ${cx} ${cy})`);
}

/* ---------- Aspirations, vannes et niveaux ---------- */
const PIPES = { 3: 130, 4: 250, 5: 370, 6: 490 };
const valves = { 3: false, 4: false, 5: false, 6: false };
const ui = {};
const base = (n) => CONFIG.compartiments[n].flooded ? .93 : .05;
for (const n in PIPES) {
  const x = PIPES[n];
  // tuyau + étiquette ASPIRATION / COMPARTIMENT n
  dessiner("suctions", `
    <rect x="${x - 13}" y="236" width="26" height="234" fill="url(#pipeV)"/>
    <rect x="${x - 18}" y="236" width="36" height="8" fill="#2a3229"/>
    <rect x="${x - 18}" y="456" width="36" height="10" fill="#2a3229"/>
    <rect x="${x - 21}" y="332" width="42" height="36" rx="4" fill="#2a3229"/>
    <rect x="${x - 50}" y="396" width="100" height="34" rx="4" fill="#e4ddc8"/>
    <rect x="${x - 50}" y="396" width="100" height="34" rx="4" fill="#000" filter="url(#paperStain)" opacity=".4"/>
    <text x="${x}" y="410" text-anchor="middle" font-weight="bold" font-size="9" fill="#2a2620" letter-spacing="1">ASPIRATION</text>
    <text x="${x}" y="424" text-anchor="middle" font-weight="bold" font-size="9.5" fill="#2a2620">COMPARTIMENT ${n}</text>`);
  // vanne à volant
  const g = dessiner("suctions", `<g><circle cx="${x}" cy="350" r="40" class="hit"/></g>`);
  const tag = stateTag(g, x, 290);
  const w = wheel(g, x, 350, 31, "#23231f", "#33332d");
  ctl(g, () => toggleValve(n));
  // jauge de niveau à cadran ouvert (flotteur → tige → aiguille), sans verre
  dessiner("levels", `
    <rect x="${x - 50}" y="56" width="100" height="18" rx="4" fill="#b08d3e"/>
    <text x="${x}" y="69" text-anchor="middle" font-weight="bold" font-size="9.5" fill="#2a1e08">COMPARTIMENT ${n}</text>
    <rect x="${x - 3}" y="166" width="6" height="56" fill="#b08d3e"/>`);
  const setLevel = gauge(x, 128, 34, 10, 1, 5, "", null, $("levels"));
  dessiner("levels", `
    <rect x="${x - 24}" y="176" width="48" height="14" rx="2" fill="#b08d3e"/>
    <text x="${x}" y="186.5" text-anchor="middle" font-weight="bold" font-size="8.5" fill="#2a1e08" letter-spacing="1">NIVEAU</text>`);
  ui[n] = { g, tag, w, setLevel };
}

// vanne de refoulement (rouge)
let outlet = false;
const og = dessiner("outletValve", `<g><circle cx="800" cy="180" r="50" class="hit"/></g>`);
const ow = wheel(og, 800, 180, 40, "#a3241a", "#7d1a12");
dessiner(og, `
  <rect x="716" y="226" width="168" height="20" rx="4" fill="#e4ddc8"/>
  <text x="800" y="241" text-anchor="middle" font-weight="bold" font-size="10.5" fill="#a3180e">REFOULEMENT À LA MER</text>`);
const otag = stateTag(og, 800, 250);
ctl(og, toggleOutlet);

// manomètre & ampèremètre
const setPress = gauge(868, 356, 36, 10, 1, 2, "kgf/cm²", 8);
const setAmp = gauge(955, 356, 30, 50, 5, 25, "A", 40);

/* ---------- Interrupteur POMPE MARCHE / ARRÊT ---------- */
let sw = false;
const SW = { cx: 850, cy: 600 };
dessiner("pumpSwitch", `
  <text x="850" y="630" text-anchor="middle" font-weight="bold" font-size="8" fill="#cfc5b2" letter-spacing="1">POMPE</text>
  <text x="${SW.cx - 24}" y="577" text-anchor="middle" font-weight="bold" font-size="8" fill="#cfc5b2">ARRÊT</text>
  <text x="${SW.cx + 24}" y="577" text-anchor="middle" font-weight="bold" font-size="8" fill="#cfc5b2">MARCHE</text>`);
const swg = dessiner("pumpSwitch", `
  <g>
    <circle cx="${SW.cx}" cy="${SW.cy}" r="32" class="hit"/>
    <circle cx="${SW.cx}" cy="${SW.cy}" r="22" fill="url(#chrome)"/>
    <g class="turn" style="transform-origin: ${SW.cx}px ${SW.cy}px">
      <rect x="${SW.cx - 6}" y="${SW.cy - 24}" width="12" height="48" rx="6" fill="#1b1816" stroke="#000"/>
      <line x1="${SW.cx}" y1="${SW.cy - 20}" x2="${SW.cx}" y2="${SW.cy - 6}" stroke="#e8dfcc" stroke-width="3" stroke-linecap="round"/>
    </g>
  </g>`);
const swRot = swg.querySelector(".turn");
ctl(swg, pressStart);

/* ---------- Affichage des états ---------- */
function drawValve(n) {
  const o = valves[n], u = ui[n];
  u.w.style.transform = `rotate(${o ? -270 : 0}deg)`; // on ouvre en tournant à gauche
  u.tag.t.textContent = o ? "OUVERT" : "FERMÉ";
  u.tag.r.setAttribute("fill", o ? "#7a5f22" : "#3a2f1a");
  u.g.setAttribute("aria-label", `Vanne d'aspiration compartiment ${n} : ${o ? "ouverte" : "fermée"} (touche ${n})`);
  u.g.setAttribute("aria-pressed", o);
}
function drawOutlet() {
  ow.style.transform = `rotate(${outlet ? -270 : 0}deg)`;
  otag.t.textContent = outlet ? "OUVERT" : "FERMÉ";
  otag.r.setAttribute("fill", outlet ? "#7a5f22" : "#3a2f1a");
  og.setAttribute("aria-label", `Vanne de refoulement à la mer : ${outlet ? "ouverte" : "fermée"}`);
  og.setAttribute("aria-pressed", outlet);
}
function drawSwitch() {
  swRot.style.transform = `rotate(${sw ? 55 : -55}deg)`;
  swg.setAttribute("aria-label", `Pompe : ${sw ? "marche" : "arrêt"} — démarrer`);
}
function drawPower() {
  $("pwrLamp").setAttribute("fill", CONFIG.powered ? "#ffcf70" : "#3a2108");
  $("pwrGlow").setAttribute("opacity", CONFIG.powered ? .55 : 0);
  $("pwrText").textContent = CONFIG.powered ? "OUI" : "NON";
}
function setPower(on) { CONFIG.powered = !!on; drawPower(); }
for (const n in PIPES) drawValve(n);
drawOutlet(); drawSwitch(); drawPower();

// Le jeu peut rétablir le courant pendant que l'interface est ouverte
window.addEventListener("message", (e) => { if (e.data && e.data.type === "setPower") setPower(e.data.on); });

/* ---------- Jeu ---------- */
let busy = false, anim = null;
const drained = new Set();
function toggleValve(n) {
  if (busy || estReussie()) return;
  son.demarrer() && ambiance(); valves[n] = !valves[n]; drawValve(n); squeak();
}
function toggleOutlet() {
  if (busy || estReussie()) return;
  son.demarrer() && ambiance(); outlet = !outlet; drawOutlet(); squeak();
}
function pressStart() {
  if (busy || estReussie()) return;
  son.demarrer() && ambiance(); busy = true; sw = true; drawSwitch(); clunk();
  const open = Object.keys(valves).filter((n) => valves[n]);
  const r = outcome(CONFIG.powered, outlet, open, CONFIG.compartiments);
  if (r === "nopower") { // déclic à vide
    dire("GEO-13", "Pas de courant. Les batteries d'abord.");
    plusTard(900, () => { sw = false; drawSwitch(); busy = false; });
    return;
  }
  anim = { type: r, t0: performance.now(), open, lost: open.find((n) => CONFIG.compartiments[n].flooded && !CONFIG.compartiments[n].sealed) };
}
function reset() {
  anim = null; busy = false; sw = false; outlet = false;
  for (const n in valves) { valves[n] = false; drawValve(n); }
  drawOutlet(); drawSwitch(); clunk();
}
document.addEventListener("keydown", (e) => {
  if (PIPES[e.key]) toggleValve(e.key);
});

/* ---------- Sons (Tone.js, voir js/commun.js) ---------- */
// Sons continus, réglés à chaque image dans la boucle
let moteurSon = null, sifflement = null, eau = null;
function ambiance() {
  son.fondBruit({ filtre: "lowpass", frequence: 160, volume: .06 });                       // salle des machines
  moteurSon = son.fondNote({ forme: "sawtooth", frequence: 25, volume: 0, filtre: { frequence: 520 } });
  sifflement = son.fondNote({ forme: "triangle", frequence: 400, volume: 0 });              // hurlement à vide
  eau = son.fondBruit({ filtre: "bandpass", frequence: 420, q: .8, volume: 0 });            // eau qui file
}
function clunk() {
  son.bruit({ filtre: "lowpass", frequence: 900, duree: .08, volume: .35 });
  son.note({ forme: "square", frequence: 140, vers: 80, duree: .06, volume: .05 });
}
function squeak() {
  son.note({ forme: "triangle", frequence: 760, vers: 520, duree: .22, volume: .03 });
  son.bruit({ filtre: "lowpass", frequence: 2500, duree: .12, volume: .05 });
}
function bang() {
  son.bruit({ filtre: "lowpass", frequence: 380, duree: .3, volume: .9 });
  son.note({ frequence: 75, vers: 40, duree: .3, volume: .5 });
  son.note({ forme: "triangle", frequence: 230, vers: 210, duree: .5, volume: .07 });
}
function ding() {
  son.note({ frequence: 880, vers: 878, duree: 1.4, volume: .08 });
  son.note({ frequence: 1320, vers: 1318, duree: 1, volume: .04 });
}

/* ---------- Boucle ---------- */
let last = performance.now(), nextBang = 0;
let motor = 0, press = 0, amp = 0, water = 0, dry = 0, coupA = 0, shaking = false;
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  let motorT = 0, pressT = 0, ampT = 0, waterT = 0, dryT = 0, shakeT = false;
  const lv = {}; for (const n in PIPES) lv[n] = drained.has(n) ? .02 : base(n);

  if (anim) {
    const e = (now - anim.t0) / 1000;
    if (anim.type === "hammer") {            // refoulement fermé : coups de bélier
      const on = e < 2.2;
      motorT = on ? .55 : 0; ampT = on ? 40 + Math.random() * 10 : 0;
      pressT = on ? (Math.random() < .2 ? 10 : 3 + Math.random() * 6) : 0;
      shakeT = on;
      if (on && now > nextBang) { bang(); nextBang = now + 220 + Math.random() * 320; press = 10; }
      if (!anim.said && e > .6) { anim.said = 1; dire("GEO-16", "Les tuyaux cognent. Il faut d'abord ouvrir vers la mer."); }
      if (e > 3.2) reset();
    } else if (anim.type === "lost") {       // compartiment ouvert à la mer : l'eau revient
      const on = e < 4;
      motorT = on ? 1 : 0; pressT = on ? 1.6 : 0; ampT = on ? 24 : 0; waterT = on ? 1 : 0;
      const dip = e < 1.3 ? e / 1.3 : Math.max(0, 1 - (e - 1.3) / .9);
      lv[anim.lost] -= .16 * dip;
      if (!anim.said && e > 2.2) { anim.said = 1; dire("GEO-17", "Ça tourne, mais l'eau ne baisse pas. Le six est perdu."); }
      if (e > 5) reset();
    } else if (anim.type === "dry") {        // la pompe aspire de l'air, hurle et s'arrête
      const on = e < 2.4;
      motorT = on ? 1 : 0; pressT = on ? .15 : 0; ampT = on ? 8 + Math.random() * 3 : 0; dryT = on ? 1 : 0;
      if (e > 3.6) reset();
    } else if (anim.type === "ok") {         // vidange
      motorT = 1; pressT = 2.6 + Math.random() * .2; ampT = 26 + Math.random() * 2; waterT = 1;
      const k = Math.min(1, Math.max(0, (e - .8) / CONFIG.drainTime));
      anim.open.forEach((n) => lv[n] = base(n) + (.02 - base(n)) * k);
      if (!anim.said && e > 1.5) { anim.said = 1; dire("GEO-18", "Le cinq se vide… Allez."); }
      if (k >= 1) {
        anim.open.forEach((n) => drained.add(n));
        anim = null; ding();
        terminer({ drained: Object.keys(valves).filter((n) => valves[n]).map(Number) });
      }
    }
  }

  motor += (motorT - motor) * Math.min(1, dt * (motorT > motor ? 1.6 : 1.1));
  press += (pressT - press) * Math.min(1, dt * 8);
  amp += (ampT - amp) * Math.min(1, dt * 6);
  water += (waterT * motor - water) * Math.min(1, dt * 3);
  dry += (dryT - dry) * Math.min(1, dt * 4);
  setPress(press); setAmp(amp);

  // niveaux
  for (const n in PIPES) ui[n].setLevel(10 * lv[n]);
  // indicateur de débit (l'aiguille monte quand l'eau passe, frétille à vide) & accouplement
  coupA += dt * 1400 * motor;
  flowNeedle.setAttribute("transform", `rotate(${-120 + 150 * water + dry * motor * (8 + Math.random() * 14)} 700 290)`);
  coup.setAttribute("transform", `rotate(${coupA % 360} 765 490)`);
  if (shakeT !== shaking) { shaking = shakeT; $("pipes").classList.toggle("shake", shaking && !REDUIT); }

  // sons continus
  if (moteurSon) {
    const t = son.maintenant();
    moteurSon.frequence.setTargetAtTime(25 + motor * 70, t, .05);
    moteurSon.volume.setTargetAtTime(motor * .13, t, .05);
    sifflement.frequence.setTargetAtTime(500 + motor * 1500, t, .1);
    sifflement.volume.setTargetAtTime(dry * motor * .06, t, .05);
    eau.volume.setTargetAtTime(water * .2, t, .1);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- Auto-vérification de la logique (console uniquement) ---------- */
{
  const C = { 3: { flooded: false }, 4: { flooded: false }, 5: { flooded: true, sealed: true }, 6: { flooded: true, sealed: false } };
  console.assert(outcome(true, true, ["5"], C) === "ok", "bonne réponse");
  console.assert(outcome(true, true, ["5", "6"], C) === "lost", "piège : aspiration 6");
  console.assert(outcome(true, true, ["6"], C) === "lost", "piège : aspiration 6 seule");
  console.assert(outcome(true, false, ["5"], C) === "hammer", "refoulement fermé");
  console.assert(outcome(true, true, ["3", "5"], C) === "dry", "compartiment à sec ouvert");
  console.assert(outcome(true, true, [], C) === "dry", "aucune aspiration");
  console.assert(outcome(false, true, ["5"], C) === "nopower", "pas de courant");
}
