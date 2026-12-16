// Objets de la scène 3D sur lesquels on peut cliquer (panneau, radio, casier…).
// Au repos : l'objet luit doucement (il « respire ») pour montrer qu'on peut interagir avec.
// Au survol : l'objet s'éclaire, le curseur devient une main et son nom s'affiche ;
// au clic : son action (en général ouvrir une énigme, voir js/commun/enigmes.js).
//
// Les objets sont décrits dans js/salles/<salle>.js, réglage `objets` de la scène :
//   objets: [
//     { objet: "S2_poste_radio", nom: "Poste radio", action: () => ouvrirEnigme("radio-poste-central") },
//     { objet: ["S4_collecteur", "S4_vanne*"], nom: "Collecteur", action: … },
//   ]
// objet      : nom de l'objet (ou du groupe) dans Blender, ou liste de noms ;
//              un nom finissant par * prend tous les objets qui commencent ainsi
// nom        : texte affiché au survol (et sur le bouton clavier)
// action     : fonction appelée au clic
// zone       : (facultatif) "boite" = cliquable sur toute la boîte qui entoure l'objet
//              (pratique pour un schéma peint en traits fins sur un mur)
// disponible : (facultatif) fonction ; si elle renvoie faux, l'objet n'est pas cliquable.
//              Quand elle change, envoyer document.dispatchEvent(new Event("objets-change")).
//
// Pour le clavier, chaque objet a aussi un bouton caché, qui apparaît quand on l'atteint avec Tab
// (comme les portes).
import * as THREE from "three";
import { parametres } from "./parametres.js";

// ===== RÉGLAGES =====
const STYLE = {
  lueur: "#ffd27a",  // couleur dont l'objet s'éclaire au survol
  forceLueur: 0.35,  // intensité de cet éclairage (la scène est très sombre)
  repos: 0.12,       // lueur au repos, quand l'objet n'est pas survolé (0 = aucune)
  vitesseRepos: 2.2, // vitesse de la « respiration » de la lueur au repos
  tolerance: 0.12,   // en mètres : un objet juste derrière la surface touchée compte quand même
};
// ====================

// Tous les objets de Blender qui correspondent à un nom (exact, ou début si le nom finit par *)
function trouver(racine, noms) {
  const trouves = [];
  for (const nom of [].concat(noms)) {
    if (nom.endsWith("*")) {
      const debut = nom.slice(0, -1);
      racine.traverse((o) => { if (o.name.startsWith(debut) && !trouves.some((t) => isAncetre(t, o))) trouves.push(o); });
    } else {
      const o = racine.getObjectByName(nom);
      if (o) trouves.push(o);
      else console.warn(`Objet cliquable « ${nom} » introuvable dans le modèle`);
    }
  }
  return trouves;
}

function isAncetre(parent, enfant) {
  for (let o = enfant.parent; o; o = o.parent) if (o === parent) return true;
  return false;
}

