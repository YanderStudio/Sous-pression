// Carte 3D du sous-marin (Three.js)
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { lireEtat } from "./commun/etat.js";

console.log(`Three.js r${THREE.REVISION} chargé`);

// À faire :
// - scène, caméra, renderer dans #scene-carte
// - charger models/sous-marin.glb avec GLTFLoader
// - Raycaster : clic sur une salle du modèle -> salles/<nom>.html
// - griser les salles pas encore débloquées (lireEtat().sallesDebloquees)
