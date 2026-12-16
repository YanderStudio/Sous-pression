// Flèches peintes au sol ou au mur qui pointent vers les portes de la salle.
// Au repos : halo léger qui « respire », et la porte elle-même luit doucement, pour montrer
// qu'on peut passer par là. La porte est cliquable comme sa flèche.
// Au survol : halo lumineux et nom de la salle de destination ; au clic : bruit de porte, fondu au
// noir et bruits de pas, puis la salle derrière la porte.
//
// Les flèches sont décrites dans js/salles/<salle>.js, réglage `portes` de la scène :
//   portes: [
//     { objet: "Porte_commandes", vers: "commande.html" },            // flèche devant la porte
//     { objet: "Porte_machines", vers: "machines.html", sur: "mur" }, // panneau au mur près de la porte
//     { derriere: true, vers: "couloir-1.html" },                     // destination dans le dos : demi-tour
//   ]
// objet : nom de la porte dans Blender. vers : page de destination (comme le lien du bouton).
// Réglages possibles pour chaque flèche (tous facultatifs) :
//   sur      : "sol" (peinte au sol devant la porte) ou "mur" (petit panneau fixé près de la porte,
//              tourné vers le joueur). Par défaut : au sol pour une porte vue de face,
//              au mur pour une porte vue de côté et proche (mur du couloir) ou trop proche pour
//              voir le sol ; au sol, pointée de côté, pour une porte vue de côté et lointaine.
//              "porte" : flèche peinte en haut de la porte, pointée vers le bas
//              (pratique dans les salles encombrées, où le sol est caché).
//   recul    : distance entre la porte et la flèche au sol, en mètres
//   hauteur  : hauteur d'un panneau au mur, en mètres
//   distance : pour `derriere`, distance devant la caméra où peindre la flèche
//   taille   : longueur de la flèche, en mètres
//   decalage : [x, y, z] petit déplacement final, en mètres, pour ajuster à l'œil
//   nom      : nom affiché au survol, pour une destination absente de js/commun/salles.js
//   verrou   : fonction appelée au clic, avant de passer la porte. Elle renvoie :
//              rien (ou false) = la porte s'ouvre ;
//              un texte = la porte reste fermée et le texte s'affiche (js/commun/message.js) ;
//              true = la porte reste fermée, la fonction s'occupe de tout (ex. js/salles/couloir-3.js)
//
// Pour régler les positions : ajouter ?fleches à l'adresse de la page (ex. couloir-2.html?fleches),
// toutes les flèches sont alors allumées comme au survol et visibles même derrière un mur.
//
// Les boutons <a class="porte"> de la page restent pour le clavier : ils sont cachés
// quand une flèche les remplace et réapparaissent quand on les atteint avec Tab.
import * as THREE from "three";
import { allerVers } from "./chargement.js";
import { SALLES } from "./salles.js";
import { parametres } from "./parametres.js";
import { afficherMessage } from "./message.js";
import { verrouPanneau } from "./portes-etanches.js";

// ===== RÉGLAGES =====
const STYLE = {
  couleur: "#cfc4a6",       // peinture de la flèche
  couleurSurvol: "#fff1cf", // au survol
  // La scène est très assombrie par le rendu : la peinture doit « briller » pour rester visible
  eclat: 1.6,               // luminosité de la flèche (1 = normale)
  eclatSurvol: 4,           // luminosité au survol
  halo: "#ffd27a",          // couleur du halo
  forceHalo: 0.9,           // intensité du halo au survol (0 à 1)
  repos: 0.35,              // intensité du halo au repos, sans survol (0 = aucun)
  vitesseRepos: 2.2,        // vitesse de la « respiration » du halo au repos
  lueurPorte: 0.1,          // lueur de la porte au repos (0 = aucune)
  lueurPorteSurvol: 0.3,    // lueur de la porte au survol (de la porte ou de sa flèche)
  tailleHalo: 2.2,          // taille du halo par rapport à la flèche
  vitesse: 8,               // vitesse d'apparition du halo
  taille: 0.8,              // longueur d'une flèche au sol, en mètres
  recul: 1.1,               // distance porte → flèche au sol, en mètres
  tailleMur: 0.24,          // longueur d'un panneau au mur, en mètres
  taillePorte: 0.5,         // longueur d'une flèche peinte sur une porte ("porte"), en mètres
  // Porte vue de côté et lointaine : flèche au sol pointée vers elle (le sol se voit bien de loin)
  distanceSolCote: 5,       // au-delà de cette distance (mètres), flèche au sol plutôt que panneau
  tailleSolCote: 0.45,      // longueur de cette flèche
  hauteurMur: 1.35,         // hauteur d'un panneau au mur, en mètres
  distanceDerriere: 3.6,    // flèche « demi-tour » : distance devant la caméra
};
// ====================

