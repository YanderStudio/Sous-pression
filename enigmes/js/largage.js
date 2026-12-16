// Énigme « Largage de la capsule » (enigmes/interface-largage.html).
// Appuyer sur les cinq boutons du pupitre dans l'ordre du manuel pour larguer la capsule.
import { $, plusTard, polaire, dessiner, REDUIT, demarrerEnigme, terminer, estReussie, dire, secouer, son } from "./commun.js";

/* =========================================================
   CONFIGURATION
   taskId : identifiant envoyé au jeu (taskComplete / taskClose / taskLine)
   order  : ordre correct des boutons (ids ci-dessous)
            lyuk = FERMER L'ÉCOUTILLE, davlenie = ÉGALISER LA PRESSION,
            zakhvaty = LIBÉRER LES CROCHETS, buy = BALISE DE DÉTRESSE,
            otdelenie = LARGAGE (sous le capot rouge)
   ========================================================= */
const CONFIG = {
  taskId: "largage-capsule",
  order: ["lyuk", "davlenie", "zakhvaty", "buy", "otdelenie"],
};
demarrerEnigme(CONFIG.taskId);

// Boutons tels que posés sur le pupitre, de gauche à droite (volontairement PAS l'ordre de la solution)
const PANEL = ["buy", "zakhvaty", "lyuk", "otdelenie", "davlenie"];
const BTN = {
  lyuk:      { label: ["FERMER", "L'ÉCOUTILLE"] },
  davlenie:  { label: ["ÉGALISER", "LA PRESSION"] },
  zakhvaty:  { label: ["LIBÉRER", "LES CROCHETS"] },
  buy:       { label: ["BALISE", "DE DÉTRESSE"] },
  otdelenie: { label: ["LARGAGE"] },
};

/* ---------- Logique pure : appui suivant ---------- */
// renvoie la nouvelle progression, ou -1 si ce n'est pas le bon bouton
function nextStep(progress, id, order) { return order[progress] === id ? progress + 1 : -1; }

