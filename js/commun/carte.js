// Carte du sous-marin, présente dans toutes les salles (pas sur l'accueil).
//
// Fonctionnement prévu :
// - aperçu léger en haut à gauche (#carte-apercu), sans Three.js
// - au clic : fondu sortant de l'aperçu, puis chargement de Three.js
//   seulement à ce moment-là (import dynamique), sous-marin 3D en grand
//   dans #carte-ouverte, puis fondu entrant du plan par-dessus
//   (salles découvertes + "vous êtes ici")
// - la carte ne sert pas à se déplacer : on change de salle par les portes
import { lireEtat, sauvegarderEtat } from "./etat.js";

// Chaque salle indique son identifiant dans <main data-salle="...">
const salleActuelle = document.querySelector("[data-salle]")?.dataset.salle;

if (salleActuelle) {
  const etat = lireEtat();
  etat.salle = salleActuelle;
  if (!etat.sallesDebloquees.includes(salleActuelle)) etat.sallesDebloquees.push(salleActuelle);
  sauvegarderEtat(etat);
}

// À faire :
// - clic sur #carte-apercu -> ouvrir la carte
//     const THREE = await import("three");
//     const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
//     const { CSS2DRenderer } = await import("three/addons/renderers/CSS2DRenderer.js");
// - charger models/sous-marin.glb (chemin relatif depuis salles/ : ../models/sous-marin.glb)
// - animation d'arrivée du sous-marin, puis étiquettes des salles (CSS2DRenderer)
// - fermeture : bouton, touche Échap, clic à côté -> animation inverse
