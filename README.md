# Sous-Pression

Escape game web dans un sous-marin, projet BUT3 Multimédia / Web.

## Lancer en local

Ouvrir le dossier dans VS Code, puis clic droit sur `index.html` → **Open with Live Server**.
Ne pas ouvrir le fichier en double-cliquant : les modules JS et Three.js seraient bloqués.

<!-- ## Parcours

`index.html` (accueil, plongée) → `intro.html` (écran noir, lore) → première salle → les portes de chaque salle mènent aux autres salles (une page par salle, 9 au total).

## La carte

Présente dans toutes les salles (pas sur l'accueil), en aperçu en haut à gauche.
Au clic, le sous-marin 3D (Three.js) s'affiche en grand avec le plan des salles découvertes et « vous êtes ici ».
La carte ne sert pas à se déplacer : on change de salle uniquement par les portes.
Le modèle 3D est léger (moins d'1 Mo) et mis en cache par le navigateur : les changements de salle restent rapides. -->

## Arborescence

```
index.html            page d'accueil (sous-marin 3D, bouton Plonger, sans carte)
intro.html            écran noir après la plongée (lore façon visual novel)
salles/               une page HTML par salle
  modele-salle.html   gabarit à copier pour créer une nouvelle salle
  soute.html
  commande.html
  machines.html
css/
  polices.css         les 3 polices du jeu (dialogues, interface, énigmes)
  commun.css          réglages partagés (couleurs, bordures, arrondis, marges), boutons, Paramètres
  accueil.css         page d'accueil
  intro.css           écran d'intro
  salle.css           pages des salles (titre, portes, messages, énigme ouverte, fin du jeu)
  carte.css           aperçu + carte ouverte (HUD des salles)
js/
  commun/etat.js      état du jeu partagé entre les pages (localStorage)
  commun/salles.js    liste des salles + première salle
  commun/carte.js     carte du sous-marin (Three.js)
  commun/sous-marin.js chargement du modèle 3D (carte + accueil)
  commun/son.js       son activé/coupé, volumes, ambiances, bruitages (Howler.js)
  commun/enigmes.js   ouverture des énigmes par-dessus la scène, sauvegarde des réussites
  commun/objets-cliquables.js objets 3D cliquables (survol, clic)
  commun/message.js   court message en bas de l'écran (porte verrouillée…)
  commun/pression.js  jauge de pression à droite : le sous-marin coule, implosion si elle est pleine (GSAP)
  commun/pause.js     bouton pause : temps de jeu et sons arrêtés, écran « Pause »
  commun/quetes.js    objectifs progressifs en haut à droite pour guider le joueur
  accueil.js / intro.js
  salles/<nom>.js     code propre à chaque salle
  lib/                librairies téléchargées
enigmes/              interfaces des énigmes (mini-jeux 2D autonomes) + LISEZ-MOI.md
  css/commun.css      cadre, bouton fermer, sous-titres et polices de toutes les énigmes
  css/<énigme>.css    styles propres à chaque énigme (ex. css/casier.css pour interface-casier.html)
  js/commun.js        outils partagés : décor SVG commun, éclairage, messages au jeu, sous-titres, sons (Tone.js)
  js/<énigme>.js      code propre à chaque énigme (ex. js/casier.js)
img/accueil/, img/carte/, img/salles/
sons/ambiances/, sons/effets/
models/               modèles 3D .glb (ex. sous-marin.glb)
```

## GitHub Pages

Le site doit tourner tel quel sur GitHub Pages : pas de Node ni d'étape de build.
Librairies chargées par CDN (import map) ou copiées dans `js/lib/` :

| Librairie | Sert à |
| --- | --- |
| [Three.js](https://threejs.org/) | scènes 3D, carte du sous-marin |
| [GSAP](https://gsap.com/) | animations (accueil, carte, leviers et vannes des énigmes) |
| [Howler.js](https://howlerjs.com/) | ambiances et bruitages du jeu (`js/commun/son.js`) |
| [Tone.js](https://tonejs.github.io/) | sons synthétisés des énigmes (`enigmes/js/commun.js`) |

<!-- ## Conventions

- Noms de fichiers en **minuscules**, sans espaces ni accents (GitHub Pages respecte la casse, Windows non).
- Chemins **relatifs** uniquement (`img/...`, `../css/...`), jamais `/img/...`.
- Modèles 3D en `.glb`, idéalement moins de 20 Mo ; images en `.webp`, sons en `.mp3`. -->

## Branches

- `main` : version en ligne (GitHub Pages)
- `dev` : intégration du travail de l'équipe
- une branche par fonctionnalité, créée depuis `dev`, puis fusionnée dans `dev`

| Branche | Contenu | État |
|---|---|---|
| `accueil` | page d'accueil, animation de plongée, intro | fusionnée dans `dev` |
| `map` | carte du sous-marin (petite et agrandie) | fusionnée dans `dev` |
| `structure-sous-marin` | modèles 3D des salles, portes et flèches | fusionnée dans `dev` |
| `jeu` | énigmes, jauge de pression, objectifs, sauvegarde, fin de partie, boîtes de dialogue | en cours, en avance sur `dev` |

Prochaine étape : fusionner `jeu` dans `dev`, puis `dev` dans `main` pour mettre le jeu en ligne.

## Déclaration d'utilisation de l'IA

Par souci de transparence, voici comment l'intelligence artificielle a été utilisée dans ce projet.

**Partie technique.** Nous avons utilisé une IA générative (Claude, d'Anthropic, via Claude Code) comme assistant de développement : mise en place de l'arborescence, intégration de Three.js, GSAP, Howler.js et Tone.js, logique de la carte, de la page d'accueil et du son. Le projet devait être réalisé en trois jours, et l'IA nous a permis d'aller plus vite sur ces aspects techniques. Chaque modification a été relue, testée et ajustée par l'équipe avant d'être intégrée : rien n'a été ajouté au projet sans relecture humaine.

**Partie créative.** L'IA n'a pratiquement pas servi au processus créatif, sinon comme source d'inspiration ponctuelle. L'univers, le scénario, les énigmes et la direction artistique viennent de l'équipe. Un storyboard et plusieurs croquis ont été réalisés à la main en amont du développement.

## Crédits des ressources externes

Certaines ressources n'ont pas été créées par l'équipe et proviennent de sources en ligne :

| Ressource | Fichier | Auteur | Source | Licence |
| --- | --- | --- | --- | --- |
| Icônes de l'interface (pack gratuit) | SVG intégrés dans les pages HTML | Gerrit Halfmann | [Pixelarticons](https://pixelarticons.com/) | MIT |
| Modèle 3D du sous-marin (Yasen-M) | `models/sous-marin.glb` | Muhamad Mirza Arrafi | [Sketchfab](https://sketchfab.com/3d-models/project-855-yasen-m-submarine-54361f4311e14fadb80d84d756cfd5ba) | [CC-Attribution](https://creativecommons.org/licenses/by/4.0/legalcode) |

Les effets sonores, musiques, images et autres ressources externes ajoutés par la suite seront crédités dans ce tableau de la même manière.
