/**
 * Parcours visiteur : accueil → quiz → résultat → roue → redirection Mailchimp.
 *
 * Ce module orchestre uniquement. Les règles sont dans src/domaine/, les accès
 * aux données dans src/data/, l'intégration externe dans src/integrations/.
 * Aucune donnée personnelle n'est lue, écrite ni conservée ici.
 */

import { $, creer, vider, montrer, afficherEcran, rendreAvis } from '../ui/dom.js';
import { RoueCanvas } from '../ui/roue-canvas.js';
import { appliquerTheme } from '../ui/theme.js';
import { SITE_CRAAQ, VERSION_REPLI } from '../config/application.js';
import { chargerConfiguration } from '../data/configuration.js';
import { consommerLot } from '../data/lots.js';
import { ouvrirFormulaire } from '../integrations/mailchimp.js';
import { questionsTriees, pourcentage, estReussi, appliquerSeuil } from '../domaine/quiz.js';
import { lotsDisponibles, estRejouer } from '../domaine/roue.js';

const LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const contenu = $('#contenu');

/** État d'une participation. Remis à neuf à chaque nouveau visiteur. */
const etat = {
  configuration: null,
  questions: [],
  index: 0,
  score: 0,
  reussi: false,
  lotGagne: null,
  redirectionFaite: false
};

let roue = null;

/* =============================================================================
   Démarrage
   ========================================================================== */

async function demarrer() {
  // Le pied de page est rendu avant toute requête : même en cas de panne,
  // le lien vers craaq.qc.ca et le numéro de version restent visibles.
  rendrePied();
  afficherEcran(contenu, 'chargement');
  try {
    etat.configuration = await chargerConfiguration();
    // Le thème est posé avant tout rendu : l'écran d'accueil s'affiche déjà
    // dans la bonne palette.
    appliquerTheme(etat.configuration.theme);
    rendrePied();
    rendreAccueil();
  } catch (erreur) {
    rendreIndisponible(erreur);
  }
}

function rendreIndisponible(erreur) {
  $('#indisponible-message').textContent =
    erreur?.message ||
    "La configuration du quiz n'a pas pu être chargée. Vérifiez la connexion au réseau.";
  afficherEcran(contenu, 'indisponible');
}

function rendrePied() {
  const lien = $('#lien-craaq');
  lien.href = SITE_CRAAQ.url;
  lien.textContent = SITE_CRAAQ.libelle;
  $('#pied-version').textContent = `Version ${etat.configuration?.version || VERSION_REPLI}`;
}

/* =============================================================================
   Accueil
   ========================================================================== */

function rendreAccueil() {
  const { accueilTitre, accueilTexte, seuilReussite } = etat.configuration;
  $('#accueil-titre').textContent = accueilTitre;
  // Le seuil est injecté, jamais codé en dur dans le texte (R2.4).
  $('#accueil-texte').textContent = appliquerSeuil(accueilTexte, seuilReussite);
  afficherEcran(contenu, 'accueil');
}

/* =============================================================================
   Quiz
   ========================================================================== */

function commencer() {
  etat.questions = questionsTriees(etat.configuration.questions);
  etat.index = 0;
  etat.score = 0;
  etat.reussi = false;
  etat.lotGagne = null;
  etat.redirectionFaite = false;
  afficherEcran(contenu, 'quiz');
  rendreQuestion();
}

function rendreQuestion() {
  const total = etat.questions.length;
  const question = etat.questions[etat.index];

  $('#quiz-numero').textContent = `Question ${etat.index + 1} sur ${total}`;
  $('#quiz-barre').style.width = `${(etat.index / total) * 100}%`;
  rendreScore();
  $('#quiz-question').textContent = question.enonce;

  montrer($('#quiz-detail'), false);
  montrer($('#quiz-suite'), false);

  const conteneur = vider($('#quiz-options'));
  question.options.forEach((option, i) => {
    const bouton = creer('button', 'option', null, { type: 'button' });
    bouton.appendChild(creer('span', 'lettre', LETTRES[i] || String(i + 1), { 'aria-hidden': 'true' }));
    bouton.appendChild(creer('span', null, option.texte));
    bouton.addEventListener('click', () => repondre(i));
    conteneur.appendChild(bouton);
  });
}

function rendreScore() {
  const pluriel = etat.score > 1 ? 's' : '';
  $('#quiz-score').textContent = `${etat.score} bonne${pluriel} réponse${pluriel}`;
}

