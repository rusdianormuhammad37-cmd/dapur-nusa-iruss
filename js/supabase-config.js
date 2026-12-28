const SUPABASE_URL = 'https://agpdngxwiebxfktgmjuw.supabase.co';
const SUPABASE_ANON_KEY ='sb_publishable_kilkt8RMMuwZaacleQAzZg_4XmWNr-J';

window.sbClient = (window.supabase && SUPABASE_URL.startsWith('https://') && !SUPABASE_ANON_KEY.startsWith('ISI_'))
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

function isSupabaseAktif() {
  return Boolean(window.sbClient);
}

function toSupabaseEmail(usernameOrEmail) {
  const raw = String(usernameOrEmail || '').trim().toLowerCase();
  if (raw.includes('@')) return raw;
  const clean = raw.replace(/[^a-z0-9._-]/g, '');
  return `${clean}@umkm-app.id`;
}