/* ---------- Symboles gravés ---------- */
// SVG du symbole `kind`, centré en (cx, cy), de taille s, couleur col
function symbole(kind, cx, cy, s, col) {
  const w = Math.max(1.4, s * .14); // épaisseur du trait
  const ligne = (x1, y1, x2, y2, extra = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${extra}/>`;
  const point = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="none"/>`;
  let dessin = "";
  if (kind === "lyuk") {                         // volant d'écoutille
    dessin = `<circle cx="${cx}" cy="${cy}" r="${s}"/><circle cx="${cx}" cy="${cy}" r="${s * .3}"/>`
      + [0, 90, 180, 270].map((d) => { const [x1, y1] = polaire(cx, cy, s * .3, d), [x2, y2] = polaire(cx, cy, s, d); return ligne(x1, y1, x2, y2); }).join("");
  } else if (kind === "davlenie") {              // manomètre
    const [ax, ay] = polaire(cx, cy, s, -120), [bx, by] = polaire(cx, cy, s, 120), [nx, ny] = polaire(cx, cy, s * .75, 45);
    dessin = `<path d="M${ax} ${ay} A${s} ${s} 0 1 1 ${bx} ${by}"/>`
      + [-80, -40, 0, 40, 80].map((d) => { const [x1, y1] = polaire(cx, cy, s * .72, d), [x2, y2] = polaire(cx, cy, s, d); return ligne(x1, y1, x2, y2, `stroke-width="${w * .6}"`); }).join("")
      + ligne(cx, cy, nx, ny) + point(cx, cy, s * .14);
  } else if (kind === "zakhvaty") {              // croc ouvert
    dessin = `
      <path d="M${cx - s * .2} ${cy - s} L${cx - s * .2} ${cy + s * .2} A${s * .45} ${s * .45} 0 0 0 ${cx + s * .7} ${cy + s * .2} L${cx + s * .7} ${cy - s * .15}"/>
      ${ligne(cx - s * .6, cy - s, cx + s * .2, cy - s)}
      <path d="M${cx - s * .95} ${cy - s * .1} l${-s * .1} ${s * .45} M${cx - s * .95} ${cy - s * .1} l${s * .25} ${s * .35}" stroke-width="${w * .7}"/>`;
  } else if (kind === "buy") {                   // bouée-balise
    dessin = `
      <path d="M${cx - s * .55} ${cy + s * .65} L${cx + s * .55} ${cy + s * .65} L${cx + s * .25} ${cy - s * .05} L${cx - s * .25} ${cy - s * .05} Z"/>
      ${ligne(cx, cy - s * .05, cx, cy - s * .5)}
      ${point(cx, cy - s * .65, s * .15)}
      ${[-1, 1].map((k) => `<path d="M${cx + k * s * .35} ${cy - s * .95} Q${cx + k * s * .55} ${cy - s * .65} ${cx + k * s * .35} ${cy - s * .35}" stroke-width="${w * .7}"/>`).join("")}
      <path d="M${cx - s} ${cy + s * .92} q${s * .25} ${-s * .2} ${s * .5} 0 t${s * .5} 0 t${s * .5} 0 t${s * .5} 0" stroke-width="${w * .7}"/>`;
  } else if (kind === "otdelenie") {             // flèche vers le haut + ligne de séparation
    dessin = `
      ${ligne(cx, cy + s * .25, cx, cy - s)}
      <path d="M${cx - s * .45} ${cy - s * .55} L${cx} ${cy - s} L${cx + s * .45} ${cy - s * .55}"/>
      ${ligne(cx - s, cy + s * .6, cx - s * .2, cy + s * .6)}
      ${ligne(cx + s * .2, cy + s * .6, cx + s, cy + s * .6)}
      ${ligne(cx - s * .7, cy + s * .95, cx + s * .7, cy + s * .95, `stroke-width="${w * .6}" stroke-dasharray="${s * .2} ${s * .15}"`)}`;
  }
  return `<g stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round">${dessin}</g>`;
}

/* ---------- Décor ---------- */
// coulures de rouille et crasse
[[340, 48, 120], [372, 48, 70], [612, 48, 150], [760, 48, 95], [955, 48, 180], [985, 48, 60]].forEach(([x, y, h]) => dessiner("drips", `
  <path d="M${x - 4} ${y} Q${x} ${y + h * .3} ${x - 1} ${y + h} Q${x + 2} ${y + h * .3} ${x + 5} ${y} Z" fill="url(#rust)"/>
  <circle cx="${x - 2}" cy="${y + 4}" r="3" fill="#6a3410" opacity=".7"/>`));
dessiner("drips", `<ellipse cx="940" cy="270" rx="60" ry="22" fill="#000" opacity=".18" filter="url(#soft)"/>`);
// vis du pupitre
[[342, 310], [978, 310], [330, 620], [988, 620]].forEach(([x, y]) => dessiner("consoleScrews", `
  <circle cx="${x}" cy="${y}" r="5" fill="url(#chrome)"/>
  <line x1="${x - 3.5}" y1="${y - 1}" x2="${x + 3.5}" y2="${y + 1}" stroke="#222" stroke-width="1.4"/>`));

/* ---------- Manuel ---------- */
{
  const INK = "#2a2620";
  dessiner("manual", `
    <text x="131" y="50" text-anchor="middle" font-weight="bold" font-size="20" fill="${INK}" letter-spacing="2">INSTRUCTIONS</text>
    <text x="131" y="74" text-anchor="middle" font-weight="bold" font-size="17" fill="${INK}" letter-spacing="2">DE LARGAGE</text>
    <text x="131" y="92" text-anchor="middle" font-style="italic" font-size="13" fill="#4a4338">de la capsule de sauvetage</text>
    <line x1="24" y1="104" x2="238" y2="104" stroke="${INK}" stroke-width="1.2"/>`);
  // consignes numérotées (une consigne peut tenir sur plusieurs lignes)
  [["1.", "Fermer d'abord l'écoutille."],
   ["2.", "Égaliser la pression avant", "de libérer les crochets."],
   ["3.", "La balise en quatrième."],
   ["4.", "Le largage en dernier."]].reduce((y, [n, ...lignes]) => {
    dessiner("manual", `<text x="20" y="${y}" font-weight="bold" font-size="14" fill="${INK}">${n}</text>`
      + lignes.map((l, i) => `<text x="40" y="${y + i * 18}" font-size="14" fill="${INK}">${l}</text>`).join(""));
    return y + lignes.length * 18 + 14;
  }, 132);
  dessiner("manual", `
    <text x="131" y="302" text-anchor="middle" font-size="10.5" font-style="italic" fill="#5a2a1a">Toute erreur d'ordre réinitialise</text>
    <text x="131" y="316" text-anchor="middle" font-size="10.5" font-style="italic" fill="#5a2a1a">le pupitre. Tout recommencer.</text>
    <line x1="24" y1="330" x2="238" y2="330" stroke="${INK}" stroke-width=".8" stroke-dasharray="3 3"/>
    <text x="131" y="350" text-anchor="middle" font-size="11" fill="#4a4338" letter-spacing="3">LÉGENDE</text>`);
  // légende, dans un ordre quelconque
  ["zakhvaty", "otdelenie", "lyuk", "buy", "davlenie"].forEach((k, i) => {
    const y = 374 + i * 25;
    dessiner("manual", symbole(k, 42, y, 9, INK)
      + `<text x="64" y="${y + 4}" font-weight="bold" font-size="11" fill="${INK}">${BTN[k].label.join(" ")}</text>`);
  });
}

/* ---------- Profondimètre ---------- */
const DG = { cx: 500, cy: 165, max: 300 };
const mToDeg = (m) => -135 + 270 * m / DG.max;
{
  for (let v = 0; v <= DG.max; v += 10) {
    const d = mToDeg(v), major = v % 50 === 0;
    const [x1, y1] = polaire(DG.cx, DG.cy, 80, d), [x2, y2] = polaire(DG.cx, DG.cy, major ? 68 : 74, d);
    dessiner("depthTicks", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f1a10" stroke-width="${major ? 2.4 : 1.1}"/>`);
    if (major) {
      const [tx, ty] = polaire(DG.cx, DG.cy, 56, d);
      dessiner("depthTicks", `<text x="${tx}" y="${ty + 4}" text-anchor="middle" font-weight="bold" font-size="12" fill="#1f1a10">${v}</text>`);
    }
  }
  // zone rouge 200–300 m
  const [a1x, a1y] = polaire(DG.cx, DG.cy, 81, mToDeg(200)), [a2x, a2y] = polaire(DG.cx, DG.cy, 81, mToDeg(300));
  const [r1x, r1y] = polaire(DG.cx, DG.cy, 84, mToDeg(200)), [r2x, r2y] = polaire(DG.cx, DG.cy, 62, mToDeg(200));
  dessiner("depthTicks", `
    <path d="M${a1x} ${a1y} A81 81 0 0 1 ${a2x} ${a2y}" stroke="#b3170c" stroke-width="3" fill="none" opacity=".7"/>
    <line x1="${r1x}" y1="${r1y}" x2="${r2x}" y2="${r2y}" stroke="#c4150a" stroke-width="5" stroke-linecap="round"/>`);
}

/* ---------- Compteur à rouleaux ---------- */
const ODO_H = 46, drums = [];
for (let i = 0; i < 3; i++) { // centaines, dizaines, unités
  const x = 797 + i * 36;
  let chiffres = "";
  for (let j = -1; j <= 10; j++) chiffres += `<text x="${x + 17}" y="${136 + j * ODO_H + 34}" text-anchor="middle" class="chiffres" font-weight="bold" font-size="32" fill="#efe6cf">${(j + 10) % 10}</text>`;
  drums.push(dessiner("odo", `<g><rect x="${x}" y="${136 - ODO_H}" width="34" height="${ODO_H * 12}" fill="#1d1a17"/>${chiffres}</g>`));
  dessiner("odo", `<rect x="${x}" y="136" width="34" height="${ODO_H}" fill="url(#drumShade)"/>`);
}
// position (0–10) d'un rouleau : le rang k ne tourne que pendant le dernier mètre/dizaine du rang inférieur
function drumPos(d, k) { const p = 10 ** k, rem = d % p; return Math.floor(d / p) % 10 + (rem > p - 1 ? rem - (p - 1) : 0); }

/* ---------- Pupitre : boutons ---------- */
const BX0 = 420, BDX = 115, BY = 455, LY = 366, HINGE = 404;
const nodes = {};

// Capot de protection rouge du bouton LARGAGE (articulé en haut)
function capot(cx) {
  const forme = `M${cx - 50} ${HINGE} L${cx + 50} ${HINGE} L${cx + 50} ${HINGE + 80} Q${cx + 50} ${HINGE + 102} ${cx} ${HINGE + 102} Q${cx - 50} ${HINGE + 102} ${cx - 50} ${HINGE + 80} Z`;
  return `
    <g class="cover" style="transform-origin: ${cx}px ${HINGE}px">
      <path d="${forme}" fill="url(#coverG)" stroke="#2a0402" stroke-width="2"/>
      <path d="${forme}" fill="#000" filter="url(#grain)" opacity=".3"/>
      <path d="M${cx - 36} ${HINGE + 16} L${cx - 36} ${HINGE + 76}" stroke="#ff7a60" stroke-width="3" opacity=".35" stroke-linecap="round"/>
      <path d="M${cx} ${HINGE + 70} L${cx} ${HINGE + 40} M${cx - 10} ${HINGE + 50} L${cx} ${HINGE + 40} L${cx + 10} ${HINGE + 50}" stroke="#f2ead6" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <text x="${cx}" y="${HINGE + 90}" text-anchor="middle" font-weight="bold" font-size="10" fill="#f2ead6" letter-spacing="1">SOULEVER</text>
      <rect x="${cx - 54}" y="${HINGE - 6}" width="108" height="10" rx="5" fill="url(#chrome)"/>
    </g>`;
}

PANEL.forEach((id, i) => {
  const cx = BX0 + i * BDX, red = id === "otdelenie", lab = BTN[id].label;
  const plaque = lab.map((l, k) =>
    `<text x="${cx}" y="${lab.length === 1 ? 545 : 536 + k * 16}" text-anchor="middle" font-weight="bold" font-size="10.5" fill="#2a1d08" letter-spacing=".3">${l}</text>`).join("");
  const g = dessiner("buttons", `
    <g class="btn" tabindex="0" role="button" aria-label="${lab.join(" ")}" data-id="${id}">
      <!-- voyant (ampoule nue) + numéro d'étape -->
      <circle class="halo" cx="${cx}" cy="${LY}" r="20" fill="#ffb040" opacity="0" filter="url(#glow)"/>
      <circle cx="${cx}" cy="${LY}" r="15" fill="url(#chrome)"/>
      <circle class="ampoule" cx="${cx}" cy="${LY}" r="10.5" fill="#3a2108"/>
      <g class="badge" opacity="0">
        <circle cx="${cx + 30}" cy="${LY}" r="11" fill="#efeadc" stroke="#1c1a16" stroke-width="1.5"/>
        <text x="${cx + 30}" y="${LY + 5}" text-anchor="middle" font-weight="bold" font-size="14" fill="#1c1a16"></text>
      </g>
      <!-- collerette chromée + bouton -->
      <circle cx="${cx}" cy="${BY}" r="54" fill="transparent"/>
      <circle cx="${cx + 3}" cy="${BY + 5}" r="44" fill="#000" opacity=".55" filter="url(#soft)"/>
      <circle cx="${cx}" cy="${BY}" r="44" fill="url(#chrome)"/>
      <circle cx="${cx}" cy="${BY}" r="36" fill="#0c0b0a"/>
      <g class="cap">
        <circle cx="${cx}" cy="${BY}" r="30" fill="${red ? "url(#capRed)" : "url(#capG)"}"/>
        <circle cx="${cx}" cy="${BY}" r="30" fill="none" stroke="#000" stroke-width="1.5"/>
        ${symbole(id, cx, BY, 15, "#efe6cf")}
      </g>
      <circle class="ring" cx="${cx}" cy="${BY}" r="52" fill="none" stroke="#ffe9a8" stroke-width="3" stroke-dasharray="8 5"/>
      <!-- plaque gravée -->
      <rect x="${cx - 52}" y="518" width="104" height="44" rx="4" fill="#b08d3e"/>
      <rect x="${cx - 52}" y="518" width="104" height="44" rx="4" fill="none" stroke="#3a2a10" stroke-width="1.2"/>
      ${plaque}
      ${red ? capot(cx) : ""}
    </g>`);
  const badge = g.querySelector(".badge");
  nodes[id] = {
    g, badge,
    lamp: g.querySelector(".ampoule"),
    glow: g.querySelector(".halo"),
    num: badge.querySelector("text"),
    cover: g.querySelector(".cover"),
  };
  g.addEventListener("pointerdown", (e) => { e.preventDefault(); press(id); });
  g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(id); } });
});

