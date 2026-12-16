// Outils partagés par toutes les interfaces d'énigmes (enigmes/interface-*.html).
// Chaque énigme importe ce fichier depuis son script (enigmes/js/<nom>.js) :
//   import { $, dessiner, dire, terminer, son, ... } from "./commun.js";
//
// Ce fichier, en se chargeant :
//   - ajoute au SVG les filtres et dégradés communs (grain, taches, lueur, chrome…)
//     sauf ceux que l'énigme redéfinit elle-même dans ses <defs> ;
//   - remplit <g id="eclairage"> (taches, grain, lumière de la lampe, vignette)
//     et ajoute le clignotement de la lumière (#flicker) par-dessus tout ;
//   - branche la croix de fermeture (#close).
//
// Le son est fabriqué en direct avec la librairie Tone.js (https://tonejs.github.io,
// licence MIT) : aucun fichier audio. Voir l'objet `son` plus bas.
import * as Tone from "tone";
import { ecrireTexte } from "../../js/commun/machine-a-ecrire.js"; // texte lettre par lettre, comme l'intro

// ==================== Réglages venus du jeu ====================
// ?son=0 : son coupé · ?reduit=1 : mouvements réduits (voir js/commun/enigmes.js)
export const PARAMS = new URLSearchParams(location.search);
export const SON_ACTIF = PARAMS.get("son") !== "0";
export const REDUIT = PARAMS.get("reduit") === "1" || matchMedia("(prefers-reduced-motion: reduce)").matches;

// Volumes choisis dans le jeu (js/commun/son.js, même clé dans le navigateur) :
// global × effets pour les sons de l'énigme, global × dialogues pour les voix.
const CLE_VOLUMES = "sous-pression-volumes";
const lireVolumes = () => ({ global: 0.5, dialogues: 1, effets: 1, ...JSON.parse(localStorage.getItem(CLE_VOLUMES) || "{}") });
let volumes = lireVolumes();
const VOLUME_SORTIE = 0.8; // volume général des sons de l'énigme, avant les réglages du joueur

// ==================== Petits outils ====================
export const $ = (id) => document.getElementById(id);
export const plusTard = (ms, fonction) => setTimeout(fonction, ms);

