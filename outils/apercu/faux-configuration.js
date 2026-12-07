/**
 * Doublure du service de configuration, pour l'aperçu local (/apercu/).
 * Jamais déployée : seul le serveur de développement la substitue au vrai
 * service, via une carte d'importation. Les données reprennent celles de
 * supabase/migrations/0002_donnees_initiales.sql.
 */

const etat = {
  version: '2.0.0',
  accueilTitre: 'Testez vos connaissances!',
  accueilTexte: 'Répondez au quiz, puis tentez votre chance à la roue de la fortune. Obtenez {seuil} ou plus de bonnes réponses pour débloquer la roue!',
  seuilReussite: 50,
  theme: 'clair',
  mailchimpUrl: 'https://mailchi.mp/578881cc5d7e/j37k0bm745',
  mailchimpParamLot: null,
  questions: [
    { id: 'q1', ordre: 1, enonce: "Depuis combien d'années le CRAAQ fait-il le pont entre la recherche et la pratique?", options: [
      { id: 'o1', texte: 'Environ 10 ans', detail: 'Pas tout à fait. Le CRAAQ agit depuis plus de 25 ans.', correcte: false },
      { id: 'o2', texte: 'Plus de 25 ans', detail: 'Bonne réponse! Organisme à but non lucratif, le CRAAQ réunit et diffuse les savoirs du secteur depuis plus de 25 ans.', correcte: true },
      { id: 'o3', texte: 'Depuis 2020', detail: 'Non. Le CRAAQ existe depuis bien plus longtemps.', correcte: false }
    ] },
    { id: 'q2', ordre: 2, enonce: 'Quel outil du CRAAQ aide à chiffrer un projet (budgets, coûts, rendements)?', options: [
      { id: 'o1', texte: 'La météo agricole', detail: 'Non. Ce sont les références économiques qui servent à chiffrer un projet.', correcte: false },
      { id: 'o2', texte: 'Les références économiques', detail: "Bonne réponse! Plus de 250 feuillets pour évaluer la rentabilité d'un projet.", correcte: true }
    ] },
    { id: 'q3', ordre: 3, enonce: "Combien d'outils numériques gratuits le CRAAQ met-il à disposition?", options: [
      { id: 'o1', texte: '8 outils', detail: 'Bonne réponse! Huit outils gratuits pour planifier, diagnostiquer et décider.', correcte: true },
      { id: 'o2', texte: '2 outils', detail: 'Non, il y en a davantage : huit outils numériques gratuits.', correcte: false },
      { id: 'o3', texte: 'Aucun', detail: 'Non. Le CRAAQ offre huit outils numériques gratuits.', correcte: false }
    ] }
  ],
  lots: [
    { id: 'l1', ordre: 1, libelle: '15% de rabais', illimite: false, quantiteInitiale: 2, quantiteRestante: 2 },
    { id: 'l2', ordre: 2, libelle: '25% de rabais', illimite: false, quantiteInitiale: 2, quantiteRestante: 2 },
    { id: 'l3', ordre: 3, libelle: '5% de rabais', illimite: false, quantiteInitiale: 1, quantiteRestante: 1 },
    { id: 'l4', ordre: 4, libelle: 'Cadeau surprise', illimite: true, quantiteInitiale: null, quantiteRestante: null },
    { id: 'l5', ordre: 5, libelle: 'Rejouez!', illimite: true, quantiteInitiale: null, quantiteRestante: null }
  ]
};

const copie = (v) => JSON.parse(JSON.stringify(v));
const attendre = (ms = 250) => new Promise((r) => setTimeout(r, ms));

export const _etat = etat;

export async function chargerConfiguration() {
  await attendre();
  if (new URL(location.href).searchParams.get('panne') === '1') {
    throw new Error('La lecture des réglages a échoué : le serveur est injoignable.');
  }
  return copie(etat);
}

export async function enregistrerReglages(reglages) {
  await attendre(150);
  Object.assign(etat, copie(reglages));
  return copie(reglages);
}

export async function enregistrerQuestions(questions) {
  await attendre(150);
  etat.questions = copie(questions).map((q, i) => ({ ...q, id: q.id || `q${i + 1}`, ordre: i + 1 }));
  return copie(etat.questions);
}

export async function enregistrerLots(lots) {
  await attendre(150);
  // Reproduit remplacer_lots() : le stock déjà consommé est préservé,
  // mais ramené sous la nouvelle quantité totale si celle-ci a baissé.
  const restants = new Map(
    etat.lots.filter((l) => !l.illimite).map((l) => [l.id, l.quantiteRestante])
  );
  etat.lots = copie(lots).map((l, i) => ({
    ...l,
    id: l.id || `l${Date.now()}_${i}`,
    ordre: i + 1,
    quantiteInitiale: l.illimite ? null : l.quantiteInitiale,
    quantiteRestante: l.illimite
      ? null
      : Math.min(l.quantiteInitiale, restants.get(l.id) ?? l.quantiteInitiale)
  }));
  return copie(etat.lots);
}

export async function reinitialiserQuantites() {
  await attendre(100);
  etat.lots.forEach((l) => { if (!l.illimite) l.quantiteRestante = l.quantiteInitiale; });
}
