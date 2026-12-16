// Icônes en haut à droite (volume général, son et ⚙) et panneau « Paramètres », sur toutes
// les pages du jeu (accueil, intro, salles). Il suffit d'importer ce fichier :
//   import "./panneau-parametres.js";
// - Si la page a déjà ses icônes (accueil : .hud-accueil), elles sont utilisées ;
//   sinon elles sont ajoutées en haut à droite de l'écran (.hud-jeu).
// - Leur largeur est donnée au CSS (variable --largeur-hud sur <html>) pour placer
//   les autres boutons du haut à côté sans les chevaucher (ex. « Passer » de l'intro).
// - Les choix sont enregistrés tout de suite (js/commun/parametres.js) et valent pour
//   toutes les pages ; la page en cours les applique aussitôt (évènement "parametres-change").
// - Les volumes (général, alarmes, dialogues, effets sonores) sont gérés par js/commun/son.js.
// Styles : css/commun.css (« Bouton et panneau Paramètres »).
import { parametres, changerParametre } from "./parametres.js";
import { brancherBoutonSon, volumes, definirVolume, quandVolumeChange, sonActif, definirSon } from "./son.js";

// Icônes Pixelarticons (licence MIT) : settings-cog, volume-3, volume-x
const ICONE_SON_ACTIF = `<svg class="icone-son-actif" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 22H9v-2H7v-2h2V6H7V4h2V2h2v20Zm8 0h-6v-2h6v2Zm2-2h-2v-2h2v2ZM7 18H5v-2h2v2Zm10 0h-4v-2h4v2Zm6 0h-2V6h2v12ZM5 10H3v4h2v2H1V8h4v2Zm14 6h-2V8h2v8Zm-4-2h-2v-4h2v4ZM7 8H5V6h2v2Zm10 0h-4V6h4v2Zm4-2h-2V4h2v2Zm-2-2h-6V2h6v2Z"/></svg>`;
const ICONE_SON_COUPE = `<svg class="icone-son-coupe" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 22h-2v-2H9v-2h2V6H9V4h2V2h2v20Zm-4-4H7v-2h2v2Zm-2-8H5v4h2v2H3V8h4v2Zm10.001 5.224h-2v-2H17v-2h-1.999v-2h2v2H19v2h-1.999v2Zm3.999 0h-2v-2h2v2Zm0-4h-2v-2h2v2ZM9 8H7V6h2v2Z"/></svg>`;
const ICONE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h3v-2h4v4h2v-4h4v2h-2v4H9v-4H7v2H2v-5h2v3Zm18 2h-5v-2h3v-3h2v5ZM6 11H2v2h4v4H4v-2H0V9h4V7h2v4Zm14-2h4v6h-4v2h-2v-4h4v-2h-4V7h2v2Zm-6 7h-4v-2h4v2Zm-4-2H8v-4h2v4Zm6 0h-2v-4h2v4Zm-2-4h-4V8h4v2ZM7 4H4v3H2V2h5v2Zm8 0h2V2h5v5h-2V4h-3v2h-4V2h-2v4H7V4h2V0h6v4Z"/></svg>`;

const PANNEAU = `
  <form method="dialog">
    <h2 id="titre-parametres">Paramètres</h2>

    <label class="reglage">
      <span class="reglage-texte">
        <strong>Mouvements réduits</strong>
        <small>Pas de clignotement ni de mouvement de caméra.</small>
      </span>
      <input type="checkbox" class="interrupteur" name="mouvementsReduits">
    </label>

    <fieldset class="reglage">
      <legend class="reglage-texte">
        <strong>Volume</strong>
        <small>Le volume général se règle à côté du bouton son.</small>
      </legend>
      <label class="volume-ligne"><span>Alarmes</span><input type="range" class="curseur-volume" name="alarmes" min="0" max="100" step="5"><output></output></label>
      <label class="volume-ligne"><span>Dialogues</span><input type="range" class="curseur-volume" name="dialogues" min="0" max="100" step="5"><output></output></label>
      <label class="volume-ligne"><span>Effets sonores</span><input type="range" class="curseur-volume" name="effets" min="0" max="100" step="5"><output></output></label>
    </fieldset>

    <fieldset class="reglage">
      <legend class="reglage-texte">
        <strong>Qualité graphique</strong>
        <small>Basse : pour les ordinateurs peu puissants.</small>
      </legend>
      <div class="choix">
        <label><input type="radio" name="qualite" value="basse"><span>Basse</span></label>
        <label><input type="radio" name="qualite" value="elevee"><span>Élevée</span></label>
      </div>
    </fieldset>

    <button class="parametres-fermer" value="fermer">Fermer</button>
  </form>`;

