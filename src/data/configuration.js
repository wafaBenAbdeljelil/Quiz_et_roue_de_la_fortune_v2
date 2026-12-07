/**
 * Lecture et écriture de la configuration : réglages généraux, questions, lots.
 * Seule source de vérité : la base distante. Rien n'est persisté côté navigateur.
 */

import { obtenirClient, executer } from './client.js';
import { normaliserTheme } from '../domaine/theme.js';

/**
 * @typedef {Object} Configuration
 * @property {string}  version
 * @property {string}  accueilTitre
 * @property {string}  accueilTexte
 * @property {number}  seuilReussite
 * @property {string}  theme
 * @property {string}  mailchimpUrl
 * @property {?string} mailchimpParamLot
 * @property {Array}   questions
 * @property {Array}   lots
 */

function versReglages(ligne) {
  return {
    version: ligne.version,
    accueilTitre: ligne.accueil_titre,
    accueilTexte: ligne.accueil_texte,
    seuilReussite: Number(ligne.seuil_reussite),
    // Une base d'avant la migration 0007 ne renvoie rien : on retombe sur le
    // thème par défaut plutôt que de casser l'affichage.
    theme: normaliserTheme(ligne.theme),
    mailchimpUrl: ligne.mailchimp_url,
    mailchimpParamLot: ligne.mailchimp_param_lot || null
  };
}

function versQuestion(ligne) {
  return {
    id: ligne.id,
    ordre: Number(ligne.ordre),
    enonce: ligne.enonce,
    options: Array.isArray(ligne.options) ? ligne.options : []
  };
}

function versLot(ligne) {
  return {
    id: ligne.id,
    ordre: Number(ligne.ordre),
    libelle: ligne.libelle,
    illimite: Boolean(ligne.illimite),
    rejouer: Boolean(ligne.rejouer),
    quantiteInitiale: ligne.quantite_initiale === null ? null : Number(ligne.quantite_initiale),
    quantiteRestante: ligne.quantite_restante === null ? null : Number(ligne.quantite_restante)
  };
}

/**
 * Charge l'intégralité de la configuration en trois requêtes parallèles.
 * @returns {Promise<Configuration>}
 */
export async function chargerConfiguration() {
  const bd = obtenirClient();

  const [reglages, questions, lots] = await Promise.all([
    executer(bd.from('app_config').select('*').eq('id', 'singleton').single(),
      'La lecture des réglages'),
    executer(bd.from('questions').select('*').order('ordre', { ascending: true }),
      'La lecture des questions'),
    executer(bd.from('lots').select('*').order('ordre', { ascending: true }),
      'La lecture des lots')
  ]);

  return {
    ...versReglages(reglages),
    questions: questions.map(versQuestion),
    lots: lots.map(versLot)
  };
}

/** Enregistre les réglages généraux (administration). */
export async function enregistrerReglages(reglages) {
  const bd = obtenirClient();
  const ligne = await executer(
    bd.from('app_config').update({
      version: reglages.version,
      accueil_titre: reglages.accueilTitre,
      accueil_texte: reglages.accueilTexte,
      seuil_reussite: reglages.seuilReussite,
      theme: normaliserTheme(reglages.theme),
      mailchimp_url: reglages.mailchimpUrl,
      mailchimp_param_lot: reglages.mailchimpParamLot || null,
      maj_le: new Date().toISOString()
    }).eq('id', 'singleton').select().single(),
    "L'enregistrement des réglages"
  );
  return versReglages(ligne);
}

/**
 * Remplace l'ensemble des questions, en une seule transaction côté base.
 *
 * Passer par une fonction plutôt que par un DELETE suivi d'un INSERT évite
 * qu'un visiteur chargeant le quiz au mauvais moment tombe sur zéro question.
 * L'ordre du tableau fait l'ordre d'affichage.
 */
export async function enregistrerQuestions(questions) {
  const bd = obtenirClient();
  const lignes = await executer(
    bd.rpc('remplacer_questions', {
      p_questions: questions.map((q) => ({
        id: q.id || null,
        enonce: q.enonce,
        options: q.options
      }))
    }),
    "L'enregistrement des questions"
  );
  return lignes.map(versQuestion).sort((a, b) => a.ordre - b.ordre);
}

/**
 * Remplace l'ensemble des lots, en une seule transaction côté base.
 *
 * Le stock déjà consommé est préservé par la fonction : un lot renommé ou
 * déplacé ne voit pas son compteur repartir à zéro, mais il est ramené sous
 * la nouvelle quantité totale si celle-ci a baissé.
 */
export async function enregistrerLots(lots) {
  const bd = obtenirClient();
  const lignes = await executer(
    bd.rpc('remplacer_lots', {
      p_lots: lots.map((lot) => ({
        id: lot.id || null,
        libelle: lot.libelle,
        illimite: lot.illimite,
        rejouer: Boolean(lot.rejouer),
        quantiteInitiale: lot.illimite ? null : lot.quantiteInitiale
      }))
    }),
    "L'enregistrement des lots"
  );
  return lignes.map(versLot).sort((a, b) => a.ordre - b.ordre);
}

/** Remet chaque quantité restante à sa quantité initiale (administration). */
export async function reinitialiserQuantites() {
  const bd = obtenirClient();
  await executer(bd.rpc('reinitialiser_quantites'), 'La remise à zéro des quantités');
}
