# Sous-Pression

Escape game web dans un sous-marin, projet BUT3 Multimédia / Web.

## Lancer en local

Ouvrir le dossier dans VS Code, puis clic droit sur `index.html` → **Open with Live Server**.
Ne pas ouvrir le fichier en double-cliquant : les modules JS et Three.js seraient bloqués.

## Parcours

`index.html` (accueil) → `carte.html` (sous-marin en 3D, Three.js) → `salles/<nom>.html` (une page par salle, 9 au total)

## Arborescence

```
index.html            page d'accueil
carte.html            carte 3D du sous-marin (seule page qui charge Three.js)
salles/               une page HTML par salle
  modele-salle.html   gabarit à copier pour créer une nouvelle salle
  soute.html
  commande.html
  machines.html
css/
  commun.css          couleurs, typo, boutons (toutes les pages)
  accueil.css / carte.css / salle.css
js/
  commun/etat.js      état du jeu partagé entre les pages (localStorage)
  accueil.js / carte.js
  salles/<nom>.js     code propre à chaque salle
  lib/                librairies téléchargées
img/accueil/, img/salles/
sons/ambiances/, sons/effets/
models/               modèles 3D .glb (ex. sous-marin.glb)
```

## Ajouter une salle

1. Copier `salles/modele-salle.html` en `salles/<nom>.html` et `js/salles/modele-salle.js` en `js/salles/<nom>.js`.
2. Dans le HTML, changer le titre, l'`id` et le chemin du script.

## Conventions

- Noms de fichiers en **minuscules**, sans espaces ni accents (GitHub Pages respecte la casse, Windows non).
- Chemins **relatifs** uniquement (`img/...`, `../css/...`), jamais `/img/...`.
- Modèles 3D en `.glb`, idéalement moins de 20 Mo ; images en `.webp`, sons en `.mp3`.

## Branches

- `main` : version en ligne (GitHub Pages)
- `dev` : intégration du travail de l'équipe
- une branche par fonctionnalité, créée depuis `dev`, puis fusionnée dans `dev`
