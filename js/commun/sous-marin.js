// Chargement du modèle 3D du sous-marin, partagé par la carte et l'accueil.
// Le modèle est aligné (longueur sur l'axe X, kiosque vers +Y) et centré sur l'origine.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const URL_MODELE = new URL("../../models/sous-marin.glb", import.meta.url).href;

// Renvoie { modele, dimensions } : dimensions.x = longueur, .y = hauteur, .z = largeur
export async function chargerSousMarin() {
  const gltf = await new GLTFLoader().loadAsync(URL_MODELE);
  const modele = gltf.scene;

  // Aligner la longueur du sous-marin sur l'axe X
  let boite = new THREE.Box3().setFromObject(modele);
  if (boite.getSize(new THREE.Vector3()).z > boite.getSize(new THREE.Vector3()).x) {
    modele.rotation.y = Math.PI / 2;
    boite = new THREE.Box3().setFromObject(modele);
  }

  // Centrer le modèle sur l'origine
  modele.position.sub(boite.getCenter(new THREE.Vector3()));

  return { modele, dimensions: boite.getSize(new THREE.Vector3()) };
}
