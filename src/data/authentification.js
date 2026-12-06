/**
 * Authentification de l'administration, déléguée à Supabase Auth.
 *
 * Remplace le mot de passe haché en SHA-256 stocké dans la configuration de la
 * version 1.0, qui était lisible dans le code source du dépôt public.
 * Les comptes sont créés depuis le tableau de bord Supabase ; l'application
 * n'offre aucune inscription.
 */

import { obtenirClient, executer, ErreurDonnees } from './client.js';

/** @returns {Promise<?{courriel: string}>} la session en cours, ou null. */
export async function sessionCourante() {
  const bd = obtenirClient();
  const { data, error } = await bd.auth.getSession();
  if (error || !data.session) return null;
  return { courriel: data.session.user?.email || '' };
}

/**
 * Ouvre une session.
 * @throws {ErreurDonnees} message volontairement générique : on n'indique pas
 *         si c'est l'adresse ou le mot de passe qui est en cause.
 */
export async function connexion(courriel, motDePasse) {
  const bd = obtenirClient();
  const { data, error } = await bd.auth.signInWithPassword({
    email: String(courriel || '').trim(),
    password: String(motDePasse || '')
  });
  if (error) {
    throw new ErreurDonnees('Adresse courriel ou mot de passe incorrect.', error);
  }
  return { courriel: data.user?.email || '' };
}

/** Ferme la session. */
export async function deconnexion() {
  const bd = obtenirClient();
  await executer(bd.auth.signOut(), 'La déconnexion');
}

/** Prévient à chaque changement d'état de session (expiration comprise). */
export function surChangementSession(rappel) {
  const bd = obtenirClient();
  const { data } = bd.auth.onAuthStateChange((_evenement, session) => {
    rappel(session ? { courriel: session.user?.email || '' } : null);
  });
  return () => data.subscription.unsubscribe();
}

/**
 * Change le mot de passe du compte connecté.
 * La création et la suppression de comptes restent du ressort du tableau de
 * bord Supabase : l'application n'offre aucune inscription.
 */
export async function changerMotDePasse(nouveauMotDePasse) {
  const bd = obtenirClient();
  const { error } = await bd.auth.updateUser({ password: nouveauMotDePasse });
  if (error) throw new ErreurDonnees(`Le changement de mot de passe a échoué : ${error.message}`, error);
}
