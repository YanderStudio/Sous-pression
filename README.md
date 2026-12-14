# Sous-Pression

Escape game web dans un sous-marin, projet BUT3 Multimédia / Web.

## Lancer en local

Ouvrir le dossier dans VS Code, puis clic droit sur `index.html` → **Open with Live Server**.
Ne pas ouvrir le fichier en double-cliquant : les modules JS et Three.js seraient bloqués.

## Parcours

`index.html` (accueil, plongée) → `intro.html` (écran noir, lore) → première salle → les portes de chaque salle mènent aux autres salles (une page par salle, 9 au total).

## La carte

Présente dans toutes les salles (pas sur l'accueil), en aperçu en haut à gauche.
Au clic, le sous-marin 3D (Three.js) s'affiche en grand avec le plan des salles découvertes et « vous êtes ici ».
La carte ne sert pas à se déplacer : on change de salle uniquement par les portes.
Le modèle 3D est léger (moins d'1 Mo) et mis en cache par le navigateur : les changements de salle restent rapides.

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
  commun.css          couleurs, typo, boutons (toutes les pages)
  accueil.css / salle.css
  carte.css           aperçu + carte ouverte (HUD des salles)
js/
  commun/etat.js      état du jeu partagé entre les pages (localStorage)
  commun/salles.js    liste des salles + première salle
  commun/carte.js     carte du sous-marin (Three.js)
  commun/sous-marin.js chargement du modèle 3D (carte + accueil)
  commun/son.js       son activé/coupé, ambiances, bruitages
  accueil.js / intro.js
  salles/<nom>.js     code propre à chaque salle
  lib/                librairies téléchargées
img/accueil/, img/carte/, img/salles/
sons/ambiances/, sons/effets/
models/               modèles 3D .glb (ex. sous-marin.glb)
```

## Ajouter une salle

1. Copier `salles/modele-salle.html` en `salles/<id>.html` et `js/salles/modele-salle.js` en `js/salles/<id>.js`.
2. Dans le HTML, changer le titre, le `<h1>`, l'`id`, le `data-salle` et le chemin du dernier script.
3. Ajouter la salle dans `js/commun/salles.js`.

## GitHub Pages

Le site doit tourner tel quel sur GitHub Pages : pas de Node ni d'étape de build.
Librairies chargées par CDN (import map) ou copiées dans `js/lib/`.

## Conventions

- Noms de fichiers en **minuscules**, sans espaces ni accents (GitHub Pages respecte la casse, Windows non).
- Chemins **relatifs** uniquement (`img/...`, `../css/...`), jamais `/img/...`.
- Modèles 3D en `.glb`, idéalement moins de 20 Mo ; images en `.webp`, sons en `.mp3`.

## Branches

- `main` : version en ligne (GitHub Pages)
- `dev` : intégration du travail de l'équipe
- une branche par fonctionnalité, créée depuis `dev`, puis fusionnée dans `dev`
