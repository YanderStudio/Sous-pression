// Énigme « Radio du poste central » (enigmes/interface-radio-morse.html).
// Accorder le cadran sur la fréquence de détresse (trait rouge) pour recevoir le code en Morse.
import { $, polaire, dessiner, demarrerEnigme, terminer, estReussie, dire, son } from "./commun.js";

/* =========================================================
   CONFIGURATION
   message   : texte envoyé en Morse en boucle sur la fréquence de détresse
   target    : fréquence de détresse (trait rouge)
   unit      : durée d'un « point » en ms (plus grand = plus lent)
   startFreq : position du cadran à l'ouverture
   ========================================================= */
const CONFIG = {
  taskId: "radio-poste-central",
  message: "418",
  target: 500,
  min: 300, max: 700,
  unit: 120,
  startFreq: 360,
  drift: 18,     // amplitude du déplacement du signal (kc/s) – 0 = signal fixe
  tolerance: 4,  // écart max avec le trait rouge : au-delà, le Morse et la bande s'arrêtent
};
demarrerEnigme(CONFIG.taskId);

const MORSE = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--",
  N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
};

/* ---------- Décor ---------- */
// grille du haut-parleur
for (let y = 162; y < 500; y += 14) dessiner("grille", `
  <rect x="416" y="${y}" width="108" height="6" rx="3" fill="#2a2522"/>
  <rect x="416" y="${y + 5}" width="108" height="1.5" fill="#4a423d" opacity=".6"/>`);

/* ---------- Table Morse ---------- */
dessiner("morseTable", `<text x="140" y="82" text-anchor="middle" font-size="13" fill="#4a4338" letter-spacing="4">CHIFFRES</text>`);
"0123456789".split("").forEach((c, i) => {
  const x = 62, y = 126 + i * 34;
  let sx = x + 34, signes = "";
  for (const s of MORSE[c]) {
    if (s === ".") { signes += `<circle cx="${sx + 4}" cy="${y - 8}" r="4" fill="#2a2620"/>`; sx += 14; }
    else { signes += `<rect x="${sx}" y="${y - 11}" width="18" height="6" rx="1.5" fill="#2a2620"/>`; sx += 24; }
  }
  dessiner("morseTable", `<text x="${x}" y="${y}" font-weight="bold" font-size="24" fill="#2a2620">${c}</text>${signes}`);
});

