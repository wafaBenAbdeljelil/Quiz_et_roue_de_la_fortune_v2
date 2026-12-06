/**
 * Constantes de l'application qui ne dépendent pas de la base de données.
 *
 * Tout ce qui peut changer sans redéploiement (textes, seuil, lots, URL
 * Mailchimp, version) vit en base, pas ici. Ce fichier ne contient que des
 * valeurs structurelles.
 */

/** Site officiel du CRAAQ, ouvert dans un nouvel onglet depuis le pied de page. */
export const SITE_CRAAQ = {
  libelle: 'craaq.qc.ca',
  url: 'https://craaq.qc.ca'
};

/** Clé du compteur de redirections dans la table « statistiques ». */
export const CLE_STAT_REDIRECTIONS = 'redirections_mailchimp';

/**
 * Version de repli, utilisée uniquement si la base n'a pas encore été lue.
 * La valeur affichée au visiteur vient toujours de app_config.version.
 */
export const VERSION_REPLI = '2.0.0';