// Forme d'une flèche couchée, pointant vers +X, longueur 1
function formeFleche() {
  const f = new THREE.Shape();
  f.moveTo(-0.5, -0.13);
  f.lineTo(0.08, -0.13);
  f.lineTo(0.08, -0.33);
  f.lineTo(0.5, 0);
  f.lineTo(0.08, 0.33);
  f.lineTo(0.08, 0.13);
  f.lineTo(-0.5, 0.13);
  f.closePath();
  return new THREE.ShapeGeometry(f);
}

// Halo : tache de lumière ronde et floue (texture dessinée une fois)
function textureHalo() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const degrade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  degrade.addColorStop(0, "rgba(255,255,255,1)");
  degrade.addColorStop(0.35, "rgba(255,255,255,.45)");
  degrade.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = degrade;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Oriente un objet plat (dessiné dans le plan XY, pointe vers +X) :
// `direction` = où pointe la flèche, `normale` = vers où regarde sa face
function orienter(objet, direction, normale) {
  const x = direction.clone().normalize();
  const z = normale.clone().normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  objet.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}

// Hauteur du sol sous un point (premier objet touché en descendant), sinon `defaut`.
// Un objet touché bien au-dessus du sol attendu (table, machine…) est ignoré.
function hauteurSol(racine, point, depuis, defaut) {
  const rayon = new THREE.Raycaster(new THREE.Vector3(point.x, depuis, point.z), new THREE.Vector3(0, -1, 0), 0, 3);
  const touche = rayon.intersectObject(racine, true)[0];
  return touche && touche.point.y < defaut + 0.25 ? touche.point.y : defaut;
}

// Vrai si le point se voit à l'écran (avec une petite marge sur les bords)
function visible(point, camera) {
  const p = point.clone().project(camera);
  return p.z < 1 && Math.abs(p.x) < 0.92 && p.y > -0.8 && p.y < 0.92;
}

