/**
 * Règles de la roue de la fortune : disponibilité, mélange, « Rejouez! ».
 * Le décompte du stock n'est pas ici : il appartient à la base (src/data/lots.js).
 */

export const COULEURS_SECTEUR = ['#2E6B3E', '#A2D95A', '#1E4A2A', '#E0A82E', '#3E8E4E', '#7DB43C'];
export const COULEURS_TEXTE = ['#FFFFFF', '#1E3A16', '#FFFFFF', '#1E3A16', '#FFFFFF', '#1E3A16'];

/** Un lot est disponible s'il est illimité ou s'il reste du stock (R4.4, R4.5). */
export function lotDisponible(lot) {
  if (!lot) return false;
  if (lot.illimite === true) return true;
  return Number(lot.quantiteRestante) > 0;
}

/** Sous-ensemble affichable de la roue. */
export function lotsDisponibles(lots) {
  return (lots || []).filter(lotDisponible);
}

/** Un libellé contenant « rejou » relance un tour au lieu d'attribuer un lot. */
export function estRejouer(libelle) {
  return /rejou/i.test(String(libelle || ''));
}

/** Mélange une copie du tableau : la position des lots change à chaque partie (R4.8). */
export function melanger(lots) {
  const copie = [...(lots || [])];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}
