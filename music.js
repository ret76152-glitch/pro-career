'use strict';

/* ============================================================
   PRO MUSIC — каталог, плеер, подписки
   ============================================================ */

const MUSIC_CATALOG = [
  {id:'m01', title:'Midnight Run', artist:'NOVA', genre:'Pop', seed:1101, duration:198, streams:2450000, likes:180000},
  {id:'m02', title:'Golden Hour', artist:'LIAM VANCE', genre:'Indie', seed:1202, duration:186, streams:1980000, likes:142000},
  {id:'m03', title:'Fade Away', artist:'KIRA', genre:'R&B', seed:1303, duration:204, streams:1720000, likes:131000},
  {id:'m04', title:'Neon Skyline', artist:'ATLAS', genre:'Electronic', seed:1404, duration:216, streams:3100000, likes:244000},
  {id:'m05', title:'La Noche', artist:'SOL', genre:'Latin', seed:1505, duration:192, streams:2200000, likes:168000},
  {id:'m06', title:'No Sleep', artist:'YUNG RAY', genre:'Hip-Hop', seed:1606, duration:174, streams:2900000, likes:221000},
  {id:'m07', title:'Paper Planes', artist:'MIRA', genre:'Pop', seed:1707, duration:188, streams:1400000, likes:98000},
  {id:'m08', title:'Gravity', artist:'THE NORTH', genre:'Rock', seed:1808, duration:210, streams:1100000, likes:82000},
  {id:'m09', title:'Lagos Nights', artist:'EMEKA', genre:'Afrobeat', seed:1909, duration:196, streams:1650000, likes:119000},
  {id:'m10', title:'Afterglow', artist:'KIRA', genre:'R&B', seed:2010, duration:202, streams:980000, likes:76000},
  {id:'m11', title:'Run It Back', artist:'YUNG RAY', genre:'Hip-Hop', seed:2111, duration:168, streams:2100000, likes:173000},
  {id:'m12', title:'Echoes', artist:'ATLAS', genre:'Electronic', seed:2212, duration:224, streams:1850000, likes:138000},
  {id:'m13', title:'Bloom', artist:'MIRA', genre:'Pop', seed:2313, duration:180, streams:760000, likes:57000},
  {id:'m14', title:'Streets of Kyiv', artist:'VOLYA', genre:'Rock', seed:2414, duration:214, streams:640000, likes:49000},
  {id:'m15', title:'Sola', artist:'SOL', genre:'Latin', seed:2515, duration:190, streams:1200000, likes:94000},
  {id:'m16', title:'Motion', artist:'NOVA', genre:'Pop', seed:2616, duration:194, streams:1900000, likes:145000},
  {id:'m17', title:'Wavy', artist:'EMEKA', genre:'Afrobeat', seed:2717, duration:184, streams:880000, likes:69000},
  {id:'m18', title:'Night Drive', artist:'THE NORTH', genre:'Rock', seed:2818, duration:208, streams:540000, likes:41000},
  {id:'m19', title:'Mood', artist:'LIAM VANCE', genre:'Indie', seed:2919, duration:182, streams:720000, likes:55000},
  {id:'m20', title:'Higher', artist:'KIRA', genre:'R&B', seed:3020, duration:200, streams:1350000, likes:102000}
];

const musicState = {
  tab: 'home',
  current: null,
  playing: false,
  position: 0,
  duration: 0,
  volume: .62,
  queue: [],
  search: ''
};
let musicAudioCtx = null;
let musicEngine = null;
let musicTickTimer = null;
let musicStartedAt = 0;
let musicStartPosition = 0;