function repondre(indexChoisi) {
  const question = etat.questions[etat.index];
  const option = question.options[indexChoisi];
  const boutons = [...$('#quiz-options').children];

  boutons.forEach((bouton, i) => {
    bouton.disabled = true;
    if (question.options[i].correcte === true) bouton.classList.add('bonne');
    else if (i === indexChoisi) bouton.classList.add('mauvaise');
  });

  if (option.correcte === true) etat.score += 1;
  // Le compteur suit la réponse immédiatement, sans attendre la question suivante.
  rendreScore();

  // Le détail affiché est celui de l'option choisie (R1.4).
  const detail = $('#quiz-detail');
  detail.className = `detail ${option.correcte ? '' : 'echoue'}`.trim();
  detail.textContent = option.detail || '';
  montrer(detail, Boolean(option.detail));

  const dernière = etat.index === etat.questions.length - 1;
  $('#quiz-suivant').textContent = dernière ? 'Voir mon résultat' : 'Question suivante';
  montrer($('#quiz-suite'), true);
  $('#quiz-suivant').focus();
}

function questionSuivante() {
  etat.index += 1;
  if (etat.index >= etat.questions.length) rendreResultat();
  else rendreQuestion();
}

/* =============================================================================
   Résultat
   ========================================================================== */

function rendreResultat() {
  const total = etat.questions.length;
  const seuil = etat.configuration.seuilReussite;
  etat.reussi = estReussi(etat.score, total, seuil);

  $('#resultat-score').textContent = `${etat.score} / ${total}`;
  $('#resultat-pourcentage').textContent = `${pourcentage(etat.score, total)} % de bonnes réponses`;
  $('#resultat-message').textContent = etat.reussi
    ? 'Bravo! Vous avez débloqué la roue de la fortune.'
    : `Il vous fallait ${seuil} % pour débloquer la roue. Merci d’avoir joué!`;
  $('#resultat-suite').textContent = etat.reussi ? 'Tourner la roue' : 'Continuer';

  afficherEcran(contenu, 'resultat');
  $('#resultat-suite').focus();
}

function apresResultat() {
  if (etat.reussi) rendreRoue();
  else rendreRedirection();
}

/* =============================================================================
   Roue
   ========================================================================== */

function rendreRoue() {
  const disponibles = lotsDisponibles(etat.configuration.lots);
  if (disponibles.length === 0) {
    // Impossible en principe (au moins un lot illimité est obligatoire),
    // mais on ne bloque jamais le visiteur.
    rendreRedirection();
    return;
  }

  afficherEcran(contenu, 'roue');
  if (!roue) roue = new RoueCanvas($('#roue-canvas'));
  roue.ajusterTaille();
  roue.preparer(disponibles);
  $('#roue-tourner').disabled = false;
}

function tournerRoue() {
  $('#roue-tourner').disabled = true;
  roue.tourner(afficherResultatRoue);
}

function afficherResultatRoue(lot) {
  const rejouer = estRejouer(lot);

  $('#modale-etiquette').textContent = rejouer ? 'OH!' : 'VOUS AVEZ GAGNÉ :';
  $('#modale-lot').textContent = lot.libelle;

  // Le clone reprend l'état du bouton précédent : un tour interrompu l'avait
  // laissé désactivé, ce qui grisait « Tourner à nouveau » au tour suivant.
  const bouton = $('#modale-bouton');
  const neuf = bouton.cloneNode(true);
  neuf.disabled = false;
  bouton.replaceWith(neuf);

  if (rejouer) {
    // Le décompte part dès l'arrêt de la roue, sans attendre le clic : le tour
    // supplémentaire est acquis au moment où le secteur sort.
    const decompte = consommerTourSupplementaire(lot);
    neuf.textContent = 'Tourner à nouveau';
    neuf.addEventListener('click', () => rejouerUnTour(neuf, decompte));
  } else {
    neuf.textContent = 'Continuer';
    neuf.addEventListener('click', () => attribuerLot(lot, neuf));
  }

  $('#modale-roue').classList.add('visible');
  neuf.focus();
}

/**
 * Retire un exemplaire du choix « tour supplémentaire ».
 *
 * Un tour supplémentaire illimité ne se décompte pas. Sinon le stock est
 * global comme pour les lots : s'il vient d'être épuisé ailleurs, ou si le
 * réseau est tombé, le tour reste acquis — on ne retire jamais au visiteur
 * ce que la roue vient de lui montrer — et le choix quitte la roue.
 */
async function consommerTourSupplementaire(lot) {
  if (lot.illimite) return;

  let resultat;
  try {
    resultat = await consommerLot(lot.id);
  } catch {
    return;
  }

  if (resultat === null) retirerLot(lot.id);
  else majStockLocal(resultat);
}

/**
 * Relance la roue. On attend le décompte lancé à l'arrêt du tour précédent,
 * pour que la roue soit redessinée avec le stock à jour : un choix tombé à
 * zéro ne doit pas réapparaître dans les secteurs.
 */
