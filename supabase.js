const SUPABASE_URL = 'https://pqemlmsqhqpqbftoueav.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_wNH7N79ADKbPMu4kfXHMlw_-fa3mv-0';
const DEFAULT_COVER = `${SUPABASE_URL}/storage/v1/object/public/covers/default-cover.jpg`;

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