export function ajouterObjets({ racine, camera, toile, objets }) {
  if (!objets?.length) return null;

  const cibles = [];
  for (const config of objets) {
    const racines = trouver(racine, config.objet);
    if (!racines.length) continue;
    const meshes = [];
    racines.forEach((r) => r.traverse((o) => { if (o.isMesh) meshes.push(o); }));
    // Matériaux copiés pour pouvoir éclairer cet objet seul au survol
    // (les matériaux déjà lumineux, comme les ampoules qui clignotent, sont laissés tels quels)
    const materiaux = [];
    for (const mesh of meshes) {
      if (Array.isArray(mesh.material)) continue;
      const m = mesh.material;
      if (!m?.isMeshStandardMaterial || m.emissive.getHex() !== 0) continue;
      mesh.material = m.clone();
      materiaux.push(mesh.material);
    }
    const boite = new THREE.Box3();
    racines.forEach((r) => boite.expandByObject(r));
    cibles.push({ config, meshes: new Set(meshes), materiaux, boite, niveau: 0 });
  }
  if (!cibles.length) return null;

  // Mode réglage : ajouter ?objets à l'adresse de la page affiche dans la console
  // où se trouve chaque objet cliquable à l'écran (-1 à 1 ; hors de cet intervalle = hors champ)
  if (new URLSearchParams(location.search).has("objets")) {
    for (const c of cibles) {
      const p = c.boite.getCenter(new THREE.Vector3()).project(camera);
      console.info(`Objet cliquable « ${c.config.nom} » : écran (${p.x.toFixed(2)}, ${p.y.toFixed(2)})${p.z > 1 ? ", derrière la caméra" : ""}`);
    }
  }

  const disponible = (c) => c.config.disponible?.() ?? true;
  const nomDe = (c) => (typeof c.config.nom === "function" ? c.config.nom() : c.config.nom);

  // ---------- Survol et clic ----------

  const rayon = new THREE.Raycaster();
  const souris = new THREE.Vector2();

  function chercher(e) {
    const r = toile.getBoundingClientRect();
    souris.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayon.setFromCamera(souris, camera);
    // Test rapide sur les boîtes : on ne lance le vrai rayon que si un objet est sous la souris
    const candidates = cibles.filter((c) => disponible(c) && rayon.ray.intersectsBox(c.boite));
    if (!candidates.length) return null;
    // Objets touchés dans toute la scène : un objet caché derrière un autre n'est pas pris.
    // Petite tolérance : un schéma peint ou une plaque collés contre une cloison restent cliquables.
    const touches = rayon.intersectObject(racine, true).filter((t) => t.object.visible);
    if (!touches.length) return null;
    const premier = touches[0].distance;
    for (const t of touches) {
      if (t.distance - premier > STYLE.tolerance) break;
      const c = candidates.find((cible) => cible.meshes.has(t.object));
      if (c) return c;
    }
    // Objets « zone: "boite" » : cliquables sur toute leur boîte, si rien ne la cache
    for (const c of candidates) {
      if (c.config.zone !== "boite") continue;
      const entree = rayon.ray.intersectBox(c.boite, new THREE.Vector3());
      if (entree && premier >= rayon.ray.origin.distanceTo(entree) - STYLE.tolerance) return c;
    }
    return null;
  }

  const bulle = document.createElement("div");
  bulle.className = "fleche-bulle"; // même étiquette que les flèches des portes
  bulle.setAttribute("aria-hidden", "true");
  document.body.append(bulle);

  let survole = null;
  toile.addEventListener("pointermove", (e) => {
    const avant = survole;
    survole = chercher(e);
    // Le curseur peut aussi être réglé par les flèches des portes : on ne touche qu'au nôtre
    if (survole) toile.style.cursor = "pointer";
    else if (avant) toile.style.cursor = "";
    if (survole) {
      bulle.textContent = nomDe(survole);
      bulle.style.left = `${e.clientX}px`;
      bulle.style.top = `${e.clientY}px`;
    }
    bulle.classList.toggle("visible", !!survole);
  });
  toile.addEventListener("pointerleave", () => {
    survole = null;
    bulle.classList.remove("visible");
  });
  toile.addEventListener("click", (e) => {
    if (e.defaultPrevented) return; // clic déjà pris par une flèche
    const c = chercher(e);
    if (!c) return;
    e.preventDefault(); // n'allume pas la lampe torche (js/commun/lampe-torche.js)
    survole = null;
    bulle.classList.remove("visible");
    c.config.action?.();
  });

  // ---------- Boutons pour le clavier ----------

  const nav = document.querySelector("nav.portes");
  if (nav) {
    for (const c of cibles) {
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "porte";
      bouton.dataset.fleche = ""; // caché tant qu'il n'a pas le focus (css/salle.css)
      bouton.textContent = nomDe(c);
      bouton.addEventListener("click", () => { if (disponible(c)) c.config.action?.(); });
      nav.append(bouton);
      c.bouton = bouton;
    }
  }
  // Bouton clavier caché tant que l'objet n'est pas disponible
  // (la disponibilité est gardée en mémoire pour la lueur au repos, recalculée à chaque "objets-change")
  const majBoutons = () => cibles.forEach((c) => {
    c.dispo = disponible(c);
    if (c.bouton) c.bouton.hidden = !c.dispo;
  });
  majBoutons();
  document.addEventListener("objets-change", majBoutons);

  // ---------- Animation de la lueur ----------

  const couleur = new THREE.Color(STYLE.lueur);
  let avant = performance.now() / 1000;

  // Appelée à chaque image (t en secondes) ; renvoie vrai s'il faut redessiner
  return function animer(t) {
    const dt = Math.min(0.1, t - avant);
    avant = t;
    // Lueur au repos : respire doucement (fixe en mouvements réduits)
    const respiration = parametres().mouvementsReduits ? 0.75 : 0.5 + 0.5 * Math.sin(t * STYLE.vitesseRepos);
    let change = false;
    for (const c of cibles) {
      const but = c === survole ? 1 : 0;
      c.niveau += (but - c.niveau) * Math.min(1, dt * 10);
      if (Math.abs(but - c.niveau) < 0.001) c.niveau = but;
      const repos = c.dispo ? STYLE.repos * respiration : 0;
      const force = c.niveau * STYLE.forceLueur + (1 - c.niveau) * repos;
      if (Math.abs(force - (c.force ?? -1)) < 0.0005) continue;
      c.force = force;
      for (const m of c.materiaux) {
        m.emissive.copy(couleur);
        m.emissiveIntensity = force;
      }
      change = true;
    }
    return change;
  };
}
