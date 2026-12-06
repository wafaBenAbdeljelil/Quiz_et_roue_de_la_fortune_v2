/**
 * Utilitaires DOM. Volontairement minimaux : pas de framework, pas de
 * moteur de gabarits, et jamais d'innerHTML avec du contenu provenant de la
 * base — tout passe par textContent.
 */

export const $ = (selecteur, racine = document) => racine.querySelector(selecteur);
export const $$ = (selecteur, racine = document) => [...racine.querySelectorAll(selecteur)];

/** Crée un élément avec classe, texte et attributs. */
export function creer(balise, classe, texte, attributs) {
  const element = document.createElement(balise);
  if (classe) element.className = classe;
  if (texte !== undefined && texte !== null) element.textContent = texte;
  if (attributs) {
    for (const [nom, valeur] of Object.entries(attributs)) {
      if (valeur === null || valeur === undefined || valeur === false) continue;
      element.setAttribute(nom, valeur === true ? '' : String(valeur));
    }
  }
  return element;
}

/** Vide un conteneur. */
export function vider(element) {
  while (element.firstChild) element.removeChild(element.firstChild);
  return element;
}

/** Affiche ou masque, via la classe « cache ». */
export function montrer(element, visible = true) {
  element.classList.toggle('cache', !visible);
  return element;
}

/** N'affiche qu'un écran parmi un ensemble de sections. */
export function afficherEcran(racine, nomEcran) {
  $$('[data-ecran]', racine).forEach((section) => {
    montrer(section, section.dataset.ecran === nomEcran);
  });
}

/** Rend un bloc d'avis : type vaut info, attention, erreur ou succes. */
export function rendreAvis(conteneur, type, titre, messages = []) {
  vider(conteneur);
  conteneur.className = `avis ${type}`;
  if (titre) conteneur.appendChild(creer('strong', null, titre));
  if (messages.length === 1) {
    conteneur.appendChild(document.createTextNode(` ${messages[0]}`));
  } else if (messages.length > 1) {
    const liste = creer('ul');
    messages.forEach((m) => liste.appendChild(creer('li', null, m)));
    conteneur.appendChild(liste);
  }
  montrer(conteneur, true);
  return conteneur;
}

/** Remplace le contenu d'un conteneur par un indicateur de chargement. */
export function rendreChargement(conteneur, message = 'Chargement…') {
  vider(conteneur);
  const bloc = creer('div', 'chargement');
  bloc.appendChild(creer('div', 'rouet', null, { 'aria-hidden': 'true' }));
  bloc.appendChild(creer('p', null, message, { role: 'status', 'aria-live': 'polite' }));
  conteneur.appendChild(bloc);
  return conteneur;
}

/** Désactive un bouton le temps d'une action asynchrone, puis le restaure. */
export async function pendant(bouton, action, libelleEnCours) {
  const libelleInitial = bouton.textContent;
  bouton.disabled = true;
  if (libelleEnCours) bouton.textContent = libelleEnCours;
  try {
    return await action();
  } finally {
    bouton.disabled = false;
    bouton.textContent = libelleInitial;
  }
}
