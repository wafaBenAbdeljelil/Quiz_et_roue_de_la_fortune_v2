/**
 * Intégration Mailchimp — unique point de contact de l'application avec le
 * formulaire d'inscription.
 *
 * Mailchimp est le SEUL référentiel des participants : aucune donnée
 * personnelle n'est collectée, stockée ni journalisée par cette application.
 *
 * -----------------------------------------------------------------------------
 * TRANSMISSION DU LOT GAGNÉ — solution temporaire, à remplacer
 * -----------------------------------------------------------------------------
 * Constat vérifié sur les trois surfaces du formulaire CRAAQ :
 *
 *   • la page d'atterrissage  mailchi.mp/578881cc5d7e/j37k0bm745
 *     ignore tout paramètre d'URL (champs rendus côté client) ;
 *   • le formulaire hébergé moderne (« Intuit »)
 *     craaq.us20.list-manage.com/subscribe?u=...&id=ab7d47d774
 *     l'ignore également (champs rendus en Shadow DOM) ;
 *   • le même formulaire en mode historique, avec &legacy_form=1,
 *     préremplit bien FNAME, LNAME et EMAIL depuis l'URL, sans déclencher
 *     de soumission automatique.
 *
 * Le préremplissage n'est donc possible que sur la variante « legacy_form ».
 * Pour cette raison, l'adresse du formulaire ET le nom du paramètre recevant
 * le lot sont tous deux stockés en base (app_config.mailchimp_url et
 * app_config.mailchimp_param_lot), modifiables depuis l'administration :
 *
 *   mailchimp_param_lot = NULL      -> redirection simple, lot non transmis
 *   mailchimp_param_lot = 'LNAME'   -> lot écrit dans le champ « Nom »
 *                                      (écrase le vrai nom du participant)
 *   mailchimp_param_lot = 'LOT'     -> cible définitive, dès qu'un champ de
 *                                      fusion dédié existe dans l'audience
 *
 * Le jour où ce champ dédié existera, seul ce fichier et une ligne de
 * configuration seront concernés.
 */

import { incrementerRedirection } from '../data/statistiques.js';

/** Valeur transmise lorsque le participant n'a gagné aucun lot. */
export const LIBELLE_AUCUN_LOT = 'Aucun lot';

/**
 * Construit l'adresse du formulaire, avec le lot en paramètre si la
 * configuration l'autorise.
 *
 * @param {{mailchimpUrl: string, mailchimpParamLot: ?string}} reglages
 * @param {?string} lotLibelle  libellé du lot gagné, ou null.
 * @returns {string}
 */
export function construireUrl(reglages, lotLibelle) {
  const base = String(reglages?.mailchimpUrl || '').trim();
  const parametre = String(reglages?.mailchimpParamLot || '').trim();

  if (!base) return '';
  if (!parametre) return base;

  let url;
  try {
    url = new URL(base);
  } catch {
    // Adresse illisible : on ne fabrique rien, on redirige tel quel.
    return base;
  }

  url.searchParams.set(parametre, lotLibelle || LIBELLE_AUCUN_LOT);
  return url.toString();
}

/**
 * Ouvre le formulaire dans un nouvel onglet, puis enregistre la redirection.
 *
 * L'ordre compte : `window.open` doit être appelé de façon synchrone dans le
 * gestionnaire de clic, sinon le bloqueur de fenêtres du navigateur
 * l'intercepte. L'enregistrement de la statistique part ensuite, sans être
 * attendu — un échec de comptage ne doit jamais priver un participant du
 * formulaire.
 *
 * POURQUOI « noopener » N'EST PAS PASSÉ EN OPTION
 * La spécification HTML impose à `window.open` de renvoyer null dès que
 * l'option « noopener » est demandée (« noreferrer » l'implique), que l'onglet
 * se soit ouvert ou non. Avec `window.open(url, '_blank', 'noopener,noreferrer')`
 * le retour était donc TOUJOURS null, et l'appelant annonçait un blocage à
 * chaque participant, même quand le formulaire s'ouvrait normalement.
 * On ouvre donc sans option, puis on coupe le lien avec la page d'origine :
 * même protection, mais la référence renvoyée reste exploitable et null
 * redevient le signe d'un vrai blocage.
 *
 * @param {{mailchimpUrl: string, mailchimpParamLot: ?string}} reglages
 * @param {?string} lotLibelle
 * @returns {{url: string, ouvert: boolean}} ouvert vaut false si le navigateur
 *          a bloqué la fenêtre : l'appelant doit alors proposer un lien manuel.
 */
export function ouvrirFormulaire(reglages, lotLibelle) {
  const url = construireUrl(reglages, lotLibelle);
  if (!url) return { url: '', ouvert: false };

  const fenetre = window.open(url, '_blank');
  if (fenetre) {
    try {
      // Le formulaire ne doit pas pouvoir piloter la borne via window.opener.
      fenetre.opener = null;
    } catch {
      // Navigateur qui refuse l'affectation : l'onglet est ouvert, c'est l'essentiel.
    }
  }

  // Volontairement non attendu (« fire and forget »).
  void incrementerRedirection();

  return { url, ouvert: Boolean(fenetre) };
}
