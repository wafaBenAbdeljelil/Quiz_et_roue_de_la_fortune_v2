/** Doublure du décompte de stock, pour l'aperçu local. */
import { _etat } from './faux-configuration.js';

export async function consommerLot(lotId) {
  await new Promise((r) => setTimeout(r, 200));
  const lot = _etat.lots.find((l) => l.id === lotId);
  if (!lot) return null;
  if (lot.illimite) return { id: lot.id, libelle: lot.libelle, quantiteRestante: null };
  if (lot.quantiteRestante <= 0) return null;
  lot.quantiteRestante -= 1;
  return { id: lot.id, libelle: lot.libelle, quantiteRestante: lot.quantiteRestante };
}
