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
