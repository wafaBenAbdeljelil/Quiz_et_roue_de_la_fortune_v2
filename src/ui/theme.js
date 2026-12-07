/**
 * Apparence des deux thèmes, et application au document.
 *
 * Le nom du thème vient de la base (`app_config.theme`) et vaut pour tous les
 * appareils. Il est posé sur <html data-theme="…"> ; toute la bascule visuelle
 * se joue ensuite dans src/ui/theme.css, qui ne redéfinit que des jetons.
 *
 * Seule exception : la roue est peinte sur un canvas, hors de portée du CSS.
 * Sa palette est donc décrite ici, un jeu par thème.
 *
 * Les noms de thème eux-mêmes sont une règle, pas une apparence : ils vivent
 * dans src/domaine/theme.js.
 */

import { normaliserTheme } from '../domaine/theme.js';

export { THEME_PAR_DEFAUT, NOMS_THEMES, themeConnu, normaliserTheme } from '../domaine/theme.js';

/**
 * Apparence de chaque thème hors CSS.
 *
 * Dans `roue`, `secteurs` et `textes` se lisent ensemble, index par index :
 * chaque couleur de texte est celle qui reste lisible sur le secteur
 * correspondant. L'alternance clair/sombre évite que deux secteurs voisins se
 * confondent.
 */
export const THEMES = {
  clair: {
    libelle: 'Clair',
    roue: {
      secteurs: ['#74BE43', '#212529', '#A4D483', '#000000', '#C7E3AF', '#495057'],
      textes: ['#212529', '#FFFFFF', '#212529', '#FFFFFF', '#212529', '#FFFFFF'],
      police: "Inter, system-ui, 'Segoe UI', Arial, sans-serif",
      graisse: 600,
      anneau: '#FFFFFF'
    }
  },
  sombre: {
    libelle: 'Sombre',
    roue: {
      secteurs: ['#2E6B3E', '#A2D95A', '#1E4A2A', '#E0A82E', '#3E8E4E', '#7DB43C'],
      textes: ['#FFFFFF', '#1E3A16', '#FFFFFF', '#1E3A16', '#FFFFFF', '#1E3A16'],
      police: "'Segoe UI', Arial, sans-serif",
      graisse: 700,
      anneau: '#FFFFFF'
    }
  }
};

/**
 * Applique un thème au document. Retourne le nom réellement appliqué.
 * Appelée dès que la configuration est lue, et à chaque aperçu dans
 * l'administration.
 */
export function appliquerTheme(nom) {
  const theme = normaliserTheme(nom);
  document.documentElement.dataset.theme = theme;
  return theme;
}

/** Thème actuellement posé sur le document. */
export function themeApplique() {
  return normaliserTheme(document.documentElement.dataset.theme);
}

/** Palette de la roue correspondant à un thème (par défaut, celui appliqué). */
export function paletteRoue(nom = themeApplique()) {
  return THEMES[normaliserTheme(nom)].roue;
}
