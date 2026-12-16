// Texte qui s'écrit lettre par lettre, façon visual novel (même rythme que l'intro, js/intro.js).
// Utilisé par la boîte de dialogue des salles (js/commun/message.js) et par les répliques
// de Geoffrey dans les énigmes (fonction dire de enigmes/js/commun.js).
//
//   const ecriture = ecrireTexte(element, "Bonjour.", { quandFini: () => … });
//   ecriture.fin();     // affiche tout le texte d'un coup
//   ecriture.arreter(); // arrête l'écriture là où elle en est (nouveau texte)

// Millisecondes par lettre, et pause après . : ! ? (comme VITESSE dans js/intro.js)
export const VITESSE_ECRITURE = { lettre: 35, ponctuation: 250 };

export function ecrireTexte(element, texte, { quandFini } = {}) {
  let c = 0;
  let minuteur = null;
  let finie = false;

  function fin() {
    if (finie) return;
    finie = true;
    clearTimeout(minuteur);
    element.textContent = texte;
    quandFini?.();
  }

  function suivante() {
    c++;
    element.textContent = texte.slice(0, c);
    if (c >= texte.length) return fin();
    const pause = ".:!?…".includes(texte[c - 1]) ? VITESSE_ECRITURE.ponctuation : VITESSE_ECRITURE.lettre;
    minuteur = setTimeout(suivante, pause);
  }

  element.textContent = "";
  if (texte) suivante(); else fin();
  return {
    fin,
    arreter() { finie = true; clearTimeout(minuteur); },
  };
}

