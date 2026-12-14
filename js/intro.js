// Écran d'intro (noir) : raconte le lore avant d'arriver dans la première salle.
import { PREMIERE_SALLE } from "./commun/salles.js";

// À faire : afficher le lore façon visual novel, puis passer à la première salle.
document.getElementById("btn-continuer").addEventListener("click", () => {
  location.href = `salles/${PREMIERE_SALLE}.html`;
});
