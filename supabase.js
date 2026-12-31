const SUPABASE_URL = 'https://pqemlmsqhqpqbftoueav.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_wNH7N79ADKbPMu4kfXHMlw_-fa3mv-0';
const DEFAULT_COVER = `${SUPABASE_URL}/storage/v1/object/public/covers/default-cover.jpg`;

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const FALLBACK_COVER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <rect width="400" height="400" fill="#141414"/>
      <circle cx="200" cy="185" r="70" fill="#00ff88" fill-opacity="0.18"/>
      <text x="200" y="202" text-anchor="middle" fill="#00ff88" font-family="sans-serif" font-size="44" font-weight="bold">AF</text>
      <text x="200" y="320" text-anchor="middle" fill="#888" font-family="sans-serif" font-size="18">AdityaFlix</text>
    </svg>`
  );
