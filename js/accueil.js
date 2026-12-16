// Page d'accueil : le sous-marin sous la surface de la mer, au soleil.
// Le décor (ciel, soleil, mer) est dessiné en vectoriel plat ; le sous-marin est en 3D ;
// un filtre de pixelisation est appliqué par-dessus l'image finale.
// Clic sur "Plonger" : le sous-marin coule, la caméra le suit, la surface monte et sort
// de l'écran, l'eau s'assombrit, fondu au noir, puis page d'intro.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { gsap } from "gsap";
import { chargerSousMarin } from "./commun/sous-marin.js";
import { lireEtat, reinitialiserEtat } from "./commun/etat.js";
import { SALLES } from "./commun/salles.js";
import { ambiance, arreterAmbiance, effet, brancherBoutonSon, precharger, arreterAmbiancesContinues, ambiancesContinues } from "./commun/son.js";
import { finChargement } from "./commun/chargement.js";
import { parametres, qualite, limiterImages } from "./commun/parametres.js";
import "./commun/panneau-parametres.js"; // panneau ouvert par l'icône ⚙

// ========== RÉGLAGES ==========

// Hauteur de la ligne d'eau, en part de la hauteur de l'écran (0 = en haut, 1 = en bas)
const LIGNE_EAU = 0.3;

// Ciel : bandes de couleur, du haut vers l'horizon
const CIEL = ["#78c3dc", "#93d0e4", "#b3dfee"];

// Soleil : position (x en part de la largeur, y en part de la hauteur du ciel),
// rayon (en part du plus petit côté de l'écran) et couleurs
const SOLEIL = { x: 0.8, y: 0.45, rayon: 0.05, couleur: "#fff2c2", halo: "255, 242, 194" };

// Mer : bandes de couleur de la surface vers le fond, et où chacune commence
// (en part de la hauteur de l'écran, sous la ligne d'eau)
const MER = [
  { couleur: "#2b7f97", debut: 0 },
  { couleur: "#1b6178", debut: 0.05 },
  { couleur: "#134c60", debut: 0.15 },
  { couleur: "#0d3b4c", debut: 0.3 },
  { couleur: "#092c3a", debut: 0.48 },
  { couleur: "#061f2a", debut: 0.7 },
];
const ECUME = "#cdeef6";        // liseré clair de la surface
const RAYONS = { nombre: 5, opacite: 0.06 }; // rayons de soleil sous l'eau

// Eau autour du sous-marin (brouillard 3D) : couleur et densité, en surface puis au fond
const EAU = { couleur: 0x0d3b4c, fond: 0x000000 };
const BROUILLARD = { surface: 0.1, fond: 0.6 };

// Filtre de pixelisation : taille d'un pixel à l'écran, en pixels CSS
const PIXELISATION = { active: true, taille: 4 };

// Durées de la plongée, en secondes
const DUREE = {
  disparitionInterface: 0.3, // logo, bouton et icônes
  plongee: 4,                // descente du sous-marin et de la caméra
  fonduNoir: 0.3,            // passage au noir à la fin
};

// Sons (fichiers à déposer dans sons/ ; sans fichier, rien n'est joué)
const SONS = {
  ambiance: "sons/ambiances/sous-la-surface.mp3",
  plongee: "sons/effets/plongee.mp3",
  submerge: "sons/effets/submerge.mp3",
  // Sons de la page d'intro, téléchargés pendant la plongée pour démarrer sans attendre
  intro: ["sons/ambiances/alarme.mp3", "sons/ambiances/bruit-de-fond.mp3"],
};

// Moment où chaque son de plongée démarre, en secondes après le clic sur "Plonger".
const DEPART_SONS = { plongee: 0.5, submerge: 1.5 };

// Page affichée après la plongée
const PAGE_SUIVANTE = "intro.html";

// Partie sauvegardée (état du jeu dans le localStorage, voir js/commun/etat.js) :
// le bouton devient « Reprendre la plongée » et mène directement à la dernière salle visitée,
// sans l'intro. Une partie terminée (capsule larguée ou implosion) n'est pas reprise.
const TEXTE_REPRISE = "Reprendre la plongée";
// Ambiances lancées par l'intro (mêmes fichiers et volumes que SONS dans js/intro.js) :
// on les relance nous-mêmes quand on saute l'intro
const AMBIANCES_JEU = [
  { fichier: "sons/ambiances/alarme.mp3", volume: 0.5 },
  { fichier: "sons/ambiances/bruit-de-fond.mp3", volume: 0.6 },
];

