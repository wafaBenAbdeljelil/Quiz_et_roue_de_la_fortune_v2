/**
 * Interface d'administration.
 *
 * Page distincte de l'interface cliente (/admin/), protégée par Supabase Auth.
 * Aucun lien n'y mène depuis le parcours visiteur.
 *
 * Elle ne gère plus de prospects : les données personnelles des participants
 * sont collectées et conservées exclusivement par Mailchimp.
 */

import { $, $$, creer, vider, montrer, afficherEcran, rendreAvis, pendant } from '../ui/dom.js';
import { appliquerTheme, normaliserTheme } from '../ui/theme.js';
import { VERSION_REPLI } from '../config/application.js';
import {
  chargerConfiguration, enregistrerReglages, enregistrerQuestions,
  enregistrerLots, reinitialiserQuantites
} from '../data/configuration.js';
import { lireRedirections } from '../data/statistiques.js';
import {
  sessionCourante, connexion, deconnexion, changerMotDePasse, surChangementSession
} from '../data/authentification.js';
import { construireUrl } from '../integrations/mailchimp.js';
import {
  validerReglages, validerQuestions, validerLots
} from '../domaine/validation.js';
import { appliquerSeuil } from '../domaine/quiz.js';
import { LIBELLE_TOUR_SUPPLEMENTAIRE } from '../domaine/roue.js';

const contenu = $('#contenu');

/** Brouillon de travail : la base n'est touchée qu'à l'enregistrement. */
let brouillon = null;

/* =============================================================================
   Démarrage et authentification
   ========================================================================== */

async function demarrer() {
  $('#pied-version').textContent = `Version ${brouillon?.version || VERSION_REPLI}`;
  afficherEcran(contenu, 'chargement');
  try {
    const session = await sessionCourante();
    if (session) await ouvrirAdministration(session);
    else afficherConnexion();
  } catch (erreur) {
    afficherIndisponible(erreur);
  }
}

function afficherConnexion() {
  montrer($('#bloc-compte'), false);
  montrer($('#connexion-erreur'), false);
  afficherEcran(contenu, 'connexion');
  $('#connexion-courriel').focus();
}

function afficherIndisponible(erreur) {
  $('#indisponible-message').textContent =
    erreur?.message || 'La base de données est injoignable.';
  afficherEcran(contenu, 'indisponible');
}

async function seConnecter(evenement) {
  evenement.preventDefault();
  const bouton = $('#connexion-valider');
  montrer($('#connexion-erreur'), false);

  await pendant(bouton, async () => {
    try {
      const session = await connexion($('#connexion-courriel').value, $('#connexion-mot-de-passe').value);
      $('#connexion-mot-de-passe').value = '';
      await ouvrirAdministration(session);
    } catch (erreur) {
      rendreAvis($('#connexion-erreur'), 'erreur', null, [erreur.message]);
    }
  }, 'Connexion…');
}

let desabonner = null;

/** Une session expirée renvoie immédiatement à l'écran de connexion. */
function surveillerSession() {
  if (desabonner) return;
  desabonner = surChangementSession((session) => {
    if (!session && brouillon !== null) {
      brouillon = null;
      afficherConnexion();
    }
  });
}

async function ouvrirAdministration(session) {
  afficherEcran(contenu, 'chargement');
  try {
    brouillon = await chargerConfiguration();
  } catch (erreur) {
    afficherIndisponible(erreur);
    return;
  }

  $('#compte-courriel').textContent = session.courriel;
  montrer($('#bloc-compte'), true);
  $('#pied-version').textContent = `Version ${brouillon.version || VERSION_REPLI}`;

  appliquerTheme(brouillon.theme);
  rendreReglages();
  rendreQuestions();
  rendreLots();
  rendreTheme();
  rendreMailchimp();
  void rendreStatistiques();
  surveillerSession();

  afficherEcran(contenu, 'admin');
}

async function seDeconnecter() {
  await deconnexion();
  brouillon = null;
  afficherConnexion();
}

/* =============================================================================
   Navigation latérale
   ========================================================================== */

