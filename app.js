const audio = document.getElementById('audio-player');
let ytPlayer = null;
let ytReady = false;

let songs = [];
let playlists = [];
let currentQueue = [];
let currentIndex = -1;
let isPlaying = false;
let isShuffle = false;
let loopMode = 'none'; // 'none' | 'playlist' | 'song'
let activePlaylistId = null;
let editingPlaylistId = null;

// --- YouTube IFrame API Ready ---
function onYouTubeIframeAPIReady() {
  ytPlayer = new YT.Player('yt-player', {
    height: '0',
    width: '0',
    events: {
      onReady: () => { ytReady = true; ytPlayer.setVolume(80); },
      onStateChange: (e) => {
        if (e.data === YT.PlayerState.ENDED) handleTrackEnded();
      }
    }
  });
}

// --- Extract YouTube ID ---
function extractYouTubeId(url) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^&?/\s]{11})/);
  return match ? match[1] : null;
}

// --- Load Initial Data ---
async function init() {
  document.getElementById('np-cover').src = DEFAULT_COVER;
  await fetchPlaylists();
  await fetchSongs();
  setInterval(updateProgressUI, 500);
}

async function fetchPlaylists() {
  const { data } = await db.from('playlists').select('*').order('created_at', { ascending: false });
  playlists = data || [];
  renderPlaylists();
}

async function fetchSongs(playlistId = null) {
  activePlaylistId = playlistId;
  const editBtn = document.getElementById('btn-edit-playlist');
  const delBtn = document.getElementById('btn-delete-playlist');

  if (!playlistId) {
    document.getElementById('view-title').textContent = 'All Songs';
    document.getElementById('view-subtitle').textContent = 'Full library';
    editBtn.classList.add('hidden');
    delBtn.classList.add('hidden');
    const { data } = await db.from('songs').select('*').order('created_at', { ascending: false });
    songs = data || [];
  } else {
    const pl = playlists.find(p => p.id === playlistId);
    document.getElementById('view-title').textContent = pl?.name || 'Playlist';
    document.getElementById('view-subtitle').textContent = pl?.description || '';
    editBtn.classList.remove('hidden');
    delBtn.classList.remove('hidden');
    const { data } = await db
      .from('playlist_songs')
      .select('songs(*)')
      .eq('playlist_id', playlistId);
    songs = (data || []).map(row => row.songs).filter(Boolean);
  }
  currentQueue = [...songs];
  renderSongs();
}

// --- Render UI ---
function renderPlaylists() {
  const container = document.getElementById('playlist-list');
  container.innerHTML = playlists.map(pl => `
    <button onclick="fetchSongs('${pl.id}')" class="nav-btn ${activePlaylistId === pl.id ? 'active' : ''}">
      <i class="fa-solid fa-music w-4 text-xs text-white/40"></i>
      <span class="truncate">${pl.name}</span>
    </button>
  `).join('');
}

function renderSongs() {
  const grid = document.getElementById('songs-grid');
  if (!songs.length) {
    grid.innerHTML = `<p class="text-white/40 col-span-full">No songs here yet. Click "Add Song / YT" to add one!</p>`;
    return;
  }
  grid.innerHTML = songs.map((song, idx) => `
    <div class="song-card relative group" onclick="playSongAtIndex(${idx})">
      <div class="relative mb-3">
        <img src="${song.cover_url || DEFAULT_COVER}" onerror="this.src='${DEFAULT_COVER}'"
             class="w-full aspect-square object-cover rounded-lg bg-white/10" />
        <div class="play-fab absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#00ff88] text-black flex items-center justify-center shadow-lg">
          <i class="fa-solid fa-play text-sm"></i>
        </div>
      </div>
      <p class="font-semibold text-sm truncate">${song.title}</p>
      <p class="text-xs text-white/50 truncate">${song.artist || 'Unknown Artist'}</p>
      ${activePlaylistId ? `
        <button onclick="event.stopPropagation(); removeSongFromPlaylist('${song.id}')"
                class="mt-2 text-[11px] text-red-400 hover:underline">
          Remove from playlist
        </button>` : `
        <button onclick="event.stopPropagation(); promptAddToPlaylist('${song.id}')"
                class="mt-2 text-[11px] text-[#00ff88] hover:underline">
          + Add to playlist
        </button>`}
    </div>
  `).join('');
}

