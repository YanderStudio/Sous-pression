// Carte du sous-marin, présente dans toutes les salles (pas sur l'accueil).
//
// - Petite en haut à gauche : sous-marin 3D vu de dessus + plan vectoriel par-dessus.
// - Clic : le plan disparaît en fondu, la carte s'agrandit au centre (fond flouté
//   et assombri derrière), puis le plan revient.
// - Clic sur l'escalier : le plan disparaît, le sous-marin pivote d'un quart de tour
//   pour montrer sa tranche, puis le plan en coupe (étage supérieur + soute) apparaît.
//   Recliquer sur l'escalier fait l'inverse.
// - Croix (ou touche Échap) : retour à la petite carte en haut à gauche.
// La carte ne sert pas à se déplacer : on change de salle par les portes.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPixelatedPass } from "three/addons/postprocessing/RenderPixelatedPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { gsap } from "gsap";
import { lireEtat, sauvegarderEtat } from "./etat.js";

// ---------- Salle actuelle ----------

// Chaque salle indique son identifiant dans <main data-salle="...">
const salleActuelle = document.querySelector("[data-salle]")?.dataset.salle;

if (salleActuelle) {
  const etat = lireEtat();
  etat.salle = salleActuelle;
  if (!etat.sallesDebloquees.includes(salleActuelle)) etat.sallesDebloquees.push(salleActuelle);
  sauvegarderEtat(etat);
}

// ---------- Éléments de la page ----------

const carte = document.getElementById("carte");
const fond = document.getElementById("carte-fond");
const conteneur3d = document.getElementById("carte-3d");
const planDessus = document.getElementById("plan-dessus");
const planCoupe = document.getElementById("plan-coupe");
const btnFermer = document.getElementById("carte-fermer");

// ========== RÉGLAGES ==========

// Durées des animations, en secondes
const DUREE = {
  disparitionPlan: 0.6, // fondu du plan AVANT chaque animation 3D (agrandir, pivoter, réduire)
  apparitionPlan: 0.6,  // fondu du plan APRÈS chaque animation 3D
  taille: 1.8,           // agrandissement / réduction de la carte (et du fond flouté)
  rotation: 2.5,           // quart de tour vers la vue en coupe et retour
};

// Effet de pixelisation (post-processing Three.js)
// active : false pour revenir au rendu normal
// mini / grand : taille d'un "pixel" à l'écran (en pixels CSS) quand la carte est
//                petite / en grand ; la valeur change en douceur pendant l'agrandissement
// contours : intensité des contours dessinés sur les arêtes du modèle (0 = aucun)
const PIXELISATION = { active: true, mini: 2, grand: 4, contours: 0.3 };

// Part de la hauteur du sous-marin (vu de profil) occupée par la coque, kiosque exclu.
// Sert à donner au plan en coupe la hauteur du corps du navire.
// Mesurée sur sous-marin.glb : coque ≈ 0,375 sur 0,615 de haut. À ajuster si on change de modèle.
const COQUE = 0.61;

// ==============================

// Taille de pixel actuelle (animée entre PIXELISATION.mini et PIXELISATION.grand)
const pixel = { taille: PIXELISATION.mini };

// ---------- Scène Three.js ----------

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
conteneur3d.appendChild(renderer.domElement);

const scene = new THREE.Scene();

// Caméra orthographique (pas de perspective, comme un plan) placée au-dessus,
// le haut de l'écran correspondant à -Z.
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
camera.position.set(0, 20, 0);
camera.up.set(0, 0, -1);
camera.lookAt(0, 0, 0);

scene.add(new THREE.HemisphereLight(0xdfefff, 0x0b1a24, 2));
const soleil = new THREE.DirectionalLight(0xffffff, 2);
soleil.position.set(3, 10, 4);
scene.add(soleil);

// Le sous-marin est dans un pivot : c'est le pivot qui tourne pour la vue en coupe.
const pivot = new THREE.Group();
scene.add(pivot);
let dimensions = null;