/* ---------- État & interactions ---------- */
let progress = 0, busy = false, coverUp = false, ascending = false;

function setLamp(id, state, n) { // state: "off" | "on" | "err"
  const nd = nodes[id];
  nd.lamp.setAttribute("fill", state === "on" ? "#ffcf70" : state === "err" ? "#ff5a3a" : "#3a2108");
  nd.glow.setAttribute("fill", state === "err" ? "#ff3a22" : "#ffb040");
  nd.glow.setAttribute("opacity", state === "off" ? 0 : .7);
  nd.badge.setAttribute("opacity", state === "on" && n ? 1 : 0);
  if (n) nd.num.textContent = n;
}
function setCover(up) {
  coverUp = up;
  nodes.otdelenie.cover.style.transform = up ? "scaleY(-0.3)" : "none";
  nodes.otdelenie.cover.style.filter = up ? "brightness(.6)" : "none";
}

function press(id) {
  son.demarrer() && ambiance();
  if (estReussie() || ascending || busy) return;
  if (id === "otdelenie" && !coverUp) { setCover(true); coverClunk(); return; }
  const g = nodes[id].g;
  g.classList.add("down"); plusTard(140, () => g.classList.remove("down"));
  clack();
  const r = nextStep(progress, id, CONFIG.order);
  if (r < 0) return fail(id);
  progress = r;
  setLamp(id, "on", r);
  relay();
  if (r === CONFIG.order.length) success();
}

