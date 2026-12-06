/**
 * Point d'accès unique au projet Supabase.
 *
 * Aucun autre module n'importe le client directement : tout passe par les
 * services de ce dossier, ce qui laisse la possibilité de changer de
 * fournisseur sans toucher à l'interface ni au domaine.
 */

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm';
import { SUPABASE_URL, SUPABASE_CLE_ANON, configurationPresente } from '../config/supabase.js';

/** Erreur métier remontée à l'interface, avec un message lisible par un humain. */
export class ErreurDonnees extends Error {
  constructor(message, cause) {
    super(message);
    this.name = 'ErreurDonnees';
    this.cause = cause;
  }
}

let client = null;

/**
 * Retourne le client Supabase, créé une seule fois.
 * @throws {ErreurDonnees} si le projet n'est pas configuré.
 */
export function obtenirClient() {
  if (!configurationPresente()) {
    throw new ErreurDonnees(
      "L'application n'est reliée à aucune base de données. " +
      'Renseignez SUPABASE_URL et SUPABASE_CLE_ANON dans src/config/supabase.js.'
    );
  }
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_CLE_ANON, {
      auth: {
        // La session d'administration survit à un rafraîchissement de page,
        // mais rien de la configuration du quiz n'est stocké localement.
        persistSession: true,
        autoRefreshToken: true,
        storageKey: 'craaq_admin_session'
      }
    });
  }
  return client;
}

/**
 * Déroule une requête Supabase et transforme l'erreur technique en message
 * utilisable dans l'interface.
 * @param {Promise<{data: any, error: any}>} requete
 * @param {string} contexte  Ce que l'on tentait de faire, à la première personne du pluriel.
 */
export async function executer(requete, contexte) {
  let reponse;
  try {
    reponse = await requete;
  } catch (cause) {
    throw new ErreurDonnees(`${contexte} a échoué : le serveur est injoignable.`, cause);
  }
  if (reponse.error) {
    throw new ErreurDonnees(`${contexte} a échoué : ${reponse.error.message}`, reponse.error);
  }
  return reponse.data;
}
