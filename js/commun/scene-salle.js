// Scène 3D en fond d'une salle : modèle exporté de Blender (.glb), vu depuis la
// caméra placée dans Blender, avec pixelisation et léger mouvement à la souris.
//
// Utilisation (dans js/salles/<salle>.js) :
//   afficherSceneSalle(document.querySelector(".salle-vue"), {
//     modele: "../../models/salle-commandes.glb",   // chemin depuis js/commun/
//     camera: "CAM_2_Commandes",                     // nom de la caméra dans Blender
//     pixelisation: { active: true, taille: 3, contours: 0.3 },
//     souris: { active: true, angle: 2, douceur: 0.06 },
//     exposition: 1,
//     lumiereAmbiante: 0.2,
//     intensiteLampes: 0.004,
//   });
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPixelatedPass } from "three/addons/postprocessing/RenderPixelatedPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// Réglages par défaut (chaque salle peut les remplacer)
const PAR_DEFAUT = {
  // Pixelisation (même effet que le sous-marin de la carte)
  // taille : taille d'un "pixel" à l'écran, en pixels CSS
  // contours : intensité des contours sur les arêtes des objets (0 = aucun)
  pixelisation: { active: true, taille: 3, contours: 0.3 },
  // Mouvement de la caméra quand la souris bouge
  // angle : rotation maximale en degrés (souris au bord de l'écran)
  // douceur : 0 à 1, plus c'est petit plus la caméra suit lentement
  souris: { active: true, angle: 2, douceur: 0.06 },
  // Luminosité globale du rendu (1 = normal)
  exposition: 1,
  // Lumière d'appoint partout dans la scène (0 = seulement les lampes de Blender)
  lumiereAmbiante: 0.4,
  // Multiplie la puissance des lampes venues de Blender (1 = valeurs du fichier)
  intensiteLampes: 1,
};

export async function afficherSceneSalle(conteneur, options) {
  const reglages = {
    ...PAR_DEFAUT,
    ...options,
    pixelisation: { ...PAR_DEFAUT.pixelisation, ...options.pixelisation },
    souris: { ...PAR_DEFAUT.souris, ...options.souris },
  };

  // ---------- Rendu ----------

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.AgXToneMapping; // proche du rendu par défaut de Blender
  renderer.toneMappingExposure = reglages.exposition;
  conteneur.appendChild(renderer.domElement);
  conteneur.classList.add("scene-3d");

  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight(0xffffff, reglages.lumiereAmbiante));

  // ---------- Modèle et caméra de Blender ----------

  const url = new URL(reglages.modele, import.meta.url).href;
  const gltf = await new GLTFLoader().loadAsync(url);
  scene.add(gltf.scene);

  // Lampes de Blender : puissance ajustable
  gltf.scene.traverse((objet) => {
    if (objet.isLight) objet.intensity *= reglages.intensiteLampes;
  });

  // Caméra cherchée par son nom (celui de l'objet dans Blender), sinon la première du fichier
  let camera = gltf.cameras.find((c) => c.name === reglages.camera || c.parent?.name === reglages.camera)
    ?? gltf.cameras[0];
  if (!camera) {
    console.warn("Aucune caméra dans", reglages.modele, ": caméra par défaut utilisée");
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 1000);
    scene.add(camera);
  }
  scene.updateMatrixWorld(true);

  // Orientation d'origine de la caméra : le mouvement de la souris s'y ajoute
  const orientationBase = camera.quaternion.clone();

  // Cadrage de Blender (format de l'image de rendu, ex. 16/9) : sur un écran plus étroit,
  // on garde la même largeur de champ pour ne rien couper sur les côtés.
  const formatBlender = camera.aspect;
  const tanDemiChamp = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);

  // ---------- Pixelisation ----------

  const composer = new EffectComposer(renderer);
  const passePixel = new RenderPixelatedPass(1, scene, camera, {
    normalEdgeStrength: reglages.pixelisation.contours,
    depthEdgeStrength: reglages.pixelisation.contours,
  });
  composer.addPass(passePixel);
  composer.addPass(new OutputPass());

  // On ne redessine que si quelque chose a bougé (économise la batterie)
  let aRendre = true;

  // ---------- Taille de l'écran ----------

  function redimensionner() {
    const { clientWidth: l, clientHeight: h } = conteneur;
    if (!l || !h) return;
    renderer.setSize(l, h, false);
    composer.setSize(l, h);
    passePixel.setPixelSize(Math.max(1, Math.round(reglages.pixelisation.taille * renderer.getPixelRatio())));
    camera.aspect = l / h;
    const tan = camera.aspect < formatBlender ? tanDemiChamp * formatBlender / camera.aspect : tanDemiChamp;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tan));
    camera.updateProjectionMatrix();
    aRendre = true;
  }
  new ResizeObserver(redimensionner).observe(conteneur);

  // ---------- Souris ----------

  // Position de la souris de -1 à 1 sur chaque axe (0 = centre de l'écran)
  const cible = { x: 0, y: 0 };
  const actuel = { x: 0, y: 0 };
  if (reglages.souris.active) {
    addEventListener("pointermove", (e) => {
      cible.x = (e.clientX / innerWidth) * 2 - 1;
      cible.y = (e.clientY / innerHeight) * 2 - 1;
    });
    document.documentElement.addEventListener("pointerleave", () => { cible.x = 0; cible.y = 0; });
  }

  const rotation = new THREE.Euler(0, 0, 0, "YXZ");
  const decalage = new THREE.Quaternion();

  // ---------- Boucle ----------

  function boucle() {
    requestAnimationFrame(boucle);

    const dx = cible.x - actuel.x;
    const dy = cible.y - actuel.y;
    if (Math.abs(dx) > 1e-4 || Math.abs(dy) > 1e-4) {
      actuel.x += dx * reglages.souris.douceur;
      actuel.y += dy * reglages.souris.douceur;
      const angle = THREE.MathUtils.degToRad(reglages.souris.angle);
      // Souris à droite : la caméra tourne vers la droite ; en bas : elle regarde vers le bas
      rotation.set(-actuel.y * angle, -actuel.x * angle, 0);
      decalage.setFromEuler(rotation);
      camera.quaternion.copy(orientationBase).multiply(decalage);
      aRendre = true;
    }

    if (!aRendre) return;
    aRendre = false;
    if (reglages.pixelisation.active) composer.render();
    else renderer.render(scene, camera);
  }

  redimensionner();
  boucle();

  return { scene, camera, renderer };
}
