// Écran noir pendant le chargement de la 3D, et passage d'une salle à l'autre.
//
// Une page qui charge de la 3D place cet écran en haut de son <body> :
//   <div class="ecran-chargement" aria-hidden="true"></div>
// Il est noir dès l'affichage, et s'efface en fondu quand on appelle finChargement()
// (fait automatiquement par js/commun/scene-salle.js quand la scène est dessinée).
//
// En passant une porte (flèche ou bouton) : bruit de porte métallique, fondu au noir,
// bruits de pas dans le noir, puis la salle suivante. Les pas s'arrêtent en fondu quand
// la salle suivante apparaît (elle commence elle aussi en noir : le passage ne se voit pas).
// Les salles peuvent écouter l'évènement "depart-salle" pour couper leurs propres sons
// (ex. les moteurs dans js/salles/machines.js) ; event.detail.duree = durée du passage.
import { effet, effetNomme, arreterEffet } from "./son.js";

// ===== RÉGLAGES =====
const DUREE = {
  apparition: 0.35, // fondu du noir vers la scène, en secondes
  sortie: 0.25,     // fondu vers le noir avant de changer de salle
  marche: 2.5,      // temps passé dans le noir à marcher (pas) avant d'ouvrir la salle suivante
  finPas: 0.8,      // fondu des pas quand la salle suivante apparaît
};
const SONS = {
  porte: { fichier: new URL("../../sons/effets/porte-metal.mp3", import.meta.url).href, volume: 0.8 },
  pas: { fichier: new URL("../../sons/effets/pas.mp3", import.meta.url).href, volume: 0.7 },
  delaiPas: 0.4, // les pas commencent un peu après le bruit de porte, en secondes
};
// ====================

const ecran = document.querySelector(".ecran-chargement");

// La scène est prête : on enlève le noir (après deux images, pour être sûr qu'elle est affichée)
// et on arrête les pas du passage précédent
export function finChargement() {
  arreterEffet("pas", { duree: DUREE.finPas });
  if (!ecran) return;
  ecran.style.setProperty("--duree-chargement", `${DUREE.apparition}s`);
  requestAnimationFrame(() => requestAnimationFrame(() => ecran.classList.add("fini")));
}

// Fondu au noir, puis ouverture de la page demandée.
// passage : true = on passe une porte (bruit de porte + pas dans le noir)
let enCours = false;
export function allerVers(url, { passage = false } = {}) {
  if (enCours) return; // double clic : un seul départ
  enCours = true;
  const attente = passage ? DUREE.marche : DUREE.sortie;
  document.dispatchEvent(new CustomEvent("depart-salle", { detail: { duree: attente } }));

  if (passage) {
    effet(SONS.porte.fichier, { volume: SONS.porte.volume });
    setTimeout(() => effetNomme("pas", SONS.pas.fichier, { volume: SONS.pas.volume }), SONS.delaiPas * 1000);
  }
  if (!ecran) {
    setTimeout(() => { location.href = url; }, passage ? attente * 1000 : 0);
    return;
  }
  ecran.style.setProperty("--duree-chargement", `${DUREE.sortie}s`);
  ecran.classList.remove("fini");
  setTimeout(() => { location.href = url; }, attente * 1000);
}

// Retour arrière du navigateur : la page peut revenir telle qu'on l'a quittée (en noir)
addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  enCours = false;
  ecran?.classList.add("fini");
});

// Boutons des portes (clavier) : même passage que les flèches
if (ecran) {
  document.addEventListener("click", (e) => {
    const porte = e.target.closest("a.porte");
    if (!porte || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    allerVers(porte.href, { passage: true });
  });
}
