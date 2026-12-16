// Objectifs du joueur, en haut à droite de chaque salle (sous les boutons son et ⚙).
//
// Les objectifs apparaissent au fur et à mesure : chacun attend que ceux de sa liste `apres`
// soient faits. Un objectif fait est barré quelques secondes, puis disparaît.
// Tout est calculé depuis l'état du jeu (js/commun/etat.js) : la liste se met à jour seule
// à chaque sauvegarde (évènement "etat-change"), sans rien appeler depuis les salles.
//
// Pour chaque objectif :
//   id         : identifiant (retenu dans etat.quetesVues une fois annoncé)
//   titre      : ce qu'il faut faire
//   aide       : où et comment, en une phrase
//   apres      : objectifs à finir avant qu'il apparaisse (facultatif)
//   visible    : condition en plus pour qu'il apparaisse (facultatif), reçoit l'état
//   faite      : condition de réussite, reçoit l'état
//   secondaire : objectif facultatif (affiché à part, en dessous)
//
// Animations : GSAP.
import { gsap } from "gsap";
import { lireEtat, sauvegarderEtat } from "./etat.js";
import { parametres } from "./parametres.js";

// ===== OBJECTIFS =====
export const QUETES = [
  {
    id: "isoler",
    titre: "Fermer à distance les dortoirs inondés",
    aide: "Salle des commandes : le panneau de commande des portes.",
    faite: (e) => e.portesFermees.includes("comp6") || Boolean(e.enigmes["porte-etanche"]),
  },
  {
    id: "couloir",
    titre: "Vider le couloir",
    aide: "Salle des commandes : les vannes de purge, près de la porte étanche.",
    apres: ["isoler"],
    faite: (e) => Boolean(e.enigmes["porte-etanche"]),
  },
  {
    id: "radio",
    titre: "Capter le signal d'urgence",
    aide: "Salle des radios : la radio. Retiens bien le message.",
    apres: ["couloir"],
    faite: (e) => Boolean(e.enigmes["radio-poste-central"]),
  },
  {
    id: "courant",
    titre: "Rétablir le courant",
    aide: "Salle des batteries : le tableau des batteries.",
    apres: ["couloir"],
    faite: (e) => Boolean(e.enigmes.batteries),
  },
  {
    id: "casier",
    titre: "Ouvrir le casier du chef mécanicien",
    aide: "Salle des machines. Son code : l'heure de l'impact.",
    apres: ["couloir"],
    faite: (e) => Boolean(e.enigmes["casier-chef"]),
  },
  {
    id: "pompes",
    titre: "Vider la salle des capsules",
    aide: "Salle des machines : le collecteur des pompes. Il faut du courant.",
    apres: ["courant"],
    faite: (e) => Boolean(e.enigmes["pompes-collecteur"]),
  },
  {
    id: "poutre",
    titre: "Dégager la porte des capsules",
    aide: "Couloir, côté proue : une poutre bloque la porte. Il faut de quoi la soulever.",
    apres: ["casier"],
    faite: (e) => e.objetsUtilises.includes("cric"),
  },
  {
    id: "largage",
    titre: "Larguer une capsule de sauvetage",
    aide: "Salle des capsules : le tableau de largage. Le code vient de la radio.",
    apres: ["poutre", "pompes", "radio"],
    faite: (e) => Boolean(e.enigmes["largage-capsule"]),
  },
  {
    id: "fuite",
    titre: "Colmater la fuite d'air",
    aide: "Soute : la conduite d'air fuit. La réparer laisse plus de temps avant l'implosion.",
    secondaire: true,
    // Dès qu'on est descendu dans la soute, ou à la première alerte de la jauge de pression
    visible: (e) => e.evenements.includes("soute-visitee") || e.pression.alertes.length > 0,
    faite: (e) => Boolean(e.enigmes["fuite-soute"]),
  },
];
const DUREE_BARREE = 3; // secondes pendant lesquelles un objectif fait reste affiché, barré
// ====================

const CLE_REPLIE = "sous-pression-quetes-repliees";
const reduit = () => parametres().mouvementsReduits;

