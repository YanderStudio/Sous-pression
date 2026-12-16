// Répliques doublées dans les salles : joue l'enregistrement (sons/voix/<id>.wav, voir le script
// de doublage) et affiche le texte dans la boîte de dialogue (js/commun/message.js).
//   direVoix("GEO-01", "… Camarades ? Il y a quelqu'un ? … Personne.");
//   direVoix("SEC-01", "Il y a quelqu'un dedans !", { nom: "MARIN" });
// Dans les énigmes, c'est la fonction dire de enigmes/js/commun.js qui joue les voix.
import { effetNomme } from "./son.js";
import { afficherMessage } from "./message.js";

const DOSSIER = new URL("../../sons/voix/", import.meta.url).href;
const VOLUME = 1;

// La voix part quand sa boîte s'affiche (elle peut attendre son tour, voir message.js)
export function direVoix(id, texte, { nom = "GEOFFREY", duree, aLaSuite } = {}) {
  afficherMessage(texte, {
    nom, duree, aLaSuite,
    // une seule voix à la fois : la nouvelle coupe la précédente
    auDebut: () => effetNomme("voix", `${DOSSIER}${id}.wav`, { volume: VOLUME }),
  });
}