// Calcule la position et l'orientation d'une flèche
function placer(config, racine, camera) {
  const taille = config.taille ?? STYLE.taille;
  const posCamera = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
  const haut = new THREE.Vector3(0, 1, 0);

  // Destination dans le dos : flèche au sol devant la caméra, pointée vers le joueur
  if (config.derriere) {
    const devant = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    const position = posCamera.clone().addScaledVector(devant, config.distance ?? STYLE.distanceDerriere);
    position.y = hauteurSol(racine, position, posCamera.y, 0) + 0.02;
    return { position, direction: devant.negate(), normale: haut, taille };
  }

  const porte = racine.getObjectByName(config.objet);
  if (!porte) {
    console.warn(`Flèche vers ${config.vers} : porte « ${config.objet} » introuvable dans le modèle`);
    return null;
  }
  const boite = new THREE.Box3().setFromObject(porte);
  const centre = boite.getCenter(new THREE.Vector3());
  const dims = boite.getSize(new THREE.Vector3());

  // La porte est fine dans un sens (son épaisseur) : c'est sa normale, tournée vers la caméra
  const fineEnX = dims.x < dims.z;
  const axeNormal = fineEnX ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  const axeLargeur = fineEnX ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  const versCamera = posCamera.clone().sub(centre);
  const normale = axeNormal.multiplyScalar(Math.sign(versCamera.dot(axeNormal)) || 1);
  const epaisseur = fineEnX ? dims.x : dims.z;
  const largeur = fineEnX ? dims.z : dims.x;

  // Porte vue de côté (mur d'un couloir) : une flèche à plat serait vue par la tranche
  const devant = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
  const vueDeCote = Math.abs(devant.dot(normale)) < 0.5;

  const distance = Math.hypot(versCamera.x, versCamera.z);

  // Au sol, devant la porte, pointée vers elle
  const auSol = () => {
    let recul = config.recul ?? STYLE.recul;
    let t = taille;
    if (vueDeCote) {
      // Dans un couloir étroit : la flèche reste dans la moitié du passage côté porte
      t = config.taille ?? STYLE.tailleSolCote;
      recul = config.recul ?? epaisseur / 2 + t / 2 + 0.02;
    }
    const position = centre.clone().addScaledVector(normale, recul);
    position.y = hauteurSol(racine, position, centre.y, boite.min.y - 0.1) + 0.02;
    return { position, direction: normale.clone().negate(), normale: haut, taille: t, sur: "sol" };
  };
  // Panneau au mur : collé contre la porte côté passage, tourné vers le joueur, pointé vers la porte
  const auMur = () => {
    // Plus la porte est loin, plus le panneau est grand (pour rester lisible)
    const t = (config.taille ?? STYLE.tailleMur) * THREE.MathUtils.clamp(distance / 4.5, 1, 2.5);
    const position = centre.clone().addScaledVector(normale, epaisseur / 2 + t / 2 + 0.02);
    position.y = boite.min.y + (config.hauteur ?? STYLE.hauteurMur);
    const face = vueDeCote ? devant.clone().negate() : normale.clone();
    // Porte en face : le panneau est à côté d'elle et pointe vers elle
    let direction = normale.clone().negate();
    if (!vueDeCote) {
      const cote = Math.sign(-versCamera.dot(axeLargeur)) || 1;
      position.copy(centre).addScaledVector(axeLargeur, cote * (largeur / 2 + t / 2 + 0.1))
        .addScaledVector(normale, epaisseur / 2 + 0.03);
      position.y = boite.min.y + (config.hauteur ?? STYLE.hauteurMur);
      direction = axeLargeur.clone().multiplyScalar(-cote);
    }
    return { position, direction, normale: face, taille: t, sur: "mur" };
  };

  // Sur la porte (ou le mur épais qui l'entoure), en haut, pointée vers le bas.
  // On cherche la surface avec un rayon lancé vers la porte, pour ne pas cacher la flèche dedans.
  const devantPorte = () => {
    const t = (config.taille ?? STYLE.taillePorte) * THREE.MathUtils.clamp(distance / 4.5, 1, 2.5);
    const depart = centre.clone().addScaledVector(normale, 1.5);
    depart.y = boite.max.y - t * 0.6;
    const touche = new THREE.Raycaster(depart, normale.clone().negate(), 0, 2).intersectObject(racine, true)[0];
    // Tournée à mi-chemin entre le mur et le joueur (vue de biais, une flèche à plat serait trop fine),
    // et décollée du mur d'autant pour ne pas s'enfoncer dedans
    const versJoueur = posCamera.clone().sub(centre).setY(0).normalize();
    const face = normale.clone().add(versJoueur).normalize();
    const decolle = 0.03 + t * 0.33 * Math.sin(face.angleTo(normale));
    const position = touche
      ? touche.point.clone().addScaledVector(normale, decolle)
      : centre.clone().addScaledVector(normale, epaisseur / 2 + decolle).setY(depart.y);
    return { position, direction: new THREE.Vector3(0, -1, 0), normale: face, taille: t, sur: "porte" };
  };

  if (config.sur === "porte") return devantPorte();
  if (config.sur === "mur") return auMur();
  if (config.sur === "sol") return auSol();
  if (vueDeCote) return distance > STYLE.distanceSolCote ? auSol() : auMur();
  const sol = auSol();
  return visible(sol.position, camera) ? sol : auMur();
}

