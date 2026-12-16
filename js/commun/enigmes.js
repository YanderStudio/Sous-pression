// Énigmes (mini-jeux 2D) : chaque interface est une page autonome du dossier enigmes/
// (voir enigmes/LISEZ-MOI.md), ouverte dans un cadre par-dessus la scène 3D de la salle.
//
// Utilisation (dans js/salles/<salle>.js) :
//   ouvrirEnigme("batteries", {
//     quandReussie: (resultat) => afficherMessage("La lumière revient !"),
//   });
//
// L'interface prévient le jeu par messages (postMessage) :
//   taskComplete : énigme réussie → sauvegardée dans l'état du jeu (js/commun/etat.js),
//                  avec ce qu'elle renvoie (code, item, powered, drained…) ;
//                  un objet gagné (item) va dans l'inventaire
//   taskClose    : clic sur la croix → le cadre se ferme (Échap aussi)
//   autre type   : transmis à quandMessage(message), ex. doorState (panneau des portes)
//   taskLine     : réplique de Geoffrey ; l'interface affiche déjà le sous-titre (pas de voix pour l'instant)
// Le son coupé et les mouvements réduits du joueur sont transmis à l'interface (?son=0, ?reduit=1).
import { lireEtat, sauvegarderEtat } from "./etat.js";
import { parametres } from "./parametres.js";
import { sonActif } from "./son.js";
import { retenirMessages } from "./message.js";

const DOSSIER = new URL("../../enigmes/", import.meta.url);

// Identifiant (celui envoyé par l'interface) → fichier dans enigmes/
export const ENIGMES = {
  "porte-etanche":       { fichier: "interface-porte-etanche.html",     titre: "Vannes de purge du couloir" },
  "panneau-portes":      { fichier: "interface-panneau-portes.html",    titre: "Panneau de commande des portes" },
  "radio-poste-central": { fichier: "interface-radio-morse.html",       titre: "Radio du poste central" },
  "batteries":           { fichier: "interface-batteries.html",         titre: "Tableau des batteries" },
  "casier-chef":         { fichier: "interface-casier.html",            titre: "Casier du chef mécanicien" },
  "pompes-collecteur":   { fichier: "interface-collecteur-pompes.html", titre: "Collecteur des pompes" },
  "digicode-capsule":    { fichier: "interface-digicode.html",          titre: "Digicode de la capsule" },
  "largage-capsule":     { fichier: "interface-largage.html",           titre: "Largage de la capsule" },
  "fuite-soute":         { fichier: "interface-fuite.html",             titre: "Fuite de la conduite d'air" },
};

let ouverte = null;

// Enregistre la réussite (et l'objet gagné) dans l'état du jeu
function enregistrer(id, message) {
  const { type, id: _, ...resultat } = message;
  const etat = lireEtat();
  etat.enigmes[id] = { ...resultat, le: Date.now() };
  if (resultat.item && !etat.inventaire.includes(resultat.item)) etat.inventaire.push(resultat.item);
  sauvegarderEtat(etat);
  return resultat;
}

// Ouvre une énigme. options : paramètres d'adresse en plus (ex. { power: 0 }).
// quandReussie(resultat) : appelée à la réussite (l'interface reste ouverte : le joueur la ferme)
// quandMessage(message) : appelée pour les autres messages de l'interface
// quandFermee() : appelée quand le cadre se ferme
export function ouvrirEnigme(id, { options = {}, quandReussie, quandMessage, quandFermee } = {}) {
  if (ouverte) return ouverte;
  const enigme = ENIGMES[id];
  if (!enigme) throw new Error(`Énigme inconnue : ${id}`);

  const parametresUrl = new URLSearchParams(options);
  if (!sonActif()) parametresUrl.set("son", "0");
  if (parametres().mouvementsReduits) parametresUrl.set("reduit", "1");
  const url = new URL(enigme.fichier, DOSSIER);
  url.search = parametresUrl;

  const cadre = document.createElement("iframe");
  cadre.className = "enigme-cadre";
  // Le joueur vient de cliquer dans la salle : l'énigme peut lancer ses sons dès l'ouverture
  cadre.allow = "autoplay";
  cadre.title = enigme.titre;
  cadre.src = url.href;
  const focusAvant = document.activeElement;
  document.body.append(cadre);
  document.body.classList.add("enigme-ouverte");
  cadre.addEventListener("load", () => cadre.contentWindow.focus());

  function surMessage(e) {
    if (e.source !== cadre.contentWindow) return;
    const m = e.data;
    if (!m?.type || m.id !== id) return;
    if (m.type === "taskComplete") {
      const resultat = enregistrer(id, m);
      document.dispatchEvent(new CustomEvent("enigme-reussie", { detail: { id, ...resultat } }));
      quandReussie?.(resultat);
    }
    else if (m.type === "taskClose") fermer();
    // Geoffrey parle dans l'énigme : les messages du jeu attendent la fin de sa réplique
    else if (m.type === "taskLine") retenirMessages(true);
    else if (m.type === "taskLineEnd") retenirMessages(false);
    else quandMessage?.(m);
  }
  // Échap quand le clavier n'est plus dans l'interface (dans l'interface, la croix suffit)
  function surTouche(e) { if (e.key === "Escape") fermer(); }

  function fermer() {
    if (ouverte?.cadre !== cadre) return;
    removeEventListener("message", surMessage);
    removeEventListener("keydown", surTouche);
    cadre.remove();
    document.body.classList.remove("enigme-ouverte");
    ouverte = null;
    retenirMessages(false);
    focusAvant?.focus?.();
    quandFermee?.();
  }

  addEventListener("message", surMessage);
  addEventListener("keydown", surTouche);
  ouverte = {
    id, cadre, fermer,
    envoyer: (message) => cadre.contentWindow?.postMessage(message, "*"),
  };
  return ouverte;
}

export function fermerEnigme() {
  ouverte?.fermer();
}

export function enigmeOuverte() {
  return Boolean(ouverte);
}
