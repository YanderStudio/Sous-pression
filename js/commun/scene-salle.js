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
import { finChargement } from "./chargement.js";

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
  // Lampes qui clignotent (voir js/salles/commande.js pour un exemple). Pour chaque groupe :
  //   lampes    : morceaux de nom des lampes de Blender concernées (majuscules ignorées)
  //   materiaux : noms des matériaux lumineux (ampoules…) qui clignotent avec elles
  //   mode      : "alarme" (flash régulier toutes les `periode` secondes)
  //               ou "gresille" (néon fatigué qui saute de temps en temps)
  //   minimum   : luminosité quand la lampe est « éteinte » (0 à 1)
  // Si le modèle change et qu'aucun nom ne correspond, rien ne clignote (pas d'erreur).
  clignotements: [],
};

// Vrai si `nom` contient un des morceaux de texte de `motifs`
function correspond(nom, motifs) {
  if (!motifs || !nom) return false;
  return [].concat(motifs).some((motif) => nom.toLowerCase().includes(motif.toLowerCase()));
}

// Forme d'un flash d'alarme sur une période (p de 0 à 1) : monte, redescend, puis reste éteint.
// Même rythme que la lumière rouge de l'intro (voir intro.css, @keyframes gyrophare).
function flashAlarme(p) {
  const doux = (x) => x * x * (3 - 2 * x);
  if (p < 0.25) return doux(p / 0.25);
  if (p < 0.6) return 1 - doux((p - 0.25) / 0.35);
  return 0;
}

// Prépare les groupes de lampes qui clignotent
function preparerClignotements(racine, groupes) {
  return groupes.map((groupe) => {
    const lampes = [];
    const materiaux = new Map();
    racine.traverse((objet) => {
      if (objet.isLight && correspond(objet.name, groupe.lampes)) {
        lampes.push({ lampe: objet, base: objet.intensity });
      }
      if (objet.isMesh) {
        for (const m of [].concat(objet.material)) {
          if (!materiaux.has(m) && correspond(m.name, groupe.materiaux)) materiaux.set(m, m.emissiveIntensity);
        }
      }
    });
    return {
      mode: groupe.mode ?? "alarme",
      periode: groupe.periode ?? 2,
      minimum: groupe.minimum ?? 0,
      lampes,
      materiaux: [...materiaux].map(([materiau, base]) => ({ materiau, base })),
      gresille: { niveau: 1, jusqua: 0 },
    };
  }).filter((g) => g.lampes.length || g.materiaux.length);
}

// Luminosité d'un groupe (0 à 1) au temps t (secondes)
function niveauClignotement(groupe, t) {
  if (groupe.mode === "gresille") {
    const etat = groupe.gresille;
    if (t >= etat.jusqua) {
      // Le plus souvent allumé ; parfois une courte coupure
      const coupure = etat.niveau === 1 && Math.random() < 0.35;
      etat.niveau = coupure ? groupe.minimum + Math.random() * (0.5 - groupe.minimum / 2) : 1;
      etat.jusqua = t + (coupure ? 0.04 + Math.random() * 0.12 : 0.2 + Math.random() * 2.5);
    }
    return etat.niveau;
  }
  const p = (t % groupe.periode) / groupe.periode;
  return groupe.minimum + (1 - groupe.minimum) * flashAlarme(p);
}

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
  let gltf;
  try {
    gltf = await new GLTFLoader().loadAsync(url);
  } catch (erreur) {
    finChargement(); // pas de modèle : on n'affiche pas un écran noir pour toujours
    throw erreur;
  }
  scene.add(gltf.scene);

  // Lampes de Blender : puissance ajustable
  gltf.scene.traverse((objet) => {
    if (objet.isLight) objet.intensity *= reglages.intensiteLampes;
  });

  const clignotements = preparerClignotements(gltf.scene, reglages.clignotements);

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

    // Lampes qui clignotent : on redessine à chaque image
    if (clignotements.length) {
      const t = performance.now() / 1000;
      for (const groupe of clignotements) {
        const niveau = niveauClignotement(groupe, t);
        for (const { lampe, base } of groupe.lampes) lampe.intensity = base * niveau;
        for (const { materiau, base } of groupe.materiaux) materiau.emissiveIntensity = base * niveau;
      }
      aRendre = true;
    }

    if (!aRendre) return;
    aRendre = false;
    if (reglages.pixelisation.active) composer.render();
    else renderer.render(scene, camera);
  }

  redimensionner();
  boucle();
  finChargement(); // première image dessinée : on enlève l'écran noir

  return { scene, camera, renderer };
}
