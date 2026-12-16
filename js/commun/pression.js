// Jauge de pression de la coque, sur la droite de l'écran de chaque salle.
//
// Le K-850 coule : à chaque seconde de jeu, il descend un peu plus et la pression de l'eau
// sur la coque monte. Quand la jauge est pleine, la coque implose et la partie est perdue.
// Réparer la fuite d'air de la soute (énigme "fuite-soute", js/salles/soute.js) rend du temps :
// ajouterTemps(secondes).
//
// Le temps n'avance que quand une salle est affichée : pas pendant l'accueil ni l'intro,
// ni quand l'onglet est caché. Il est sauvegardé dans l'état du jeu (pression.ecoule,
// voir js/commun/etat.js) : il continue d'une salle à l'autre.
//
// Animations : GSAP (remplissage de la jauge, secousses de l'implosion).
// Test rapide : ajouter ?pression=0.95 à l'adresse d'une salle pour partir de 95 %.
import { gsap } from "gsap";
import { lireEtat, sauvegarderEtat } from "./etat.js";
import { parametres } from "./parametres.js";
import { afficherMessage } from "./message.js";
import { fermerEnigme } from "./enigmes.js";
import { effet, arreterAmbiancesContinues } from "./son.js";

// ===== RÉGLAGES =====
export const PRESSION = {
  duree: 7 * 60,               // secondes de jeu avant l'implosion (sans la fuite réparée : 7 min)
  profondeurDepart: 80,        // mètres, au début de la partie
  profondeurEcrasement: 310,   // mètres : la coque cède
  danger: 0.75,                // au-delà, la jauge passe au rouge et clignote
  // Ce que dit Geoffrey quand la jauge passe un seuil (une seule fois par partie)
  alertes: [
    [0.5, "La coque grince… On continue de couler."],
    [0.75, "Les rivets claquent. Il faut se dépêcher."],
    [0.9, "La coque ne tiendra plus longtemps !"],
  ],
};
const SON_IMPLOSION = new URL("../../sons/effets/porte-metal.mp3", import.meta.url).href;
// ====================

const reduit = () => parametres().mouvementsReduits;

// ---------- Temps de jeu ----------

let ecoule = lireEtat().pression.ecoule;
{
  // Raccourci de test : ?pression=0.95
  const test = Number(new URLSearchParams(location.search).get("pression"));
  if (test > 0) ecoule = test * dureeTotale();
}

function dureeTotale() {
  return PRESSION.duree + lireEtat().pression.bonus;
}

// Niveau de la jauge : 0 = début de la partie, 1 = implosion
export function niveau() {
  return Math.min(1, ecoule / dureeTotale());
}

// Secondes restantes avant l'implosion
export function tempsRestant() {
  return Math.max(0, dureeTotale() - ecoule);
}

// Temps gagné (fuite réparée…) : la jauge redescend
export function ajouterTemps(secondes) {
  const etat = lireEtat();
  etat.pression.bonus += secondes;
  sauvegarderEtat(etat);
  afficher({ bonus: secondes });
}

// Sauvegarde du temps écoulé (relit l'état pour ne rien écraser d'autre)
function sauvegarder() {
  const etat = lireEtat();
  etat.pression.ecoule = ecoule;
  sauvegarderEtat(etat);
}

// ---------- Jauge à l'écran ----------

const jauge = document.createElement("aside");
jauge.className = "jauge-pression";
jauge.setAttribute("aria-label", "Pression de l'eau sur la coque");
jauge.innerHTML = `
  <span class="jauge-titre" aria-hidden="true">Pression</span>
  <div class="jauge-tube" role="meter" aria-valuemin="0" aria-valuemax="100" aria-label="Pression sur la coque">
    <div class="jauge-remplissage"></div>
    <div class="jauge-graduations"></div>
  </div>
  <span class="jauge-profondeur"></span>
  <span class="jauge-bar"></span>
  <span class="jauge-bonus" aria-hidden="true"></span>`;
document.body.append(jauge);

const tube = jauge.querySelector(".jauge-tube");
const remplissage = jauge.querySelector(".jauge-remplissage");
const texteProfondeur = jauge.querySelector(".jauge-profondeur");
const texteBar = jauge.querySelector(".jauge-bar");
const texteBonus = jauge.querySelector(".jauge-bonus");

const profondeur = (n) => PRESSION.profondeurDepart + (PRESSION.profondeurEcrasement - PRESSION.profondeurDepart) * n;