function musicAllTracks(){
  const own = S && S.player && S.player.music ? (S.player.music.tracks || []) : [];
  return [...MUSIC_CATALOG, ...own];
}
function musicFindTrack(id){
  return musicAllTracks().find(t => t.id === id) || null;
}
function musicTop(limit){
  return musicAllTracks().slice().sort((a,b) => (b.streams || 0) - (a.streams || 0)).slice(0, limit || 20);
}
function musicArtistStats(){
  const map = {};
  musicAllTracks().forEach(t => {
    const a = map[t.artist] || (map[t.artist] = {name:t.artist, streams:0, tracks:0});
    a.streams += t.streams || 0;
    a.tracks++;
  });
  return Object.values(map).sort((a,b) => b.streams - a.streams);
}
function musicFormatTime(sec){
  sec = Math.max(0, Math.floor(sec || 0));
  return Math.floor(sec/60) + ':' + String(sec%60).padStart(2, '0');
}
function musicIsLiked(id){
  return !!(S && S.player && S.player.music && (S.player.music.liked || []).includes(id));
}
function musicToggleLike(id){
  if (!S || !S.player) return;
  const m = S.player.music;
  m.liked = m.liked || [];
  const i = m.liked.indexOf(id);
  if (i >= 0) m.liked.splice(i, 1);
  else m.liked.push(id);
  saveGame();
  musicRefresh();
}

/* ---------------- audio engine ---------------- */
function musicNoteFreq(n){ return 440 * Math.pow(2, (n - 69) / 12); }
function musicCtx(){
  if (!musicAudioCtx || musicAudioCtx.state === 'closed'){
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    musicAudioCtx = new Ctx();
  }
  if (musicAudioCtx.state === 'suspended') musicAudioCtx.resume();
  return musicAudioCtx;
}
function musicTone(ctx, dest, type, freq, gain, attack, decay, when){
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(gain, when + attack);
  g.gain.exponentialRampToValueAtTime(.0001, when + decay);
  o.connect(g); g.connect(dest);
  o.start(when); o.stop(when + decay + .05);
}
function musicKick(ctx, dest, when){
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(120, when);
  o.frequency.exponentialRampToValueAtTime(48, when + .12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(.14, when);
  g.gain.exponentialRampToValueAtTime(.0001, when + .14);
  o.connect(g); g.connect(dest);
  o.start(when); o.stop(when + .18);
}
function musicHat(ctx, dest, when){
  if (!musicState.noiseBuffer){
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .15), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i=0;i<data.length;i++) data[i] = Math.random() * 2 - 1;
    musicState.noiseBuffer = buf;
  }
  const src = ctx.createBufferSource();
  src.buffer = musicState.noiseBuffer;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 6000;
  const g = ctx.createGain();
  g.gain.setValueAtTime(.018, when);
  g.gain.exponentialRampToValueAtTime(.0001, when + .05);
  src.connect(hp); hp.connect(g); g.connect(dest);
  src.start(when); src.stop(when + .08);
}
function musicStopEngine(){
  if (musicEngine){
    clearInterval(musicEngine.timer);
    try { musicEngine.master.gain.linearRampToValueAtTime(0, musicEngine.ctx.currentTime + .08); } catch(e){}
    musicEngine = null;
  }
}
function musicStartEngine(track, fromPos){
  const ctx = musicCtx();
  if (!ctx) return;
  musicStopEngine();
  const master = ctx.createGain();
  master.gain.value = musicState.volume;
  master.connect(ctx.destination);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2400;
  filter.connect(master);
  const tempoMap = {Pop:112, 'Hip-Hop':92, 'R&B':84, Electronic:126, Rock:120, Latin:100, Afrobeat:104, Indie:110};
  const scaleMap = {
    Pop:[0,2,4,7,9], 'Hip-Hop':[0,3,5,7,10], 'R&B':[0,2,3,7,10], Electronic:[0,2,3,7,10],
    Rock:[0,2,4,7,9], Latin:[0,2,4,5,7,9,11], Afrobeat:[0,2,3,5,7,9,10], Indie:[0,2,4,7,9]
  };
  const tempo = tempoMap[track.genre] || 110;
  const scale = scaleMap[track.genre] || scaleMap.Pop;
  const minor = ['Hip-Hop','R&B','Electronic','Afrobeat'].includes(track.genre);
  const beat = 60 / tempo;
  const seed = hashStr(track.id + ':' + track.title);
  let step = Math.floor(fromPos / beat);
  let nextTime = ctx.currentTime + .06;
  const progression = [0, -3, 5, -1];
  const scheduler = () => {
    while (nextTime < ctx.currentTime + .25){
      const bar = Math.floor(step / 4) % 4;
      const root = 48 + progression[bar];
      const h = hashStr(seed + ':' + step);
      if (step % 4 === 0){
        const chord = minor ? [0,3,7] : [0,4,7];
        chord.forEach((d, i) => musicTone(ctx, filter, i === 1 ? 'sine' : 'triangle', musicNoteFreq(root + d), .018, .04, 1.8, nextTime));
      }
      if (step % 2 === 0) musicTone(ctx, filter, 'triangle', musicNoteFreq(root - 12), .05, .02, .42, nextTime);
      if (h % 100 < 68){
        const deg = scale[h % scale.length];
        musicTone(ctx, filter, 'triangle', musicNoteFreq(root + 12 + deg), .026, .01, .22, nextTime);
      }
      musicKick(ctx, master, nextTime);
      if (step % 2 === 1) musicHat(ctx, master, nextTime);
      nextTime += beat;
      step++;
    }
  };
  const timer = setInterval(scheduler, 50);
  musicEngine = {ctx, master, filter, timer, track, startTime:ctx.currentTime, startPos:fromPos};
  scheduler();
}

