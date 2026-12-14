// Page d'accueil : le sous-marin juste sous la surface, en 3D pixelisée.
// Clic sur "Plonger" : le sous-marin coule, la caméra le suit vers le fond (la surface
// s'éloigne vers le haut), l'eau s'assombrit, fondu au noir, puis page d'intro.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPixelatedPass } from "three/addons/postprocessing/RenderPixelatedPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { gsap } from "gsap";
import { chargerSousMarin } from "./commun/sous-marin.js";
import { reinitialiserEtat } from "./commun/etat.js";
import { ambiance, effet, brancherBoutonSon } from "./commun/son.js";

// ========== RÉGLAGES ==========

// Couleurs de l'eau : en surface, et tout au fond (fin de plongée)
const EAU = { surface: 0x0e4a5c, fond: 0x000000 };

// Brouillard sous-marin : plus la valeur est grande, plus on voit "court"
const BROUILLARD = { surface: 0.12, fond: 0.6 };

// Pixelisation (taille d'un pixel à l'écran, en pixels CSS) et contours
const PIXELISATION = { active: true, taille: 4, contours: 0.3 };

// Durées de la plongée, en secondes
const DUREE = {
  disparitionInterface: 0.6, // logo, bouton et icônes
  plongee: 4,                // descente du sous-marin et de la caméra
  fonduNoir: 1.2,            // passage au noir à la fin
};

// Sons (fichiers à déposer dans sons/ ; sans fichier, rien n'est joué)
const SONS = {
  ambiance: "sons/ambiances/sous-la-surface.mp3",
  plongee: "sons/effets/plongee.mp3",
};

// Page affichée après la plongée
const PAGE_SUIVANTE = "intro.html";

// ==============================

// ---------- Son ----------

brancherBoutonSon(document.getElementById("btn-son"));
const musique = ambiance(SONS.ambiance, { volume: 0.5 });

// Paramètres : à faire plus tard
document.getElementById("btn-parametres").addEventListener("click", () => {});

// ---------- Scène ----------

const conteneur = document.getElementById("scene-accueil");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
conteneur.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const couleurEau = new THREE.Color(EAU.surface);
scene.background = couleurEau;
scene.fog = new THREE.FogExp2(couleurEau, BROUILLARD.surface);
scene.fog.color = couleurEau; // même objet : fond et brouillard changent de couleur ensemble

// Caméra sous l'eau, de trois quarts, un peu sous le sous-marin
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(2.2, -0.35, 3.6);
const cible = new THREE.Vector3(0, 0.1, 0); // point regardé par la caméra
camera.lookAt(cible);

// Lumière venant de la surface
scene.add(new THREE.HemisphereLight(0x9fe8ff, 0x041820, 2.2));
const soleil = new THREE.DirectionalLight(0xcff6ff, 1.8);
soleil.position.set(1, 10, 2);
scene.add(soleil);