function activerSection(nom) {
  $$('.nav-item').forEach((b) => b.classList.toggle('actif', b.dataset.section === nom));
  $$('.panneau .section').forEach((s) => montrer(s, s.dataset.section === nom));
}

/* =============================================================================
   Statistiques
   ========================================================================== */

async function rendreStatistiques() {
  const tuile = $('#stat-redirections');
  const maj = $('#stat-maj');
  tuile.textContent = '…';
  try {
    const { valeur, majLe } = await lireRedirections();
    tuile.textContent = new Intl.NumberFormat('fr-CA').format(valeur);
    maj.textContent = majLe
      ? `Dernière redirection : ${new Date(majLe).toLocaleString('fr-CA')}`
      : 'Aucune redirection enregistrée pour le moment.';
  } catch (erreur) {
    tuile.textContent = '—';
    maj.textContent = erreur.message;
  }
}

/* =============================================================================
   Réglages généraux
   ========================================================================== */

function rendreReglages() {
  $('#reglage-titre').value = brouillon.accueilTitre;
  $('#reglage-texte').value = brouillon.accueilTexte;
  $('#reglage-seuil').value = brouillon.seuilReussite;
  $('#reglage-version').value = brouillon.version;
  majApercuAccueil();
}

function majApercuAccueil() {
  $('#reglage-apercu').textContent =
    appliquerSeuil($('#reglage-texte').value, Number($('#reglage-seuil').value));
}

async function enregistrerAccueil(bouton) {
  const candidat = {
    ...brouillon,
    accueilTitre: $('#reglage-titre').value.trim(),
    accueilTexte: $('#reglage-texte').value.trim(),
    seuilReussite: Number($('#reglage-seuil').value),
    version: $('#reglage-version').value.trim()
  };

  const verif = validerReglages(candidat);
  if (!verif.valide) {
    rendreAvis($('#avis-accueil'), 'erreur', 'Enregistrement impossible :', verif.erreurs);
    return;
  }

  await pendant(bouton, async () => {
    try {
      const enregistre = await enregistrerReglages(candidat);
      Object.assign(brouillon, enregistre);
      $('#pied-version').textContent = `Version ${brouillon.version}`;
      rendreAvis($('#avis-accueil'), 'succes', 'Enregistré.', []);
    } catch (erreur) {
      rendreAvis($('#avis-accueil'), 'erreur', null, [erreur.message]);
    }
  }, 'Enregistrement…');
}

/* =============================================================================
   Questions
   ========================================================================== */

function rendreQuestions() {
  const liste = vider($('#liste-questions'));
  $('#compte-questions').textContent = String(brouillon.questions.length);

  if (brouillon.questions.length === 0) {
    liste.appendChild(creer('p', 'note', 'Aucune question. Le quiz doit en comporter au moins une.'));
    return;
  }

  brouillon.questions.forEach((question, index) => {
    liste.appendChild(rendreBlocQuestion(question, index));
  });
}

function rendreBlocQuestion(question, index) {
  const bloc = creer('div', 'bloc');

  const entete = creer('div', 'bloc-entete');
  entete.appendChild(creer('span', 'rang', `Question ${index + 1}`));
  const outils = creer('div', 'bloc-outils');
  outils.appendChild(boutonOutil('↑', 'Monter', index === 0, () => deplacerQuestion(index, -1)));
  outils.appendChild(boutonOutil('↓', 'Descendre', index === brouillon.questions.length - 1, () => deplacerQuestion(index, 1)));
  outils.appendChild(boutonOutil('Supprimer', 'Supprimer la question', false, () => supprimerQuestion(index), true));
  entete.appendChild(outils);
  bloc.appendChild(entete);

  const champEnonce = creer('div', 'champ');
  champEnonce.appendChild(creer('label', null, 'Énoncé', { for: `enonce-${index}` }));
  const enonce = creer('input', null, null, { type: 'text', id: `enonce-${index}`, value: question.enonce });
  enonce.value = question.enonce;
  enonce.addEventListener('input', () => { question.enonce = enonce.value; });
  champEnonce.appendChild(enonce);
  bloc.appendChild(champEnonce);

  question.options.forEach((option, indexOption) => {
    bloc.appendChild(rendreLigneOption(question, option, index, indexOption));
  });

  const outilsOptions = creer('div', 'actions gauche');
  outilsOptions.appendChild(boutonOutil('+ Ajouter une option', null, false, () => {
    question.options.push({ id: `o${question.options.length + 1}`, texte: '', detail: '', correcte: false });
    rendreQuestions();
  }));
  bloc.appendChild(outilsOptions);

  return bloc;
}

