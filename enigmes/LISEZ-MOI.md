# Under Pressure – Les interfaces de mini-jeux

Escape game web solo : en décembre 1935, Geoffrey Einstein doit sortir du sous-marin soviétique K-850 qui coule. Chaque interaction de la scène 3D ouvre un mini-jeu 2D dans une iframe par-dessus la scène.

Chaque interface est une page HTML (le décor en SVG) avec son script dans `js/<nom>.js` : pas d'image ni de son à fournir. Tous les réglages sont dans le bloc `CONFIG` en haut du script. Les sons démarrent au premier clic. Il n'y a aucune vitre, et ce qui sert à jouer est en français ; le russe reste pour le décor (marques, dates, pochoirs). Chaque interface est jouable à la souris, au doigt et au clavier, et une erreur remet l'énigme à zéro.

## Ordre du parcours

| # | Salle | Fichier | Énigme | Solution |
|---|---|---|---|---|
| E1 | Salle des commandes | `interface-panneau-portes.html` puis `interface-porte-etanche.html` | Couloir inondé | fermer la porte 6, puis V1 + V2 et PURGER |
| E2 | Poste central | `interface-radio-morse.html` | Radio | suivre 500 kc/s, noter 418 |
| E3 | Salle des batteries | `interface-batteries.html` | Batteries | groupes 1 + 2 + 6, puis DÉMARRER |
| E4 | Salle des machines | `interface-casier.html` | Casier du chef | 0347 → cric |
| E5 | Salle des machines (après E3) | `interface-collecteur-pompes.html` | Pompes | refoulement + aspiration 5 (capsules), puis MARCHE |
| E6 | Salle des capsules | digicode (fichier existant) puis `interface-largage.html` | Largage | 418, puis FERMER, PRESSION, CROCHETS, BALISE, LARGAGE |
| Facultative | Soute | `interface-fuite.html` | Fuite d'air | fermer la vanne, poser le collier, rouvrir |

Avec le cric de l’E4, on clique sur la poutre en travers de la porte des capsules (couloir, côté proue) : elle se soulève et tombe sur le côté. La porte reste fermée tant que l’E5 n’a pas vidé la salle des capsules. C’est géré par le jeu (`js/salles/couloir-3.js`), sans interface.

---

## E1 · Couloir inondé – `interface-panneau-portes.html` + `interface-porte-etanche.html`
**Contexte.** Geoffrey se réveille seul, enfermé dans la salle des commandes. Au début, rien d'autre que la porte ne réagit. En l'essayant, le jeu affiche : « Le couloir principal est inondé : la pression de l'eau bloque complètement la porte. Trouve un moyen de purger l'eau pour débloquer la porte. » Les deux parties de l'énigme deviennent alors cliquables.

### Partie 1 · Panneau de commande des portes – `interface-panneau-portes.html`
**Où.** Le pupitre de la salle des commandes (objet `S1_console_portes`).
**Décor.** En haut, le tableau des voies d'eau : le sous-marin vu de dessus, avec seulement les numéros des compartiments. Le 6 est plein d'eau et son voyant rouge clignote, et le couloir est inondé. En bas, 8 interrupteurs à levier avec le nom de chaque porte (1 Commandes, 2 Poste central, 3 Batteries, 4 Machines, 5 Compartiment 5, 6 Compartiment 6, 7 Capsules, S Sas de la soute) et un voyant OUVERTE / FERMÉE.
**Jeu.** Il faut fermer la porte 6, celle de la salle inondée (TXT-04).
- Le verrouillage est réel : une porte fermée ici refuse le passage dans le jeu, dans les deux sens, jusqu'à ce qu'on la rouvre depuis ce panneau.
- Rouvrir la porte 6 une fois le couloir vidé le noie de nouveau (TXT-05). La porte des commandes se rebloque et la partie 2 est à refaire.
**Indice.** « fermée ici = fermée pour de bon ! »
**Branchement.** Pas de `taskComplete` : à chaque changement, le jeu reçoit `{ type: "doorState", id: "panneau-portes", closed: ["comp6", …] }`. Adresse : `?fermees=comp6,batteries` (portes déjà fermées), `?purge=1` (couloir déjà vidé).

