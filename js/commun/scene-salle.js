// Scène 3D en fond d'une salle : modèle exporté de Blender (.glb), vu depuis la
// caméra placée dans Blender, avec pixelisation et léger mouvement à la souris.
//
// Les paramètres du joueur (js/commun/parametres.js) s'appliquent par-dessus les réglages :
//   qualité basse     : moins de pixels calculés, pas de contours, 30 images par seconde ;
//   mouvements réduits : la caméra ne suit pas la souris, les lampes ne clignotent pas
//                        (elles restent à mi-puissance).
//
// Utilisation (dans js/salles/<salle>.js) :
//   afficherSceneSalle(document.querySelector(".salle-vue"), {
//     modele: "../../models/salles/commande.glb",   // chemin depuis js/commun/
//     camera: "CAM_2_Commandes",                     // nom de la caméra dans Blender
//     pixelisation: { active: true, taille: 3, contours: 0.3 },
//     souris: { active: true, angle: 2, douceur: 0.06 },
//     vignettage: { active: true, force: 0.75, debut: 0.35 },
//     exposition: 1,
//     lumiereAmbiante: 0.2,
//     intensiteLampes: 0.004,
//   });
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { RenderPixelatedPass } from "three/addons/postprocessing/RenderPixelatedPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { finChargement } from "./chargement.js";
import { ajouterFleches } from "./fleches-portes.js";
import { ajouterObjets } from "./objets-cliquables.js";
import { ajouterLampeTorche } from "./lampe-torche.js";
import { preparerImplosion } from "./implosion-3d.js";
import { parametres, qualite, limiterImages } from "./parametres.js";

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
  // Vignetage : bords et coins de l'écran assombris
  // force : 0 = aucun, 1 = coins complètement noirs
  // debut : distance du centre où l'assombrissement commence (0 = dès le centre, 1 = près des bords)
  vignettage: { active: true, force: 0.75, debut: 0.35 },
  // Luminosité globale du rendu (1 = normal)
  exposition: 1,
  // Lumière d'appoint partout dans la scène (0 = seulement les lampes de Blender)
  lumiereAmbiante: 0.4,
  // Multiplie la puissance des lampes venues de Blender (1 = valeurs du fichier)
  intensiteLampes: 1,
  // Reflets des lampes sur les matériaux (les matériaux de Blender arrivent tous avec
  // une rugosité de 0.5, ce qui donne des taches de lumière très brillantes) :
  //   rugositeMinimum : 0 = miroir, 1 = mat ; tout matériau plus lisse que ça est rendu plus mat
  //   metalMaximum    : 0 à 1 ; le métal reflète fort, on peut le plafonner
  //   parMateriau     : réglages pour un matériau précis, par son nom dans Blender,
  //                     ex. { "Laiton": { rugosite: 0.6, metal: 0.8 } }
  // Le verre et l'eau (transparents) ne sont touchés que via parMateriau.
  reflets: { rugositeMinimum: 0.5, metalMaximum: 1, parMateriau: {} },
  // Lampes qui clignotent (exemple : js/commun/eclairage-secours.js). Pour chaque groupe :
  //   lampes    : morceaux de nom des lampes de Blender concernées (majuscules ignorées)
  //   sauf      : morceaux de nom des lampes à laisser fixes, même si elles correspondent
  //   materiaux : noms des matériaux lumineux (ampoules…) qui clignotent avec elles
  //   mode      : "alarme" (flash régulier toutes les `periode` secondes)
  //               ou "gresille" (néon fatigué qui saute de temps en temps)
  //   minimum   : luminosité quand la lampe est « éteinte » (0 à 1)
  // Si le modèle change et qu'aucun nom ne correspond, rien ne clignote (pas d'erreur).
  clignotements: [],
  // Flèches vers les portes (voir js/commun/fleches-portes.js et js/salles/couloir-2.js)
  portes: [],
  // Objets cliquables (énigmes…) : voir js/commun/objets-cliquables.js et js/salles/machines.js
  objets: [],
  // Objets de Blender à cacher au chargement (ex. le cric une fois ramassé)
  caches: [],
  // Objets 3D ajoutés par la salle, absents du .glb (ex. la poutre de js/salles/couloir-3.js) :
  // fonction (racine, THREE) appelée après le chargement, avant les flèches et les objets cliquables.
  // Ils sont pixelisés comme le reste de la scène.
  ajouts: null,
  // Lampe torche : clic dans le vide = allumer / éteindre, elle éclaire vers la souris
  // (voir js/commun/lampe-torche.js)
  //   intensite : puissance (dépend de l'exposition : à régler à l'œil)
  //   couleur   : couleur de la lumière
  //   angle     : demi-ouverture du faisceau en degrés
  //   penombre  : 0 = bord du faisceau net, 1 = très flou
  //   portee    : distance maximale éclairée, en mètres
  //   decalage  : position par rapport à la caméra [droite, haut, arrière] en mètres
  //   vitesse   : rapidité avec laquelle le faisceau suit la souris (plus grand = plus vif)
  lampeTorche: {
    active: true, intensite: 200, couleur: "#ffe6bf", angle: 14, penombre: 0.3,
    portee: 15, decalage: [0.18, -0.2, 0], vitesse: 10,
  },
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
      if (objet.isLight && correspond(objet.name, groupe.lampes) && !correspond(objet.name, groupe.sauf)) {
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

// Effet de vignetage : assombrit l'image en s'éloignant du centre
function shaderVignettage({ force, debut }) {
  return {
    uniforms: { tDiffuse: { value: null }, force: { value: force }, debut: { value: debut } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float force;
      uniform float debut;
      varying vec2 vUv;
      void main() {
        vec4 couleur = texture2D(tDiffuse, vUv);
        float distance = length((vUv - 0.5) * 2.0);           // 0 au centre, 1 au bord, 1.41 dans les coins
        float ombre = smoothstep(debut, 1.41, distance);
        gl_FragColor = vec4(couleur.rgb * (1.0 - force * ombre), couleur.a);
      }`,
  };
}

// Rend les matériaux plus mats / moins métalliques pour calmer les reflets des lampes
function adoucirReflets(racine, reflets) {
  const traites = new Set();
  racine.traverse((objet) => {
    if (!objet.isMesh) return;
    for (const materiau of [].concat(objet.material)) {
      if (!materiau?.isMeshStandardMaterial || traites.has(materiau)) continue;
      traites.add(materiau);
      const precis = reflets.parMateriau?.[materiau.name];
      if (precis) {
        if (precis.rugosite !== undefined) materiau.roughness = precis.rugosite;
        if (precis.metal !== undefined) materiau.metalness = precis.metal;
      } else if (!materiau.transmission) {
        materiau.roughness = Math.max(materiau.roughness, reflets.rugositeMinimum);
        materiau.metalness = Math.min(materiau.metalness, reflets.metalMaximum);
      }
    }
  });
}

export async function afficherSceneSalle(conteneur, options) {
  const reglages = {
    ...PAR_DEFAUT,
    ...options,
    pixelisation: { ...PAR_DEFAUT.pixelisation, ...options.pixelisation },
    souris: { ...PAR_DEFAUT.souris, ...options.souris },
    vignettage: { ...PAR_DEFAUT.vignettage, ...options.vignettage },
    reflets: { ...PAR_DEFAUT.reflets, ...options.reflets },
    lampeTorche: { ...PAR_DEFAUT.lampeTorche, ...options.lampeTorche },
  };

  // On ne redessine que si quelque chose a bougé (économise la batterie)
  let aRendre = true;

  // ---------- Rendu ----------

  // Paramètres du joueur : relus quand il les change en cours de partie (voir plus bas)
  let niveau = qualite();
  let reduit = parametres().mouvementsReduits;

  const renderer = new THREE.WebGLRenderer({ antialias: niveau.antialias });
  renderer.setPixelRatio(Math.min(devicePixelRatio, niveau.ratioPixels));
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

  adoucirReflets(gltf.scene, reglages.reflets);

  const clignotements = preparerClignotements(gltf.scene, reglages.clignotements);

  // Caméra cherchée par son nom (celui de l'objet dans Blender), sinon la première du fichier
  let camera = gltf.cameras.find((c) => c.name === reglages.camera || c.parent?.name === reglages.camera)
    ?? gltf.cameras[0];
  if (!camera) {
    console.warn("Aucune caméra dans", reglages.modele, ": caméra par défaut utilisée");
    camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 1000);
    scene.add(camera);
  }
  // Objets cachés (ramassés…)
  function masquer(noms) {
    for (const nom of [].concat(noms)) {
      const objet = gltf.scene.getObjectByName(nom);
      if (objet) objet.visible = false;
      else console.warn(`Objet à cacher « ${nom} » introuvable dans le modèle`);
    }
    aRendre = true;
  }
  masquer(reglages.caches);

  reglages.ajouts?.(gltf.scene, THREE);

  scene.updateMatrixWorld(true);

  // Flèches au sol / au mur vers les portes (cliquables)
  const animerFleches = ajouterFleches({
    scene, racine: gltf.scene, camera, toile: renderer.domElement, portes: reglages.portes,
  });

  // Objets cliquables (après les flèches et avant la lampe : un clic pris par une flèche
  // n'est pas pour eux, et un clic pris par eux n'allume pas la lampe)
  const animerObjets = ajouterObjets({
    racine: gltf.scene, camera, toile: renderer.domElement, objets: reglages.objets,
  });

  // Lampe torche du joueur (clic dans le vide)
  const animerLampe = ajouterLampeTorche({
    camera, toile: renderer.domElement, reglages: reglages.lampeTorche,
  });

  // Orientation d'origine de la caméra : le mouvement de la souris s'y ajoute
  const orientationBase = camera.quaternion.clone();

  // Cadrage de Blender (format de l'image de rendu, ex. 16/9) : sur un écran plus étroit,
  // on garde la même largeur de champ pour ne rien couper sur les côtés.
  const formatBlender = camera.aspect;
  const tanDemiChamp = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);

  // ---------- Pixelisation et vignetage ----------

  const composer = new EffectComposer(renderer);
  const passePixel = new RenderPixelatedPass(1, scene, camera);
  function appliquerContours() {
    const contours = niveau.contours ? reglages.pixelisation.contours : 0;
    passePixel.normalEdgeStrength = contours;
    passePixel.depthEdgeStrength = contours;
  }
  appliquerContours();
  composer.addPass(reglages.pixelisation.active ? passePixel : new RenderPass(scene, camera));
  composer.addPass(new OutputPass());
  // Après OutputPass (couleurs finales) : sinon le tone mapping « écrase » l'assombrissement
  if (reglages.vignettage.active) composer.addPass(new ShaderPass(shaderVignettage(reglages.vignettage)));


  // ---------- Taille de l'écran ----------

  function redimensionner() {
    const { clientWidth: l, clientHeight: h } = conteneur;
    if (!l || !h) return;
    renderer.setSize(l, h, false);
    composer.setSize(l, h);
    const taille = reglages.pixelisation.taille * niveau.pixelisation;
    passePixel.setPixelSize(Math.max(1, Math.round(taille * renderer.getPixelRatio())));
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
      if (reduit) return; // mouvements réduits : la caméra reste fixe
      cible.x = (e.clientX / innerWidth) * 2 - 1;
      cible.y = (e.clientY / innerHeight) * 2 - 1;
    });
    document.documentElement.addEventListener("pointerleave", () => { cible.x = 0; cible.y = 0; });
  }

  const rotation = new THREE.Euler(0, 0, 0, "YXZ");
  const decalage = new THREE.Quaternion();

  // ---------- Boucle ----------

  let lampesAFixer = true; // mouvements réduits : lampes réglées une fois, puis plus de calcul
  const limiteur = limiterImages(); // 30 images par seconde en qualité basse

  function boucle(maintenant = performance.now()) {
    requestAnimationFrame(boucle);
    if (!limiteur(maintenant)) return;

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

    const t = performance.now() / 1000;
    if (animerFleches?.(t)) aRendre = true;
    if (animerLampe?.(t)) aRendre = true;
    if (animerObjets?.(t)) aRendre = true;

    // Lampes qui clignotent : on redessine à chaque image
    if (clignotements.length && (!reduit || lampesAFixer)) {
      for (const groupe of clignotements) {
        // Mouvements réduits : pas de flash, lampes fixes entre éteint et allumé
        const lumiere = reduit ? (1 + groupe.minimum) / 2 : niveauClignotement(groupe, t);
        for (const { lampe, base } of groupe.lampes) lampe.intensity = base * lumiere;
        for (const { materiau, base } of groupe.materiaux) materiau.emissiveIntensity = base * lumiere;
      }
      aRendre = true;
    }

    lampesAFixer = false;
    if (!aRendre) return;
    aRendre = false;
    composer.render();
  }

  // Paramètres changés pendant la partie (panneau ⚙) : appliqués tout de suite.
  // Seul le lissage des bords (antialias) attend le prochain chargement de la salle.
  document.addEventListener("parametres-change", () => {
    niveau = qualite();
    reduit = parametres().mouvementsReduits;
    if (reduit) { cible.x = 0; cible.y = 0; } // la caméra revient au cadrage de Blender
    lampesAFixer = true;
    renderer.setPixelRatio(Math.min(devicePixelRatio, niveau.ratioPixels));
    composer.setPixelRatio(renderer.getPixelRatio()); // le composer garde sa propre copie
    appliquerContours();
    redimensionner();
  });

  redimensionner();
  boucle();
  finChargement(); // première image dessinée : on enlève l'écran noir

  // rendre() : redessiner la scène (à appeler pendant une animation faite par la salle)
  const rendre = () => { aRendre = true; };

  // Implosion (pression à 200 m, js/commun/pression.js) : la salle se referme sur le joueur
  const imploser = preparerImplosion(gltf.scene, camera, rendre);
  document.addEventListener("implosion", () => { if (!reduit) imploser(); }, { once: true });

  return { scene, camera, renderer, racine: gltf.scene, masquer, rendre };
}
