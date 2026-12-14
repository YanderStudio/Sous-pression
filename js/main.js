// État du jeu, sauvegardé dans le navigateur
const etat = JSON.parse(localStorage.getItem("sous-pression") || "null") ?? {
  salle: "accueil",
  inventaire: [],
  objetsUtilises: [],
};

function sauvegarder() {
  localStorage.setItem("sous-pression", JSON.stringify(etat));
}

document.getElementById("btn-entrer").addEventListener("click", () => {
  // Premier clic du joueur : c'est ici qu'on peut lancer le son d'ambiance
  console.log("La partie commence.");
});