/* ---------------- transport ---------------- */
function startMusicTick(){
  if (musicTickTimer) return;
  musicTickTimer = setInterval(() => {
    if (!musicState.playing || !musicState.current) return;
    const pos = musicStartPosition + (performance.now() - musicStartedAt) / 1000;
    if (musicSubTier() === 'free' && pos >= 30){
      musicPause();
      toast('Превью 30 секунд. Оформи Plus для полного прослушивания.', 'info');
      return;
    }
    if (pos >= musicState.duration){
      musicNext();
      return;
    }
    musicState.position = pos;
    musicUpdateProgress();
  }, 500);
}
function musicPause(){
  if (!musicState.playing) return;
  musicState.position = musicStartPosition + (performance.now() - musicStartedAt) / 1000;
  musicState.playing = false;
  musicStopEngine();
  musicUpdateProgress();
  musicRefresh();
}
function musicPlay(id, opts){
  const track = musicFindTrack(id);
  if (!track) return;
  const from = opts && typeof opts.from === 'number' ? opts.from : 0;
  musicState.current = track;
  musicState.duration = track.duration || 190;
  musicState.position = from;
  musicState.playing = true;
  musicStartPosition = from;
  musicStartedAt = performance.now();
  if (!musicState.queue.length) musicState.queue = musicTop(20).map(t => t.id);
  if (!musicState.queue.includes(id)) musicState.queue.unshift(id);
  musicStartEngine(track, from);
  startMusicTick();
  if (S && S.player && S.player.music){ S.player.music.lastTrack = id; saveGame(); }
  musicRefresh();
}
function musicToggle(){
  if (!musicState.current){
    const first = musicTop(1)[0];
    if (first) musicPlay(first.id);
    return;
  }
  if (musicState.playing) musicPause();
  else musicPlay(musicState.current.id, {from:musicState.position});
}
function musicNext(){
  const q = musicState.queue.length ? musicState.queue : musicTop(20).map(t => t.id);
  const i = musicState.current ? q.indexOf(musicState.current.id) : -1;
  const nextId = q[(i + 1 + q.length) % q.length] || q[0];
  if (nextId) musicPlay(nextId);
}
function musicPrev(){
  if (musicState.position > 3){ musicPlay(musicState.current.id, {from:0}); return; }
  const q = musicState.queue.length ? musicState.queue : musicTop(20).map(t => t.id);
  const i = musicState.current ? q.indexOf(musicState.current.id) : 0;
  const prevId = q[(i - 1 + q.length) % q.length] || q[0];
  if (prevId) musicPlay(prevId);
}
function musicSeek(value){
  if (!musicState.current) return;
  const pos = Math.max(0, Math.min(musicState.duration, musicState.duration * (+value || 0) / 100));
  musicState.position = pos;
  musicStartPosition = pos;
  musicStartedAt = performance.now();
  if (musicState.playing) musicStartEngine(musicState.current, pos);
  musicUpdateProgress();
}
function musicSetVolume(value){
  musicState.volume = Math.max(0, Math.min(1, +value || 0));
  if (musicEngine) musicEngine.master.gain.value = musicState.volume;
}
function musicUpdateProgress(){
  if (view !== 'music') return;
  const pct = musicState.duration ? musicState.position / musicState.duration * 100 : 0;
  const prog = document.getElementById('music-progress');
  if (prog) prog.value = pct;
  const time = document.getElementById('music-time');
  if (time) time.textContent = musicFormatTime(musicState.position);
  const dur = document.getElementById('music-duration');
  if (dur) dur.textContent = musicFormatTime(musicState.duration);
  const btn = document.getElementById('music-play-btn');
  if (btn) btn.textContent = musicState.playing ? '❚❚' : '▶';
  const mini = document.getElementById('mini-play');
  if (mini) mini.textContent = musicState.playing ? '❚❚' : '▶';
}
function musicRefresh(){
  if (view === 'music') render();
  updateMusicMini();
}
function updateMusicMini(){
  const el = document.getElementById('music-mini');
  if (!el) return;
  const t = musicState.current;
  if (!t || view === 'music'){
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }
  el.classList.remove('hidden');
  el.innerHTML = `<button class="mm-info" onclick="go('music')">
      <span class="mm-cover" style="background:${postGradient(t.seed)}">♪</span>
      <span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span>
    </button>
    <div class="mm-actions">
      <button id="mini-play" onclick="musicToggle()">${musicState.playing ? '❚❚' : '▶'}</button>
      <button onclick="musicNext()">⏭</button>
    </div>`;
}