// ==============================

// ---------- Son ----------

brancherBoutonSon(document.getElementById("btn-son"));
const musique = ambiance(SONS.ambiance, { volume: 0.5 });

// ---------- Décor vectoriel (ciel, soleil, mer) ----------

// Dessiné en 2D dans un canvas, utilisé comme fond de la scène 3D :
// il passe donc lui aussi dans le filtre de pixelisation.
const toile = document.createElement("canvas");
const pinceau = toile.getContext("2d");
const textureDecor = new THREE.CanvasTexture(toile);
textureDecor.colorSpace = THREE.SRGBColorSpace;

// Valeurs animées pendant la plongée
const decor = { ligne: LIGNE_EAU, nuit: 0 };

// Ligne de vagues : y de la surface à l'abscisse x
function vague(x, ligneY, temps, h) {
  return ligneY
    + Math.sin(x * 0.012 + temps * 1.1) * h * 0.006
    + Math.sin(x * 0.031 - temps * 1.7) * h * 0.003;
}

function cheminSurface(l, ligneY, temps, h, decalage = 0) {
  pinceau.moveTo(0, vague(0, ligneY, temps, h) + decalage);
  for (let x = 8; x < l; x += 8) pinceau.lineTo(x, vague(x, ligneY, temps, h) + decalage);
  pinceau.lineTo(l, vague(l, ligneY, temps, h) + decalage); // jusqu'au bord droit exact
}

function dessinerDecor(temps) {
  const l = toile.width;
  const h = toile.height;
  const ligneY = decor.ligne * h;

  // Ciel en bandes plates
  CIEL.forEach((couleur, i) => {
    pinceau.fillStyle = couleur;
    pinceau.fillRect(0, (ligneY * i) / CIEL.length, l, ligneY / CIEL.length + 1);
  });

  // Soleil et son halo (anneaux plats)
  const rayon = SOLEIL.rayon * Math.min(l, h);
  const sx = SOLEIL.x * l;
  const sy = ligneY * SOLEIL.y;
  [[2.4, 0.12], [1.6, 0.25]].forEach(([facteur, alpha]) => {
    pinceau.fillStyle = `rgba(${SOLEIL.halo}, ${alpha})`;
    pinceau.beginPath();
    pinceau.arc(sx, sy, rayon * facteur, 0, Math.PI * 2);
    pinceau.fill();
  });
  pinceau.fillStyle = SOLEIL.couleur;
  pinceau.beginPath();
  pinceau.arc(sx, sy, rayon, 0, Math.PI * 2);
  pinceau.fill();

  // Mer : chaque bande suit la ligne d'eau (et monte avec elle pendant la plongée)
  MER.forEach(({ couleur, debut }) => {
    pinceau.fillStyle = couleur;
    pinceau.beginPath();
    if (debut === 0) cheminSurface(l, ligneY, temps, h);
    else {
      pinceau.moveTo(0, ligneY + debut * h);
      pinceau.lineTo(l, ligneY + debut * h);
    }
    pinceau.lineTo(l, h);
    pinceau.lineTo(0, h);
    pinceau.closePath();
    pinceau.fill();
  });

  // Rayons de soleil sous l'eau : bandes claires et transparentes, qui oscillent
  pinceau.fillStyle = `rgba(210, 245, 255, ${RAYONS.opacite})`;
  for (let i = 0; i < RAYONS.nombre; i++) {
    const x = l * (0.15 + (i / RAYONS.nombre) * 0.85) + Math.sin(temps * 0.4 + i * 1.7) * l * 0.02;
    const largeur = l * (0.02 + (i % 3) * 0.012);
    const pente = (x - sx) * 0.35; // les rayons s'écartent du soleil en descendant
    pinceau.beginPath();
    pinceau.moveTo(x - largeur / 2, ligneY);
    pinceau.lineTo(x + largeur / 2, ligneY);
    pinceau.lineTo(x + largeur * 2.5 + pente * 1.8, ligneY + h * 1.2);
    pinceau.lineTo(x - largeur * 2.5 + pente * 1.8, ligneY + h * 1.2);
    pinceau.closePath();
    pinceau.fill();
  }

  // Liseré d'écume sur la surface
  pinceau.fillStyle = ECUME;
  pinceau.beginPath();
  cheminSurface(l, ligneY, temps, h, -h * 0.004);
  for (let x = l; x > 0; x -= 8) pinceau.lineTo(x, vague(x, ligneY, temps, h) + h * 0.004);
  pinceau.lineTo(0, vague(0, ligneY, temps, h) + h * 0.004);
  pinceau.closePath();
  pinceau.fill();

  // Assombrissement pendant la plongée
  if (decor.nuit > 0) {
    pinceau.fillStyle = `rgba(0, 0, 0, ${decor.nuit})`;
    pinceau.fillRect(0, 0, l, h);
  }

  textureDecor.needsUpdate = true;
}

