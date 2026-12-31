# 🎵 AdityaFlix

A sleek, dark-mode, Spotify-inspired web music player powered by **Supabase** and the **YouTube IFrame Player API**. Play uploaded MP3 files or paste any YouTube link—AdityaFlix automatically grabs the video thumbnail as the cover photo and saves everything to your cloud library.

---

## ✨ Features

- **Dual Audio Engine:** Seamlessly plays both uploaded `.mp3` files (HTML5 Audio) and YouTube links (YouTube IFrame API) under one unified player bar.
- **Auto YouTube Thumbnails:** Paste any YouTube URL and automatically fetch its cover art, with a custom default fallback stored in Supabase.
- **Full Playback Controls:** Play, pause, next/previous, seek bar, volume slider, **Shuffle**, and **3-mode Loop** (`Off` → `Loop Playlist` → `Loop One`).
- **Playlist Management:** Create, edit, and delete playlists, add songs from your library, and remove tracks from any playlist.
- **Supabase Backend & Storage:** Stores songs, playlists, cover photos, and audio files using Supabase PostgreSQL and Storage buckets.
- **Modern Dark UI:** Glassmorphism bottom player bar, `#050505` dark background, `#00ff88` neon accents, and responsive Spotify-style song cards.

---

## 🛠️ Tech Stack

- **Frontend:** HTML5, CSS3, Tailwind CSS (CDN), Vanilla JavaScript, Font Awesome
- **Backend & Storage:** [Supabase](https://supabase.com/) (PostgreSQL + Public Storage Buckets)
- **Video/Audio Streaming:** YouTube IFrame Player API
- **Hosting:** Vercel / Netlify (100% Free Tier)

---

## 📂 Project Structure

```text
adityaflix/
├── index.html      # Main layout, sidebar, song grid, player bar, and modals
├── style.css       # Dark theme, glassmorphism, and custom hover animations
├── supabase.js     # Supabase client config and default cover URL
└── app.js          # Audio engine, YouTube controller, playlist CRUD, loop/shuffle