/* ---------------- UI ---------------- */
function musicTrackCard(t){
  const cur = musicState.current && musicState.current.id === t.id;
  const liked = musicIsLiked(t.id);
  return `<div class="mc-card ${cur ? 'playing' : ''}" onclick="musicPlay('${t.id}')">
    <div class="mc-cover" style="background:${postGradient(t.seed)}"><span>${cur && musicState.playing ? '❚❚' : '▶'}</span></div>
    <div class="mc-title">${esc(t.title)}</div>
    <div class="mc-artist">${esc(t.artist)}</div>
    <div class="mc-meta">${fmtShort(t.streams || 0)} · ${esc(t.genre)}</div>
    <button class="mc-like ${liked ? 'liked' : ''}" onclick="event.stopPropagation();musicToggleLike('${t.id}')">${liked ? '♥' : '♡'}</button>
  </div>`;
}
function musicGrid(tracks){
  return `<div class="music-grid">${tracks.map(musicTrackCard).join('') || '<div class="empty-small">Ничего не найдено.</div>'}</div>`;
}
function musicHero(){
  const tier = musicSubTier();
  return `<div class="music-hero">
    <div class="mh-copy">
      <div class="mh-kicker">PRO MUSIC</div>
      <h2>${tier === 'free' ? 'Слушай музыку своей карьеры' : 'Твой саундтрек включён'}</h2>
      <p>${tier === 'free' ? '30 секунд превью. Plus открывает полное прослушивание, Pro Artist — загрузку треков.' : 'Полное прослушивание без ограничений. Треки, чарты и доход от прослушиваний.'}</p>
      <button class="btn gold small" onclick="openMusicSubscribe()">${tier === 'free' ? 'Оформить подписку' : 'Подписка: ' + (tier === 'pro' ? 'Pro Artist' : 'Plus')}</button>
    </div>
    <div class="mh-art">🎧</div>
  </div>`;
}
function musicHome(){
  return `${musicHero()}
    <section class="music-section"><div class="music-section-head"><h3>Топ-чарт</h3><button class="link-btn" onclick="setMusicTab('charts')">Все →</button></div>${musicGrid(musicTop(6))}</section>
    <section class="music-section"><div class="music-section-head"><h3>Новые релизы</h3></div>${musicGrid(musicAllTracks().slice(0, 6))}</section>
    <section class="music-section"><div class="music-section-head"><h3>Для тебя</h3></div>${musicGrid(musicAllTracks().slice(6, 12))}</section>`;
}
function musicSearchResults(){
  const q = (musicState.search || '').toLowerCase();
  if (!q) return musicGrid(musicTop(8));
  const list = musicAllTracks().filter(t => (t.title + ' ' + t.artist + ' ' + t.genre).toLowerCase().includes(q));
  return musicGrid(list);
}
function musicSearch(value){
  musicState.search = value;
  const el = document.getElementById('music-search-results');
  if (el) el.innerHTML = musicSearchResults();
}
function musicCharts(){
  const top = musicTop(20);
  const artists = musicArtistStats().slice(0, 10);
  return `<section class="music-section"><div class="music-section-head"><h3>Топ-20 треков</h3></div>
    <div class="music-chart">${top.map((t,i)=>`<button class="music-chart-row ${musicState.current&&musicState.current.id===t.id?'playing':''}" onclick="musicPlay('${t.id}')">
      <span class="mcr-rank">${i+1}</span>
      <span class="mcr-cover" style="background:${postGradient(t.seed)}">♪</span>
      <span class="mcr-info"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span>
      <span class="mcr-streams">${fmtShort(t.streams || 0)}</span>
      <span class="mcr-play">${musicState.current&&musicState.current.id===t.id&&musicState.playing?'❚❚':'▶'}</span>
    </button>`).join('')}</div>
  </section>
  <section class="music-section"><div class="music-section-head"><h3>Топ артистов</h3></div>
    <div class="music-artists">${artists.map((a,i)=>`<div class="music-artist-row"><span>${i+1}</span><b>${esc(a.name)}</b><small>${fmtShort(a.streams)} прослушиваний · ${a.tracks} треков</small></div>`).join('')}</div>
  </section>`;
}
function musicLibrary(){
  const m = S.player.music;
  const liked = (m.liked || []).map(musicFindTrack).filter(Boolean);
  const own = m.tracks || [];
  return `<section class="music-section"><div class="music-section-head"><h3>Мне нравится</h3><span class="muted">${liked.length}</span></div>${liked.length ? musicGrid(liked) : '<div class="empty-small">Ставь ♥ на треках — они появятся здесь.</div>'}</section>
    <section class="music-section"><div class="music-section-head"><h3>Мои треки</h3><button class="link-btn" onclick="openUploadTrack()">＋ Загрузить</button></div>${own.length ? musicGrid(own) : '<div class="empty-small">Пока нет своих треков. Нужна подписка Pro Artist.</div>'}</section>
    <section class="music-section"><div class="music-section-head"><h3>Плейлисты</h3><button class="link-btn" onclick="openCreatePlaylist()">＋ Создать</button></div>
      ${(m.playlists || []).length ? `<div class="music-playlists">${m.playlists.map(p=>`<div class="music-playlist"><div><b>${esc(p.name)}</b><small>${p.trackIds.length} треков</small></div><div class="mp-actions"><button class="btn small ghost" onclick="playPlaylist('${p.id}')">▶</button><button class="btn small ghost" onclick="deletePlaylist('${p.id}')">✕</button></div></div>`).join('')}</div>` : '<div class="empty-small">Создай свой первый плейлист.</div>'}
    </section>`;
}
function musicArtist(){
  const m = S.player.music;
  const tier = musicSubTier();
  if (tier !== 'pro'){
    return `<section class="music-section"><div class="music-upsell"><div class="mu-icon">🎙️</div><div><h3>Стань артистом PRO MUSIC</h3><p>Загружай треки, собирай прослушивания и получай доход. Нужна подписка <b>Pro Artist</b>.</p><button class="btn gold" onclick="openMusicSubscribe()">Оформить Pro Artist</button></div></div></section>`;
  }
  const tracks = m.tracks || [];
  return `<section class="music-section">
    <div class="music-artist-head">
      <div class="ma-avatar">${esc((m.artistName || playerFullName(S.player)).slice(0,1))}</div>
      <div class="ma-info"><div class="mh-kicker">PRO ARTIST</div><h2>${esc(m.artistName || playerFullName(S.player))}</h2><p>${fmt(m.followers || 0)} подписчиков · ${fmt(m.monthlyListeners || 0)} слушателей в месяц</p></div>
      <button class="btn small ghost" onclick="openArtistName()">Изменить имя</button>
      <button class="btn gold small" onclick="openUploadTrack()">＋ Новый трек</button>
    </div>
    <div class="music-stats-row">
      <div><b>${tracks.length}</b><span>треков</span></div>
      <div><b>${fmtShort(tracks.reduce((a,t)=>a+(t.streams||0),0))}</b><span>прослушиваний</span></div>
      <div><b>${fmtMoney(tracks.reduce((a,t)=>a+(t.revenue||0),0))}</b><span>доход</span></div>
      <div><b>${fmt(m.monthlyListeners || 0)}</b><span>слушателей</span></div>
    </div>
    ${tracks.length ? `<div class="music-chart">${tracks.map((t,i)=>`<button class="music-chart-row" onclick="musicPlay('${t.id}')">
      <span class="mcr-rank">${i+1}</span><span class="mcr-cover" style="background:${postGradient(t.seed)}">♪</span>
      <span class="mcr-info"><b>${esc(t.title)}</b><small>${esc(t.genre)} · ${fmtShort(t.streams||0)} прослушиваний</small></span>
      <span class="mcr-streams">${fmtMoney(t.revenue||0)}</span><span class="mcr-play">▶</span>
    </button>`).join('')}</div>` : '<div class="empty-small">Загрузи первый трек — он появится в каталоге и чартах.</div>'}
  </section>`;
}
function musicBodyHTML(){
  switch (musicState.tab){
    case 'search': return `<div class="music-search-wrap"><input class="music-search" id="music-search" value="${esc(musicState.search)}" oninput="musicSearch(this.value)" placeholder="Треки, артисты, жанры"></div><div id="music-search-results">${musicSearchResults()}</div>`;
    case 'charts': return musicCharts();
    case 'library': return musicLibrary();
    case 'artist': return musicArtist();
    default: return musicHome();
  }
}
function musicPlayerBarHTML(){
  const t = musicState.current;
  if (!t) return `<div class="music-player empty"><span>Выбери трек, чтобы начать слушать</span></div>`;
  return `<div class="music-player">
    <div class="mp-track"><span class="mp-cover" style="background:${postGradient(t.seed)}">♪</span><span class="mp-info"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></div>
    <div class="mp-controls"><button onclick="musicPrev()">⏮</button><button id="music-play-btn" class="mp-play" onclick="musicToggle()">${musicState.playing ? '❚❚' : '▶'}</button><button onclick="musicNext()">⏭</button></div>
    <div class="mp-progress"><span id="music-time">${musicFormatTime(musicState.position)}</span><input id="music-progress" type="range" min="0" max="100" value="${musicState.duration ? musicState.position/musicState.duration*100 : 0}" oninput="musicSeek(this.value)"><span id="music-duration">${musicFormatTime(musicState.duration)}</span></div>
    <div class="mp-volume">🔊<input type="range" min="0" max="100" value="${Math.round(musicState.volume*100)}" oninput="musicSetVolume(this.value/100)"></div>
  </div>`;
}
function renderMusic(host){
  const tier = musicSubTier();
  const label = tier === 'free' ? 'Free' : tier === 'pro' ? 'Pro Artist' : 'Plus';
  host.innerHTML = `<div class="music-app">
    <div class="music-head">
      <div class="music-brand">PRO<span>MUSIC</span><small>каталог, чарты и своя музыка</small></div>
      <div class="music-head-actions"><button class="music-sub-badge ${tier}" onclick="openMusicSubscribe()">${label} · подписка</button></div>
    </div>
    <div class="music-tabs">${[['home','Главная'],['search','Поиск'],['charts','Чарты'],['library','Моя музыка'],['artist','Артист']].map(([id,l])=>`<button class="music-tab ${musicState.tab===id?'active':''}" onclick="setMusicTab('${id}')">${l}</button>`).join('')}</div>
    <div class="music-body">${musicBodyHTML()}</div>
    ${musicPlayerBarHTML()}
  </div>`;
  updateMusicMini();
}
function setMusicTab(tab){
  musicState.tab = tab;
  musicRefresh();
}

