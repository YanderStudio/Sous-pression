// Gestion du son, partagée par toutes les pages.
// - Le choix son activé / coupé est mémorisé dans le navigateur (localStorage).
// - Les navigateurs bloquent le son tant que le joueur n'a pas cliqué ou tapé une touche
//   SUR LA PAGE : l'ambiance démarre donc à la première interaction si elle n'a pas pu
//   démarrer seule.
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
const ambiances = new Set();

function _definirSon(valeur) {
  actif = valeur;
  localStorage.setItem(CLE, actif ? "actif" : "coupe");
  for (const piste of ambiances) piste.muted = !actif;
  document.dispatchEvent(new CustomEvent("son-change", { detail: actif }));
}

// Relance les ambiances que le navigateur a bloquées (appelé à chaque interaction)
function _relancer() {
  for (const piste of ambiances) if (piste.paused) piste.play().catch(() => {});
}
addEventListener("pointerdown", _relancer);
addEventListener("keydown", _relancer);

function _ambiance(src, { volume = 0.5 } = {}) {
  const piste = new Audio(src);
  piste.loop = true;
  piste.volume = volume;
  piste.muted = !actif;
  ambiances.add(piste);
  piste.play().catch(() => {}); // bloqué ? relancé à la première interaction
  return piste;
}

function _effet(src, { volume = 1 } = {}) {
  if (!actif) return null;
  const piste = new Audio(src);
  piste.volume = volume;
  piste.play().catch(() => {});
  return piste;
}

// ---------- Boucles sans coupure (Web Audio) ----------
// <audio loop> laisse un petit blanc à chaque tour (silence ajouté au début et à la fin
// des MP3 par l'encodeur) : sur un son court, on entend un saut. Ici le son est décodé,
// ses silences du début et de la fin sont coupés, et la fin est fondue dans le début
// (fondu enchaîné) pour que la jonction ne s'entende pas.
// L'objet renvoyé s'utilise comme un <audio> : volume, muted, paused, play(), pause().

let contexteAudio = null;
const tampons = new Map(); // adresse -> Promise<AudioBuffer> prêt à boucler

function preparerBoucle(src, { fondu = 0.15, seuil = 0.003 } = {}) {
  if (tampons.has(src)) return tampons.get(src);
  const promesse = fetch(src)
    .then((reponse) => reponse.arrayBuffer())
    .then((donnees) => contexteAudio.decodeAudioData(donnees))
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
      const boucle = contexteAudio.createBuffer(brut.numberOfChannels, utile - n, brut.sampleRate);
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
  contexteAudio ??= new AudioContext();
  const gain = contexteAudio.createGain();
  gain.connect(contexteAudio.destination);
  let source = null;
  let volumeActuel = volume;
  let coupe = !actif;
  let arrete = false; // pause() demandée
  const appliquer = () => gain.gain.setValueAtTime(coupe ? 0 : volumeActuel, contexteAudio.currentTime);
  appliquer();

  const piste = {
    src,
    get volume() { return volumeActuel; },
    set volume(v) { volumeActuel = v; appliquer(); },
    get muted() { return coupe; },
    set muted(v) { coupe = v; appliquer(); },
    // Bloqué par le navigateur (pas encore d'interaction) = en pause : relancé au clic
    get paused() { return arrete || contexteAudio.state !== "running"; },
    play() {
      arrete = false;
      const demarrer = preparerBoucle(src, { fondu }).then((tampon) => {
        if (arrete || source) return;
        source = contexteAudio.createBufferSource();
        source.buffer = tampon;
        source.loop = true;
        source.connect(gain);
        source.start();
      });
      return contexteAudio.resume().then(() => demarrer);
    },
    pause() {
      arrete = true;
      source?.stop();
      source = null;
    },
  };
  ambiances.add(piste);
  piste.play().catch(() => {}); // bloqué ? relancé à la première interaction
  return piste;
}

// Fondu de volume vers `volume` en `duree` secondes ; arrête le son s'il arrive à 0.
// Le minuteur appartient à la page qui joue le son (la coque) : le fondu continue même
// si la salle affichée dans le cadre change entre-temps.
function _fondu(piste, { volume = 0, duree = 1 } = {}) {
  if (!piste) return;
  clearInterval(piste.minuteurFondu);
  const depart = piste.volume;
  const debut = performance.now();
  const etape = () => {
    const p = duree > 0 ? Math.min(1, (performance.now() - debut) / (duree * 1000)) : 1;
    piste.volume = depart + (volume - depart) * p;
    if (p < 1) return;
    clearInterval(piste.minuteurFondu);
    if (volume === 0) {
      piste.pause();
      ambiances.delete(piste);
    }
  };
  piste.minuteurFondu = setInterval(etape, 30);
  etape();
}

// Effets nommés : un son ponctuel qu'une AUTRE page pourra arrêter (ex. les pas pendant
// le changement de salle, arrêtés quand la salle suivante apparaît)
const nommes = new Map(); // nom -> <audio>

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
const continues = new Map(); // adresse du son -> <audio>

function _ambiancesContinues(liste, { depuis = [] } = {}) {
  return liste.map(({ fichier, volume }, i) => {
    let piste = continues.get(fichier);
    if (piste) return piste; // déjà en train de jouer (coque) : on ne la relance pas
    piste = _ambiance(fichier, { volume });
    piste.volumeDeBase = volume; // retenu tel quel, même si on baisse le volume ensuite
    continues.set(fichier, piste);
    // Reprise : on se cale là où en était le son, plus le temps du changement de page
    const temps = depuis[i];
    if (temps !== undefined) {
      const caler = () => { piste.currentTime = temps % (piste.duration || Infinity); };
      if (piste.readyState >= 1) caler();
      else piste.addEventListener("loadedmetadata", caler, { once: true });
    }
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
    piste.pause();
    ambiances.delete(piste);
  }
  continues.clear();
  sessionStorage.removeItem(CLE_AMBIANCES);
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
    definirSon: _definirSon,
    sonActif: () => actif,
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

// Son en boucle (ambiance, musique). Renvoie l'élément <audio> pour pouvoir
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
  piste.pause();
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