new GLTFLoader().load(new URL("../../models/sous-marin.glb", import.meta.url).href, (gltf) => {
  const modele = gltf.scene;

  // Aligner la longueur du sous-marin sur l'axe X (horizontal à l'écran)
  let boite = new THREE.Box3().setFromObject(modele);
  if (boite.getSize(new THREE.Vector3()).z > boite.getSize(new THREE.Vector3()).x) {
    modele.rotation.y = Math.PI / 2;
    boite = new THREE.Box3().setFromObject(modele);
  }

  // Centrer le modèle sur le pivot
  modele.position.sub(boite.getCenter(new THREE.Vector3()));
  dimensions = boite.getSize(new THREE.Vector3());

  pivot.add(modele);
  cadrer();
  rendre();
});

// Chaîne de rendu avec pixelisation : rendu pixelisé, puis conversion des couleurs
const composer = new EffectComposer(renderer);
const passePixel = new RenderPixelatedPass(pixel.taille, scene, camera, {
  normalEdgeStrength: PIXELISATION.contours,
  depthEdgeStrength: PIXELISATION.contours,
});
composer.addPass(passePixel);
composer.addPass(new OutputPass());

function rendre() {
  if (PIXELISATION.active) composer.render();
  else renderer.render(scene, camera);
}

// Plan en coupe calé sur la coque du sous-marin vu de profil (le modèle reste centré) :
// bas du plan = quille, hauteur du plan = corps du navire (kiosque exclu).
function positionnerPlanCoupe(hauteurVisible) {
  if (!dimensions) return;
  const espaceSousQuille = (hauteurVisible - dimensions.y) / 2;
  planCoupe.style.bottom = `${(espaceSousQuille / hauteurVisible) * 100}%`;
  planCoupe.style.height = `${((dimensions.y * COQUE) / hauteurVisible) * 100}%`;
}

// Appliquer la taille de pixel actuelle (même rendu sur un écran haute densité)
function appliquerPixelisation() {
  const taille = Math.max(1, Math.round(pixel.taille * renderer.getPixelRatio()));
  if (taille !== passePixel.pixelSize) passePixel.setPixelSize(taille);
}

// Animation de la pixelisation, jouée en même temps que le changement de taille
function animerPixelisation(taille) {
  return gsap.to(pixel, {
    taille,
    duration: DUREE.taille,
    ease: "power3.inOut",
    onUpdate: () => { appliquerPixelisation(); rendre(); },
  });
}