// Surface de l'eau vue d'en dessous : un grand plan ondulé, semi-transparent
const SURFACE_Y = 0.75;
const geometrieSurface = new THREE.PlaneGeometry(40, 40, 60, 60);
geometrieSurface.rotateX(Math.PI / 2);
const surface = new THREE.Mesh(
  geometrieSurface,
  new THREE.MeshBasicMaterial({ color: 0x8fe3f0, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
);
surface.position.y = SURFACE_Y;
scene.add(surface);
const positionsSurface = geometrieSurface.attributes.position;
const basesSurface = Float32Array.from(positionsSurface.array);

function onduler(temps) {
  for (let i = 0; i < positionsSurface.count; i++) {
    const x = basesSurface[i * 3];
    const z = basesSurface[i * 3 + 2];
    positionsSurface.setY(i, Math.sin(x * 0.9 + temps * 1.2) * 0.06 + Math.cos(z * 1.3 + temps) * 0.05);
  }
  positionsSurface.needsUpdate = true;
}

// Sous-marin, dans un groupe qui flotte puis coule
const sousMarin = new THREE.Group();
scene.add(sousMarin);
chargerSousMarin().then(({ modele }) => sousMarin.add(modele));

// ---------- Rendu pixelisé ----------

const composer = new EffectComposer(renderer);
const passePixel = new RenderPixelatedPass(PIXELISATION.taille, scene, camera, {
  normalEdgeStrength: PIXELISATION.contours,
  depthEdgeStrength: PIXELISATION.contours,
});
composer.addPass(passePixel);
composer.addPass(new OutputPass());

function redimensionner() {
  const largeur = conteneur.clientWidth;
  const hauteur = conteneur.clientHeight;
  renderer.setSize(largeur, hauteur, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(largeur, hauteur);
  passePixel.setPixelSize(Math.max(1, Math.round(PIXELISATION.taille * renderer.getPixelRatio())));
  camera.aspect = largeur / hauteur;
  // Sur un écran étroit (téléphone), on recule pour garder le sous-marin entier
  camera.zoom = Math.min(1, camera.aspect / 1.4);
  camera.updateProjectionMatrix();
}
addEventListener("resize", redimensionner);
redimensionner();

// ---------- Animation continue ----------

let enPlongee = false;

renderer.setAnimationLoop(() => {
  const temps = performance.now() / 1000;
  onduler(temps);

  // Le sous-marin tangue doucement tant qu'il est en surface
  if (!enPlongee) {
    sousMarin.position.y = Math.sin(temps * 0.8) * 0.03;
    sousMarin.rotation.z = Math.sin(temps * 0.6) * 0.015;
  } else {
    // Pendant la plongée, la caméra garde le sous-marin en vue
    cible.y = sousMarin.position.y + 0.1;
  }

  camera.lookAt(cible);
  if (PIXELISATION.active) composer.render();
  else renderer.render(scene, camera);
});

// ---------- Plongée ----------

const btnPlonger = document.getElementById("btn-plonger");

btnPlonger.addEventListener("click", () => {
  if (enPlongee) return;
  enPlongee = true;
  btnPlonger.disabled = true;

  // Nouvelle partie : on repart d'un état de jeu vierge
  reinitialiserEtat();
  effet(SONS.plongee);

  const brouillard = { densite: BROUILLARD.surface };
  const couleurFond = new THREE.Color(EAU.fond);

  gsap.timeline({ onComplete: () => { location.href = PAGE_SUIVANTE; } })
    // L'interface disparaît
    .to(["#logo", "#btn-plonger", ".hud-accueil"], { autoAlpha: 0, duration: DUREE.disparitionInterface })
    // Le sous-marin pique du nez et coule
    .to(sousMarin.position, { y: -4, duration: DUREE.plongee, ease: "power2.in" }, "plongee")
    .to(sousMarin.rotation, { z: -0.25, duration: DUREE.plongee * 0.6, ease: "power1.inOut" }, "plongee")
    // La caméra descend moins vite que lui en le gardant en vue : il s'enfonce,
    // et la surface s'éloigne vers le haut
    .to(camera.position, { y: -2.5, duration: DUREE.plongee, ease: "power2.in" }, "plongee")
    // L'eau s'assombrit et devient plus opaque
    .to(brouillard, {
      densite: BROUILLARD.fond,
      duration: DUREE.plongee,
      ease: "power1.in",
      onUpdate: () => { scene.fog.density = brouillard.densite; },
    }, "plongee")
    .to(couleurEau, { r: couleurFond.r, g: couleurFond.g, b: couleurFond.b, duration: DUREE.plongee, ease: "power1.in" }, "plongee")
    .to(musique, { volume: 0, duration: DUREE.plongee }, "plongee")
    // Fondu au noir
    .to("#fondu-noir", { autoAlpha: 1, duration: DUREE.fonduNoir }, `plongee+=${DUREE.plongee - DUREE.fonduNoir / 2}`);
});