function fail(id) {
  busy = true;
  buzzer();
  setLamp(id, "err");
  plusTard(150, () => PANEL.forEach((k) => setLamp(k, "err")));
  plusTard(400, () => PANEL.forEach((k) => setLamp(k, "off")));
  plusTard(550, () => PANEL.forEach((k) => setLamp(k, "err")));
  plusTard(850, () => {
    PANEL.forEach((k) => setLamp(k, "off"));
    setCover(false);
    progress = 0; busy = false;
  });
  dire("GEO-21", "Pas dans cet ordre. Reprends depuis le début.");
}

function success() {
  busy = true;
  $("wrap").classList.add("done");
  PANEL.forEach((k) => nodes[k].g.setAttribute("aria-disabled", "true"));
  rumble();
  [350, 650, 900, 1150].forEach((t) => plusTard(t, hookClunk));
  plusTard(1150, () => {
    ascending = true;
    secouer(1800);
    bubbleSounds();
  });
  plusTard(2000, () => dire("GEO-22", "Adieu, K-850."));
  plusTard(3500, () => terminer({ order: CONFIG.order }));
}

// clavier : flèches = bouton voisin, 1–5 = bouton n° (de gauche à droite)
document.addEventListener("keydown", (e) => {
  const i = PANEL.indexOf(document.activeElement?.getAttribute?.("data-id"));
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    const n = i < 0 ? 0 : (i + (e.key === "ArrowRight" ? 1 : PANEL.length - 1)) % PANEL.length;
    nodes[PANEL[n]].g.focus();
  } else if (/^[1-5]$/.test(e.key)) {
    const id = PANEL[+e.key - 1]; nodes[id].g.focus(); press(id);
  }
});

