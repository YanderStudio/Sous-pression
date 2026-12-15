// Écran noir pendant le chargement de la 3D.
//
// Une page qui charge de la 3D place cet écran en haut de son <body> :
//   <div class="ecran-chargement" aria-hidden="true"></div>
// Il est noir dès l'affichage, et s'efface en fondu quand on appelle finChargement()
// (fait automatiquement par js/commun/scene-salle.js quand la scène est dessinée).
// En cliquant sur une porte, l'écran redevient noir avant de changer de salle :
// la salle suivante commence elle aussi en noir, le passage est donc invisible.

// ===== RÉGLAGES =====
const DUREE = {
  apparition: 0.35, // fondu du noir vers la scène, en secondes
  sortie: 0.25,     // fondu vers le noir avant de changer de salle
};
// ====================

const ecran = document.querySelector(".ecran-chargement");

// La scène est prête : on enlève le noir (après deux images, pour être sûr qu'elle est affichée)
export function finChargement() {
  if (!ecran) return;
  ecran.style.setProperty("--duree-chargement", `${DUREE.apparition}s`);
  requestAnimationFrame(() => requestAnimationFrame(() => ecran.classList.add("fini")));
}

// Fondu au noir, puis ouverture de la page demandée
export function allerVers(url) {
  if (!ecran) {
    location.href = url;
    return;
  }
  ecran.style.setProperty("--duree-chargement", `${DUREE.sortie}s`);
  ecran.classList.remove("fini");
  setTimeout(() => { location.href = url; }, DUREE.sortie * 1000);
}

// Portes des salles : fondu au noir avant de partir
if (ecran) {
  document.addEventListener("click", (e) => {
    const porte = e.target.closest("a.porte");
    if (!porte || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    allerVers(porte.href);
  });
}