// ---------- Scène 3D ----------

const conteneur = document.getElementById("scene-accueil");
const renderer = new THREE.WebGLRenderer({ antialias: qualite().antialias });
renderer.setPixelRatio(Math.min(devicePixelRatio, qualite().ratioPixels));
conteneur.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = textureDecor;
const couleurEau = new THREE.Color(EAU.couleur);
scene.fog = new THREE.FogExp2(couleurEau, BROUILLARD.surface);
scene.fog.color = couleurEau; // même objet, animé pendant la plongée

// Caméra sous l'eau, de trois quarts ; elle vise au-dessus du sous-marin
// pour qu'il apparaisse plus bas dans l'image, bien sous la ligne d'eau
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.set(2.2, -0.35, 3.6);
const DECALAGE_VISEE = 0.35;
const cible = new THREE.Vector3(0, DECALAGE_VISEE, 0); // point regardé par la caméra
camera.lookAt(cible);

// Lumière venant de la surface, adoucie par l'eau
scene.add(new THREE.HemisphereLight(0x9fe8ff, 0x041820, 1.8));
const soleil = new THREE.DirectionalLight(0xcff6ff, 1.4);
soleil.position.set(1, 10, 2);
scene.add(soleil);

// Sous-marin, dans un groupe qui flotte puis coule
const sousMarin = new THREE.Group();
scene.add(sousMarin);
// Écran noir de chargement retiré dès que le sous-marin est là (voir js/commun/chargement.js)
chargerSousMarin()
  .then(({ modele }) => sousMarin.add(modele))
  .finally(finChargement);

// ---------- Filtre de pixelisation ----------

