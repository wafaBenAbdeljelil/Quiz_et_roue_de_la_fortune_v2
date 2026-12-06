/**
 * Consommation du stock des lots.
 *
 * Le décompte est global : il vit en base et vaut pour tous les appareils.
 * L'opération est atomique côté PostgreSQL, donc deux bornes qui tirent le
 * même lot au même instant ne peuvent pas faire descendre le stock sous zéro.
 */

import { obtenirClient, executer } from './client.js';

/**
 * Retire un exemplaire du lot indiqué.
 * @param {string} lotId
 * @returns {Promise<?{id: string, libelle: string, quantiteRestante: ?number}>}
 *          null si le lot vient d'être épuisé par quelqu'un d'autre.
 */
export async function consommerLot(lotId) {
  const bd = obtenirClient();
  const lignes = await executer(
    bd.rpc('consommer_lot', { p_lot_id: lotId }),
    "L'attribution du lot"
  );
  if (!Array.isArray(lignes) || lignes.length === 0) return null;
  const ligne = lignes[0];
  return {
    id: ligne.id,
    libelle: ligne.libelle,
    quantiteRestante: ligne.quantite_restante === null ? null : Number(ligne.quantite_restante)
  };
}