function rendreLigneOption(question, option, indexQuestion, indexOption) {
  const ligne = creer('div', 'ligne-option');

  const marqueur = creer('div', 'marqueur');
  const radio = creer('input', null, null, {
    type: 'radio',
    name: `bonne-${indexQuestion}`,
    id: `bonne-${indexQuestion}-${indexOption}`
  });
  radio.checked = option.correcte === true;
  radio.addEventListener('change', () => {
    question.options.forEach((o) => { o.correcte = false; });
    option.correcte = true;
  });
  marqueur.appendChild(radio);
  marqueur.appendChild(creer('label', null, 'Bonne', { for: `bonne-${indexQuestion}-${indexOption}` }));
  ligne.appendChild(marqueur);

  const colonne = creer('div');

  const champTexte = creer('div', 'champ');
  const texte = creer('input', null, null, { type: 'text', 'aria-label': `Texte de l’option ${indexOption + 1}` });
  texte.value = option.texte;
  texte.addEventListener('input', () => { option.texte = texte.value; });
  champTexte.appendChild(texte);
  colonne.appendChild(champTexte);

  const champDetail = creer('div', 'champ');
  champDetail.appendChild(creer('div', 'aide', 'Explication affichée au participant qui choisit cette option.'));
  const detail = creer('textarea', null, null, { rows: 2, 'aria-label': `Explication de l’option ${indexOption + 1}` });
  detail.value = option.detail || '';
  detail.addEventListener('input', () => { option.detail = detail.value; });
  champDetail.appendChild(detail);
  colonne.appendChild(champDetail);

  if (question.options.length > 2) {
    const retrait = creer('div', 'actions gauche');
    retrait.appendChild(boutonOutil('Retirer cette option', null, false, () => {
      question.options.splice(indexOption, 1);
      rendreQuestions();
    }, true));
    colonne.appendChild(retrait);
  }

  ligne.appendChild(colonne);
  return ligne;
}

function deplacerQuestion(index, sens) {
  const cible = index + sens;
  if (cible < 0 || cible >= brouillon.questions.length) return;
  const [q] = brouillon.questions.splice(index, 1);
  brouillon.questions.splice(cible, 0, q);
  rendreQuestions();
}

function supprimerQuestion(index) {
  brouillon.questions.splice(index, 1);
  rendreQuestions();
}

function ajouterQuestion() {
  brouillon.questions.push({
    id: null,
    ordre: brouillon.questions.length + 1,
    enonce: '',
    options: [
      { id: 'o1', texte: '', detail: '', correcte: true },
      { id: 'o2', texte: '', detail: '', correcte: false }
    ]
  });
  rendreQuestions();
}

async function sauvegarderQuestions(bouton) {
  const verif = validerQuestions(brouillon.questions);
  if (!verif.valide) {
    rendreAvis($('#avis-questions'), 'erreur', 'Enregistrement impossible :', verif.erreurs);
    return;
  }
  await pendant(bouton, async () => {
    try {
      brouillon.questions = await enregistrerQuestions(brouillon.questions);
      rendreQuestions();
      rendreAvis($('#avis-questions'), 'succes', 'Questions enregistrées.', []);
    } catch (erreur) {
      rendreAvis($('#avis-questions'), 'erreur', null, [erreur.message]);
    }
  }, 'Enregistrement…');
}

/* =============================================================================
   Lots de la roue
   ========================================================================== */

