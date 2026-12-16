// Implosion de la salle en 3D : à 200 m, la coque se referme sur le joueur.
// Chaque sommet du modèle de Blender glisse vers l'axe du regard (la ligne droite devant la caméra) :
// les parois, le sol et le plafond se referment sur le joueur, d'abord un peu (la coque se tord
// pendant que tout tremble), puis d'un coup juste avant l'écran blanc. Des bosses irrégulières
// froissent les parois comme de la tôle. (Glisser droit vers la caméra ne se verrait pas :
// un point qui avance sur sa ligne de visée reste au même endroit à l'image.)
// Branché par js/commun/scene-salle.js sur l'évènement "implosion" (envoyé par js/commun/pression.js).
import * as THREE from "three";
import { gsap } from "gsap";

// ===== RÉGLAGES =====
export const IMPLOSION = {
  craquement: { duree: 1.1, force: 0.12 }, // la coque se tord pendant que la salle tremble (secondes, 0 à 1)
  ecrasement: { duree: 0.35, force: 0.9 }, // puis elle se referme d'un coup sur le joueur
  froissage: 0.5,     // 0 = écrasement régulier, 1 = parois très froissées
  tailleBosses: 1.4,  // taille des bosses, en mètres
  distanceMini: 0.08, // les parois s'arrêtent à cette distance de l'axe du regard (en mètres)
};
// ====================

// Bosses : valeur douce entre -1 et 1 selon la position (pas de hasard : même résultat à chaque fois)
function bosse(x, y, z) {
  const f = (2 * Math.PI) / IMPLOSION.tailleBosses;
  return Math.sin(x * f + 1.3) * Math.sin(y * f * 1.7 + 2.1) * Math.sin(z * f * 0.8 + 0.7);
}

export function preparerImplosion(racine, camera, rendre) {
  let pieces = null;

  // Calcul fait une seule fois, au moment de l'implosion
  function preparer() {
    racine.updateMatrixWorld(true);
    const oeil = camera.getWorldPosition(new THREE.Vector3());
    const regard = camera.getWorldDirection(new THREE.Vector3());
    const monde = new THREE.Vector3(), surAxe = new THREE.Vector3(), local = new THREE.Vector3();
    const inverse = new THREE.Matrix4();
    pieces = [];
    racine.traverse((objet) => {
      if (!objet.isMesh || objet.isSkinnedMesh || objet.isInstancedMesh) return;
      // Copie de la géométrie : les objets qui la partagent s'écrasent chacun à leur place
      objet.geometry = objet.geometry.clone();
      objet.frustumCulled = false; // les sommets sortent de la boîte d'origine
      const position = objet.geometry.attributes.position;
      const n = position.count;
      const depart = new Float32Array(n * 3);
      const froisse = new Float32Array(n); // force propre à chaque sommet
      const mini = new Float32Array(n);    // facteur sous lequel le sommet ne descend pas
      const centre = new Float32Array(n * 3); // point de l'axe vers lequel glisse le sommet (repère de l'objet)
      inverse.copy(objet.matrixWorld).invert();
      for (let i = 0; i < n; i++) {
        depart[i * 3] = position.getX(i);
        depart[i * 3 + 1] = position.getY(i);
        depart[i * 3 + 2] = position.getZ(i);
        monde.fromBufferAttribute(position, i).applyMatrix4(objet.matrixWorld);
        froisse[i] = 1 + IMPLOSION.froissage * bosse(monde.x, monde.y, monde.z);
        // point le plus proche sur l'axe du regard
        surAxe.copy(regard).multiplyScalar(monde.clone().sub(oeil).dot(regard)).add(oeil);
        mini[i] = Math.min(1, IMPLOSION.distanceMini / Math.max(1e-3, monde.distanceTo(surAxe)));
        local.copy(surAxe).applyMatrix4(inverse);
        centre[i * 3] = local.x; centre[i * 3 + 1] = local.y; centre[i * 3 + 2] = local.z;
      }
      pieces.push({ position, depart, froisse, mini, centre });
    });
  }

  function ecraser(force) {
    for (const { position, depart, froisse, mini, centre } of pieces) {
      for (let i = 0; i < position.count; i++) {
        const s = Math.max(1 - force * froisse[i], mini[i]);
        const j = i * 3;
        position.setXYZ(i,
          centre[j] + (depart[j] - centre[j]) * s,
          centre[j + 1] + (depart[j + 1] - centre[j + 1]) * s,
          centre[j + 2] + (depart[j + 2] - centre[j + 2]) * s);
      }
      position.needsUpdate = true;
    }
    rendre();
  }

  // Lance l'implosion ; renvoie sa durée en secondes
  return function imploser() {
    if (!pieces) preparer();
    const etat = { force: 0 };
    const maj = () => ecraser(etat.force);
    gsap.timeline()
      .to(etat, { force: IMPLOSION.craquement.force, duration: IMPLOSION.craquement.duree, ease: "power1.in", onUpdate: maj })
      .to(etat, { force: IMPLOSION.ecrasement.force, duration: IMPLOSION.ecrasement.duree, ease: "power4.in", onUpdate: maj });
    return IMPLOSION.craquement.duree + IMPLOSION.ecrasement.duree;
  };
}