/* ---------------- subscriptions / upload ---------------- */
function openMusicSubscribe(){
  const tier = musicSubTier();
  openModal(`
    <div class="modal-head"><div><div class="kicker">PRO MUSIC</div><h3>Подписка</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div class="music-plans">
      ${Object.entries(MUSIC_PLANS).map(([id,p])=>`<div class="music-plan ${id} ${tier===id?'current':''}">
        <div class="mp-name">${p.name}</div>
        <div class="mp-price">${p.price ? fmtMoney(p.price) : 'Бесплатно'}<small>${p.weeks ? ' / 4 недели' : ''}</small></div>
        <div class="mp-desc">${esc(p.desc)}</div>
        ${id==='free' ? '<div class="muted small">Текущий базовый уровень</div>' : `<button class="btn ${id==='pro'?'gold':''} wide" onclick="musicSubscribeUI('${id}')">${tier===id?'Продлить':'Оформить'}</button>`}
      </div>`).join('')}
    </div>
    ${tier !== 'free' ? `<button class="btn ghost wide" style="margin-top:12px" onclick="musicCancelSub()">Отменить подписку</button>` : ''}
    <div class="cost-card" style="margin-top:12px">Подписка списывается из игрового баланса (₴). Pro Artist открывает загрузку треков и доход от прослушиваний.</div>`);
}
function musicSubscribeUI(tier){
  const res = subscribeMusic(tier);
  toast(res.msg, res.ok ? 'good' : 'bad');
  if (res.ok){ closeModal(); musicRefresh(); }
}
function musicCancelSub(){
  const res = cancelMusicSubscription();
  toast(res.msg, 'info');
  closeModal();
  musicRefresh();
}
function openUploadTrack(){
  if (musicSubTier() !== 'pro'){ toast('Нужна подписка Pro Artist', 'bad'); openMusicSubscribe(); return; }
  openModal(`
    <div class="modal-head"><div><div class="kicker">Pro Artist</div><h3>Новый трек</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <form class="modal-form" onsubmit="return submitMusicTrack(event)">
      <label class="field">Название<input id="track-title" maxlength="40" placeholder="Название трека"></label>
      <label class="field">Жанр<select id="track-genre">${MUSIC_GENRES.map(g=>`<option>${g}</option>`).join('')}</select></label>
      <div class="cost-card">Релиз стоит 100 ₴. Трек появится в каталоге, чартах и принесёт доход от прослушиваний.</div>
      <button class="btn gold wide" type="submit">Опубликовать трек</button>
    </form>`);
}
function submitMusicTrack(e){
  e.preventDefault();
  const title = (document.getElementById('track-title') || {}).value || '';
  const genre = (document.getElementById('track-genre') || {}).value || 'Pop';
  const res = uploadMusicTrack(title, genre);
  toast(res.msg, res.ok ? 'good' : 'bad');
  if (res.ok){ closeModal(); musicRefresh(); }
  return false;
}
function openArtistName(){
  const m = S.player.music;
  openModal(`
    <div class="modal-head"><div><div class="kicker">Pro Artist</div><h3>Имя артиста</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <label class="field">Псевдоним<input id="artist-name" maxlength="24" value="${esc(m.artistName || playerFullName(S.player))}"></label>
    <button class="btn wide" onclick="saveArtistName()">Сохранить</button>`);
}
function saveArtistName(){
  const val = (document.getElementById('artist-name') || {}).value || '';
  S.player.music.artistName = val.trim().slice(0,24) || playerFullName(S.player);
  saveGame();
  closeModal();
  musicRefresh();
  toast('Имя артиста обновлено', 'good');
}
function openCreatePlaylist(){
  openModal(`
    <div class="modal-head"><div><div class="kicker">Моя музыка</div><h3>Новый плейлист</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <label class="field">Название<input id="playlist-name" maxlength="30" placeholder="Например: В раздевалке"></label>
    <button class="btn wide" onclick="createPlaylistUI()">Создать</button>`);
}
function createPlaylistUI(){
  const name = ((document.getElementById('playlist-name') || {}).value || '').trim();
  if (!name){ toast('Введи название', 'bad'); return; }
  const m = S.player.music;
  m.playlists = m.playlists || [];
  m.playlists.push({id:'pl_'+Date.now(), name:name.slice(0,30), trackIds:musicState.current?[musicState.current.id]:[]});
  saveGame();
  closeModal();
  musicRefresh();
  toast('Плейлист создан', 'good');
}
function playPlaylist(id){
  const p = (S.player.music.playlists || []).find(x => x.id === id);
  if (!p || !p.trackIds.length){ toast('Плейлист пуст', 'info'); return; }
  musicState.queue = p.trackIds.slice();
  musicPlay(p.trackIds[0]);
}
function deletePlaylist(id){
  const m = S.player.music;
  m.playlists = (m.playlists || []).filter(p => p.id !== id);
  saveGame();
  musicRefresh();
}

/* expose for ui.js */
window.musicState = musicState;
