// Salle : Le couloir, côté proue
import { gsap } from "gsap";
import { enigmeReussie, possede, estUtilise, utiliserObjet } from "../commun/etat.js";
import { afficherMessage } from "../commun/message.js";
import { direVoix } from "../commun/voix.js";
import { afficherSceneSalle } from "../commun/scene-salle.js";
import { ECLAIRAGE_SECOURS } from "../commun/eclairage-secours.js";
import { reprendreAmbiances, effet } from "../commun/son.js";
import { parametres } from "../commun/parametres.js";

// ===== POUTRE DEVANT LA SALLE DES CAPSULES : RÉGLAGES =====
// Barre de métal effondrée en travers de Porte_capsules (elle n'est pas dans le .glb : créée ici).
// Positions en mètres, dans le repère du modèle : x = vers la proue, y = hauteur, z = sur le côté.
// La porte occupe x ≈ 60,5, y de 0,1 à 2 ; la caméra regarde vers +x.
const POUTRE = {
  nom: "Poutre_capsules",
  longueur: 2.5,
  hauteur: 0.26,       // hauteur du profilé en I
  largeur: 0.18,       // largeur des ailes du I
  position: [60.25, 1.05, 0],
  inclinaison: -38,    // degrés : la barre est en travers de la porte
  // Une fois soulevée, elle bascule et retombe au sol, dans la longueur du couloir, contre la
  // cloison bâbord (le couloir ne fait que 0,9 m de large : z de -0,46 à 0,46, sol à y ≈ 0,08)
  auSol: { position: [59.2, 0.18, -0.3], rotation: [0, 84, 0] }, // degrés
  // Acier rouillé, assez clair pour se détacher de la porte dans la pénombre
  couleur: "#9a6a45", rugosite: 0.85, metal: 0.35,
  lueur: "#3a2416", // légère lumière propre, pour qu'on la devine même sans la lampe torche
};
const SON_CHUTE = new URL("../../sons/effets/porte-metal.mp3", import.meta.url).href;

// ===== SCÈNE 3D =====
// Réglages communs à toutes les salles (lumières, alarme, pixelisation…) :
// js/commun/eclairage-secours.js. Pour changer un réglage dans cette salle seulement,
// l'ajouter ici, ex. intensiteLampes: 0.006

const SCENE = {
  ...ECLAIRAGE_SECOURS,
  // Les 3 pages du couloir partagent le même modèle, vu depuis 3 caméras
  modele: "../../models/salles/couloir.glb", // chemin depuis js/commun/
  camera: "CAM_10_Couloir_fin", // caméra placée dans Blender
  // Flèches vers les portes : objet = nom de la porte dans Blender, vers = page de destination
  // (réglages possibles : voir js/commun/fleches-portes.js)
  portes: [
    // Bloquée par la poutre (cric, énigme 4) puis par l'eau (pompes, énigme 5)
    { objet: "Porte_capsules", vers: "capsules.html", verrou: porteBloquee },
    { derriere: true, vers: "couloir-2.html" }, // retour vers le milieu du couloir
  ],
  // La poutre, ajoutée au modèle au chargement
  ajouts: creerPoutre,
  // Clic sur la poutre : la soulever (voir plus bas)
  objets: [
    {
      objet: POUTRE.nom,
      nom: "Poutre effondrée",
      action: souleverPoutre,
      disponible: () => !estUtilise("cric"),
    },
  ],
};

// ====================

const vue = afficherSceneSalle(document.querySelector(".salle-vue"), SCENE);

// Sons d'ambiance (alarme, bruit de fond) : ils continuent d'une salle à l'autre
reprendreAmbiances();

// ===== POUTRE DEVANT LA SALLE DES CAPSULES =====
// Avec le cric de l'énigme 4, on clique sur la poutre : elle se soulève puis tombe sur le côté.
// La porte ne s'ouvre ensuite que si la salle des capsules a été vidée (énigme 5, pompes).
// Pas d'interface : tout est ici.
const rad = (degres) => degres * Math.PI / 180;
let poutre = null;

// Profilé en I (deux ailes + une âme)
function creerPoutre(racine, THREE) {
  const materiau = new THREE.MeshStandardMaterial({
    color: POUTRE.couleur, roughness: POUTRE.rugosite, metalness: POUTRE.metal, emissive: POUTRE.lueur,
  });

  const { longueur: L, hauteur: H, largeur: W } = POUTRE, aile = 0.025, ame = 0.03;
  poutre = new THREE.Group();
  poutre.name = POUTRE.nom;
  for (const [taille, y] of [
    [[W, aile, L], (H - aile) / 2],  // aile haute
    [[W, aile, L], -(H - aile) / 2], // aile basse
    [[ame, H - 2 * aile, L], 0],     // âme
  ]) {
    const morceau = new THREE.Mesh(new THREE.BoxGeometry(...taille), materiau);
    morceau.position.y = y;
    morceau.name = `${POUTRE.nom}_morceau`;
    poutre.add(morceau);
  }

  if (estUtilise("cric")) {
    // déjà soulevée lors d'une visite précédente : elle est restée au sol
    poutre.position.set(...POUTRE.auSol.position);
    poutre.rotation.set(...POUTRE.auSol.rotation.map(rad));
  } else {
    poutre.position.set(...POUTRE.position);
    poutre.rotation.set(rad(POUTRE.inclinaison), 0, 0); // en travers de la porte
  }
  racine.add(poutre);
}

function porteBloquee() {
  if (!estUtilise("cric")) return "Une poutre effondrée bloque la porte de la salle des capsules.";
  if (!enigmeReussie("pompes-collecteur")) {
    return "La salle des capsules est inondée : impossible d'ouvrir. Il faudrait la vider avec les pompes principales de la salle des machines.";
  }
  return false; // poutre dégagée et salle vidée : la porte s'ouvre
}

function souleverPoutre() {
  if (estUtilise("cric")) return;
  if (!possede("cric")) {
    afficherMessage("La poutre est bien trop lourde pour la soulever à mains nues. Il faudrait de quoi la soulever.");
    return;
  }
  utiliserObjet("cric");
  document.dispatchEvent(new Event("objets-change")); // la poutre n'est plus cliquable
  // Geoffrey force sur le cric (voix GEO-19), puis le récit
  direVoix("GEO-19", "Encore un peu… Passé.", { duree: 1.5 });
  afficherMessage("Tu cales le cric sous la poutre et la soulèves : elle bascule sur le côté.", { duree: 3, aLaSuite: true });

  vue.then(({ rendre }) => {
    const [x, y, z] = POUTRE.auSol.position, [rx, ry, rz] = POUTRE.auSol.rotation.map(rad);
    gsap.timeline({ onUpdate: rendre, onComplete: rendre })
      // le cric la soulève par à-coups
      .to(poutre.position, { y: "+=0.12", duration: 0.25, ease: "power1.out" })
      .to(poutre.position, { y: "+=0.12", duration: 0.25, ease: "power1.out" }, "+=0.2")
      .to(poutre.position, { y: "+=0.12", duration: 0.25, ease: "power1.out" }, "+=0.2")
      // puis elle bascule sur le côté et tombe au sol
      .to(poutre.position, { x, z, duration: 0.5, ease: "power1.in" }, "+=0.3")
      .to(poutre.position, { y, duration: 0.5, ease: "bounce.out" }, "<")
      .to(poutre.rotation, { x: rx, y: ry, z: rz, duration: 0.5, ease: "power2.in" }, "<")
      .call(() => effet(SON_CHUTE, { volume: 0.9 }), null, "<0.35")
      .timeScale(parametres().mouvementsReduits ? 3 : 1);
  });
}