// Objectifs à afficher : apparus (tous les `apres` faits, `visible` vrai) et pas encore faits
function aFaire(etat) {
  const faites = new Set(QUETES.filter((q) => q.faite(etat)).map((q) => q.id));
  return QUETES.filter((q) =>
    !faites.has(q.id)
    && (q.apres ?? []).every((id) => faites.has(id))
    && (q.visible?.(etat) ?? true));
}

// ---------- Panneau à l'écran ----------

const panneau = document.createElement("section");
panneau.className = "quetes";
panneau.setAttribute("aria-label", "Objectifs");
panneau.innerHTML = `
  <button type="button" class="quetes-titre" aria-expanded="true">
    Objectifs <span class="quetes-nombre"></span>
  </button>
  <ul class="quetes-liste" aria-live="polite"></ul>`;
document.body.append(panneau);

const bouton = panneau.querySelector(".quetes-titre");
const liste = panneau.querySelector(".quetes-liste");
const nombre = panneau.querySelector(".quetes-nombre");

// Replier / déplier (retenu d'une salle à l'autre)
function replier(replie) {
  panneau.classList.toggle("replie", replie);
  bouton.setAttribute("aria-expanded", String(!replie));
  localStorage.setItem(CLE_REPLIE, replie ? "1" : "");
}
bouton.addEventListener("click", () => replier(!panneau.classList.contains("replie")));
replier(localStorage.getItem(CLE_REPLIE) === "1");

function element(quete) {
  const li = document.createElement("li");
  li.className = "quete" + (quete.secondaire ? " quete-secondaire" : "");
  li.dataset.id = quete.id;
  li.innerHTML = `
    <span class="quete-titre">${quete.titre}</span>
    <span class="quete-aide">${quete.aide}</span>`;
  return li;
}

// ---------- Mise à jour ----------

let affichees = []; // ids affichés en ce moment

function mettreAJour() {
  const etat = lireEtat();
  const quetes = aFaire(etat);
  // Principaux d'abord, facultatifs ensuite
  quetes.sort((a, b) => Number(Boolean(a.secondaire)) - Number(Boolean(b.secondaire)));
  const ids = quetes.map((q) => q.id);
  if (ids.join() === affichees.join()) return;

  // Objectifs finis : barrés, puis ils s'effacent
  for (const id of affichees.filter((id) => !ids.includes(id))) {
    const li = liste.querySelector(`[data-id="${id}"]`);
    if (!li) continue;
    li.classList.add("quete-faite");
    gsap.to(li, {
      autoAlpha: 0, height: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0,
      delay: reduit() ? 1 : DUREE_BARREE, duration: reduit() ? 0 : 0.5, ease: "power1.in",
      onComplete: () => li.remove(),
    });
  }

  // Nouveaux objectifs : glissent depuis la droite (une seule fois par partie)
  const nouvelles = [];
  quetes.forEach((quete, i) => {
    let li = liste.querySelector(`[data-id="${quete.id}"]:not(.quete-faite)`);
    if (!li) {
      li = element(quete);
      if (!etat.quetesVues.includes(quete.id)) {
        nouvelles.push(quete.id);
        li.classList.add("quete-nouvelle");
        if (!reduit()) gsap.from(li, { x: 40, autoAlpha: 0, duration: 0.6, delay: 0.3 + i * 0.15, ease: "power2.out" });
        gsap.delayedCall(6, () => li.classList.remove("quete-nouvelle"));
      }
    }
    liste.append(li); // remet dans l'ordre (les finis restent en haut le temps de s'effacer)
  });

  affichees = ids;
  nombre.textContent = `(${quetes.length})`;
  panneau.hidden = quetes.length === 0 && !liste.children.length;

  if (nouvelles.length) {
    etat.quetesVues.push(...nouvelles);
    sauvegarderEtat(etat); // relance mettreAJour, qui ne trouvera plus rien de changé
    // Un objectif nouveau rouvre le panneau s'il était replié
    replier(false);
  }
}

addEventListener("etat-change", mettreAJour);
// Autre onglet / autre cadre (énigme) qui sauvegarde : l'évènement "storage" arrive ici
addEventListener("storage", mettreAJour);
mettreAJour();
