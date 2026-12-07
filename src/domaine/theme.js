/**
 * Thème de l'interface : la règle, pas l'apparence.
 *
 * Ce module ne connaît que les noms de thème admis et la façon de ramener une
 * valeur inattendue à quelque chose d'utilisable. Les couleurs et la pose de
 * l'attribut sur le document appartiennent à src/ui/theme.js ; la contrainte
 * équivalente côté base est dans supabase/migrations/0007_theme.sql.
 */

/** Thème appliqué tant que la base n'a rien dit, et repli de toute valeur inconnue. */
export const THEME_PAR_DEFAUT = 'clair';

/** Noms de thème admis, dans l'ordre d'affichage dans l'administration. */
export const NOMS_THEMES = ['clair', 'sombre'];

/** Vrai si `nom` désigne un thème existant. */
export function themeConnu(nom) {
  return NOMS_THEMES.includes(String(nom));
}

/** Ramène toute valeur inattendue au thème par défaut, sans jamais échouer. */
export function normaliserTheme(nom) {
  return themeConnu(nom) ? String(nom) : THEME_PAR_DEFAUT;
}