### Partie 2 · Vannes de purge – `interface-porte-etanche.html`
**Où.** Le mur des vannes de la salle des commandes (schéma peint, robinets V1 à V5).
**Décor.** Schéma de purge du couloir avec 5 vannes à volant (V1 à V5) et les jonctions A et B. À gauche, le tableau des arrivées d'eau : BALLAST 2, CALE et COULOIR sont inondés. À droite, le manomètre du couloir et le volant de la porte. L'horloge au verre brisé, arrêtée à 3 h 47, sert d'indice pour l'E4 : un clic dessus fait dire l'heure à Geoffrey (TXT-08 : « …à 03h47. »), même une fois l'énigme réussie.
**Jeu.** On règle les vannes puis on appuie sur PURGER.
- V1 + V2 seules, porte 6 fermée : l'air chasse l'eau sous la ligne rouge du couloir. Geoffrey dit GEO-06 « Sous la ligne… Le verrou a lâché ! », la porte s'ouvre et le jeu reçoit `taskComplete`.
- V1 + V2 seules, porte 6 encore ouverte : l'aiguille retombe, puis l'eau revient par la salle inondée (GEO-05 « Ça ne sert à rien, elle rentre aussi vite que je la vide. »). Rien n'est réussi et tout se remet à zéro.
- Piège : V4 + V5 passe par la cale, et V3 laissée ouverte fait remonter le ballast. Dans les deux cas l'eau entre (TXT-01) et tout se remet à zéro.
- Aucun chemin d'air jusqu'au couloir : TXT-02.
- Cliquer sur la porte avant la réussite : GEO-03 « Verrouillée. Tant que l'eau est au-dessus de la ligne, elle ne s'ouvrira pas. »
**Indice.** « de l'air, pas la mer ! »
**Réglages.** `sealed` (porte 6 fermée ; le jeu l'envoie par `?etanche=0` ou `?etanche=1`). `resolved` (énigme déjà réussie, rouverte dans son état final : `?resolue=1`). `flooded` change seulement le tableau affiché, pas la logique. Il y a aussi `startPressure`, `redLine` et `donePressure`.

## E2 · Radio – `interface-radio-morse.html`
**Contexte.** Le code de la capsule est parti avec le commandant. La flotte le répète en Morse sur la fréquence de détresse.
**Jeu.** On suit le trait rouge qui dérive autour de 500 kc/s avec le bouton ACCORD. Tant qu'on reste dessus, le Morse sonne et la bande s'imprime. Le joueur décode 418 avec l'alphabet Morse affiché au mur.
**Validation.** Le message doit être imprimé en entier ; le jeu reçoit alors `code: "418"`.
**Voix.** Première fois sur le trait rouge : GEO-08 « La flotte… Ils appellent encore. » Message reçu : GEO-09 « Code quatre-un-huit… Ils savent que je suis là. »
**Réglages.** `message`, `target`, `drift`, `tolerance`, `unit` (vitesse du Morse) et `startFreq`.

## E3 · Batteries – `interface-batteries.html`
**Contexte.** Les pompes ont besoin de 220 V exactement. Deux groupes de batteries ont pris l'eau et dégagent du chlore.
**Décor.** 6 bacs (40, 60, 70, 80, 90 et 120 V). Les groupes 3 et 5 portent « CHLORE ! », une tête de mort et un niveau au trop-plein. Il y a aussi les interrupteurs à couteau MARCHE/ARRÊT, le voltmètre et le gros bouton rouge des pompes.
**Jeu.**
- 1 + 2 + 6 = 220 V : le moteur tourne, la lumière revient (GEO-12) et le jeu reçoit `powered: true`.
- Piège : 2 + 3 + 5 fait aussi 220 V, mais déclenche le chlore (GEO-10).
- Toute autre somme fait caler le moteur (GEO-11).
**Indice.** « 220 V pile, sans chlore »
**Réglages.** `groups` (tension et chlore de chaque groupe), `target`.

## E4 · Casier du chef mécanicien – `interface-casier.html`
**Contexte.** Le casier de Pavel Lenkov est fermé par un cadenas à 4 molettes. Sa note : « Si tu vois ceci…, j'ai réglé le cadenas sur l'heure où tout s'est arrêté — P.L. »
**Jeu.** On tourne les molettes puis on tire sur le cadenas.
- 0347 (l'heure de l'horloge cassée de l'E1) : le casier s'ouvre sur le cric (GEO-15) et le jeu reçoit `item: "cric"`.
- Piège : 0340, la dernière entrée du journal de bord scotché sur la porte.
- Mauvais code : TXT-06, et les molettes reviennent à 0000.
**Indice.** « trouve l'horloge dans la salle des commandes » (l'horloge est sur l'énigme des vannes de purge, qu'on peut rouvrir une fois réussie)
**Réglages.** `code` (le nombre de molettes suit sa longueur), `item`.

## E5 · Collecteur de pompes – `interface-collecteur-pompes.html`
**Contexte.** La salle des capsules (compartiment 5) est inondée mais étanche : seule cette pompe peut la vider. Le compartiment 6 est inondé et ouvert à la mer.
**Décor.** 4 aspirations (compartiments 4 à 7), chacune avec sa vanne et son cadran de niveau. Il y a aussi la vanne rouge REFOULEMENT À LA MER, le cadran de débit, la pompe, l'interrupteur MARCHE/ARRÊT et le voyant COURANT.
**Jeu.**
- Refoulement + aspiration 5 seule : la salle des capsules se vide en 6 s (GEO-18 « Le cinq se vide… Allez. ») et le jeu reçoit `drained: [5]`.
- Pas de courant : GEO-13.
- Refoulement fermé : coups de bélier (GEO-04 « Non, je la renvoie dans le couloir. Il faut l'envoyer à la mer. »).
- Aspiration 6 : l'eau revient sans cesse (TXT-07).
- Compartiments 4 ou 7, ou aucune aspiration : la pompe tourne à sec (GEO-17 « Ça sent le brûlé… Le moteur chauffe. Pas celui-là. »).
**Indice.** Aucun (énigme assez simple).
**Branchement.** `powered: true` par défaut pour pouvoir tester seul. Dans le jeu, envoyer `{ type: "setPower", on: false }` tant que l'E3 n'est pas faite, ou ouvrir l'iframe avec `?power=0`.
**Réglages.** `powered`, `drainTime`, `compartiments`.

## E6 · Largage – digicode puis `interface-largage.html`
**Contexte.** Dans la capsule, après le digicode 418 (mauvais code : GEO-20 « Ce n'est pas ça. Le code de la flotte… »), il reste à larguer selon le manuel.
**Décor.** Pupitre à 5 boutons disposés dans le désordre, avec un capot rouge sur LARGAGE. Le manuel donne les règles sans donner l'ordre. Il y a aussi le profondimètre et un compteur à rouleaux.
**Jeu.**
- Ordre attendu : FERMER L'ÉCOUTILLE, ÉGALISER LA PRESSION, LIBÉRER LES CROCHETS, BALISE DE DÉTRESSE, puis LARGAGE.
- Réussite : secousse, la profondeur remonte à 0 et Geoffrey dit GEO-22 « Adieu, K-850. ».
- Mauvais ordre : GEO-21, et tout se remet à zéro.
**Indice.** « écoutille en 1er, largage à la fin »
**Réglages.** `order`.

---

## Facultative · Fuite de la conduite d'air – `interface-fuite.html`
**Contexte.** Dans la soute, la conduite d'air comprimé est fissurée. Pendant toute la partie, le sous-marin coule et la jauge de pression monte (`js/commun/pression.js`). Le sous-marin implose au bout de 15 minutes ; réparer la fuite rend 5 minutes (20 minutes au total) (`BONUS_FUITE` dans `js/salles/soute.js`).
**Décor.** Vanne d'arrêt à volant rouge, manomètre, conduite bleue avec la fissure qui souffle, collier de réparation sur une caisse.
**Jeu.**
- Tourner le volant de 2 tours dans le sens des aiguilles d'une montre (glisser, molette ou flèches du clavier) : la pression tombe et le jet faiblit. FUI-02 « L'air est coupé, la pression retombe. Je peux poser le collier. »
- Poser le collier vanne ouverte : le jet le repousse, FUI-01 « Ça souffle trop fort, impossible de poser le collier. Il faut couper l'air. »
- Collier posé : FUI-03 « Le collier tient. Il reste à rouvrir la vanne. » Il suffit de rouvrir la vanne.
- Réussite : FUI-04 « Plus un sifflement. Ça nous laisse un peu de temps. »
**Réglages.** `tours`, `pression`, `seuilCollier`.

---

## Brancher les interfaces dans le jeu 3D

| Message | Quand | Contenu |
|---|---|---|
| `taskComplete` | l'énigme est réussie | `{ type, id }`, plus `code`, `powered`, `item` ou `drained` selon l'énigme |
| `taskClose` | clic sur la croix | `{ type, id }` |
| `doorState` | une porte change sur le panneau (E1) | `{ type, id, closed: [clés des portes fermées] }` |
| `taskLine` | Geoffrey parle | `{ type, id, line: "GEO-xx" }` : pour information, l'interface joue déjà la voix et affiche le sous-titre |
| `setPower` (envoyé par le jeu) | E5 seulement | `{ type: "setPower", on: true/false }` |

```js
window.addEventListener("message", (e) => {
  const m = e.data; if (!m?.type) return;
  if (m.type === "taskComplete") { /* débloquer la suite selon m.id */ }
  if (m.type === "taskClose")    { /* fermer l'iframe */ }
  if (m.type === "taskLine")     { /* jouer la voix m.line */ }
});
```

Les mêmes événements sont aussi envoyés sur la page elle-même (`window.addEventListener("taskComplete", …)`).

Identifiants : `panneau-portes`, `porte-etanche`, `radio-poste-central`, `batteries`, `casier-chef`, `pompes-collecteur`, `largage-capsule`, `fuite-soute`.

---

## Écrire ou modifier une interface

Chaque énigme tient en trois fichiers : `interface-<nom>.html` (le décor SVG fixe), `css/<nom>.css` et `js/<nom>.js` (le dessin calculé et la logique). Ce qui est commun à toutes est dans `js/commun.js` et `css/commun.css`.

**Dans la page HTML :**
- `<defs>` ne garde que les dégradés et filtres propres à l'énigme. Les définitions communes (`grain`, `stains`, `paperStain`, `soft`, `glow`, `wall`, `chrome`, `dialFace`, `paper`, `lampLight`, `vignette`, `sceneClip`) sont ajoutées par `js/commun.js`. Une énigme qui garde sa propre version (même `id`) garde la sienne.
- `<g id="eclairage"></g>`, en dernier dans le groupe `clip-path="url(#sceneClip)"` : taches, grain, lumière de la lampe et vignette y sont posés, plus le grésillement de la lumière.
- Une import map donne `tone` (et `gsap` si l'énigme anime avec GSAP), puis `<script type="module" src="js/<nom>.js">`.

**Outils de `js/commun.js` :**

| Outil | Rôle |
|---|---|
| `demarrerEnigme(id)` | branche la croix (son coupé + `taskClose`) ; à appeler une fois |
| `terminer({ … })` | envoie `taskComplete` une seule fois ; `estReussie()` dit si c'est fait |
| `dire("GEO-xx", "texte")` | joue la voix enregistrée (`sons/voix/GEO-xx.wav`, si l'id est dans la liste `VOIX` de `js/commun.js`), affiche la boîte de dialogue et envoie `taskLine`. Répliques sans voix : `TXT-xx`, `FUI-xx` |
| `envoyer(message)` | envoie un autre message au jeu (ex. `doorState`) |
| `secouer(ms)` | fait trembler l'interface |
| ``dessiner(parent, `<svg…>`)`` | ajoute du SVG écrit tel quel dans un groupe (`parent` = id ou élément) et renvoie le dernier élément ajouté |
| `polaire(cx, cy, r, degrés)` | point sur un cercle (0° en haut) pour les graduations et cadrans |
| `$(id)`, `PARAMS`, `REDUIT`, `plusTard(ms, fn)` | raccourcis : élément, paramètres d'adresse, mouvements réduits, `setTimeout` |

**Sons ([Tone.js](https://tonejs.github.io/), aucun fichier) :** `son.demarrer()` au premier clic ou à la première touche (renvoie `true` la première fois : c'est là qu'on lance l'ambiance), puis :

```js
son.note({ forme: "square", frequence: 160, vers: 90, duree: .08, volume: .12 });   // bip qui glisse
son.bruit({ filtre: "bandpass", frequence: 1800, q: 2, duree: .1, volume: .5 });     // clac, souffle
const eau = son.fondBruit({ filtre: "lowpass", frequence: 400, volume: 0 });         // son continu
eau.volume.rampTo(.2, .5);                                                           // … qu'on règle ensuite
son.gargouillis();                                                                   // l'eau qui envahit le couloir
```

Tous acceptent `dans` (délai en secondes). Pour un son plus travaillé : `son.Tone`, `son.sortie` et `son.maintenant()` (voir `sndDoor` dans `js/panneau-portes.js`). `?son=0` coupe tout.
