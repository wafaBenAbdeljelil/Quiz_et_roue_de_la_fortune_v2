/** Doublure de l'authentification, pour l'aperçu local. Mot de passe : apercu */
let session = null;
const ecouteurs = new Set();

function prevenir() { ecouteurs.forEach((f) => f(session)); }

export async function sessionCourante() { return session; }

export async function connexion(courriel, motDePasse) {
  await new Promise((r) => setTimeout(r, 150));
  if (motDePasse !== 'apercu') throw new Error('Adresse courriel ou mot de passe incorrect.');
  session = { courriel: String(courriel || 'apercu@craaq.test') };
  prevenir();
  return session;
}

export async function deconnexion() { session = null; prevenir(); }

export function surChangementSession(rappel) {
  ecouteurs.add(rappel);
  return () => ecouteurs.delete(rappel);
}

export async function changerMotDePasse(nouveau) {
  await new Promise((r) => setTimeout(r, 150));
  console.info('[aperçu] mot de passe changé (longueur %d)', String(nouveau).length);
}
