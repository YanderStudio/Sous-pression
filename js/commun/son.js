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
    effet: _effet,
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

// Arrête pour de bon une ambiance (elle ne sera plus relancée au clic suivant)
export function arreterAmbiance(piste) {
  piste.pause();
  lecteur.oublier(piste);
}

// Son ponctuel (bruitage). Rien n'est joué si le son est coupé.
export function effet(src, options) {
  return lecteur.effet(adresse(src), options);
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