function rendreLots() {
  const liste = vider($('#liste-lots'));
  $('#compte-lots').textContent = String(brouillon.lots.length);

  brouillon.lots.forEach((lot, index) => {
    // Un choix « tour supplémentaire » porte toujours le même libellé. Le texte
    // qu'il remplace est mis de côté, pour revenir si la case est décochée.
    if (lot.rejouer && lot.libelle !== LIBELLE_TOUR_SUPPLEMENTAIRE) {
      if (lot.libelleAvant === undefined) lot.libelleAvant = lot.libelle;
      lot.libelle = LIBELLE_TOUR_SUPPLEMENTAIRE;
    }

    const bloc = creer('div', 'bloc');

    const entete = creer('div', 'bloc-entete');
    entete.appendChild(creer('span', 'rang', `Choix ${index + 1}`));
    const outils = creer('div', 'bloc-outils');
    outils.appendChild(boutonOutil('↑', 'Monter', index === 0, () => deplacerLot(index, -1)));
    outils.appendChild(boutonOutil('↓', 'Descendre', index === brouillon.lots.length - 1, () => deplacerLot(index, 1)));
    outils.appendChild(boutonOutil('Supprimer', 'Supprimer le choix', false, () => {
      brouillon.lots.splice(index, 1);
      rendreLots();
    }, true));
    entete.appendChild(outils);
    bloc.appendChild(entete);

    const grille = creer('div', 'grille-2');

    const champLibelle = creer('div', 'champ');
    champLibelle.appendChild(creer('label', null, 'Libellé', { for: `lot-libelle-${index}` }));
    if (lot.rejouer) {
      champLibelle.appendChild(creer('div', 'aide',
        'Imposé par « Tour supplémentaire » : décochez la case pour le modifier.'));
    }
    const libelle = creer('input', null, null, { type: 'text', id: `lot-libelle-${index}` });
    libelle.value = lot.libelle;
    libelle.disabled = lot.rejouer;
    libelle.addEventListener('input', () => { lot.libelle = libelle.value; });
    champLibelle.appendChild(libelle);
    grille.appendChild(champLibelle);

    const champQuantite = creer('div', 'champ');
    champQuantite.appendChild(creer('label', null, 'Quantité totale', { for: `lot-quantite-${index}` }));
    champQuantite.appendChild(creer('div', 'aide',
      lot.illimite ? 'Illimité : aucune quantité à saisir.' : `Restant actuellement : ${lot.quantiteRestante ?? 0}`));
    const quantite = creer('input', null, null, {
      type: 'number', id: `lot-quantite-${index}`, min: 1, step: 1
    });
    quantite.value = lot.quantiteInitiale ?? '';
    quantite.disabled = lot.illimite;
    quantite.addEventListener('input', () => {
      lot.quantiteInitiale = quantite.value === '' ? null : Number(quantite.value);
    });
    champQuantite.appendChild(quantite);
    grille.appendChild(champQuantite);

    bloc.appendChild(grille);

    const champCases = creer('div', 'champ');

    champCases.appendChild(caseACocher(
      `lot-illimite-${index}`, 'Lot illimité', lot.illimite,
      (coche) => {
        lot.illimite = coche;
        if (coche) { lot.quantiteInitiale = null; lot.quantiteRestante = null; }
        else if (lot.quantiteInitiale === null) { lot.quantiteInitiale = 1; lot.quantiteRestante = 1; }
        rendreLots();
      }
    ));

    champCases.appendChild(caseACocher(
      `lot-rejouer-${index}`, 'Tour supplémentaire (« rejouer »)', lot.rejouer,
      (coche) => {
        lot.rejouer = coche;
        // Au cochage, c'est le rendu qui impose le libellé et met l'ancien de côté.
        if (!coche) {
          lot.libelle = lot.libelleAvant ?? '';
          delete lot.libelleAvant;
        }
        rendreLots();
      }
    ));

    bloc.appendChild(champCases);

    liste.appendChild(bloc);
  });
}

