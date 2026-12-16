// Gestion du son, partagée par toutes les pages, avec la librairie Howler.js
// (https://howlerjs.com, licence MIT) : chargement, lecture, volume, fondus et
// déblocage du son au premier clic (les navigateurs bloquent le son avant).
// - Le choix son activé / coupé est mémorisé dans le navigateur (localStorage).
// - Les volumes aussi : volume général (curseur à côté du bouton son) et un volume par
//   catégorie (panneau Paramètres) : alarmes, dialogues (voix enregistrées), effets
//   sonores (tout le reste). La catégorie d'un son est devinée d'après son fichier.
//
// Page coque : pendant une partie, l'intro et les salles s'affichent dans un cadre
// (iframe) de index.html, qui ne se recharge jamais. Dans ce cas, c'est index.html
// qui joue TOUS les sons : le clic sur « Plonger » suffit pour autoriser le son, et
// les ambiances continuent sans coupure d'une salle à l'autre.
// Une page ouverte seule (pour tester une salle directement) joue ses sons elle-même.
//
// Utilisation (identique dans les deux cas) :
//   const musique = ambiance("../sons/ambiances/fond-marin.mp3", { volume: 0.4 });
//   effet("../sons/effets/porte.mp3");
//   effetNomme("pas", ...) / arreterEffet("pas") / fondu(piste, { volume, duree }) : voir plus bas.
//   brancherBoutonSon(document.getElementById("btn-son"));
//   ambiancesContinues([...]) / reprendreAmbiances() : voir plus bas.
//
// Chaque son renvoyé est une « piste » : piste.volume (lecture / écriture), piste.paused,
// piste.currentTime, piste.play(), piste.pause(), piste.quandJoue(fonction).
import { Howl, Howler } from "howler";

// La coque, si cette page est affichée dedans (même site : on peut appeler ses fonctions)
function trouverCoque() {
  try {
    if (window !== window.top && window.top.sousPressionSon) return window.top.sousPressionSon;
  } catch {
    // Page ouverte depuis un autre site ou en fichier local : pas de coque
  }
  return null;
}
const coque = trouverCoque();

// Chemins des sons : toujours complets, pour qu'ils restent valables dans la coque
const adresse = (src) => new URL(src, location.href).href;

// ==================== Sons joués par CETTE page ====================
// (utilisés directement si la page est seule, ou par les autres pages si c'est la coque)

const CLE = "sous-pression-son";
let actif = localStorage.getItem(CLE) !== "coupe";
const ambiances = new Set(); // ambiances en cours, relancées si le navigateur les a bloquées

if (!coque) Howler.mute(!actif);

// ---------- Volumes (0 à 1) ----------
const CLE_VOLUMES = "sous-pression-volumes";
export const VOLUMES_PAR_DEFAUT = { global: 0.5, alarmes: 0.2, dialogues: 1, effets: 1 };
let niveaux = { ...VOLUMES_PAR_DEFAUT, ...JSON.parse(localStorage.getItem(CLE_VOLUMES) || "{}") };
const vivantes = new Set(); // pistes en cours : on leur applique un nouveau volume tout de suite