// Point sur un cercle : centre (cx, cy), rayon r, angle en degrés (0 = en haut, sens horaire)
export function polaire(cx, cy, r, degres) {
  const a = (degres - 90) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

// Ajoute du SVG écrit comme dans la page, et renvoie le dernier élément ajouté :
//   const bouton = dessiner(groupe, `<g class="focusable"><rect x="${x}" .../></g>`);
// `parent` : un élément, ou son id.
export function dessiner(parent, svg) {
  const cible = typeof parent === "string" ? $(parent) : parent;
  cible.insertAdjacentHTML("beforeend", svg);
  return cible.lastElementChild;
}

// ==================== Décor commun ====================
// Filtres et dégradés utilisés par toutes les interfaces. Une énigme peut en
// redéfinir un dans ses propres <defs> (même id) : c'est alors le sien qui sert.
const DEFS_COMMUNES = `
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="4"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -.62"/>
  </filter>
  <filter id="paperStain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="8"/>
    <feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .12  2 0 0 0 -1.05"/>
  </filter>
  <filter id="soft"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="8"/></filter>

  <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4d5a4b"/><stop offset=".75" stop-color="#3a4539"/><stop offset="1" stop-color="#2b332a"/>
  </linearGradient>
  <linearGradient id="chrome"><stop stop-color="#8f918a"/></linearGradient>
  <radialGradient id="dialFace"><stop stop-color="#e7d7ae"/></radialGradient>
  <linearGradient id="paper"><stop stop-color="#e0d8c1"/></linearGradient>
  <radialGradient id="lampLight" cx="50%" cy="-5%" r="85%">
    <stop offset="0" stop-color="#ffe3a8" stop-opacity=".26"/><stop offset=".55" stop-color="#ffd890" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="vignette" cx="50%" cy="45%" r="75%">
    <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/>
  </radialGradient>
  <clipPath id="sceneClip"><rect width="1000" height="640" rx="8"/></clipPath>
`;

// Calques posés par-dessus toute la scène, dans <g id="eclairage"> (grain léger, lampe, vignettage)
const ECLAIRAGE = `
  <rect width="1000" height="640" fill="#000" filter="url(#grain)" opacity=".2"/>
  <rect width="1000" height="640" fill="url(#lampLight)"/>
  <rect width="1000" height="640" fill="url(#vignette)"/>
`;

{
  const svg = document.querySelector("svg");
  const defs = svg.querySelector("defs") ?? dessiner(svg, "<defs></defs>");
  // On n'ajoute que les définitions que l'énigme n'a pas déjà
  const modele = document.createElementNS("http://www.w3.org/2000/svg", "defs");
  modele.innerHTML = DEFS_COMMUNES;
  for (const def of [...modele.children].reverse()) if (!$(def.id)) defs.prepend(def);

  const eclairage = $("eclairage");
  if (eclairage) {
    eclairage.setAttribute("pointer-events", "none");
    dessiner(eclairage, ECLAIRAGE);
  }
}

// ==================== Clignotement de la lumière ====================
// Un rectangle noir par-dessus tout, qui clignote toutes les 4 à 11 secondes.
{
  const scene = document.querySelector("[clip-path='url(#sceneClip)']") ?? document.querySelector("svg");
  const voile = dessiner(scene, `<rect id="flicker" width="1000" height="640" fill="#000" opacity="0" pointer-events="none"/>`);
  const clignoter = () => {
    if (!REDUIT) {
      [[0, .35], [60, 0], [110, .2], [160, 0]].forEach(([ms, opacite]) =>
        plusTard(ms, () => voile.setAttribute("opacity", opacite)));
    }
    plusTard(4000 + Math.random() * 7000, clignoter);
  };
  plusTard(3000, clignoter);
}

// ==================== Messages au jeu ====================
// Envoie un message au jeu (page parente, voir js/commun/enigmes.js).
// Le même message est aussi émis sur la page (window), pour tester l'interface seule.
export function envoyer(message) {
  window.dispatchEvent(new CustomEvent(message.type, { detail: message }));
  if (window.parent !== window) window.parent.postMessage(message, "*");
}

let idEnigme = "";
let quandFermee = null;

// À appeler une fois au début du script de l'énigme :
//   demarrerEnigme("batteries");   ou   demarrerEnigme("radio", { quandFermee: () => … })
export function demarrerEnigme(id, options = {}) {
  idEnigme = id;
  quandFermee = options.quandFermee ?? null;
}

// Énigme réussie ; `resultat` part avec le message (ex. { code: "418" })
let reussie = false;
export function terminer(resultat = {}) {
  if (reussie) return;
  reussie = true;
  envoyer({ type: "taskComplete", id: idEnigme, ...resultat });
}
export const estReussie = () => reussie;
// Énigme déjà réussie dans une partie précédente (rouverte pour la consulter) : rien n'est renvoyé au jeu
export function dejaReussie() { reussie = true; }

// Croix de fermeture
$("close")?.addEventListener("click", () => {
  quandFermee?.();
  son.arreter();
  envoyer({ type: "taskClose", id: idEnigme });
});

// Réplique de Geoffrey : boîte de dialogue façon visual novel en bas de l'énigme (comme l'intro).
// Le texte s'écrit lettre par lettre ; la boîte reste `duree` ms une fois le texte écrit.
// Clic sur la boîte : tout le texte d'un coup, puis fermeture. À la fermeture, l'interface
// envoie taskLineEnd : le jeu peut alors afficher ses propres messages (une boîte à la fois).
const NOM_REPLIQUES = "GEOFFREY"; // étiquette au-dessus de la boîte
let minuteurSousTitre, ecritureSousTitre, boiteSousTitre;
function preparerSousTitre() {
  const boite = $("subtitle");
  boite.innerHTML = `
    <span class="subtitle-nom">${NOM_REPLIQUES}</span>
    <span class="subtitle-texte" aria-hidden="true"></span>
    <span class="subtitle-lu"></span>
    <span class="subtitle-suite" aria-hidden="true">▼</span>`;
  boite.addEventListener("click", (e) => {
    e.stopPropagation(); // le clic ne touche pas l'énigme dessous
    if (ecritureSousTitre) ecritureSousTitre.fin();
    else cacherSousTitre();
  });
  return boite;
}
function cacherSousTitre() {
  clearTimeout(minuteurSousTitre);
  if (!boiteSousTitre?.classList.contains("show")) return;
  boiteSousTitre.classList.remove("show");
  envoyer({ type: "taskLineEnd", id: idEnigme });
}
// Voix enregistrées : sons/voix/<id>.wav (script de doublage). Les autres répliques (TXT-…, FUI-…)
// restent en texte seul.
const VOIX = new Set(["GEO-03", "GEO-04", "GEO-05", "GEO-06", "GEO-08", "GEO-09", "GEO-10", "GEO-11", "GEO-12",
  "GEO-13", "GEO-15", "GEO-17", "GEO-18", "GEO-20", "GEO-21", "GEO-22"]);
const VOLUME_VOIX = -2; // en décibels
let voixEnCours = null, numeroVoix = 0;
function jouerVoix(idReplique) {
  numeroVoix++;
  voixEnCours?.stop();
  voixEnCours = null;
  if (!SON_ACTIF || !VOIX.has(idReplique)) return;
  if (Tone.getContext().state !== "running") Tone.start();
  const numero = numeroVoix;
  tampon(`../sons/voix/${idReplique}.wav`).then((audio) => {
    if (numero !== numeroVoix) return; // une autre réplique a pris la place entre-temps
    // directement vers les haut-parleurs : le volume de la radio ne baisse pas la voix
    const lecteur = new Tone.Player(audio).toDestination();
    lecteur.volume.value = VOLUME_VOIX + Tone.gainToDb(volumes.global * volumes.dialogues);
    lecteur.onstop = () => { lecteur.dispose(); if (voixEnCours === lecteur) voixEnCours = null; };
    lecteur.start();
    voixEnCours = lecteur;
  }).catch(() => console.warn("Voix introuvable :", idReplique));
}

export function dire(idReplique, texte, { duree = 3000 } = {}) {
  jouerVoix(idReplique);
  boiteSousTitre ??= preparerSousTitre();
  const boite = boiteSousTitre;
  clearTimeout(minuteurSousTitre);
  ecritureSousTitre?.arreter();
  boite.querySelector(".subtitle-lu").textContent = texte; // texte entier pour les lecteurs d'écran
  boite.classList.remove("fini");
  boite.classList.add("show");
  ecritureSousTitre = ecrireTexte(boite.querySelector(".subtitle-texte"), texte, {
    quandFini: () => {
      ecritureSousTitre = null;
      boite.classList.add("fini");
      minuteurSousTitre = plusTard(duree, cacherSousTitre);
    },
  });
  envoyer({ type: "taskLine", id: idEnigme, line: idReplique });
}

// Secousse de l'interface (classe .shake sur .wrap, voir le CSS de l'énigme)
export function secouer(duree = 1600) {
  const wrap = document.querySelector(".wrap");
  wrap.classList.remove("shake");
  void wrap.offsetWidth; // relance l'animation CSS
  wrap.classList.add("shake");
  plusTard(duree, () => wrap.classList.remove("shake"));
}

// ==================== Son (Tone.js) ====================
// Volume changé dans le panneau Paramètres pendant que l'énigme est ouverte
addEventListener("storage", (e) => {
  if (e.key !== CLE_VOLUMES) return;
  volumes = lireVolumes();
  sortie?.gain.rampTo(VOLUME_SORTIE * volumes.global * volumes.effets, 0.1);
  if (voixEnCours) voixEnCours.volume.value = VOLUME_VOIX + Tone.gainToDb(volumes.global * volumes.dialogues);
});
// Le son ne peut démarrer qu'après un clic ou une touche : chaque énigme appelle
// son.demarrer() dans ses gestionnaires de clic / clavier. Ensuite :
//   son.note({ frequence: 880, duree: .2, volume: .1 })                         bip
//   son.note({ forme: "sawtooth", frequence: 160, vers: 50, duree: .1 })        glissando
//   son.bruit({ filtre: "bandpass", frequence: 2200, duree: .06, volume: .4 })  clac
//   const eau = son.fondBruit({ filtre: "bandpass", frequence: 420, volume: 0 });  eau.volume.rampTo(.2, .5)
//   const moteur = son.fondNote({ forme: "sawtooth", frequence: 25, volume: 0 }); moteur.frequence.rampTo(60, 1)
// Toutes les fonctions acceptent `dans` : délai en secondes avant le son.
// Formes : "sine", "square", "triangle", "sawtooth" ; filtres : "lowpass", "highpass", "bandpass".
let sortie = null; // volume général des sons de l'énigme
// Fichiers audio déjà chargés (un seul téléchargement par fichier)
const tampons = new Map();
function tampon(src) {
  const adresse = new URL(src, location.href).href;
  if (!tampons.has(adresse)) {
    tampons.set(adresse, new Promise((ok, erreur) => {
      const audio = new Tone.ToneAudioBuffer(adresse, () => ok(audio), erreur);
    }));
  }
  return tampons.get(adresse);
}

export const son = {
  // Renvoie true au tout premier démarrage : l'énigme peut alors lancer ses sons de fond.
  // Appelé à l'ouverture, le son peut rester bloqué par le navigateur : chaque appel suivant
  // (au premier clic) le débloque.
  demarrer() {
    if (!SON_ACTIF) return false;
    if (Tone.getContext().state !== "running") Tone.start();
    if (sortie) return false;
    Tone.getContext().lookAhead = 0; // les sons partent tout de suite
    sortie = new Tone.Gain(VOLUME_SORTIE * volumes.global * volumes.effets).toDestination();
    return true;
  },

  get pret() { return sortie !== null; },

  arreter() {
    if (!sortie) return;
    sortie.gain.rampTo(0, 0.05);
    plusTard(100, () => Tone.getContext().rawContext.suspend?.());
  },

  // Pour programmer soi-même des sons Tone.js : son.Tone, son.sortie, son.maintenant()
  Tone,
  get sortie() { return sortie; },
  maintenant: () => Tone.immediate(),

  // Note courte qui s'éteint : de `frequence` vers `vers` en `duree` secondes
  note({ forme = "sine", frequence, vers = frequence, duree, volume = 0.1, dans = 0 }) {
    if (!sortie) return;
    const t = Tone.immediate() + dans;
    const enveloppe = new Tone.Gain(0).connect(sortie);
    const osc = new Tone.Oscillator(frequence, forme).connect(enveloppe);
    osc.frequency.setValueAtTime(frequence, t);
    if (vers !== frequence) osc.frequency.exponentialRampToValueAtTime(vers, t + duree);
    enveloppe.gain.setValueAtTime(volume, t);
    enveloppe.gain.exponentialRampToValueAtTime(0.0005, t + duree);
    osc.start(t).stop(t + duree + 0.05);
    osc.onstop = () => { osc.dispose(); enveloppe.dispose(); };
  },

  // Bruit filtré qui monte en `attaque` secondes puis s'éteint (clac, souffle, choc…)
  bruit({ filtre = "bandpass", frequence = 1000, q = 1, duree, volume = 0.3, attaque = 0, dans = 0 }) {
    if (!sortie) return;
    const t = Tone.immediate() + dans;
    const enveloppe = new Tone.Gain(0).connect(sortie);
    const passe = new Tone.Filter({ type: filtre, frequency: frequence, Q: q }).connect(enveloppe);
    const source = new Tone.Noise("white").connect(passe);
    if (attaque > 0) {
      enveloppe.gain.setValueAtTime(0.0001, t);
      enveloppe.gain.exponentialRampToValueAtTime(volume, t + attaque);
    } else {
      enveloppe.gain.setValueAtTime(volume, t);
    }
    enveloppe.gain.exponentialRampToValueAtTime(0.0005, t + duree);
    source.start(t).stop(t + duree + 0.05);
    source.onstop = () => { source.dispose(); passe.dispose(); enveloppe.dispose(); };
  },

  // Bruit de fond continu (grondement, eau qui coule…). Renvoie { volume, filtre, arreter() } :
  // volume et filtre.frequency se règlent avec .value ou .rampTo(valeur, secondes).
  fondBruit({ filtre = "lowpass", frequence = 200, q = 1, volume = 0.05 }) {
    if (!sortie) return null;
    const niveau = new Tone.Gain(volume).connect(sortie);
    const passe = new Tone.Filter({ type: filtre, frequency: frequence, Q: q }).connect(niveau);
    const source = new Tone.Noise("white").connect(passe).start();
    return { volume: niveau.gain, filtre: passe, arreter: () => source.stop() };
  },

  // Gargouillis d'eau (2,6 s) : grondement qui tremble + bulles. Utilisé quand l'eau envahit le couloir.
  gargouillis() {
    if (!sortie) return;
    const t = Tone.immediate();
    const volume = new Tone.Gain(0.25).connect(sortie);
    const tremblement = new Tone.Tremolo(7, 0.9).connect(volume).start();
    const bruit = new Tone.Noise("white").connect(new Tone.Filter({ type: "lowpass", frequency: 520, Q: 2 }).connect(tremblement));
    volume.gain.linearRampToValueAtTime(0.3, t + 2);
    volume.gain.linearRampToValueAtTime(0, t + 2.6);
    bruit.start(t).stop(t + 2.6);
    for (let i = 0; i < 18; i++) {
      this.note({ frequence: 180 + Math.random() * 150, vers: 500 + Math.random() * 500, duree: 0.06, volume: 0.12, dans: Math.random() * 2.3 });
    }
  },

  // Fichier audio (sons/…) : chemin depuis enigmes/, ex. son.fichier("../sons/effets/porte-metal.mp3").
  // debut / duree (secondes) : ne jouer qu'un morceau du fichier ; boucle : répéter sans fin ;
  // vitesse : 1 = normal, 0.8 = plus lent et plus grave. Renvoie { volume, arreter(fondu) }.
  fichier(src, { volume = 0.5, debut = 0, duree, boucle = false, vitesse = 1, dans = 0 } = {}) {
    if (!sortie) return null;
    const niveau = new Tone.Gain(volume).connect(sortie);
    let lecteur = null, arrete = false;
    tampon(src).then((audio) => {
      if (arrete) return;
      lecteur = new Tone.Player({ url: audio, loop: boucle, playbackRate: vitesse }).connect(niveau);
      const t = Tone.immediate() + dans;
      lecteur.start(t, debut, boucle ? undefined : duree);
      if (duree && !boucle) { // petit fondu de fin pour ne pas couper net
        niveau.gain.setValueAtTime(volume, t + duree * 0.7);
        niveau.gain.linearRampToValueAtTime(0, t + duree);
      }
      if (!boucle) lecteur.onstop = () => { lecteur.dispose(); niveau.dispose(); };
    }).catch(() => console.warn("Son introuvable :", src));
    return {
      volume: niveau.gain,
      arreter(fondu = 0.3) {
        arrete = true;
        niveau.gain.rampTo(0, fondu);
        plusTard(fondu * 1000 + 50, () => lecteur?.stop());
      },
    };
  },

  // Note continue (ronflement, moteur…). Renvoie { volume, frequence, arreter() }.
  // filtre (facultatif) : { type: "lowpass", frequence: 400 }
  fondNote({ forme = "sine", frequence, volume = 0.02, filtre = null }) {
    if (!sortie) return null;
    const niveau = new Tone.Gain(volume).connect(sortie);
    const suite = filtre
      ? new Tone.Filter({ type: filtre.type ?? "lowpass", frequency: filtre.frequence, Q: filtre.q ?? 1 }).connect(niveau)
      : niveau;
    const osc = new Tone.Oscillator(frequence, forme).connect(suite).start();
    return { volume: niveau.gain, frequence: osc.frequency, arreter: () => osc.stop() };
  },
};
