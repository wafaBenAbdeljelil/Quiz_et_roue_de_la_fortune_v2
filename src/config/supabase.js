/**
 * Paramètres de connexion à Supabase.
 *
 * SÉCURITÉ — à lire avant de modifier ce fichier :
 *
 *   • La clé « anon » (anonyme / publishable) est PUBLIQUE par conception.
 *     Elle est destinée à vivre dans le code frontend ; c'est le Row Level
 *     Security du projet qui protège réellement les données.
 *     Voir supabase/migrations/0001_schema_initial.sql.
 *
 *   • La clé « service_role » (ou toute clé « secret ») ne doit JAMAIS être
 *     placée ici, ni nulle part ailleurs dans ce dépôt : elle contourne RLS
 *     et donnerait un accès total en écriture à n'importe quel visiteur.
 *
 * Le déploiement GitHub Pages peut remplacer ces valeurs à partir des
 * variables de dépôt SUPABASE_URL et SUPABASE_ANON_KEY (Settings → Secrets
 * and variables → Actions → Variables). Si elles sont absentes, ce sont les
 * constantes ci-dessous qui s'appliquent.
 */

/* __SUPABASE_URL__ */
export const SUPABASE_URL = 'https://ozftmndskbnkowgyjgre.supabase.co';

/* __SUPABASE_ANON_KEY__ */
export const SUPABASE_CLE_ANON = 'sb_publishable_Kmw08_thDthAeTXxeNQU5g_NByTXtrY';

/** Version épinglée du client officiel, chargée depuis un CDN. */
export const SUPABASE_VERSION_CLIENT = '2.119.2';

/** L'application est-elle reliée à un projet ? */
export function configurationPresente() {
  return Boolean(SUPABASE_URL && SUPABASE_CLE_ANON);
}
