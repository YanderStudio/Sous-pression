// Lampe torche du joueur, dans les scènes 3D des salles.
// - Un clic « dans le vide » (pas sur une flèche ni sur un objet cliquable) l'allume ou l'éteint.
// - Elle part de la caméra (un peu à droite et en dessous, comme tenue à la main)
//   et éclaire là où se trouve la souris.
// - Allumée ou éteinte, elle reste dans cet état d'une salle à l'autre.
//
// Utilisée par js/commun/scene-salle.js ; réglages : `lampeTorche` (voir PAR_DEFAUT là-bas
// et js/commun/eclairage-secours.js).
// Pour qu'un objet cliquable de la scène n'allume pas la lampe, son gestionnaire de clic
// appelle event.preventDefault() (c'est ce que font les flèches des portes).
import * as THREE from "three";

const CLE = "sous-pression-lampe"; // état mémorisé pendant la partie (sessionStorage)

export function ajouterLampeTorche({ camera, toile, reglages }) {
  if (!reglages.active) return null;

  // ---------- Lumière ----------
  const lampe = new THREE.SpotLight(
    reglages.couleur,
    0, // allumée en fondu plus bas
    reglages.portee,
    THREE.MathUtils.degToRad(reglages.angle),
    reglages.penombre,
    2, // atténuation physique avec la distance
  );
  // Position dans le repère de la caméra : x = droite, y = haut, z = arrière
  lampe.position.set(...reglages.decalage);
  // Point visé, lui aussi accroché à la caméra : il suit ses mouvements
  const visee = new THREE.Object3D();
  visee.position.set(0, 0, -5);
  lampe.target = visee;
  camera.add(lampe, visee);

  // ---------- Souris ----------
  // Direction de la souris dans le repère de la caméra (z = -1 : devant)
  const souris = { x: 0, y: 0 };
  const direction = new THREE.Vector3(0, 0, -1);
  const voulue = new THREE.Vector3(0, 0, -1);

  toile.addEventListener("pointermove", (e) => {
    const r = toile.getBoundingClientRect();
    souris.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    souris.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  });

  // ---------- Allumer / éteindre ----------
  let allumee = sessionStorage.getItem(CLE) === "allumee";
  let niveau = allumee ? 1 : 0; // déjà allumée en arrivant : pas de fondu

  toile.addEventListener("click", (e) => {
    if (e.defaultPrevented) return; // clic pris par une flèche ou un objet
    allumee = !allumee;
    sessionStorage.setItem(CLE, allumee ? "allumee" : "eteinte");
  });

  // ---------- Animation ----------
  let avant = performance.now() / 1000;
  let premiere = true;

  // Appelée à chaque image (t en secondes) ; renvoie vrai s'il faut redessiner
  return function animer(t) {
    const dt = Math.min(0.1, t - avant);
    avant = t;
    let change = premiere;
    premiere = false;

    // Allumage / extinction rapide (avec un petit raté à l'allumage, comme une vraie lampe)
    const but = allumee ? 1 : 0;
    if (Math.abs(but - niveau) > 0.001) {
      niveau += (but - niveau) * Math.min(1, dt * 18);
      change = true;
    } else niveau = but;
    const rate = allumee && niveau < 0.95 && Math.sin(t * 90) > 0.6 ? 0.4 : 1;
    // (on ne cache jamais la lampe : changer le nombre de lumières recompile tous les matériaux)
    lampe.intensity = reglages.intensite * niveau * rate;

    // Le faisceau suit la souris, avec un peu de retard
    if (niveau > 0.001) {
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      voulue.set(souris.x * tan * camera.aspect, souris.y * tan, -1).normalize();
      if (direction.distanceToSquared(voulue) > 1e-7) {
        direction.lerp(voulue, Math.min(1, dt * reglages.vitesse)).normalize();
        visee.position.copy(direction).multiplyScalar(5);
        change = true;
      }
    }
    return change;
  };
}
