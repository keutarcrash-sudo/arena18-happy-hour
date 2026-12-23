// Même projet Supabase que la page TV (index.html). La clé "publishable" est
// prévue pour être utilisée côté client : la sécurité vient des règles RLS
// côté base, pas du secret de cette clé.
const SUPABASE_URL = 'https://gxzqylwemtlzkkbvxzvs.supabase.co';
const SUPABASE_KEY = 'sb_publishable_u-15CTW3UvpQfgDxpAOrPg_zBPmf-2_';

async function addBonusEvent(kind, seconds) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/bonus_events', {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: 'Bearer ' + SUPABASE_KEY,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ kind, seconds }),
  });
  if (!res.ok) throw new Error('Supabase insert failed: ' + res.status);
}