/** Case à cocher étiquetée, telle qu'utilisée par les blocs de la roue. */
function caseACocher(id, texte, coche, auChangement) {
  const etiquette = creer('label', null, null, { for: id });
  const case_ = creer('input', null, null, { type: 'checkbox', id });
  case_.checked = Boolean(coche);
  case_.style.width = 'auto';
  case_.style.marginRight = '8px';
  case_.addEventListener('change', () => auChangement(case_.checked));
  etiquette.appendChild(case_);
  etiquette.appendChild(document.createTextNode(texte));
  return etiquette;
}

function deplacerLot(index, sens) {
  const cible = index + sens;
  if (cible < 0 || cible >= brouillon.lots.length) return;
  const [lot] = brouillon.lots.splice(index, 1);
  brouillon.lots.splice(cible, 0, lot);
  rendreLots();
}

function ajouterLot() {
  brouillon.lots.push({
    id: null,
    ordre: brouillon.lots.length + 1,
    libelle: '',
    illimite: false,
    rejouer: false,
    quantiteInitiale: 1,
    quantiteRestante: 1
  });
  rendreLots();
}

async function sauvegarderLots(bouton) {
  const verif = validerLots(brouillon.lots);
  if (!verif.valide) {
    rendreAvis($('#avis-roue'), 'erreur', 'Enregistrement impossible :', verif.erreurs);
    return;
  }
  await pendant(bouton, async () => {
    try {
      brouillon.lots = await enregistrerLots(brouillon.lots);
      rendreLots();
      rendreAvis($('#avis-roue'), 'succes', 'Roue enregistrée.', []);
    } catch (erreur) {
      rendreAvis($('#avis-roue'), 'erreur', null, [erreur.message]);
    }
  }, 'Enregistrement…');
}

async function remettreQuantites(bouton) {
  await pendant(bouton, async () => {
    try {
      await reinitialiserQuantites();
      brouillon = await chargerConfiguration();
      rendreLots();
      rendreAvis($('#avis-roue'), 'succes', 'Quantités remises à leur valeur initiale.', []);
    } catch (erreur) {
      rendreAvis($('#avis-roue'), 'erreur', null, [erreur.message]);
    }
  }, 'Remise à zéro…');
}

/* =============================================================================
   Mailchimp
   ========================================================================== */

function rendreMailchimp() {
  $('#reglage-mailchimp-url').value = brouillon.mailchimpUrl;
  $('#reglage-mailchimp-param').value = brouillon.mailchimpParamLot || '';
  majApercuMailchimp();
}

function majApercuMailchimp() {
  const url = construireUrl({
    mailchimpUrl: $('#reglage-mailchimp-url').value.trim(),
    mailchimpParamLot: $('#reglage-mailchimp-param').value.trim()
  }, 'Carte-cadeau');
  $('#mailchimp-apercu').textContent = url || '—';
  const lien = $('#mailchimp-tester');
  if (url) { lien.href = url; lien.removeAttribute('aria-disabled'); }
  else { lien.href = '#'; lien.setAttribute('aria-disabled', 'true'); }
}

async function enregistrerMailchimp(bouton) {
  const candidat = {
    ...brouillon,
    mailchimpUrl: $('#reglage-mailchimp-url').value.trim(),
    mailchimpParamLot: $('#reglage-mailchimp-param').value.trim() || null
  };

  const verif = validerReglages(candidat);
  if (!verif.valide) {
    rendreAvis($('#avis-mailchimp'), 'erreur', 'Enregistrement impossible :', verif.erreurs);
    return;
  }

  await pendant(bouton, async () => {
    try {
      Object.assign(brouillon, await enregistrerReglages(candidat));
      rendreAvis($('#avis-mailchimp'), 'succes', 'Enregistré.',
        ['Vérifiez l’adresse dans un onglet avant un événement.']);
    } catch (erreur) {
      rendreAvis($('#avis-mailchimp'), 'erreur', null, [erreur.message]);
    }
  }, 'Enregistrement…');
}

/* =============================================================================
   Thème

   Choisir une carte applique le thème tout de suite : l'administration sert
   elle-même d'aperçu. Le brouillon n'est touché qu'à l'enregistrement, pour
   que « Revenir au thème enregistré » ait quelque chose à restaurer.
   ========================================================================== */

