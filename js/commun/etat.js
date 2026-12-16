// État du jeu partagé entre toutes les pages (une page par salle),
// sauvegardé dans le localStorage du navigateur.
//
//   salle            : dernière salle visitée
//   inventaire       : objets ramassés, ex. ["cric"]
//   objetsUtilises   : objets déjà utilisés, ex. ["cric"] une fois la poutre soulevée
//   sallesDebloquees : réservé (portes ouvertes à la main)
//   portesFermees    : portes fermées depuis le panneau de commande des portes (salle des commandes),
//                      verrouillées jusqu'à ce qu'on les rouvre (voir js/commun/portes-etanches.js)
//   evenements       : choses déjà arrivées, ex. ["alerte-inondation"] (porte des commandes essayée)
//   enigmes          : énigmes réussies, par identifiant (voir js/commun/enigmes.js),
//                      avec ce que l'interface a renvoyé, ex. { "radio-poste-central": { code: "418" } }
//   pression         : jauge de pression de la coque (voir js/commun/pression.js) :
//                      ecoule = secondes de jeu écoulées, bonus = secondes gagnées (fuite réparée…),
//                      alertes = seuils d'alerte déjà annoncés
//   quetesVues       : objectifs déjà annoncés au joueur (voir js/commun/quetes.js)
//   fin              : null pendant la partie, puis "sauve" (capsule larguée) ou "implosion"

const CLE = "sous-pression";

const ETAT_INITIAL = {
  salle: "accueil",
  inventaire: [],
  objetsUtilises: [],
  sallesDebloquees: [],
  portesFermees: [],
  evenements: [],
  enigmes: {},
  pression: { ecoule: 0, bonus: 0, alertes: [] },
  quetesVues: [],
  fin: null,
};

export function lireEtat() {
  const sauve = JSON.parse(localStorage.getItem(CLE) || "null");
  // Partie commencée avant l'ajout d'une clé : on complète avec les valeurs de départ
  return { ...structuredClone(ETAT_INITIAL), ...sauve };
}

// Chaque sauvegarde prévient la page (évènement "etat-change") : la liste des objectifs se met à jour
export function sauvegarderEtat(etat) {
  localStorage.setItem(CLE, JSON.stringify(etat));
  dispatchEvent(new Event("etat-change"));
}

export function reinitialiserEtat() {
  localStorage.removeItem(CLE);
}

// Raccourcis
export const enigmeReussie = (id) => Boolean(lireEtat().enigmes[id]);
export const possede = (objet) => lireEtat().inventaire.includes(objet);
export const estUtilise = (objet) => lireEtat().objetsUtilises.includes(objet);

export const estArrive = (evenement) => lireEtat().evenements.includes(evenement);

export function noterEvenement(evenement) {
  const etat = lireEtat();
  if (!etat.evenements.includes(evenement)) etat.evenements.push(evenement);
  sauvegarderEtat(etat);
}

export function utiliserObjet(objet) {
  const etat = lireEtat();
  if (!etat.objetsUtilises.includes(objet)) etat.objetsUtilises.push(objet);
  sauvegarderEtat(etat);
}