function afficher({ bonus = 0 } = {}) {
  const n = niveau();
  const metres = profondeur(n);
  // 1 bar de plus tous les 10 m d'eau, plus l'air au-dessus de la mer
  const bar = 1 + metres / 10;
  texteProfondeur.textContent = `−${Math.round(metres)} m`;
  texteBar.textContent = `${bar.toFixed(1).replace(".", ",")} bar`;
  tube.setAttribute("aria-valuenow", Math.round(n * 100));
  tube.setAttribute("aria-valuetext", `${Math.round(metres)} mètres, ${Math.round(n * 100)} %`);
  jauge.classList.toggle("danger", n >= PRESSION.danger);

  // La jauge glisse vers son niveau ; quand on gagne du temps, elle redescend lentement
  gsap.to(remplissage, {
    "--niveau": n,
    duration: reduit() ? 0 : bonus ? 2.5 : 0.9,
    ease: bonus ? "power2.inOut" : "none",
    overwrite: true,
  });
  if (bonus) {
    texteBonus.textContent = `+${Math.round(bonus / 60)} min`;
    gsap.fromTo(texteBonus, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: reduit() ? 0.01 : 3, delay: 1, ease: "power1.in" });
  }
}

// ---------- Alertes ----------

function verifierAlertes() {
  const etat = lireEtat();
  for (const [seuil, texte] of PRESSION.alertes) {
    if (niveau() >= seuil && !etat.pression.alertes.includes(seuil)) {
      etat.pression.alertes.push(seuil);
      sauvegarderEtat(etat);
      afficherMessage(texte);
      if (!reduit()) gsap.fromTo(".salle", { x: -6 }, { x: 0, duration: 0.6, ease: "elastic.out(1, 0.2)" });
      return;
    }
  }
}

// ---------- Implosion ----------

let finie = Boolean(lireEtat().fin);

function ecranImplosion() {
  const fin = document.createElement("section");
  fin.className = "fin-jeu fin-implosion";
  fin.setAttribute("role", "dialog");
  fin.setAttribute("aria-labelledby", "titre-implosion");
  fin.innerHTML = `
    <h2 id="titre-implosion">La coque a cédé.</h2>
    <p>À ${PRESSION.profondeurEcrasement} mètres, l'eau a écrasé le K-850 en une fraction de seconde.
       Personne à bord n'a eu le temps de comprendre.</p>
    <button type="button" class="porte">Recommencer</button>`;
  // Recommencer : la page d'accueil (qui contient le jeu) est rechargée
  fin.querySelector("button").addEventListener("click", () => {
    window.top.location.href = new URL("../index.html", location.href).href;
  });
  document.body.append(fin);
  return fin;
}

function imploser() {
  finie = true;
  const etat = lireEtat();
  etat.fin = "implosion";
  etat.pression.ecoule = ecoule;
  sauvegarderEtat(etat);
  fermerEnigme();

  const flash = document.createElement("div");
  flash.className = "implosion-flash";
  document.body.append(flash);
  const fin = ecranImplosion();
  effet(SON_IMPLOSION, { volume: 1 });

  const tl = gsap.timeline({ onComplete: () => fin.querySelector("button").focus() });
  if (!reduit()) {
    // La salle tremble de plus en plus fort, puis tout devient blanc
    tl.to(".salle", { x: "random(-18, 18)", y: "random(-12, 12)", duration: 0.04, repeat: 30, repeatRefresh: true, ease: "none" })
      .to(".salle", { scale: 0.92, filter: "brightness(2.5)", duration: 0.25, ease: "power4.in" }, "-=0.3");
  }
  tl.to(flash, { autoAlpha: 1, duration: 0.08 })
    .add(() => arreterAmbiancesContinues())
    .to(fin, { autoAlpha: 1, duration: 0.01 })
    .to(flash, { autoAlpha: 0, duration: 1.5 });
}

// Partie déjà perdue (page rechargée) : on montre directement l'écran de fin
if (lireEtat().fin === "implosion") gsap.set(ecranImplosion(), { autoAlpha: 1 });

// ---------- Horloge ----------

const PAS = 0.25; // secondes entre deux mises à jour
let depuisSauvegarde = 0;
let precedent = performance.now();

setInterval(() => {
  const maintenant = performance.now();
  const dt = Math.min(1, (maintenant - precedent) / 1000);
  precedent = maintenant;
  if (finie || document.hidden) return;
  if (lireEtat().fin) { finie = true; return; } // capsule larguée (js/salles/capsules.js)

  ecoule += dt;
  depuisSauvegarde += dt;
  if (depuisSauvegarde >= 1) {
    depuisSauvegarde = 0;
    sauvegarder();
    afficher();
    verifierAlertes();
  }
  if (niveau() >= 1) imploser();
}, PAS * 1000);

addEventListener("pagehide", () => { if (!finie) sauvegarder(); });
afficher();
