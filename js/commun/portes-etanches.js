// Portes étanches commandées à distance depuis le panneau de la salle des commandes
// (interface enigmes/interface-panneau-portes.html, branchée dans js/salles/commande.js).
//
// Une porte fermée depuis le panneau est vraiment verrouillée : sa flèche (et son bouton clavier)
// refuse le passage, dans les deux sens, jusqu'à ce qu'on la rouvre depuis le panneau.
// Le verrou est appliqué automatiquement par js/commun/fleches-portes.js.
import { lireEtat, sauvegarderEtat } from "./etat.js";

// Salle (nom de la page dans salles/) → clé de sa porte sur le panneau.
// Le compartiment 6 (salle inondée) n'a pas de page : seule sa clé "comp6" existe.
const PORTE_DE_LA_SALLE = {
  "commande": "commandes",
  "poste-central": "poste-central",
  "batteries": "batteries",
  "machines": "machines",
  "salle-vide": "comp7",
  "capsules": "capsules",
  "soute": "sas",
};

export const MESSAGE_PORTE_FERMEE =
  "La porte est verrouillée. Elle a été fermée depuis le panneau de commande des portes.";

export function portesFermees() {
  return lireEtat().portesFermees;
}

export function porteFermee(cle) {
  return portesFermees().includes(cle);
}

export function enregistrerPortesFermees(liste) {
  const etat = lireEtat();
  etat.portesFermees = [...liste];
  sauvegarderEtat(etat);
}

// Nom de page sans dossier ni extension : "…/salles/couloir-2.html" → "couloir-2"
const nomPage = (adresse) => new URL(adresse, location.href).pathname.split("/").pop().replace(/\.html$/, "");

// Clé de la porte entre la page actuelle et `vers` (celle de la salle qui n'est pas le couloir)
export function clePorte(vers) {
  return PORTE_DE_LA_SALLE[nomPage(vers)] ?? PORTE_DE_LA_SALLE[nomPage(location.href)] ?? null;
}

// Pour fleches-portes.js : message si la porte vers `vers` est fermée depuis le panneau, sinon false
export function verrouPanneau(vers) {
  const cle = clePorte(vers);
  return cle && porteFermee(cle) ? MESSAGE_PORTE_FERMEE : false;
}