function themeChoisi() {
  return normaliserTheme($('input[name="theme"]:checked')?.value);
}

function rendreTheme() {
  const theme = normaliserTheme(brouillon.theme);
  $$('input[name="theme"]').forEach((radio) => { radio.checked = radio.value === theme; });
  appliquerTheme(theme);
}

async function enregistrerTheme(bouton) {
  const candidat = { ...brouillon, theme: themeChoisi() };

  const verif = validerReglages(candidat);
  if (!verif.valide) {
    rendreAvis($('#avis-theme'), 'erreur', 'Enregistrement impossible :', verif.erreurs);
    return;
  }

  await pendant(bouton, async () => {
    try {
      Object.assign(brouillon, await enregistrerReglages(candidat));
      appliquerTheme(brouillon.theme);
      rendreAvis($('#avis-theme'), 'succes', 'Thème enregistré.',
        ['Il s’applique au quiz sur tous les appareils, au prochain chargement de la page.']);
    } catch (erreur) {
      rendreAvis($('#avis-theme'), 'erreur', null, [erreur.message]);
    }
  }, 'Enregistrement…');
}

/* =============================================================================
   Mot de passe
   ========================================================================== */

async function changerMonMotDePasse(bouton) {
  const nouveau = $('#mdp-nouveau').value;
  const confirmation = $('#mdp-confirmation').value;

  const erreurs = [];
  if (nouveau.length < 8) erreurs.push('Le nouveau mot de passe doit comporter au moins 8 caractères.');
  if (nouveau !== confirmation) erreurs.push('La confirmation ne correspond pas au nouveau mot de passe.');
  if (erreurs.length) {
    rendreAvis($('#avis-compte'), 'erreur', null, erreurs);
    return;
  }

  await pendant(bouton, async () => {
    try {
      await changerMotDePasse(nouveau);
      $('#mdp-nouveau').value = '';
      $('#mdp-confirmation').value = '';
      rendreAvis($('#avis-compte'), 'succes', 'Mot de passe modifié.', []);
    } catch (erreur) {
      rendreAvis($('#avis-compte'), 'erreur', null, [erreur.message]);
    }
  }, 'Modification…');
}

/* =============================================================================
   Sauvegarde de la configuration
   ========================================================================== */

function exporterConfiguration() {
  const contenuFichier = JSON.stringify({
    exporteLe: new Date().toISOString(),
    version: brouillon.version,
    reglages: {
      accueilTitre: brouillon.accueilTitre,
      accueilTexte: brouillon.accueilTexte,
      seuilReussite: brouillon.seuilReussite,
      theme: brouillon.theme,
      mailchimpUrl: brouillon.mailchimpUrl,
      mailchimpParamLot: brouillon.mailchimpParamLot
    },
    questions: brouillon.questions.map(({ ordre, enonce, options }) => ({ ordre, enonce, options })),
    lots: brouillon.lots.map(({ ordre, libelle, illimite, rejouer, quantiteInitiale }) =>
      ({ ordre, libelle, illimite, rejouer, quantiteInitiale }))
  }, null, 2);

  const lien = creer('a', null, null, {
    href: URL.createObjectURL(new Blob([contenuFichier], { type: 'application/json' })),
    download: `configuration-quiz-craaq-${new Date().toISOString().slice(0, 10)}.json`
  });
  document.body.appendChild(lien);
  lien.click();
  URL.revokeObjectURL(lien.href);
  lien.remove();

  rendreAvis($('#avis-sauvegarde'), 'succes', 'Configuration exportée.', []);
}

