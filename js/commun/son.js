// Gestion du son, partagée par toutes les pages.
// - Le choix son activé / coupé est mémorisé dans le navigateur (localStorage).
// - Les navigateurs bloquent le son tant que le joueur n'a pas cliqué ou tapé une touche :
//   l'ambiance démarre donc à la première interaction si elle n'a pas pu démarrer seule.
//
// Utilisation :
//   const musique = ambiance("../sons/ambiances/fond-marin.mp3", { volume: 0.4 });
//   effet("../sons/effets/porte.mp3");
//   brancherBoutonSon(document.getElementById("btn-son"));

const CLE = "sous-pression-son";
let actif = localStorage.getItem(CLE) !== "coupe";
const ambiances = new Set();

export function sonActif() {
  return actif;
}

export function definirSon(valeur) {
  actif = valeur;
  localStorage.setItem(CLE, actif ? "actif" : "coupe");
  for (const piste of ambiances) piste.muted = !actif;
  document.dispatchEvent(new CustomEvent("son-change", { detail: actif }));
}

export function basculerSon() {
  definirSon(!actif);
}

// Son en boucle (ambiance, musique). Renvoie l'élément <audio> pour pouvoir
// baisser le volume ou l'arrêter (ex. gsap.to(piste, { volume: 0 })).
export function ambiance(src, { volume = 0.5 } = {}) {
  const piste = new Audio(src);
  piste.loop = true;
  piste.volume = volume;
  piste.muted = !actif;
  ambiances.add(piste);

  const lancer = () => piste.play().catch(() => {});
  lancer();
  // Si le navigateur a bloqué la lecture, on réessaie à la première interaction
  addEventListener("pointerdown", lancer, { once: true });
  addEventListener("keydown", lancer, { once: true });
  return piste;
}

// ---------- Ambiances qui continuent d'une page à l'autre ----------
// Chaque page est un fichier HTML à part : le son s'arrête forcément au changement
// de page. Pour donner l'impression qu'il continue, on retient où en était chaque
// ambiance en quittant la page, et la page suivante la reprend au même endroit.
//
//   const pistes = ambiancesContinues([{ fichier: "sons/ambiances/alarme.mp3", volume: 0.5 }]);
//   ... et sur la page suivante : const pistes = reprendreAmbiances();

const CLE_AMBIANCES = "sous-pression-ambiances";

// Lance des ambiances en boucle et les rend « continues » (voir reprendreAmbiances)
export function ambiancesContinues(liste, { depuis = [] } = {}) {
  const pistes = liste.map(({ fichier, volume }, i) => {
    const piste = ambiance(new URL(fichier, location.href).href, { volume });
    piste.volumeDeBase = volume; // retenu tel quel, même si on baisse le volume ensuite
    // Reprise : on se cale là où en était le son, plus le temps du changement de page
    const temps = depuis[i];
    if (temps !== undefined) {
      const caler = () => { piste.currentTime = temps % (piste.duration || Infinity); };
      if (piste.readyState >= 1) caler();
      else piste.addEventListener("loadedmetadata", caler, { once: true });
    }
    return piste;
  });

  addEventListener("pagehide", () => {
    sessionStorage.setItem(CLE_AMBIANCES, JSON.stringify({
      quitte: Date.now(),
      pistes: pistes.map((p) => ({ fichier: p.src, volume: p.volumeDeBase, temps: p.currentTime })),
    }));
  });
  return pistes;
}

// Reprend les ambiances de la page précédente (rien si on arrive directement sur la page)
export function reprendreAmbiances() {
  const sauvegarde = JSON.parse(sessionStorage.getItem(CLE_AMBIANCES) || "null");
  if (!sauvegarde) return [];
  const ecart = (Date.now() - sauvegarde.quitte) / 1000;
  return ambiancesContinues(sauvegarde.pistes, { depuis: sauvegarde.pistes.map((p) => p.temps + ecart) });
}

// Arrête les ambiances continues : la page suivante ne les reprendra pas
export function arreterAmbiancesContinues() {
  sessionStorage.removeItem(CLE_AMBIANCES);
}

// Télécharge des sons à l'avance (ex. ceux de la page suivante) pour qu'ils
// démarrent sans attendre quand on y arrive
export function precharger(fichiers) {
  for (const fichier of fichiers) fetch(fichier).catch(() => {});
}

// Son ponctuel (bruitage). Rien n'est joué si le son est coupé.
export function effet(src, { volume = 1 } = {}) {
  if (!actif) return null;
  const piste = new Audio(src);
  piste.volume = volume;
  piste.play().catch(() => {});
  return piste;
}

// Relie un bouton au son : clic = activer / couper, et mise à jour de son état
// (aria-pressed = son coupé, pour l'accessibilité ; classe "son-coupe" pour le CSS).
export function brancherBoutonSon(bouton) {
  const maj = () => {
    bouton.classList.toggle("son-coupe", !actif);
    bouton.setAttribute("aria-pressed", String(!actif));
    bouton.setAttribute("aria-label", actif ? "Couper le son" : "Activer le son");
  };
  bouton.addEventListener("click", basculerSon);
  document.addEventListener("son-change", maj);
  maj();
}
