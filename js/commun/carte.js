// Carte du sous-marin, présente dans toutes les salles (pas sur l'accueil).
//
// - Petite en haut à gauche : sous-marin 3D vu de dessus seul (plan masqué).
// - Clic : la carte s'agrandit au centre (fond flouté
//   et assombri derrière), puis le plan revient.
// - Clic sur l'escalier de la soute (plan de l'étage 1) : le plan disparaît, le sous-marin
//   pivote d'un quart de tour pour montrer sa tranche, puis le plan en coupe (étage 1 +
//   soute) apparaît. Clic sur l'étage 1 dans la vue en coupe : retour à la vue de dessus.
// - La zone de la salle actuelle est éclairée ; les autres s'éclairent au survol.
// - Dans la soute, la carte est de profil dès le départ (vue en coupe), et y revient en se refermant.
// - Croix (ou touche Échap) : retour à la petite carte en haut à gauche.
// La carte ne sert pas à se déplacer : on change de salle par les portes.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPixelatedPass } from "three/addons/postprocessing/RenderPixelatedPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { gsap } from "gsap";
import { SALLES, nomZone } from "./salles.js";
import { lireEtat, sauvegarderEtat } from "./etat.js";
import { chargerSousMarin } from "./sous-marin.js";
import { parametres, qualite } from "./parametres.js";
import "./panneau-parametres.js"; // bouton ⚙ en haut à droite de chaque salle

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

// ---------- Plans vectoriels (SVG) ----------

// Les SVG sont insérés directement dans la page (et non en <img>) pour que le CSS
// puisse éclairer les zones et que l'escalier soit cliquable.
const PLANS = [
  [planDessus, "../../img/carte/plan-dessus.svg"],
  [planCoupe, "../../img/carte/plan-coupe.svg"],
];

// Zone de la salle actuelle (voir js/commun/salles.js)
const zoneActuelle = SALLES.find((s) => s.id === salleActuelle)?.zone;

async function chargerPlans() {
  await Promise.all(PLANS.map(async ([conteneur, chemin]) => {
    const reponse = await fetch(new URL(chemin, import.meta.url));
    conteneur.innerHTML = await reponse.text();
    // Proportions lues dans le SVG lui-même : si le dessin change de taille, rien à modifier ici
    const { width, height } = conteneur.querySelector("svg").viewBox.baseVal;
    conteneur.style.aspectRatio = `${width} / ${height}`;
  }));

  // Vous êtes ici : la zone de la salle sur le plan de l'étage 1, ou la soute ;
  // dans la vue en coupe, l'étage 1 est éclairé si la salle s'y trouve.
  if (zoneActuelle) {
    document.querySelectorAll(`.zone[data-zone="${zoneActuelle}"]`).forEach((z) => z.classList.add("ici"));
    if (zoneActuelle !== "Soute") planCoupe.querySelector('.zone[data-zone="E1"]')?.classList.add("ici");
  }

  // Boutons du plan (escalier de la soute, étage 1 de la vue en coupe)
  for (const bouton of document.querySelectorAll(".zone-bouton")) {
    bouton.addEventListener("click", (e) => {
      if (carte.dataset.etat !== "grand") return; // en petit, le clic ouvre la carte
      e.stopPropagation();
      basculerVue();
    });
    bouton.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        bouton.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      }
    });
  }
  activerBoutonsPlan(carte.dataset.etat === "grand");
  brancherInfobulles();
}

// ---------- Infobulle : nom de la salle au survol (carte en grand) ----------

const bulle = document.createElement("div");
bulle.className = "carte-bulle";
bulle.setAttribute("role", "tooltip");
carte.append(bulle);

// x, y : position à l'écran (la bulle s'affiche juste au-dessus)
function placerBulle(x, y) {
  const cadre = carte.getBoundingClientRect();
  bulle.style.left = `${x - cadre.left}px`;
  bulle.style.top = `${y - cadre.top}px`;
}

function afficherBulle(zone, x, y) {
  if (carte.dataset.etat !== "grand" || enAnimation) return;
  bulle.textContent = nomZone(zone.dataset.zone);
  placerBulle(x, y);
  bulle.classList.add("visible");
}

function cacherBulle() {
  bulle.classList.remove("visible");
}

function brancherInfobulles() {
  for (const zone of document.querySelectorAll(".zone")) {
    zone.addEventListener("pointerenter", (e) => afficherBulle(zone, e.clientX, e.clientY));
    zone.addEventListener("pointermove", (e) => {
      if (bulle.classList.contains("visible")) placerBulle(e.clientX, e.clientY);
    });
    zone.addEventListener("pointerleave", cacherBulle);
    // Au clavier (boutons du plan) : bulle au-dessus de la zone
    zone.addEventListener("focus", () => {
      const r = zone.getBoundingClientRect();
      afficherBulle(zone, r.left + r.width / 2, r.top);
    });
    zone.addEventListener("blur", cacherBulle);
  }
}

// Les boutons du plan ne sont atteignables au clavier que carte ouverte
function activerBoutonsPlan(actifs) {
  document.querySelectorAll(".zone-bouton").forEach((b) => b.setAttribute("tabindex", actifs ? "0" : "-1"));
}

chargerPlans();

// ========== RÉGLAGES ==========