async function importerConfiguration(fichier) {
  const avis = $('#avis-sauvegarde');
  let donnees;
  try {
    donnees = JSON.parse(await fichier.text());
  } catch {
    rendreAvis(avis, 'erreur', null, ['Le fichier n’est pas un JSON valide.']);
    return;
  }

  const reglages = { ...brouillon, ...(donnees.reglages || {}), version: donnees.version || brouillon.version };
  const questions = Array.isArray(donnees.questions) ? donnees.questions : null;
  const lots = Array.isArray(donnees.lots)
    ? donnees.lots.map((l) => ({
      ...l,
      rejouer: Boolean(l.rejouer),
      quantiteRestante: l.illimite ? null : l.quantiteInitiale
    }))
    : null;

  const erreurs = [
    ...validerReglages(reglages).erreurs,
    ...(questions ? validerQuestions(questions).erreurs : ['Le fichier ne contient aucune question.']),
    ...(lots ? validerLots(lots).erreurs : ['Le fichier ne contient aucun lot.'])
  ];
  if (erreurs.length) {
    rendreAvis(avis, 'erreur', 'Import refusé :', erreurs);
    return;
  }

  try {
    await enregistrerReglages(reglages);
    await enregistrerQuestions(questions);
    await enregistrerLots(lots);
    brouillon = await chargerConfiguration();
    rendreReglages();
    rendreQuestions();
    rendreLots();
    rendreTheme();
    rendreMailchimp();
    rendreAvis(avis, 'succes', 'Configuration importée.',
      ['Les quantités restantes ont été remises à la quantité totale de chaque lot.']);
  } catch (erreur) {
    rendreAvis(avis, 'erreur', null, [erreur.message]);
  }
}

/* =============================================================================
   Petits utilitaires d'interface
   ========================================================================== */

function boutonOutil(texte, titre, desactive, action, rouge = false) {
  const bouton = creer('button', `bouton ${rouge ? 'danger' : 'discret'} petit`, texte, {
    type: 'button', title: titre, 'aria-label': titre || undefined
  });
  bouton.disabled = Boolean(desactive);
  bouton.addEventListener('click', action);
  return bouton;
}

/* =============================================================================
   Liaisons
   ========================================================================== */

$('#formulaire-connexion').addEventListener('submit', seConnecter);
$('#deconnexion').addEventListener('click', seDeconnecter);
$('#indisponible-reessayer').addEventListener('click', demarrer);

$$('.nav-item').forEach((bouton) => {
  bouton.addEventListener('click', () => activerSection(bouton.dataset.section));
});

$('#stat-rafraichir').addEventListener('click', rendreStatistiques);

$('#reglage-texte').addEventListener('input', majApercuAccueil);
$('#reglage-seuil').addEventListener('input', majApercuAccueil);
$('#accueil-enregistrer').addEventListener('click', (e) => enregistrerAccueil(e.currentTarget));

$('#questions-ajouter').addEventListener('click', ajouterQuestion);
$('#questions-enregistrer').addEventListener('click', (e) => sauvegarderQuestions(e.currentTarget));

$('#lots-ajouter').addEventListener('click', ajouterLot);
$('#lots-enregistrer').addEventListener('click', (e) => sauvegarderLots(e.currentTarget));
$('#lots-reinitialiser').addEventListener('click', (e) => remettreQuantites(e.currentTarget));

$$('input[name="theme"]').forEach((radio) => {
  radio.addEventListener('change', () => appliquerTheme(radio.value));
});
$('#theme-enregistrer').addEventListener('click', (e) => enregistrerTheme(e.currentTarget));
$('#theme-annuler').addEventListener('click', () => {
  rendreTheme();
  rendreAvis($('#avis-theme'), 'info', 'Thème enregistré rétabli.', []);
});

$('#reglage-mailchimp-url').addEventListener('input', majApercuMailchimp);
$('#reglage-mailchimp-param').addEventListener('input', majApercuMailchimp);
$('#mailchimp-enregistrer').addEventListener('click', (e) => enregistrerMailchimp(e.currentTarget));

$('#mdp-enregistrer').addEventListener('click', (e) => changerMonMotDePasse(e.currentTarget));

$('#config-exporter').addEventListener('click', exporterConfiguration);
$('#config-importer-bouton').addEventListener('click', () => $('#config-importer').click());
$('#config-importer').addEventListener('change', (e) => {
  const fichier = e.target.files?.[0];
  if (fichier) void importerConfiguration(fichier);
  e.target.value = '';
});

demarrer();
