// Court message en bas de l'écran (porte verrouillée, objet trouvé…), qui s'efface tout seul.
// Utilisation : afficherMessage("La porte ne bouge pas.");   (style : .message-jeu dans css/salle.css)

const DUREE_PAR_DEFAUT = 4.5; // secondes à l'écran

// Créé dès le chargement : les lecteurs d'écran annoncent alors bien chaque nouveau texte
const zone = document.createElement("p");
zone.className = "message-jeu";
zone.setAttribute("role", "status");
document.body.append(zone);

let minuteur;
export function afficherMessage(texte, duree = DUREE_PAR_DEFAUT) {
  zone.textContent = texte;
  zone.classList.add("visible");
  clearTimeout(minuteur);
  minuteur = setTimeout(() => zone.classList.remove("visible"), duree * 1000);
}
