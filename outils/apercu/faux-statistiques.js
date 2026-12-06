/** Doublure du compteur de redirections, pour l'aperçu local. */
let compteur = 0;

export async function incrementerRedirection() {
  compteur += 1;
  console.info('[aperçu] redirections vers Mailchimp :', compteur);
  return compteur;
}

export async function lireRedirections() {
  return { valeur: compteur, majLe: new Date().toISOString() };
}