/* ---------- Sons (Tone.js, voir js/commun.js) ---------- */
// Fond : ronflement + coque qui gronde sourdement
function ambiance() {
  son.fondNote({ frequence: 50, volume: .015 });
  son.fondBruit({ filtre: "lowpass", frequence: 180, volume: .04 });
}
function clack() {
  son.bruit({ filtre: "highpass", frequence: 2200, duree: .035, volume: .3 });
  son.note({ frequence: 160, vers: 55, duree: .09, volume: .35 });
}
function relay() {
  son.bruit({ frequence: 3500, duree: .02, volume: .12, dans: .05 });
  son.note({ forme: "square", frequence: 1800, vers: 1700, duree: .03, volume: .02, dans: .05 });
}
function coverClunk() {
  son.note({ forme: "triangle", frequence: 420, vers: 180, duree: .12, volume: .18 });
  son.bruit({ frequence: 900, duree: .08, volume: .2 });
}
// Buzzer d'erreur : deux notes carrées proches, filtrées
function buzzer() {
  if (!son.pret) return;
  const { Tone } = son, t = son.maintenant();
  [118, 124].forEach((f) => {
    const volume = new Tone.Gain(.0005).connect(son.sortie);
    const osc = new Tone.Oscillator(f, "square").connect(new Tone.Filter(900, "lowpass").connect(volume));
    volume.gain.linearRampToValueAtTime(.09, t + .02);
    volume.gain.setValueAtTime(.09, t + .65);
    volume.gain.linearRampToValueAtTime(.0005, t + .72);
    osc.start(t).stop(t + .75);
  });
}
function hookClunk() {
  son.note({ frequence: 95, vers: 38, duree: .3, volume: .55 });
  son.bruit({ frequence: 450, duree: .14, volume: .35 });
  son.note({ forme: "triangle", frequence: 980, vers: 940, duree: .4, volume: .05 });
}
// Grondement de la capsule qui se détache (8 s)
function rumble() {
  const grondement = son.fondBruit({ filtre: "lowpass", frequence: 110, volume: .0005 });
  if (!grondement) return;
  const t = son.maintenant();
  grondement.volume.linearRampToValueAtTime(.7, t + 1.2);
  grondement.volume.setValueAtTime(.7, t + 3);
  grondement.volume.linearRampToValueAtTime(.0005, t + 8);
  plusTard(8100, grondement.arreter);
}
// Bulles qui remontent
function bubbleSounds() {
  for (let i = 0; i < 30; i++) {
    const f = 300 + Math.random() * 400;
    son.note({ frequence: f, vers: f * 2.2, duree: .06, volume: .05, dans: Math.random() * 4.5 });
  }
}

