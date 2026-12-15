// Bouton ⚙ et panneau « Paramètres », sur toutes les pages du jeu (accueil, intro, salles).
// Il suffit d'importer ce fichier : import "./panneau-parametres.js";
// - Si la page a déjà un bouton #btn-parametres (accueil), il est utilisé ;
//   sinon un bouton est ajouté en haut à droite de l'écran.
// - Les choix sont enregistrés tout de suite (js/commun/parametres.js) et valent pour
//   toutes les pages ; la page en cours les applique aussitôt (évènement "parametres-change").
// Styles : css/commun.css (« Bouton et panneau Paramètres »).
import { parametres, changerParametre } from "./parametres.js";

// Icône Pixelarticons « settings-cog » (licence MIT)
const ICONE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h3v-2h4v4h2v-4h4v2h-2v4H9v-4H7v2H2v-5h2v3Zm18 2h-5v-2h3v-3h2v5ZM6 11H2v2h4v4H4v-2H0V9h4V7h2v4Zm14-2h4v6h-4v2h-2v-4h4v-2h-4V7h2v2Zm-6 7h-4v-2h4v2Zm-4-2H8v-4h2v4Zm6 0h-2v-4h2v4Zm-2-4h-4V8h4v2ZM7 4H4v3H2V2h5v2Zm8 0h2V2h5v5h-2V4h-3v2h-4V2h-2v4H7V4h2V0h6v4Z"/></svg>`;

const PANNEAU = `
  <form method="dialog">
    <h2 id="titre-parametres">Paramètres</h2>

    <label class="reglage">
      <span class="reglage-texte">
        <strong>Mouvements réduits</strong>
        <small>Pas de lumières qui clignotent ni de caméra qui bouge toute seule.</small>
      </span>
      <input type="checkbox" class="interrupteur" name="mouvementsReduits">
    </label>

    <fieldset class="reglage">
      <legend class="reglage-texte">
        <strong>Qualité graphique</strong>
        <small>Basse : pour les ordinateurs et téléphones peu puissants.</small>
      </legend>
      <div class="choix">
        <label><input type="radio" name="qualite" value="basse"><span>Basse</span></label>
        <label><input type="radio" name="qualite" value="elevee"><span>Élevée</span></label>
      </div>
    </fieldset>

    <button class="parametres-fermer" value="fermer">Fermer</button>
  </form>`;

// ---------- Bouton ----------

let bouton = document.getElementById("btn-parametres");
if (!bouton) {
  const hud = document.createElement("nav");
  hud.className = "hud-jeu";
  hud.setAttribute("aria-label", "Options");
  hud.innerHTML = `<button id="btn-parametres" class="icone" aria-label="Paramètres">${ICONE}</button>`;
  document.body.append(hud);
  bouton = hud.firstElementChild;
}

// ---------- Panneau ----------

const panneau = document.createElement("dialog");
panneau.id = "panneau-parametres";
panneau.setAttribute("aria-labelledby", "titre-parametres");
panneau.innerHTML = PANNEAU;
document.body.append(panneau);
const formulaire = panneau.querySelector("form");

function remplir() {
  const { mouvementsReduits, qualite } = parametres();
  formulaire.elements.mouvementsReduits.checked = mouvementsReduits;
  formulaire.elements.qualite.value = qualite;
}

bouton.addEventListener("click", (e) => {
  e.stopPropagation(); // un clic sur le bouton n'allume pas la lampe torche, etc.
  remplir();
  panneau.showModal();
});
formulaire.elements.mouvementsReduits.addEventListener("change", (e) => {
  changerParametre("mouvementsReduits", e.target.checked);
});
for (const choix of formulaire.elements.qualite) {
  choix.addEventListener("change", (e) => changerParametre("qualite", e.target.value));
}
// Clic sur le fond sombre autour du panneau : on le ferme
panneau.addEventListener("click", (e) => {
  if (e.target === panneau) panneau.close();
});