// Rendu normal, puis on découpe l'image finale en gros pixels
const FiltrePixel = {
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new THREE.Vector2(1, 1) },
    taille: { value: PIXELISATION.taille },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    uniform float taille;
    varying vec2 vUv;
    void main() {
      vec2 bloc = taille / resolution;
      gl_FragColor = texture2D(tDiffuse, (floor(vUv / bloc) + 0.5) * bloc);
    }`,
};

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const passePixel = new ShaderPass(FiltrePixel);
passePixel.enabled = PIXELISATION.active;
composer.addPass(passePixel);
composer.addPass(new OutputPass());

function redimensionner() {
  const largeur = conteneur.clientWidth;
  const hauteur = conteneur.clientHeight;
  const ratio = renderer.getPixelRatio();
  renderer.setSize(largeur, hauteur, false);
  composer.setPixelRatio(ratio);
  composer.setSize(largeur, hauteur);
  passePixel.uniforms.resolution.value.set(largeur * ratio, hauteur * ratio);
  passePixel.uniforms.taille.value = Math.max(1, Math.round(PIXELISATION.taille * ratio));
  // Le décor est dessiné à la taille de l'écran (en pixels CSS : il sera pixelisé de toute façon)
  toile.width = largeur;
  toile.height = hauteur;
  camera.aspect = largeur / hauteur;
  // Sur un écran étroit (téléphone), on recule pour garder le sous-marin entier
  camera.zoom = Math.min(1, camera.aspect / 1.4);
  camera.updateProjectionMatrix();
}
addEventListener("resize", redimensionner);
redimensionner();

// Qualité changée dans le panneau : nouvelle densité de pixels tout de suite
document.addEventListener("parametres-change", () => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, qualite().ratioPixels));
  redimensionner();
});

// ---------- Animation continue ----------

let enPlongee = false;
const limiteur = limiterImages(); // 30 images par seconde en qualité basse

renderer.setAnimationLoop((maintenant) => {
  if (!limiteur(maintenant)) return;
  // Mouvements réduits : vagues et rayons figés, le sous-marin ne tangue pas
  const reduit = parametres().mouvementsReduits;
  const temps = reduit ? 0 : performance.now() / 1000;
  dessinerDecor(temps);

  // Le sous-marin tangue doucement tant qu'il n'a pas plongé
  if (!enPlongee) {
    sousMarin.position.y = Math.sin(temps * 0.8) * 0.03;
    sousMarin.rotation.z = Math.sin(temps * 0.6) * 0.015;
  } else {
    // Pendant la plongée, la caméra garde le sous-marin en vue
    cible.y = sousMarin.position.y + DECALAGE_VISEE;
  }

  camera.lookAt(cible);
  composer.render();
});

// ---------- Plongée ----------

const btnPlonger = document.getElementById("btn-plonger");

// Dernière salle d'une partie en cours, ou null
const reprise = (() => {
  const etat = lireEtat();
  return !etat.fin && SALLES.some((s) => s.id === etat.salle) ? etat.salle : null;
})();
const btnRecommencer = document.getElementById("btn-recommencer");
if (reprise) {
  btnPlonger.textContent = TEXTE_REPRISE;
  btnRecommencer.hidden = false;
}

// « Plonger » ou « Reprendre la plongée » : reprend la partie sauvegardée s'il y en a une
btnPlonger.addEventListener("click", () => plonger(reprise));
// « Recommencer » : efface la progression enregistrée et repart de zéro (avec l'intro)
btnRecommencer.addEventListener("click", () => plonger(null));

// salle : salle où reprendre la partie, ou null pour une nouvelle partie
function plonger(salle) {
  if (enPlongee) return;
  enPlongee = true;
  btnPlonger.disabled = btnRecommencer.disabled = true;

  // Nouvelle partie : on repart d'un état de jeu vierge (sinon on garde la sauvegarde)
  if (!salle) reinitialiserEtat();
  arreterAmbiancesContinues();
  precharger(SONS.intro);
  gsap.delayedCall(DEPART_SONS.plongee, () => effet(SONS.plongee));
  gsap.delayedCall(DEPART_SONS.submerge, () => effet(SONS.submerge));

  const brouillard = { densite: BROUILLARD.surface };
  const couleurFond = new THREE.Color(EAU.fond);

  // À la fin de l'animation, l'intro s'ouvre dans le cadre de la page (voir ouvrirJeu) :
  // la page ne change pas, donc le son "submerge" continue jusqu'au bout.
  gsap.timeline({ onComplete: () => {
    if (!salle) return ouvrirJeu(PAGE_SUIVANTE);
    ambiancesContinues(AMBIANCES_JEU);
    ouvrirJeu(`salles/${salle}.html`);
  } })
    // L'interface disparaît
    .to(["#logo", "#boutons-accueil", ".hud-accueil"], { autoAlpha: 0, duration: DUREE.disparitionInterface })
    // Le sous-marin pique du nez et coule
    .to(sousMarin.position, { y: -4, duration: DUREE.plongee, ease: "power2.in" }, "plongee")
    .to(sousMarin.rotation, { z: -0.25, duration: DUREE.plongee * 0.6, ease: "power1.inOut" }, "plongee")
    // La caméra descend moins vite que lui en le gardant en vue
    .to(camera.position, { y: -2.5, duration: DUREE.plongee, ease: "power2.in" }, "plongee")
    // La surface monte et sort de l'écran : on s'enfonce
    .to(decor, { ligne: -1.2, duration: DUREE.plongee, ease: "power2.in" }, "plongee")
    // L'eau s'assombrit et devient plus opaque
    .to(decor, { nuit: 1, duration: DUREE.plongee, ease: "power1.in" }, "plongee")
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
}

// ---------- Page coque : le jeu s'affiche dans un cadre ----------

// Cette page ne se recharge jamais pendant la partie : l'intro puis les salles
// s'ouvrent dans le cadre #cadre-jeu, par-dessus l'accueil. Les sons sont joués
// par cette page (voir js/commun/son.js) : ils ne sont donc jamais coupés ni bloqués.
const cadre = document.getElementById("cadre-jeu");

function ouvrirJeu(page) {
  // L'accueil n'est plus visible : on arrête son animation et sa musique
  renderer.setAnimationLoop(null);
  arreterAmbiance(musique);

  cadre.src = page;
  cadre.hidden = false;
}

cadre.addEventListener("load", () => {
  // Titre de l'onglet = titre de la salle affichée ; clavier dirigé vers le cadre
  try { document.title = cadre.contentDocument.title; } catch { /* page d'un autre site */ }
  cadre.contentWindow.focus();
});