// Catégorie d'un son d'après son fichier : sons/voix/… = dialogues, …alarme… = alarmes
const categorieDe = (src) => (/\/voix\//.test(src) ? "dialogues" : /alarme/.test(src) ? "alarmes" : "effets");
const facteur = (categorie) => niveaux[categorie] ?? 1;

if (!coque) Howler.volume(niveaux.global);

// Pause du jeu (js/commun/pause.js) : tout le contexte audio est suspendu, puis repris
// là où il en était. Howler ne le relance pas tout seul au clic suivant.
function _suspendreSon(enPause) {
  const ctx = Howler.ctx;
  if (!ctx) return;
  if (enPause) ctx.suspend();
  else ctx.resume();
}

function _definirVolume(nom, valeur) {
  niveaux = { ...niveaux, [nom]: valeur };
  localStorage.setItem(CLE_VOLUMES, JSON.stringify(niveaux));
  Howler.volume(niveaux.global);
  for (const piste of vivantes) piste.appliquerVolume();
  document.dispatchEvent(new CustomEvent("volume-change", { detail: niveaux }));
}

function _definirSon(valeur) {
  actif = valeur;
  localStorage.setItem(CLE, actif ? "actif" : "coupe");
  Howler.mute(!actif); // coupe tous les sons d'un coup
  document.dispatchEvent(new CustomEvent("son-change", { detail: actif }));
}

// Le son est-il vraiment débloqué par le navigateur ?
const sonDebloque = () => Howler.ctx?.state === "running";

// Relance le son bloqué par le navigateur (appelé à chaque interaction).
// Howler le fait déjà pour les clics sur CETTE page ; les clics dans le cadre
// de la coque arrivent ici par relancer().
function _relancer() {
  Howler._autoResume?.();
  for (const piste of ambiances) if (piste.paused) piste.play();
}

// Une piste Howler, vue comme un élément <audio> (volume, paused, currentTime…)
// piste.volume = volume voulu par la page ; le son joue à ce volume × celui de sa catégorie.
function creerPiste(src, { volume = 1, boucle = false } = {}) {
  const categorie = categorieDe(src);
  let base = volume;
  const howl = new Howl({ src: [src], loop: boucle, volume: base * facteur(categorie) });
  const piste = {
    src,
    get volume() { return base; },
    set volume(v) { base = v; howl.volume(v * facteur(categorie)); },
    appliquerVolume() { howl.volume(base * facteur(categorie)); },
    get paused() { return !howl.playing() || !sonDebloque(); },
    get currentTime() { return howl.state() === "loaded" ? howl.seek() : 0; },
    // Se place à `t` secondes (dès que le son est chargé), en bouclant si besoin
    set currentTime(t) {
      const caler = () => howl.seek(t % (howl.duration() || Infinity));
      if (howl.state() === "loaded") caler();
      else howl.once("load", caler);
    },
    play() { if (!howl.playing()) howl.play(); },
    pause() { howl.pause(); },
    arreter() { vivantes.delete(piste); howl.unload(); },
    fondre(vers, duree) { base = vers; howl.fade(howl.volume(), vers * facteur(categorie), duree * 1000); },
    // Appelle `fonction` quand le son joue vraiment (tout de suite s'il joue déjà)
    quandJoue(fonction) {
      if (!this.paused) fonction();
      else howl.once("play", fonction);
    },
    howl,
  };
  vivantes.add(piste);
  return piste;
}

function _ambiance(src, { volume = 0.5 } = {}) {
  const piste = creerPiste(src, { volume, boucle: true });
  ambiances.add(piste);
  piste.play(); // bloqué ? Howler le lance au premier clic
  return piste;
}

function _effet(src, { volume = 1 } = {}) {
  if (!actif) return null;
  const piste = creerPiste(src, { volume });
  piste.howl.once("end", () => piste.arreter());
  piste.play();
  return piste;
}

// ---------- Boucles sans coupure ----------
// Un MP3 en boucle laisse un petit blanc à chaque tour (silence ajouté au début et à la
// fin par l'encodeur) : sur un son court, on entend un saut. Howler ne sait pas l'éviter.
// Ici le son est décodé, ses silences du début et de la fin sont coupés, et la fin est
// fondue dans le début (fondu enchaîné) pour que la jonction ne s'entende pas.
// Le son passe par Howler (même contexte audio) : coupure et déblocage marchent pareil.

const tampons = new Map(); // adresse -> Promise<AudioBuffer> prêt à boucler

function preparerBoucle(src, { fondu = 0.15, seuil = 0.003 } = {}) {
  if (tampons.has(src)) return tampons.get(src);
  const ctx = Howler.ctx;
  const promesse = fetch(src)
    .then((reponse) => reponse.arrayBuffer())
    .then((donnees) => ctx.decodeAudioData(donnees))
    .then((brut) => {
      // Silences du début et de la fin (tous canaux confondus)
      const canaux = [...Array(brut.numberOfChannels)].map((_, c) => brut.getChannelData(c));
      const fort = (i) => canaux.some((d) => Math.abs(d[i]) > seuil);
      let debut = 0;
      while (debut < brut.length - 1 && !fort(debut)) debut++;
      let fin = brut.length - 1;
      while (fin > debut && !fort(fin)) fin--;
      const utile = fin - debut + 1;
      // Fondu enchaîné : la fin du son se fond dans son début, puis on retire cette fin
      const n = Math.min(Math.round(fondu * brut.sampleRate), Math.floor(utile / 3));
      const boucle = ctx.createBuffer(brut.numberOfChannels, utile - n, brut.sampleRate);
      canaux.forEach((d, c) => {
        const sortie = boucle.getChannelData(c);
        sortie.set(d.subarray(debut, debut + utile - n));
        for (let i = 0; i < n; i++) {
          const p = i / n; // fondu à puissance constante : pas de creux de volume au milieu
          sortie[i] = d[debut + i] * Math.sin(p * Math.PI / 2) + d[debut + utile - n + i] * Math.cos(p * Math.PI / 2);
        }
      });
      return boucle;
    });
  tampons.set(src, promesse);
  return promesse;
}

function _ambianceBoucle(src, { volume = 0.5, fondu } = {}) {
  Howler.volume(Howler.volume()); // crée le contexte audio de Howler s'il n'existe pas encore
  const ctx = Howler.ctx;
  const categorie = categorieDe(src);
  let base = volume;
  const gain = ctx.createGain();
  gain.gain.value = base * facteur(categorie);
  gain.connect(Howler.masterGain);
  const regler = (v) => { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setValueAtTime(v, ctx.currentTime); };
  let source = null;
  let arrete = false; // pause() demandée

  const piste = {
    src,
    get volume() { return base; },
    set volume(v) { base = v; regler(v * facteur(categorie)); },
    appliquerVolume() { regler(base * facteur(categorie)); },
    get paused() { return arrete || !sonDebloque(); },
    play() {
      arrete = false;
      preparerBoucle(src, { fondu }).then((tampon) => {
        if (arrete || source) return;
        source = ctx.createBufferSource();
        source.buffer = tampon;
        source.loop = true;
        source.connect(gain);
        source.start();
      });
    },
    pause() {
      arrete = true;
      source?.stop();
      source = null;
    },
    arreter() { vivantes.delete(piste); this.pause(); },
    fondre(vers, duree) {
      base = vers;
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(vers * facteur(categorie), ctx.currentTime + duree);
    },
    quandJoue(fonction) { fonction(); },
  };
  ambiances.add(piste);
  vivantes.add(piste);
  piste.play();
  return piste;
}

// Fondu de volume vers `volume` en `duree` secondes ; arrête le son s'il arrive à 0.
// Le fondu appartient à la page qui joue le son (la coque) : il continue même
// si la salle affichée dans le cadre change entre-temps.
function _fondu(piste, { volume = 0, duree = 1 } = {}) {
  if (!piste) return;
  clearTimeout(piste.finFondu);
  piste.fondre(volume, duree);
  if (volume > 0) return;
  ambiances.delete(piste);
  piste.finFondu = setTimeout(() => piste.arreter(), duree * 1000);
}

// Effets nommés : un son ponctuel qu'une AUTRE page pourra arrêter (ex. les pas pendant
// le changement de salle, arrêtés quand la salle suivante apparaît)
const nommes = new Map(); // nom -> piste

function _effetNomme(nom, src, options) {
  _arreterEffet(nom, { duree: 0 });
  const piste = _effet(src, options);
  if (piste) nommes.set(nom, piste);
  return piste;
}

function _arreterEffet(nom, { duree = 0.5 } = {}) {
  const piste = nommes.get(nom);
  if (!piste) return;
  nommes.delete(nom);
  _fondu(piste, { volume: 0, duree });
}

// ---------- Ambiances qui continuent d'une page à l'autre ----------
// Dans la coque, elles continuent simplement de jouer. Sur des pages seules, on retient
// où en était chaque son en quittant la page (sessionStorage) et la page suivante le
// reprend au même endroit.

const CLE_AMBIANCES = "sous-pression-ambiances";
const continues = new Map(); // adresse du son -> piste

function _ambiancesContinues(liste, { depuis = [] } = {}) {
  return liste.map(({ fichier, volume }, i) => {
    let piste = continues.get(fichier);
    if (piste) return piste; // déjà en train de jouer (coque) : on ne la relance pas
    piste = _ambiance(fichier, { volume });
    piste.volumeDeBase = volume; // retenu tel quel, même si on baisse le volume ensuite
    continues.set(fichier, piste);
    // Reprise : on se cale là où en était le son, plus le temps du changement de page
    if (depuis[i] !== undefined) piste.currentTime = depuis[i];
    return piste;
  });
}

function _reprendreAmbiances() {
  if (continues.size) return [...continues.values()];
  const sauvegarde = JSON.parse(sessionStorage.getItem(CLE_AMBIANCES) || "null");
  if (!sauvegarde) return [];
  const ecart = (Date.now() - sauvegarde.quitte) / 1000;
  return _ambiancesContinues(sauvegarde.pistes, { depuis: sauvegarde.pistes.map((p) => p.temps + ecart) });
}

function _arreterAmbiancesContinues() {
  for (const piste of continues.values()) {
    piste.arreter();
    ambiances.delete(piste);
  }
  continues.clear();
  sessionStorage.removeItem(CLE_AMBIANCES);
}

// Arrête une seule ambiance continue, reconnue par la fin de son nom de fichier (ex. "alarme.mp3")
function _arreterAmbianceContinue(nomFichier) {
  for (const [fichier, piste] of continues) {
    if (!fichier.endsWith(nomFichier)) continue;
    piste.arreter();
    ambiances.delete(piste);
    continues.delete(fichier);
  }
}

addEventListener("pagehide", () => {
  if (!continues.size) return;
  sessionStorage.setItem(CLE_AMBIANCES, JSON.stringify({
    quitte: Date.now(),
    pistes: [...continues.values()].map((p) => ({ fichier: p.src, volume: p.volumeDeBase, temps: p.currentTime })),
  }));
});

// Cette page peut servir de coque aux pages affichées dans son cadre
if (!coque) {
  addEventListener("pointerdown", _relancer);
  addEventListener("keydown", _relancer);
  window.sousPressionSon = {
    ambiance: _ambiance,
    ambianceBoucle: _ambianceBoucle,
    effet: _effet,
    effetNomme: _effetNomme,
    arreterEffet: _arreterEffet,
    fondu: _fondu,
    ambiancesContinues: _ambiancesContinues,
    reprendreAmbiances: _reprendreAmbiances,
    arreterAmbiancesContinues: _arreterAmbiancesContinues,
    arreterAmbianceContinue: _arreterAmbianceContinue,
    definirSon: _definirSon,
    sonActif: () => actif,
    volumes: () => niveaux,
    definirVolume: _definirVolume,
    suspendreSon: _suspendreSon,
    relancer: _relancer,
    oublier: (piste) => ambiances.delete(piste),
    document,
  };
} else {
  // Les clics dans le cadre n'arrivent pas jusqu'à la coque : on les lui transmet
  addEventListener("pointerdown", () => coque.relancer());
  addEventListener("keydown", () => coque.relancer());
}

// Le lecteur de sons à utiliser : la coque s'il y en a une, sinon cette page
const lecteur = coque ?? window.sousPressionSon;

// ==================== Fonctions à utiliser dans les pages ====================

export function sonActif() {
  return lecteur.sonActif();
}

export function definirSon(valeur) {
  lecteur.definirSon(valeur);
}

export function basculerSon() {
  definirSon(!sonActif());
}

// Volumes de 0 à 1 : { global, alarmes, dialogues, effets }
export function volumes() {
  return lecteur.volumes();
}

// definirVolume("global", 0.8) · definirVolume("alarmes", 0.5) …
export function definirVolume(nom, valeur) {
  lecteur.definirVolume(nom, valeur);
}

// Pause du jeu : suspendreSon(true) arrête tous les sons, suspendreSon(false) les reprend
export function suspendreSon(enPause) {
  lecteur.suspendreSon(enPause);
}

// Appelle `fonction(volumes)` à chaque changement de volume (sur n'importe quelle page)
export function quandVolumeChange(fonction) {
  lecteur.document.addEventListener("volume-change", (e) => fonction(e.detail));
}

// Son en boucle (ambiance, musique). Renvoie la piste pour pouvoir
// baisser le volume ou l'arrêter (ex. gsap.to(piste, { volume: 0 })).
export function ambiance(src, options) {
  return lecteur.ambiance(adresse(src), options);
}

// Comme ambiance(), pour un son COURT qui doit boucler sans saut (ex. moteurs) :
// silences coupés et fondu enchaîné entre la fin et le début.
// fondu = durée du fondu enchaîné en secondes (0.15 par défaut ; plus long = plus doux)
export function ambianceBoucle(src, options) {
  return lecteur.ambianceBoucle(adresse(src), options);
}

// Arrête pour de bon une ambiance (elle ne sera plus relancée au clic suivant)
export function arreterAmbiance(piste) {
  piste.arreter();
  lecteur.oublier(piste);
}

// Son ponctuel (bruitage). Rien n'est joué si le son est coupé.
export function effet(src, options) {
  return lecteur.effet(adresse(src), options);
}

// Son ponctuel qu'une autre page pourra arrêter avec arreterEffet(nom) :
//   effetNomme("pas", "../sons/effets/pas.mp3");   puis, plus tard : arreterEffet("pas", { duree: 0.5 })
export function effetNomme(nom, src, options) {
  return lecteur.effetNomme(nom, adresse(src), options);
}

export function arreterEffet(nom, options) {
  lecteur.arreterEffet(nom, options);
}

// Fondu de volume d'un son (ambiance ou effet) ; à 0, le son s'arrête :
//   fondu(piste, { volume: 0.6, duree: 1.5 })   fondu(piste, { volume: 0, duree: 1 })
export function fondu(piste, options) {
  lecteur.fondu(piste, options);
}

// Lance des ambiances en boucle qui continuent dans les pages suivantes :
//   const pistes = ambiancesContinues([{ fichier: "sons/ambiances/alarme.mp3", volume: 0.5 }]);
// Si l'une d'elles joue déjà, elle continue sans redémarrer.
export function ambiancesContinues(liste) {
  return lecteur.ambiancesContinues(liste.map((s) => ({ ...s, fichier: adresse(s.fichier) })));
}

// Ambiances lancées par une page précédente (rien si on arrive directement sur la page)
export function reprendreAmbiances() {
  return lecteur.reprendreAmbiances();
}

// Arrête les ambiances continues (ex. nouvelle partie)
export function arreterAmbiancesContinues() {
  lecteur.arreterAmbiancesContinues();
}

// Arrête une seule ambiance continue : arreterAmbianceContinue("alarme.mp3")
export function arreterAmbianceContinue(nomFichier) {
  lecteur.arreterAmbianceContinue(nomFichier);
}

// Télécharge des sons à l'avance (ex. ceux de la page suivante) pour qu'ils
// démarrent sans attendre quand on y arrive
export function precharger(fichiers) {
  for (const fichier of fichiers) fetch(adresse(fichier)).catch(() => {});
}

// Relie un bouton au son : clic = activer / couper, et mise à jour de son état
// (aria-pressed = son coupé, pour l'accessibilité ; classe "son-coupe" pour le CSS).
export function brancherBoutonSon(bouton) {
  const maj = () => {
    const actuel = sonActif();
    bouton.classList.toggle("son-coupe", !actuel);
    bouton.setAttribute("aria-pressed", String(!actuel));
    bouton.setAttribute("aria-label", actuel ? "Couper le son" : "Activer le son");
  };
  bouton.addEventListener("click", basculerSon);
  lecteur.document.addEventListener("son-change", maj);
  maj();
}
