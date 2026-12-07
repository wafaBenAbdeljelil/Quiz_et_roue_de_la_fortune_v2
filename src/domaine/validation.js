/**
 * Validation des données avant enregistrement.
 *
 * Ces règles doublent volontairement les contraintes PostgreSQL de
 * supabase/migrations/0001_schema_initial.sql : la base refuse les données
 * invalides quoi qu'il arrive, l'interface les explique en français avant
 * d'envoyer quoi que ce soit.
 */

import { themeConnu } from './theme.js';

function resultat(erreurs) {
  return { valide: erreurs.length === 0, erreurs };
}

/** Résultat valide, toujours neuf : aucun tableau n'est partagé entre appels. */
function valide() {
  return resultat([]);
}

function vide(valeur) {
  return !String(valeur ?? '').trim();
}

/* ----- Question (R1.1 à R1.3) ----- */
export function validerQuestion(question) {
  const e = [];
  if (!question || typeof question !== 'object') return resultat(['La question est absente.']);
  if (vide(question.enonce)) e.push("L'énoncé de la question est obligatoire.");

  const options = Array.isArray(question.options) ? question.options : [];
  if (options.length < 2) e.push('Une question doit comporter au moins 2 options de réponse.');
  options.forEach((o, i) => {
    if (vide(o.texte)) e.push(`Le texte de l'option ${i + 1} est obligatoire.`);
  });

  const bonnes = options.filter((o) => o.correcte === true).length;
  if (bonnes === 0) e.push('Vous devez désigner la bonne réponse.');
  if (bonnes > 1) e.push(`Une seule option peut être la bonne réponse (${bonnes} sélectionnées).`);

  return resultat(e);
}

/* ----- Ensemble des questions (R1.5) ----- */
export function validerQuestions(questions) {
  const e = [];
  if (!Array.isArray(questions) || questions.length === 0) {
    return resultat(['Le quiz doit comporter au moins une question.']);
  }
  questions.forEach((q, i) => {
    const r = validerQuestion(q);
    if (!r.valide) e.push(`Question ${i + 1} : ${r.erreurs.join(' ')}`);
  });
  return resultat(e);
}

/* ----- Seuil (R2.1) ----- */
export function validerSeuil(seuil) {
  const n = Number(seuil);
  return Number.isInteger(n) && n >= 0 && n <= 100
    ? valide()
    : resultat(['Le seuil de réussite doit être un entier compris entre 0 et 100.']);
}

/* ----- Roue (R4.1 à R4.3) ----- */
export function validerLots(lots) {
  const e = [];
  const liste = Array.isArray(lots) ? lots : [];

  if (liste.length < 2) e.push('La roue doit comporter au moins 2 choix.');

  liste.forEach((lot, i) => {
    if (vide(lot.libelle)) e.push(`Le libellé du choix ${i + 1} est obligatoire.`);
    if (!lot.illimite) {
      const q = Number(lot.quantiteInitiale);
      if (!Number.isInteger(q) || q < 1) {
        e.push(`La quantité du choix « ${lot.libelle || i + 1} » doit être un entier d'au moins 1, ou marquée illimitée.`);
      }
    }
  });

  // R4.3 : sans lot illimité, la roue pourrait se vider et bloquer le visiteur.
  if (!liste.some((l) => l.illimite === true)) {
    e.push('Au moins un choix doit être illimité, sans quoi la roue pourrait n’avoir aucun lot disponible.');
  }

  return resultat(e);
}

/* ----- Version sémantique ----- */
export function validerVersion(version) {
  return /^\d+\.\d+\.\d+$/.test(String(version || ''))
    ? valide()
    : resultat(['La version doit suivre le format MAJEUR.MINEUR.CORRECTIF, par exemple 2.0.1.']);
}

/* ----- Thème de l'interface ----- */
export function validerTheme(theme) {
  return themeConnu(theme)
    ? valide()
    : resultat([`Le thème « ${theme} » n'existe pas. Choisissez « clair » ou « sombre ».`]);
}

/* ----- Réglages généraux ----- */
export function validerReglages(reglages) {
  let e = [];

  if (vide(reglages?.accueilTitre)) e.push("Le titre d'accueil est obligatoire.");
  if (vide(reglages?.accueilTexte)) e.push("Le texte d'accueil est obligatoire.");

  e = e.concat(validerSeuil(reglages?.seuilReussite).erreurs);
  e = e.concat(validerVersion(reglages?.version).erreurs);
  e = e.concat(validerTheme(reglages?.theme).erreurs);

  const url = String(reglages?.mailchimpUrl || '').trim();
  if (!/^https:\/\/\S+$/.test(url)) {
    e.push("L'adresse du formulaire Mailchimp doit commencer par https://");
  }

  const param = reglages?.mailchimpParamLot;
  if (param && !/^[A-Za-z][A-Za-z0-9_]{0,29}$/.test(String(param).trim())) {
    e.push('Le paramètre du lot ne peut contenir que des lettres, des chiffres et des soulignés, par exemple LNAME ou LOT.');
  }

  return resultat(e);
}