/* ---------- Boucle : profondimètre et compteur ---------- */
const needle = $("depthNeedle"), depthRead = $("depthRead");
let last = performance.now(), depth = 212, rise = 0;
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (ascending) { rise = Math.min(22, rise + dt * 6); depth = Math.max(0, depth - rise * dt); }
  else depth = Math.min(236, depth + dt * .5); // la capsule s'enfonce lentement avec le K-850
  const jitter = REDUIT || ascending ? 0 : Math.sin(now / 230) * .6;
  needle.setAttribute("transform", `rotate(${mToDeg(depth + jitter)} ${DG.cx} ${DG.cy})`);
  depthRead.textContent = Math.round(depth) + " m";
  drums.forEach((g, i) => g.setAttribute("transform", `translate(0 ${-drumPos(depth, 2 - i) * ODO_H})`));
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- Auto-vérification (console uniquement) ---------- */
{
  const run = (seq) => seq.reduce((p, id) => p < 0 ? -1 : nextStep(p, id, CONFIG.order), 0);
  console.assert(run(["lyuk", "davlenie", "zakhvaty", "buy", "otdelenie"]) === 5, "bonne réponse");
  console.assert(run(["lyuk", "zakhvaty"]) === -1, "piège : захваты avant давление");
  console.assert(run(["lyuk", "davlenie", "zakhvaty", "otdelenie"]) === -1, "отделение trop tôt");
  console.assert(run(["davlenie"]) === -1, "mauvais premier bouton");
  console.assert(drumPos(212.5, 0) === 2.5 && drumPos(219.5, 1) === 1.5 && drumPos(199.5, 2) === 1.5, "rouleaux");
}
