/**
 * Règles du quiz. Fonctions pures : aucune dépendance au DOM ni au réseau.
 */

/** Questions triées par ordre croissant, sans modifier le tableau source. */
export function questionsTriees(questions) {
  return [...(questions || [])].sort((a, b) => Number(a.ordre) - Number(b.ordre));
}

/** Index de la bonne réponse d'une question, ou -1. */
export function indexBonneReponse(question) {
  return (question?.options || []).findIndex((o) => o.correcte === true);
}

/** Pourcentage de bonnes réponses, arrondi à l'entier. 0 si le quiz est vide. */
export function pourcentage(score, total) {
  if (!total) return 0;
  return Math.round((score / total) * 100);
}

/** Le participant a-t-il atteint le seuil ? */
export function estReussi(score, total, seuilReussite) {
  return pourcentage(score, total) >= Number(seuilReussite);
}

/**
 * Remplace le jeton {seuil} du texte d'accueil par le seuil réel.
 * Le seuil n'est jamais codé en dur dans l'interface (R2.4).
 */
export function appliquerSeuil(texte, seuilReussite) {
  return String(texte || '').replace(/\{seuil\}/g, `${Number(seuilReussite)}%`);
}
