/**
 * Lecture et écriture de la configuration : réglages généraux, questions, lots.
 * Seule source de vérité : la base distante. Rien n'est persisté côté navigateur.
 */

import { obtenirClient, executer } from './client.js';

/**
 * @typedef {Object} Configuration
 * @property {string}  version
 * @property {string}  accueilTitre
 * @property {string}  accueilTexte
 * @property {number}  seuilReussite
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
      mailchimp_url: reglages.mailchimpUrl,
      mailchimp_param_lot: reglages.mailchimpParamLot || null,
      maj_le: new Date().toISOString()
    }).eq('id', 'singleton').select().single(),
    "L'enregistrement des réglages"
  );
  return versReglages(ligne);
}

/**
 * Remplace l'ensemble des questions.
 *
 * L'ordre porte un index unique : on supprime d'abord tout, puis on réinsère
 * dans l'ordre voulu. Les questions ne portent aucune donnée dépendante, donc
 * la régénération des identifiants est sans conséquence.
 */
export async function enregistrerQuestions(questions) {
  const bd = obtenirClient();
  await executer(bd.from('questions').delete().neq('ordre', -1),
    "La mise à jour des questions");
  const lignes = questions.map((q, index) => ({
    ordre: index + 1,
    enonce: q.enonce,
    options: q.options
  }));
  const inserees = await executer(
    bd.from('questions').insert(lignes).select().order('ordre', { ascending: true }),
    "L'enregistrement des questions"
  );
  return inserees.map(versQuestion);
}

/**
 * Remplace l'ensemble des lots.
 *
 * Le stock restant est conservé pour les lots que l'administration n'a pas
 * modifiés en quantité : on ne remet jamais silencieusement un compteur à zéro.
 */
export async function enregistrerLots(lots) {
  const bd = obtenirClient();
  await executer(bd.from('lots').delete().neq('ordre', -1), 'La mise à jour des lots');
  const lignes = lots.map((lot, index) => ({
    ordre: index + 1,
    libelle: lot.libelle,
    illimite: lot.illimite,
    quantite_initiale: lot.illimite ? null : lot.quantiteInitiale,
    quantite_restante: lot.illimite
      ? null
      : Math.min(lot.quantiteInitiale, lot.quantiteRestante ?? lot.quantiteInitiale)
  }));
  const inseres = await executer(
    bd.from('lots').insert(lignes).select().order('ordre', { ascending: true }),
    "L'enregistrement des lots"
  );
  return inseres.map(versLot);
}

/** Remet chaque quantité restante à sa quantité initiale (administration). */
export async function reinitialiserQuantites() {
  const bd = obtenirClient();
  await executer(bd.rpc('reinitialiser_quantites'), 'La remise à zéro des quantités');
}
