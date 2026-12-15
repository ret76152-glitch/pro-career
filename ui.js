'use strict';

/* ============================================================
   PRO CAREER — UI
   ============================================================ */

const $ = s => document.querySelector(s);
let view = 'hub';
const uiState = {matchTab:'fixtures', socialTab:'instagram', shopTab:'car', trainingSlot:0};
let marketLeague = null;
let academyLeague = null;
let draft = {
  skin:'#e8b894', hair:'short', hairColor:'#2a1a12',
  height:182, country:'Украина', position:'ST', number:10, startYear:2023
};
let pendingOfferData = null;
let pendingSeasonSummary = null;
let pendingWeeklySummary = null;
let pendingWeekSeasonSummary = null;
let viewerState = {detail:null, minute:0, playing:false, speed:1, timer:null};
const STADIUMS = {
  'Реал Мадрид':'Сантьяго Бернабеу','Барселона':'Камп Ноу','Манчестер Сити':'Этихад',
  'Арсенал':'Эмирейтс','Ливерпуль':'Энфилд','Бавария':'Альянц Арена','ПСЖ':'Парк де Пренс',
  'Интер':'Сан-Сиро','Милан':'Сан-Сиро','Ювентус':'Альянц Стэдиум','Боруссия Дортмунд':'Сигнал Идуна Парк',
  'Байер Леверкузен':'БайАрена','Атлетико Мадрид':'Метрополитано','Бенфика':'Эштадиу да Луш',
  'Порту':'Драгау','Спортинг':'Жозе Алваладе','Аякс':'Йохан Кройф Арена','ПСВ':'Филипс Стадион',
  'Галатасарай':'Рамс Парк','Шахтёр Донецк':'Донбасс Арена','Динамо Киев':'Олимпийский',
  'Ривер Плейт':'Монументаль','Бока Хуниорс':'Ла Бомбонера','Фламенго':'Маракана',
  'Палмейрас':'Альянц Парк','Интер Майами':'Чейз Стэдиум','Аль-Хиляль':'Кингдом Арена',
  'Аль-Наср':'Аль-Авваль Парк','Зенит':'Газпром Арена','Фенербахче':'Шюкрю Сарачоглу'
};