// ---------- Icônes ----------

let hud = document.querySelector(".hud-accueil, .hud-jeu");
if (!hud) {
  hud = document.createElement("nav");
  hud.className = "hud-jeu";
  hud.setAttribute("aria-label", "Options");
  hud.innerHTML = `
    <button id="btn-son" class="icone" aria-label="Couper le son" aria-pressed="false">${ICONE_SON_ACTIF}${ICONE_SON_COUPE}</button>
    <button id="btn-parametres" class="icone" aria-label="Paramètres">${ICONE}</button>`;
  document.body.append(hud);
  brancherBoutonSon(hud.querySelector("#btn-son"));
}
const bouton = hud.querySelector("#btn-parametres");

// ---------- Volume général : curseur juste à gauche du bouton son ----------

const curseurGlobal = document.createElement("input");
curseurGlobal.type = "range";
curseurGlobal.className = "curseur-volume volume-global";
curseurGlobal.min = 0;
curseurGlobal.max = 100;
curseurGlobal.step = 5;
curseurGlobal.setAttribute("aria-label", "Volume général");
hud.querySelector("#btn-son").before(curseurGlobal);

// Remplissage du curseur jusqu'au bouton (var(--rempli), css/commun.css) et texte lu
function majCurseur(curseur) {
  curseur.style.setProperty("--rempli", `${curseur.value}%`);
  curseur.setAttribute("aria-valuetext", `${curseur.value} %`);
  const sortie = curseur.nextElementSibling;
  if (sortie?.tagName === "OUTPUT") sortie.textContent = `${curseur.value} %`;
}

function afficherVolumes(v = volumes()) {
  curseurGlobal.value = Math.round(v.global * 100);
  majCurseur(curseurGlobal);
  for (const nom of ["alarmes", "dialogues", "effets"]) {
    const curseur = formulaire.elements[nom];
    curseur.value = Math.round(v[nom] * 100);
    majCurseur(curseur);
  }
}

curseurGlobal.addEventListener("input", () => {
  majCurseur(curseurGlobal);
  definirVolume("global", curseurGlobal.value / 100);
  // Monter le volume alors que le son est coupé : on le réactive
  if (curseurGlobal.value > 0 && !sonActif()) definirSon(true);
});
// Un clic sur les icônes ne fait rien d'autre (lampe torche, texte de l'intro…)
hud.addEventListener("click", (e) => e.stopPropagation());

// Largeur des icônes, pour le CSS (var(--largeur-hud))
new ResizeObserver(() => {
  document.documentElement.style.setProperty("--largeur-hud", `${hud.offsetWidth}px`);
}).observe(hud);

// ---------- Panneau ----------

const panneau = document.createElement("dialog");
panneau.id = "panneau-parametres";
panneau.setAttribute("aria-labelledby", "titre-parametres");
panneau.innerHTML = PANNEAU;
document.body.append(panneau);
const formulaire = panneau.querySelector("form");

for (const nom of ["alarmes", "dialogues", "effets"]) {
  const curseur = formulaire.elements[nom];
  curseur.addEventListener("input", () => {
    majCurseur(curseur);
    definirVolume(nom, curseur.value / 100);
  });
}
afficherVolumes();
quandVolumeChange(afficherVolumes); // changé depuis une autre page (cadre du jeu)

function remplir() {
  const { mouvementsReduits, qualite } = parametres();
  formulaire.elements.mouvementsReduits.checked = mouvementsReduits;
  formulaire.elements.qualite.value = qualite;
  afficherVolumes();
}

bouton.addEventListener("click", () => {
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