// Vrai si la porte est verrouillée (et affiche pourquoi) : d'abord le panneau de commande des portes
// (porte fermée à distance, js/commun/portes-etanches.js), puis le verrou propre à la salle
function fermee(config) {
  const verrou = verrouPanneau(config.vers) || config.verrou?.();
  if (typeof verrou === "string") afficherMessage(verrou);
  return Boolean(verrou);
}

// Meshes et matériaux de la porte (copiés pour l'éclairer seule ; les ampoules déjà lumineuses
// sont laissées telles quelles)
function preparerPorte(racine, nom) {
  const meshes = new Set(), materiaux = [];
  const porte = nom && racine.getObjectByName(nom);
  porte?.traverse((o) => {
    if (!o.isMesh) return;
    meshes.add(o);
    const m = o.material;
    if (Array.isArray(m) || !m?.isMeshStandardMaterial || m.emissive.getHex() !== 0) return;
    o.material = m.clone();
    materiaux.push(o.material);
  });
  return { meshes, materiaux };
}

export function ajouterFleches({ scene, racine, camera, toile, portes }) {
  if (!portes?.length) return null;
  const geometrie = formeFleche();
  const halo = textureHalo();
  const fleches = [];

  for (const config of portes) {
    const place = placer(config, racine, camera);
    if (!place) continue;
    if (new URLSearchParams(location.search).has("fleches")) {
      const p = place.position.clone().project(camera);
      console.info(`Flèche ${config.objet ?? "demi-tour"} → ${config.vers} : ${place.sur ?? "sol"}, `
        + `position (${place.position.toArray().map((v) => v.toFixed(2))}), écran (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
    }

    const groupe = new THREE.Group();
    groupe.position.copy(place.position);
    if (config.decalage) groupe.position.add(new THREE.Vector3(...config.decalage));
    orienter(groupe, place.direction, place.normale);
    groupe.scale.setScalar(place.taille);

    const peinture = new THREE.MeshBasicMaterial({
      color: new THREE.Color(STYLE.couleur).multiplyScalar(STYLE.eclat),
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, // pas de scintillement avec le sol
    });
    const fleche = new THREE.Mesh(geometrie, peinture);

    const lueur = new THREE.Mesh(
      new THREE.PlaneGeometry(STYLE.tailleHalo, STYLE.tailleHalo),
      new THREE.MeshBasicMaterial({
        map: halo, color: STYLE.halo, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    lueur.position.z = -0.005;

    // Zone de clic plus large que la flèche, invisible
    const zone = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.9),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    );

    groupe.add(lueur, fleche, zone);
    // Mode réglage (?fleches) : flèches dessinées par-dessus tout, même cachées derrière un mur
    if (new URLSearchParams(location.search).has("fleches")) {
      peinture.depthTest = false;
      fleche.renderOrder = 999;
    }
    scene.add(groupe);

    // Lien de la page correspondant (pour le cacher et récupérer son texte)
    const lien = [...document.querySelectorAll("a.porte")]
      .find((a) => a.getAttribute("href") === config.vers);
    if (lien) {
      lien.dataset.fleche = "";
      // Porte verrouillée : le bouton clavier est bloqué comme la flèche
      lien.addEventListener("click", (e) => {
        if (!fermee(config)) return;
        e.preventDefault();
        e.stopPropagation(); // pas de passage (js/commun/chargement.js)
      });
    }

    fleches.push({
      config, zone, peinture, lueur, niveau: 0,
      porte: preparerPorte(racine, config.objet),
      url: new URL(config.vers, location.href).href,
      // Nom affiché au survol : celui de la salle de destination (js/commun/salles.js)
      nom: config.nom ?? SALLES.find((salle) => `${salle.id}.html` === config.vers)?.nom ?? lien?.textContent.trim() ?? config.vers,
    });
  }
  if (!fleches.length) return null;
  document.body.classList.add("fleches-actives");

  // ---------- Survol et clic ----------

  const rayon = new THREE.Raycaster();
  const souris = new THREE.Vector2();
  let survolee = null;
  const toutAllumer = new URLSearchParams(location.search).has("fleches");

  function chercher(e) {
    const r = toile.getBoundingClientRect();
    souris.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayon.setFromCamera(souris, camera);
    const touche = rayon.intersectObjects(fleches.map((f) => f.zone), false)[0];
    if (touche) return fleches.find((f) => f.zone === touche.object);
    // Sinon, la porte elle-même (si rien ne la cache)
    const premier = rayon.intersectObject(racine, true).find((t) => t.object.visible);
    return premier ? fleches.find((f) => f.porte.meshes.has(premier.object)) ?? null : null;
  }

  // Étiquette avec le nom de la salle, qui suit le curseur (style dans css/salle.css)
  const bulle = document.createElement("div");
  bulle.className = "fleche-bulle";
  bulle.setAttribute("aria-hidden", "true");
  document.body.append(bulle);

  toile.addEventListener("pointermove", (e) => {
    survolee = chercher(e);
    toile.style.cursor = survolee ? "pointer" : "";
    if (survolee) {
      bulle.textContent = survolee.nom;
      bulle.style.left = `${e.clientX}px`;
      bulle.style.top = `${e.clientY}px`;
    }
    bulle.classList.toggle("visible", !!survolee);
  });
  toile.addEventListener("pointerleave", () => {
    survolee = null;
    toile.style.cursor = "";
    bulle.classList.remove("visible");
  });
  toile.addEventListener("click", (e) => {
    const f = chercher(e);
    if (!f) return;
    e.preventDefault(); // clic pris : n'allume pas la lampe torche (js/commun/lampe-torche.js)
    if (fermee(f.config)) return;
    allerVers(f.url, { passage: true }); // bruit de porte + pas (js/commun/chargement.js)
  });

  // ---------- Animation du halo ----------

  const couleurHalo = new THREE.Color(STYLE.halo);
  const couleurBase = new THREE.Color(STYLE.couleur).multiplyScalar(STYLE.eclat);
  const couleurSurvol = new THREE.Color(STYLE.couleurSurvol).multiplyScalar(STYLE.eclatSurvol);
  let avant = performance.now() / 1000;

  // Appelée à chaque image (t en secondes) ; renvoie vrai s'il faut redessiner
  return function animer(t) {
    const dt = Math.min(0.1, t - avant);
    avant = t;
    let change = false;
    const reduits = parametres().mouvementsReduits;
    // Halo au repos : respire lentement (fixe en mouvements réduits)
    const repos = STYLE.repos * (reduits ? 0.75 : 0.5 + 0.5 * Math.sin(t * STYLE.vitesseRepos));
    for (const f of fleches) {
      const but = f === survolee || toutAllumer ? 1 : 0;
      f.niveau += (but - f.niveau) * Math.min(1, dt * STYLE.vitesse);
      // Au survol, le halo « respire » aussi, plus vite (sauf en mouvements réduits)
      const pulsation = reduits ? 1 : 0.85 + 0.15 * Math.sin(t * 5);
      f.lueur.material.opacity = f.niveau * STYLE.forceHalo * pulsation + (1 - f.niveau) * repos;
      // Lueur de la porte : suit le halo de sa flèche
      const lueurPorte = f.niveau * STYLE.lueurPorteSurvol + (1 - f.niveau) * STYLE.lueurPorte * (repos / (STYLE.repos || 1));
      for (const m of f.porte.materiaux) {
        m.emissive.copy(couleurHalo);
        m.emissiveIntensity = lueurPorte;
      }
      f.peinture.color.copy(couleurBase).lerp(couleurSurvol, f.niveau);
      change = true;
    }
    return change;
  };
}