/* ---------------- visual helpers ---------------- */
function postGradient(seed){
  const h = hashStr(seed);
  const pair = CLUB_PALETTES[h % CLUB_PALETTES.length];
  const angle = 120 + (h % 120);
  return `linear-gradient(${angle}deg, ${pair[1]}, ${pair[0]} 55%, #0b1711)`;
}
const TRANSLIT = {а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'};
function slugName(s){
  return String(s||'player').toLowerCase().split('').map(c => TRANSLIT[c] !== undefined ? TRANSLIT[c] : c).join('').replace(/[^a-z0-9]/g,'') || 'player';
}
function shade(hex, amt){
  const n = parseInt(hex.replace('#',''),16);
  let r = (n>>16)&255, g = (n>>8)&255, b = n&255;
  r = clamp(r+amt,0,255); g = clamp(g+amt,0,255); b = clamp(b+amt,0,255);
  return '#' + [r,g,b].map(v => v.toString(16).padStart(2,'0')).join('');
}
function hairSVG(style, color){
  switch(style){
    case 'bald': return '';
    case 'buzz':
      return `<path d="M38 44 Q38 25 60 24 Q82 25 82 44 Q79 36 60 35 Q41 36 38 44Z" fill="${color}" opacity=".94"/>`;
    case 'curly':
      return `<g fill="${color}"><circle cx="43" cy="35" r="8"/><circle cx="52" cy="27" r="9"/><circle cx="63" cy="26" r="9"/><circle cx="74" cy="31" r="8"/><circle cx="80" cy="41" r="6"/><circle cx="38" cy="42" r="6"/></g>`;
    case 'long':
      return `<path d="M35 49 Q34 20 60 19 Q86 20 85 49 L83 64 Q80 52 80 40 Q76 31 60 30 Q44 31 40 40 Q40 52 37 64Z" fill="${color}"/>`;
    case 'mohawk':
      return `<path d="M52 33 Q55 12 60 12 Q65 12 68 33 Q60 28 52 33Z" fill="${color}"/>`;
    default:
      return `<path d="M36 45 Q36 22 60 21 Q84 22 84 45 Q81 34 60 33 Q39 34 36 45Z" fill="${color}"/>`;
  }
}
function avatarSVG(p){
  const ap = (p && p.appearance) || p || {};
  const skin = ap.skin || '#e8b894';
  const hairStyle = ap.hair || 'short';
  const hairColor = ap.hairColor || '#2a1a12';
  const [c1,c2] = clubColors(p && p.clubId);
  const number = (p && p.number) || 10;
  const uid = 'av' + Math.random().toString(36).slice(2,8);
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="${uid}bg" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#0f2a1e"/><stop offset="1" stop-color="#06100c"/>
      </linearGradient>
      <linearGradient id="${uid}kit" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
      </linearGradient>
      <radialGradient id="${uid}glow" cx="50%" cy="42%" r="55%">
        <stop stop-color="rgba(52,211,153,.2)"/><stop offset="1" stop-color="rgba(52,211,153,0)"/>
      </radialGradient>
    </defs>
    <rect width="120" height="120" fill="url(#${uid}bg)"/>
    <circle cx="60" cy="58" r="50" fill="url(#${uid}glow)"/>
    <path d="M14 120 Q16 89 39 81 L81 81 Q104 89 106 120 Z" fill="url(#${uid}kit)"/>
    <path d="M39 81 Q60 92 81 81 L81 89 Q60 100 39 89 Z" fill="rgba(0,0,0,.2)"/>
    <text x="60" y="114" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="21" font-weight="800" fill="#ffffff" opacity=".94">${number}</text>
    <rect x="50" y="65" width="20" height="19" rx="8" fill="${shade(skin,-18)}"/>
    <ellipse cx="60" cy="49" rx="24" ry="27" fill="${skin}"/>
    <ellipse cx="35" cy="51" rx="5" ry="7" fill="${skin}"/>
    <ellipse cx="85" cy="51" rx="5" ry="7" fill="${skin}"/>
    ${hairSVG(hairStyle, hairColor)}
    <path d="M45 45 Q50 43 54 45" stroke="${hairColor}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M66 45 Q70 43 75 45" stroke="${hairColor}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="50" cy="50" rx="2.2" ry="2.6" fill="#1b1b1b"/>
    <ellipse cx="70" cy="50" rx="2.2" ry="2.6" fill="#1b1b1b"/>
    <path d="M60 50 L58 57 Q60 58.5 62 57" stroke="rgba(0,0,0,.26)" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <path d="M53 63 Q60 67 67 63" stroke="rgba(60,20,20,.5)" stroke-width="2" fill="none" stroke-linecap="round"/>
  </svg>`;
}
function clubBadge(club, size){
  size = size || 36;
  const logo = club && window.CLUB_LOGOS && window.CLUB_LOGOS[club.name];
  if (logo){
    return `<img class="club-badge club-logo" src="${logo}" alt="" style="width:${size}px;height:${size}px">`;
  }
  const [c1,c2] = clubColors(club ? club.id : 'free-agent');
  return `<div class="club-badge" style="width:${size}px;height:${Math.round(size*1.14)}px;font-size:${Math.max(7,Math.round(size*.3))}px;background:linear-gradient(135deg,${c1},${c2})">${esc(initials(club ? club.name : 'FA'))}</div>`;
}
function statBar(label, value, color){
  return `<div class="mini-bar-row"><span>${label}</span><div class="mini-bar"><i class="${color}" style="width:${clamp(value,0,100)}%"></i></div><b>${Math.round(value)}</b></div>`;
}
function compLabel(comp){
  return {league:'Лига', cup:'Кубок', ucl:'Лига чемпионов', uel:'Лига Европы', uecl:'Лига конференций', uefa:'Лига Европы', national:'Сборная', friendly:'Товарищеский', cwc:'Клубный ЧМ', intercontinental:'Межконтинентальный'}[comp] || comp;
}
function roleLabel(status){
  return {academy:'Академия', rotation:'Ротация', starter:'Основа', star:'Звезда'}[status] || 'Ротация';
}
function playerFullName(p){ return `${p.firstName} ${p.lastName}`; }

/* ============================================================
   SETUP
   ============================================================ */
function buildSetup(){
  const countrySel = $('#f-country');
  if (countrySel){
    countrySel.innerHTML = LEAGUES.map(l => `<option value="${l.country}">${l.country}</option>`).join('');
    countrySel.value = draft.country;
  }
  const posGrid = $('#pos-grid');
  if (posGrid){
    posGrid.innerHTML = POSITIONS.map(p =>
      `<button type="button" class="pos-chip ${draft.position===p.id?'active':''}" data-pos="${p.id}" onclick="pickPosition('${p.id}')"><b>${p.short}</b><span>${p.name}</span></button>`
    ).join('');
  }
  const skins = $('#skin-swatches');
  if (skins){
    skins.innerHTML = SKIN_TONES.map(c =>
      `<button type="button" class="swatch ${draft.skin===c?'active':''}" data-color="${c}" style="background:${c}" onclick="pickSkin('${c}')" aria-label="тон кожи"></button>`
    ).join('');
  }
  const hairs = $('#hair-styles');
  if (hairs){
    hairs.innerHTML = HAIR_STYLES.map(h =>
      `<button type="button" class="chip ${draft.hair===h.id?'active':''}" data-hair="${h.id}" onclick="pickHair('${h.id}')">${h.name}</button>`
    ).join('');
  }
  const colors = $('#hair-colors');
  if (colors){
    colors.innerHTML = HAIR_COLORS.map(c =>
      `<button type="button" class="swatch ${draft.hairColor===c?'active':''}" data-color="${c}" style="background:${c}" onclick="pickHairColor('${c}')" aria-label="цвет волос"></button>`
    ).join('');
  }
  updateDraft();
}
function pickPosition(id){
  draft.position = id;
  document.querySelectorAll('#pos-grid .pos-chip').forEach(b => b.classList.toggle('active', b.dataset.pos === id));
  updateDraft();
}
function pickSkin(color){
  draft.skin = color;
  document.querySelectorAll('#skin-swatches .swatch').forEach(b => b.classList.toggle('active', b.dataset.color === color));
  updateDraft();
}
function pickHair(id){
  draft.hair = id;
  document.querySelectorAll('#hair-styles .chip').forEach(b => b.classList.toggle('active', b.dataset.hair === id));
  updateDraft();
}
function pickHairColor(color){
  draft.hairColor = color;
  document.querySelectorAll('#hair-colors .swatch').forEach(b => b.classList.toggle('active', b.dataset.color === color));
  updateDraft();
}
function updateDraft(){
  const country = $('#f-country') ? $('#f-country').value : draft.country;
  const height = $('#f-height') ? +$('#f-height').value : draft.height;
  const number = $('#f-number') ? clamp(+$('#f-number').value || 10, 1, 99) : draft.number;
  const startYear = $('#f-start-year') ? +$('#f-start-year').value : draft.startYear;
  draft.country = country;
  draft.height = height;
  draft.number = number;
  draft.startYear = startYear;
  const first = $('#f-first') ? $('#f-first').value.trim() : '';
  const last = $('#f-last') ? $('#f-last').value.trim() : '';
  const av = $('#draft-avatar');
  if (av) av.innerHTML = avatarSVG({appearance:{skin:draft.skin, hair:draft.hair, hairColor:draft.hairColor}, number:draft.number, clubId:null});
  const nameEl = $('#draft-name');
  if (nameEl) nameEl.textContent = (first || 'Имя') + ' ' + (last || 'Фамилия');
  const metaEl = $('#draft-meta');
  if (metaEl) metaEl.textContent = `${positionName(draft.position)} · #${draft.number} · ${draft.country}`;
  const hv = $('#height-val');
  if (hv) hv.textContent = height + ' см';
  const pot = $('#draft-potential');
  if (pot) pot.textContent = starsFor(88);
  const seasonBadge = $('#setup-season-badge');
  if (seasonBadge) seasonBadge.textContent = `16–18 лет · сезон ${seasonLabel(startYear)}`;
}
function handleCreate(e){
  e.preventDefault();
  const firstName = $('#f-first').value.trim();
  const lastName = $('#f-last').value.trim();
  const age = +$('#f-age').value;
  const number = clamp(+$('#f-number').value || 10, 1, 99);
  const country = $('#f-country').value;
  const startYear = +$('#f-start-year').value || 2023;
  if (!firstName || !lastName){ toast('Заполни имя и фамилию','bad'); return false; }
  if (!age || age < 16 || age > 18){ toast('Возраст должен быть от 16 до 18','bad'); return false; }
  if (!country){ toast('Выбери страну','bad'); return false; }
  pendingOfferData = preparePlayer({
    firstName, lastName, age, country, startYear,
    position: draft.position,
    number,
    appearance: {skin:draft.skin, hair:draft.hair, hairColor:draft.hairColor, height:draft.height}
  });
  if (!pendingOfferData.offers.length){ toast('Не удалось получить предложения','bad'); return false; }
  $('#setup').style.display = 'none';
  $('#offers').classList.remove('hidden');
  renderOffers();
  window.scrollTo({top:0, behavior:'smooth'});
  return false;
}
function renderOffers(){
  if (!pendingOfferData) return;
  const {player, offers} = pendingOfferData;
  const sub = $('#offers-sub');
  if (sub) sub.innerHTML = `${esc(player.firstName)} ${esc(player.lastName)} · ${positionName(player.position)} · ${player.overall} OVR · потенциал ${starsFor(player.potential)}<br>Сезон ${seasonLabel(pendingStartYear)} · ${offers.length} академий · выбери клуб, базу и путь развития.`;
  const grid = $('#offer-grid');
  grid.innerHTML = offers.map((o,i) => {
    const tag = o.difficulty || 'Академия';
    const stars = '★'.repeat(clamp(Math.round(o.facilities/2),1,5));
    return `<article class="offer-card ${i===1?'best':''}">
      <span class="offer-tag">${esc(tag)}</span>
      <div class="offer-top">
        ${clubBadge(o.club, 58)}
        <div class="offer-club"><h3>${esc(o.club.name)}</h3><div class="offer-league">${esc(o.academyName || 'Академия')} · ${esc(o.club.country)}</div></div>
      </div>
      <div class="offer-stars">${stars}</div>
      <div class="offer-desc">${esc(o.desc)}</div>
      <div class="offer-stats">
        <div class="offer-stat"><span>Академия</span><b>${esc(o.academyName || 'Академия')}</b></div>
        <div class="offer-stat"><span>Стипендия</span><b>${fmtMoney(o.wage)}/нед</b></div>
        <div class="offer-stat"><span>База</span><b>${o.facilities}/10</b></div>
        <div class="offer-stat"><span>Сложность</span><b>${esc(o.difficulty || 'Средняя')}</b></div>
        <div class="offer-stat"><span>Фокус</span><b>${esc(o.focus || 'Развитие')}</b></div>
        <div class="offer-stat"><span>Срок</span><b>${o.years} года</b></div>
      </div>
      <div class="offer-desc" style="border-top:none;padding-top:0;margin-top:0;color:#8fa79a;font-size:11px">${esc(o.expected)}</div>
      <div class="offer-actions"><button class="btn wide" onclick="chooseOfferUI(${i})">Начать в академии</button></div>
    </article>`;
  }).join('');
}
function academyOfferFor(club){
  const a = ACADEMIES.find(x => x.clubName === club.name);
  return {
    clubId: club.id,
    club,
    kind: 'academy',
    role: 'Академия',
    academyName: a ? a.name : 'Академия',
    wage: a ? a.stipend : 500 + Math.round(club.prestige * 5),
    years: 3,
    facilities: a ? a.facilities : Math.max(6, Math.min(10, club.facilities)),
    bonus: 0,
    desc: a ? a.desc : `Академия ${club.name}: путь в первую команду через молодёжную систему.`,
    expected: 'Молодёжная команда → основа',
    difficulty: a ? a.difficulty : 'Средняя',
    focus: a ? a.focus : 'Универсальное развитие'
  };
}
function openAllAcademies(){
  if (!pendingOfferData) return;
  const countryLeague = COUNTRY_LEAGUE[pendingOfferData.player.country];
  academyLeague = countryLeague ? countryLeague.id : LEAGUES[0].id;
  openModal(`
    <div class="modal-head"><div><div class="kicker">Сезон ${seasonLabel(pendingStartYear)}</div><h3>Все академии</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <p class="muted small" style="margin-bottom:12px;line-height:1.55">Можно выбрать академию любого клуба. Чем выше престиж и база — тем лучше развитие, но сложнее пробиться в основу.</p>
    <label class="field">Лига
      <select id="academy-league" onchange="selectAcademyLeague(this.value)">
        ${LEAGUES.map(l => `<option value="${l.id}" ${l.id===academyLeague?'selected':''}>${l.flag} ${esc(l.name)} · ${esc(l.country)}</option>`).join('')}
      </select>
    </label>
    <div class="market-list" id="academy-list"></div>`);
  renderAcademyList();
}
function selectAcademyLeague(id){
  academyLeague = id;
  renderAcademyList();
}
function renderAcademyList(){
  const el = $('#academy-list');
  if (!el) return;
  const league = LEAGUE_BY_ID[academyLeague];
  if (!league) return;
  const clubs = league.clubIds.map(id => CLUB_BY_ID[id]).sort((a,b) => b.prestige - a.prestige);
  el.innerHTML = clubs.map(c => {
    const offer = academyOfferFor(c);
    return `<div class="market-row">
      ${clubBadge(c,30)}
      <div class="market-club"><b>${esc(c.name)}</b><span>${esc(c.leagueName)} · ${'★'.repeat(clamp(Math.round(c.prestige/20),1,5))}</span></div>
      <div class="market-interest"><span>база</span><b>${offer.facilities}/10</b></div>
      <div class="market-wage"><span>стипендия</span><b>${fmtMoney(offer.wage)}</b></div>
      <div class="market-action"><button class="btn small ghost" onclick="chooseAcademyClub('${c.id}')">Выбрать</button></div>
    </div>`;
  }).join('');
}
function chooseAcademyClub(clubId){
  if (!pendingOfferData) return;
  const club = CLUB_BY_ID[clubId];
  if (!club) return;
  const offer = academyOfferFor(club);
  pendingOfferData.offers.push(offer);
  const index = pendingOfferData.offers.length - 1;
  closeModal();
  chooseOfferUI(index);
}
function chooseOfferUI(index){
  if (!pendingOfferData) return;
  const offer = pendingOfferData.offers[index];
  if (!chooseOffer(index)){ toast('Не удалось начать карьеру','bad'); return; }
  pendingOfferData = null;
  enterGame();
  view = 'hub';
  render();
  toast(`Ты в академии ${offer && offer.club ? offer.club.name : ''}. Карьера начинается!`, 'good');
}
function enterGame(){
  $('#setup').style.display = 'none';
  $('#offers').classList.add('hidden');
  $('#game').classList.remove('hidden');
}

/* ============================================================
   CORE RENDER
   ============================================================ */
function viewTitle(){
  return {hub:'Обзор', club:'Клуб', matches:'Матчи', europe:'Еврокубки', training:'Тренировки', transfers:'Трансферы', national:'Сборная', music:'Музыка', social:'Соцсети', life:'Жизнь', career:'Карьера'}[view] || 'PRO CAREER';
}
function go(v){
  view = v;
  if (v === 'europe') uiState.matchTab = 'ucl';
  render();
  window.scrollTo({top:0, behavior:'smooth'});
}
function render(){
  if (!S) return;
  if (S.coach){ renderCoachCareer(); return; }
  if (S.player.retired){ renderRetirement(); return; }
  renderTopbar();
  document.querySelectorAll('.nav-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  const host = $('#view');
  if (view === 'club') renderClub(host);
  else if (view === 'matches') renderMatches(host);
  else if (view === 'europe') renderMatches(host);
  else if (view === 'training') renderTraining(host);
  else if (view === 'transfers') renderTransfers(host);
  else if (view === 'national') renderNational(host);
  else if (view === 'music') renderMusic(host);
  else if (view === 'social') renderSocial(host);
  else if (view === 'life') renderLife(host);
  else if (view === 'career') renderCareer(host);
  else renderHub(host);
  if (typeof updateMusicMini === 'function') updateMusicMini();
}
function uclStageLabel(stage){
  return {league:'ЛЧ · общий этап', playoff:'ЛЧ · плей-офф', r16:'ЛЧ · 1/8',
    qf:'ЛЧ · 1/4', sf:'ЛЧ · 1/2', final:'ЛЧ · финал'}[stage] || 'ЛЧ';
}
function weekStatus(){
  if (!S.season) return '';
  if (S.season.phase === 'offseason') return 'Межсезонье';
  const cal = S.season.calendar[S.season.weekIndex];
  if (!cal) return 'Сезон завершён';
  if (cal.type === 'league'){
    const parts = [`Тур ${cal.round} · ${matchDayText('league')}`];
    if (cal.cup) parts.push(`Кубок · ${matchDayText('cup')}`);
    if (cal.ucl){
      let label = uclStageLabel(cal.ucl);
      if (cal.ucl !== 'league' && S.season.ucl) label += S.season.ucl.leg === 2 ? ' (ответный)' : ' (1-й матч)';
      parts.push(`${label} · ${matchDayText('ucl')}`);
    }
    return parts.join(' · ');
  }
  if (cal.type === 'uclFinal'){
    return `${matchDayText('uclFinal')} · Финал Лиги чемпионов`;
  }
  if (cal.type === 'intl') return `${matchDayText('national')} · Сборная`;
  let label = cal.type === 'preseason' ? 'Предсезонка'
    : cal.type === 'cwc' ? 'Клубный ЧМ'
    : cal.type === 'intercontinental' ? 'Межконтинентальный кубок'
    : 'Тур ' + cal.round;
  return `${dateLabel(S.season.dateISO)} · ${label}`;
}
function renderTopbar(){
  const p = S.player, club = currentClub();
  const off = S.season.phase === 'offseason';
  $('#topbar').innerHTML = `
    <div class="tb-left">
      <div class="tb-title">${viewTitle()}</div>
      <div class="tb-day"><span class="live-dot"></span>${seasonLabel(S.season.year)} · ${weekStatus()}</div>
    </div>
    <div class="tb-right">
      <div class="week-club">${clubBadge(club, 30)}<span>${esc(club ? club.name : 'Свободный агент')}</span></div>
      <div class="stat-chip ovr"><span>Рейтинг</span><b>${p.overall}</b></div>
      <div class="stat-chip small hide-mobile"><span>Форма</span><b>${Math.round(p.form)}</b></div>
      <div class="stat-chip small hide-mobile"><span>Усталость</span><b>${Math.round(p.fatigue)}</b></div>
      ${p.injury ? `<div class="stat-chip small"><span>Травма</span><b>${p.injury.weeks} нед.</b></div>` : ''}
      <button class="stat-chip bell" onclick="openNewsTab()" title="Новости"><span>🔔</span><b>${(S.news || []).length}</b></button>
      <div class="stat-chip money"><span>Баланс</span><b>${fmtMoney(p.money)}</b></div>
      <div class="stat-chip"><span>Подписчики</span><b>${fmtShort(totalFollowers(p))}</b></div>
      ${off
        ? `<button class="btn btn-next" onclick="handleStartSeason()">Начать сезон →</button>`
        : `<button class="btn btn-next" onclick="handleAdvance()">Следующая неделя →</button>`}
    </div>`;
  const sideSeason = $('#side-season');
  if (sideSeason) sideSeason.textContent = 'Сезон ' + seasonLabel(S.season.year);
  const sideDate = $('#side-date');
  if (sideDate) sideDate.textContent = off ? 'Межсезонье' : weekStatus();
  const sideClub = $('#side-club');
  if (sideClub) sideClub.textContent = club ? club.name : '—';
  const sideOvr = $('#side-ovr');
  if (sideOvr) sideOvr.textContent = p.overall;
  const bar = $('#side-progress');
  if (bar) bar.style.width = clamp(p.overall / Math.max(1,p.potential) * 100, 3, 100) + '%';
}

/* ============================================================
   HUB
   ============================================================ */
function renderPlayerHero(){
  const p = S.player, club = currentClub();
  return `<section class="player-hero">
    <div class="hero-avatar">${avatarSVG(p)}</div>
    <div class="hero-info">
      <div class="kicker">${positionName(p.position)} · #${p.number} · ${p.age} лет · ${flagOf(p.country)} ${esc(p.country)}</div>
      <div class="hero-name">${esc(playerFullName(p))}</div>
      <div class="hero-meta">
        <span class="hero-club">${clubBadge(club, 22)} ${club ? esc(club.name) : 'Свободный агент'}</span>
        <span>·</span><span>${club ? esc(club.leagueName) : '—'}</span>
      </div>
      <div class="hero-tags">
        <span class="hero-tag">${roleLabel(p.squadStatus)}</span>
        ${p.captain ? '<span class="hero-tag captain">Капитан</span>' : ''}
        <span class="hero-tag">Потенциал ${starsFor(p.potential)}</span>
        <span class="hero-tag">${p.injury ? 'Травма: ' + esc(p.injury.type) : 'Готов играть'}</span>
      </div>
    </div>
    <div class="hero-right">
      <div class="ovr-ring" style="--ovr:${p.overall}"><div class="ovr-inner"><b>${p.overall}</b><span>OVR</span></div></div>
      <div class="hero-value"><span>Стоимость</span><b>${fmtMoney(p.value)}</b></div>
      <div class="hero-bars">
        ${statBar('Форма', p.form, 'green')}
        ${statBar('Усталость', p.fatigue, 'gold')}
        ${statBar('Мораль', p.morale, 'sky')}
      </div>
    </div>
  </section>`;
}
function uclOpponentForPlayer(){
  const U = S.season && S.season.ucl;
  if (!U || !U.playerClubId || U.winner) return null;
  const pc = U.playerClubId;
  let pairs = [];
  if (U.stage === 'league'){
    const fx = U.fixtures[U.round];
    if (!fx) return null;
    pairs = fx;
  } else if (U.stage === 'final'){
    pairs = U.koTeams && U.koTeams.length >= 2 ? [[U.koTeams[0], U.koTeams[1]]] : [];
  } else {
    pairs = uclPairsForStage(U.stage);
  }
  const tie = (pairs || []).find(([h,a]) => h === pc || a === pc);
  if (!tie) return null;
  const home = tie[0] === pc;
  const opponent = CLUB_BY_ID[home ? tie[1] : tie[0]];
  if (!opponent) return null;
  return {
    opponent, home,
    date: matchDayText('ucl'), leg: U.leg, stage: U.stage
  };
}
function nextMatchInfo(){
  if (!S.season || S.season.phase !== 'season') return null;
  const cal0 = S.season.calendar[S.season.weekIndex];
  if (cal0 && cal0.type === 'preseason'){
    const tour = S.season.tour;
    const tm = tour && tour.matches.find(x => x.week === S.season.weekIndex && !x.result);
    if (!tm) return null;
    return {
      opponent: CLUB_BY_ID[tm.opponentId],
      home: false,
      comp: 'friendly',
      tour: true,
      destination: tour.region,
      city: tour.city,
      date: matchDayText('friendly'),
      week: tm.week,
      calendar: cal0
    };
  }
  if (cal0 && cal0.type === 'cwc' && S.season.cwc && !S.season.cwc.winner){
    const opp = tournamentPairForPlayer(S.season.cwc);
    if (opp) return {opponent:opp, home:true, comp:'cwc', cwc:true, date:matchDayText('cwc'), calendar:cal0};
  }
  if (cal0 && cal0.type === 'intercontinental' && S.season.ucl && S.season.ucl.winner === S.player.clubId){
    let id = S.season.intercontinentalOpponent;
    if (!id){
      const names = ['Бока Хуниорс','Ривер Плейт','Фламенго','Палмейрас'];
      id = (clubByName(pick(names)) || {}).id;
      S.season.intercontinentalOpponent = id;
      saveGame();
    }
    const opp = CLUB_BY_ID[id];
    if (opp) return {opponent:opp, home:true, comp:'intercontinental', inter:true, date:matchDayText('intercontinental'), calendar:cal0};
  }
  const L = S.season.league;
  if (!L) return null;
  const fixtures = L.fixtures[L.round];
  if (!fixtures) return null;
  const tie = fixtures.find(([h,a]) => h === S.player.clubId || a === S.player.clubId);
  if (!tie) return null;
  const home = tie[0] === S.player.clubId;
  return {
    opponent: CLUB_BY_ID[home ? tie[1] : tie[0]],
    home,
    round: L.round + 1,
    date: matchDayText('league'),
    ucl: uclOpponentForPlayer(),
    calendar: S.season.calendar[S.season.weekIndex]
  };
}
function renderNextMatch(){
  const nm = nextMatchInfo();
  if (!nm){
    return `<div class="next-match"><div class="nm-kicker">Календарь</div><div><div class="nm-teams">Матчей на этой неделе нет</div><div class="nm-meta">Тренируйся и готовься к следующему туру.</div></div><span class="nm-tag">Предсезонка</span></div>`;
  }
  if (nm.tour){
    return `<div class="next-match">
      <div>
        <div class="nm-kicker">Предсезонный тур · ${esc(nm.destination)}</div>
        <div class="nm-teams">${clubBadge(currentClub(), 28)} <span>${esc(currentClub().name)}</span><span class="nm-vs">vs</span>${clubBadge(nm.opponent, 28)} <span>${esc(nm.opponent.name)}</span></div>
        <div class="nm-meta">${esc(nm.date)} · Товарищеский матч · ${esc(nm.city)} · ✈️ в гостях — будет тяжело</div>
      </div>
      <div class="nm-actions">
        <span class="nm-tag">Тур</span>
        ${currentWeekHasClubMatch() ? `<button class="btn small" onclick="handlePlayMatch()">▶ Играть матч</button>` : ''}
      </div>
    </div>`;
  }
  if (nm.cwc || nm.inter){
    const title = nm.cwc ? 'Клубный чемпионат мира' : 'Межконтинентальный кубок';
    return `<div class="next-match">
      <div>
        <div class="nm-kicker">${title}</div>
        <div class="nm-teams">${clubBadge(currentClub(), 28)} <span>${esc(currentClub().name)}</span><span class="nm-vs">vs</span>${clubBadge(nm.opponent, 28)} <span>${esc(nm.opponent.name)}</span></div>
        <div class="nm-meta">${esc(nm.date)} · ${nm.cwc ? 'турнир клубов' : 'финал чемпионов'} · 🏆 трофей на кону</div>
      </div>
      <div class="nm-actions">
        <span class="nm-tag">${nm.cwc ? 'КЧМ' : 'МК'}</span>
        ${currentWeekHasClubMatch() ? `<button class="btn small" onclick="handlePlayMatch()">▶ Играть матч</button>` : ''}
      </div>
    </div>`;
  }
  const cal = nm.calendar || {};
  return `<div class="next-match">
    <div>
      <div class="nm-kicker">Следующий матч · ${nm.home ? 'дома' : 'в гостях'}</div>
      <div class="nm-teams">${clubBadge(currentClub(), 28)} <span>${esc(currentClub().name)}</span><span class="nm-vs">vs</span>${clubBadge(nm.opponent, 28)} <span>${esc(nm.opponent.name)}</span></div>
      <div class="nm-meta">${esc(nm.date)} · Лига, тур ${nm.round}${cal.cup ? ' · Кубок ' + matchDayText('cup') : ''} · ${nm.home ? '🏠 дома — играем при своих' : '✈️ в гостях — будет тяжело'}</div>
      ${nm.ucl ? `<div class="nm-meta nm-ucl"><b>Лига чемпионов</b> · ${esc(nm.ucl.date)} · ${esc(nm.ucl.opponent.name)} · ${nm.ucl.home ? 'дома' : 'в гостях'}${nm.ucl.stage !== 'league' ? (nm.ucl.leg === 2 ? ' · ответный матч' : ' · первый матч') : ''}</div>` : ''}
    </div>
    <div class="nm-actions">
      <span class="nm-tag">Тур ${nm.round}</span>
      ${currentWeekHasClubMatch() ? `<button class="btn small" onclick="handlePlayMatch()">▶ Играть матч</button>` : ''}
    </div>
  </div>`;
}
function renderWeekPanel(){
  const p = S.player;
  const plan = ensureTrainingPlan(p);
  const days = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const sessions = plan.sessions.map((focus, i) => {
    const info = trainingFocusInfo(focus);
    return `<div class="focus-card active"><b>${days[i]} · ${info.icon} ${esc(info.name)}</b><span>${esc(info.desc)}</span></div>`;
  }).join('');
  return `<section class="panel">
    <div class="panel-head"><h3>Тренировочная неделя</h3><span class="muted">${plan.intensity === 'light' ? 'лёгкая' : plan.intensity === 'intense' ? 'интенсивная' : 'обычная'} нагрузка</span></div>
    <div class="focus-grid">
      ${sessions}
    </div>
    <div class="focus-grid" style="margin-top:8px">
      <div class="focus-card"><b>${Math.round(p.trainingPoints || 0)} TP</b><span>Очки тренировок</span></div>
      <div class="focus-card"><b>${Math.round(p.fatigue)} / 100</b><span>Усталость</span></div>
      <div class="focus-card"><b>${Math.round(p.trust)} / 100</b><span>Доверие тренера</span></div>
      <div class="focus-card"><b>${Math.round(p.form)} / 100</b><span>Форма</span></div>
    </div>
    <div class="intensity-row">
      <span class="muted small" style="flex:1">Изменить упражнения можно в разделе «Тренировки».</span>
      <button class="btn small" onclick="handleAdvance()">Играть неделю →</button>
    </div>
  </section>`;
}
function renderOffseasonHub(host){
  const p = S.player;
  const summary = S.season.summary;
  const offers = S.season.offers || [];
  host.innerHTML = `
    ${renderPlayerHero()}
    <div class="offseason-banner">
      <span class="os-icon">${p.freeAgent ? '🕊️' : '🌴'}</span>
      <div><b>${p.freeAgent ? 'Свободный агент' : 'Межсезонье · сезон ' + seasonLabel(S.season.year) + ' завершён'}</b><span>${p.freeAgent ? 'Контракт расторгнут. Выбери новый клуб из предложений.' : 'Трансферное окно открыто. Можно отдохнуть, сменить клуб или сразу начать новый сезон.'}</span></div>
      ${p.freeAgent ? `<button class="btn gold" onclick="openFreeAgentModal()">Выбрать клуб →</button>` : `<button class="btn gold" onclick="handleStartSeason()">Начать сезон ${seasonLabel(S.season.year+1)} →</button>`}
    </div>
    ${renderNationalTournamentPanel()}
    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h3>Итоги сезона</h3><span class="muted">${summary ? summary.club : ''}</span></div>
        ${summary ? `
          <div class="stats-row" style="margin-bottom:14px">
            <div class="stat-box"><span>Место</span><b>${summary.position}</b></div>
            <div class="stat-box"><span>Голы</span><b>${summary.stats.goals}</b></div>
            <div class="stat-box"><span>Ассисты</span><b>${summary.stats.assists}</b></div>
            <div class="stat-box"><span>Оценка</span><b>${avgRating(summary.stats).toFixed(2)}</b></div>
          </div>
          <div class="summary-grid">
            <div class="summary-row"><span>Чемпион лиги</span><b>${esc(summary.champion)}</b></div>
            <div class="summary-row"><span>Кубок страны</span><b>${esc(summary.cupWinner)}</b></div>
            <div class="summary-row"><span>Лига чемпионов</span><b>${esc(summary.uclWinner)}</b></div>
            ${summary.uelWinner && summary.uelWinner !== '—' ? `<div class="summary-row"><span>Лига Европы</span><b>${esc(summary.uelWinner)}</b></div>` : ''}
            ${summary.ueclWinner && summary.ueclWinner !== '—' ? `<div class="summary-row"><span>Лига конференций</span><b>${esc(summary.ueclWinner)}</b></div>` : ''}
          </div>
          ${summary.trophies.length ? `<div class="panel-head"><h3>Трофеи</h3></div><div class="trophy-grid">${summary.trophies.map(t=>`<div class="trophy-card"><span class="trophy-icon">🏆</span><b>${esc(t.name)}</b><span>${t.season}</span></div>`).join('')}</div>` : ''}
          ${summary.awards.length ? `<div class="award-list" style="margin-top:12px">${summary.awards.map(a=>`<div class="award-row"><span>🏅</span><b>${esc(a)}</b></div>`).join('')}</div>` : ''}
          ${summary.national ? `<div class="tournament-card" style="margin-top:12px"><span class="tr-icon">🌍</span><div><b>${esc(summary.national.title)}</b><span>Победитель: ${esc(summary.national.winner)} · твой вклад: ${summary.national.playerGoals} голов</span></div></div>` : ''}
        ` : '<div class="empty-small">Итоги появятся после первого сезона.</div>'}
      </section>
      <section class="panel">
        <div class="panel-head"><h3>${p.freeAgent ? 'Предложения клубов' : 'Трансферное окно'}</h3><span class="muted">${p.freeAgent ? (p.freeAgentOffers||[]).length : offers.length} предложений</span></div>
        ${p.freeAgent
          ? ((p.freeAgentOffers||[]).length ? (p.freeAgentOffers||[]).slice(0,4).map((o,i)=>`<div class="sponsor-card" style="margin-bottom:7px"><span class="sponsor-logo" style="font-size:9px">${clubBadge(o.club,38)}</span><div class="sponsor-info"><b>${esc(o.club.name)}</b><span>${esc(o.club.leagueName)} · ${fmtMoney(o.wage)}/нед · ${o.roleLabel}</span></div><button class="btn small" onclick="signFreeAgentUI(${i})">Подписать</button></div>`).join('') : '<div class="empty-small">Пока нет предложений. Можно попросить агента найти варианты.</div>')
          : (offers.length ? offers.slice(0,3).map((o,i)=>`<div class="sponsor-card" style="margin-bottom:7px"><span class="sponsor-logo" style="font-size:9px">${clubBadge(o.club,38)}</span><div class="sponsor-info"><b>${esc(o.club.name)}</b><span>${esc(o.club.leagueName)} · ${o.type==='loan'?'аренда':'трансфер'} · ${fmtMoney(o.wage)}/нед</span></div><button class="btn small ghost" onclick="go('transfers')">Открыть</button></div>`).join('') : '<div class="empty-small">Пока нет предложений. Можно запросить трансфер или начать сезон.</div>')}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
          ${p.freeAgent ? `<button class="btn small" onclick="openFreeAgentModal()">Все предложения</button>` : `<button class="btn small ghost" onclick="go('transfers')">Все предложения</button>`}
          <button class="btn small ghost" onclick="go('life')">Отдых и покупки</button>
          ${!p.freeAgent ? `<button class="btn small ghost" onclick="handleBecomeFreeAgent()">Расторгнуть контракт</button>` : ''}
        </div>
        <div class="summary-grid" style="margin-top:16px">
          <div class="summary-row"><span>Контракт</span><b>${p.freeAgent ? 'Свободный агент' : p.contractYears + ' года'}</b></div>
          <div class="summary-row"><span>Зарплата</span><b>${p.freeAgent ? '—' : fmtMoney(p.wage) + '/нед'}</b></div>
          <div class="summary-row"><span>Баланс</span><b class="${p.money<0?'neg':'pos'}">${fmtMoney(p.money)}</b></div>
        </div>
      </section>
    </div>`;
}
function recentForm(clubId, n){
  const L = S && S.season ? S.season.league : null;
  if (!L || !Array.isArray(L.results)) return [];
  return L.results
    .filter(r => r.homeId === clubId || r.awayId === clubId)
    .sort((a,b) => b.round - a.round)
    .slice(0, n)
    .map(r => {
      const home = r.homeId === clubId;
      const gf = home ? r.hg : r.ag;
      const ga = home ? r.ag : r.hg;
      return { round:r.round, home, gf, ga, res: gf > ga ? 'win' : gf === ga ? 'draw' : 'loss' };
    })
    .reverse(); // слева старые, справа свежие
}
function formSparkline(clubId){
  const form = recentForm(clubId, 5);
  if (!form.length) return '<span class="muted small">—</span>';
  const y = {win:4, draw:15, loss:26};
  const pts = form.map((r,i) => `${i * (100 / Math.max(1, form.length - 1))},${y[r.res] || 15}`).join(' ');
  return `<svg class="form-spark" viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#22d3ee" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function formDotsHTML(clubId){
  const n = 5;
  const form = recentForm(clubId, n);
  let html = '';
  for (let i = form.length; i < n; i++) html += '<i class="form-dot empty" title="нет матча"></i>';
  form.forEach(r => {
    html += `<i class="form-dot ${r.res}" title="Тур ${r.round}: ${r.gf}:${r.ga} ${r.home ? 'дома' : 'в гостях'}"></i>`;
  });
  return `<span class="form-dots">${html}</span>`;
}
function coachTaskHTML(){
  const p = S.player, t = p.coachTask;
  if (!t) return '';
  const pct = clamp(t.progress / Math.max(1, t.target) * 100, 0, 100);
  return `<section class="panel">
    <div class="panel-head"><h3>Задание тренера</h3><span class="muted">${t.weeks} нед.</span></div>
    <div class="task-card">
      <b>${esc(t.text)}</b>
      <span>${Math.min(t.progress, t.target)} / ${t.target} · награда: +${t.rewardTP} TP, +${t.rewardTrust} доверия</span>
      <div class="task-bar"><i style="width:${pct}%"></i></div>
    </div>
  </section>`;
}
function hubLeadersPanel(){
  const L = S && S.season ? S.season.league : null;
  if (!L) return '';
  const goals = leagueLeaders(L, 'goal', 3);
  const assists = leagueLeaders(L, 'assist', 3);
  const mini = list => list.length
    ? list.map(r => `<div class="leader-mini-row"><span>${esc(r.name)}</span><b>${r.count}</b></div>`).join('')
    : '<div class="muted small">Пока нет данных.</div>';
  return `<section class="panel">
    <div class="panel-head"><h3>Лидеры лиги</h3><button class="link-btn" onclick="openLeadersTab()">Все →</button></div>
    <div class="leader-head">Бомбардиры</div><div class="leader-mini">${mini(goals)}</div>
    <div class="leader-head">Ассистенты</div><div class="leader-mini">${mini(assists)}</div>
    <div class="summary-row" style="margin-top:8px"><span>Новости</span><b><button class="link-btn" onclick="openNewsTab()">Все новости →</button></b></div>
  </section>`;
}
function renderCareerStrip(){
  const p = S.player;
  return `<div class="career-strip">
    <div><span>Капитан</span><b class="${p.captain ? 'gold' : ''}">${p.captain ? 'Да' : 'Нет'}</b></div>
    <div><span>Агент</span><b>${esc(agentById(p.agent).name)}</b></div>
    <div><span>Контракт</span><b>${p.contractYears} г.</b></div>
    <div><span>Задание тренера</span><b>${p.coachTask ? Math.min(p.coachTask.progress, p.coachTask.target) + '/' + p.coachTask.target : '—'}</b></div>
  </div>`;
}
function renderEuroStrip(){
  if (!S || !S.season) return '';
  const U = S.season.ucl, EL = S.season.uefa, CL = S.season.uecl;
  const uclPos = U && U.teams && U.teams.includes(S.player.clubId)
    ? Math.max(1, sortedTable({table:U.table}).findIndex(r => r.clubId === S.player.clubId) + 1) : null;
  const card = (title, T, tab, meta) => {
    const inTour = T && T.teams && T.teams.includes(S.player.clubId);
    return `<button class="euro-card" onclick="uiState.matchTab='${tab}';go('matches')" style="text-align:left;cursor:pointer">
      <span class="ec-name">${title}</span>
      <b class="ec-status">${T ? (T.winner ? esc(CLUB_BY_ID[T.winner].name) : inTour ? 'в игре' : 'вне турнира') : '—'}</b>
      <span class="ec-meta">${meta || (T && T.winner ? 'победитель' : T ? `раунд ${Math.min(T.round + 1, T.totalRounds)} из ${T.totalRounds}` : 'не проводится')}</span>
    </button>`;
  };
  return `<div class="euro-summary">
    ${card('Лига чемпионов', U, 'ucl', U && U.winner ? 'победитель' : uclPos ? `${uclPos}-е место · тур ${Math.min(U.round + 1, U.fixtures.length)}` : 'общий этап')}
    ${card('Лига Европы', EL, 'uefa', EL && EL.winner ? 'победитель' : EL && EL.playerClubId && EL.teams.includes(EL.playerClubId) ? 'плей-офф' : 'кубок')}
    ${card('Лига конференций', CL, 'uecl', CL && CL.winner ? 'победитель' : CL && CL.playerClubId && CL.teams.includes(CL.playerClubId) ? 'плей-офф' : 'кубок')}
  </div>`;
}
function renderHub(host){
  if (S.season.phase === 'offseason'){ renderOffseasonHub(host); return; }
  const p = S.player;
  const st = p.stats.season;
  const avg = avgRating(st);
  const news = (S.news || []).slice(0,7);
  const offers = S.season.offers || [];
  const club = currentClub();
  const leagueRow = S.season.league && club ? S.season.league.table[club.id] : null;
  const gf = leagueRow ? leagueRow.gf : 0;
  const ga = leagueRow ? leagueRow.ga : 0;
  host.innerHTML = `
    ${renderPlayerHero()}
    ${renderCareerStrip()}
    ${renderEuroStrip()}
    ${renderNextMatch()}
    ${S.season.mediaEvent ? mediaEventHTML(S.season.mediaEvent) : ''}
    <div class="stats-row">
      <div class="stat-box"><span>Матчи</span><b>${st.apps}</b><small>в основе: ${st.starts}</small></div>
      <div class="stat-box"><span>Голы</span><b>${st.goals}</b><small>+ ${st.assists} ассистов</small></div>
      <div class="stat-box"><span>Средняя оценка</span><b>${avg ? avg.toFixed(2) : '—'}</b><small>лучший игрок: ${st.motm}</small></div>
      <div class="stat-box"><span>Подписчики</span><b>${fmtShort(totalFollowers(p))}</b><small>${p.sponsors.length} спонсоров</small></div>
    </div>
    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h3>Лента</h3><span class="muted">${news.length ? 'последние события' : ''}</span></div>
        <div class="news-list">
          ${news.length ? news.map(n=>`<div class="news-item"><span class="news-dot"></span><div>${esc(n.text)}<div class="news-time">${n.date ? shortDate(n.date) : ''}</div></div></div>`).join('') : '<div class="empty-small">Новости появятся после первых матчей и событий.</div>'}
        </div>
      </section>
      <div style="display:flex;flex-direction:column;gap:14px">
        ${coachTaskHTML()}
        ${renderWeekPanel()}
        <section class="panel">
          <div class="panel-head"><h3>Клуб в лиге</h3><span class="muted">${leaguePosition()}-е место · ${leagueRow ? leagueRow.pts : 0} очков</span></div>
          <div class="summary-grid">
            <div class="summary-row"><span>Забито</span><b class="pos">${gf}</b></div>
            <div class="summary-row"><span>Пропущено</span><b class="${ga ? 'neg' : ''}">${ga}</b></div>
            <div class="summary-row"><span>Форма (5)</span><b>${formDotsHTML(club.id)}</b></div>
            <div class="summary-row"><span>График формы</span><b>${formSparkline(club.id)}</b></div>
          </div>
        </section>
        ${hubLeadersPanel()}
        <section class="panel">
          <div class="panel-head"><h3>Трансферы</h3><span class="muted">${isTransferWindow() ? 'окно открыто' : 'окно закрыто'}</span></div>
          ${offers.length ? `<div class="summary-row"><span>Предложений</span><b>${offers.length}</b></div><button class="btn ghost wide" style="margin-top:10px" onclick="go('transfers')">Открыть трансферы</button>` : `<div class="empty-small">${isTransferWindow() ? 'Предложений пока нет. Запроси варианты у агента.' : 'Следующее окно — зимой или летом.'}</div>`}
        </section>
      </div>
    </div>
    <div class="quick-grid" style="margin-top:16px">
      <button class="quick-card" onclick="go('training')"><div class="qc-icon train">🏋️</div><div class="qc-body"><b>Тренировки</b><span>${p.injury ? 'Восстановление' : 'Развивай атрибуты'}</span></div><div class="qc-arrow">→</div></button>
      <button class="quick-card" onclick="go('transfers')"><div class="qc-icon transfer">🔄</div><div class="qc-body"><b>Трансферы</b><span>${offers.length} предложений</span></div><div class="qc-arrow">→</div></button>
      <button class="quick-card" onclick="go('social')"><div class="qc-icon social">📱</div><div class="qc-body"><b>Соцсети</b><span>${fmtShort(totalFollowers(p))} подписчиков</span></div><div class="qc-arrow">→</div></button>
      <button class="quick-card" onclick="go('life')"><div class="qc-icon life">🏡</div><div class="qc-body"><b>Жизнь</b><span>${p.assets.length} покупок</span></div><div class="qc-arrow">→</div></button>
    </div>`;
}

/* ============================================================
   CLUB
   ============================================================ */
function renderClub(host){
  const p = S.player, club = currentClub();
  if (!club){
    host.innerHTML = '<div class="empty-state">Клуб не выбран.</div>';
    return;
  }
  const league = LEAGUE_BY_ID[club.leagueId];
  const squad = getSquad(club);
  const order = {GK:0, CB:1, LB:2, RB:3, CDM:4, CM:5, CAM:6, LW:7, RW:8, ST:9};
  const groupNames = {GK:'Вратари', CB:'Защитники', LB:'Защитники', RB:'Защитники', CDM:'Полузащитники', CM:'Полузащитники', CAM:'Полузащитники', LW:'Атака', RW:'Атака', ST:'Атака'};
  const entries = squad.map(x => ({...x}));
  entries.push({name:playerFullName(p), pos:p.position, overall:p.overall, age:p.age, country:p.country, isPlayer:true});
  entries.sort((a,b) => (order[a.pos] ?? 9) - (order[b.pos] ?? 9) || b.overall - a.overall);
  const rivals = entries.filter(x => x.pos === p.position && !x.isPlayer).sort((a,b) => b.overall - a.overall);
  const ahead = rivals.filter(x => x.overall > p.overall);
  const rank = 1 + ahead.length;
  const stadium = STADIUMS[club.name] || 'Домашняя арена';
  const pos = leaguePosition();
  let lastGroup = '';
  const squadRows = entries.map(x => {
    const g = groupNames[x.pos] || 'Игроки';
    const heading = g !== lastGroup ? `<div class="squad-group">${g}</div>` : '';
    lastGroup = g;
    return `${heading}<div class="squad-row ${x.isPlayer?'me':''}">
      <span class="squad-pos">${x.pos}</span>
      <span class="squad-name">${esc(x.name)}${x.isPlayer?'<b>ты</b>':''}</span>
      <span class="squad-country">${flagOf(x.country)}</span>
      <span class="squad-age">${x.age}</span>
      <span class="squad-ovr">${x.overall}</span>
    </div>`;
  }).join('');
  host.innerHTML = `
    <div class="page-head">
      <div><h2>Клуб</h2><p>Состав, конкуренция за место и статус в команде.</p></div>
      <button class="btn ghost" onclick="go('transfers')">Трансферный рынок</button>
    </div>
    <section class="club-hero">
      <div class="club-hero-crest">${clubBadge(club, 96)}</div>
      <div class="club-hero-info">
        <div class="kicker">${esc(club.country)} · ${esc(league ? league.name : '')}</div>
        <h1>${esc(club.name)}</h1>
        <div class="club-meta">${'★'.repeat(clamp(Math.round(club.prestige/20),1,5))} · База ${p.facilities || club.facilities}/10 · ${esc(stadium)}</div>
        <div class="club-tags">
          <span>${pos}-е место в лиге</span>
          <span>${esc(roleLabel(p.squadStatus))}</span>
          <span>Контракт: ${p.contractYears} г.</span>
        </div>
        <div class="club-form-row"><span class="kicker">Форма (5)</span>${formDotsHTML(club.id)}</div>
      </div>
      <div class="club-hero-stats">
        <div><b>${p.overall}</b><span>твой OVR</span></div>
        <div><b>${squad.length}</b><span>в заявке</span></div>
        <div><b>${fmtShort(p.value)} ₴</b><span>стоимость</span></div>
      </div>
    </section>
    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h3>Состав</h3><span class="muted">${entries.length} игроков</span></div>
        <div class="squad-list">${squadRows}</div>
      </section>
      <div style="display:flex;flex-direction:column;gap:14px">
        <section class="panel">
          <div class="panel-head"><h3>Конкуренция</h3><span class="muted">${positionName(p.position)}</span></div>
          <div class="competition-card">
            <div class="competition-rank">${rank}<small>место</small></div>
            <div>
              <b>${ahead.length ? 'Впереди ' + ahead.length + ' конкурент(а)' : 'Ты лучший на позиции'}</b>
              <p>${rivals.length ? 'В заявке: ' + rivals.slice(0,4).map(x => esc(x.name) + ' (' + x.overall + ')').join(', ') : 'Конкурентов на позицию нет.'}</p>
            </div>
          </div>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Контракт и статус</h3><span class="muted">${p.captain ? 'капитан' : 'игрок'}</span></div>
          <div class="summary-grid">
            <div class="summary-row"><span>Контракт</span><b>${p.contractYears} г.</b></div>
            <div class="summary-row"><span>Зарплата</span><b>${fmtMoney(p.wage)}/нед</b></div>
            <div class="summary-row"><span>Бонус за гол</span><b>${fmtMoney((p.bonuses||{}).goals||0)}</b></div>
            <div class="summary-row"><span>Игровой номер</span><b>#${p.number}</b></div>
            <div class="summary-row"><span>Агент</span><b>${esc(agentById(p.agent).name)}</b></div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
            <button class="btn small ghost" onclick="openContractModal()">Продлить</button>
            <button class="btn small ghost" onclick="openWageModal()">Зарплата</button>
            <button class="btn small ghost" onclick="openNumberModal()">Номер</button>
            <button class="btn small ghost" onclick="openAgentModal()">Агент</button>
            <button class="btn small ghost" onclick="handleTerminationRequest()">Расторгнуть</button>
          </div>
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Твой статус</h3><span class="muted">${esc(roleLabel(p.squadStatus))}</span></div>
          <div class="summary-grid">
            <div class="summary-row"><span>Доверие тренера</span><b>${Math.round(p.trust)}/100</b></div>
            <div class="summary-row"><span>Контракт</span><b>${p.contractYears} года</b></div>
            <div class="summary-row"><span>Зарплата</span><b>${fmtMoney(p.wage)}/нед</b></div>
            <div class="summary-row"><span>Потенциал</span><b>${starsFor(p.potential)}</b></div>
          </div>
          ${p.squadStatus === 'academy' ? '<div class="cost-card" style="margin-top:12px">Ты в академии. Чтобы пробиться в основу, поднимай рейтинг, форму и доверие тренера. Аренда может дать игровые минуты.</div>' : ''}
        </section>
        <section class="panel">
          <div class="panel-head"><h3>Разговор с тренером</h3><span class="muted">${p.lastCoachTalkWeek === absoluteCareerWeek() ? 'уже был' : 'раз в неделю'}</span></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn small ghost" onclick="coachTalk('minutes')">Игровое время</button>
            <button class="btn small ghost" onclick="coachTalk('captain')">Капитанство</button>
            <button class="btn small ghost" onclick="coachTalk('position')">Смена позиции</button>
            <button class="btn small ghost" onclick="coachTalk('support')">Поддержка</button>
          </div>
        </section>
      </div>
    </div>`;
}

/* ============================================================
   TRAINING
   ============================================================ */
function trainingOptions(){
  const p = S.player;
  const opts = ATTRS.filter(a => !a.gkOnly || p.position === 'GK').map(a => ({
    id:a.id, name:a.name, icon:a.icon, desc:`Сейчас ${Math.round(p.attributes[a.id] || 0)}`
  }));
  opts.push({id:'tactics', name:'Тактика', icon:'🧠', desc:'Форма, доверие, пас'});
  opts.push({id:'rest', name:'Восстановление', icon:'😴', desc:'Снять усталость'});
  opts.push({id:'agent', name:'Общение с агентом', icon:'🤝', desc:'Слухи, переговоры, интерес клубов'});
  opts.push({id:'life', name:'Личная жизнь', icon:'🌴', desc:'Мораль, отдых, семья'});
  opts.push({id:'team', name:'Командное собрание', icon:'👥', desc:'Доверие тренера и мораль'});
  return opts;
}
function pointsWord(n){
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return 'очков';
  if (b === 1) return 'очко';
  if (b >= 2 && b <= 4) return 'очка';
  return 'очков';
}
function trainingFocusInfo(focus){
  const p = S.player;
  if (focus === 'rest') return {id:'rest', name:'Восстановление', icon:'😴', desc:'Усталость −10, мораль +2'};
  if (focus === 'tactics') return {id:'tactics', name:'Тактика', icon:'🧠', desc:'Форма, доверие, пас'};
  if (focus === 'agent') return {id:'agent', name:'Общение с агентом', icon:'🤝', desc:'Слухи и переговоры'};
  if (focus === 'life') return {id:'life', name:'Личная жизнь', icon:'🌴', desc:'Мораль, отдых, семья'};
  if (focus === 'team') return {id:'team', name:'Командное собрание', icon:'👥', desc:'Доверие и мораль'};
  const a = ATTR_MAP[focus] || ATTR_MAP.physical;
  return {id:a.id, name:a.name, icon:a.icon, desc:`Текущий навык ${Math.round(p.attributes[a.id] || 0)}`};
}
function trainingRiskLabel(){
  const p = S.player;
  const plan = ensureTrainingPlan(p);
  const level = plan.intensity === 'light' ? 'низкий' : plan.intensity === 'intense' ? 'высокий' : 'средний';
  if (p.fatigue >= 75) return level + ' · усталость высокая';
  if (p.fatigue >= 50) return level + ' · накопилась усталость';
  return level;
}
function renderTraining(host){
  const p = S.player;
  if (S.season.phase === 'offseason'){
    host.innerHTML = `<div class="page-head"><div><h2>Тренировки</h2><p>Сезон завершён. Начни новый сезон, чтобы вернуться к тренировкам.</p></div><button class="btn" onclick="handleStartSeason()">Начать сезон →</button></div>`;
    return;
  }
  const plan = ensureTrainingPlan(p);
  const op = trainingOptions();
  const attrs = ATTRS.filter(a => !a.gkOnly || p.position === 'GK');
  const slot = clamp(uiState.trainingSlot || 0, 0, 6);
  const days = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
  const tp = Math.max(0, Math.round(p.trainingPoints || 0));
  const sessions = plan.sessions.map((focus, i) => {
    const info = trainingFocusInfo(focus);
    return `<button class="session-card ${slot===i?'active':''}" onclick="selectTrainingSlot(${i})">
      <span class="session-day">${days[i]}</span>
      <span class="session-icon">${info.icon}</span>
      <span class="session-info"><b>${esc(info.name)}</b><small>${esc(info.desc)}</small></span>
      <span class="session-arrow">→</span>
    </button>`;
  }).join('');
  const upgradeRows = attrs.map(a => {
    const value = p.attributes[a.id] || 0;
    const cap = attributeUpgradeCap(p, a.id);
    const cost = attributeUpgradeCost(value);
    const maxed = value >= cap;
    const can = !maxed && tp >= cost;
    return `<div class="upgrade-row">
      <div class="upgrade-name">${a.icon} ${esc(a.name)}</div>
      <div class="upgrade-bar"><i style="width:${clamp(value,0,99)}%"></i></div>
      <b class="upgrade-value">${Math.round(value)}</b>
      <button class="btn small ${can?'':'ghost'}" onclick="upgradeAttributeUI('${a.id}')" ${can?'':'disabled'} title="${maxed?'Предел навыка':`Стоимость ${cost} TP`}">${maxed?'макс':'+1 · '+cost+' TP'}</button>
    </div>`;
  }).join('');

  host.innerHTML = `
    <div class="page-head">
      <div><h2>Тренировочный лагерь</h2><p>Семь дней в неделю. Выбери занятие для каждого дня, следи за усталостью и риском травмы.</p></div>
      <button class="btn" onclick="handleAdvance()">Тренироваться и играть →</button>
    </div>
    ${p.injury ? `<div class="injury-card"><span style="font-size:24px">🚑</span><div><b>${esc(p.injury.type)}</b><span>Восстановление: ещё ${p.injury.weeks} нед. Тренировки недоступны.</span></div></div>` : ''}
    <div class="potential-card"><span style="font-size:22px">⭐</span><div><b>${starsFor(p.potential)}</b><div class="muted small">Потенциал ${p.potential} · текущий рейтинг ${p.overall} · осталось ${Math.max(0,p.potential-p.overall)} пунктов роста</div></div></div>
    <div class="potential-card" style="margin-top:10px"><span style="font-size:22px">🧬</span><div><b>${tp} ${pointsWord(tp)} тренировок</b><div class="muted small">Начисляются за каждый матч: минуты, оценка, голы, ассисты и результат. Трать их на прокачку навыков.</div></div></div>
    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h3>План недели</h3><span class="muted">${slot+1} из 7 · ${plan.intensity === 'light' ? 'лёгкая' : plan.intensity === 'intense' ? 'интенсивная' : 'обычная'} нагрузка</span></div>
        <div class="session-list">${sessions}</div>
        <div class="panel-head" style="margin-top:14px"><h3>Упражнение для занятия ${slot+1}</h3><span class="muted">${days[slot]}</span></div>
        <div class="focus-grid">
          ${op.map(o=>`<button class="focus-card ${plan.sessions[slot]===o.id?'active':''}" onclick="setTrainingSlotFocus('${o.id}')"><b>${o.icon} ${o.name}</b><span>${o.desc}</span></button>`).join('')}
        </div>
        <div class="intensity-row">
          <button class="intensity-btn ${plan.intensity==='light'?'active':''}" onclick="setIntensity('light')">Лёгкая</button>
          <button class="intensity-btn ${plan.intensity==='normal'?'active':''}" onclick="setIntensity('normal')">Обычная</button>
          <button class="intensity-btn ${plan.intensity==='intense'?'active':''}" onclick="setIntensity('intense')">Интенсивная</button>
        </div>
        <div class="cost-card" style="margin-top:12px">
          ${p.injury ? 'Игрок травмирован: неделя уйдёт на восстановление.' : `Риск травмы: <b>${trainingRiskLabel()}</b>. Три разных упражнения дают больший прирост, чем повторы.`}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
          <button class="btn ghost small" onclick="autoTrainingPlan()">⚙ Автоплан</button>
          <button class="btn wide" onclick="handleAdvance()" style="flex:1">Играть неделю →</button>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h3>Атрибуты</h3><span class="muted">${positionName(p.position)}</span></div>
        <div class="attr-grid">
          ${attrs.map(a=>`<div class="attr-card ${p.attributes[a.id]>=85?'elite':''}"><div class="attr-head"><span>${a.icon} ${a.name}</span><b>${Math.round(p.attributes[a.id])}</b></div><div class="attr-bar"><i style="width:${clamp(p.attributes[a.id],0,99)}%"></i></div></div>`).join('')}
        </div>
        <div class="panel-head" style="margin-top:14px"><h3>Состояние</h3><span class="muted">неделя</span></div>
        <div class="focus-grid">
          <div class="focus-card"><b>${Math.round(p.fatigue)} / 100</b><span>Усталость</span></div>
          <div class="focus-card"><b>${Math.round(p.form)} / 100</b><span>Форма</span></div>
          <div class="focus-card"><b>${Math.round(p.trust)} / 100</b><span>Доверие тренера</span></div>
        </div>
        <div class="cost-card" style="margin-top:12px">
          Занятия применяются в конце недели. Если усталость выше 70, лучше поставить восстановление или снизить интенсивность.
        </div>
      </section>
    </div>
    <section class="panel" style="margin-top:14px">
      <div class="panel-head"><h3>Смена позиции</h3><span class="muted">20 TP · 4 недели</span></div>
      ${p.positionTraining
        ? `<div class="cost-card">Переобучение на позицию <b>${esc(positionName(p.positionTraining.target))}</b> · осталось ${p.positionTraining.weeks} нед.</div>`
        : `<div class="focus-grid">${['GK','CB','LB','RB','CDM','CM','CAM','LW','RW','ST'].filter(x => x !== p.position).map(x => `<button class="focus-card" onclick="handlePositionChange('${x}')"><b>${esc(positionName(x))}</b><span>${x}</span></button>`).join('')}</div>`}
    </section>
    <section class="panel" style="margin-top:14px">
      <div class="panel-head"><h3>Прокачка навыков за очки</h3><span class="muted">${tp} TP · цена растёт с уровнем навыка</span></div>
      <div class="upgrade-list">${upgradeRows}</div>
    </section>`;
}
function selectTrainingSlot(index){
  uiState.trainingSlot = clamp(index, 0, 6);
  render();
}
function setTrainingSlotFocus(focus){
  const p = S.player;
  const plan = ensureTrainingPlan(p);
  const slot = clamp(uiState.trainingSlot || 0, 0, 6);
  plan.sessions[slot] = normalizeTrainingFocus(focus, p.position);
  plan.training = plan.sessions[0];
  saveGame();
  render();
}
function setTrainingFocus(focus){
  setTrainingSlotFocus(focus);
}
function autoTrainingPlan(){
  const p = S.player;
  const plan = ensureTrainingPlan(p);
  const weights = POSITION_WEIGHTS[p.position] || POSITION_WEIGHTS.CM;
  const ranked = ATTRS.filter(a => (!a.gkOnly || p.position === 'GK') && (weights[a.id] || 0) > 0)
    .map(a => ({id:a.id, score:(weights[a.id] || 0) * 120 + (100 - (p.attributes[a.id] || 0))}))
    .sort((a,b)=>b.score - a.score)
    .slice(0,3)
    .map(a=>a.id);
  plan.sessions = [...ranked, 'tactics', 'rest', 'agent', 'life'];
  plan.training = ranked[0];
  saveGame();
  toast('Автоплан: ' + plan.sessions.map(id=>trainingFocusInfo(id).name).join(' · '));
  render();
}
function setIntensity(level){
  const p = S.player;
  const plan = ensureTrainingPlan(p);
  plan.intensity = level;
  saveGame();
  render();
}
function handlePositionChange(target){
  const res = startPositionChange(target);
  toast(res.msg, res.ok ? 'good' : 'bad');
  if (res.ok) render();
}
function upgradeAttributeUI(attr){
  const res = upgradeAttribute(attr);
  if (!res.ok){
    toast(res.msg || 'Не удалось улучшить навык', 'bad');
    return;
  }
  toast(`${ATTR_MAP[attr].name} +1 · −${res.cost} TP`, 'good');
  render();
}

/* ============================================================
   MATCHES
   ============================================================ */
function setMatchTab(tab){ uiState.matchTab = tab; render(); }
function fixtureDate(roundNo){
  if (!S.season) return '';
  const idx = S.season.calendar.findIndex(c => c.type === 'league' && c.round === roundNo);
  if (idx < 0) return '';
  const base = S.season.startISO || weekStartISO(`${S.season.year}-07-01`);
  return shortDate(addDaysISO(base, idx*7));
}
function renderMatches(host){
  const tabs = [['fixtures','Календарь'],['table','Таблица'],['leaders','Лидеры'],['news','Новости'],['cup','Кубок'],['ucl','Лига чемпионов']];
  if (S.season.cwc) tabs.push(['cwc', 'Клубный ЧМ']);
  if (S.season.uefa) tabs.push(['uefa', 'Лига Европы']);
  if (S.season.uecl) tabs.push(['uecl', 'Лига конференций']);
  if (S.season.intercontinental) tabs.push(['inter', 'Межконтинентальный']);
  tabs.push(['tour','Тур'],['log','Мои матчи']);
  host.innerHTML = `
    <div class="page-head"><div><h2>Матчи</h2><p>Результаты, турнирные таблицы и полная статистика игрока. Матчи симулируются автоматически.</p></div></div>
    <div class="tabs">${tabs.map(([id,label])=>`<button class="tab ${uiState.matchTab===id?'active':''}" onclick="setMatchTab('${id}')">${label}</button>`).join('')}</div>
    <div id="match-body">${uiState.matchTab==='table'?matchesTable():uiState.matchTab==='leaders'?matchesLeaders():uiState.matchTab==='news'?matchesNews():uiState.matchTab==='cup'?matchesCup():uiState.matchTab==='ucl'?matchesUCL():uiState.matchTab==='cwc'?matchesCWC():uiState.matchTab==='uefa'?matchesUEL():uiState.matchTab==='uecl'?matchesUECL():uiState.matchTab==='inter'?matchesIntercontinental():uiState.matchTab==='tour'?matchesTour():uiState.matchTab==='log'?matchesLog():matchesFixtures()}</div>`;
}
function matchesFixtures(){
  const L = S.season.league;
  const clubId = S.player.clubId;
  if (!L) return '<div class="empty-state">Календарь недоступен.</div>';
  const rows = [];
  L.fixtures.forEach((round, ri) => {
    const tie = round.find(([h,a]) => h === clubId || a === clubId);
    if (!tie) return;
    const home = tie[0] === clubId;
    const opp = CLUB_BY_ID[home ? tie[1] : tie[0]];
    const res = (L.results || []).find(r => r.round === ri+1 && r.homeId === tie[0] && r.awayId === tie[1]);
    let score = '—';
    if (res){
      score = home ? `${res.hg}:${res.ag}` : `${res.ag}:${res.hg}`;
    }
    const next = ri+1 === L.round+1;
    rows.push(`<div class="fixture ${next?'upcoming':''}">
      <div class="fixture-date">${fixtureDate(ri+1)}<br>Тур ${ri+1}</div>
      <div class="fixture-teams">${clubBadge(opp,22)}<span>${home?'🏠':'✈️'} ${esc(opp.name)}</span></div>
      <div class="fixture-score ${res?'':'pending'}">${score}</div>
      <div class="fixture-comp">${next?'далее':'лига'}</div>
    </div>`);
  });
  return `<section class="panel"><div class="panel-head"><h3>Календарь</h3><span class="muted">${esc(LEAGUE_BY_ID[L.id].name)} · ${L.round} из ${L.fixtures.length} туров</span></div>
    <div class="fixture-list">${rows.join('') || '<div class="empty-small">Календарь пуст.</div>'}</div></section>`;
}
function matchesLeaders(){
  const L = S.season.league;
  if (!L) return '<div class="empty-state">Лидеры недоступны.</div>';
  const goals = leagueLeaders(L, 'goal', 12);
  const assists = leagueLeaders(L, 'assist', 12);
  const render = list => list.length ? list.map((r,i) => {
    const club = CLUB_BY_ID[r.clubId];
    const me = r.clubId === S.player.clubId;
    return `<div class="leader-row ${me ? 'me' : ''}">
      <span class="leader-pos">${i+1}</span>
      <span class="leader-name">${esc(r.name)}</span>
      <span class="leader-club">${club ? clubBadge(club,16) : ''}<span>${club ? esc(club.name) : ''}</span></span>
      <b class="leader-count">${r.count}</b>
    </div>`;
  }).join('') : '<div class="empty-small">Пока нет данных. Сыграй несколько туров.</div>';
  return `<div class="two-col">
    <section class="panel"><div class="panel-head"><h3>Лучшие бомбардиры</h3><span class="muted">голы</span></div><div class="leader-list">${render(goals)}</div></section>
    <section class="panel"><div class="panel-head"><h3>Лучшие ассистенты</h3><span class="muted">передачи</span></div><div class="leader-list">${render(assists)}</div></section>
  </div>`;
}
function matchesNews(){
  const news = (S.news || []).slice(0, 50);
  return `<section class="panel"><div class="panel-head"><h3>Новости</h3><span class="muted">${news.length}</span></div>
    <div class="news-list">${news.length ? news.map(n => `<div class="news-item"><span class="news-dot"></span><div>${esc(n.text)}<div class="news-time">${n.date ? shortDate(n.date) : ''}${n.week !== undefined ? ' · неделя ' + (n.week + 1) : ''}</div></div></div>`).join('') : '<div class="empty-small">Новостей пока нет.</div>'}</div></section>`;
}
function openLeadersTab(){
  view = 'matches'; uiState.matchTab = 'leaders'; render();
  window.scrollTo({top:0, behavior:'smooth'});
}
function openNewsTab(){
  view = 'matches'; uiState.matchTab = 'news'; render();
  window.scrollTo({top:0, behavior:'smooth'});
}
function matchesTable(){
  const L = S.season.league;
  if (!L) return '<div class="empty-state">Таблица недоступна.</div>';
  const table = sortedTable(L);
  const rows = table.map((r,i) => {
    return `<tr class="${r.clubId===S.player.clubId?'me':''}">
      <td>${i+1}</td>
      <td><div class="lt-club">${clubBadge(r.club,20)}<span>${esc(r.club.name)}</span></div></td>
      <td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
      <td class="pos">${r.gf}</td><td>${r.ga}</td>
      <td class="pts">${r.pts}</td>
    </tr>`;
  }).join('');
  return `<section class="panel"><div class="panel-head"><h3>Турнирная таблица</h3><span class="muted">${esc(LEAGUE_BY_ID[L.id].name)}</span></div>
    <table class="league-table"><thead><tr><th>#</th><th>Клуб</th><th>И</th><th>В</th><th>Н</th><th>П</th><th title="Забитые мячи">Заб.</th><th title="Пропущенные мячи">Проп.</th><th>О</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}
function cupRoundLabel(index, total){
  const remaining = total - index;
  if (remaining <= 1) return 'Финал';
  if (remaining === 2) return '1/2 финала';
  if (remaining === 3) return '1/4 финала';
  if (remaining === 4) return '1/8 финала';
  if (remaining === 5) return '1/16 финала';
  if (remaining === 6) return '1/32 финала';
  return 'Раунд ' + (index + 1);
}
function matchesCup(){
  const C = S.season.cup;
  if (!C) return '<div class="empty-state">Кубок недоступен.</div>';
  const total = C.totalRounds || 4;
  const rounds = Array.from({length: total}, (_, ri) => {
    const label = cupRoundLabel(ri, total);
    const list = (C.ties || []).filter(t => t.round === ri);
    return `<div class="bracket-round"><h4>${label}</h4>${list.length ? list.map(t => {
      const a = CLUB_BY_ID[t.a], b = CLUB_BY_ID[t.b];
      const me = t.a === S.player.clubId || t.b === S.player.clubId;
      return `<div class="bracket-tie ${me?'me':''}"><b>${esc(a.name)}</b> ${t.scoreA} : ${t.scoreB} <b>${esc(b.name)}</b><br><span class="muted small">проходит: ${esc(CLUB_BY_ID[t.winner].name)}</span></div>`;
    }).join('') : '<div class="muted small">Ожидание жеребьёвки</div>'}</div>`;
  }).join('');
  return `<section class="panel"><div class="panel-head"><h3>Кубок страны</h3><span class="muted">${C.winner?'победитель: '+esc(CLUB_BY_ID[C.winner].name):'в борьбе'}</span></div>
    <div class="bracket">${rounds}</div></section>`;
}
function tournamentRoundName(round, total){
  return {5:'1/16 финала',4:'1/8 финала',3:'1/4 финала',2:'1/2 финала',1:'Финал'}[total - round] || `Раунд ${round + 1}`;
}
function knockoutBracketHTML(T){
  if (!T) return '';
  const total = T.totalRounds || 4;
  return `<div class="bracket">${Array.from({length:total}, (_, ri) => {
    const ties = (T.ties || []).filter(t => t.round === ri);
    return `<div class="bracket-round"><h4>${tournamentRoundName(ri, total)}</h4>${ties.length ? ties.map(t => {
      const a = CLUB_BY_ID[t.a], b = CLUB_BY_ID[t.b];
      const me = t.a === S.player.clubId || t.b === S.player.clubId;
      return `<div class="bracket-tie ${me ? 'me' : ''}"><b>${esc(a ? a.name : '—')}</b> ${t.sa}:${t.sb} <b>${esc(b ? b.name : '—')}</b><br><span class="muted small">проходит: ${esc((CLUB_BY_ID[t.winner] || {}).name || '—')}</span></div>`;
    }).join('') : '<div class="muted small">Ожидание жеребьёвки</div>'}</div>`;
  }).join('')}</div>`;
}
function tournamentDetailsButtons(T, kind){
  if (!T || !(T.details || []).length) return '';
  return `<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:12px">${T.details.map((d,i)=>`<button class="btn small ghost" onclick="openTournamentDetail('${kind}',${i})">▶ ${esc(d.playerSide==='home'?d.awayName:d.homeName)} ${d.homeGoals}:${d.awayGoals}</button>`).join('')}</div>`;
}
function matchesCWC(){
  const T = S.season.cwc;
  if (!T) return '<div class="empty-state">Клубный чемпионат мира в этом сезоне не проводится.</div>';
  return `<section class="panel"><div class="panel-head"><h3>Клубный чемпионат мира</h3><span class="muted">${T.winner ? 'победитель: ' + esc(CLUB_BY_ID[T.winner].name) : 'раунд ' + (T.round + 1) + ' из ' + T.totalRounds}</span></div>${knockoutBracketHTML(T)}${tournamentDetailsButtons(T, 'cwc')}</section>`;
}
function matchesUEL(){
  return matchesEuropeanKnockout(S.season.uefa, 'Лига Европы', 'uefa');
}
function matchesUECL(){
  return matchesEuropeanKnockout(S.season.uecl, 'Лига конференций', 'uecl');
}
function matchesEuropeanKnockout(T, title, kind){
  if (!T) return `<div class="empty-state">${title} в этом сезоне не проводится.</div>`;
  const status = T.winner
    ? 'победитель: ' + esc(CLUB_BY_ID[T.winner].name)
    : `раунд ${T.round + 1} из ${T.totalRounds}`;
  const inTour = T.playerClubId && T.teams && T.teams.includes(T.playerClubId);
  return `<section class="panel">
    <div class="panel-head"><h3>${title}</h3><span class="muted">${status}${inTour ? ' · твой клуб в игре' : ''}</span></div>
    ${knockoutBracketHTML(T)}
    ${tournamentDetailsButtons(T, kind)}
  </section>`;
}
function matchesIntercontinental(){
  const I = S.season.intercontinental;
  if (!I) return '<div class="empty-state">Межконтинентальный кубок ещё не разыгран.</div>';
  if (I.skipped) return '<div class="empty-state">Твой клуб не участвовал: для этого нужно выиграть Лигу чемпионов.</div>';
  return `<section class="panel"><div class="panel-head"><h3>Межконтинентальный кубок</h3><span class="muted">${I.won ? 'победа' : 'поражение'}</span></div>
    <div class="summary-row"><span>${esc(currentClub() ? currentClub().name : 'Клуб')} — ${esc(I.opponent)}</span><b class="${I.won ? 'pos' : 'neg'}">${I.gf}:${I.ga}</b></div>
    ${I.detail ? `<button class="btn small ghost" style="margin-top:10px" onclick="openMatchViewer(S.season.intercontinental.detail)">▶ Смотреть матч</button>` : ''}
  </section>`;
}
function openTournamentDetail(kind, idx){
  const T = kind === 'cwc' ? S.season.cwc : (kind === 'uefa' || kind === 'uel') ? S.season.uefa : kind === 'uecl' ? S.season.uecl : null;
  const d = T && T.details ? T.details[idx] : null;
  if (!d){ toast('Детали матча недоступны', 'bad'); return; }
  openMatchViewer(d);
}
function formPill(clubId){
  const f = formOf(clubId);
  if (!f || !f.games) return '<span class="form-pill neutral" title="Матчей ещё не было">—</span>';
  const cls = f.index >= 62 ? 'hot' : f.index <= 38 ? 'cold' : 'mid';
  return `<span class="form-pill ${cls}" title="Форма: ${f.text} · индекс ${f.index}">${f.text}</span>`;
}
function matchesUCL(){
  const U = S.season.ucl;
  if (!U || !U.table) return '<div class="empty-state">Лига чемпионов недоступна.</div>';
  const table = sortedTable({table:U.table});
  const rows = table.map((r, idx) => {
    const zone = idx < 8 ? 'zone-r16' : idx < 24 ? 'zone-playoff' : 'zone-out';
    const cut = idx === 7 ? '<tr class="ucl-cut"><td colspan="9">8-е место — прямой выход в 1/8 финала</td></tr>'
      : idx === 23 ? '<tr class="ucl-cut"><td colspan="9">24-е место — последняя путёвка в плей-офф</td></tr>' : '';
    return `<tr class="${r.clubId===S.player.clubId?'me':''} ${zone}">
      <td>${idx+1}</td>
      <td><div class="lt-club">${clubBadge(r.club,16)}<span>${esc(r.club.name)}</span>${formPill(r.clubId)}</div></td>
      <td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>
      <td class="pos">${r.gf}</td><td>${r.ga}</td>
      <td class="pts">${r.pts}</td>
    </tr>${cut}`;
  }).join('');
  const inForm = (U.teams || []).map(id => ({id, f: formOf(id)}))
    .filter(x => x.f.games)
    .sort((a,b) => b.f.index - a.f.index).slice(0, 6);
  const stages = [['playoff','Плей-офф'],['r16','1/8 финала'],['qf','1/4 финала'],['sf','1/2 финала'],['final','Финал']];
  const ko = stages.map(([stage,label]) => {
    const list = (U.results || []).filter(r => r.stage === stage);
    if (!list.length) return '';
    return `<div class="bracket-round"><h4>${label}</h4>${list.map(r => {
      const a = CLUB_BY_ID[r.a], b = CLUB_BY_ID[r.b];
      const me = r.a === S.player.clubId || r.b === S.player.clubId;
      const legs = r.leg1A != null ? `<span class="muted small" style="display:block">1-й: ${r.leg1A}:${r.leg1B} · ответный: ${r.leg2A}:${r.leg2B} (сумма)</span>` : '';
      const formLine = (r.formA || r.formB) ? `<span class="muted small" style="display:block">форма: ${esc(r.formA || '—')} — ${esc(r.formB || '—')}${r.penalties ? ' · по пенальти' : ''}</span>` : '';
      return `<div class="bracket-tie ${me?'me':''}"><b>${esc(a.name)}</b> ${r.scoreA} : ${r.scoreB} <b>${esc(b.name)}</b>${legs}${formLine}<span class="muted small">проходит: ${esc(CLUB_BY_ID[r.winner].name)}</span></div>`;
    }).join('')}</div>`;
  }).join('');
  return `<section class="panel" style="margin-bottom:14px">
    <div class="panel-head"><h3>Лига чемпионов · общий этап</h3><span class="muted">${U.winner?'победитель: '+esc(CLUB_BY_ID[U.winner].name):U.playerClubId?'в турнире':'вне турнира'} · тур ${Math.min(U.round,U.fixtures.length)} из ${U.fixtures.length}</span></div>
    <div class="ucl-legend">
      <span><i class="zone-dot r16"></i>1–8: напрямую в 1/8</span>
      <span><i class="zone-dot playoff"></i>9–24: плей-офф</span>
      <span><i class="zone-dot out"></i>25–36: вылет</span>
    </div>
    <div class="table-wrap">
      <table class="league-table ucl-table"><thead><tr><th>#</th><th>Клуб</th><th>И</th><th>В</th><th>Н</th><th>П</th><th title="Забитые мячи">Заб.</th><th title="Пропущенные мячи">Проп.</th><th>О</th></tr></thead><tbody>${rows}</tbody></table>
    </div>
  </section>
  ${inForm.length ? `<section class="panel" style="margin-bottom:14px">
    <div class="panel-head"><h3>Форма в ЛЧ</h3><span class="muted">кто на ходу прямо сейчас</span></div>
    <div class="form-board">${inForm.map(x => {
      const c = CLUB_BY_ID[x.id];
      const f = x.f;
      const cls = f.index >= 62 ? 'hot' : f.index <= 38 ? 'cold' : 'mid';
      return `<div class="form-row"><span class="form-club">${clubBadge(c,20)}<b>${esc(c.name)}</b></span><span class="form-pill ${cls}">${f.text}</span><span class="form-index">${f.index}</span></div>`;
    }).join('')}</div>
    <div class="muted small" style="margin-top:8px">В плей-офф ЛЧ вес формы выше, чем в лиге: серия побед может перевесить статус клуба, а спад — выбить фаворита. При равенстве по сумме двух матчей судьбу решает серия пенальти с учётом формы.</div>
  </section>` : ''}
  ${ko ? `<section class="panel"><div class="panel-head"><h3>Плей-офф</h3><span class="muted">36 команд · форма решает</span></div><div class="bracket">${ko}</div></section>` : ''}`;
}
function matchesTour(){
  const tour = S.season.tour;
  if (!tour) return '<div class="empty-state">Тур ещё не сформирован.</div>';
  const played = tour.matches.filter(m => m.result).length;
  const rows = tour.matches.map((m, i) => {
    const opp = CLUB_BY_ID[m.opponentId];
    const r = m.result;
    const seasonBase = S.season.startISO || weekStartISO(`${S.season.year}-07-01`);
    const date = m.date ? dateLabel(m.date) : shortDate(addDaysISO(seasonBase, m.week*7));
    const isNext = !r && m.week === S.season.weekIndex;
    return `<div class="fixture ${isNext?'upcoming':''}">
      <div class="fixture-date">${date}<br>Матч ${m.week}</div>
      <div class="fixture-teams">${clubBadge(opp,22)}<span>${esc(opp.name)}</span></div>
      <div class="fixture-score ${r?'':'pending'}">${r ? `${r.gf}:${r.ga}` : '—'}</div>
      <div class="fixture-comp">${r ? `${r.goals} г · ${r.assists} а` : 'товар.'}</div>
    </div>
    ${r && r.detail ? `<div style="padding:0 12px 8px"><button class="btn small ghost" onclick="openTourMatch(${i})">▶ Смотреть матч</button></div>` : ''}
    ${isNext ? `<div style="padding:0 12px 8px"><button class="btn small" onclick="handlePlayMatch()">▶ Играть матч</button></div>` : ''}`;
  }).join('');
  return `<section class="panel">
    <div class="panel-head"><h3>Предсезонный тур · ${seasonLabel(S.season.year)}</h3><span class="muted">${esc(tour.city)} · ${played}/${tour.matches.length}</span></div>
    <div class="tour-banner" style="margin-bottom:14px">
      <span class="tour-badge">ТУР</span>
      <div class="tour-info"><b>${tour.flag} ${esc(tour.region)} · ${esc(tour.city)}</b><span>Доход клуба: ${fmtMoney(tour.revenue)} · новые подписчики: +${fmt(tour.followers)}</span></div>
      <div class="tour-progress"><i style="width:${tour.matches.length ? played/tour.matches.length*100 : 0}%"></i></div>
    </div>
    <div class="fixture-list">${rows}</div>
    <div class="muted small" style="margin-top:10px">Товарищеские матчи не входят в официальную статистику сезона.</div>
  </section>`;
}
function openTourMatch(i){
  const m = S.season.tour && S.season.tour.matches[i];
  if (!m || !m.result || !m.result.detail){ toast('Детали матча недоступны','bad'); return; }
  openMatchViewer(m.result.detail);
}
function matchesLog(){
  const matches = S.player.matches || [];
  if (!matches.length) return '<div class="empty-state">Матчей пока нет. Заверши неделю — и здесь появится статистика.</div>';
  const rows = matches.slice(0,40).map((m, idx) => {
    const low = m.rating && m.rating < 6.5;
    const hidden = m.detail && m.detail.viewed === false;
    const click = m.detail ? ` onclick="openLogMatch(${idx})" style="cursor:pointer"` : '';
    return `<div class="match-row"${click}>
      <div class="mr-date">${m.date ? shortDate(m.date) : ''}</div>
      <div class="mr-opp">${m.comp==='national'?'🌍 ':(m.home?'🏠 ':'✈️ ')}${esc(m.opponent)}<div class="muted small" style="font-size:9px">${compLabel(m.comp)}</div></div>
      <div class="mr-score">${hidden ? '—:—' : `${m.gf}:${m.ga}`}</div>
      <div class="mr-stats">${m.goals} г · ${m.assists} а · ${m.minutes}'</div>
      <div class="mr-rating ${low?'low':''}">${m.rating ? m.rating.toFixed(1) : '—'}${m.detail ? ' ▶' : ''}</div>
    </div>`;
  }).join('');
  return `<section class="panel"><div class="panel-head"><h3>Мои матчи</h3><span class="muted">последние ${Math.min(40, matches.length)}</span></div><div class="match-log">${rows}</div></section>`;
}

/* ============================================================
   TRANSFERS
   ============================================================ */
function renderTransfers(host){
  const p = S.player;
  const club = currentClub();
  const league = club ? LEAGUE_BY_ID[club.leagueId] : null;
  const offers = S.season.offers || [];
  const open = isTransferWindow();
  host.innerHTML = `
    <div class="page-head"><div><h2>Трансферы</h2><p>Сезон ${S.season ? seasonLabel(S.season.year) : ''} · контракты, предложения клубов, переговоры и рыночная стоимость.</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" onclick="openTransferMarket()">🌍 Рынок клубов</button>
        <button class="btn ghost" onclick="requestTransferUI()">Запросить трансфер</button>
      </div>
    </div>
    <section class="contract-card">
      <div class="contract-top">
        <div class="contract-club">${clubBadge(club,54)}<div><h3>${esc(club ? club.name : 'Свободный агент')}</h3><span>${club ? esc(league.name) + ' · ' + esc(club.country) : '—'}</span></div></div>
        <div class="contract-value"><span>Рыночная стоимость</span><b>${fmtMoney(p.value)}</b></div>
      </div>
      <div class="contract-grid">
        <div><span>Зарплата</span><b>${fmtMoney(p.wage)}/нед</b></div>
        <div><span>Контракт</span><b>${p.contractYears} года</b></div>
        <div><span>Роль</span><b>${roleLabel(p.squadStatus)}</b></div>
        <div><span>База</span><b>${club ? club.facilities : '—'}/10</b></div>
      </div>
    </section>
    <div class="window-banner ${open?'':'closed'}">
      ${open ? '🟢 Трансферное окно открыто. Клубы могут присылать предложения.' : '🔒 Трансферное окно закрыто. Следующее откроется зимой или в межсезонье.'}
    </div>
    <section class="panel" style="margin-bottom:16px">
      <div class="panel-head"><h3>Предложения</h3><span class="muted">${offers.length}</span></div>
      ${offers.length ? offers.map((o,i)=>offerHTML(o,i)).join('') : `<div class="empty-state" style="padding:30px"><span class="big">📭</span>Предложений пока нет.${open?'<br><button class="link-btn" onclick="askAgent()">Попросить агента найти варианты →</button>':'<br>Дождись трансферного окна.'}</div>`}
      ${open ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn small ghost" onclick="askAgent()">Попросить агента</button><button class="btn small ghost" onclick="requestTransferUI()">Запросить трансфер</button></div>` : ''}
    </section>
    <section class="panel" style="margin-bottom:16px">
      <div class="panel-head"><h3>Слухи об интересе</h3><span class="muted">${(S.rumors || []).length}</span></div>
      ${(S.rumors || []).length ? `<div class="news-list">${S.rumors.slice(0,6).map(r=>`<div class="news-item"><span class="news-dot"></span><div>${esc(r.text)}<div class="news-time">${seasonLabel(r.season)} · неделя ${r.week+1}</div></div></div>`).join('')}</div>` : '<div class="empty-small">Пока нет слухов. Играй ярко — и клубы начнут интересоваться.</div>'}
    </section>
    <section class="panel" style="margin-bottom:16px">
      <div class="panel-head"><h3>Трансферы мира</h3><span class="muted">${(S.season.worldTransfers || []).length}</span></div>
      ${(S.season.worldTransfers || []).length ? `<div class="news-list">${S.season.worldTransfers.map(t=>`<div class="news-item"><span class="news-dot"></span><div><b>${esc(t.player)}</b> · ${esc(t.pos)}${t.fee ? ' · ' + esc(t.fee) : ''}<div class="news-time">${esc(t.from)} → ${esc(t.to)} · ${esc(t.leagueName || '')}</div></div></div>`).join('')}</div>` : '<div class="empty-small">Клубы пока не провели громких сделок.</div>'}
    </section>
    <div class="two-col">
      <section class="panel"><div class="panel-head"><h3>История переходов</h3><span class="muted">${S.transfers.length}</span></div>
        ${S.transfers.length ? `<div class="timeline">${S.transfers.map(t=>`<div class="timeline-item"><span class="timeline-dot"></span><div><b>${esc(t.to)}</b> · ${t.type==='loan'?'аренда':'трансфер'}${t.fee?' · '+fmtMoney(t.fee):''}<div class="muted small">${esc(t.from)} → ${esc(t.to)} · ${seasonLabel(t.season)}</div></div></div>`).join('')}</div>` : '<div class="empty-small">Переходов пока не было.</div>'}
      </section>
      <section class="panel"><div class="panel-head"><h3>Как это работает</h3></div>
        <div class="news-list">
          <div class="news-item"><span class="news-dot"></span><div>Чем выше рейтинг, форма и репутация — тем серьёзнее клубы.</div></div>
          <div class="news-item"><span class="news-dot"></span><div>На переговорах можно попросить зарплату выше. Отказ может снять предложение.</div></div>
          <div class="news-item"><span class="news-dot"></span><div>Аренда помогает молодым игрокам получить минуты.</div></div>
        </div>
      </section>
    </div>`;
}
function openTransferMarket(){
  if (!S) return;
  marketLeague = currentClub() ? currentClub().leagueId : LEAGUES[0].id;
  openModal(`
    <div class="modal-head"><div><div class="kicker">Сезон ${S.season ? seasonLabel(S.season.year) : ''}</div><h3>Рынок клубов</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <p class="muted small" style="margin-bottom:12px;line-height:1.55">Выбери лигу и клуб. Агент запросит переговоры, если клуб заинтересован в игроке.</p>
    <label class="field">Лига
      <select id="market-league" onchange="selectMarketLeague(this.value)">
        ${LEAGUES.map(l => `<option value="${l.id}" ${l.id===marketLeague?'selected':''}>${l.flag} ${esc(l.name)} · ${esc(l.country)}</option>`).join('')}
      </select>
    </label>
    <div class="market-list" id="market-list"></div>
    <div class="cost-card" style="margin-top:12px">${isTransferWindow() ? '🟢 Трансферное окно открыто. Можно запросить переговоры.' : '🔒 Трансферное окно закрыто. Запросы недоступны.'}</div>`);
  renderMarketList();
}
function selectMarketLeague(id){
  marketLeague = id;
  renderMarketList();
}
function renderMarketList(){
  const el = $('#market-list');
  if (!el) return;
  const league = LEAGUE_BY_ID[marketLeague];
  if (!league) return;
  const open = isTransferWindow();
  const clubs = league.clubIds.map(id => CLUB_BY_ID[id]).sort((a,b) => b.prestige - a.prestige);
  el.innerHTML = clubs.map(c => {
    const interest = clubInterest(c);
    const current = c.id === S.player.clubId;
    const has = (S.season.offers || []).some(o => o.clubId === c.id);
    const wage = calcWage(c, S.player.overall, S.player.reputation);
    const role = S.player.overall >= c.prestige + 3 ? 'Звезда' : S.player.overall >= c.prestige - 4 ? 'Основной' : 'Ротация';
    const interestClass = interest >= 50 ? 'pos' : interest >= 25 ? '' : 'neg';
    return `<div class="market-row">
      ${clubBadge(c,30)}
      <div class="market-club"><b>${esc(c.name)}</b><span>${esc(c.leagueName)} · ${'★'.repeat(clamp(Math.round(c.prestige/20),1,5))} · ${role}</span></div>
      <div class="market-interest"><span>интерес</span><b class="${interestClass}">${interest}%</b></div>
      <div class="market-wage"><span>зарплата</span><b>${fmtMoney(wage)}</b></div>
      <div class="market-action">${current ? '<span class="muted small">твой клуб</span>' : has ? '<span class="muted small">есть оффер</span>' : `<button class="btn small ghost" onclick="requestMarketOffer('${c.id}')" ${open?'':'disabled'}>Запросить</button>`}</div>
    </div>`;
  }).join('');
}
function requestMarketOffer(clubId){
  const res = requestClubOffer(clubId);
  toast(res.msg, res.ok ? 'good' : 'bad');
  if (res.ok){
    render();
    renderMarketList();
  }
}
function offerHTML(o, i){
  return `<div class="transfer-offer">
    <div class="to-top">${clubBadge(o.club,44)}<div class="to-club"><b>${esc(o.club.name)}</b><span>${esc(o.club.leagueName)} · ${esc(o.club.country)} · интерес ${o.interest}%</span></div>
      <div class="to-fee">${o.type==='loan'?'Аренда':'Сумма'}<b>${o.type==='loan'?'до конца сезона':fmtMoney(o.fee)}</b></div></div>
    <div class="to-stats"><span>Оклад: <b>${fmtMoney(o.wage)}/нед</b></span><span>Роль: <b>${esc(o.roleLabel)}</b></span><span>Срок: <b>${o.years||'—'} лет</b></span><span>Бонус: <b>${o.bonus?fmtMoney(o.bonus):'—'}</b></span></div>
    <div class="to-actions"><button class="btn small" onclick="openOfferModal(${i})">Рассмотреть</button><button class="btn small ghost" onclick="doNegotiate(${i})">Переговоры</button><button class="btn small danger" onclick="doReject(${i})">Отклонить</button></div>
  </div>`;
}
function openOfferModal(i){
  const o = S.season.offers[i];
  if (!o) return;
  openModal(`
    <div class="modal-head"><div><div class="kicker">${o.type==='loan'?'Аренда':'Трансфер'}</div><h3>${esc(o.club.name)}</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div class="contract-club" style="margin-bottom:16px">${clubBadge(o.club,56)}<div><h3>${esc(o.club.name)}</h3><span>${esc(o.club.leagueName)} · ${esc(o.club.country)}</span></div></div>
    <div class="summary-grid">
      <div class="summary-row"><span>Тип</span><b>${o.type==='loan'?'Аренда до конца сезона':'Полный трансфер'}</b></div>
      <div class="summary-row"><span>Трансферная сумма</span><b>${o.fee?fmtMoney(o.fee):'—'}</b></div>
      <div class="summary-row"><span>Зарплата</span><b>${fmtMoney(o.wage)}/нед</b></div>
      <div class="summary-row"><span>Роль</span><b>${esc(o.roleLabel)}</b></div>
      <div class="summary-row"><span>Срок контракта</span><b>${o.years||'—'} лет</b></div>
      <div class="summary-row"><span>Подписной бонус</span><b>${o.bonus?fmtMoney(o.bonus):'—'}</b></div>
      <div class="summary-row"><span>Интерес клуба</span><b>${o.interest}%</b></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn" style="flex:1" onclick="doAcceptOffer(${i})">Принять</button>
      <button class="btn ghost" onclick="doNegotiate(${i})">Переговоры</button>
      <button class="btn danger" onclick="doReject(${i})">Отклонить</button>
    </div>`);
}
function doAcceptOffer(i){
  const res = acceptOffer(i);
  toast(res.msg, res.ok ? 'good' : 'bad');
  closeModal();
  render();
}
function doNegotiate(i){
  const res = negotiateOffer(i);
  toast(res.msg, res.ok ? 'good' : 'bad');
  closeModal();
  render();
}
function doReject(i){
  const res = rejectOffer(i);
  toast(res.msg, res.ok ? 'good' : 'bad');
  closeModal();
  render();
}
function askAgent(){
  if (!isTransferWindow()){ toast('Трансферное окно закрыто','bad'); return; }
  const before = S.season.offers.length;
  generateTransferOffers(2);
  const added = S.season.offers.length - before;
  saveGame();
  render();
  toast(added ? `Агент нашёл ${added} вариант(а)` : 'Новых вариантов пока нет','good');
}
function requestTransferUI(){
  const res = requestTransfer();
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}

/* ============================================================
   NATIONAL TEAM
   ============================================================ */
function renderNationalTournamentPanel(){
  const nt = S && S.season ? S.season.nationalTournament : null;
  if (!nt) return '';
  if (nt.stage === 'done'){
    const s = nt.summary || S.season.tournament || {};
    return `<section class="panel" style="margin-bottom:16px"><div class="panel-head"><h3>${esc(nt.title)}</h3><span class="muted">завершён</span></div>
      <div class="summary-grid">
        <div class="summary-row"><span>Победитель</span><b>${esc(s.winner || '—')}</b></div>
        <div class="summary-row"><span>Твои матчи</span><b>${s.playerMatches || 0}</b></div>
        <div class="summary-row"><span>Голы / ассисты</span><b>${s.playerGoals || 0} / ${s.playerAssists || 0}</b></div>
        <div class="summary-row"><span>Твой трофей</span><b class="${s.playerTrophy ? 'pos' : ''}">${s.playerTrophy ? 'да' : '—'}</b></div>
      </div>
      ${(s.details || []).length ? `<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px">${s.details.map((d,i)=>`<button class="btn small ghost" onclick="openNationalTournamentDetail(${i})">▶ ${esc(d.awayName)} ${d.homeGoals}:${d.awayGoals}</button>`).join('')}</div>` : ''}
    </section>`;
  }
  const g = nt.groups[nt.groupIndex];
  const standings = g ? natStandings(g) : [];
  const next = nt.stage === 'group'
    ? (g ? g.fixtures.find(f => f.player && !f.played) : null)
    : (nt.koPairs || []).find(p => !p.played && (p.a === nt.playerCountry || p.b === nt.playerCountry));
  const oppName = next ? (next.a === nt.playerCountry ? next.b : next.a) : null;
  return `<section class="panel" style="margin-bottom:16px">
    <div class="panel-head"><h3>${esc(nt.title)}</h3><span class="muted">${nt.stage === 'group' ? 'Групповой этап' : (nt.koStage || 'Плей-офф')}</span></div>
    <div class="summary-row"><span>Сборная</span><b>${flagOf(nt.playerCountry)} ${esc(nt.playerCountry)}</b></div>
    ${oppName ? `<div class="summary-row"><span>Следующий матч</span><b>${esc(oppName)}</b></div>` : '<div class="empty-small">Твоя сборная выбыла — можно симулировать остаток.</div>'}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
      ${oppName ? `<button class="btn small" onclick="playNationalTournamentUI()">▶ Играть матч</button>` : ''}
      <button class="btn small ghost" onclick="simulateRestNationalUI()">Симулировать остаток</button>
    </div>
    ${standings.length ? `<div class="panel-head" style="margin-top:12px"><h3>Группа</h3></div><div class="news-list">${standings.map(r=>`<div class="news-item"><span class="news-dot"></span><div>${esc(r.name)} — ${r.pts} очков · ${r.gf}:${r.ga}</div></div>`).join('')}</div>` : ''}
    ${(nt.details || []).length ? `<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px">${nt.details.map((d,i)=>`<button class="btn small ghost" onclick="openNationalTournamentDetail(${i})">▶ ${esc(d.awayName)} ${d.homeGoals}:${d.awayGoals}</button>`).join('')}</div>` : ''}
  </section>`;
}
function openNationalTournamentDetail(index){
  const nt = S.season.nationalTournament;
  const d = nt && nt.details ? nt.details[index] : null;
  if (!d){ toast('Детали матча недоступны', 'bad'); return; }
  openMatchViewer(d);
}
function playNationalTournamentUI(){
  const res = playNationalTournamentMatch();
  toast(res.msg || (res.ok ? 'Матч сборной сыгран' : 'Не удалось сыграть матч'), res.ok ? 'good' : 'bad');
  if (res.detail) openMatchViewer(res.detail);
  render();
}
function simulateRestNationalUI(){
  const res = simulateRestNationalTournament();
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function renderNational(host){
  const p = S.player;
  const strength = nationOf(p.country);
  const called = p.overall >= strength - 14 || (p.reputation >= 30 && p.overall >= strength - 17);
  const upcoming = S.season.calendar.map((c,i)=>({c,i})).filter(x => x.c.type==='intl' && x.i >= S.season.weekIndex).slice(0,4);
  const latest = (S.season.summary && S.season.summary.national) || S.season.tournament;
  host.innerHTML = `
    <div class="page-head"><div><h2>Сборная</h2><p>Вызовы, международные матчи, чемпионаты Европы и мира.</p></div></div>
    ${renderNationalTournamentPanel()}
    <section class="nation-hero">
      <div class="nation-flag">${flagOf(p.country)}</div>
      <div class="nation-info"><h2>Сборная ${esc(p.country)}</h2><p>Сила сборной: ${strength}/100 · твой рейтинг: ${p.overall}</p></div>
      <div class="nation-stats">
        <div><b>${p.national.caps}</b><span>матчей</span></div>
        <div><b>${p.national.goals}</b><span>голов</span></div>
        <div><b>${p.national.assists||0}</b><span>ассистов</span></div>
      </div>
    </section>
    ${nationalSquadPanel(p)}
    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h3>Статус в сборной</h3><span class="muted">${called?'в обойме':'пока без вызова'}</span></div>
        <div class="callup-card ${called?'good':''}">
          ${called
            ? `Тренер сборной следит за тобой. Уровень ${p.overall} позволяет получать вызовы.`
            : `Для вызова нужно поднять рейтинг примерно до ${Math.max(0, strength-14)} или набрать репутацию. Пока тренер выбирает других.`}
        </div>
        <div class="summary-row" style="margin-top:10px"><span>Интерес сборной</span><b>${Math.round(nationalSelectionChance()*100)}%</b></div>
        <div class="panel-head" style="margin-top:16px"><h3>Ближайшие сборы</h3></div>
        ${upcoming.length ? upcoming.map(x=>`<div class="tournament-card"><span class="tr-icon">✈️</span><div><b>Товарищеский / отборочный матч</b><span>${shortDate(addDaysISO(S.season.startISO || weekStartISO(`${S.season.year}-07-01`), x.i*7))} · неделя ${x.i+1}</span></div></div>`).join('') : '<div class="empty-small">В этом сезоне больше нет международных пауз.</div>'}
      </section>
      <section class="panel">
        <div class="panel-head"><h3>Турниры</h3></div>
        <div class="tournament-card"><span class="tr-icon">🇪🇺</span><div><b>Чемпионат Европы</b><span>Ближайший: ${nextTournament('euro')}</span></div></div>
        <div class="tournament-card"><span class="tr-icon">🌍</span><div><b>Чемпионат мира</b><span>Ближайший: ${nextTournament('wc')}</span></div></div>
        ${latest ? `<div class="panel-head" style="margin-top:16px"><h3>Последний турнир</h3></div>
          <div class="summary-grid">
            <div class="summary-row"><span>${esc(latest.title)}</span><b>${esc(latest.winner)}</b></div>
            <div class="summary-row"><span>Матчей игрока</span><b>${latest.playerMatches}</b></div>
            <div class="summary-row"><span>Голы / ассисты</span><b>${latest.playerGoals} / ${latest.playerAssists}</b></div>
            <div class="summary-row"><span>Твой трофей</span><b class="${latest.playerTrophy?'pos':''}">${latest.playerTrophy?'да':'—'}</b></div>
          </div>
          ${(latest.details||[]).length ? `<div class="panel-head" style="margin-top:12px"><h3>Матчи на турнире</h3></div><div style="display:flex;gap:7px;flex-wrap:wrap">${latest.details.map((d,i)=>`<button class="btn small ghost" onclick="openNationalDetail(${i})">▶ ${esc(d.stage||'Матч')} · ${esc(d.awayName)} ${d.homeGoals}:${d.awayGoals}</button>`).join('')}</div>` : ''}
          ${(latest.groupResults||[]).length ? `<div class="panel-head" style="margin-top:12px"><h3>Результаты группы</h3></div><div class="news-list">${latest.groupResults.filter(r=>r.a===p.country||r.b===p.country).map(r=>`<div class="news-item"><span class="news-dot"></span><div>${esc(r.a)} ${r.ga}:${r.gb} ${esc(r.b)}</div></div>`).join('')}</div>` : ''}` : ''}
        <div class="panel-head" style="margin-top:16px"><h3>Трофеи сборной</h3></div>
        <div class="award-list">
          ${p.trophies.filter(t=>t.type==='world'||t.type==='euro').map(t=>`<div class="award-row"><span>🌍</span><b>${esc(t.name)}</b><span>${t.season}</span></div>`).join('') || '<div class="empty-small">Пока нет трофеев со сборной.</div>'}
        </div>
      </section>
    </div>`;
}
function nationalSquadPanel(p){
  if (typeof buildNationalSquad !== 'function') return '';
  const squad = buildNationalSquad(p.country, S.season ? S.season.year : 2026);
  if (!squad.length) return '';
  const me = playerFullName(p);
  const rows = squad.map(x => `<div class="nat-row ${x.name===me?'me':''}">
    <span class="nat-pos">${esc(x.pos)}</span>
    <span class="nat-name">${esc(x.name)}${x.name===me?'<b>ты</b>':''}</span>
    <span class="nat-club">${esc(x.clubName || '—')}</span>
    <b class="nat-ovr">${x.overall}</b>
  </div>`).join('');
  return `<section class="panel" style="margin-top:16px">
    <div class="panel-head"><h3>Состав сборной ${esc(p.country)}</h3><span class="muted">${squad.length} игроков · сезон ${seasonLabel(S.season.year)}</span></div>
    <div class="nat-list">${rows}</div>
  </section>`;
}
function nextTournament(kind){
  let y = S.season.year;
  for (let i=0;i<8;i++){
    if (kind==='euro' && y>=2008 && y%4===0) return y;
    if (kind==='wc' && y>=2010 && y%4===2) return y;
    y++;
  }
  return '—';
}

/* ============================================================
   SOCIAL
   ============================================================ */
function renderSocial(host){
  const p = S.player;
  const ig = p.followers.instagram || 0;
  const tt = p.followers.tiktok || 0;
  const yt = p.followers.youtube || 0;
  const tg = p.followers.telegram || 0;
  const fanClubs = clamp(1 + Math.floor(totalFollowers(p) / 25000), 1, 24);
  const pop = clamp(Math.round(p.reputation + totalFollowers(p) / 50000), 0, 100);
  const tab = uiState.socialTab;
  host.innerHTML = `
    <div class="page-head"><div><h2>Соцсети</h2><p>Аудитория, контент и рекламные контракты. Посты влияют на популярность и доход.</p></div>
      ${tab === 'wikipedia' ? '' : `<button class="btn" onclick="openPostModal('${tab}')">＋ Создать контент</button>`}</div>
    <div class="social-tabs">
      <button class="social-tab ${tab==='instagram'?'active':''}" onclick="setSocialTab('instagram')"><span class="dot ig"></span>Instagram <span class="st-count">${fmtShort(ig)}</span></button>
      <button class="social-tab ${tab==='tiktok'?'active':''}" onclick="setSocialTab('tiktok')"><span class="dot tt"></span>TikTok <span class="st-count">${fmtShort(tt)}</span></button>
      <button class="social-tab ${tab==='youtube'?'active':''}" onclick="setSocialTab('youtube')">▶ YouTube <span class="st-count">${fmtShort(yt)}</span></button>
      <button class="social-tab ${tab==='telegram'?'active':''}" onclick="setSocialTab('telegram')">✈ Telegram <span class="st-count">${fmtShort(tg)}</span></button>
      <button class="social-tab ${tab==='wikipedia'?'active':''}" onclick="setSocialTab('wikipedia')">📖 Wikipedia</button>
    </div>
    ${tab==='tiktok' ? socialTikTok(p) : tab==='youtube' ? socialYouTube(p) : tab==='telegram' ? socialTelegram(p) : tab==='wikipedia' ? socialWikipedia(p) : socialInstagram(p)}
    ${p.reputation >= 35 ? magazineCoverHTML(p) : ''}
    <div class="two-col" style="margin-top:16px">
      <section class="panel">
        <div class="panel-head"><h3>Рекламные контракты</h3><span class="muted">${p.sponsors.length}/3</span></div>
        ${p.sponsors.length ? `<div class="active-sponsors" style="margin-bottom:12px">${p.sponsors.map(s=>`<span class="active-sponsor">${esc(s.name)} · ${fmtMoney(s.weekly)}/нед</span>`).join('')}</div>` : '<div class="empty-small">Активных спонсоров пока нет.</div>'}
        ${(S.sponsorOffers||[]).length ? (S.sponsorOffers||[]).map((s,i)=>`<div class="sponsor-card"><span class="sponsor-logo">${esc(s.name.slice(0,2).toUpperCase())}</span><div class="sponsor-info"><b>${esc(s.name)}</b><span>${fmtMoney(s.bonus)} бонус · ${fmtMoney(s.weekly)}/нед · от ${fmtShort(s.min)} подписчиков</span></div><button class="btn small" onclick="handleSponsor(${i})">Подписать</button></div>`).join('') : '<div class="empty-small">Предложения появятся при росте аудитории.</div>'}
      </section>
      <section class="panel">
        <div class="panel-head"><h3>Аудитория</h3><span class="muted">${fmt(totalFollowers(p))}</span></div>
        <div class="summary-grid">
          <div class="summary-row"><span>Instagram</span><b>${fmt(ig)}</b></div>
          <div class="summary-row"><span>TikTok</span><b>${fmt(tt)}</b></div>
          <div class="summary-row"><span>YouTube</span><b>${fmt(yt)}</b></div>
          <div class="summary-row"><span>Telegram</span><b>${fmt(tg)}</b></div>
          <div class="summary-row"><span>Фан-клубы</span><b>${fanClubs} стран</b></div>
          <div class="summary-row"><span>Популярность</span><b>${pop}/100</b></div>
          <div class="summary-row"><span>Спонсорский доход</span><b>${fmtMoney(p.sponsors.reduce((a,s)=>a+s.weekly,0))}/нед</b></div>
          <div class="summary-row"><span>Репутация</span><b>${p.reputation.toFixed(1)}</b></div>
        </div>
        <div class="cost-card" style="margin-top:12px">
          Instagram — ${socialPostLimit('instagram')}/нед · TikTok — ${socialPostLimit('tiktok')}/нед · YouTube — ${socialPostLimit('youtube')}/нед · Telegram — ${socialPostLimit('telegram')}/нед.
          Матчи, голы и трофеи ускоряют рост подписчиков.
        </div>
      </section>
    </div>`;
}
function setSocialTab(tab){ uiState.socialTab = tab; render(); }
function socialInstagram(p){
  const posts = p.posts.instagram || [];
  return `<div class="ig-profile">
    <div class="ig-top">
      <div class="ig-avatar-ring"><div class="ig-avatar">${avatarSVG(p)}</div></div>
      <div class="ig-info">
        <div class="ig-row1"><h2>@${slugName(p.firstName+p.lastName)}</h2><button class="ig-create" onclick="openPostModal('instagram')">＋ Новый пост</button></div>
        <div class="ig-stats"><span><b>${posts.length}</b> публикаций</span><span><b>${fmt(p.followers.instagram)}</b> подписчиков</span><span><b>${fmt(120+Math.round(p.reputation*3))}</b> подписок</span></div>
        <div class="ig-bio"><b>${esc(playerFullName(p))}</b> · ${esc(positionName(p.position))}<br>${esc(currentClub()?currentClub().name:'Свободный агент')} · ${flagOf(p.country)} ${esc(p.country)} · ⚽ карьера</div>
      </div>
    </div>
    <div class="ig-grid">
      ${posts.length ? posts.map(post=>`<button class="ig-post" style="background:${postGradient(post.seed)}" onclick="openInstaPost('${post.id}')"><span class="ig-overlay">${post.type==='video'?'<span>▶</span>':''}<span>❤️ ${fmtShort(post.likes)}</span><span>💬 ${post.comments}</span></span></button>`).join('') : `<div class="ig-empty">Пока ни одной публикации.<br><button class="link-btn" onclick="openPostModal('instagram')">Опубликовать первый пост →</button></div>`}
    </div>
  </div>`;
}
function socialTikTok(p){
  const posts = p.posts.tiktok || [];
  const likes = posts.reduce((a,x)=>a+x.likes,0);
  return `<div class="tt-profile">
    <div class="tt-top">
      <div class="tt-avatar">${avatarSVG(p)}</div>
      <div class="tt-info"><h2>${esc(playerFullName(p))} <span class="tt-badge" style="width:15px;height:15px;border-radius:50%;background:#25f4ee;color:#000;display:inline-grid;place-items:center;font-size:9px">✓</span></h2><div class="tt-handle">@${slugName(p.firstName+p.lastName)}</div>
        <div class="tt-stats"><span><b>${fmt(p.followers.tiktok)}</b> подписчиков</span><span><b>${fmtShort(likes)}</b> лайков</span></div>
      </div>
      <button class="tt-create" onclick="openPostModal('tiktok')">＋ Создать</button>
    </div>
    <div class="tt-feed">
      <button class="tt-create-card" onclick="openPostModal('tiktok')"><span class="plus">＋</span>Новое видео</button>
      ${posts.map(post=>`<div class="tt-card" style="background:${postGradient(post.seed)}"><div class="tt-card-shade"></div><div class="tt-card-top">${post.type==='matchday'?'⚽ Матчдей':post.type==='video'?'🎬 Видео':post.type==='training'?'🏃 Тренировка':post.type==='trend'?'🔥 Тренд':'📣 Промо'}</div><div class="tt-card-bottom"><div class="tt-card-title">${esc(post.caption.slice(0,40))}</div><div class="tt-views"><span>▶ ${fmtShort(post.likes*5)}</span><span>❤️ ${fmtShort(post.likes)}</span></div></div></div>`).join('')}
    </div>
  </div>`;
}
function socialYouTube(p){
  const posts = p.posts.youtube || [];
  const views = posts.reduce((a,x)=>a + (x.likes || 0) * 8, 0);
  return `<div class="yt-profile">
    <div class="yt-banner"></div>
    <div class="yt-head">
      <div class="yt-avatar">${avatarSVG(p)}</div>
      <div class="yt-info">
        <h2>${esc(playerFullName(p))}</h2>
        <div class="muted small">@${slugName(p.firstName + p.lastName)} · ${fmt(p.followers.youtube || 0)} подписчиков · ${posts.length} видео · ${fmtShort(views)} просмотров</div>
        <div class="muted small">Футбол, тренировки, влоги и жизнь вне поля.</div>
      </div>
      <button class="btn" onclick="openPostModal('youtube')">＋ Новое видео</button>
    </div>
    <div class="yt-grid">
      ${posts.length ? posts.map(post => `<div class="yt-card" style="background:${postGradient(post.seed)}" onclick="openInstaPost('${post.id}')"><div class="yt-thumb"><span>▶</span></div><div class="yt-card-title">${esc(post.caption.slice(0,60))}</div><div class="muted small">${fmtShort(post.likes*8)} просмотров · ${fmtShort(post.likes)} лайков</div></div>`).join('') : '<div class="empty-small">Пока нет видео. Загрузи первое.</div>'}
    </div>
  </div>`;
}
function socialTelegram(p){
  const posts = p.posts.telegram || [];
  return `<div class="tg-profile">
    <div class="tg-head">
      <div class="tg-avatar">${avatarSVG(p)}</div>
      <div class="tg-info"><h2>${esc(playerFullName(p))}</h2><div class="muted small">@${slugName(p.firstName + p.lastName)} · ${fmt(p.followers.telegram || 0)} подписчиков · ${posts.length} постов</div></div>
      <button class="btn" onclick="openPostModal('telegram')">＋ Написать пост</button>
    </div>
    <div class="tg-feed">
      ${posts.length ? posts.map(post => `<div class="tg-post"><div class="tg-post-head"><b>${esc(playerFullName(p))}</b><span class="muted small">неделя ${post.week + 1}</span></div><div class="tg-post-text">${esc(post.caption)}</div><div class="tg-post-stats muted small">👁 ${fmtShort(post.likes*4)} · ❤️ ${fmtShort(post.likes)}</div></div>`).join('') : '<div class="empty-small">Канал пока пуст. Опубликуй первый пост.</div>'}
    </div>
  </div>`;
}
function socialWikipedia(p){
  const c = p.stats.career;
  const hist = (p.stats.history || []).slice().reverse();
  const club = currentClub();
  const trophies = p.trophies || [];
  const awards = p.awards || [];
  return `<div class="wiki-page">
    <div class="wiki-title-row"><h1>${esc(playerFullName(p))}</h1><span class="wiki-lang">Википедия</span></div>
    <div class="wiki-infobox">
      <div class="wiki-avatar">${avatarSVG(p)}</div>
      <div class="wiki-row"><span>Полное имя</span><b>${esc(playerFullName(p))}</b></div>
      <div class="wiki-row"><span>Позиция</span><b>${esc(positionName(p.position))}</b></div>
      <div class="wiki-row"><span>Клуб</span><b>${esc(club ? club.name : 'Свободный агент')}</b></div>
      <div class="wiki-row"><span>Номер</span><b>${p.number}</b></div>
      <div class="wiki-row"><span>Возраст</span><b>${p.age}</b></div>
      <div class="wiki-row"><span>Страна</span><b>${flagOf(p.country)} ${esc(p.country)}</b></div>
      <div class="wiki-row"><span>Матчи / голы</span><b>${c.apps} / ${c.goals}</b></div>
      <div class="wiki-row"><span>Ассисты</span><b>${c.assists}</b></div>
      <div class="wiki-row"><span>Трофеи</span><b>${trophies.length}</b></div>
      <div class="wiki-row"><span>Награды</span><b>${awards.length}</b></div>
    </div>
    <p class="wiki-lead"><b>${esc(playerFullName(p))}</b> — ${esc(p.country)} футболист, ${esc(positionName(p.position).toLowerCase())}. Выступает за ${esc(club ? club.name : 'свободный агент')}. Известен выступлениями за клубы и сборную ${esc(p.country)}.</p>
    <h2>Клубная карьера</h2>
    <table class="wiki-table"><thead><tr><th>Сезон</th><th>Клуб</th><th>Лига</th><th>М</th><th>Г</th><th>А</th></tr></thead><tbody>
      ${hist.length ? hist.map(h=>`<tr><td>${seasonLabel(h.year)}</td><td>${esc(h.clubName)}</td><td>${esc(h.leagueName)}</td><td>${h.apps}</td><td>${h.goals}</td><td>${h.assists}</td></tr>`).join('') : '<tr><td colspan="6">Пока нет завершённых сезонов.</td></tr>'}
    </tbody></table>
    <h2>Достижения</h2>
    <ul class="wiki-list">
      ${trophies.length || awards.length ? [...trophies.map(t=>`<li>🏆 ${esc(t.name)} (${t.season})</li>`), ...awards.map(a=>`<li>🏅 ${esc(a.name)} (${a.season})</li>`)].join('') : '<li>Пока нет трофеев и наград.</li>'}
    </ul>
    <h2>Статистика</h2>
    <table class="wiki-table"><thead><tr><th>Турнир</th><th>М</th><th>Г</th><th>А</th></tr></thead><tbody>
      <tr><td>Лига</td><td>${c.leagueApps||0}</td><td>${c.leagueGoals||0}</td><td>${c.leagueAssists||0}</td></tr>
      <tr><td>Кубок</td><td>${c.cupApps||0}</td><td>${c.cupGoals||0}</td><td>${c.cupAssists||0}</td></tr>
      <tr><td>Лига чемпионов</td><td>${c.uclApps||0}</td><td>${c.uclGoals||0}</td><td>${c.uclAssists||0}</td></tr>
      <tr><td>Сборная</td><td>${c.nationalApps||0}</td><td>${c.nationalGoals||0}</td><td>${c.nationalAssists||0}</td></tr>
    </tbody></table>
  </div>`;
}
function playerCardHTML(p){
  const a = p.attributes || {};
  const club = currentClub();
  const stats = [
    ['PAC', Math.round((a.pace || 50) * .75 + (a.stamina || 50) * .25)],
    ['SHO', Math.round((a.shooting || 50) * .8 + (a.dribbling || 50) * .2)],
    ['PAS', Math.round(a.passing || 50)],
    ['DRI', Math.round(a.dribbling || 50)],
    ['DEF', Math.round((a.defending || 50) * .8 + (a.physical || 50) * .2)],
    ['PHY', Math.round(a.physical || 50)]
  ];
  return `<div class="fc-card">
    <div class="fc-card-top">
      <div class="fc-ovr"><b>${p.overall}</b><span>${p.position}</span></div>
      <div class="fc-club">${clubBadge(club, 42)}</div>
    </div>
    <div class="fc-avatar">${avatarSVG(p)}</div>
    <div class="fc-name">${esc(p.lastName.toUpperCase())}</div>
    <div class="fc-stats">${stats.map(([k,v])=>`<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
    <div class="fc-foot">#${p.number} · ${esc(club ? club.name : 'FREE AGENT')}</div>
  </div>`;
}
function magazineCoverHTML(p){
  const club = currentClub();
  const mag = p.reputation >= 70 ? 'FRANCE FOOTBALL' : p.reputation >= 50 ? 'FOURFOURTWO' : 'MATCH';
  return `<div class="mag-cover">
    <div class="mag-brand">${mag}</div>
    <div class="mag-kicker">${p.reputation >= 70 ? 'ЗВЕЗДА МИРОВОГО ФУТБОЛА' : 'НОВОЕ ПОКОЛЕНИЕ'}</div>
    <div class="mag-name">${esc(p.lastName)}</div>
    <div class="mag-sub">${esc(club ? club.name : '')} · ${seasonLabel(S.season.year)}</div>
    <div class="mag-avatar">${avatarSVG(p)}</div>
  </div>`;
}
function openPlayerCardModal(){
  openModal(`
    <div class="modal-head"><div><div class="kicker">EA FC-стиль</div><h3>Карточка игрока</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div style="display:grid;place-items:center;padding:6px 0 14px">${playerCardHTML(S.player)}</div>
    <div class="cost-card">Карточка обновляется вместе с твоим рейтингом, клубом и статистикой.</div>`);
}
function openPostModal(platform){
  const types = platform==='tiktok'
    ? [['video','Видео'],['matchday','Матчдей'],['training','Тренировка'],['trend','Тренд'],['promo','Промо']]
    : platform==='youtube'
    ? [['video','Видео'],['vlog','Влог'],['training','Тренировка'],['matchday','Матчдей']]
    : platform==='telegram'
    ? [['post','Пост'],['news','Новость'],['promo','Промо'],['matchday','Матчдей']]
    : [['video','Reels'],['matchday','Матчдей'],['training','Тренировка'],['lifestyle','Лайфстайл'],['promo','Промо']];
  const pname = {instagram:'Instagram', tiktok:'TikTok', youtube:'YouTube', telegram:'Telegram'}[platform] || platform;
  const unit = platform==='tiktok'||platform==='youtube' ? 'видео' : 'поста';
  openModal(`
    <div class="modal-head"><div><div class="kicker">${pname}</div><h3>Новый пост</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <form class="modal-form" onsubmit="return submitPost(event,'${platform}')">
      <div class="field">Тип контента
        <div class="chips" id="post-types">${types.map(([id,label],i)=>`<button type="button" class="chip ${i===0?'active':''}" data-val="${id}" onclick="pickChip(this)">${label}</button>`).join('')}</div>
      </div>
      <label class="field">Подпись<textarea id="post-caption" maxlength="200" placeholder="Что рассказать фанатам?"></textarea></label>
      <div class="cost-card">
        Лимит на этой неделе: ${socialPostLimit(platform)} ${unit}.
        Осталось: ${Math.max(0, socialPostLimit(platform) - socialPostsThisWeek(platform))}.
        Видео и Reels дают больше охвата.
      </div>
      <button class="btn wide" type="submit">Опубликовать</button>
    </form>`);
}
function submitPost(e, platform){
  e.preventDefault();
  const active = document.querySelector('#post-types .chip.active');
  const type = active ? active.dataset.val : 'matchday';
  const caption = $('#post-caption').value.trim();
  const res = createSocialPost(platform, type, caption);
  toast(res.msg, res.ok ? 'good' : 'bad');
  if (res.ok){
    closeModal();
    render();
  }
  return false;
}
function pickChip(btn){
  Array.from(btn.parentElement.children).forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}
function openInstaPost(id){
  const p = S.player;
  const platforms = ['instagram','tiktok','youtube','telegram'];
  const platform = platforms.find(k => (p.posts[k] || []).some(x => x.id === id)) || 'instagram';
  const post = (p.posts[platform] || []).find(x => x.id === id);
  if (!post) return;
  const pname = {instagram:'Instagram', tiktok:'TikTok', youtube:'YouTube', telegram:'Telegram'}[platform] || 'Публикация';
  const pool = ['огонь 🔥','это хайлайт сезона','подписался, жду следующий матч','голос стадиона','легенда растёт','когда в мой город?','лучший трансфер года','на репите'];
  const comments = [];
  for (let i=0;i<ri(2,4);i++) comments.push(pick(pool));
  openModal(`
    <div class="modal-head"><div><div class="kicker">${pname}</div><h3>Публикация</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div style="aspect-ratio:1;border-radius:16px;background:${postGradient(post.seed)};margin-bottom:14px"></div>
    <div style="font-size:13px;line-height:1.55">${esc(post.caption)}</div>
    <div style="display:flex;gap:18px;margin:12px 0;font-size:12px;color:#b9cdc2"><span>❤️ ${fmt(post.likes)}</span><span>💬 ${post.comments}</span><span>📅 неделя ${post.week+1}</span></div>
    <div class="summary-grid">${comments.map((c,i)=>`<div class="summary-row"><span><b>@fan_${100+i*41}</b> ${esc(c)}</span></div>`).join('')}</div>
    <button class="btn wide" onclick="closeModal()">Закрыть</button>`);
}
function openContractModal(){
  const p = S.player, club = currentClub();
  if (!club){ toast('Нет клуба','bad'); return; }
  const fair = fairWage();
  openModal(`
    <div class="modal-head"><div><div class="kicker">${esc(club.name)}</div><h3>Продление контракта</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div class="summary-grid">
      <div class="summary-row"><span>Текущая зарплата</span><b>${fmtMoney(p.wage)}/нед</b></div>
      <div class="summary-row"><span>Рекомендуемая</span><b>${fmtMoney(fair)}/нед</b></div>
      <div class="summary-row"><span>Текущий срок</span><b>${p.contractYears} г.</b></div>
    </div>
    <label class="field">Новая зарплата, ₴/нед
      <input id="contract-wage" type="number" min="100" value="${Math.round(fair)}">
    </label>
    <label class="field">Продлить на
      <select id="contract-years"><option value="1">1 год</option><option value="2" selected>2 года</option><option value="3">3 года</option><option value="4">4 года</option><option value="5">5 лет</option></select>
    </label>
    <div class="field-row">
      <label class="field">Бонус за гол, ₴
        <input id="bonus-goals" type="number" min="0" value="${(p.bonuses||{}).goals||0}">
      </label>
      <label class="field">Бонус за ассист, ₴
        <input id="bonus-assists" type="number" min="0" value="${(p.bonuses||{}).assists||0}">
      </label>
    </div>
    <label class="field">Бонус за трофей, ₴
      <input id="bonus-trophies" type="number" min="0" value="${(p.bonuses||{}).trophies||0}">
    </label>
    <div class="cost-card">Клуб оценит игру, доверие тренера, репутацию и запросы агента. Чем выше бонусы — тем сложнее договориться.</div>
    <button class="btn wide" onclick="submitContract()">Предложить условия</button>`);
}
function submitContract(){
  const wage = +($('#contract-wage') ? $('#contract-wage').value : 0);
  const years = +($('#contract-years') ? $('#contract-years').value : 2);
  const bonuses = {
    goals: +($('#bonus-goals') ? $('#bonus-goals').value : 0),
    assists: +($('#bonus-assists') ? $('#bonus-assists').value : 0),
    trophies: +($('#bonus-trophies') ? $('#bonus-trophies').value : 0)
  };
  const res = renewContract(years, wage, bonuses);
  toast(res.msg, res.ok ? 'good' : 'bad');
  closeModal();
  render();
}
function openWageModal(){
  const p = S.player;
  if (!currentClub()){ toast('Нет клуба','bad'); return; }
  openModal(`
    <div class="modal-head"><div><div class="kicker">Переговоры</div><h3>Зарплата</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div class="summary-grid">
      <div class="summary-row"><span>Сейчас</span><b>${fmtMoney(p.wage)}/нед</b></div>
      <div class="summary-row"><span>Рекомендуемая</span><b>${fmtMoney(fairWage())}/нед</b></div>
    </div>
    <label class="field">Запросить, ₴/нед
      <input id="wage-request" type="number" min="${p.wage}" value="${Math.round(fairWage()*1.1)}">
    </label>
    <button class="btn wide" onclick="submitWage()">Начать переговоры</button>`);
}
function submitWage(){
  const val = +($('#wage-request') ? $('#wage-request').value : 0);
  const res = negotiateWage(val);
  toast(res.msg, res.ok ? 'good' : 'bad');
  closeModal();
  render();
}
function openNumberModal(){
  const p = S.player;
  if (!currentClub()){ toast('Нет клуба','bad'); return; }
  openModal(`
    <div class="modal-head"><div><div class="kicker">Экипировка</div><h3>Игровой номер</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div class="summary-grid"><div class="summary-row"><span>Текущий номер</span><b>#${p.number}</b></div></div>
    <label class="field">Новый номер (1–99)
      <input id="new-number" type="number" min="1" max="99" value="${p.number}">
    </label>
    <button class="btn wide" onclick="submitNumber()">Сменить номер</button>`);
}
function submitNumber(){
  const val = +($('#new-number') ? $('#new-number').value : 0);
  const res = changeSquadNumber(val);
  toast(res.msg, res.ok ? 'good' : 'bad');
  closeModal();
  render();
}
function openAgentModal(){
  const p = S.player;
  openModal(`
    <div class="modal-head"><div><div class="kicker">Карьера</div><h3>Выбор агента</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div class="news-list">
      ${AGENTS.map(a => `<div class="sponsor-card"><span class="sponsor-logo">${a.icon}</span><div class="sponsor-info"><b>${esc(a.name)}</b><span>${esc(a.desc)}</span></div><button class="btn small ${p.agent===a.id?'':'ghost'}" onclick="selectAgent('${a.id}')">${p.agent===a.id?'Текущий':'Выбрать'}</button></div>`).join('')}
    </div>
    <div class="cost-card" style="margin-top:10px">Агент влияет на интерес клубов, переговоры о зарплате и комиссию с контракта.</div>`);
}
function coachTalk(topic){
  const res = talkToCoach(topic);
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function handleTerminationRequest(){
  if (!confirm('Попросить клуб расторгнуть контракт? Доверие тренера сильно упадёт.')) return;
  const res = requestContractTermination();
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function selectAgent(id){
  const res = chooseAgent(id);
  toast(res.msg, res.ok ? 'good' : 'bad');
  closeModal();
  render();
}
function handleSponsor(i){
  const res = acceptSponsor(i);
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}

/* ============================================================
   LIFE
   ============================================================ */
function weeklyNet(){
  const p = S.player;
  const gross = p.wage || 0;
  const net = gross*.55;
  const sponsors = p.sponsors.reduce((a,s)=>a+s.weekly,0);
  const upkeep = p.assets.reduce((a,x)=>a+x.upkeep,0);
  const agent = gross*.05;
  const familyUpkeep = ((p.life ? p.life.family : 0) || 0) * 800 + (p.life && p.life.relationship === 'married' ? 600 : 0);
  const living = 350 + p.lifestyleScore*12 + familyUpkeep;
  return {gross, net, sponsors, upkeep, agent, living, change:Math.round(net+sponsors-upkeep-agent-living)};
}
function renderLife(host){
  const p = S.player;
  const net = weeklyNet();
  const investmentsValue = (p.life && p.life.investments ? p.life.investments : []).reduce((a,x)=>a+(x.value||0),0);
  const assetsValue = p.assets.reduce((a,x)=>a+x.price,0) + investmentsValue;
  const netWorth = p.money + assetsValue*.7;
  const tabs = [['car','Авто'],['house','Недвижимость'],['watch','Часы'],['transport','Транспорт']];
  const items = SHOP_ITEMS.filter(x => x.type === uiState.shopTab);
  host.innerHTML = `
    <div class="page-head"><div><h2>Жизнь</h2><p>Финансы, покупки, недвижимость и отдых. Стиль жизни влияет на аудиторию и мораль.</p></div></div>
    <div class="finance-hero">
      <div class="finance-main"><div class="kicker">личный капитал</div><h2>${fmtMoney(netWorth)}</h2><div class="finance-sub">Баланс: ${fmtMoney(p.money)} · активы: ${fmtMoney(assetsValue)} · стиль: ${p.lifestyleScore}</div>
        <div class="finance-grid">
          <div><span>Доход в неделю</span><b class="pos">+${fmtMoney(net.net+net.sponsors)}</b></div>
          <div><span>Расходы в неделю</span><b class="neg">−${fmtMoney(net.upkeep+net.agent+net.living)}</b></div>
          <div><span>Зарплата (брутто)</span><b>${fmtMoney(net.gross)}</b></div>
          <div><span>Спонсоры</span><b>${fmtMoney(net.sponsors)}</b></div>
        </div>
      </div>
      <section class="panel"><div class="panel-head"><h3>Мои активы</h3><span class="muted">${p.assets.length}</span></div>
        <div class="asset-list">${p.assets.length ? p.assets.map(a=>`<div class="asset-row"><span class="shop-icon">${a.icon}</span><b>${esc(a.name)}</b><span>${fmtMoney(a.upkeep)}/нед</span><button class="btn small ghost" onclick="handleSell('${a.itemId}')">Продать</button></div>`).join('') : '<div class="empty-small">Пока ничего не куплено.</div>'}</div>
      </section>
    </div>
    <div class="life-grid">
      <section class="panel">
        <div class="panel-head"><h3>Отношения</h3><span class="muted">${Math.round((p.life||{}).happiness||55)}/100 счастья</span></div>
        <div class="summary-row"><span>Статус</span><b>${(p.life||{}).relationship==='married'?'Семья':(p.life||{}).relationship==='dating'?'Отношения':'Свободен'}</b></div>
        ${(p.life||{}).partner?`<div class="summary-row"><span>Партнёр</span><b>${esc(p.life.partner)}</b></div>`:''}
        <div class="summary-row"><span>Дети</span><b>${(p.life||{}).family||0}</b></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
          ${(p.life||{}).relationship==='none'?`<button class="btn small ghost" onclick="handleStartRelationship()">Начать отношения · 1 000 ₴</button>`:''}
          ${(p.life||{}).relationship==='dating'?`<button class="btn small gold" onclick="handleMarriage()">Сделать предложение · 20 000 ₴</button>`:''}
          ${(p.life||{}).relationship==='married'?`<button class="btn small ghost" onclick="handleChild()">Завести ребёнка · 5 000 ₴</button>`:''}
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h3>Инвестиции</h3><span class="muted">${fmtMoney(investmentsValue)}</span></div>
        ${(p.life.investments||[]).length ? (p.life.investments||[]).map((inv,i)=>`<div class="summary-row"><span>${inv.icon} ${esc(inv.name)}</span><b>${fmtMoney(inv.value)} <button class="link-btn" onclick="handleSellInvestment(${i})">продать</button></b></div>`).join('') : '<div class="empty-small">Пока нет инвестиций.</div>'}
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
          <button class="btn small ghost" onclick="handleInvestment('stocks')">📈 Акции · 10 000 ₴</button>
          <button class="btn small ghost" onclick="handleInvestment('crypto')">₿ Крипта · 5 000 ₴</button>
          <button class="btn small ghost" onclick="handleInvestment('business')">🏢 Бизнес · 50 000 ₴</button>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h3>Благотворительность</h3><span class="muted">${fmtMoney((p.life||{}).charity||0)}</span></div>
        <p class="muted small" style="line-height:1.55">Помогай фондам и детским академиям — это повышает репутацию и любовь фанатов.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
          <button class="btn small ghost" onclick="handleCharity(10000)">10 000 ₴</button>
          <button class="btn small ghost" onclick="handleCharity(50000)">50 000 ₴</button>
          <button class="btn small ghost" onclick="handleCharity(100000)">100 000 ₴</button>
        </div>
      </section>
    </div>
    <div class="tabs">${tabs.map(([id,label])=>`<button class="tab ${uiState.shopTab===id?'active':''}" onclick="setShopTab('${id}')">${label}</button>`).join('')}</div>
    <div class="shop-grid">
      ${items.map(item=>{
        const owned = p.assets.some(x=>x.itemId===item.id);
        return `<div class="shop-card ${owned?'owned':''}"><div class="shop-icon">${item.icon}</div><b>${esc(item.name)}</b><div class="shop-price">${fmtMoney(item.price)}</div><div class="shop-meta">Содержание: ${fmtMoney(item.upkeep)}/нед · престиж +${item.prestige} · +${fmtShort(item.followers)} подписчиков</div>${owned?'<div class="muted small" style="color:#6ee7b7">Уже куплено</div>':`<button class="btn small" onclick="handleBuy('${item.id}')">Купить</button>`}</div>`;
      }).join('')}
    </div>
    <div class="panel" style="margin-top:16px"><div class="panel-head"><h3>Отдых</h3><span class="muted">раз в неделю</span></div>
      <div class="vacation-grid">${VACATIONS.map(v=>`<div class="vacation-card"><b>${v.icon} ${esc(v.name)}</b><p>−${v.fatigue} усталости · +${v.morale} морали · +${fmtShort(v.followers)} подписчиков</p><div class="v-price">${fmtMoney(v.price)}</div><button class="btn small ghost" onclick="handleVacation('${v.id}')">Поехать</button></div>`).join('')}</div>
    </div>`;
}
function setShopTab(tab){ uiState.shopTab = tab; render(); }
function handleBuy(id){
  const item = SHOP_ITEMS.find(x => x.id === id);
  if (item && item.price >= 1000000 && !confirm(`Купить ${item.name} за ${fmtMoney(item.price)}?`)) return;
  const res = buyItem(id);
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function handleSell(id){
  const res = sellItem(id);
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function handleVacation(id){
  const res = takeVacation(id);
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function handleStartRelationship(){
  const res = startRelationship();
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function handleMarriage(){
  const res = proposeMarriage();
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function handleChild(){
  const res = haveChild();
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function handleInvestment(type){
  const res = makeInvestment(type);
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function handleSellInvestment(index){
  const res = sellInvestment(index);
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}
function handleCharity(amount){
  const res = donateCharity(amount);
  toast(res.msg, res.ok ? 'good' : 'bad');
  render();
}

/* ============================================================
   CAREER
   ============================================================ */
function hallOfFameStatus(){
  const p = S.player, score = legacyScore();
  if (score >= 180 || p.awards.filter(a => a.name.includes('Золотой мяч')).length >= 3) return {tier:'Легенда', icon:'👑', score, desc:'Твоё имя уже вписено в историю мирового футбола.'};
  if (score >= 100) return {tier:'Зал славы', icon:'🏛️', score, desc:'Ты в Зале славы. Трофеи и награды говорят сами за себя.'};
  if (score >= 50) return {tier:'Звезда', icon:'⭐', score, desc:'Ты звезда. До Зала славы осталось совсем немного.'};
  return {tier:'Восходящая звезда', icon:'🌱', score, desc:'Карьера только набирает обороты. Впереди большие цели.'};
}
function hallOfFameHTML(){
  const p = S.player, st = hallOfFameStatus(), r = p.records || {};
  const records = [
    ['Голов за сезон', r.seasonGoals || 0, 25],
    ['Ассистов за сезон', r.seasonAssists || 0, 20],
    ['Голов за карьеру', p.stats.career.goals || 0, 300],
    ['Трофеев', p.trophies.length, 10],
    ['Наград', p.awards.length, 5]
  ];
  return `<div class="hof-head"><span class="hof-icon">${st.icon}</span><div><b>${st.tier}</b><span>legacy score ${st.score} · ${esc(st.desc)}</span></div></div>
  <div class="record-list">${records.map(([n,v,t]) => `<div class="record-row"><span>${n}</span><b>${v}</b><small>${v >= t ? 'рекорд' : 'до рекорда ' + (t - v)}</small></div>`).join('')}</div>`;
}
function openHallOfFame(){
  openModal(`<div class="modal-head"><div><div class="kicker">История</div><h3>Зал славы</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>${hallOfFameHTML()}<div class="cost-card" style="margin-top:12px">Рекорды обновляются по итогам сезонов. Легенда — это 180+ legacy score или 3 «Золотых мяча».</div>`);
}
function careerChartHTML(){
  const hist = (S.player.stats.history || []).slice(-8);
  if (!hist.length) return '<div class="empty-small">График появится после первого завершённого сезона.</div>';
  const max = Math.max(1, ...hist.map(h => Math.max(h.goals || 0, h.assists || 0)));
  return `<div class="career-chart">${hist.map(h => `<div class="cc-col"><div class="cc-bars"><i style="height:${((h.goals||0)/max*100).toFixed(1)}%"></i><i style="height:${((h.assists||0)/max*100).toFixed(1)}%"></i></div><span>${seasonLabel(h.year)}</span></div>`).join('')}</div><div class="career-chart-legend"><span><i class="g"></i>Голы</span><span><i class="a"></i>Ассисты</span></div>`;
}
function seasonHistoryRows(){
  const hist = (S.player.stats.history || []).slice().reverse();
  if (!hist.length) return '<div class="empty-small">Первый сезон ещё не завершён.</div>';
  return `<table class="season-table"><thead><tr><th>Сезон</th><th>Клуб</th><th>Лига</th><th>Место</th><th>И</th><th>Г</th><th>А</th><th>Оценка</th><th>Трофеи</th></tr></thead><tbody>
    ${hist.map(h=>`<tr><td>${seasonLabel(h.year)}</td><td class="s-club">${esc(h.clubName)}</td><td>${esc(h.leagueName)}</td><td>${h.position}</td><td>${h.apps}</td><td>${h.goals}</td><td>${h.assists}</td><td class="s-rating">${h.rating?h.rating.toFixed(2):'—'}</td><td>${h.trophies.length+h.awards.length}</td></tr>`).join('')}
  </tbody></table>`;
}
function renderCareer(host){
  const p = S.player;
  const c = p.stats.career;
  const avg = avgRating(c);
  host.innerHTML = `
    <div class="page-head"><div><h2>Карьера</h2><p>Полная статистика, трофеи и награды за карьеру.</p></div></div>
    ${renderPlayerHero()}
    <div class="stats-row">
      <div class="stat-box"><span>Матчи</span><b>${c.apps}</b><small>основа: ${c.starts}</small></div>
      <div class="stat-box"><span>Голы</span><b>${c.goals}</b><small>ассисты: ${c.assists}</small></div>
      <div class="stat-box"><span>Средняя оценка</span><b>${avg?avg.toFixed(2):'—'}</b><small>MOTM: ${c.motm}</small></div>
      <div class="stat-box"><span>Трофеи / награды</span><b>${p.trophies.length} / ${p.awards.length}</b><small>сборная: ${p.national.caps} матчей</small></div>
    </div>
    <section class="panel" style="margin-bottom:16px"><div class="panel-head"><h3>График карьеры</h3><span class="muted">голы · ассисты</span></div>${careerChartHTML()}</section>
    <section class="panel" style="margin-bottom:16px"><div class="panel-head"><h3>Зал славы</h3><button class="link-btn" onclick="openHallOfFame()">Подробнее →</button></div>${hallOfFameHTML()}</section>
    <div class="two-col">
      <section class="panel"><div class="panel-head"><h3>По сезонам</h3><span class="muted">${p.stats.history.length} сезонов</span></div>${seasonHistoryRows()}</section>
      <div style="display:flex;flex-direction:column;gap:14px">
        <section class="panel"><div class="panel-head"><h3>Трофеи</h3><span class="muted">${p.trophies.length}</span></div>
          ${p.trophies.length ? `<div class="trophy-grid">${p.trophies.slice().reverse().map(t=>`<div class="trophy-card"><span class="trophy-icon">${t.type==='ucl'?'🏆':t.type==='cwc'?'🌍':t.type==='intercontinental'?'🌐':(t.type==='uefa'||t.type==='uel')?'🏆':t.type==='uecl'?'🥉':t.type==='world'?'🌍':t.type==='euro'?'🇪🇺':t.type==='league'?'🥇':'🏅'}</span><b>${esc(t.name)}</b><span>${t.season}</span></div>`).join('')}</div>` : '<div class="empty-small">Трофеев пока нет.</div>'}
        </section>
        <section class="panel"><div class="panel-head"><h3>Награды</h3><span class="muted">${p.awards.length}</span></div>
          ${p.awards.length ? `<div class="award-list">${p.awards.slice().reverse().map(a=>`<div class="award-row"><span>🏅</span><b>${esc(a.name)}</b><span>${a.season}</span></div>`).join('')}</div>` : '<div class="empty-small">Наград пока нет.</div>'}
        </section>
        <section class="panel"><div class="panel-head"><h3>Карточка игрока</h3><button class="link-btn" onclick="openPlayerCardModal()">Открыть →</button></div><div style="display:grid;place-items:center">${playerCardHTML(p)}</div></section>
        <section class="panel"><div class="panel-head"><h3>Личные рекорды</h3></div>
          <div class="summary-grid">
            <div class="summary-row"><span>Голов за сезон</span><b>${(p.records||{}).seasonGoals||0}</b></div>
            <div class="summary-row"><span>Ассистов за сезон</span><b>${(p.records||{}).seasonAssists||0}</b></div>
            <div class="summary-row"><span>Лучшая средняя оценка</span><b>${(p.records||{}).seasonRating?p.records.seasonRating.toFixed(2):'—'}</b></div>
            <div class="summary-row"><span>Голов за карьеру</span><b>${(p.records||{}).careerGoals||0}</b></div>
            <div class="summary-row"><span>Ассистов за карьеру</span><b>${(p.records||{}).careerAssists||0}</b></div>
          </div>
        </section>
        <section class="panel"><div class="panel-head"><h3>Медиа</h3><span class="muted">${(p.mediaLog||[]).length}</span></div>
          ${(p.mediaLog||[]).length ? `<div class="news-list">${p.mediaLog.slice(0,8).map(m=>`<div class="news-item"><span class="news-dot"></span><div><b>${esc(m.title)}</b> — ${esc(m.choice)}<div class="news-time">${seasonLabel(m.season)}${m.text?' · '+esc(m.text):''}</div></div></div>`).join('')}</div>` : '<div class="empty-small">Интервью и пресс-конференции появятся после матчей.</div>'}
        </section>
      </div>
    </div>
    <div class="retire-card" style="margin-top:16px">
      <b>Завершение карьеры</b>
      <p>В любой момент можно повесить бутсы на гвоздь и посмотреть итоговую статистику. Действие необратимо.</p>
      <button class="btn danger" onclick="handleRetire()">Завершить карьеру</button>
    </div>`;
}
function handleRetire(){
  if (!S || S.player.retired) return;
  if (!confirm('Завершить карьеру? Это действие нельзя отменить.')) return;
  retireCareer();
  renderRetirement();
}
function retirePlayer(){ handleRetire(); }

/* ============================================================
   RETIREMENT
   ============================================================ */
function renderRetirement(){
  if (!S) return;
  const coachEl = document.getElementById('coach-career');
  if (coachEl) coachEl.classList.add('hidden');
  let el = document.getElementById('retirement');
  if (!el){
    el = document.createElement('div');
    el.id = 'retirement';
    el.className = 'retire-screen';
    document.body.appendChild(el);
  }
  const p = S.player;
  const c = p.stats.career;
  const avg = avgRating(c);
  const hist = p.stats.history || [];
  const years = hist.length
    ? (hist.length === 1 ? seasonLabel(hist[0].year) : `${seasonLabel(hist[0].year)}–${seasonLabel(hist[hist.length-1].year)}`)
    : (S.season ? seasonLabel(S.season.year) : '');
  const clubs = Array.from(new Set(hist.map(h => h.clubName).filter(Boolean))).join(', ') || (currentClub() ? currentClub().name : '—');
  el.innerHTML = `<div class="retire-inner">
    <div class="retire-head">
      <div style="width:96px;height:96px;margin:0 auto 14px;border-radius:22px;overflow:hidden;border:2px solid rgba(255,255,255,.18);box-shadow:0 14px 34px rgba(0,0,0,.4)">${avatarSVG(p)}</div>
      <div class="kicker">карьера завершена</div>
      <h1>${esc(playerFullName(p))}</h1>
      <p>${years} · ${esc(clubs)}</p>
    </div>
    <div class="legacy-score"><b>${legacyScore()}</b><span>legacy score</span></div>
    <div class="retire-stats">
      <div class="retire-stat"><b>${c.apps}</b><span>матчей</span></div>
      <div class="retire-stat"><b>${c.goals}</b><span>голов</span></div>
      <div class="retire-stat"><b>${c.assists}</b><span>ассистов</span></div>
      <div class="retire-stat"><b>${avg?avg.toFixed(2):'—'}</b><span>средняя оценка</span></div>
      <div class="retire-stat"><b>${p.trophies.length}</b><span>трофеев</span></div>
      <div class="retire-stat"><b>${p.awards.length}</b><span>наград</span></div>
      <div class="retire-stat"><b>${p.national.caps}</b><span>матчей сборной</span></div>
      <div class="retire-stat"><b>${fmtShort(totalFollowers(p))}</b><span>подписчиков</span></div>
    </div>
    <div class="two-col">
      <section class="panel"><div class="panel-head"><h3>Трофеи</h3><span class="muted">${p.trophies.length}</span></div>
        ${p.trophies.length ? `<div class="trophy-grid">${p.trophies.map(t=>`<div class="trophy-card"><span class="trophy-icon">${t.type==='ucl'?'🏆':t.type==='cwc'?'🌍':t.type==='intercontinental'?'🌐':(t.type==='uefa'||t.type==='uel')?'🏆':t.type==='uecl'?'🥉':t.type==='world'?'🌍':t.type==='euro'?'🇪🇺':t.type==='league'?'🥇':'🏅'}</span><b>${esc(t.name)}</b><span>${t.season}</span></div>`).join('')}</div>` : '<div class="empty-small">Без трофеев, но с опытом.</div>'}
      </section>
      <section class="panel"><div class="panel-head"><h3>Награды</h3><span class="muted">${p.awards.length}</span></div>
        ${p.awards.length ? `<div class="award-list">${p.awards.map(a=>`<div class="award-row"><span>🏅</span><b>${esc(a.name)}</b><span>${a.season}</span></div>`).join('')}</div>` : '<div class="empty-small">Индивидуальных наград нет.</div>'}
      </section>
    </div>
    <section class="panel" style="margin-top:16px"><div class="panel-head"><h3>Сезоны</h3></div>${seasonHistoryRows()}</section>
    <section class="panel" style="margin-top:16px">
      <div class="panel-head"><h3>Зал славы</h3><span class="muted">${legacyScore() >= 80 ? 'легенда' : 'кандидат'}</span></div>
      ${legacyScore() >= 80
        ? '<div class="event-item good"><b>🏛️ Ты вошёл в Зал славы футбола!</b><div>Твои трофеи, награды и рекорды останутся в истории.</div></div>'
        : '<div class="empty-small">Пока недостаточно достижений для Зала славы. Нужно больше трофеев, наград и рекордов.</div>'}
    </section>
    <section class="panel" style="margin-top:16px">
      <div class="panel-head"><h3>Жизнь после футбола</h3></div>
      ${p.postCareer
        ? `<div class="event-item good"><b>${p.postCareer.icon} ${esc(p.postCareer.title)}</b><div>${esc(p.postCareer.desc)}${p.postCareer.clubName ? ' Клуб: ' + esc(p.postCareer.clubName) + '.' : ''}</div></div>
          <div class="summary-grid" style="margin-top:10px">
            <div class="summary-row"><span>Сезонов после карьеры</span><b>${(p.postCareer.seasons||[]).length}</b></div>
            <div class="summary-row"><span>Доход</span><b>${fmtMoney(p.postCareer.income||0)}</b></div>
            <div class="summary-row"><span>Трофеи</span><b>${p.postCareer.trophies||0}</b></div>
            <div class="summary-row"><span>Репутация</span><b>+${p.postCareer.reputation||0}</b></div>
          </div>
          ${p.postCareer.role === 'coach' && !S.coach
            ? `<button class="btn gold" style="margin-top:12px" onclick="openCoachClubChoice()">Выбрать клуб и начать тренерскую карьеру →</button>`
            : `<button class="btn gold" style="margin-top:12px" onclick="simulatePostCareerUI()">Прожить сезон →</button>`}
          ${(p.postCareer.seasons||[]).length ? `<div class="news-list" style="margin-top:12px">${p.postCareer.seasons.slice(-6).reverse().map(s=>`<div class="news-item"><span class="news-dot"></span><div>${esc(s.line)}<div class="news-time">+${fmtMoney(s.income)}</div></div></div>`).join('')}</div>` : ''}`
        : `<div class="pick-grid">${Object.entries(POST_CAREER).map(([id,o])=>`<button class="pick-card" onclick="selectPostCareer('${id}')"><span>${o.icon}</span><b>${esc(o.title)}</b><small>${esc(o.desc)}</small></button>`).join('')}</div>`}
    </section>
    <div style="display:flex;gap:8px;justify-content:center;margin:24px 0 10px;flex-wrap:wrap">
      <button class="btn" onclick="openCoachClubChoice()">🎓 Стать тренером</button>
      <button class="btn gold" onclick="newCareer()">Начать новую карьеру</button>
    </div>
  </div>`;
  el.classList.remove('hidden');
  $('#game').classList.add('hidden');
  $('#setup').style.display = 'none';
  $('#offers').classList.add('hidden');
  closeModal();
  window.scrollTo({top:0, behavior:'smooth'});
}
function selectPostCareer(role){
  if (role === 'coach'){ openCoachClubChoice(); return; }
  const res = choosePostCareer(role);
  toast(res.msg, res.ok ? 'good' : 'bad');
  renderRetirement();
}
function simulatePostCareerUI(){
  const res = simulatePostCareerSeason();
  toast(res.msg, res.ok ? 'good' : 'bad');
  renderRetirement();
}

/* ============================================================
   COACH CAREER UI
   ============================================================ */
function openCoachClubChoice(){
  const pool = coachClubCandidates();
  if (!pool.length){ toast('Нет доступных клубов', 'bad'); return; }
  const picks = pool.length <= 6 ? pool : [...pool.slice(0, 3), ...pool.slice(-3)];
  openModal(`<div class="modal-head"><div><div class="kicker">Тренерская карьера</div><h3>Выбери первый клуб</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <p class="muted small" style="margin-bottom:10px;line-height:1.55">Начни в клубе с невысоким престижем. Результаты, тактика и трансферные предложения зависят от твоей работы.</p>
    <div class="market-list">${picks.map(c => `<div class="market-row">
      ${clubBadge(c,30)}
      <div class="market-club"><b>${esc(c.name)}</b><span>${esc(c.leagueName)} · ${'★'.repeat(clamp(Math.round(c.prestige/20),1,5))}</span></div>
      <div class="market-interest"><span>престиж</span><b>${c.prestige}</b></div>
      <div class="market-action"><button class="btn small" onclick="startCoachCareerUI('${c.id}')">Возглавить</button></div>
    </div>`).join('')}</div>`);
}
function startCoachCareerUI(clubId){
  const res = startCoachCareer(clubId);
  if (!res.ok){ toast(res.msg, 'bad'); return; }
  closeModal();
  renderCoachCareer();
  toast(`Ты — главный тренер ${res.club.name}!`, 'good');
}
function coachPosition(){
  if (!S || !S.coach) return 0;
  const table = sortedTable({table:S.coach.league.table});
  return Math.max(1, table.findIndex(r => r.clubId === S.coach.clubId) + 1);
}
function coachTableHTML(){
  const c = S.coach;
  const table = sortedTable({table:c.league.table});
  const rows = table.map((r,i) => `<tr class="${r.clubId===c.clubId?'me':''}"><td>${i+1}</td><td class="club">${esc(r.club.name)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td><td class="pts">${r.pts}</td></tr>`).join('');
  return `<div class="coach-table-wrap"><table class="coach-table"><thead><tr><th>#</th><th class="club">Клуб</th><th>И</th><th>В</th><th>Н</th><th>П</th><th>ГЗ</th><th>ГП</th><th>О</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function coachResultsHTML(){
  const c = S.coach;
  const list = c.league.results.slice(-8).reverse();
  if (!list.length) return '<div class="empty-small">Матчей пока нет.</div>';
  return `<div class="coach-results">${list.map(r => {
    const home = CLUB_BY_ID[r.home], away = CLUB_BY_ID[r.away];
    const me = r.home === c.clubId || r.away === c.clubId;
    return `<div class="coach-result-row" style="${me?'border-color:rgba(201,247,90,.2)':''}"><span>${r.round}. ${esc(home.name)} — ${esc(away.name)}</span><b class="score">${r.hg}:${r.ag}</b></div>`;
  }).join('')}</div>`;
}
function coachHistoryHTML(){
  const c = S.coach;
  if (!c.history.length) return '<div class="empty-small">История пуста.</div>';
  return `<div class="coach-history">${c.history.slice().reverse().slice(0,6).map(h => `<div class="line"><span>${h.year} · ${esc(h.clubName)}</span><b>${h.position}-е · ${h.pts} очк.</b></div>`).join('')}</div>`;
}
function coachSeasonEndHTML(){
  const c = S.coach;
  const pos = c.season.position || coachPosition();
  const offers = c.offers || [];
  return `<section class="panel" style="margin-bottom:10px">
    <div class="panel-head"><h3>Итоги сезона</h3><span class="muted">${c.year}/${String(c.year+1).slice(2)}</span></div>
    <div class="coach-season-end">
      <b>${pos}-е место</b> · ${c.season.wins}В ${c.season.draws}Н ${c.season.losses}П · ${c.season.gf}:${c.season.ga} · ${c.season.pts} очков
      ${c.fired ? '<div class="neg" style="margin-top:4px">Контракт расторгнут. Нужен новый клуб.</div>' : ''}
    </div>
    ${!c.fired ? `<button class="btn ghost wide" style="margin-bottom:6px" onclick="coachNextSeasonUI('${c.clubId}')">Остаться в клубе и начать новый сезон</button>` : ''}
    <div class="coach-offers">${offers.length ? offers.map(o => `<div class="coach-offer"><div><b>${esc(o.name)}</b><span>${esc(o.league)} · ★ ${o.prestige}</span></div><button class="btn small" onclick="coachNextSeasonUI('${o.clubId}')">Возглавить</button></div>`).join('') : '<div class="empty-small">Предложений от клубов нет.</div>'}</div>
  </section>`;
}
function renderCoachCareer(){
  if (!S || !S.coach) return;
  let el = document.getElementById('coach-career');
  if (!el){
    el = document.createElement('div');
    el.id = 'coach-career';
    document.body.appendChild(el);
  }
  const c = S.coach, club = CLUB_BY_ID[c.clubId], L = c.league;
  const next = coachNextFixture();
  const pos = c.season.finished ? (c.season.position || coachPosition()) : coachPosition();
  const tacticBtns = Object.entries(COACH_TACTICS).map(([id,t]) => `<button class="coach-tactic ${c.tactics===id?'active':''}" onclick="coachTacticUI('${id}')">${esc(t.name)}</button>`).join('');
  const last = c.lastResult ? `<div class="coach-last">Последний матч: <b>${esc(CLUB_BY_ID[c.lastResult.home].name)} ${c.lastResult.hg}:${c.lastResult.ag} ${esc(CLUB_BY_ID[c.lastResult.away].name)}</b></div>` : '';
  const nextBlock = next ? `<div class="coach-next">
      <div class="kicker">Следующий матч · тур ${next.round} из ${next.total}</div>
      <div class="cn-teams">${esc(CLUB_BY_ID[next.home].name)} — ${esc(CLUB_BY_ID[next.away].name)}</div>
      <div class="cn-meta">${next.coachHome ? 'Домашний матч' : 'Выездной матч'} · ${esc(COACH_TACTICS[c.tactics].hint)}</div>
      <div class="coach-actions"><button class="btn" onclick="coachPlayUI()">Играть матч</button><button class="btn ghost" onclick="coachPlayUI()">Симулировать</button></div>
      ${last}
    </div>` : `<div class="coach-next"><div class="kicker">Сезон</div><div class="cn-teams">${c.season.finished ? 'Сезон завершён' : 'Матчей нет'}</div><div class="cn-meta">${c.season.finished ? 'Подведи итоги и выбери следующий клуб.' : 'Ожидание календаря.'}</div>${last}</div>`;
  el.className = 'retire-screen coach-screen';
  el.innerHTML = `<div class="retire-inner">
    <div class="coach-top">
      <div><div class="kicker">Тренерская карьера</div><h1>${esc(c.name)}</h1><p>${esc(club.name)} · ${esc(club.leagueName)} · сезон ${c.year}/${String(c.year+1).slice(2)}</p></div>
      <div class="coach-rep"><span>Репутация</span><b>${c.reputation}</b></div>
    </div>
    <div class="coach-hero">
      ${clubBadge(club,46)}
      <div class="coach-hero-info"><b>${esc(club.name)}</b><span>${pos}-е место · ${c.season.pts} очков · ${c.trophies||0} трофеев</span></div>
      <div class="coach-tactics">${tacticBtns}</div>
    </div>
    <div class="stats-row">
      <div class="stat-box"><span>Матчи</span><b>${c.season.matches}</b><small>${c.season.wins}В ${c.season.draws}Н ${c.season.losses}П</small></div>
      <div class="stat-box"><span>Голы</span><b>${c.season.gf}:${c.season.ga}</b><small>забито / пропущено</small></div>
      <div class="stat-box"><span>Очки</span><b>${c.season.pts}</b><small>в чемпионате</small></div>
      <div class="stat-box"><span>Позиция</span><b>${pos}</b><small>из ${L.ids.length}</small></div>
    </div>
    ${c.seasonEnded ? coachSeasonEndHTML() : `<div class="coach-grid">${nextBlock}<section class="panel"><div class="panel-head"><h3>Результаты</h3></div>${coachResultsHTML()}</section></div>`}
    <div class="two-col">
      <section class="panel"><div class="panel-head"><h3>Таблица</h3><span class="muted">${esc(L.name)}</span></div>${coachTableHTML()}</section>
      <section class="panel"><div class="panel-head"><h3>История</h3></div>${coachHistoryHTML()}</section>
    </div>
    <div class="coach-footer"><button class="btn ghost" onclick="coachRetireUI()">Завершить тренерскую карьеру</button></div>
  </div>`;
  el.classList.remove('hidden');
  $('#setup').style.display = 'none';
  $('#game').classList.add('hidden');
  $('#offers').classList.add('hidden');
  const ret = document.getElementById('retirement'); if (ret) ret.classList.add('hidden');
  closeModal();
  window.scrollTo({top:0, behavior:'smooth'});
}
function coachTacticUI(tactic){
  coachSetTactic(tactic);
  renderCoachCareer();
}
function coachPlayUI(){
  if (!S || !S.coach || S.coach.season.finished) return;
  const res = coachPlayRound();
  renderCoachCareer();
  if (res) showCoachResultModal(res);
}
function showCoachResultModal(res){
  const home = CLUB_BY_ID[res.home], away = CLUB_BY_ID[res.away];
  const my = res.coachHome ? res.hg : res.ag;
  const opp = res.coachHome ? res.ag : res.hg;
  openModal(`<div class="modal-head"><div><div class="kicker">Матч завершён</div><h3>${esc(home.name)} ${res.hg}:${res.ag} ${esc(away.name)}</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div class="summary-grid">
      <div class="summary-row"><span>Результат</span><b class="${my>opp?'pos':my<opp?'neg':''}">${my>opp?'победа':my<opp?'поражение':'ничья'}</b></div>
      <div class="summary-row"><span>Голы</span><b>${res.hg}:${res.ag}</b></div>
      <div class="summary-row"><span>Тур</span><b>${res.round}</b></div>
    </div>
    <button class="btn wide" style="margin-top:10px" onclick="closeModal()">Продолжить</button>`);
}
function coachNextSeasonUI(clubId){
  coachNextSeason(clubId);
  renderCoachCareer();
  toast('Новый сезон начался.', 'good');
}
function coachRetireUI(){
  if (!confirm('Завершить тренерскую карьеру?')) return;
  coachRetireCareer();
  renderRetirement();
}
function newCareer(){
  if (!confirm('Начать новую карьеру? Текущая будет удалена.')) return;
  hardReset();
  location.reload();
}

/* ============================================================
   WEEK / SEASON MODALS
   ============================================================ */
function handleAdvance(){
  if (!S || S.player.retired) return;
  if (S.season.phase === 'offseason'){ handleStartSeason(); return; }
  const res = advanceWeek();
  if (res.retired){ renderRetirement(); return; }
  if (res.offseason){ handleStartSeason(); return; }
  render();
  if (res.summary) showWeeklySummary(res.summary, res.seasonSummary);
}
function handleBecomeFreeAgent(){
  if (!confirm('Расторгнуть контракт и стать свободным агентом? Клуб покинет тебя без компенсации.')) return;
  const res = becomeFreeAgent();
  toast(res.msg, res.ok ? 'good' : 'bad');
  if (res.ok) render();
}
function openFreeAgentModal(){
  const p = S.player;
  const offers = p.freeAgentOffers || [];
  openModal(`<div class="modal-head"><div><div class="kicker">Свободный агент</div><h3>Выбери новый клуб</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    ${offers.length ? `<div class="news-list">${offers.map((o,i)=>`<div class="sponsor-card"><span class="sponsor-logo" style="font-size:9px">${clubBadge(o.club,38)}</span><div class="sponsor-info"><b>${esc(o.club.name)}</b><span>${esc(o.club.leagueName)} · ${fmtMoney(o.wage)}/нед · ${o.roleLabel} · ${o.years} г.</span></div><button class="btn small" onclick="signFreeAgentUI(${i})">Подписать</button></div>`).join('')}</div>` : '<div class="empty-small">Предложений пока нет. Попроси агента найти варианты.</div>'}
    <div class="cost-card" style="margin-top:12px">Подписание свободного агента не требует трансферной суммы. Зарплата и роль зависят от клуба.</div>`);
}
function signFreeAgentUI(index){
  const res = signFreeAgent(index);
  toast(res.msg, res.ok ? 'good' : 'bad');
  if (res.ok){ closeModal(); view='hub'; render(); }
}
function handleStartSeason(){
  if (!S || S.season.phase !== 'offseason') return;
  if (S.player.freeAgent){ openFreeAgentModal(); return; }
  if (S.season.nationalTournament && S.season.nationalTournament.stage !== 'done'){
    toast('Сначала заверши турнир сборной', 'bad');
    view = 'national'; render();
    return;
  }
  const offers = (S.season.offers || []).length;
  openModal(`
    <div class="modal-head"><div><div class="kicker">новый сезон ${seasonLabel(S.season.year + 1)}</div><h3>С чего начнём?</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <p class="muted small" style="margin-bottom:14px;line-height:1.55">Выбери точку старта сезона. Предсезонка даёт время на тренировки и набор формы, но первые официальные матчи начнутся позже.</p>
    <div class="pick-grid">
      <button class="pick-card" onclick="doStartSeason('preseason')"><span>🏕️</span><b>С предсезонки</b><small>4 недели подготовки: тренировки, восстановление, набор формы. Затем первый тур.</small></button>
      <button class="pick-card" onclick="doStartSeason('league')"><span>⚽</span><b>С первого тура</b><small>Пропустить предсезонку и сразу выйти на официальный матч.</small></button>
    </div>
    ${offers ? `<div class="cost-card" style="margin-top:14px">Непринятых трансферных предложений: <b>${offers}</b>. При старте сезона они будут потеряны.</div>` : ''}
    <button class="btn ghost wide" style="margin-top:12px" onclick="closeModal()">Отмена</button>`);
}
function doStartSeason(mode){
  if (!S || S.season.phase !== 'offseason') return;
  if ((S.season.offers || []).length && !confirm('Непринятые трансферные предложения будут потеряны. Начать новый сезон?')) return;
  closeModal();
  const res = startNewSeason(mode);
  if (!res.ok){
    toast(res.msg || 'Не удалось начать сезон','bad');
    if (res.retired) renderRetirement();
    return;
  }
  view = 'hub';
  render();
  toast(mode === 'league' ? `Сезон ${seasonLabel(S.season.year)} начат с первого тура` : `Сезон ${seasonLabel(S.season.year)} начался с предсезонки`, 'good');
}
function trainingSummary(tr){
  if (!tr) return 'Тренировка не проводилась.';
  if (tr.type === 'sessions'){
    const parts = (tr.sessions || []).map(s => {
      if (s.focus === 'rest') return 'Отдых';
      if (s.focus === 'tactics') return 'Тактика +форма';
      if (s.focus === 'agent') return 'Агент: слухи';
      if (s.focus === 'life') return 'Личная жизнь';
      if (s.focus === 'team') return 'Собрание команды';
      return `${s.name} +${(s.gain || 0).toFixed(2)}`;
    });
    return `Тренировки: ${parts.join(' · ')}${tr.injured ? ' · травма!' : ''}`;
  }
  if (tr.type === 'attribute'){
    const a = ATTR_MAP[tr.attr];
    return `Тренировка: ${a ? a.name : tr.attr} +${(tr.gain||0).toFixed(2)}${tr.injured ? ' · травма!' : ''}`;
  }
  if (tr.type === 'rest') return 'Отдых: восстановление и мораль.';
  if (tr.type === 'tactics') return 'Тактика: форма и доверие тренера выросли.';
  if (tr.type === 'recovery') return tr.healed ? 'Восстановление завершено.' : `Лечение: осталось ${S.player.injury ? S.player.injury.weeks : 0} нед.`;
  return 'Тренировка завершена.';
}
function mediaEventHTML(event){
  if (!event) return '';
  return `<section class="panel media-event">
    <div class="panel-head"><h3>${esc(event.title)}</h3><span class="muted">${esc(event.source || 'СМИ')}</span></div>
    <p class="media-text">${esc(event.text)}</p>
    <div class="media-options">
      ${event.options.map((o,i)=>`<button class="media-option" onclick="resolveMediaEvent(${i})"><b>${esc(o.label)}</b>${o.reply?`<span>${esc(o.reply)}</span>`:''}</button>`).join('')}
    </div>
  </section>`;
}
function showWeeklySummary(summary, seasonSummary){
  pendingSeasonSummary = seasonSummary || null;
  window._weeklyDetails = (summary.matches || []).filter(m => m && m.detail).map(m => m.detail);
  window._weeklySummaryData = summary;
  window._weeklySummaryOpen = true;
  const matches = (summary.matches||[]).filter(Boolean).map(m => {
    if (m.played){
      if (m.detail && m.detail.viewed === false){
        return `<div class="summary-row"><span>${compLabel(m.comp)} · ${esc(m.opponent)} ${m.comp==='national'?'':(m.home?'(д)':'(г)')}</span><b class="muted">результат скрыт</b></div>
          <div class="muted small" style="padding:0 2px 8px">Нажми «Смотреть матч» ниже, чтобы увидеть счёт и события.</div>`;
      }
      return `<div class="summary-row"><span>${compLabel(m.comp)} · ${esc(m.opponent)} ${m.comp==='national'?'':(m.home?'(д)':'(г)')}</span><b>${m.gf}:${m.ga} · ${m.rating?m.rating.toFixed(1):'—'}</b></div>
        <div class="muted small" style="padding:0 2px 8px">${m.goals?('Голы: '+m.goals+' · '):''}${m.assists?('Ассисты: '+m.assists+' · '):''}${m.minutes} минут${m.motm?' · лучший игрок':''}</div>`;
    }
    if (m.called && !m.played) return `<div class="summary-row"><span>Сборная · ${esc(m.opponent)}</span><b>${m.gf}:${m.ga} · без минут</b></div>`;
    if (m.reserve) return `<div class="summary-row"><span>${compLabel(m.comp)} · ${esc(m.opponent)} ${m.home?'(д)':'(г)'}</span><b>${m.gf}:${m.ga} · не вышел</b></div><div class="summary-row"><span>Молодёжная команда</span><b>оценка ${m.reserve.rating.toFixed(1)}${m.reserve.goals?' · гол':''}</b></div>`;
    if (m.suspended) return `<div class="summary-row"><span>${compLabel(m.comp)} · ${esc(m.opponent)}</span><b>${m.gf}:${m.ga} · дисквалификация</b></div>`;
    return `<div class="summary-row"><span>${compLabel(m.comp)} · ${esc(m.opponent)}</span><b>${m.gf}:${m.ga} · не вышел</b></div>`;
  }).join('');
  const f = summary.finance || {};
  const ig = summary.followers ? summary.followers.instagram : 0;
  const tt = summary.followers ? summary.followers.tiktok : 0;
  const yt = summary.followers ? summary.followers.youtube : 0;
  const tg = summary.followers ? summary.followers.telegram : 0;
  const tpGained = (summary.matches || []).reduce((a,m) => a + ((m && m.trainingPoints) || 0), 0);
  openModal(`
    <div class="modal-head"><div><div class="kicker">${esc(summary.date||'')}</div><h3>Итоги недели</h3></div><button class="icon-btn" onclick="weeklyContinue()">✕</button></div>
    <div class="summary-grid">
      <div class="summary-row"><span>Тренировка</span><b>${esc(trainingSummary(summary.training))}</b></div>
      ${tpGained ? `<div class="summary-row"><span>Очки тренировок за матчи</span><b class="pos">+${tpGained} TP</b></div>` : ''}
      ${matches || '<div class="summary-row"><span>Матчи</span><b>на этой неделе не было</b></div>'}
      ${f.change!==undefined?`<div class="summary-row"><span>Финансы за неделю</span><b class="${f.change>=0?'pos':'neg'}">${f.change>=0?'+':''}${fmtMoney(f.change)}</b></div>`:''}
      ${f.net!==undefined?`<div class="summary-row"><span>Зарплата и бонусы</span><b>+${fmtMoney(f.net+f.sponsors)}</b></div>`:''}
      ${ig||tt||yt||tg?`<div class="summary-row"><span>Новые подписчики</span><b>+${fmt(ig+tt+yt+tg)}</b></div>`:''}
      ${summary.offersAdded?`<div class="summary-row"><span>Трансферные предложения</span><b>+${summary.offersAdded}</b></div>`:''}
    </div>
    ${S.season.mediaEvent ? mediaEventHTML(S.season.mediaEvent) : ''}
    ${(summary.events||[]).length?`<div class="event-list">${summary.events.map(e=>`<div class="event-item ${e.kind}"><span>${esc(e.text)}</span></div>`).join('')}</div>`:''}
    ${window._weeklyDetails.length?`<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">${window._weeklyDetails.map((d,i)=>`<button class="btn small ghost" onclick="openWeeklyMatch(${i})">▶ ${compLabel(d.comp)} · ${esc(shortDate(d.date))} · ${esc(d.playerSide==='home'?d.awayName:d.homeName)}</button>`).join('')}</div>`:''}
    <button class="btn wide" onclick="weeklyContinue()">Продолжить</button>`);
}
function weeklyContinue(){
  closeModal();
  if (pendingSeasonSummary){
    const sm = pendingSeasonSummary;
    pendingSeasonSummary = null;
    showSeasonSummary(sm);
  } else if (S.player.retired){
    renderRetirement();
  } else {
    render();
  }
}
function showSeasonSummary(sm){
  if (!sm){ render(); return; }
  const wins = sm.awards || [];
  const nt = sm.national;
  openModal(`
    <div class="modal-head"><div><div class="kicker">сезон ${esc(sm.seasonLabel||seasonLabel(sm.year))}</div><h3>Итоги сезона</h3></div><button class="icon-btn" onclick="seasonContinue()">✕</button></div>
    <div class="result-big"><b>${sm.position}</b><span>место в лиге</span></div>
    <div class="summary-grid">
      <div class="summary-row"><span>Клуб</span><b>${esc(sm.club)}</b></div>
      <div class="summary-row"><span>Матчи / голы / ассисты</span><b>${sm.stats.apps} / ${sm.stats.goals} / ${sm.stats.assists}</b></div>
      <div class="summary-row"><span>Средняя оценка</span><b>${sm.stats.ratingCount? (sm.stats.ratingSum/sm.stats.ratingCount).toFixed(2):'—'}</b></div>
      <div class="summary-row"><span>Чемпион лиги</span><b>${esc(sm.champion)}</b></div>
      <div class="summary-row"><span>Кубок</span><b>${esc(sm.cupWinner)}</b></div>
      <div class="summary-row"><span>Лига чемпионов</span><b>${esc(sm.uclWinner)}</b></div>
      ${sm.cwcWinner && sm.cwcWinner !== '—' ? `<div class="summary-row"><span>Клубный ЧМ</span><b>${esc(sm.cwcWinner)}</b></div>` : ''}
      ${sm.uelWinner && sm.uelWinner !== '—' ? `<div class="summary-row"><span>Лига Европы</span><b>${esc(sm.uelWinner)}</b></div>` : ''}
      ${sm.ueclWinner && sm.ueclWinner !== '—' ? `<div class="summary-row"><span>Лига конференций</span><b>${esc(sm.ueclWinner)}</b></div>` : ''}
      ${sm.intercontinental && !sm.intercontinental.skipped ? `<div class="summary-row"><span>Межконтинентальный кубок</span><b>${esc(sm.intercontinental.opponent)} · ${sm.intercontinental.gf}:${sm.intercontinental.ga}</b></div>` : ''}
      ${nt?`<div class="summary-row"><span>${esc(nt.title)}</span><b>${esc(nt.winner)}${nt.playerTrophy?' · твой титул':''}</b></div>`:''}
    </div>
    ${sm.trophies.length?`<div class="event-list">${sm.trophies.map(t=>`<div class="event-item good"><b>🏆 ${esc(t.name)}</b></div>`).join('')}</div>`:''}
    ${wins.length?`<div class="panel-head"><h3>Награды сезона</h3></div><div class="award-list">${wins.map(a=>`<div class="award-row"><span>🏅</span><b>${esc(a)}</b></div>`).join('')}</div>`:''}
    ${(sm.records||[]).length?`<div class="panel-head" style="margin-top:14px"><h3>Личные рекорды</h3></div><div class="event-list">${sm.records.map(r=>`<div class="event-item good"><b>📈 ${esc(r)}</b></div>`).join('')}</div>`:''}
    <button class="btn wide" style="margin-top:16px" onclick="seasonContinue()">В межсезонье →</button>`);
}
function seasonContinue(){
  closeModal();
  if (S.player.retired) renderRetirement();
  else { view = 'hub'; render(); }
}

/* ============================================================
   MATCH CENTER
   ============================================================ */
function currentWeekHasClubMatch(){
  if (!S || !S.season || S.season.phase !== 'season') return false;
  const cal = S.season.calendar[S.season.weekIndex];
  if (!cal) return false;
  if (cal.type === 'league') return true;
  if (cal.type === 'preseason') return !!(S.season.tour && S.season.tour.matches.some(m => m.week === S.season.weekIndex && !m.result));
  if (cal.type === 'uclFinal') return !!(S.season.ucl && S.season.ucl.stage === 'final' && S.season.ucl.playerClubId);
  if (cal.type === 'cwc') return !!(S.season.cwc && !S.season.cwc.winner && tournamentPairForPlayer(S.season.cwc));
  if (cal.type === 'intercontinental') return !!(S.season.ucl && S.season.ucl.winner === S.player.clubId);
  return false;
}
function handlePlayMatch(){
  if (!S || S.player.retired) return;
  if (S.season.phase === 'offseason'){ handleStartSeason(); return; }
  if (!currentWeekHasClubMatch()){ toast('На этой неделе нет клубного матча','bad'); return; }
  const res = advanceWeek();
  if (res.retired){ renderRetirement(); return; }
  render();
  if (!res.summary) return;
  const details = (res.summary.matches || []).filter(m => m && m.detail);
  if (details.length){
    // Сначала показываем матч, а итоги недели (со счётом) — только после просмотра.
    pendingWeeklySummary = res.summary;
    pendingWeekSeasonSummary = res.seasonSummary || null;
    openMatchViewer(details[0].detail);
  } else {
    showWeeklySummary(res.summary, res.seasonSummary);
    toast('Матч завершён — подробности в итогах недели','info');
  }
}
function openWeeklyMatch(i){
  const d = (window._weeklyDetails || [])[i];
  if (!d){ toast('Детали матча недоступны','bad'); return; }
  openMatchViewer(d);
}
function openNationalDetail(idx){
  const latest = (S.season.summary && S.season.summary.national) || S.season.tournament;
  const d = latest && latest.details ? latest.details[idx] : null;
  if (!d){ toast('Детали матча недоступны', 'bad'); return; }
  openMatchViewer(d);
}
function openLogMatch(idx){
  const m = (S.player.matches || [])[idx];
  if (!m || !m.detail){ toast('Детали этого матча недоступны','bad'); return; }
  openMatchViewer(m.detail);
}
function matchEventIcon(type){
  return {goal:'⚽', yellow:'🟨', red:'🟥', sub:'🔁', injury:'🚑'}[type] || '•';
}
function openMatchViewer(detail){
  if (!detail) return;
  detail.viewed = true;
  saveGame();
  let el = document.getElementById('matchview');
  if (!el){
    el = document.createElement('div');
    el.id = 'matchview';
    el.className = 'matchview hidden';
    document.body.appendChild(el);
  }
  if (viewerState.timer){ clearInterval(viewerState.timer); viewerState.timer = null; }
  stopBallAnimation();
  viewerState = {detail, minute:0, playing:true, speed:1, timer:null, anim:null, ball:null};
  const homeFake = {id:detail.homeName, name:detail.homeName};
  const awayFake = {id:detail.awayName, name:detail.awayName};
  const homePoss = detail.stats && detail.stats.home ? detail.stats.home.possession : 50;
  const awayPoss = 100 - homePoss;
  el.innerHTML = `
    <div class="matchview-backdrop" onclick="closeMatchViewer()"></div>
    <div class="matchview-panel">
      <div class="mv-head">
        <div><div class="kicker">${compLabel(detail.comp)} · ${esc(detail.date)}</div><h3>Матч-центр</h3></div>
        <button class="icon-btn" onclick="closeMatchViewer()">✕</button>
      </div>
      <div class="mv-scoreboard">
        <div class="mv-team ${detail.playerSide==='home'?'mine':''}">${clubBadge(homeFake,44)}<b>${esc(detail.homeName)}</b></div>
        <div class="mv-center"><div class="mv-score" id="mv-score">0 : 0</div><div class="mv-clock" id="mv-clock">0'</div></div>
        <div class="mv-team away ${detail.playerSide==='away'?'mine':''}">${clubBadge(awayFake,44)}<b>${esc(detail.awayName)}</b></div>
      </div>
      ${detail.form ? `<div class="mv-form"><span>${esc(detail.homeName)}: <b>${esc(detail.form.home.text)}</b></span><span class="mv-form-label">форма</span><span>${esc(detail.awayName)}: <b>${esc(detail.form.away.text)}</b></span></div>` : ''}
      <div class="mv-progress"><i id="mv-progress"></i></div>
      <div class="mv-pitch-card">
        <div class="mv-pitch-head">
          <span class="kicker">2D · движение мяча</span>
          <span class="mv-poss" id="mv-poss">${homePoss}% · ${awayPoss}%</span>
        </div>
        <canvas id="mv-pitch" class="mv-pitch" width="720" height="360"></canvas>
        <div class="mv-pitch-legend">
          <span><i class="pitch-dot home"></i>${esc(detail.homeName)}</span>
          <span><i class="pitch-dot away"></i>${esc(detail.awayName)}</span>
        </div>
      </div>
      <div class="mv-controls">
        <button class="btn small ghost" id="mv-play" onclick="toggleViewerPlay()">⏸ Пауза</button>
        <div class="mv-speed">
          <button class="chip active" onclick="setViewerSpeed(1,this)">1×</button>
          <button class="chip" onclick="setViewerSpeed(2,this)">2×</button>
          <button class="chip" onclick="setViewerSpeed(4,this)">4×</button>
        </div>
        <button class="btn small ghost" onclick="skipViewer()">К концу →</button>
      </div>
      <div class="mv-grid">
        <div class="mv-panel">
          <div class="mv-panel-title">Статистика матча</div>
          <div id="mv-stats"></div>
        </div>
        <div class="mv-panel">
          <div class="mv-panel-title">Игрок</div>
          <div id="mv-player"></div>
        </div>
      </div>
      <div class="mv-panel" style="margin-top:12px">
        <div class="mv-panel-title">События</div>
        <div class="mv-events" id="mv-events"></div>
      </div>
      <div class="mv-footer"><button class="btn" onclick="closeMatchViewer()">Закрыть</button></div>
    </div>`;
  el.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  const panel = el.querySelector('.matchview-panel');
  if (panel) panel.scrollTop = 0;
  renderMatchViewer();
  startViewerTimer();
  startBallAnimation();
}
function startViewerTimer(){
  if (viewerState.timer){ clearInterval(viewerState.timer); viewerState.timer = null; }
  if (!viewerState.detail || !viewerState.playing || viewerState.minute >= 90) return;
  // 1× — около 0,5 сек на игровую минуту, 2× и 4× быстрее
  const delay = Math.max(110, Math.round(500 / viewerState.speed));
  viewerState.timer = setInterval(() => {
    if (!viewerState.playing || !viewerState.detail) return;
    viewerState.minute++;
    if (viewerState.minute >= 90){
      viewerState.minute = 90;
      viewerState.playing = false;
      if (viewerState.timer){ clearInterval(viewerState.timer); viewerState.timer = null; }
    }
    renderMatchViewer();
  }, delay);
}
function setViewerSpeed(s, btn){
  viewerState.speed = s;
  if (btn && btn.parentElement){
    Array.from(btn.parentElement.children).forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  }
  startViewerTimer();
}
function toggleViewerPlay(){
  if (!viewerState.detail) return;
  if (viewerState.minute >= 90){
    viewerState.minute = 0;
    viewerState.playing = true;
  } else {
    viewerState.playing = !viewerState.playing;
  }
  renderMatchViewer();
  startViewerTimer();
}
function skipViewer(){
  if (!viewerState.detail) return;
  viewerState.minute = 90;
  viewerState.playing = false;
  if (viewerState.timer){ clearInterval(viewerState.timer); viewerState.timer = null; }
  renderMatchViewer();
}
function closeMatchViewer(){
  if (viewerState.timer){ clearInterval(viewerState.timer); viewerState.timer = null; }
  stopBallAnimation();
  viewerState.detail = null;
  viewerState.playing = false;
  const el = document.getElementById('matchview');
  if (el) el.classList.add('hidden');
  const modalOpen = $('#modal') && !$('#modal').classList.contains('hidden');
  document.body.style.overflow = modalOpen ? 'hidden' : '';
  // Если матч запускали кнопкой «Играть матч», итоги недели показываем после просмотра.
  if (pendingWeeklySummary){
    const summary = pendingWeeklySummary;
    const seasonSm = pendingWeekSeasonSummary;
    pendingWeeklySummary = null;
    pendingWeekSeasonSummary = null;
    showWeeklySummary(summary, seasonSm);
    return;
  }
  if (modalOpen && window._weeklySummaryOpen){
    showWeeklySummary(window._weeklySummaryData, pendingSeasonSummary);
    return;
  }
  render();
}
function stopBallAnimation(){
  if (viewerState.anim){
    cancelAnimationFrame(viewerState.anim);
    viewerState.anim = null;
  }
}
function startBallAnimation(){
  stopBallAnimation();
  const canvas = document.getElementById('mv-pitch');
  const detail = viewerState.detail;
  if (!canvas || !detail) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const homePoss = detail.stats && detail.stats.home ? detail.stats.home.possession : 50;
  const ball = {x:.5, y:.5, tx:.5, ty:.5, next:0, side:'home'};
  viewerState.ball = ball;
  let last = performance.now();
  const loop = (t) => {
    if (!viewerState.detail || !document.getElementById('matchview') || document.getElementById('matchview').classList.contains('hidden')) return;
    const dt = Math.min(60, t - last);
    last = t;
    if (t > ball.next){
      const home = Math.random() < homePoss / 100;
      ball.side = home ? 'home' : 'away';
      ball.tx = home ? .30 + Math.random() * .25 : .45 + Math.random() * .25;
      ball.ty = .16 + Math.random() * .68;
      ball.next = t + 1100 + Math.random() * 1200;
    }
    const ease = Math.min(.18, 1 - Math.pow(.0001, dt / 1000));
    ball.x += (ball.tx - ball.x) * ease;
    ball.y += (ball.ty - ball.y) * ease;
    drawPitch(ctx, canvas.width, canvas.height, homePoss, ball);
    viewerState.anim = requestAnimationFrame(loop);
  };
  viewerState.anim = requestAnimationFrame(loop);
}
function drawPitch(ctx, w, h, homePoss, ball){
  ctx.clearRect(0,0,w,h);
  const bg = ctx.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'#0b472d');
  bg.addColorStop(.55,'#083d26');
  bg.addColorStop(1,'#062d1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0,0,w,h);

  for (let i=0;i<10;i++){
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,.018)' : 'rgba(0,0,0,.02)';
    ctx.fillRect(i * w/10, 0, w/10, h);
  }

  ctx.strokeStyle = 'rgba(255,255,255,.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18,18,w-36,h-36);
  ctx.beginPath();
  ctx.moveTo(w/2,18); ctx.lineTo(w/2,h-18);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w/2,h/2,Math.min(w,h)*.13,0,Math.PI*2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w/2,h/2,3,0,Math.PI*2);
  ctx.fillStyle = 'rgba(255,255,255,.38)';
  ctx.fill();

  const boxW = w*.12, boxH = h*.34;
  ctx.strokeRect(18, h/2-boxH/2, boxW, boxH);
  ctx.strokeRect(w-18-boxW, h/2-boxH/2, boxW, boxH);
  const goalH = h*.13;
  ctx.strokeRect(18, h/2-goalH/2, w*.015, goalH);
  ctx.strokeRect(w-18-w*.015, h/2-goalH/2, w*.015, goalH);

  const homeFormation = [
    [.065,.50],
    [.20,.16],[.20,.38],[.20,.62],[.20,.84],
    [.34,.28],[.34,.50],[.34,.72],
    [.45,.20],[.45,.50],[.45,.80]
  ];
  const drawTeam = (team, color, glow) => {
    team.forEach(([x,y], i) => {
      const px = x*w, py = y*h;
      if (glow){
        ctx.beginPath();
        ctx.arc(px,py,9,0,Math.PI*2);
        ctx.fillStyle = color + '22';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(px,py,5,0,Math.PI*2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(2,12,8,.55)';
      ctx.stroke();
      if (i === 0){
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.font = '8px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GK', px, py + 17);
      }
    });
  };
  drawTeam(homeFormation, '#38bdf8', ball.side === 'home');
  drawTeam(homeFormation.map(([x,y]) => [1-x, y]), '#fbbf24', ball.side === 'away');

  const bx = ball.x*w, by = ball.y*h;
  const glow = ctx.createRadialGradient(bx,by,0,bx,by,26);
  glow.addColorStop(0,'rgba(255,255,255,.55)');
  glow.addColorStop(1,'rgba(255,255,255,0)');
  ctx.beginPath();
  ctx.arc(bx,by,26,0,Math.PI*2);
  ctx.fillStyle = glow;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx,by,5.5,0,Math.PI*2);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(2,12,8,.65)';
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,.32)';
  ctx.font = '600 9px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ДОМ', 26, 34);
  ctx.textAlign = 'right';
  ctx.fillText('ГОСТИ', w-26, 34);
}

function renderMatchViewer(){
  const detail = viewerState.detail;
  const el = document.getElementById('matchview');
  if (!detail || !el || el.classList.contains('hidden')) return;
  const minute = viewerState.minute;
  const goals = detail.events.filter(e => e.type === 'goal' && e.minute <= minute);
  const homeScore = goals.filter(e => e.team === 'home').length;
  const awayScore = goals.filter(e => e.team === 'away').length;
  const scoreEl = document.getElementById('mv-score');
  const clockEl = document.getElementById('mv-clock');
  const progEl = document.getElementById('mv-progress');
  if (scoreEl) scoreEl.textContent = `${homeScore} : ${awayScore}`;
  if (clockEl) clockEl.textContent = `${minute}'`;
  if (progEl) progEl.style.width = `${minute / 90 * 100}%`;

  const liveStat = (s) => {
    const k = clamp(minute / 90, 0, 1);
    return {
      possession: minute === 0 ? 50 : s.possession,
      shots: Math.round(s.shots * k),
      onTarget: Math.round(s.onTarget * k),
      corners: Math.round(s.corners * k),
      fouls: Math.round(s.fouls * k),
      xg: (s.xg * k).toFixed(1)
    };
  };
  const hs = liveStat(detail.stats.home);
  const as = liveStat(detail.stats.away);
  const statsEl = document.getElementById('mv-stats');
  if (statsEl){
    statsEl.innerHTML = `
      <div class="mv-stat-head"><span>${esc(detail.homeName)}</span><span>${esc(detail.awayName)}</span></div>
      <div class="mv-stat-row"><b>${hs.possession}%</b><span>Владение</span><b>${as.possession}%</b></div>
      <div class="mv-poss"><i class="home" style="width:${hs.possession}%"></i><i class="away" style="width:${as.possession}%"></i></div>
      <div class="mv-stat-row"><b>${hs.shots}</b><span>Удары</span><b>${as.shots}</b></div>
      <div class="mv-stat-row"><b>${hs.onTarget}</b><span>В створ</span><b>${as.onTarget}</b></div>
      <div class="mv-stat-row"><b>${hs.corners}</b><span>Угловые</span><b>${as.corners}</b></div>
      <div class="mv-stat-row"><b>${hs.fouls}</b><span>Фолы</span><b>${as.fouls}</b></div>
      <div class="mv-stat-row"><b>${hs.xg}</b><span>xG</span><b>${as.xg}</b></div>`;
  }

  const ps = detail.player;
  const playerEl = document.getElementById('mv-player');
  if (playerEl){
    if (!ps.played){
      playerEl.innerHTML = `<div class="mv-player-name">${esc(ps.name)}</div>
        <div class="mv-player-status">${ps.suspended ? 'Дисквалификация' : 'Не вышел на поле'}</div>
        <div class="muted small">Матч идёт, игрок остаётся на скамейке / вне заявки.</div>`;
    } else {
      const minutesPlayed = minute >= ps.onMinute ? Math.min(ps.minutes, minute - ps.onMinute + 1) : 0;
      const goalsNow = ps.goalMinutes.filter(x => x <= minute).length;
      const assistsNow = ps.assistMinutes.filter(x => x <= minute).length;
      const k = ps.minutes ? clamp(minutesPlayed / ps.minutes, 0, 1) : 0;
      const shotsNow = Math.max(goalsNow, Math.round(ps.shots * k));
      const passesNow = Math.round(ps.passes * k);
      const keyNow = Math.max(assistsNow, Math.round(ps.keyPasses * k));
      const dribblesNow = Math.round(ps.dribbles * k);
      const tacklesNow = Math.round(ps.tackles * k);
      const distanceNow = (ps.distance * k).toFixed(1);
      const savesNow = Math.round((ps.saves || 0) * k);
      let liveRating = null;
      if (minute >= 90 || minute > ps.offMinute){
        liveRating = ps.rating;
      } else if (minute >= ps.onMinute){
        liveRating = 6.0 + goalsNow * 1.05 + assistsNow * .65;
        const myGoals = detail.playerSide === 'home' ? homeScore : awayScore;
        const oppGoals = detail.playerSide === 'home' ? awayScore : homeScore;
        liveRating += myGoals > oppGoals ? .3 : myGoals < oppGoals ? -.15 : 0;
        liveRating = clamp(liveRating, 4.5, 10);
      }
      const status = minute < ps.onMinute ? 'На скамейке'
        : minute > ps.offMinute ? 'Заменён'
        : ps.injured ? 'Травма / на поле'
        : 'На поле';
      playerEl.innerHTML = `
        <div class="mv-player-head">
          <div><div class="kicker">${positionName(ps.position)}</div><div class="mv-player-name">${esc(ps.name)}</div></div>
          <div class="mv-rating">${liveRating !== null ? liveRating.toFixed(1) : '—'}</div>
        </div>
        <div class="mv-player-status">${status} · ${minutesPlayed}'</div>
        <div class="mv-pstats">
          <div class="mv-chip"><span>Голы</span><b>${goalsNow}</b></div>
          <div class="mv-chip"><span>Ассисты</span><b>${assistsNow}</b></div>
          <div class="mv-chip"><span>Удары</span><b>${shotsNow}</b></div>
          <div class="mv-chip"><span>Пас</span><b>${passesNow}</b></div>
          <div class="mv-chip"><span>Ключевые</span><b>${keyNow}</b></div>
          <div class="mv-chip"><span>Дриблинг</span><b>${dribblesNow}</b></div>
          <div class="mv-chip"><span>Отборы</span><b>${tacklesNow}</b></div>
          <div class="mv-chip"><span>Дистанция</span><b>${distanceNow} км</b></div>
          ${ps.position === 'GK' ? `<div class="mv-chip"><span>Сейвы</span><b>${savesNow}</b></div>` : ''}
        </div>`;
    }
  }

  const eventsEl = document.getElementById('mv-events');
  if (eventsEl){
    const shown = detail.events.filter(e => e.minute <= minute).slice().sort((a,b) => b.minute - a.minute);
    let html = shown.map(e => {
      const mine = e.team === detail.playerSide;
      const playerEvent = e.playerGoal || e.playerAssist;
      return `<div class="mv-event ${mine?'mine':''} ${playerEvent?'player-event':''}">
        <span class="mv-min">${e.minute}'</span>
        <span class="mv-ico">${matchEventIcon(e.type)}</span>
        <span>${esc(e.text)}</span>
      </div>`;
    }).join('');
    if (minute >= 45) html += `<div class="mv-halftime">45' Перерыв</div>`;
    if (minute >= 90) html = `<div class="mv-event final"><span class="mv-min">90'</span><span class="mv-ico">🏁</span><span>Финальный свисток: ${esc(detail.homeName)} ${homeScore}:${awayScore} ${esc(detail.awayName)}.</span></div>` + html;
    if (!html) html = '<div class="muted small">Матч начался. Событий пока нет.</div>';
    eventsEl.innerHTML = html;
  }

  const playBtn = document.getElementById('mv-play');
  if (playBtn) playBtn.textContent = minute >= 90 ? '↻ Повторить' : viewerState.playing ? '⏸ Пауза' : '▶ Играть';
}

/* ---------------- toast / modal ---------------- */
function toast(msg, type){
  const box = $('#toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type || '');
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, 3200);
}
function openModal(html){
  $('#modal-content').innerHTML = html;
  $('#modal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeModal(){
  $('#modal').classList.add('hidden');
  $('#modal-content').innerHTML = '';
  document.body.style.overflow = '';
  window._weeklySummaryOpen = false;
  window._weeklySummaryData = null;
}

/* ============================================================
   SETTINGS / SAVES / MUSIC
   ============================================================ */
function openSettings(){
  const slots = [0,1,2].map(saveSlotMeta);
  openModal(`
    <div class="modal-head"><div><div class="kicker">PRO CAREER</div><h3>Настройки</h3></div><button class="icon-btn" onclick="closeModal()">✕</button></div>
    <div class="panel-head"><h3>Сохранения</h3><span class="muted">3 слота</span></div>
    <div class="save-slots">
      ${slots.map(s => `<div class="save-slot ${s.empty ? 'empty' : ''}">
        <div class="save-slot-num">${s.slot + 1}</div>
        <div class="save-slot-info">
          <b>${s.empty ? 'Пустой слот' : esc(s.name)}</b>
          <span>${s.empty ? '—' : `${esc(s.club)} · ${seasonLabel(s.season)} · ${s.age} лет · ${s.overall} OVR`}</span>
          <small>${s.savedAt ? new Date(s.savedAt).toLocaleString('ru-RU') : ''}</small>
        </div>
        <div class="save-slot-actions">
          <button class="btn small ghost" onclick="saveToSlotUI(${s.slot})" ${S && (S.coach || !S.player.retired) ? '' : 'disabled'}>Сохранить</button>
          <button class="btn small ghost" onclick="loadFromSlotUI(${s.slot})" ${s.empty ? 'disabled' : ''}>Загрузить</button>
          <button class="btn small ghost" onclick="deleteSlotUI(${s.slot})" ${s.empty ? 'disabled' : ''}>Удалить</button>
        </div>
      </div>`).join('')}
    </div>
    <div class="cost-card" style="margin-top:12px">Основная валюта — гривна (₴). Автосохранение пишется в активный слот, вручную можно сохранить в любой из трёх.</div>`);
}
function saveToSlotUI(slot){
  if (!S){ toast('Нет активной карьеры', 'bad'); return; }
  saveGame(slot);
  toast(`Сохранено в слот ${slot + 1}`, 'good');
  openSettings();
}
function loadFromSlotUI(slot){
  if (!loadGame(slot)){ toast('Слот пуст', 'bad'); return; }
  closeModal();
  if (S.coach){ renderCoachCareer(); }
  else if (S.player.retired){ renderRetirement(); }
  else { enterGame(); view = 'hub'; render(); }
  toast(`Загружен слот ${slot + 1}`, 'good');
}
function deleteSlotUI(slot){
  if (!confirm(`Удалить сохранение в слоте ${slot + 1}?`)) return;
  deleteSaveSlot(slot);
  toast('Сохранение удалено', 'info');
  openSettings();
}

/* ============================================================
   INIT
   ============================================================ */
function init(){
  buildSetup();
  if (loadGame()){
    if (S.coach){ renderCoachCareer(); }
    else if (S.player.retired){ renderRetirement(); }
    else { enterGame(); render(); }
  } else {
    updateDraft();
  }
}
init();