async function rejouerUnTour(bouton, decompte) {
  bouton.disabled = true;
  await decompte;
  fermerModale();

  const restants = lotsDisponibles(etat.configuration.lots);
  if (restants.length === 0) {
    // Impossible en principe (au moins un lot illimité est obligatoire).
    rendreRedirection();
    return;
  }
  roue.preparer(restants);
  $('#roue-tourner').disabled = false;
}

function fermerModale() {
  $('#modale-roue').classList.remove('visible');
}

/**
 * Décompte le lot en base. Le stock étant global, un autre appareil peut
 * l'avoir épuisé entre l'affichage et le clic : on relance alors un tirage
 * plutôt que d'attribuer un lot qui n'existe plus.
 */
async function attribuerLot(lot, bouton) {
  bouton.disabled = true;
  bouton.textContent = 'Un instant…';

  let resultat;
  try {
    resultat = await consommerLot(lot.id);
  } catch {
    // Réseau indisponible : on n'empêche pas le visiteur de continuer,
    // et on ne prétend pas avoir réservé un lot.
    resultat = null;
  }

  if (resultat === null) {
    bouton.disabled = false;
    retirerLot(lot.id);
    fermerModale();

    const restants = lotsDisponibles(etat.configuration.lots);
    if (restants.length === 0) {
      rendreRedirection();
      return;
    }
    roue.preparer(restants);
    $('#roue-tourner').disabled = false;
    return;
  }

  majStockLocal(resultat);
  etat.lotGagne = { id: resultat.id, libelle: resultat.libelle };
  fermerModale();
  rendreRedirection();
}

function retirerLot(lotId) {
  etat.configuration.lots = etat.configuration.lots.filter((l) => l.id !== lotId);
}

function majStockLocal({ id, quantiteRestante }) {
  const lot = etat.configuration.lots.find((l) => l.id === id);
  if (lot && !lot.illimite) lot.quantiteRestante = quantiteRestante;
}

/* =============================================================================
   Redirection vers Mailchimp
   ========================================================================== */

function rendreRedirection() {
  const gagne = Boolean(etat.lotGagne);

  $('#redirection-titre').textContent = gagne ? 'Félicitations!' : 'Merci d’avoir participé!';

  const bandeau = $('#redirection-lot');
  if (gagne) {
    $('#redirection-lot-valeur').textContent = etat.lotGagne.libelle;
    montrer(bandeau, true);
  } else {
    montrer(bandeau, false);
  }

  $('#redirection-texte').textContent = gagne
    ? 'Inscrivez-vous à l’infolettre du CRAAQ pour recevoir votre prix et rester à l’affût des nouveautés.'
    : 'Inscrivez-vous à l’infolettre du CRAAQ pour rester à l’affût des nouveautés.';

  $('#redirection-aller').textContent = gagne ? 'Recevoir mon prix' : 'M’inscrire à l’infolettre';
  montrer($('#redirection-avis'), false);
  etat.redirectionFaite = false;

  afficherEcran(contenu, 'redirection');
  $('#redirection-aller').focus();
}

function allerVersMailchimp() {
  // window.open doit rester synchrone dans le gestionnaire de clic.
  const { url, ouvert } = ouvrirFormulaire(etat.configuration, etat.lotGagne?.libelle || null);
  etat.redirectionFaite = true;

  const avis = $('#redirection-avis');
  if (!ouvert && url) {
    vider(avis);
    avis.className = 'avis attention';
    avis.appendChild(creer('strong', null, 'Le nouvel onglet a été bloqué. '));
    const lien = creer('a', null, 'Ouvrir le formulaire d’inscription',
      { href: url, target: '_blank', rel: 'noopener noreferrer' });
    avis.appendChild(lien);
    montrer(avis, true);
  } else {
    rendreAvis(avis, 'succes', 'Le formulaire s’est ouvert dans un nouvel onglet.',
      ['Revenez ici une fois votre inscription terminée.']);
  }
}

/**
 * Fin de participation : on recharge la configuration pour que le participant
 * suivant voie l'état réel du stock, mis à jour par toutes les bornes.
 */
async function terminer() {
  afficherEcran(contenu, 'chargement');
  try {
    etat.configuration = await chargerConfiguration();
    rendrePied();
  } catch {
    // Le rechargement a échoué : on repart sur la configuration déjà en mémoire
    // plutôt que de bloquer la borne entre deux visiteurs.
  }
  rendreAccueil();
}

/* =============================================================================
   Liaisons
   ========================================================================== */

$('#indisponible-reessayer').addEventListener('click', demarrer);
$('#accueil-commencer').addEventListener('click', commencer);
$('#quiz-suivant').addEventListener('click', questionSuivante);
$('#resultat-suite').addEventListener('click', apresResultat);
$('#roue-tourner').addEventListener('click', tournerRoue);
$('#redirection-aller').addEventListener('click', allerVersMailchimp);
$('#redirection-terminer').addEventListener('click', terminer);

demarrer();
