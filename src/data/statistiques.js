/**
 * Compteurs agrégés. Aucune donnée personnelle, aucun horodatage individuel :
 * seul un entier est incrémenté.
 */

import { obtenirClient, executer } from './client.js';
import { CLE_STAT_REDIRECTIONS } from '../config/application.js';

/**
 * Incrémente le compteur de redirections vers Mailchimp.
 *
 * Volontairement tolérant à l'échec : la statistique ne doit jamais empêcher
 * un participant d'atteindre le formulaire. L'appelant ouvre Mailchimp d'abord
 * et n'attend pas cette promesse.
 *
 * @returns {Promise<?number>} la nouvelle valeur, ou null si l'enregistrement a échoué.
 */
export async function incrementerRedirection() {
  try {
    const bd = obtenirClient();
    const { data, error } = await bd.rpc('incrementer_redirection');
    if (error) throw error;
    return Number(data);
  } catch (erreur) {
    // Journalisé pour le diagnostic, jamais remonté au participant.
    console.warn('Compteur de redirections non enregistré :', erreur?.message || erreur);
    return null;
  }
}

/** Lit le compteur de redirections (administration, session authentifiée). */
export async function lireRedirections() {
  const bd = obtenirClient();
  const ligne = await executer(
    bd.from('statistiques').select('valeur, maj_le').eq('cle', CLE_STAT_REDIRECTIONS).maybeSingle(),
    'La lecture des statistiques'
  );
  return {
    valeur: ligne ? Number(ligne.valeur) : 0,
    majLe: ligne ? ligne.maj_le : null
  };
}