// Durées des animations, en secondes
const DUREE = {
  disparitionPlan: 0.6, // fondu du plan AVANT chaque animation 3D (agrandir, pivoter, réduire)
  apparitionPlan: 0.6,  // fondu du plan APRÈS chaque animation 3D
  taille: 1.8,           // agrandissement / réduction de la carte (et du fond flouté)
  rotation: 2.5,           // quart de tour vers la vue en coupe et retour
};
// Mouvements réduits (js/commun/parametres.js) : animations de la carte presque instantanées
const DUREE_NORMALE = { ...DUREE };
function majDurees() {
  for (const cle in DUREE) {
    DUREE[cle] = parametres().mouvementsReduits ? Math.min(DUREE_NORMALE[cle], 0.2) : DUREE_NORMALE[cle];
  }
}
majDurees();
document.addEventListener("parametres-change", majDurees);

// Effet de pixelisation (post-processing Three.js)
// active : false pour revenir au rendu normal
// mini / grand : taille d'un "pixel" à l'écran (en pixels CSS) quand la carte est
//                petite / en grand ; la valeur change en douceur pendant l'agrandissement
// contours : intensité des contours dessinés sur les arêtes du modèle (0 = aucun)
const PIXELISATION = { active: true, mini: 2, grand: 4, contours: 0.3 };


// ==============================

// Taille de pixel actuelle (animée entre PIXELISATION.mini et PIXELISATION.grand)
const pixel = { taille: PIXELISATION.mini };

// ---------- Scène Three.js ----------

const renderer = new THREE.WebGLRenderer({ antialias: qualite().antialias, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, qualite().ratioPixels));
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

chargerSousMarin().then(({ modele, dimensions: taille }) => {
  dimensions = taille;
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

// Plan en coupe calé sur la quille du sous-marin vu de profil (le modèle reste centré).
// Sa hauteur suit les proportions du SVG (voir carte.css), ce qui correspond à peu près
// au corps du navire.
function positionnerPlanCoupe(hauteurVisible) {
  if (!dimensions) return;
  const espaceSousQuille = (hauteurVisible - dimensions.y) / 2;
  planCoupe.style.bottom = `${(espaceSousQuille / hauteurVisible) * 100}%`;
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

// Vue au départ (et au retour quand on referme la carte) : de profil dans la soute, qu'on ne voit
// pas sur le plan de dessus ; de dessus partout ailleurs
const VUE_DEPART = zoneActuelle === "Soute" ? "coupe" : "dessus";
const ROTATION = { dessus: 0, coupe: -Math.PI / 2 }; // quart de tour autour de la longueur du navire
let vue = VUE_DEPART; // "dessus" ou "coupe"
pivot.rotation.x = ROTATION[VUE_DEPART];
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
  activerBoutonsPlan(etat === "grand");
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

  // En petit, le plan est masqué (trop déformé) : la carte s'agrandit directement
  gsap.timeline({ onComplete: () => { enAnimation = false; btnFermer.focus(); } })
    .add(() => definirEtat("grand"))
    .to(fond, { autoAlpha: 1, duration: DUREE.taille }, "agrandir")
    .to(carte, { ...rectGrand(), duration: DUREE.taille, ease: "power3.inOut" }, "agrandir")
    .add(animerPixelisation(PIXELISATION.grand), "agrandir")
    .to([vue === "dessus" ? planDessus : planCoupe, btnFermer], { autoAlpha: 1, duration: DUREE.apparitionPlan });
}

function basculerVue() {
  if (enAnimation || carte.dataset.etat !== "grand") return;
  enAnimation = true;
  cacherBulle();

  const versCoupe = vue === "dessus";
  const [sortant, entrant] = versCoupe ? [planDessus, planCoupe] : [planCoupe, planDessus];

  gsap.timeline({ onComplete: () => { vue = versCoupe ? "coupe" : "dessus"; enAnimation = false; } })
    .to(sortant, { autoAlpha: 0, duration: DUREE.disparitionPlan })
    .to(pivot.rotation, {
      x: ROTATION[versCoupe ? "coupe" : "dessus"],
      duration: DUREE.rotation,
      ease: "power2.inOut",
      onUpdate: rendre,
    })
    .to(entrant, { autoAlpha: 1, duration: DUREE.apparitionPlan });
}

function fermer() {
  if (enAnimation || carte.dataset.etat !== "grand") return;
  enAnimation = true;
  cacherBulle();

  const planVisible = vue === "dessus" ? planDessus : planCoupe;

  gsap.timeline({
    onComplete: () => {
      vue = VUE_DEPART;
      gsap.set(carte, { clearProps: "top,left,width,height" }); // le CSS reprend la main
      enAnimation = false;
      carte.focus();
    },
  })
    .to([planVisible, btnFermer], { autoAlpha: 0, duration: DUREE.disparitionPlan })
    .to(fond, { autoAlpha: 0, duration: DUREE.taille }, "reduire")
    .to(carte, { ...RECT_MINI, duration: DUREE.taille, ease: "power3.inOut" }, "reduire")
    .to(pivot.rotation, { x: ROTATION[VUE_DEPART], duration: DUREE.taille, ease: "power2.inOut", onUpdate: rendre }, "reduire")
    .add(animerPixelisation(PIXELISATION.mini), "reduire")
    .add(() => definirEtat("mini")); // le plan reste masqué en petit
}

// ---------- Événements ----------

carte.addEventListener("click", ouvrir);
carte.addEventListener("keydown", (e) => {
  if (carte.dataset.etat === "mini" && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    ouvrir();
  }
});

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