// --- Dual Playback Engine ---
function playSongAtIndex(index) {
  const song = currentQueue[index];
  if (!song) return;
  currentIndex = index;
  isPlaying = true;

  document.getElementById('np-title').textContent = song.title;
  document.getElementById('np-artist').textContent = song.artist || 'Unknown Artist';
  document.getElementById('np-cover').src = song.cover_url || DEFAULT_COVER;
  updatePlayPauseIcon();

  if (song.source_type === 'youtube' && ytReady) {
    audio.pause();
    ytPlayer.loadVideoById(song.youtube_id);
  } else {
    if (ytReady) ytPlayer.stopVideo();
    audio.src = song.audio_url;
    audio.play();
  }
}

function togglePlayPause() {
  if (currentIndex === -1 && currentQueue.length) return playSongAtIndex(0);
  const song = currentQueue[currentIndex];
  if (!song) return;

  isPlaying = !isPlaying;
  if (song.source_type === 'youtube' && ytReady) {
    isPlaying ? ytPlayer.playVideo() : ytPlayer.pauseVideo();
  } else {
    isPlaying ? audio.play() : audio.pause();
  }
  updatePlayPauseIcon();
}

function handleTrackEnded() {
  if (loopMode === 'song') {
    playSongAtIndex(currentIndex);
  } else if (isShuffle) {
    playSongAtIndex(Math.floor(Math.random() * currentQueue.length));
  } else if (currentIndex < currentQueue.length - 1) {
    playSongAtIndex(currentIndex + 1);
  } else if (loopMode === 'playlist' && currentQueue.length) {
    playSongAtIndex(0);
  } else {
    isPlaying = false;
    updatePlayPauseIcon();
  }
}

function handleCoverError(img, ytId) {
  if (img.dataset.fallbackStep === 'hq' && ytId) {
    img.dataset.fallbackStep = 'default';
    img.src = DEFAULT_COVER;
    return;
  }
  if (img.dataset.fallbackStep !== 'svg') {
    img.dataset.fallbackStep = 'svg';
    img.src = FALLBACK_COVER;
  }
}

audio.addEventListener('ended', handleTrackEnded);

function updatePlayPauseIcon() {
  document.getElementById('btn-play-pause').innerHTML = isPlaying
    ? '<i class="fa-solid fa-pause"></i>'
    : '<i class="fa-solid fa-play"></i>';
}