/* ---------- Grand cadran ---------- */
const BIG = { cx: 690, cy: 282, a0: -140, a1: 140 };
const fToDeg = (f) => BIG.a0 + (BIG.a1 - BIG.a0) * (f - CONFIG.min) / (CONFIG.max - CONFIG.min);
for (let f = CONFIG.min; f <= CONFIG.max; f += 10) {
  const d = fToDeg(f), major = f % 50 === 0;
  const [x1, y1] = polaire(BIG.cx, BIG.cy, 106, d), [x2, y2] = polaire(BIG.cx, BIG.cy, major ? 92 : 99, d);
  dessiner("bigTicks", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f1a10" stroke-width="${major ? 2.6 : 1.2}"/>`);
  if (f % 100 === 0) {
    const [tx, ty] = polaire(BIG.cx, BIG.cy, 78, d);
    dessiner("bigTicks", `<text x="${tx}" y="${ty + 5}" text-anchor="middle" font-weight="bold" font-size="15" fill="#1f1a10">${f}</text>`);
  }
}

/* ---------- Petit indicateur (force du signal) ---------- */
const SM = { cx: 872, cy: 196, a0: -60, a1: 60 };
for (let i = 0; i <= 10; i++) {
  const d = SM.a0 + (SM.a1 - SM.a0) * i / 10;
  const [x1, y1] = polaire(SM.cx, SM.cy, 36, d), [x2, y2] = polaire(SM.cx, SM.cy, i % 5 ? 32 : 29, d);
  dessiner("smallTicks", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${i > 7 ? "#a3180e" : "#1f1a10"}" stroke-width="${i % 5 ? 1 : 2}"/>`);
}

/* ---------- Boutons (stries + repère) ---------- */
function knobRidges(id, cx, cy, r, n) {
  for (let i = 0; i < n; i++) {
    const [x1, y1] = polaire(cx, cy, r - 1, 360 / n * i), [x2, y2] = polaire(cx, cy, r - 7, 360 / n * i);
    dessiner(id, `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#3c3631" stroke-width="2"/>`);
  }
  const [mx1, my1] = polaire(cx, cy, r - 3, 0), [mx2, my2] = polaire(cx, cy, r - 16, 0);
  dessiner(id, `<line x1="${mx1}" y1="${my1}" x2="${mx2}" y2="${my2}" stroke="#e8dfcc" stroke-width="3" stroke-linecap="round"/>`);
}
knobRidges("tuneRot", 690, 466, 46, 36);
knobRidges("volRot", 872, 440, 30, 24);
for (let i = 0; i <= 8; i++) {
  const d = -135 + 270 * i / 8;
  const [x1, y1] = polaire(872, 440, 36, d), [x2, y2] = polaire(872, 440, 40 + (i % 4 ? 0 : 3), d);
  dessiner("volScale", `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#cfc5b2" stroke-width="1.4"/>`);
}

/* ---------- Séquence Morse ---------- */
const seq = []; // [allumé ?, durée en unités]
for (const c of CONFIG.message.toUpperCase()) {
  if (c === " ") { seq.push([false, 6]); continue; } // séparation de mots
  const code = MORSE[c];
  if (!code) continue;
  [...code].forEach((s, si) => {
    seq.push([true, s === "." ? 1 : 3]);
    seq.push([false, si < code.length - 1 ? 1 : 5]); // 5 = pause bien marquée entre deux caractères
  });
}
seq.push([false, 20]); // pause avant répétition
const total = seq.reduce((a, s) => a + s[1], 0) * CONFIG.unit;
function morseOn(t) {
  let pos = (t % total) / CONFIG.unit;
  for (const [on, d] of seq) { if (pos < d) return on; pos -= d; }
  return false;
}
function seqIndex(t) {
  let pos = (t % total) / CONFIG.unit;
  for (let i = 0; i < seq.length; i++) { if (pos < seq[i][1]) return i; pos -= seq[i][1]; }
  return 0;
}

/* ---------- Signal qui dérive ---------- */
function signalFreq(ms) {
  const t = ms / 1000;
  return CONFIG.target + CONFIG.drift * (.5 * Math.sin(t * .37) + .33 * Math.sin(t * .91 + 1) + .17 * Math.sin(t * 1.7 + 2));
}

/* ---------- Bande imprimée ---------- */
const tapeInk = $("tapeInk"), HEAD_X = 945, INK = "#1f2a55", Y = 594;
let cursor = 0, scroll = 0;
function addSymbol(isDash) {
  const w = isDash ? 14 : 5;
  dessiner(tapeInk, isDash
    ? `<rect x="${cursor}" y="${Y - 2.5}" width="${w}" height="5" rx="1.5" fill="${INK}"/>`
    : `<circle cx="${cursor + 2.5}" cy="${Y}" r="2.7" fill="${INK}"/>`);
  cursor += w;
}
function addGap(units) {
  if (units === 20) {        // fin du message : coup de tampon rouge
    cursor += 16;
    dessiner(tapeInk, `<rect x="${cursor}" y="580" width="2.5" height="28" fill="#a3180e" opacity=".75"/>`);
    cursor += 34;
  } else if (units === 5) {  // fin d'un caractère : grand blanc + petit trait de séparation
    cursor += 15;
    dessiner(tapeInk, `<rect x="${cursor}" y="583" width="1.5" height="22" fill="#8a7f62" opacity=".7"/>`);
    cursor += 16;
  } else if (units === 6) {  // fin d'un mot : double barre oblique
    cursor += 6;
    dessiner(tapeInk, [0, 7].map((dx) =>
      `<line x1="${cursor + dx}" y1="604" x2="${cursor + dx + 8}" y2="584" stroke="${INK}" stroke-width="2" opacity=".6" data-x="${cursor}"/>`).join(""));
    cursor += 34;
  } else cursor += 5;
  // on jette ce qui est sorti de la bande
  const position = (n) => +(n.getAttribute("x") || n.getAttribute("cx") || n.getAttribute("data-x"));
  while (tapeInk.firstElementChild && position(tapeInk.firstElementChild) < cursor - 900) tapeInk.firstElementChild.remove();
}

/* ---------- Boutons tournants (souris, molette, clavier) ---------- */
let freq = CONFIG.startFreq, vol = .7;
const svg = $("scene");
function svgPoint(e) {
  const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
function makeKnob(node, cx, cy, onDelta) {
  let lastA = null;
  node.addEventListener("pointerdown", (e) => {
    demarrerSon();
    node.setPointerCapture(e.pointerId);
    const p = svgPoint(e); lastA = Math.atan2(p.y - cy, p.x - cx);
    document.body.classList.add("dragging");
  });
  node.addEventListener("pointermove", (e) => {
    if (lastA === null) return;
    const p = svgPoint(e), a = Math.atan2(p.y - cy, p.x - cx);
    let d = (a - lastA) * 180 / Math.PI;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    lastA = a; onDelta(d);
  });
  const up = () => { lastA = null; document.body.classList.remove("dragging"); };
  node.addEventListener("pointerup", up);
  node.addEventListener("pointercancel", up);
  node.addEventListener("wheel", (e) => { e.preventDefault(); demarrerSon(); onDelta(e.deltaY < 0 ? 6 : -6); }, { passive: false });
}
// 1 tour complet du bouton = 100 kc/s
makeKnob($("tuneKnob"), 690, 466, (d) => {
  freq = Math.max(CONFIG.min, Math.min(CONFIG.max, freq + d * 100 / 360));
  if (Math.random() < .25) tick();
});
makeKnob($("volKnob"), 872, 440, (d) => { vol = Math.max(0, Math.min(1, vol + d / 270)); });
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowUp") { demarrerSon(); freq = Math.min(CONFIG.max, freq + 1); }
  if (e.key === "ArrowLeft" || e.key === "ArrowDown") { demarrerSon(); freq = Math.max(CONFIG.min, freq - 1); }
});

/* ---------- Sons (Tone.js, voir js/commun.js) : parasites + signal Morse ---------- */
// Points et traits du Morse : fichiers audio (sons/effets/), joués plus aigus ou plus graves
// selon l'accord, comme le sifflement d'une vraie radio mal réglée
const MORSE_POINT = new URL("../../sons/effets/morse-point.wav", import.meta.url).href;
const MORSE_TRAIT = new URL("../../sons/effets/morse-trait.wav", import.meta.url).href;
let parasites, morseVolume, morsePoint, morseTrait, morseAvant = false;
function demarrerSon() {
  if (!son.demarrer()) return;
  son.sortie.gain.value = vol;
  parasites = son.fondBruit({ filtre: "bandpass", frequence: 1600, q: .6, volume: 0 });
  son.fondNote({ frequence: 50, volume: .02 });                 // ronflement 50 Hz
  morseVolume = new son.Tone.Gain(0).connect(son.sortie);
  morsePoint = new son.Tone.Player(MORSE_POINT).connect(morseVolume);
  morseTrait = new son.Tone.Player(MORSE_TRAIT).connect(morseVolume);
}
// Début d'un point ou d'un trait : on joue le fichier correspondant
function jouerSymbole(trait, decalage) {
  const lecteur = trait ? morseTrait : morsePoint;
  if (!lecteur?.loaded) return;
  // décalé de 1 kc/s = 5 % plus aigu ou plus grave (borné pour rester audible)
  lecteur.playbackRate = Math.max(.4, Math.min(2.5, 1 + decalage / 20));
  lecteur.start();
}
// petit cliquetis du bouton d'accord
const tick = () => son.note({ forme: "square", frequence: 2400, vers: 2400, duree: .02, volume: .015 });

/* ---------- Boucle ---------- */
const bigNeedle = $("bigNeedle"), smallNeedle = $("smallNeedle"), rxLamp = $("rxLamp"), rxGlow = $("rxGlow");
const sigMarker = $("sigMarker"), tuneRot = $("tuneRot"), volRot = $("volRot");
let curIdx = 0, msgTime = 0; // msgTime n'avance que quand on est sur le trait rouge
let ditCapte = false;        // GEO-08 déjà dit (première fois sur la bonne fréquence)
let last = performance.now(), meter = 0;
const t0 = performance.now();
function loop(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  const sig = signalFreq(now - t0);
  const off = freq - sig;
  const clarity = Math.max(0, 1 - Math.abs(off) / 12); // 1 = parfaitement accordé
  const locked = Math.abs(off) <= CONFIG.tolerance;
  if (locked) msgTime += dt * 1000; // hors du trait rouge : réception (et bande) à l'arrêt
  const on = locked && morseOn(msgTime);
  if (locked && !ditCapte) { ditCapte = true; dire("GEO-08", "La flotte… Ils appellent encore."); }

  // aiguilles et boutons
  sigMarker.setAttribute("transform", `rotate(${fToDeg(sig)} ${BIG.cx} ${BIG.cy})`);
  bigNeedle.setAttribute("transform", `rotate(${fToDeg(freq)} ${BIG.cx} ${BIG.cy})`);
  tuneRot.setAttribute("transform", `rotate(${(freq - CONFIG.min) * 3.6} 690 466)`);
  volRot.setAttribute("transform", `rotate(${-135 + 270 * vol} 872 440)`);
  const targetMeter = clarity * (on ? .95 : .75) + Math.random() * .08;
  meter += (targetMeter - meter) * Math.min(1, dt * 10);
  smallNeedle.setAttribute("transform", `rotate(${SM.a0 + (SM.a1 - SM.a0) * meter} ${SM.cx} ${SM.cy})`);

  // voyant de réception : clignote au rythme du Morse quand on capte
  const lit = on && clarity > .35;
  rxLamp.setAttribute("fill", lit ? "#ffcf70" : "#3a2108");
  rxGlow.setAttribute("opacity", lit ? .5 + .4 * clarity : 0);

  // son
  if (son.pret && morseVolume) {
    const t = son.maintenant();
    son.sortie.gain.setTargetAtTime(vol, t, .05);
    if (on && !morseAvant) jouerSymbole(seq[seqIndex(msgTime)][1] === 3, off);
    morseVolume.gain.setTargetAtTime(on ? .9 * Math.pow(clarity, .7) : 0, t, .006);
    const crackle = Math.random() < .03 ? 2.5 : 1;
    parasites.volume.setTargetAtTime(.22 * (1 - clarity * .85) * (.75 + Math.random() * .5) * crackle, t, .02);
  }

  morseAvant = on;

  // impression de la bande
  const idx = seqIndex(msgTime);
  while (curIdx !== idx) {
    const [isOn, d] = seq[curIdx];
    if (isOn) addSymbol(d === 3); else addGap(d);
    curIdx = (curIdx + 1) % seq.length;
    // une boucle complète reçue proprement d'une seule traite → tâche validée
    if (curIdx === 0 && !estReussie()) {
      terminer({ code: CONFIG.message });
      dire("GEO-09", "Code quatre-un-huit… Ils savent que je suis là.");
    }
  }
  scroll += (cursor - scroll) * Math.min(1, dt * 8);
  tapeInk.setAttribute("transform", `translate(${HEAD_X - scroll} 0)`);

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