// Adapter le rendu et le cadrage à la taille actuelle de la carte
function cadrer() {
  const largeur = conteneur3d.clientWidth;
  const hauteur = conteneur3d.clientHeight;
  if (!largeur || !hauteur) return;

  renderer.setSize(largeur, hauteur, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(largeur, hauteur);
  appliquerPixelisation();
  const ratio = largeur / hauteur;

  // Le sous-marin est cadré bord à bord en largeur : sa longueur = largeur du canvas.
  // Le plan vectoriel (toute la largeur, 1/3 de la hauteur) s'aligne sur ses extrémités.
  const visible = dimensions ? dimensions.x / ratio : 1;

  camera.left = (-visible * ratio) / 2;
  camera.right = (visible * ratio) / 2;
  camera.top = visible / 2;
  camera.bottom = -visible / 2;
  camera.updateProjectionMatrix();

  positionnerPlanCoupe(visible);
}

// La carte change de taille pendant les animations : on recadre à chaque fois
new ResizeObserver(() => {
  cadrer();
  rendre();
}).observe(conteneur3d);

// ---------- États de la carte ----------

let vue = "dessus"; // "dessus" ou "coupe"
let enAnimation = false;

// Position et taille de la petite carte, lues depuis le CSS
const styleMini = getComputedStyle(carte);
const RECT_MINI = {
  top: parseFloat(styleMini.top),
  left: parseFloat(styleMini.left),
  width: parseFloat(styleMini.width),
  height: parseFloat(styleMini.height),
};

function rectGrand() {
  const width = Math.min(innerWidth * 0.95, 1100);
  const height = Math.min(innerHeight * 0.3, 650);
  return { width, height, top: (innerHeight - height) / 2, left: (innerWidth - width) / 2 };
}

function definirEtat(etat) {
  carte.dataset.etat = etat;
  if (etat === "mini") {
    carte.setAttribute("role", "button");
    carte.setAttribute("tabindex", "0");
    carte.setAttribute("aria-label", "Ouvrir la carte du sous-marin");
  } else {
    carte.setAttribute("role", "dialog");
    carte.removeAttribute("tabindex");
    carte.setAttribute("aria-label", "Carte du sous-marin");
  }
}

function ouvrir() {
  if (enAnimation || carte.dataset.etat !== "mini") return;
  enAnimation = true;

  gsap.timeline({ onComplete: () => { enAnimation = false; btnFermer.focus(); } })
    .to(planDessus, { autoAlpha: 0, duration: DUREE.disparitionPlan })
    .add(() => definirEtat("grand"))
    .to(fond, { autoAlpha: 1, duration: DUREE.taille }, "agrandir")
    .to(carte, { ...rectGrand(), duration: DUREE.taille, ease: "power3.inOut" }, "agrandir")
    .add(animerPixelisation(PIXELISATION.grand), "agrandir")
    .to([planDessus, btnFermer], { autoAlpha: 1, duration: DUREE.apparitionPlan });
}

function basculerVue() {
  if (enAnimation || carte.dataset.etat !== "grand") return;
  enAnimation = true;

  const versCoupe = vue === "dessus";
  const [sortant, entrant] = versCoupe ? [planDessus, planCoupe] : [planCoupe, planDessus];

  gsap.timeline({ onComplete: () => { vue = versCoupe ? "coupe" : "dessus"; enAnimation = false; } })
    .to(sortant, { autoAlpha: 0, duration: DUREE.disparitionPlan })
    .to(pivot.rotation, {
      x: versCoupe ? -Math.PI / 2 : 0, // quart de tour autour de la longueur du navire
      duration: DUREE.rotation,
      ease: "power2.inOut",
      onUpdate: rendre,
    })
    .to(entrant, { autoAlpha: 1, duration: DUREE.apparitionPlan });
}

function fermer() {
  if (enAnimation || carte.dataset.etat !== "grand") return;
  enAnimation = true;

  const planVisible = vue === "dessus" ? planDessus : planCoupe;

  gsap.timeline({
    onComplete: () => {
      vue = "dessus";
      gsap.set(carte, { clearProps: "top,left,width,height" }); // le CSS reprend la main
      enAnimation = false;
      carte.focus();
    },
  })
    .to([planVisible, btnFermer], { autoAlpha: 0, duration: DUREE.disparitionPlan })
    .to(fond, { autoAlpha: 0, duration: DUREE.taille }, "reduire")
    .to(carte, { ...RECT_MINI, duration: DUREE.taille, ease: "power3.inOut" }, "reduire")
    .to(pivot.rotation, { x: 0, duration: DUREE.taille, ease: "power2.inOut", onUpdate: rendre }, "reduire")
    .add(animerPixelisation(PIXELISATION.mini), "reduire")
    .add(() => definirEtat("mini"))
    .to(planDessus, { autoAlpha: 1, duration: DUREE.apparitionPlan });
}

// ---------- Événements ----------

carte.addEventListener("click", ouvrir);
carte.addEventListener("keydown", (e) => {
  if (carte.dataset.etat === "mini" && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    ouvrir();
  }
});

for (const escalier of document.querySelectorAll(".carte-escalier")) {
  escalier.addEventListener("click", (e) => {
    e.stopPropagation();
    basculerVue();
  });
}

btnFermer.addEventListener("click", (e) => {
  e.stopPropagation();
  fermer();
});

addEventListener("keydown", (e) => {
  if (e.key === "Escape") fermer();
});

// Garder la grande carte centrée si la fenêtre change de taille
addEventListener("resize", () => {
  if (carte.dataset.etat === "grand" && !enAnimation) gsap.set(carte, rectGrand());
});