function formatTime(sec) {
  if (!sec || isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function updateProgressUI() {
  const song = currentQueue[currentIndex];
  if (!song || !isPlaying) return;
  const current = song.source_type === 'youtube' && ytReady ? ytPlayer.getCurrentTime() : audio.currentTime;
  const total = song.source_type === 'youtube' && ytReady ? ytPlayer.getDuration() : audio.duration;
  if (total > 0) {
    document.getElementById('seek-bar').value = (current / total) * 100;
    document.getElementById('time-current').textContent = formatTime(current);
    document.getElementById('time-total').textContent = formatTime(total);
  }
}

// --- Controls ---
document.getElementById('btn-play-pause').onclick = togglePlayPause;
document.getElementById('btn-next').onclick = () => {
  if (currentQueue.length) playSongAtIndex((currentIndex + 1) % currentQueue.length);
};
document.getElementById('btn-prev').onclick = () => {
  if (currentQueue.length) playSongAtIndex((currentIndex - 1 + currentQueue.length) % currentQueue.length);
};
document.getElementById('btn-shuffle').onclick = (e) => {
  isShuffle = !isShuffle;
  e.currentTarget.classList.toggle('active', isShuffle);
};
document.getElementById('btn-loop').onclick = (e) => {
  const badge = document.getElementById('loop-badge');
  if (loopMode === 'none') {
    loopMode = 'playlist';
    e.currentTarget.classList.add('active');
    badge.classList.add('hidden');
  } else if (loopMode === 'playlist') {
    loopMode = 'song';
    badge.classList.remove('hidden');
  } else {
    loopMode = 'none';
    e.currentTarget.classList.remove('active');
    badge.classList.add('hidden');
  }
};
document.getElementById('seek-bar').oninput = (e) => {
  const song = currentQueue[currentIndex];
  if (!song) return;
  const total = song.source_type === 'youtube' && ytReady ? ytPlayer.getDuration() : audio.duration;
  const target = (e.target.value / 100) * total;
  if (song.source_type === 'youtube' && ytReady) ytPlayer.seekTo(target, true);
  else audio.currentTime = target;
};
document.getElementById('volume-bar').oninput = (e) => {
  const val = parseFloat(e.target.value);
  audio.volume = val;
  if (ytReady) ytPlayer.setVolume(val * 100);
};

// --- Add Song (YouTube or Direct Upload to Supabase Storage) ---
document.getElementById('form-add-song').onsubmit = async (e) => {
  e.preventDefault();
  const title = document.getElementById('song-title').value.trim();
  const artist = document.getElementById('song-artist').value.trim() || 'Unknown Artist';
  const ytUrl = document.getElementById('song-yt-url').value.trim();
  const audioFile = document.getElementById('song-file').files[0];
  const coverFile = document.getElementById('song-cover-file').files[0];

  let coverUrl = DEFAULT_COVER;
  if (coverFile) {
    const fileName = `${Date.now()}-${coverFile.name}`;
    await db.storage.from('covers').upload(fileName, coverFile);
    coverUrl = db.storage.from('covers').getPublicUrl(fileName).data.publicUrl;
  }

  let newSong = { title, artist, cover_url: coverUrl };

  if (ytUrl) {
    const ytId = extractYouTubeId(ytUrl);
    if (!ytId) return alert('Invalid YouTube URL');
    newSong.source_type = 'youtube';
    newSong.youtube_id = ytId;
    if (!coverFile) newSong.cover_url = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  } else if (audioFile) {
    const fileName = `${Date.now()}-${audioFile.name}`;
    await db.storage.from('songs').upload(fileName, audioFile);
    newSong.source_type = 'supabase';
    newSong.audio_url = db.storage.from('songs').getPublicUrl(fileName).data.publicUrl;
  } else {
    return alert('Provide either a YouTube link or an audio file.');
  }

  await db.from('songs').insert([newSong]);
  document.getElementById('modal-add-song').classList.add('hidden');
  e.target.reset();
  fetchSongs(activePlaylistId);
};

// --- Playlist CRUD ---
document.getElementById('form-playlist').onsubmit = async (e) => {
  e.preventDefault();
  const name = document.getElementById('playlist-name').value.trim();
  const description = document.getElementById('playlist-desc').value.trim();

  if (editingPlaylistId) {
    await db.from('playlists').update({ name, description }).eq('id', editingPlaylistId);
    editingPlaylistId = null;
  } else {
    await db.from('playlists').insert([{ name, description }]);
  }
  document.getElementById('modal-playlist').classList.add('hidden');
  e.target.reset();
  await fetchPlaylists();
  if (activePlaylistId) fetchSongs(activePlaylistId);
};

async function promptAddToPlaylist(songId) {
  if (!playlists.length) return alert('Create a playlist first!');
  const list = playlists.map((p, i) => `${i + 1}. ${p.name}`).join('\n');
  const choice = prompt(`Add to which playlist?\n${list}`);
  const pl = playlists[parseInt(choice) - 1];
  if (!pl) return;
  await db.from('playlist_songs').insert([{ playlist_id: pl.id, song_id: songId }]);
  alert(`Added to ${pl.name}!`);
}

async function removeSongFromPlaylist(songId) {
  await db.from('playlist_songs').delete().match({ playlist_id: activePlaylistId, song_id: songId });
  fetchSongs(activePlaylistId);
}

// --- Modal & Nav Wiring ---
document.getElementById('btn-all-songs').onclick = () => fetchSongs(null);
document.getElementById('btn-open-add-song').onclick = () => document.getElementById('modal-add-song').classList.remove('hidden');
document.getElementById('btn-open-add-playlist').onclick = () => {
  editingPlaylistId = null;
  document.getElementById('playlist-modal-title').textContent = 'New Playlist';
  document.getElementById('form-playlist').reset();
  document.getElementById('modal-playlist').classList.remove('hidden');
};
document.getElementById('btn-edit-playlist').onclick = () => {
  const pl = playlists.find(p => p.id === activePlaylistId);
  if (!pl) return;
  editingPlaylistId = pl.id;
  document.getElementById('playlist-modal-title').textContent = 'Edit Playlist';
  document.getElementById('playlist-name').value = pl.name;
  document.getElementById('playlist-desc').value = pl.description || '';
  document.getElementById('modal-playlist').classList.remove('hidden');
};
document.getElementById('btn-delete-playlist').onclick = async () => {
  if (!confirm('Delete this playlist?')) return;
  await db.from('playlists').delete().eq('id', activePlaylistId);
  await fetchPlaylists();
  fetchSongs(null);
};
document.querySelectorAll('[data-close]').forEach(btn => {
  btn.onclick = () => document.getElementById(btn.dataset.close).classList.add('hidden');
});

init();
