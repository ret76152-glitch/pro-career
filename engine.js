'use strict';

/* ============================================================
   PRO CAREER — career engine
   ============================================================ */

const SAVE_KEY = 'pro_career_v1';
let S = null;
let pendingPlayer = null;
let pendingOffers = [];
let pendingStartYear = 2023;

/* ---------------- stats & helpers ---------------- */
function newStats(){
  return {
    apps:0, starts:0, minutes:0, goals:0, assists:0, ratingSum:0, ratingCount:0,
    motm:0, yellow:0, red:0, cleanSheets:0,
    leagueApps:0, leagueGoals:0, leagueAssists:0,
    cupApps:0, cupGoals:0, cupAssists:0,
    uclApps:0, uclGoals:0, uclAssists:0,
    nationalApps:0, nationalGoals:0, nationalAssists:0
  };
}
function avgRating(stats){
  return stats.ratingCount ? stats.ratingSum / stats.ratingCount : 0;
}
function currentClub(){ return S && S.player ? CLUB_BY_ID[S.player.clubId] || null : null; }
function currentLeague(){
  const c = currentClub();
  return c ? LEAGUE_BY_ID[c.leagueId] : null;
}
function recalcValue(){
  const p = S.player, c = currentClub();
  const league = c ? LEAGUE_BY_ID[c.leagueId] : null;
  p.value = calcValue(p.overall, p.potential, p.age, p.reputation, c ? c.prestige : 60, league ? league.wage : 1);
  return p.value;
}
function seasonLabel(year){ return year + '/' + String(year+1).slice(2); }
function addNews(text, type){
  if (!S) return;
  if (!S.news) S.news = [];
  S.news.unshift({
    text,
    date: S.season ? S.season.dateISO : '',
    week: S.season ? S.season.weekIndex : 0,
    type: type || 'info'
  });
  if (S.news.length > 90) S.news.length = 90;
}
function moneyDelta(v){
  if (!S) return;
  S.player.money += v;
}
function addFollowers(n, split){
  if (!S || n <= 0) return;
  const f = S.player.followers;
  f.instagram = (f.instagram || 0) + Math.round(n * .38);
  f.tiktok = (f.tiktok || 0) + Math.round(n * .27);
  f.youtube = (f.youtube || 0) + Math.round(n * .22);
  f.telegram = (f.telegram || 0) + Math.round(n * .13);
}

/* ---------------- agents ---------------- */
const AGENTS = [
  {id:'family', name:'Семейный агент', fee:.03, wageBonus:0, interest:0, icon:'👨‍👩‍👦', desc:'Надёжно и по-семейному. Комиссия 3%, без бонусов к зарплате.'},
  {id:'pro', name:'Профессиональное агентство', fee:.06, wageBonus:.08, interest:8, icon:'💼', desc:'Хорошие связи и переговоры. Комиссия 6%, +8% к зарплате.'},
  {id:'super', name:'Супер-агент', fee:.1, wageBonus:.18, interest:16, icon:'🕶️', desc:'Топ-клубы на связи. Комиссия 10%, +18% к зарплате и больше интереса.'}
];
function agentById(id){ return AGENTS.find(a => a.id === id) || AGENTS[0]; }

/* ---------------- player creation ---------------- */
function generateAttributes(position){
  const w = POSITION_WEIGHTS[position] || POSITION_WEIGHTS.CM;
  const attrs = {};
  ATTRS.forEach(a => {
    let base = 40 + rnd(0,12);
    const wt = w[a.id] || 0;
    if (wt >= .15) base += rnd(6,14);
    else if (wt >= .05) base += rnd(2,7);
    if (a.id === 'goalkeeping'){
      base = position === 'GK' ? 50 + rnd(0,14) : 12 + rnd(0,10);
    }
    attrs[a.id] = clamp(Math.round(base), 10, 74);
  });
  return attrs;
}
function createPlayer(input){
  const attrs = generateAttributes(input.position);
  let overall = calcOverall(attrs, input.position);
  const weights = POSITION_WEIGHTS[input.position] || POSITION_WEIGHTS.CM;
  const weighted = ATTRS
    .filter(a => (weights[a.id] || 0) > 0 && (!a.gkOnly || input.position === 'GK'))
    .sort((a,b) => (weights[b.id] || 0) - (weights[a.id] || 0));
  let guard = 0;
  // Новый игрок стартует с 65 OVR; потолок карьеры — 99.
  while (overall < 65 && guard++ < 800 && weighted.length){
    const a = weighted[guard % weighted.length];
    if ((attrs[a.id] || 0) < 93) attrs[a.id] = Math.min(93, (attrs[a.id] || 0) + 1);
    overall = calcOverall(attrs, input.position);
  }
  // Если случайные стартовые атрибуты вышли выше — опускаем ровно до 65.
  let shrink = 0;
  while (overall > 65 && shrink++ < 800 && weighted.length){
    const a = weighted[shrink % weighted.length];
    if ((attrs[a.id] || 0) > 15) attrs[a.id] = Math.max(10, (attrs[a.id] || 0) - 1);
    overall = calcOverall(attrs, input.position);
  }
  overall = calcOverall(attrs, input.position);
  const potential = clamp(Math.round(95 + rnd(0,5)), 92, 99);
  const p = {
    firstName: input.firstName,
    lastName: input.lastName,
    age: input.age,
    country: input.country,
    position: input.position,
    number: input.number,
    appearance: input.appearance,
    attributes: attrs,
    potential,
    overall,
    form: 62,
    fatigue: 8,
    morale: 74,
    trust: 35,
    reputation: 6,
    injury: null,
    suspension: 0,
    squadStatus: 'academy',
    facilities: 5,
    clubId: null,
    wage: 0,
    contractYears: 3,
    bonuses: {goals:0, assists:0, trophies:0},
    life: {relationship:'none', partner:'', family:0, happiness:55, investments:[], charity:0, lastActionWeek:-1},
    value: 0,
    money: 3000,
    trainingPoints: 0,
    followers: {instagram: 500 + ri(0,900), tiktok: 250 + ri(0,650), youtube: 120 + ri(0,200), telegram: 80 + ri(0,150)},
    sponsors: [],
    assets: [],
    posts: {instagram: [], tiktok: [], youtube: [], telegram: []},
    lastPost: {instagram: -1, tiktok: -1, youtube: -1, telegram: -1},
    weeklyPosts: {week: -1, instagram: 0, tiktok: 0, youtube: 0, telegram: 0},
    records: {seasonGoals:0, seasonAssists:0, seasonRating:0, careerGoals:0, careerAssists:0},
    mediaLog: [],
    music: {
      subscription: {tier:'free', until:0},
      artistName: '',
      followers: 0,
      monthlyListeners: 0,
      tracks: [],
      liked: [],
      playlists: [],
      lastTrack: null
    },
    agent: 'family',
    captain: false,
    positionTraining: null,
    coachTask: null,
    lastCoachTalkWeek: -1,
    freeAgent: false,
    freeAgentOffers: [],
    postCareer: null,
    lastVacationWeek: -1,
    lifestyleScore: 0,
    transferRequested: false,
    loan: null,
    weeklyPlan: {
      training: defaultTrainingSessions(input.position)[0],
      intensity: 'normal',
      sessions: defaultTrainingSessions(input.position)
    },
    stats: {season: newStats(), career: newStats(), history: []},
    national: {caps:0, goals:0, assists:0},
    trophies: [],
    awards: [],
    matches: [],
    retired: false
  };
  p.value = calcValue(overall, potential, input.age, p.reputation, 60, 1);
  return p;
}
function generateOffers(player){
  const offers = [];
  const seen = new Set();
  const acadByName = {};
  ACADEMIES.forEach(a => { acadByName[a.clubName] = a; });
  const add = (name) => {
    if (offers.length >= 6) return;
    const club = clubByName(name);
    if (!club || seen.has(club.id)) return;
    const a = acadByName[name];
    seen.add(club.id);
    const facilities = a ? a.facilities : Math.max(6, Math.min(10, club.facilities));
    const stipend = a ? a.stipend : 600 + Math.round(club.prestige * 5);
    offers.push({
      clubId: club.id,
      club,
      kind: 'academy',
      role: 'Академия',
      academyName: a ? a.name : 'Академия',
      wage: stipend,
      years: 3,
      facilities,
      bonus: 0,
      desc: a ? a.desc : `Академия ${club.name}: путь в первую команду через молодёжную систему.`,
      expected: 'Молодёжная команда → основа',
      difficulty: a ? a.difficulty : 'Средняя',
      focus: a ? a.focus : 'Универсальное развитие'
    });
  };
  const league = COUNTRY_LEAGUE[player.country];
  if (league){
    const top = league.clubIds.map(id => CLUB_BY_ID[id]).sort((a,b) => b.prestige - a.prestige)[0];
    add(top.name);
  }
  ['Барселона','Реал Мадрид','Манчестер Сити','Аякс','Бенфика','Спортинг'].forEach(add);
  ['Ривер Плейт','Фламенго','Шахтёр Донецк','Динамо Киев','Галатасарай','Бока Хуниорс','Палмейрас','Зенит','Фенербахче','Интер Майами','Аль-Хиляль'].forEach(add);
  if (offers.length < 6){
    CLUBS.slice().sort((a,b) => b.prestige - a.prestige).slice(0,16).forEach(c => add(c.name));
  }
  return offers.slice(0,6);
}
function preparePlayer(input){
  pendingStartYear = clamp(+input.startYear || 2023, 2007, 2035);
  pendingPlayer = createPlayer(input);
  pendingOffers = generateOffers(pendingPlayer);
  return {player: pendingPlayer, offers: pendingOffers};
}
function chooseOffer(index){
  const offer = pendingOffers[index];
  if (!offer || !pendingPlayer) return false;
  startCareer(pendingPlayer, offer, pendingStartYear);
  pendingPlayer = null;
  pendingOffers = [];
  return true;
}
function startCareer(player, offer, startYear){
  player.clubId = offer.clubId;
  player.wage = offer.wage;
  player.contractYears = offer.years;
  player.squadStatus = offer.kind === 'academy' ? 'academy' : offer.role === 'Основа' ? 'starter' : 'rotation';
  player.facilities = offer.facilities;
  player.trust = offer.kind === 'academy' ? 28 : offer.role === 'Основа' ? 58 : 42;
  player.money += offer.bonus;
  S = {
    version: 2,
    player,
    season: null,
    news: [],
    transfers: [],
    sponsorOffers: [],
    rumors: [],
    retired: false,
    createdAt: Date.now()
  };
  S.player.value = calcValue(player.overall, player.potential, player.age, player.reputation, CLUB_BY_ID[player.clubId].prestige, LEAGUE_BY_ID[CLUB_BY_ID[player.clubId].leagueId].wage);
  const seasonYear = clamp(+startYear || 2023, 2007, 2035);
  initSeason(seasonYear);
  addNews(`Подписан контракт: ${CLUB_BY_ID[player.clubId].name} (${offer.kind === 'academy' ? 'академия' : offer.role}).`, 'good');
  addNews(`Сезон ${seasonLabel(seasonYear)} стартует. Впереди предсезонная подготовка.`, 'info');
  try {
    const free = [0,1,2].find(i => !localStorage.getItem(slotKey(i)));
    CURRENT_SLOT = free === undefined ? 0 : free;
  } catch(e){ CURRENT_SLOT = 0; }
  saveGame();
}

/* ---------------- season / competitions ---------------- */
function initSeason(year){
  const p = S.player;
  const club = currentClub();
  if (!club) return;
  p.stats.season = newStats();
  p.matches = p.matches || [];
  const seasonStart = weekStartISO(`${year}-07-01`);
  S.season = {
    year,
    weekIndex: 0,
    dateISO: seasonStart,
    startISO: seasonStart,
    phase: 'season',
    leagueId: club.leagueId,
    league: initLeague(club.leagueId),
    cup: initCup(club.leagueId),
    ucl: createUCL(year, club.id),
    uecl: null,
    tour: createTour(club),
    calendar: [],
    offers: [],
    cupTied: false,
    transferWindow: false,
    tournament: null,
    awards: [],
    mediaEvent: null,
    summary: null,
    finished: false,
    nationalMatches: []
  };
  S.season.calendar = buildCalendar();
  S.sponsorOffers = [];
  S.season.cwc = null;
  S.season.uefa = null;
  S.season.intercontinental = null;
  S.season.intercontinentalOpponent = null;
  const U = S.season.ucl;
  if (year % 4 === 1){
    const eu = (U && U.teams ? U.teams.slice(0, 8) : []);
    const others = CLUBS.filter(c => ['bra','arg','sau','usa'].includes(c.leagueId))
      .sort((a,b) => b.prestige - a.prestige).slice(0, 8).map(c => c.id);
    let ids = [...new Set([...eu, ...others])].slice(0, 16);
    if (p.clubId && !ids.includes(p.clubId) && currentClub() && currentClub().prestige >= 82){
      ids[ids.length - 1] = p.clubId;
    }
    CLUBS.slice().sort((a,b) => b.prestige - a.prestige).forEach(c => {
      if (ids.length < 16 && !ids.includes(c.id)) ids.push(c.id);
    });
    S.season.cwc = makeKnockoutTournament('Клубный чемпионат мира', ids, 'cwc', 'cwc');
  }
  const euroLeagues = ['eng','esp','ita','ger','fra','por','ned','tur','ukr','rus'];
  const uclSet = new Set(U && U.teams ? U.teams : []);
  const remainingEuro = CLUBS.filter(c => euroLeagues.includes(c.leagueId) && !uclSet.has(c.id))
    .sort((a,b) => b.prestige - a.prestige);
  let uelIds = remainingEuro.slice(0, 32).map(c => c.id);
  let ueclIds = remainingEuro.slice(32, 64).map(c => c.id);
  const playerClub = currentClub();
  if (playerClub && euroLeagues.includes(playerClub.leagueId) && !uclSet.has(p.clubId)){
    if (!uelIds.includes(p.clubId) && !ueclIds.includes(p.clubId)){
      if (playerClub.prestige >= 72) uelIds[uelIds.length - 1] = p.clubId;
      else ueclIds[ueclIds.length - 1] = p.clubId;
    }
  }
  S.season.uefa = makeKnockoutTournament('Лига Европы', uelIds, 'uel', 'uel');
  S.season.uefa.playerClubId = uelIds.includes(p.clubId) ? p.clubId : null;
  S.season.uecl = makeKnockoutTournament('Лига конференций', ueclIds, 'uecl', 'uecl');
  S.season.uecl.playerClubId = ueclIds.includes(p.clubId) ? p.clubId : null;
  // Трансферное окно перед сезоном: составы лиги меняются, лучшие переходы попадают в новости.
  logSeasonTransfers(year);
  const clubNow = currentClub();
  const wasCaptain = !!p.captain;
  p.captain = !!(clubNow && p.age >= 23 && p.trust >= 75 && p.reputation >= 50 && p.overall >= clubNow.prestige - 2);
  if (p.captain && !wasCaptain) addNews('Ты назначен капитаном команды!', 'good');
  generateCoachTask();
}
function buildCalendar(){
  const weeks = [];
  for (let i=0;i<4;i++) weeks.push({type:'preseason', label:'Предсезонка'});
  // Клубный чемпионат мира — раз в 4 года, перед стартом лиги.
  if (S.season && S.season.year % 4 === 1){
    for (let i=0;i<4;i++) weeks.push({type:'cwc', round:i+1, label:'Клубный ЧМ'});
  }

  const R = S.season && S.season.league ? S.season.league.fixtures.length : 30;
  const league = S.season ? LEAGUE_BY_ID[S.season.leagueId] : null;

  // 8 матчей общего этапа Лиги чемпионов, равномерно по ходу сезона
  const uclLeagueWeeks = [];
  const maxLeagueUcl = Math.max(9, Math.floor(R * 0.68));
  for (let i=0;i<8;i++){
    let r = Math.round(2 + (maxLeagueUcl - 2) * (i / 7));
    while (uclLeagueWeeks.includes(r)) r++;
    uclLeagueWeeks.push(r);
  }

  // Плей-офф ЛЧ: каждый раунд — два матча (дома/в гостях), финал отдельной неделей
  const koStages = ['playoff','playoff','r16','r16','qf','qf','sf','sf'];
  const koWeeks = {};
  koStages.forEach((stage, i) => { koWeeks[R - 8 + i] = stage; });
  const reservedWeeks = uclLeagueWeeks.concat(Object.keys(koWeeks).map(Number));

  // Кубок страны: количество раундов зависит от числа клубов лиги
  const cupCount = league ? Math.ceil(Math.log2(league.clubIds.length)) : 4;
  const cupWeeks = [];
  for (let i=0;i<cupCount;i++){
    let r = Math.round(4 + (Math.floor(R * 0.78) - 4) * (cupCount === 1 ? 1 : i / (cupCount - 1)));
    while (cupWeeks.includes(r) || reservedWeeks.includes(r)) r++;
    cupWeeks.push(r);
  }

  const intlAfter = [8,16,24,32].filter(r => r < R);

  for (let r=1;r<=R;r++){
    const w = {type:'league', round:r};
    if (uclLeagueWeeks.includes(r)) w.ucl = 'league';
    if (koWeeks[r]) w.ucl = koWeeks[r];
    if (cupWeeks.includes(r)) w.cup = true;
    weeks.push(w);
    if (intlAfter.includes(r)) weeks.push({type:'intl', label:'Сборная'});
  }
  weeks.push({type:'uclFinal', label:'Финал Лиги чемпионов'});
  weeks.push({type:'intercontinental', label:'Межконтинентальный кубок'});
  return weeks;
}
function makeFixtures(ids){
  const teams = ids.slice();
  if (teams.length % 2) teams.push(null);
  const n = teams.length;
  const rounds = [];
  for (let r=0;r<n-1;r++){
    const pairs = [];
    for (let i=0;i<n/2;i++){
      const a = teams[i], b = teams[n-1-i];
      if (a && b) pairs.push(r % 2 === 0 ? [a,b] : [b,a]);
    }
    rounds.push(pairs);
    teams.splice(1, 0, teams.pop());
  }
  return rounds.concat(rounds.map(rd => rd.map(([a,b]) => [b,a])));
}
function emptyTable(ids){
  const t = {};
  ids.forEach(id => t[id] = {p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0});
  return t;
}
function leagueFixtureRounds(leagueId){
  const league = LEAGUE_BY_ID[leagueId];
  const ids = league.clubIds.slice();
  const full = makeFixtures(ids);
  if (leagueId === 'arg'){
    // Аргентина: 28 клубов, один круг — 27 туров
    return full.slice(0, ids.length - 1);
  }
  if (leagueId === 'usa'){
    // MLS: 30 клубов, 29 туров в один круг + 5 ответных матчей = 34
    const single = full.slice(0, ids.length - 1);
    const extra = full.slice(0, 5).map(round => round.map(([a,b]) => [b,a]));
    return single.concat(extra);
  }
  return full;
}
function initLeague(leagueId){
  const league = LEAGUE_BY_ID[leagueId];
  const ids = league.clubIds.slice();
  return {
    id: leagueId,
    fixtures: leagueFixtureRounds(leagueId),
    round: 0,
    table: emptyTable(ids),
    results: [],
    scorers: {},
    assists: {}
  };
}
function initLeagueAtRound(leagueId, playedRounds){
  const L = initLeague(leagueId);
  const target = Math.min(playedRounds, L.fixtures.length);
  for (let i=0;i<target;i++) simulateLeagueRoundAbstract(L);
  L.round = target;
  return L;
}
function initCup(leagueId){
  const teams = LEAGUE_BY_ID[leagueId].clubIds.slice();
  for (let i=teams.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [teams[i],teams[j]] = [teams[j],teams[i]];
  }
  return {
    teams,
    round: 0,
    totalRounds: Math.ceil(Math.log2(teams.length)),
    ties: [],
    winner: null
  };
}
/* ---------------- secondary club tournaments ---------------- */
function makeKnockoutTournament(name, teamIds, comp, trophyType){
  const teams = teamIds.slice();
  return {
    name, comp, trophyType,
    teams,
    round: 0,
    totalRounds: Math.ceil(Math.log2(Math.max(2, teams.length))),
    ties: [],
    details: [],
    winner: null
  };
}
function simulateKnockoutRound(T, playerClubId){
  if (!T || T.winner) return [];
  const teams = T.teams.slice();
  const pairs = [];
  for (let i=0;i<teams.length;i+=2) pairs.push([teams[i], teams[i+1] || null]);
  const winners = [], playerMatches = [];
  resetFormCache();
  const dayKind = T.comp === 'cwc' ? 'cwc' : T.comp === 'uecl' ? 'uecl' : 'uel';
  const dateStr = matchDayLabel(dayKind);
  const fw = T.comp === 'cwc' ? .22 : .25;
  pairs.forEach(([aId, bId]) => {
    if (!bId){ winners.push(aId); return; }
    const a = CLUB_BY_ID[aId], b = CLUB_BY_ID[bId];
    if (!a || !b){ if (a) winners.push(aId); return; }
    let sa, sb, pm = null;
    const involves = playerClubId && (aId === playerClubId || bId === playerClubId);
    if (involves){
      const playerIsA = playerClubId === aId;
      const opp = playerIsA ? b : a;
      const home = formStrength(a, fw) >= formStrength(b, fw);
      pm = playMatch(T.comp, opp, playerIsA ? home : !home, dateStr);
      if (playerIsA){ sa = pm.gf; sb = pm.ga; } else { sa = pm.ga; sb = pm.gf; }
      playerMatches.push(pm);
      if (pm.detail) T.details.push(pm.detail);
    } else {
      const r = simulateAbstract(a, b, formStrength(a, fw) >= formStrength(b, fw), fw);
      sa = r.gf; sb = r.ga;
    }
    let winner;
    if (sa > sb) winner = aId;
    else if (sb > sa) winner = bId;
    else {
      winner = pickWeighted([
        {id:aId, weight:shootoutWeight(a)},
        {id:bId, weight:shootoutWeight(b)}
      ]);
    }
    winners.push(winner);
    const fa = formOf(aId), fb = formOf(bId);
    T.ties.push({round:T.round, a:aId, b:bId, sa, sb, winner,
      formA:fa.text, formB:fb.text, seq:nextResultSeq()});
  });
  T.teams = winners;
  T.round++;
  if (T.teams.length === 1){
    T.winner = T.teams[0];
    addNews(`${T.name}: победитель — ${CLUB_BY_ID[T.winner].name}.`, 'good');
    if (T.winner === playerClubId) addTrophy(T.name, T.trophyType);
  }
  return playerMatches;
}
function tournamentPairForPlayer(T){
  if (!T || T.winner || !T.teams) return null;
  const idx = T.teams.findIndex(id => id === S.player.clubId);
  if (idx < 0) return null;
  const partner = idx % 2 === 0 ? T.teams[idx+1] : T.teams[idx-1];
  return partner ? CLUB_BY_ID[partner] : null;
}
function createUCL(year, playerClubId){
  const europeanLeagues = ['eng','esp','ita','ger','fra','por','ned','tur','ukr','rus'];
  const pool = CLUBS.filter(c => europeanLeagues.includes(c.leagueId));
  pool.sort((a,b) => b.prestige - a.prestige);

  // Новый формат: 36 команд, одна таблица, 8 туров общего этапа
  const teams = pool.slice(0, 36).map(c => c.id);
  const pc = CLUB_BY_ID[playerClubId];
  if (pc && europeanLeagues.includes(pc.leagueId) && !teams.includes(pc.id)){
    teams[35] = pc.id;
  }

  // Случайный порядок даёт разные пары соперников в каждом новом сезоне
  const ordered = teams.slice();
  for (let i=ordered.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [ordered[i],ordered[j]] = [ordered[j],ordered[i]];
  }
  const fixtures = makeFixtures(ordered).slice(0, 8);

  return {
    stage: 'league',
    round: 0,
    fixtures,
    table: emptyTable(teams),
    teams,
    playerClubId: teams.includes(playerClubId) ? playerClubId : null,
    top8: [],
    playoffSeeds: [],
    koTeams: [],
    koTies: [],
    leg: 1,
    winner: null,
    results: []
  };
}
function sortedTable(L){
  return Object.keys(L.table).map(id => ({
    clubId: id,
    club: CLUB_BY_ID[id],
    ...L.table[id]
  })).sort((a,b) =>
    b.pts - a.pts ||
    (b.gf - b.ga) - (a.gf - a.ga) ||
    b.gf - a.gf ||
    (a.club ? a.club.name.localeCompare(b.club ? b.club.name : '') : 0)
  );
}
function leaguePosition(){
  if (!S || !S.season || !S.season.league || !S.player.clubId) return 16;
  const table = sortedTable(S.season.league);
  const idx = table.findIndex(r => r.clubId === S.player.clubId);
  return idx >= 0 ? idx + 1 : table.length;
}
function updateTable(table, homeId, awayId, hg, ag){
  const h = table[homeId], a = table[awayId];
  if (!h || !a) return;
  h.p++; a.p++;
  h.gf += hg; h.ga += ag;
  a.gf += ag; a.ga += hg;
  if (hg > ag){ h.w++; h.pts += 3; a.l++; }
  else if (hg < ag){ a.w++; a.pts += 3; h.l++; }
  else { h.d++; a.d++; h.pts++; a.pts++; }
}
/* ---------------- бомбардиры и ассистенты лиги ---------------- */
function pickScorerFromSquad(squad){
  if (!squad || !squad.length) return null;
  const weights = squad.map(p => {
    if (p.pos === 'ST') return 8;
    if (['LW','RW','CAM'].includes(p.pos)) return 5;
    if (['CM','CDM'].includes(p.pos)) return 2;
    if (p.pos === 'GK') return .05;
    return .6;
  });
  const total = weights.reduce((a,b) => a + b, 0);
  let r = Math.random() * total;
  for (let i=0;i<squad.length;i++){
    r -= weights[i];
    if (r <= 0) return squad[i];
  }
  return squad[squad.length - 1];
}
function creditLeagueStat(L, kind, clubId, name){
  if (!L || !clubId || !name) return;
  const map = kind === 'assist' ? (L.assists = L.assists || {}) : (L.scorers = L.scorers || {});
  const key = clubId + '|' + name;
  if (!map[key]) map[key] = {name, clubId, count:0};
  map[key].count++;
}
function creditAbstractGoals(L, clubId, goals){
  if (!goals) return;
  const club = CLUB_BY_ID[clubId];
  if (!club) return;
  const squad = getSquad(club);
  for (let i=0;i<goals;i++){
    const scorer = pickScorerFromSquad(squad);
    if (!scorer) break;
    creditLeagueStat(L, 'goal', clubId, scorer.name);
    if (Math.random() < .6){
      const assistant = pickScorerFromSquad(squad.filter(p => p.name !== scorer.name));
      if (assistant) creditLeagueStat(L, 'assist', clubId, assistant.name);
    }
  }
}
function creditPlayerMatch(L, pm, playerClubId, opponentId){
  const events = pm && pm.detail ? pm.detail.events : null;
  if (!events || !pm.detail) return;
  const playerSide = pm.detail.playerSide;
  events.forEach(e => {
    if (e.type !== 'goal') return;
    const clubId = e.team === playerSide ? playerClubId : opponentId;
    if (e.scorer) creditLeagueStat(L, 'goal', clubId, e.scorer);
    if (e.assist) creditLeagueStat(L, 'assist', clubId, e.assist);
  });
}
function leagueLeaders(L, kind, limit){
  const map = kind === 'assist' ? (L && L.assists) : (L && L.scorers);
  if (!map) return [];
  return Object.values(map)
    .sort((a,b) => b.count - a.count || String(a.name).localeCompare(String(b.name)))
    .slice(0, limit || 10);
}
function dateFromISO(iso){
  return new Date(iso + 'T12:00:00');
}
function addDaysISO(iso, days){
  const d = dateFromISO(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0,10);
}
/* Неделя в игре начинается в субботу: тур — в субботу,
   Кубок — во вторник, еврокубки — в среду/четверг. */
function weekStartISO(iso){
  const d = dateFromISO(iso);
  const dow = d.getDay();               // 0 — воскресенье, 6 — суббота
  const back = (dow + 1) % 7;           // сколько дней назад до субботы
  d.setDate(d.getDate() - back);
  return d.toISOString().slice(0,10);
}
function dateLabel(iso){
  if (!iso) return '';
  if (!/^\d{4}-\d{2}-\d{2}/.test(iso)) return String(iso);
  const d = dateFromISO(iso);
  return d.toLocaleDateString('ru-RU', {weekday:'short', day:'numeric', month:'long', year:'numeric'});
}
function shortDate(iso){
  if (!iso) return '';
  if (!/^\d{4}-\d{2}-\d{2}/.test(iso)){
    // уже готовая подпись вида «сб, 5 июля 2007 г.» — убираем год
    return String(iso).replace(/\s*\d{4}\s*(г\.)?\s*$/, '').trim();
  }
  const d = dateFromISO(iso);
  return d.toLocaleDateString('ru-RU', {weekday:'short', day:'numeric', month:'short'});
}
/* Матчи разных турниров идут в разные дни одной недели:
   тур — в начале недели, Кубок — на день позже, еврокубки — в середине. */
const MATCH_DAY_OFFSET = {
  league:0, cup:3, ucl:4, uel:5, uecl:5, cwc:0,
  national:0, friendly:0, intercontinental:0, uclFinal:0
};
function matchDayISO(kind){
  if (!S || !S.season) return '';
  const off = MATCH_DAY_OFFSET[kind];
  return addDaysISO(S.season.dateISO, off == null ? 0 : off);
}
function matchDayLabel(kind){ return dateLabel(matchDayISO(kind)); }
function matchDayText(kind){
  const iso = matchDayISO(kind);
  if (!iso) return '';
  return dateFromISO(iso).toLocaleDateString('ru-RU', {weekday:'short', day:'numeric', month:'short'});
}
function isTransferWindow(){
  if (!S || !S.season) return false;
  if (S.season.phase === 'offseason') return true;
  const m = dateFromISO(S.season.dateISO).getMonth();
  return m === 0 || m === 5 || m === 6 || m === 7; // январь + лето
}
function weekLabel(){
  if (!S || !S.season) return '';
  const cal = S.season.calendar[S.season.weekIndex];
  if (!cal) return 'Межсезонье';
  if (cal.type === 'preseason') return 'Предсезонка';
  if (cal.type === 'intl') return 'Матч сборной';
  if (cal.type === 'uclFinal') return 'Финал ЛЧ';
  return 'Неделя ' + (S.season.weekIndex + 1);
}

/* ---------------- finance / social / life actions ---------------- */
function weeklyFinances(){
  const p = S.player;
  const gross = p.wage || 0;
  const net = gross * 0.55;
  const sponsors = (p.sponsors || []).reduce((a,s) => a + (s.weekly || 0), 0);
  const upkeep = (p.assets || []).reduce((a,x) => a + (x.upkeep || 0), 0);
  const agent = gross * agentById(p.agent).fee;
  const familyUpkeep = ((p.life ? p.life.family : 0) || 0) * 800 + (p.life && p.life.relationship === 'married' ? 600 : 0);
  const living = 350 + (p.lifestyleScore || 0) * 12 + familyUpkeep;
  const change = Math.round(net + sponsors - upkeep - agent - living);
  p.money += change;
  if (p.money < 0){
    p.morale = clamp(p.morale - 4, 0, 100);
    addNews('Финансовые проблемы: баланс ушёл в минус.', 'bad');
  }
  return {net:Math.round(net), sponsors, upkeep, agent:Math.round(agent), living, change};
}
function weeklySocialGrowth(matches){
  const p = S.player;
  let goals = 0, assists = 0, rating = 0, count = 0;
  (matches || []).forEach(m => {
    if (m && m.played){
      goals += m.goals || 0;
      assists += m.assists || 0;
      if (m.rating){ rating += m.rating; count++; }
    }
  });
  const avg = count ? rating/count : 0;
  const total = totalFollowers(p);
  const perf = goals*900 + assists*450 + (avg > 6.5 ? (avg-6.5)*800 : 0);
  const base = Math.round(total*0.0035 + perf + rnd(0,25));
  addFollowers(base, 0.54);
  p.reputation = clamp(p.reputation + (goals*.08 + assists*.04), 0, 100);
  maybeSponsorOffer();
  return {
    instagram: Math.round(base*.38), tiktok: Math.round(base*.27),
    youtube: Math.round(base*.22), telegram: Math.round(base*.13), total: base
  };
}
function maybeSponsorOffer(){
  const p = S.player;
  const total = totalFollowers(p);
  if ((p.sponsors || []).length >= 3) return;
  const active = new Set((p.sponsors || []).map(s => s.name));
  const pending = new Set((S.sponsorOffers || []).map(s => s.name));
  const candidates = BRANDS.filter(b => total >= b.min && !active.has(b.name) && !pending.has(b.name));
  if (!candidates.length) return;
  if (Math.random() < 0.16){
    const b = pick(candidates);
    S.sponsorOffers.unshift({name:b.name, weekly:b.weekly, bonus:b.bonus, min:b.min});
    addNews(`Рекламное предложение: ${b.name} готов подписать контракт.`, 'good');
    if (S.sponsorOffers.length > 6) S.sponsorOffers.length = 6;
  }
}
function acceptSponsor(index){
  const offer = S.sponsorOffers[index];
  if (!offer) return {ok:false, msg:'Предложение недоступно'};
  if (S.player.sponsors.length >= 3) return {ok:false, msg:'Максимум 3 активных спонсора'};
  S.player.sponsors.push({name:offer.name, weekly:offer.weekly, bonus:offer.bonus, since:S.season.year});
  S.player.money += offer.bonus;
  S.player.morale = clamp(S.player.morale + 3, 0, 100);
  S.sponsorOffers.splice(index,1);
  addNews(`${offer.name} стал спонсором игрока.`, 'good');
  saveGame();
  return {ok:true, msg:`Подписан контракт с ${offer.name}: +${fmtMoney(offer.bonus)}`};
}
const SOCIAL_POST_LIMITS = {instagram:2, tiktok:5, youtube:3, telegram:10};
const SOCIAL_PLATFORM_NAMES = {instagram:'Instagram', tiktok:'TikTok', youtube:'YouTube', telegram:'Telegram'};
function socialPostLimit(platform){ return SOCIAL_POST_LIMITS[platform] || 1; }
function socialPostsThisWeek(platform){
  const p = S.player;
  const week = S.season ? S.season.weekIndex : 0;
  if (!p.weeklyPosts || p.weeklyPosts.week !== week) return 0;
  return p.weeklyPosts[platform] || 0;
}
function createSocialPost(platform, type, caption){
  const p = S.player;
  const week = S.season.weekIndex;
  if (!p.weeklyPosts || p.weeklyPosts.week !== week) p.weeklyPosts = {week, instagram:0, tiktok:0, youtube:0, telegram:0};
  const limit = socialPostLimit(platform);
  if ((p.weeklyPosts[platform] || 0) >= limit){
    const unit = platform === 'tiktok' || platform === 'youtube' ? 'видео' : 'поста';
    return {ok:false, msg:`Лимит на этой неделе: ${limit} ${unit}. Новая неделя — новый контент.`};
  }
  p.weeklyPosts[platform] = (p.weeklyPosts[platform] || 0) + 1;
  p.lastPost[platform] = week;
  const total = totalFollowers(p);
  const typeMult = {video:1.45, vlog:1.25, news:1.15, matchday:1.35, training:.9, lifestyle:1.1, promo:1.2, vacation:1.25}[type] || 1;
  const platformMult = platform === 'youtube' ? 1.25 : platform === 'telegram' ? .8 : 1;
  const gain = Math.round((total*0.006 + 80 + ri(0,180)) * typeMult * platformMult);
  p.followers[platform] = (p.followers[platform] || 0) + gain;
  const likes = Math.round(gain * rnd(3.5, 9));
  const comments = ri(3, Math.round(20 + total/5000));
  const post = {
    id: platform.slice(0,2) + Date.now() + ri(0,9999),
    type, caption: caption || 'Новый день — новый фокус ⚽',
    likes, comments, week,
    seed: platform + type + week + Math.random()
  };
  p.posts[platform] = p.posts[platform] || [];
  p.posts[platform].unshift(post);
  if (p.posts[platform].length > 24) p.posts[platform].length = 24;
  p.morale = clamp(p.morale + 1.5, 0, 100);
  p.reputation = clamp(p.reputation + .15, 0, 100);
  addNews(`${SOCIAL_PLATFORM_NAMES[platform] || platform}: новый пост, +${fmt(gain)} подписчиков.`, 'info');
  saveGame();
  return {ok:true, msg:`Пост опубликован · +${fmt(gain)} подписчиков`, post};
}
/* ---------------- PRO MUSIC ---------------- */
const MUSIC_PLANS = {
  free: {name:'Free', price:0, weeks:0, desc:'30 секунд превью, без загрузки треков.'},
  plus: {name:'Plus', price:199, weeks:4, desc:'Полное прослушивание без ограничений.'},
  pro:{name:'Pro Artist', price:499, weeks:4, desc:'Полное прослушивание + загрузка треков и аналитика.'}
};
function absoluteCareerWeek(){
  return S && S.season ? S.season.year * 100 + S.season.weekIndex : 0;
}
function musicSubActive(){
  const m = S && S.player ? S.player.music : null;
  return !!(m && m.subscription && m.subscription.tier !== 'free' && m.subscription.until >= absoluteCareerWeek());
}
function musicSubTier(){
  return musicSubActive() ? S.player.music.subscription.tier : 'free';
}
function subscribeMusic(tier){
  const plan = MUSIC_PLANS[tier];
  if (!plan || tier === 'free') return {ok:false, msg:'Выбери Plus или Pro Artist'};
  if (!S || !S.season) return {ok:false, msg:'Нет активной карьеры'};
  if (S.player.money < plan.price) return {ok:false, msg:`Нужно ${fmtMoney(plan.price)}`};
  S.player.money -= plan.price;
  S.player.music.subscription = {tier, until:absoluteCareerWeek() + plan.weeks};
  S.player.music.artistName = S.player.music.artistName || `${S.player.firstName} ${S.player.lastName}`;
  addNews(`PRO MUSIC: подписка ${plan.name} активирована на ${plan.weeks} нед.`, 'good');
  saveGame();
  return {ok:true, msg:`Подписка ${plan.name} активна`};
}
function cancelMusicSubscription(){
  if (!S || !S.player) return {ok:false, msg:'Нет игрока'};
  S.player.music.subscription = {tier:'free', until:0};
  addNews('PRO MUSIC: подписка отменена.', 'info');
  saveGame();
  return {ok:true, msg:'Подписка отменена'};
}
function uploadMusicTrack(title, genre){
  const m = S.player.music;
  if (musicSubTier() !== 'pro') return {ok:false, msg:'Для загрузки треков нужна подписка Pro Artist'};
  if (m.tracks.length >= 20) return {ok:false, msg:'Достигнут лимит: 20 треков'};
  if (S.player.money < 100) return {ok:false, msg:'Нужно 100 ₴ на релиз'};
  title = String(title || '').trim();
  if (title.length < 2) return {ok:false, msg:'Введи название трека'};
  if (!MUSIC_GENRES.includes(genre)) genre = 'Pop';
  S.player.money -= 100;
  const track = {
    id: 'own_' + Date.now() + ri(0,999),
    title: title.slice(0, 40),
    artist: m.artistName || `${S.player.firstName} ${S.player.lastName}`,
    genre,
    seed: ri(1, 999999),
    duration: 180 + ri(0, 40),
    streams: 0, likes: 0, revenue: 0,
    own: true,
    releasedSeason: S.season.year,
    releasedWeek: S.season.weekIndex
  };
  m.tracks.unshift(track);
  m.followers += 100 + Math.round(S.player.reputation * 8);
  addNews(`PRO MUSIC: новый трек «${title}» опубликован.`, 'good');
  saveGame();
  return {ok:true, msg:'Трек опубликован', track};
}
function updateMusicBusiness(){
  if (!S || !S.player || !S.player.music) return;
  const m = S.player.music, p = S.player;
  const week = absoluteCareerWeek();
  if (m.subscription.tier !== 'free' && m.subscription.until < week){
    m.subscription = {tier:'free', until:0};
    addNews('PRO MUSIC: подписка истекла. Прослушивание ограничено 30 секундами.', 'info');
  }
  let earned = 0, gained = 0;
  (m.tracks || []).forEach(t => {
    const old = t.streams || 0;
    const delta = Math.round((m.followers || 0) * .015 + (p.reputation || 0) * 25 + ri(0, 300));
    t.streams = old + delta;
    t.likes = (t.likes || 0) + Math.round(delta * .07);
    const rev = Math.round(delta * .04);
    t.revenue = (t.revenue || 0) + rev;
    earned += rev;
    gained += delta;
    if (old < 100000 && t.streams >= 100000) addNews(`PRO MUSIC: трек «${t.title}» набрал 100 000 прослушиваний!`, 'good');
    if (old < 1000000 && t.streams >= 1000000) addNews(`PRO MUSIC: трек «${t.title}» набрал 1 000 000 прослушиваний!`, 'good');
  });
  if (earned > 0){
    p.money += earned;
    addNews(`PRO MUSIC: доход от прослушиваний +${fmtMoney(earned)}.`, 'good');
  }
  m.followers = Math.round((m.followers || 0) + gained * .003 + ((m.tracks || []).length ? ri(0, 20) : 0));
  m.monthlyListeners = Math.round((m.followers || 0) * 1.4 + gained / 6);
}
function buyItem(id){
  const item = SHOP_ITEMS.find(x => x.id === id);
  if (!item) return {ok:false, msg:'Товар не найден'};
  if (S.player.assets.some(x => x.itemId === id)) return {ok:false, msg:'Уже куплено'};
  if (S.player.money < item.price) return {ok:false, msg:'Недостаточно средств'};
  S.player.money -= item.price;
  S.player.assets.push({itemId:item.id, name:item.name, icon:item.icon, type:item.type, price:item.price, upkeep:item.upkeep, prestige:item.prestige, followers:item.followers});
  S.player.lifestyleScore += item.prestige;
  addFollowers(item.followers, 0.5);
  S.player.morale = clamp(S.player.morale + 2, 0, 100);
  addNews(`Покупка: ${item.name} за ${fmtMoney(item.price)}.`, 'info');
  saveGame();
  return {ok:true, msg:`${item.name} куплен!`, item};
}
function sellItem(itemId){
  const idx = S.player.assets.findIndex(x => x.itemId === itemId);
  if (idx < 0) return {ok:false, msg:'Этого предмета нет'};
  const a = S.player.assets[idx];
  const price = Math.round(a.price * .7);
  S.player.money += price;
  S.player.lifestyleScore = Math.max(0, S.player.lifestyleScore - a.prestige);
  S.player.assets.splice(idx,1);
  addNews(`Продано: ${a.name} за ${fmtMoney(price)}.`, 'info');
  saveGame();
  return {ok:true, msg:`${a.name} продан за ${fmtMoney(price)}`, price};
}
const PARTNER_NAMES = ['Алина','София','Мия','Камила','Ева','Александра','Дарина','Николь','Изабелла','Валерия','Амелия','Кристина'];
const INVESTMENT_TYPES = {
  stocks:{name:'Акции', icon:'📈', cost:10000, min:-.04, max:.05},
  crypto:{name:'Крипта', icon:'₿', cost:5000, min:-.15, max:.18},
  business:{name:'Бизнес', icon:'🏢', cost:50000, min:-.01, max:.02}
};
function startRelationship(){
  const p = S.player, l = p.life;
  if (l.relationship !== 'none') return {ok:false, msg:'Ты уже в отношениях'};
  if (p.money < 1000) return {ok:false, msg:'Нужно 1 000 ₴'};
  p.money -= 1000;
  l.relationship = 'dating';
  l.partner = pick(PARTNER_NAMES);
  l.happiness = clamp(l.happiness + 8, 0, 100);
  p.morale = clamp(p.morale + 5, 0, 100);
  addFollowers(800, .5);
  addNews(`Новые отношения: ${l.partner}.`, 'good');
  saveGame();
  return {ok:true, msg:`Ты начал встречаться с ${l.partner}`};
}
function proposeMarriage(){
  const p = S.player, l = p.life;
  if (l.relationship !== 'dating') return {ok:false, msg:'Сначала начни отношения'};
  if (p.money < 20000) return {ok:false, msg:'Нужно 20 000 ₴'};
  p.money -= 20000;
  l.relationship = 'married';
  l.happiness = clamp(l.happiness + 12, 0, 100);
  p.morale = clamp(p.morale + 8, 0, 100);
  addFollowers(25000, .5);
  addNews(`Свадьба с ${l.partner}!`, 'good');
  saveGame();
  return {ok:true, msg:`Ты женился на ${l.partner}`};
}
function haveChild(){
  const p = S.player, l = p.life;
  if (l.relationship !== 'married') return {ok:false, msg:'Сначала создай семью'};
  if (l.family >= 4) return {ok:false, msg:'В семье уже достаточно детей'};
  if (p.money < 5000) return {ok:false, msg:'Нужно 5 000 ₴'};
  p.money -= 5000;
  l.family++;
  l.happiness = clamp(l.happiness + 6, 0, 100);
  p.morale = clamp(p.morale + 6, 0, 100);
  addFollowers(12000, .5);
  addNews(`В семье пополнение! Детей: ${l.family}.`, 'good');
  saveGame();
  return {ok:true, msg:'В семье пополнение!'};
}
function makeInvestment(type){
  const p = S.player, l = p.life, info = INVESTMENT_TYPES[type];
  if (!info) return {ok:false, msg:'Неизвестный инструмент'};
  if (p.money < info.cost) return {ok:false, msg:`Нужно ${fmtMoney(info.cost)}`};
  p.money -= info.cost;
  l.investments.push({id:'inv_'+Date.now(), type, name:info.name, icon:info.icon, value:info.cost, invested:info.cost});
  addNews(`Инвестиция: ${info.name} на ${fmtMoney(info.cost)}.`, 'info');
  saveGame();
  return {ok:true, msg:`Куплено: ${info.name}`};
}
function sellInvestment(index){
  const p = S.player, l = p.life;
  const inv = l.investments[index];
  if (!inv) return {ok:false, msg:'Инвестиция не найдена'};
  p.money += Math.round(inv.value);
  l.investments.splice(index, 1);
  addNews(`Инвестиция продана: ${inv.name} за ${fmtMoney(inv.value)}.`, 'info');
  saveGame();
  return {ok:true, msg:`Продано за ${fmtMoney(inv.value)}`};
}
function donateCharity(amount){
  const p = S.player, l = p.life;
  amount = Math.round(+amount || 0);
  if (![10000, 50000, 100000].includes(amount)) return {ok:false, msg:'Выбери сумму'};
  if (p.money < amount) return {ok:false, msg:'Недостаточно средств'};
  p.money -= amount;
  l.charity = (l.charity || 0) + amount;
  l.happiness = clamp(l.happiness + 2, 0, 100);
  p.reputation = clamp(p.reputation + amount / 50000, 0, 100);
  addFollowers(Math.round(amount * .5), .5);
  addNews(`Благотворительность: ${fmtMoney(amount)}.`, 'good');
  saveGame();
  return {ok:true, msg:`Пожертвовано ${fmtMoney(amount)}`};
}
function updateLifeWeekly(){
  const p = S.player, l = p.life;
  if (!l) return;
  let dividends = 0;
  (l.investments || []).forEach(inv => {
    const info = INVESTMENT_TYPES[inv.type] || INVESTMENT_TYPES.stocks;
    const ret = rnd(info.min, info.max);
    inv.value = Math.max(0, Math.round(inv.value * (1 + ret)));
    dividends += Math.round(inv.value * .001);
  });
  if (dividends > 0){
    p.money += dividends;
    addNews(`Доход от инвестиций: +${fmtMoney(dividends)}.`, 'good');
  }
  const target = 50 + (l.relationship === 'married' ? 15 : l.relationship === 'dating' ? 8 : 0) + (l.family || 0) * 5 + Math.min(15, (l.charity || 0) / 50000);
  l.happiness = clamp(l.happiness + (target - l.happiness) * .15, 0, 100);
  p.morale = clamp(p.morale + (l.happiness - 50) * .02 + (l.relationship === 'married' ? 1 : 0) + (l.family || 0) * .4, 0, 100);
  if (l.relationship === 'dating' && Math.random() < .03){
    l.relationship = 'married';
    addNews(`Ты женился на ${l.partner}!`, 'good');
    addFollowers(20000, .5);
  }
  if (l.relationship === 'married' && (l.family || 0) < 3 && Math.random() < .025){
    l.family = (l.family || 0) + 1;
    addNews('В семье пополнение!', 'good');
    addFollowers(15000, .5);
  }
}
function takeVacation(id){
  const v = VACATIONS.find(x => x.id === id);
  if (!v) return {ok:false, msg:'Отдых не найден'};
  if (S.season.phase !== 'offseason' && S.season.weekIndex === S.player.lastVacationWeek) return {ok:false, msg:'На этой неделе уже отдыхали'};
  if (S.player.money < v.price) return {ok:false, msg:'Недостаточно средств'};
  S.player.money -= v.price;
  S.player.lastVacationWeek = S.season.weekIndex;
  S.player.fatigue = clamp(S.player.fatigue - v.fatigue, 0, 100);
  S.player.morale = clamp(S.player.morale + v.morale, 0, 100);
  addFollowers(v.followers, .55);
  addNews(`Отдых: ${v.name}. Восстановление и новые эмоции.`, 'good');
  saveGame();
  return {ok:true, msg:`${v.name}: −${fmtMoney(v.price)}, восстановление и +${fmt(v.followers)} подписчиков`};
}

/* ---------------- save / load ---------------- */
const SAVE_PREFIX = 'pro_career_v1_slot_';
const ACTIVE_SLOT_KEY = 'pro_career_v1_active_slot';
let CURRENT_SLOT = 0;
function slotKey(slot){ return SAVE_PREFIX + slot; }
function getActiveSlot(){
  try { const n = +localStorage.getItem(ACTIVE_SLOT_KEY); return n >= 0 && n < 3 ? n : 0; } catch(e){ return 0; }
}
function setActiveSlot(slot){
  CURRENT_SLOT = slot;
  try { localStorage.setItem(ACTIVE_SLOT_KEY, String(slot)); } catch(e){}
}
function saveGame(slot){
  if (!S) return;
  const s = slot === undefined ? CURRENT_SLOT : slot;
  S.saveSlot = s;
  S.savedAt = Date.now();
  try {
    localStorage.setItem(slotKey(s), JSON.stringify(S));
    localStorage.setItem(ACTIVE_SLOT_KEY, String(s));
    CURRENT_SLOT = s;
  } catch(e){}
}
function saveSlotMeta(slot){
  let raw = null;
  try { raw = localStorage.getItem(slotKey(slot)); } catch(e){}
  if (!raw) return {slot, empty:true};
  try {
    const d = JSON.parse(raw);
    const p = d.player || {};
    const c = p.clubId ? CLUB_BY_ID[p.clubId] : null;
    return {
      slot, empty:false,
      name: `${p.firstName || ''} ${p.lastName || ''}`.trim() || 'Без имени',
      club: c ? c.name : 'Свободный агент',
      season: d.season ? d.season.year : null,
      age: p.age, overall: p.overall,
      savedAt: d.savedAt || null,
      retired: !!p.retired
    };
  } catch(e){ return {slot, empty:true, corrupt:true}; }
}
function deleteSaveSlot(slot){
  try { localStorage.removeItem(slotKey(slot)); } catch(e){}
}
function hasAnySave(){
  try {
    if (localStorage.getItem(SAVE_KEY)) return true;
    return [0,1,2].some(i => !!localStorage.getItem(slotKey(i)));
  } catch(e){ return false; }
}
function normalizeState(){
  if (!S.player) return;
  const p = S.player;
  p.attributes = p.attributes || {};
  ATTRS.forEach(a => { if (typeof p.attributes[a.id] !== 'number') p.attributes[a.id] = 40; });
  p.followers = p.followers || {};
  ['instagram','tiktok','youtube','telegram'].forEach(k => { if (typeof p.followers[k] !== 'number') p.followers[k] = 0; });
  p.sponsors = p.sponsors || [];
  p.assets = p.assets || [];
  p.posts = p.posts || {};
  ['instagram','tiktok','youtube','telegram'].forEach(k => { p.posts[k] = p.posts[k] || []; });
  p.lastPost = p.lastPost || {};
  ['instagram','tiktok','youtube','telegram'].forEach(k => { if (typeof p.lastPost[k] !== 'number') p.lastPost[k] = -1; });
  p.weeklyPosts = p.weeklyPosts || {week:-1, instagram:0, tiktok:0, youtube:0, telegram:0};
  ['instagram','tiktok','youtube','telegram'].forEach(k => { if (typeof p.weeklyPosts[k] !== 'number') p.weeklyPosts[k] = 0; });
  p.records = p.records || {seasonGoals:0, seasonAssists:0, seasonRating:0, careerGoals:0, careerAssists:0};
  p.bonuses = p.bonuses || {goals:0, assists:0, trophies:0};
  p.life = p.life || {relationship:'none', partner:'', family:0, happiness:55, investments:[], charity:0, lastActionWeek:-1};
  p.life.investments = p.life.investments || [];
  p.life.charity = p.life.charity || 0;
  p.mediaLog = p.mediaLog || [];
  p.music = p.music || {};
  p.music.subscription = p.music.subscription || {tier:'free', until:0};
  p.music.artistName = p.music.artistName || `${p.firstName || ''} ${p.lastName || ''}`.trim();
  p.music.followers = p.music.followers || 0;
  p.music.monthlyListeners = p.music.monthlyListeners || 0;
  p.music.tracks = p.music.tracks || [];
  p.music.liked = p.music.liked || [];
  p.music.playlists = p.music.playlists || [];
  p.music.lastTrack = p.music.lastTrack || null;
  p.agent = p.agent || 'family';
  p.captain = !!p.captain;
  p.positionTraining = p.positionTraining || null;
  p.coachTask = p.coachTask || null;
  p.lastCoachTalkWeek = typeof p.lastCoachTalkWeek === 'number' ? p.lastCoachTalkWeek : -1;
  p.freeAgent = !!p.freeAgent;
  p.freeAgentOffers = p.freeAgentOffers || [];
  p.postCareer = p.postCareer || null;
  S.rumors = S.rumors || [];
  p.stats = p.stats || {season:newStats(), career:newStats(), history:[]};
  p.stats.season = p.stats.season || newStats();
  p.stats.career = p.stats.career || newStats();
  p.stats.history = p.stats.history || [];
  p.matches = p.matches || [];
  p.trainingPoints = clamp(Math.round(p.trainingPoints || 0), 0, 999999);
  p.trophies = p.trophies || [];
  p.awards = p.awards || [];
  p.national = p.national || {caps:0, goals:0, assists:0};
  S.news = S.news || [];
  S.transfers = S.transfers || [];
  S.sponsorOffers = S.sponsorOffers || [];
  S.player.retired = !!S.player.retired;
  ensureTrainingPlan(S.player);

  // старые сохранения: переводим текущую неделю на субботнюю сетку
  if (S.season && S.season.dateISO && !S.season.startISO){
    const week = Math.max(0, S.season.weekIndex || 0);
    const base = addDaysISO(S.season.dateISO, -week * 7);
    S.season.startISO = weekStartISO(base);
    S.season.dateISO = addDaysISO(S.season.startISO, week * 7);
  }
  const oldUcl = S.season && S.season.ucl && Array.isArray(S.season.ucl.groups);
  let oldLeague = false;
  if (S.season && S.season.league && S.season.league.fixtures){
    const expected = leagueFixtureRounds(S.season.leagueId).length;
    oldLeague = S.season.league.fixtures.length !== expected;
  }
  if (S.season && (oldUcl || oldLeague || (S.version || 1) < 2)){
    const year = S.season.year || 2026;
    const leagueId = currentClub() ? currentClub().leagueId : S.season.leagueId;
    S.season.leagueId = leagueId;
    S.season.league = initLeague(leagueId);
    S.season.cup = initCup(leagueId);
    S.season.ucl = createUCL(year, S.player.clubId);
    S.season.calendar = buildCalendar();
    if (S.season.phase !== 'offseason'){
      S.season.weekIndex = 0;
      S.season.startISO = weekStartISO(`${year}-07-01`);
      S.season.dateISO = S.season.startISO;
      S.season.phase = 'season';
      S.season.summary = null;
      S.season.finished = false;
      S.player.stats.season = newStats();
      addNews('Обновление формата: лиги и Лига чемпионов перестроены. Текущий сезон начат заново.', 'info');
    }
    S.version = 2;
  }
  syncResultSeq();
}
function loadGame(slot){
  try {
    let s = slot === undefined ? getActiveSlot() : slot;
    let raw = localStorage.getItem(slotKey(s));
    if (!raw){
      const legacy = localStorage.getItem(SAVE_KEY);
      if (legacy){
        raw = legacy;
        try { localStorage.setItem(slotKey(s), legacy); localStorage.removeItem(SAVE_KEY); } catch(e){}
      }
    }
    if (!raw){
      for (let i=0;i<3;i++){
        const r = localStorage.getItem(slotKey(i));
        if (r){ raw = r; s = i; break; }
      }
    }
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.player) return false;
    S = parsed;
    setActiveSlot(s);
    normalizeState();
    return true;
  } catch(e){ return false; }
}
function hardReset(){
  try {
    [0,1,2].forEach(i => localStorage.removeItem(slotKey(i)));
    localStorage.removeItem(ACTIVE_SLOT_KEY);
    localStorage.removeItem(SAVE_KEY);
  } catch(e){}
  S = null;
  CURRENT_SLOT = 0;
  pendingPlayer = null;
  pendingOffers = [];
}

/* ---------------- transfers ---------------- */
function makeTransferOffer(club, type){
  const p = S.player;
  const role = p.overall >= club.prestige + 3 ? 'star' : p.overall >= club.prestige - 4 ? 'starter' : 'rotation';
  const roleLabel = role === 'star' ? 'Звезда' : role === 'starter' ? 'Основной' : 'Ротация';
  let wage = calcWage(club, p.overall, p.reputation);
  if (role === 'star') wage = Math.round(wage * 1.12);
  else if (role === 'rotation') wage = Math.round(wage * .82);
  const isLoan = type === 'loan';
  const fee = isLoan ? 0 : Math.round(p.value * rnd(.9,1.35) * (club.prestige >= 88 ? 1.1 : 1));
  const bonus = isLoan ? 0 : Math.round(fee * .04 + wage * 3);
  return {
    id: 'o' + Date.now() + ri(0,9999),
    clubId: club.id, club,
    type: isLoan ? 'loan' : 'permanent',
    role, roleLabel,
    wage,
    years: isLoan ? 0 : ri(3,5),
    fee, bonus,
    interest: clamp(Math.round(50 + (club.prestige - p.overall) * -1.4 + p.reputation * .4 + rnd(0,20)), 10, 100)
  };
}
function clubInterest(club){
  const p = S.player;
  const base = 58 + (p.overall - club.prestige)*2.1 + p.reputation*.4 + p.form*.12 + (p.potential >= 88 ? 4 : 0);
  return clamp(Math.round(base), 5, 99);
}
function generateFreeAgentOffers(){
  const p = S.player;
  const pool = CLUBS.filter(c => c.prestige >= p.overall - 9 && c.prestige <= p.overall + 11)
    .sort((a,b) => Math.abs(a.prestige - p.overall) - Math.abs(b.prestige - p.overall))
    .slice(0, 8);
  return pool.slice(0, 5).map(c => makeTransferOffer(c, 'permanent'));
}
function becomeFreeAgent(){
  const p = S.player;
  if (!S || !S.season || S.season.phase !== 'offseason') return {ok:false, msg:'Расторгнуть контракт можно только в межсезонье'};
  const club = currentClub();
  if (!club) return {ok:false, msg:'Ты уже свободный агент'};
  p.freeAgent = true;
  p.clubId = null;
  p.wage = 0;
  p.contractYears = 0;
  p.squadStatus = 'free agent';
  p.captain = false;
  p.trust = 0;
  p.freeAgentOffers = generateFreeAgentOffers();
  addNews(`Игрок расторг контракт с ${club.name} и стал свободным агентом.`, 'info');
  saveGame();
  return {ok:true, msg:'Ты свободный агент', offers:p.freeAgentOffers};
}
function signFreeAgent(index){
  const p = S.player;
  const offer = (p.freeAgentOffers || [])[index];
  if (!offer) return {ok:false, msg:'Предложение недоступно'};
  const club = CLUB_BY_ID[offer.clubId];
  if (!club) return {ok:false, msg:'Клуб не найден'};
  p.clubId = club.id;
  p.wage = offer.wage;
  p.contractYears = offer.years;
  p.squadStatus = offer.role;
  p.facilities = club.facilities;
  p.trust = 45;
  p.freeAgent = false;
  p.freeAgentOffers = [];
  p.transferRequested = false;
  p.morale = clamp(p.morale + 8, 0, 100);
  addNews(`Свободный агент подписал контракт с ${club.name}.`, 'good');
  saveGame();
  return {ok:true, msg:`Контракт с ${club.name}`, club};
}
function requestClubOffer(clubId){
  const p = S.player;
  if (!S.season) return {ok:false, msg:'Нет активного сезона'};
  if (!isTransferWindow()) return {ok:false, msg:'Трансферное окно закрыто'};
  const club = CLUB_BY_ID[clubId];
  if (!club) return {ok:false, msg:'Клуб не найден'};
  if (club.id === p.clubId) return {ok:false, msg:'Ты уже в этом клубе'};
  if ((S.season.offers || []).some(o => o.clubId === club.id)) return {ok:false, msg:'Предложение от этого клуба уже есть'};
  const interest = clamp(clubInterest(club) + agentById(p.agent).interest, 0, 100);
  if (interest < 16) return {ok:false, msg:`${club.name} пока не заинтересован`, interest};
  const offer = makeTransferOffer(club, 'permanent');
  offer.interest = interest;
  S.season.offers.unshift(offer);
  addNews(`Агент договорился о переговорах с ${club.name}. Интерес: ${interest}%.`, 'good');
  saveGame();
  return {ok:true, msg:`${club.name}: предложение получено`, offer, interest};
}
function generateTransferOffers(count){
  const p = S.player;
  if (!S.season) return [];
  const offers = S.season.offers || [];
  const used = new Set(offers.map(o => o.clubId));
  const target = p.overall + 4;
  let candidates = CLUBS.filter(c => {
    if (c.id === p.clubId || used.has(c.id)) return false;
    if (c.prestige > target + 10) return false;
    if (c.prestige < target - 16) return false;
    return true;
  });
  candidates.sort((a,b) => Math.abs(a.prestige-target) - Math.abs(b.prestige-target));
  candidates = candidates.slice(0, 14);
  for (let i=0;i<count && candidates.length;i++){
    const idx = ri(0, Math.min(candidates.length-1, 7));
    const club = candidates.splice(idx,1)[0];
    if (!club) break;
    offers.push(makeTransferOffer(club, 'permanent'));
  }
  if (S.season.phase === 'season' && p.age <= 21 && p.stats.season.minutes < 500 && Math.random() < .6){
    const loans = CLUBS.filter(c => c.id !== p.clubId && c.prestige < currentClub().prestige && c.prestige > 55 && !used.has(c.id));
    if (loans.length){
      const club = pick(loans);
      offers.push(makeTransferOffer(club, 'loan'));
    }
  }
  S.season.offers = offers;
  if (offers.length){
    addNews(`Трансферные предложения: ${offers.length}. Изучи варианты продолжения карьеры.`, 'good');
  }
  return offers;
}
function acceptOffer(index){
  const offer = S.season.offers[index];
  if (!offer) return {ok:false, msg:'Предложение недоступно'};
  const p = S.player;
  const oldClub = currentClub();
  const newClub = CLUB_BY_ID[offer.clubId];
  const oldLeagueId = p.clubId ? CLUB_BY_ID[p.clubId].leagueId : null;
  if (offer.type === 'permanent'){
    p.money += offer.bonus;
    p.clubId = newClub.id;
    p.wage = offer.wage;
    p.contractYears = offer.years;
    p.squadStatus = offer.role;
    p.facilities = newClub.facilities;
    p.trust = 45;
  } else {
    p.loan = {parentClubId: p.clubId, parentWage: p.wage, parentStatus: p.squadStatus, until: S.season.year};
    p.clubId = newClub.id;
    p.wage = offer.wage;
    p.squadStatus = 'rotation';
  }
  p.transferRequested = false;
  p.form = clamp(p.form + 4, 0, 100);
  p.morale = clamp(p.morale + 8, 0, 100);
  addFollowers(Math.round(newClub.prestige * 1200), .55);
  S.transfers.unshift({
    season: S.season.year,
    from: oldClub ? oldClub.name : '—',
    to: newClub.name,
    fee: offer.fee,
    wage: offer.wage,
    type: offer.type
  });
  addNews(`${offer.type === 'loan' ? 'Аренда' : 'Трансфер'}: ${newClub.name}. ${offer.fee ? 'Сумма: ' + fmtMoney(offer.fee) + '.' : 'Без трансферной суммы.'}`, 'good');
  addNews(`Презентация новичка: ${newClub.name} представил игрока болельщикам.`, 'good');
  addNews(`Первая тренировка с ${newClub.name}: знакомство с одноклубниками.`, 'info');
  S.season.offers = [];
  // league switch
  if (newClub.leagueId !== oldLeagueId){
    S.season.leagueId = newClub.leagueId;
    if (S.season.phase === 'season'){
      const played = S.season.league ? S.season.league.round : 0;
      S.season.league = initLeagueAtRound(newClub.leagueId, played);
      S.season.cupTied = true;
      S.season.cup = initCup(newClub.leagueId);
      addNews('Смена лиги: кубок страны для нового клуба в этом сезоне недоступен.', 'info');
    }
  }
  // UCL eligibility
  const U = S.season.ucl;
  if (U && newClub.leagueId !== 'sau' && newClub.leagueId !== 'bra' && newClub.leagueId !== 'arg' && newClub.leagueId !== 'usa'){
    if (U.stage === 'league') U.playerClubId = U.teams.includes(newClub.id) ? newClub.id : null;
    else if (U.stage === 'playoff') U.playerClubId = U.playoffSeeds.includes(newClub.id) ? newClub.id : null;
    else U.playerClubId = U.koTeams.includes(newClub.id) ? newClub.id : null;
  } else if (U){
    U.playerClubId = null;
  }
  recalcValue();
  saveGame();
  return {ok:true, msg:`Переход в ${newClub.name} завершён!`, club:newClub};
}
function rejectOffer(index){
  if (!S.season.offers[index]) return {ok:false, msg:'Предложение недоступно'};
  S.season.offers.splice(index,1);
  saveGame();
  return {ok:true, msg:'Предложение отклонено'};
}
function negotiateOffer(index){
  const offer = S.season.offers[index];
  if (!offer) return {ok:false, msg:'Предложение недоступно'};
  const p = S.player;
  const chance = clamp(.32 + (p.overall - offer.club.prestige + 8)/100 + p.reputation/300 + agentById(p.agent).wageBonus/2, .12, .9);
  if (Math.random() < chance){
    offer.wage = Math.round(offer.wage * (1.2 + agentById(p.agent).wageBonus));
    offer.bonus = Math.round(offer.bonus * 1.15);
    saveGame();
    return {ok:true, msg:`Клуб повысил зарплату до ${fmtMoney(offer.wage)}/нед`};
  }
  S.season.offers.splice(index,1);
  saveGame();
  return {ok:false, msg:'Переговоры сорвались — предложение снято'};
}
function requestContractTermination(){
  const p = S.player;
  if (!currentClub()) return {ok:false, msg:'Нет клуба'};
  if (p.transferRequested) return {ok:false, msg:'Ты уже попросил об уходе'};
  p.transferRequested = true;
  p.trust = clamp(p.trust - 12, 0, 100);
  p.morale = clamp(p.morale - 6, 0, 100);
  addNews('Игрок попросил руководство расторгнуть контракт. Клуб недоволен.', 'bad');
  generateTransferOffers(2);
  saveGame();
  return {ok:true, msg:'Запрос на расторжение отправлен'};
}
function requestTransfer(){
  const p = S.player;
  if (!isTransferWindow()) return {ok:false, msg:'Трансферное окно закрыто'};
  if (p.transferRequested) return {ok:false, msg:'Трансфер уже запрошен'};
  p.transferRequested = true;
  p.morale = clamp(p.morale - 5, 0, 100);
  p.trust = clamp(p.trust - 8, 0, 100);
  addNews('Игрок запросил трансфер. Клуб недоволен, но предложения могут появиться.', 'bad');
  generateTransferOffers(2);
  saveGame();
  return {ok:true, msg:'Трансфер запрошен'};
}

/* ---------------- contract / agent / squad ---------------- */
function talkToCoach(topic){
  const p = S.player, club = currentClub();
  if (!club) return {ok:false, msg:'Нет клуба'};
  const week = absoluteCareerWeek();
  if (p.lastCoachTalkWeek === week) return {ok:false, msg:'Тренер уже поговорил с тобой на этой неделе'};
  p.lastCoachTalkWeek = week;
  let msg = '', dTrust = 0, dMorale = 0;
  if (topic === 'minutes'){
    if (p.trust < 40){ msg = 'Тренер: докажи на тренировках, тогда получишь минуты.'; dTrust = 1; dMorale = -1; }
    else { msg = 'Тренер обещал больше игрового времени.'; dTrust = 3; dMorale = 2; }
  } else if (topic === 'captain'){
    if (p.trust >= 78 && p.reputation >= 50 && p.age >= 23){
      p.captain = true; msg = 'Тренер вручил тебе капитанскую повязку!'; dTrust = 3; dMorale = 4;
    } else { msg = 'Тренер: пока рано говорить о капитанстве.'; dTrust = -2; }
  } else if (topic === 'position'){
    if (p.positionTraining){ msg = 'Переобучение уже идёт.'; }
    else { msg = 'Тренер одобрил смену позиции. Начни переобучение в тренировках.'; dTrust = 1; }
  } else {
    msg = 'Тренер поддержал тебя и пожелал удачи.'; dTrust = 2; dMorale = 3;
  }
  p.trust = clamp(p.trust + dTrust, 0, 100);
  p.morale = clamp(p.morale + dMorale, 0, 100);
  addNews(`Разговор с тренером: ${msg}`, 'info');
  saveGame();
  return {ok:true, msg, trust:dTrust, morale:dMorale};
}
function fairWage(){
  const club = currentClub();
  return club ? calcWage(club, S.player.overall, S.player.reputation) : 0;
}
function renewContract(years, requestedWage, bonuses){
  const p = S.player, club = currentClub();
  if (!club) return {ok:false, msg:'Нет клуба'};
  years = clamp(+years || 2, 1, 5);
  const b = bonuses || {};
  const goalBonus = clamp(+b.goals || 0, 0, 20000);
  const assistBonus = clamp(+b.assists || 0, 0, 20000);
  const trophyBonus = clamp(+b.trophies || 0, 0, 50000);
  const fair = fairWage();
  const ask = clamp(+requestedWage || fair, Math.round(fair*.7), Math.round(fair*1.8));
  const bonusLoad = (goalBonus + assistBonus + trophyBonus) / 50000;
  const chance = clamp(.42 + (p.trust-50)/140 + (p.reputation-40)/180 + (p.overall-club.prestige)/90 + agentById(p.agent).wageBonus/2 - bonusLoad, .15, .92);
  if (Math.random() < chance){
    p.wage = Math.round(ask);
    p.contractYears += years;
    p.bonuses = {goals:goalBonus, assists:assistBonus, trophies:trophyBonus};
    p.trust = clamp(p.trust + 4, 0, 100);
    p.morale = clamp(p.morale + 3, 0, 100);
    addNews(`Контракт продлён с ${club.name} на ${years} г. Зарплата: ${fmtMoney(p.wage)}/нед.`, 'good');
    saveGame();
    return {ok:true, msg:`Контракт продлён на ${years} г.`};
  }
  p.trust = clamp(p.trust - 3, 0, 100);
  addNews('Клуб отклонил новые условия контракта.', 'bad');
  saveGame();
  return {ok:false, msg:'Клуб отказал в новых условиях'};
}
function negotiateWage(requestedWage){
  const p = S.player, club = currentClub();
  if (!club) return {ok:false, msg:'Нет клуба'};
  const fair = fairWage();
  const ask = clamp(+requestedWage || fair, p.wage, Math.round(fair*1.6));
  const chance = clamp(.4 + (p.trust-50)/150 + (p.reputation-40)/200 + agentById(p.agent).wageBonus/2, .12, .9);
  if (Math.random() < chance){
    p.wage = Math.round(ask);
    p.trust = clamp(p.trust - 1, 0, 100);
    addNews(`Зарплата пересмотрена: ${fmtMoney(p.wage)}/нед.`, 'good');
    saveGame();
    return {ok:true, msg:`Новая зарплата: ${fmtMoney(p.wage)}/нед`};
  }
  p.trust = clamp(p.trust - 4, 0, 100);
  addNews('Клуб отказал в повышении зарплаты.', 'bad');
  saveGame();
  return {ok:false, msg:'Клуб отказал в повышении'};
}
function changeSquadNumber(num){
  const p = S.player;
  if (!currentClub()) return {ok:false, msg:'Нет клуба'};
  const n = clamp(+num || p.number, 1, 99);
  if (n === p.number) return {ok:false, msg:'Это твой текущий номер'};
  p.number = n;
  addNews(`Игрок сменил игровой номер на #${n}.`, 'info');
  saveGame();
  return {ok:true, msg:`Номер изменён на #${n}`};
}
function chooseAgent(id){
  const a = agentById(id);
  S.player.agent = a.id;
  addNews(`Новый агент: ${a.name}.`, 'info');
  saveGame();
  return {ok:true, msg:`Агент: ${a.name}`, agent:a};
}
function startPositionChange(target){
  const p = S.player;
  if (!POSITION_MAP[target]) return {ok:false, msg:'Неизвестная позиция'};
  if (target === p.position) return {ok:false, msg:'Ты уже играешь на этой позиции'};
  if (p.positionTraining) return {ok:false, msg:'Переобучение уже идёт'};
  if ((p.trainingPoints || 0) < 20) return {ok:false, msg:'Нужно 20 TP'};
  p.trainingPoints -= 20;
  p.positionTraining = {target, weeks:4};
  addNews(`Начато переобучение на позицию ${positionName(target)}. Осталось 4 недели.`, 'info');
  saveGame();
  return {ok:true, msg:`Переобучение на ${positionName(target)} начато`};
}
function generateCoachTask(){
  const p = S.player;
  const pool = [
    {type:'goals', target:ri(1,3), text:'Забей голов', rewardTP:8, rewardTrust:4},
    {type:'assists', target:ri(1,2), text:'Отдай голевых передач', rewardTP:7, rewardTrust:4},
    {type:'rating', target:7.3, text:'Проведи матчи с оценкой 7.3+', rewardTP:9, rewardTrust:5},
    {type:'motm', target:1, text:'Стань лучшим игроком матча', rewardTP:10, rewardTrust:6}
  ];
  const t = pick(pool);
  p.coachTask = {...t, progress:0, weeks:4};
}
function updateCoachTask(matches){
  const p = S.player;
  const t = p.coachTask;
  if (!t) return;
  (matches || []).forEach(m => {
    if (!m || !m.played) return;
    if (t.type === 'goals') t.progress += m.goals || 0;
    else if (t.type === 'assists') t.progress += m.assists || 0;
    else if (t.type === 'rating' && (m.rating || 0) >= t.target) t.progress++;
    else if (t.type === 'motm' && m.motm) t.progress++;
  });
  t.weeks--;
  if (t.progress >= t.target){
    p.trainingPoints = (p.trainingPoints || 0) + t.rewardTP;
    p.trust = clamp(p.trust + t.rewardTrust, 0, 100);
    addNews(`Задание тренера выполнено: ${t.text} (${Math.min(t.progress,t.target)}/${t.target}). +${t.rewardTP} TP, +${t.rewardTrust} доверия.`, 'good');
    p.coachTask = null;
  } else if (t.weeks <= 0){
    p.trust = clamp(p.trust - 3, 0, 100);
    addNews(`Задание тренера провалено: ${t.text}.`, 'bad');
    p.coachTask = null;
  }
}
const POST_CAREER = {
  coach:{title:'Тренер', icon:'🎓', desc:'Начни тренерскую карьеру: молодёжная команда, затем ассистент, затем главный тренер.'},
  academy:{title:'Футбольная академия', icon:'🏫', desc:'Открой собственную академию и воспитай новое поколение звёзд.'},
  owner:{title:'Владелец клуба', icon:'🏟️', desc:'Купи небольшой клуб, развивай его и выведи в элиту.'},
  expert:{title:'Футбольный эксперт', icon:'🎙️', desc:'Стань телевизионным экспертом и голосом футбола.'}
};
function choosePostCareer(role){
  const opt = POST_CAREER[role];
  if (!opt) return {ok:false, msg:'Неизвестный путь'};
  const clubNames = ['Динамо Киев','Шахтёр Донецк','Ференцварош','Спарта Прага','Ред Булл Зальцбург','Брюгге','Брага','Базель'];
  S.player.postCareer = {
    role, title:opt.title, icon:opt.icon, desc:opt.desc,
    season:S.season ? S.season.year : null,
    seasons:[], income:0, reputation:0, trophies:0,
    clubName: role === 'coach' ? pick(clubNames) : null
  };
  addNews(`После карьеры: ${opt.title}. ${opt.desc}`, 'good');
  saveGame();
  return {ok:true, msg:opt.title, postCareer:S.player.postCareer};
}
/* ============================================================
   COACH CAREER
   ============================================================ */
const COACH_TACTICS = {
  defense:{name:'Оборонительная', mod:-2.2, hint:'Компактный блок, меньше риска.'},
  balanced:{name:'Сбалансированная', mod:0, hint:'Баланс атаки и обороны.'},
  attack:{name:'Атакующая', mod:2.4, hint:'Высокий прессинг и больше голов.'}
};

function coachClubCandidates(){
  const euro = ['eng','esp','ita','ger','fra','por','ned','tur','ukr','rus'];
  return CLUBS.filter(c => euro.includes(c.leagueId) && c.prestige >= 58 && c.prestige <= 76)
    .sort((a,b) => a.prestige - b.prestige || a.name.localeCompare(b.name));
}
function initCoachLeague(clubId){
  const club = CLUB_BY_ID[clubId];
  const league = LEAGUE_BY_ID[club.leagueId];
  let ids = league.clubIds.slice(0, 10);
  if (!ids.includes(clubId)) ids[ids.length - 1] = clubId;
  ids = [...new Set(ids)];
  return {
    id: league.id,
    name: league.name,
    ids,
    fixtures: makeFixtures(ids),
    round: 0,
    table: emptyTable(ids),
    results: []
  };
}
function coachTacticMod(){
  const t = S && S.coach ? S.coach.tactics : 'balanced';
  return (COACH_TACTICS[t] || COACH_TACTICS.balanced).mod;
}
function startCoachCareer(clubId){
  if (!S || !S.player || !S.player.retired) return {ok:false, msg:'Сначала заверши карьеру игрока'};
  const club = CLUB_BY_ID[clubId];
  if (!club) return {ok:false, msg:'Клуб не найден'};
  const p = S.player;
  S.coach = {
    name: playerFullName(p),
    clubId: club.id,
    reputation: clamp(38 + Math.round((p.reputation || 0) * .25), 32, 68),
    year: (S.season ? S.season.year : new Date().getFullYear()) + 1,
    tactics: 'balanced',
    league: initCoachLeague(club.id),
    season: {matches:0, wins:0, draws:0, losses:0, gf:0, ga:0, pts:0, position:null, finished:false},
    history: [],
    offers: [],
    trophies: 0,
    fired: false,
    seasonEnded: false,
    lastResult: null
  };
  p.postCareer = p.postCareer || {
    role:'coach', title:'Тренер', icon:'🎓', desc:POST_CAREER.coach.desc,
    season:S.season ? S.season.year : null, seasons:[], income:0, reputation:0, trophies:0
  };
  p.postCareer.role = 'coach';
  p.postCareer.clubName = club.name;
  addNews(`Тренерская карьера: ${club.name}. Контракт подписан.`, 'good');
  saveGame();
  return {ok:true, club};
}
function coachNextFixture(){
  const c = S && S.coach;
  if (!c) return null;
  const L = c.league;
  if (L.round >= L.fixtures.length) return null;
  const pair = L.fixtures[L.round].find(([h,a]) => h === c.clubId || a === c.clubId);
  if (!pair) return null;
  const coachHome = pair[0] === c.clubId;
  return {
    home: pair[0], away: pair[1], coachHome,
    opponentId: coachHome ? pair[1] : pair[0],
    round: L.round + 1, total: L.fixtures.length
  };
}
function coachPlayRound(){
  const c = S && S.coach;
  if (!c || c.season.finished) return null;
  const L = c.league;
  if (L.round >= L.fixtures.length){ coachFinalizeSeason(); return null; }
  const round = L.fixtures[L.round];
  const clubId = c.clubId;
  const mod = coachTacticMod();
  let coachRes = null;

  round.forEach(([h, a]) => {
    let hg, ag;
    if (h === clubId || a === clubId){
      const hx = h === clubId ? {...CLUB_BY_ID[h], prestige: CLUB_BY_ID[h].prestige + mod} : CLUB_BY_ID[h];
      const ax = a === clubId ? {...CLUB_BY_ID[a], prestige: CLUB_BY_ID[a].prestige + mod} : CLUB_BY_ID[a];
      const r = simulateAbstract(hx, ax, true);
      hg = r.gf; ag = r.ga;
      coachRes = {home:h, away:a, hg, ag, coachHome:h === clubId};
    } else {
      const r = simulateAbstract(CLUB_BY_ID[h], CLUB_BY_ID[a], true);
      hg = r.gf; ag = r.ga;
    }
    updateTable(L.table, h, a, hg, ag);
    L.results.push({round:L.round + 1, home:h, away:a, hg, ag, seq:nextResultSeq()});
  });

  L.round++;
  const s = c.season;
  s.matches++;
  const my = coachRes.coachHome ? coachRes.hg : coachRes.ag;
  const opp = coachRes.coachHome ? coachRes.ag : coachRes.hg;
  s.gf += my; s.ga += opp;
  if (my > opp){ s.wins++; s.pts += 3; c.reputation = clamp(c.reputation + 1.1, 20, 99); }
  else if (my === opp){ s.draws++; s.pts += 1; c.reputation = clamp(c.reputation + .2, 20, 99); }
  else { s.losses++; c.reputation = clamp(c.reputation - .9, 20, 99); }
  c.lastResult = {...coachRes, opponentId: coachRes.coachHome ? coachRes.away : coachRes.home, round:L.round};
  addNews(`${CLUB_BY_ID[coachRes.home].name} ${coachRes.hg}:${coachRes.ag} ${CLUB_BY_ID[coachRes.away].name}.`, my > opp ? 'good' : 'info');
  if (L.round >= L.fixtures.length) coachFinalizeSeason();
  saveGame();
  return coachRes;
}
function coachFinalizeSeason(){
  const c = S && S.coach;
  if (!c || c.season.finished) return;
  const L = c.league;
  const table = sortedTable({table:L.table});
  const pos = Math.max(1, table.findIndex(r => r.clubId === c.clubId) + 1);
  c.season.position = pos;
  c.season.finished = true;
  c.seasonEnded = true;
  const club = CLUB_BY_ID[c.clubId];
  if (pos === 1){
    c.trophies = (c.trophies || 0) + 1;
    c.reputation = clamp(c.reputation + 8, 20, 99);
    addNews(`Тренерский титул: ${club.name} — чемпион!`, 'good');
  } else if (pos <= 3){
    c.reputation = clamp(c.reputation + 4, 20, 99);
  } else if (pos >= 8){
    c.reputation = clamp(c.reputation - 6, 20, 99);
  }
  c.fired = pos >= 8 && c.reputation < 55;
  c.history.push({
    year: c.year, clubName: club.name, position: pos,
    wins: c.season.wins, draws: c.season.draws, losses: c.season.losses,
    pts: c.season.pts, trophies: pos === 1 ? 1 : 0
  });
  const euro = ['eng','esp','ita','ger','fra','por','ned','tur','ukr','rus'];
  let pool = CLUBS.filter(x => euro.includes(x.leagueId) && x.id !== club.id &&
    x.prestige > club.prestige && x.prestige <= club.prestige + 12)
    .sort((a,b) => a.prestige - b.prestige).slice(0,3);
  if (c.fired){
    pool = CLUBS.filter(x => euro.includes(x.leagueId) && x.id !== club.id && x.prestige < club.prestige)
      .sort((a,b) => b.prestige - a.prestige).slice(0,3);
  }
  c.offers = pool.map(x => ({clubId:x.id, name:x.name, league:x.leagueName, prestige:x.prestige}));
  if (!c.offers.length){
    c.offers = CLUBS.filter(x => euro.includes(x.leagueId) && x.id !== club.id && x.prestige <= club.prestige + 6)
      .sort((a,b) => b.prestige - a.prestige).slice(0,3)
      .map(x => ({clubId:x.id, name:x.name, league:x.leagueName, prestige:x.prestige}));
  }
  addNews(c.fired ? `Тренерский совет расторг контракт с ${club.name}.` : `Сезон завершён: ${club.name} — ${pos}-е место.`, c.fired ? 'bad' : 'info');
  saveGame();
}
function coachSetTactic(tactic){
  if (!S || !S.coach || !COACH_TACTICS[tactic]) return;
  S.coach.tactics = tactic;
  saveGame();
}
function coachNextSeason(clubId){
  const c = S && S.coach;
  if (!c) return;
  const next = clubId || c.clubId;
  const club = CLUB_BY_ID[next];
  if (!club) return;
  c.clubId = club.id;
  c.year++;
  c.league = initCoachLeague(club.id);
  c.season = {matches:0, wins:0, draws:0, losses:0, gf:0, ga:0, pts:0, position:null, finished:false};
  c.offers = [];
  c.fired = false;
  c.seasonEnded = false;
  c.lastResult = null;
  addNews(`Новый тренерский сезон: ${club.name}.`, 'info');
  saveGame();
}
function coachRetireCareer(){
  const c = S && S.coach;
  if (!c) return;
  const p = S.player;
  p.postCareer = p.postCareer || {role:'coach', title:'Тренер', icon:'🎓', desc:POST_CAREER.coach.desc, season:null, seasons:[], income:0, reputation:0, trophies:0};
  p.postCareer.role = 'coach';
  p.postCareer.seasons = (p.postCareer.seasons || []).concat(c.history.map(h => ({
    season: `${h.year}`, line: `${h.clubName}: ${h.position}-е место, ${h.pts} очков`, income:0, rep:h.trophies ? 8 : 0
  })));
  p.postCareer.trophies = (p.postCareer.trophies || 0) + (c.trophies || 0);
  p.postCareer.reputation = (p.postCareer.reputation || 0) + Math.max(0, c.reputation - 40);
  S.coach = null;
  saveGame();
}

function simulatePostCareerSeason(){
  const p = S.player, pc = p.postCareer;
  if (!pc) return {ok:false, msg:'Сначала выбери путь после карьеры'};
  const seasonNo = (pc.seasons || []).length + 1;
  let line = '', income = 0, rep = 0, trophy = 0;
  if (pc.role === 'coach'){
    const win = ri(32, 76), pos = ri(1, 12), champ = pos === 1 && Math.random() < .4;
    income = 60000 + win * 2500;
    rep = champ ? 6 : 2;
    trophy = champ ? 1 : 0;
    line = `Тренерский сезон ${seasonNo}: ${win}% побед, ${pos}-е место${champ ? ' — чемпионство!' : ''}.`;
  } else if (pc.role === 'academy'){
    const grads = ri(1, 5), stars = Math.random() < .18 ? 1 : 0;
    income = grads * 45000 + stars * 120000;
    rep = 3 + stars * 2;
    line = `Академия выпустила ${grads} игроков${stars ? ', один стал звездой' : ''}.`;
  } else if (pc.role === 'owner'){
    const growth = ri(-5, 18), title = Math.random() < .22;
    income = Math.round(80000 * (1 + growth / 100));
    rep = title ? 5 : 1;
    trophy = title ? 1 : 0;
    line = `Клуб вырос в цене на ${growth}%${title ? ' и взял трофей!' : ''}.`;
  } else {
    income = ri(25000, 85000);
    rep = 2;
    line = `Медийный сезон: ${fmtMoney(income)} доход, рост узнаваемости.`;
  }
  p.money += income;
  pc.income = (pc.income || 0) + income;
  pc.reputation = (pc.reputation || 0) + rep;
  pc.trophies = (pc.trophies || 0) + trophy;
  pc.seasons = pc.seasons || [];
  pc.seasons.push({season:seasonNo, line, income, rep});
  addNews(`После карьеры: ${line}`, 'good');
  saveGame();
  return {ok:true, msg:line, season:seasonNo};
}

/* ---------------- misc ---------------- */
function addTrophy(name, type){
  S.player.trophies.push({season: S.season.year, name, type});
  const rep = type === 'ucl' || type === 'cwc' ? 5 : type === 'intercontinental' ? 4 : type === 'world' || type === 'euro' ? 4 : type === 'uel' || type === 'uefa' ? 3 : type === 'uecl' ? 2 : 2;
  S.player.reputation = clamp(S.player.reputation + rep, 0, 100);
  const fans = type === 'ucl' ? 300000 : type === 'cwc' ? 350000 : type === 'intercontinental' ? 280000 : type === 'world' ? 450000 : type === 'euro' ? 250000 : type === 'uel' || type === 'uefa' ? 160000 : type === 'uecl' ? 90000 : 60000;
  addFollowers(fans, .5);
  addNews(`Трофей: ${name}.`, 'good');
}
function addAward(name){
  S.player.awards.push({season: S.season.year, name});
  S.player.reputation = clamp(S.player.reputation + (name.includes('Золотой мяч') ? 12 : 4), 0, 100);
  addFollowers(name.includes('Золотой мяч') ? 800000 : 120000, .52);
  addNews(`Награда: ${name}.`, 'good');
}
function retireCareer(){
  if (!S || S.player.retired) return;
  S.player.retired = true;
  addNews('Игрок объявил о завершении карьеры.', 'info');
  saveGame();
}

/* ============================================================
   MATCH & TRAINING SIMULATION
   ============================================================ */
const GOAL_SHARE = {GK:0, CB:.02, LB:.04, RB:.04, CDM:.05, CM:.12, CAM:.24, LW:.30, RW:.30, ST:.42};
const ASSIST_SHARE = {GK:.01, CB:.04, LB:.15, RB:.15, CDM:.10, CM:.23, CAM:.36, LW:.30, RW:.30, ST:.15};
// При футбольных счётах (2–4 гола за матч) доля голов игрока в команде
// должна быть умеренной: иначе форвард «съедает» почти все голы.
const PLAYER_FINISH_SCALE = .3;
const INJURY_TYPES = ['мышечное повреждение','растяжение связок','ушиб голеностопа','повреждение колена','сотрясение','перегрузка'];
const EURO_NATIONS = ['Франция','Англия','Испания','Португалия','Германия','Италия','Нидерланды','Бельгия','Хорватия','Дания','Турция','Швейцария','Украина','Сербия','Австрия','Швеция','Россия'];

function defaultTrainingSessions(position){
  if (position === 'GK') return ['goalkeeping','physical','rest','tactics','goalkeeping','rest','life'];
  if (['CB','LB','RB'].includes(position)) return ['defending','physical','rest','pace','tactics','rest','life'];
  if (['CDM','CM'].includes(position)) return ['passing','stamina','rest','defending','tactics','rest','life'];
  if (['CAM','LW','RW'].includes(position)) return ['dribbling','shooting','rest','passing','tactics','rest','life'];
  return ['shooting','pace','rest','dribbling','tactics','rest','life'];
}
function normalizeTrainingFocus(focus, position){
  if (focus === 'recovery') focus = 'rest';
  if (focus === 'rest' || focus === 'tactics' || focus === 'agent' || focus === 'life' || focus === 'team') return focus;
  if (ATTR_MAP[focus] && !(focus === 'goalkeeping' && position !== 'GK')) return focus;
  return position === 'GK' ? 'goalkeeping' : 'physical';
}
function ensureTrainingPlan(p){
  const plan = p.weeklyPlan || (p.weeklyPlan = {});
  plan.intensity = ['light','normal','intense'].includes(plan.intensity) ? plan.intensity : 'normal';
  const def = defaultTrainingSessions(p.position);
  if (!Array.isArray(plan.sessions) || plan.sessions.length !== 7){
    const first = normalizeTrainingFocus(plan.training, p.position);
    plan.sessions = [first, ...def.slice(1, 7)];
  }
  plan.sessions = plan.sessions.map(s => normalizeTrainingFocus(s, p.position));
  plan.training = plan.sessions[0];
  return plan;
}
function attributeUpgradeCost(value){
  return Math.max(1, Math.round((Number(value || 0) - 40) / 5) + 1);
}
function attributeUpgradeCap(p, attr){
  const current = p.attributes[attr] || 0;
  return Math.min(99, p.potential + (current >= p.potential ? 5 : 10));
}
function awardTrainingPoints(points){
  if (!S || !S.player || !points) return 0;
  const pts = Math.max(0, Math.round(points));
  if (!pts) return 0;
  S.player.trainingPoints = clamp((S.player.trainingPoints || 0) + pts, 0, 999999);
  return pts;
}
function upgradeAttribute(attr){
  if (!S || !S.player) return {ok:false, msg:'Нет активного игрока'};
  const p = S.player;
  if (!ATTR_MAP[attr] || (attr === 'goalkeeping' && p.position !== 'GK')){
    return {ok:false, msg:'Этот навык недоступен'};
  }
  const current = p.attributes[attr] || 0;
  const cap = attributeUpgradeCap(p, attr);
  if (current >= cap) return {ok:false, msg:'Достигнут предел навыка'};
  const cost = attributeUpgradeCost(current);
  if ((p.trainingPoints || 0) < cost) return {ok:false, msg:`Нужно ${cost} TP`};
  p.trainingPoints -= cost;
  p.attributes[attr] = Math.min(cap, current + 1);
  p.overall = calcOverall(p.attributes, p.position);
  recalcValue();
  saveGame();
  return {ok:true, attr, cost, value:p.attributes[attr], overall:p.overall};
}
function applyTraining(){
  const p = S.player;
  const plan = ensureTrainingPlan(p);
  if (p.injury){
    p.injury.weeks--;
    p.fatigue = clamp(p.fatigue - 4, 0, 100);
    if (p.injury.weeks <= 0){
      addNews(`${p.lastName} восстановился после травмы (${p.injury.type}).`, 'good');
      p.injury = null;
      return {type:'recovery', healed:true, gain:0};
    }
    return {type:'recovery', healed:false, injury:p.injury.type, gain:0};
  }

  const cfg = {
    light:  {mult:.65, fatigue:5,  risk:.0006},
    normal: {mult:1,   fatigue:8,  risk:.0018},
    intense:{mult:1.35,fatigue:12, risk:.0040}
  }[plan.intensity] || {mult:1, fatigue:8, risk:.0018};

  const ageF = p.age <= 18 ? 1.3 : p.age <= 21 ? 1.15 : p.age <= 24 ? .95 : p.age <= 27 ? .72 : p.age <= 30 ? .5 : .28;
  const club = currentClub();
  const facF = .75 + (p.facilities || (club ? club.facilities : 5)) * .035;
  const room = clamp((p.potential - p.overall) / 22, .08, 1.4);
  const sessions = [];
  const seen = {};
  let totalGain = 0, fatigue = 0, injured = false;

  for (let i=0;i<plan.sessions.length;i++){
    const focus = plan.sessions[i];

    if (focus === 'rest'){
      p.fatigue = clamp(p.fatigue - 10, 0, 100);
      p.morale = clamp(p.morale + 2, 0, 100);
      sessions.push({focus:'rest', name:'Отдых', icon:'😴', gain:0, note:'восстановление'});
      continue;
    }

    if (focus === 'tactics'){
      const gain = clamp((0.05 + rnd(0,.10)) * ageF * facF * cfg.mult, 0, .2);
      p.attributes.passing = clamp(p.attributes.passing + gain, 1, 99);
      p.form = clamp(p.form + rnd(.8,2.2) * cfg.mult, 0, 100);
      p.trust = clamp(p.trust + rnd(.3,1) * cfg.mult, 0, 100);
      totalGain += gain;
      sessions.push({focus:'tactics', name:'Тактика', icon:'🧠', gain, note:'форма и доверие'});
      p.fatigue = clamp(p.fatigue + cfg.fatigue * .45, 0, 100);
      fatigue += cfg.fatigue * .45;
      continue;
    }

    if (focus === 'agent'){
      p.morale = clamp(p.morale + 1.5, 0, 100);
      p.reputation = clamp(p.reputation + .15, 0, 100);
      p.fatigue = clamp(p.fatigue - 2, 0, 100);
      if (Math.random() < .35) maybeTransferRumor();
      sessions.push({focus:'agent', name:'Общение с агентом', icon:'🤝', gain:0, note:'слухи и переговоры'});
      continue;
    }

    if (focus === 'life'){
      p.morale = clamp(p.morale + 4, 0, 100);
      p.fatigue = clamp(p.fatigue - 8, 0, 100);
      addFollowers(ri(50, 300), .5);
      sessions.push({focus:'life', name:'Личная жизнь', icon:'🌴', gain:0, note:'мораль и отдых'});
      continue;
    }

    if (focus === 'team'){
      p.trust = clamp(p.trust + 2.2, 0, 100);
      p.morale = clamp(p.morale + 2, 0, 100);
      p.fatigue = clamp(p.fatigue - 2, 0, 100);
      sessions.push({focus:'team', name:'Командное собрание', icon:'👥', gain:0, note:'доверие и мораль'});
      continue;
    }

    const repeat = seen[focus] || 0;
    seen[focus] = repeat + 1;
    const repeatF = repeat === 0 ? 1 : repeat === 1 ? .72 : .5;
    const gain = (0.18 + rnd(0,.30)) * ageF * facF * room * cfg.mult * .85 * repeatF;
    const current = p.attributes[focus] || 20;
    const cap = Math.min(99, p.potential + (current >= p.potential ? 5 : 10));
    p.attributes[focus] = clamp(current + gain, 1, cap);
    totalGain += gain;
    sessions.push({focus, name:ATTR_MAP[focus].name, icon:ATTR_MAP[focus].icon, gain, note:''});

    p.fatigue = clamp(p.fatigue + cfg.fatigue, 0, 100);
    fatigue += cfg.fatigue;

    const risk = Math.min(.015, cfg.risk + p.fatigue/3500 + (100 - p.attributes.physical)/7000);
    if (Math.random() < risk){
      p.injury = {type:pick(INJURY_TYPES), weeks:ri(1,4)};
      injured = true;
      addNews(`${p.lastName} получил травму на тренировке: ${p.injury.type}.`, 'bad');
      break;
    }
  }

  if (p.positionTraining){
    p.positionTraining.weeks--;
    if (p.positionTraining.weeks <= 0){
      const target = p.positionTraining.target;
      p.position = target;
      p.overall = calcOverall(p.attributes, p.position);
      addNews(`Переобучение завершено: новая позиция — ${positionName(target)}.`, 'good');
      p.positionTraining = null;
    }
  }
  p.form = clamp(p.form + rnd(-1,2), 0, 100);
  p.overall = calcOverall(p.attributes, p.position);
  recalcValue();
  return {
    type:'sessions',
    sessions,
    gain: totalGain,
    attr: (sessions.find(s => s.gain > 0) || {}).focus || 'tactics',
    injured,
    fatigue
  };
}
function simulateReserveMatch(){
  const p = S.player, club = currentClub();
  if (!club || p.age > 22) return null;
  const rating = clamp(rnd(6.0, 8.2), 5, 9);
  const goalShare = GOAL_SHARE[p.position] || .1;
  const goals = Math.random() < goalShare * .65 ? 1 : 0;
  p.form = clamp(p.form + (rating*10 - p.form) * .1, 0, 100);
  p.trust = clamp(p.trust + .35, 0, 100);
  p.fatigue = clamp(p.fatigue + 5, 0, 100);
  return {rating, goals, assists:0, minutes:90};
}
function selectionChance(comp, opponent){
  const p = S.player, club = currentClub();
  if (!club) return 0;
  let x = (p.overall - (club.prestige - 10) + p.trust*.06 + p.form*.05 - 1) / 5;
  let c = 1 / (1 + Math.exp(-x));
  if (comp === 'cup') c += .12;
  if (comp === 'ucl') c -= .06;
  if (comp === 'friendly') c += .18;
  if (opponent && opponent.prestige < club.prestige - 12) c += .06;
  if (p.fatigue > 75) c -= .15;
  if (p.squadStatus === 'star') c += .15;
  if (p.squadStatus === 'academy' && p.overall < 80) c -= .12;
  if (p.overall >= 88) c += .05;
  if (p.age <= 18) c -= .03;
  return clamp(c, .02, .97);
}
function addStats(stats, m, comp){
  stats.apps += m.apps || 0;
  stats.starts += m.starts || 0;
  stats.minutes += m.minutes || 0;
  stats.goals += m.goals || 0;
  stats.assists += m.assists || 0;
  if (m.rating){ stats.ratingSum += m.rating; stats.ratingCount++; }
  stats.motm += m.motm ? 1 : 0;
  stats.yellow += m.yellow || 0;
  stats.red += m.red || 0;
  stats.cleanSheets += m.cleanSheet || 0;
  if (comp === 'league'){
    stats.leagueApps += m.apps || 0; stats.leagueGoals += m.goals || 0; stats.leagueAssists += m.assists || 0;
  } else if (comp === 'cup'){
    stats.cupApps += m.apps || 0; stats.cupGoals += m.goals || 0; stats.cupAssists += m.assists || 0;
  } else if (comp === 'ucl'){
    stats.uclApps += m.apps || 0; stats.uclGoals += m.goals || 0; stats.uclAssists += m.assists || 0;
  } else if (comp === 'national'){
    stats.nationalApps += m.apps || 0; stats.nationalGoals += m.goals || 0; stats.nationalAssists += m.assists || 0;
  }
}
const TEAMMATE_NAMES = ['Силва','Гарсия','Мюллер','Ковач','Дюпон','Росси','Сантос','Иванов','Ким','Окафор','Лопес','Новак','Фернандес','Шмидт','Морено','Костич','Альварес','Берг'];
const OPPONENT_NAMES = ['Смит','Джонсон','Мартинес','Родригес','Лебедев','Крус','Хан','Али','Перес','Томпсон','Браун','Диас','Мендес','Ривера','Давидс','Оливера'];
function randomPlayerName(pool, exclude){
  let n = pick(pool), guard = 0;
  while (exclude && n === exclude && guard++ < 6) n = pick(pool);
  return n;
}
function playMatch(comp, opponent, home, dateStr){
  const p = S.player, club = currentClub();
  const isFriendly = comp === 'friendly';
  let played = false, started = false, minutes = 0, reserve = null, suspended = false;
  if (p.injury){
    // unavailable
  } else if (p.suspension > 0){
    p.suspension--;
    suspended = true;
  } else {
    const chance = selectionChance(comp, opponent);
    if (Math.random() < chance){
      played = true; started = true; minutes = ri(66, 90);
    } else if (Math.random() < .35){
      played = true; minutes = ri(12, 35);
    } else {
      reserve = simulateReserveMatch();
    }
  }
  // Прайм игрока реально усиливает команду: 65 OVR — почти без бонуса, к 99 — до +14.
  const boost = played ? playerPrimeFactor() * 8 + (p.overall - club.prestige) * .06 + (p.captain ? 1.2 : 0) : 0;
  // Клуб, за который выступает игрок, всегда получает небольшую «ауру»:
  // чуть больше шансов на победы и трофеи, но без гарантий.
  const PLAYER_CLUB_EDGE = 2.2;
  // Дома играть заметно проще, на выезде — тяжелее. Но исход не гарантирован:
  // пуассоновские голы оставляют шанс и на домашнее поражение, и на выездную победу.
  const HOME_ADV = 6.5;
  const formWeight = comp === 'ucl' ? .30 : comp === 'cup' ? .12 : (comp === 'uel' || comp === 'uecl') ? .18 : .16;
  const myForm = formOf(club.id), oppForm = formOf(opponent.id);
  const teamS = club.prestige + boost + PLAYER_CLUB_EDGE + (home ? HOME_ADV : 0) + (p.form - 60) * .02 + (myForm.index - 50) * formWeight + rnd(-3.2, 3.2);
  const oppS = opponent.prestige + (home ? 0 : HOME_ADV) + (oppForm.index - 50) * formWeight + rnd(-3.2, 3.2);
  const diff = teamS - oppS;
  // Обычный футбольный счёт: в среднем около трёх мячей за матч.
  let gfL = clamp(1.55 + diff/17, .3, 3.8);
  let gaL = clamp(1.55 - diff/17, .3, 3.8);
  if (home){ gfL *= 1.10; gaL *= .90; }
  else { gfL *= .90; gaL *= 1.10; }
  const capped = capMatchGoals(poisson(gfL), poisson(gaL));
  const gf = capped.gf;
  const ga = capped.ga;

  const playerSide = home ? 'home' : 'away';
  const oppSide = home ? 'away' : 'home';
  const playerName = `${p.firstName} ${p.lastName}`;
  const mySquad = getSquad(club);
  const oppSquad = getSquad(opponent);
  const myPool = mySquad.map(x => x.name).filter(n => n !== playerName);
  const oppPool = oppSquad.map(x => x.name).filter(n => n !== playerName);
  const myScorePool = mySquad.filter(x => x.pos !== 'GK' && x.name !== playerName).map(x => x.name);
  const oppScorePool = oppSquad.filter(x => x.pos !== 'GK').map(x => x.name);
  const myPoolUse = myPool.length ? myPool : TEAMMATE_NAMES;
  const oppPoolUse = oppPool.length ? oppPool : OPPONENT_NAMES;
  const myScoreUse = myScorePool.length ? myScorePool : TEAMMATE_NAMES;
  const oppScoreUse = oppScorePool.length ? oppScorePool : OPPONENT_NAMES;
  const myName = (exclude) => randomPlayerName(myPoolUse, exclude || playerName);
  const oppName = (exclude) => randomPlayerName(oppPoolUse, exclude || playerName);
  const myScorer = (exclude) => randomPlayerName(myScoreUse, exclude || playerName);
  const oppScorer = (exclude) => randomPlayerName(oppScoreUse, exclude || playerName);
  const onMinute = played ? (started ? 0 : Math.max(1, 90 - minutes)) : 0;
  const offMinute = played ? (started ? Math.min(90, minutes) : 90) : 0;
  let goals = 0, assists = 0, rating = null, motm = false, yellow = false, red = false;
  let injuredNow = null;
  const events = [];
  const goalMinutes = [], assistMinutes = [];
  const gShare = GOAL_SHARE[p.position] || .1;
  const aShare = ASSIST_SHARE[p.position] || .1;
  const minuteFactor = played ? clamp(minutes/90, .12, 1) : 0;
  const ovrGoal = clamp(.45 + p.overall/70, .6, 1.8);
  const ovrAssist = clamp(.5 + p.overall/80, .65, 1.7);
  const posGoal = p.position === 'ST' ? 1.1 : p.position === 'CAM' ? 1.03 : 1;
  const posAssist = ['CAM','CM','LW','RW','LB','RB'].includes(p.position) ? 1.08 : 1;
  const goalChance = played ? clamp(gShare * (.7 + p.attributes.shooting*.006 + p.form*.002) * ovrGoal * posGoal * minuteFactor * PLAYER_FINISH_SCALE, 0, .5) : 0;
  const assistChance = played ? clamp(aShare * (.7 + p.attributes.passing*.006 + p.form*.002) * ovrAssist * posAssist * minuteFactor, 0, .78) : 0;

  for (let i=0;i<gf;i++){
    const minute = ri(1,90);
    const canInvolve = played && minute >= onMinute && minute <= offMinute;
    if (canInvolve && Math.random() < goalChance){
      goals++;
      goalMinutes.push(minute);
      const assist = myScorer();
      events.push({minute, type:'goal', team:playerSide, title:'Гол!', text:`${playerName} забивает!${assist ? ' Ассист: ' + assist + '.' : ''}`, playerGoal:true, scorer:playerName, assist:assist || null});
    } else if (canInvolve && Math.random() < assistChance){
      assists++;
      assistMinutes.push(minute);
      const scorer = myScorer();
      events.push({minute, type:'goal', team:playerSide, title:'Гол!', text:`${scorer} забивает после паса ${playerName}.`, playerAssist:true, scorer, assist:playerName});
    } else {
      const scorer = myScorer();
      const assist = Math.random() < .55 ? myScorer(scorer) : null;
      events.push({minute, type:'goal', team:playerSide, title:'Гол!', text:`Забивает ${scorer}${assist ? ' (ассист: ' + assist + ')' : ''}.`, scorer, assist:assist || null});
    }
  }
  for (let i=0;i<ga;i++){
    const minute = ri(1,90);
    const scorer = oppScorer();
    const assist = Math.random() < .5 ? oppScorer(scorer) : null;
    events.push({minute, type:'goal', team:oppSide, title:'Гол соперника', text:`${scorer} забивает${assist ? ' (ассист: ' + assist + ')' : ''}.`, scorer, assist:assist || null});
  }

  if (played){
    rating = 6.1 + goals*1.05 + assists*.65 + (gf>ga ? .45 : gf===ga ? .1 : -.25);
    if (['CB','LB','RB','GK'].includes(p.position) && ga === 0) rating += .45;
    if (minutes < 35) rating -= .15;
    rating = clamp(rating + rnd(-.5,.5), 4.5, 10);
    motm = rating >= 8.4 && gf >= ga;
    if (Math.random() < .022 + p.fatigue/1000) yellow = true;
    if (Math.random() < .0035){ red = true; p.suspension = ri(1,3); }
    if (yellow) events.push({minute:clamp(ri(onMinute, Math.max(onMinute,offMinute)),1,90), type:'yellow', team:playerSide, title:'Жёлтая карточка', text:`${playerName} получает жёлтую карточку.`});
    if (red) events.push({minute:clamp(ri(onMinute, Math.max(onMinute,offMinute)),1,90), type:'red', team:playerSide, title:'Красная карточка', text:`${playerName} удалён с поля.`});
    if (started && offMinute < 90) events.push({minute:offMinute, type:'sub', team:playerSide, title:'Замена', text:`${playerName} уходит с поля.`});
    if (!started) events.push({minute:onMinute, type:'sub', team:playerSide, title:'Замена', text:`${playerName} выходит на поле.`});

    const stat = {
      apps:1, starts:started?1:0, minutes, goals, assists, rating,
      motm, yellow:yellow?1:0, red:red?1:0,
      cleanSheet: (['CB','LB','RB','GK'].includes(p.position) && ga === 0) ? 1 : 0
    };
    if (!isFriendly){
      addStats(p.stats.season, stat, comp);
      addStats(p.stats.career, stat, comp);
    }
    p.fatigue = clamp(p.fatigue + minutes*.24, 0, 100);
    p.form = clamp(p.form + (rating*10 - p.form)*.28, 0, 100);
    p.trust = clamp(p.trust + (rating-6.6)*1.6 + (gf>ga ? 1 : -1), 0, 100);
    p.morale = clamp(p.morale + (gf>ga ? 2 : gf===ga ? 0 : -3) + goals*1.5, 0, 100);
    if (!isFriendly){
      p.reputation = clamp(p.reputation + goals*.18 + assists*.1 + (rating>=8 ? .22 : 0) + (comp==='ucl' ? goals*.12 : 0), 0, 100);
    }
    const injuryRisk = Math.min(.018, .0012 + p.fatigue/2600 + (100 - p.attributes.physical)/7000);
    if (Math.random() < injuryRisk){
      p.injury = {type:pick(INJURY_TYPES), weeks:ri(1,4)};
      injuredNow = p.injury.type;
      events.push({minute:clamp(ri(onMinute, Math.max(onMinute,offMinute)),1,90), type:'injury', team:playerSide, title:'Травма', text:`${playerName} получает повреждение.`});
      addNews(`${p.lastName} получил травму в матче: ${p.injury.type}.`, 'bad');
    }
    recalcValue();
  } else {
    for (let i=0;i<ri(1,3);i++){
      const side = Math.random() < .5 ? playerSide : oppSide;
      const nm = side === playerSide ? myName() : oppName();
      events.push({minute:ri(12,85), type:'yellow', team:side, title:'Жёлтая карточка', text:`${nm} получает жёлтую.`});
    }
  }

  let trainingPoints = 0;
  if (played){
    let pts = 2 + Math.round(minutes / 30) +
      Math.max(0, Math.round((rating - 6.2) * 3)) +
      goals * 3 + assists * 2 + (motm ? 3 : 0) +
      (gf > ga ? 2 : gf === ga ? 1 : 0);
    if (comp === 'ucl' || comp === 'cwc') pts += 2;
    else if (comp === 'cup' || comp === 'uefa') pts += 1;
    else if (comp === 'intercontinental') pts += 3;
    if (isFriendly) pts = Math.max(1, Math.round(pts * .5));
    trainingPoints = awardTrainingPoints(pts);
  } else if (reserve){
    trainingPoints = awardTrainingPoints(1 + (reserve.goals ? 2 : 0) + Math.max(0, Math.round((reserve.rating - 6.5) * 2)));
  }
  if (played && p.matches.length) p.matches[0].trainingPoints = trainingPoints;

  const teamPoss = clamp(Math.round(50 + diff*1.1 + rnd(-4,4)), 28, 72);
  const teamShots = gf*2 + ri(4,11);
  const oppShots = ga*2 + ri(3,10);
  const teamOnTarget = Math.min(teamShots, gf + ri(1,5));
  const oppOnTarget = Math.min(oppShots, ga + ri(1,5));
  const teamStats = {
    possession: teamPoss,
    shots: teamShots,
    onTarget: teamOnTarget,
    corners: ri(2,9),
    fouls: ri(6,16),
    xg: Math.round((gf*.85 + teamShots*.07 + rnd(-.2,.3))*10)/10
  };
  const oppStats = {
    possession: 100 - teamPoss,
    shots: oppShots,
    onTarget: oppOnTarget,
    corners: ri(2,9),
    fouls: ri(6,16),
    xg: Math.round((ga*.85 + oppShots*.07 + rnd(-.2,.3))*10)/10
  };

  let playerStats = {
    played:false, name:playerName, position:p.position, started:false, minutes:0,
    goals:0, assists:0, rating:null, onMinute:0, offMinute:0,
    goalMinutes:[], assistMinutes:[], shots:0, passes:0, keyPasses:0,
    dribbles:0, tackles:0, duels:0, distance:0, saves:0,
    suspended, injured:false
  };
  if (played){
    const passes = Math.round(minutes * ({GK:.3, CB:.5, LB:.6, RB:.6, CDM:.75, CM:.85, CAM:.85, LW:.7, RW:.7, ST:.6}[p.position] || .65) * (.8 + p.attributes.passing/100) * rnd(.8,1.2));
    const shots = Math.max(goals, 0) + ri(0,2) + (['ST','LW','RW','CAM'].includes(p.position) ? 1 : 0);
    const keyPasses = Math.max(assists, 0) + ri(0,2);
    const dribbles = Math.max(0, Math.round((p.attributes.dribbling/100) * rnd(1,5) * (minutes/90)));
    const tackles = Math.max(0, Math.round((p.attributes.defending/100) * rnd(1,4) * (minutes/90)));
    playerStats = {
      played:true, name:playerName, position:p.position, started, minutes,
      goals, assists, rating, onMinute, offMinute,
      goalMinutes, assistMinutes, shots, passes, keyPasses, dribbles, tackles,
      duels: tackles + ri(0,4),
      distance: Math.round((minutes/90) * (8.5 + p.attributes.stamina/22 + rnd(-.8,.8)) * 10)/10,
      saves: p.position === 'GK' ? Math.max(ga, ri(0,4)) : 0,
      suspended:false, injured:!!injuredNow, yellow, red
    };
    p.matches.unshift({
      date: dateStr, comp, opponent: opponent.name, home,
      gf, ga, goals, assists, rating, minutes, motm,
      detail: null
    });
    if (p.matches.length > 80) p.matches.length = 80;
    for (let i=12;i<p.matches.length;i++){ if (p.matches[i].detail) delete p.matches[i].detail; }
  }

  const detail = {
    comp, date: dateStr, home, playerSide, viewed: false,
    homeName: home ? club.name : opponent.name,
    awayName: home ? opponent.name : club.name,
    homeGoals: home ? gf : ga,
    awayGoals: home ? ga : gf,
    events: events.sort((a,b) => a.minute - b.minute),
    stats: {home: home ? teamStats : oppStats, away: home ? oppStats : teamStats},
    form: home
      ? {home:{text:myForm.text, index:myForm.index}, away:{text:oppForm.text, index:oppForm.index}}
      : {home:{text:oppForm.text, index:oppForm.index}, away:{text:myForm.text, index:myForm.index}},
    player: playerStats,
    trainingPoints
  };
  if (played && p.matches.length) p.matches[0].detail = detail;

  return {
    gf, ga, played, started, minutes, goals, assists, rating, motm, yellow, red,
    reserve, suspended, opponent: opponent.name, home, comp, club: club.name, detail,
    trainingPoints
  };
}
/* ---------------- форма команды ---------------- */
/* Форма собирается из последних матчей во всех турнирах. Индекс 0–100:
   победы и разница мячей поднимают его, поражения — опускают. */
let FORM_CACHE = null;
let RESULT_SEQ = 0;
function resetFormCache(){ FORM_CACHE = null; }
function nextResultSeq(){ return ++RESULT_SEQ; }
/* После загрузки сохранения продолжаем нумерацию результатов,
   чтобы свежие матчи не оказывались «старее» сохранённых. */
function syncResultSeq(){
  let max = RESULT_SEQ;
  const scan = arr => (arr || []).forEach(r => { if (r && r.seq && r.seq > max) max = r.seq; });
  if (S && S.season){
    if (S.season.league) scan(S.season.league.results);
    if (S.season.cup) scan(S.season.cup.ties);
    if (S.season.ucl) scan(S.season.ucl.results);
    [S.season.uefa, S.season.uecl, S.season.cwc].forEach(T => { if (T) scan(T.ties); });
  }
  RESULT_SEQ = max;
}
function resultPoints(gf, ga){ return gf > ga ? 3 : gf === ga ? 1 : 0; }
function collectClubResults(clubId){
  const out = [];
  if (!S || !S.season) return out;
  const L = S.season.league;
  if (L && L.results){
    L.results.forEach(r => {
      if (r.homeId === clubId) out.push({gf:r.hg, ga:r.ag, seq:r.seq || 0});
      else if (r.awayId === clubId) out.push({gf:r.ag, ga:r.hg, seq:r.seq || 0});
    });
  }
  const C = S.season.cup;
  if (C && C.ties){
    C.ties.forEach(t => {
      if (t.a === clubId) out.push({gf:t.scoreA, ga:t.scoreB, seq:t.seq || 0});
      else if (t.b === clubId) out.push({gf:t.scoreB, ga:t.scoreA, seq:t.seq || 0});
    });
  }
  const U = S.season.ucl;
  // первые матчи двухматчевых серий ещё не попали в results — учитываем их
  if (U && U.koTies){
    U.koTies.forEach(t => {
      if (t.leg1A == null || t.leg2A != null) return;
      if (t.a === clubId) out.push({gf:t.leg1A, ga:t.leg1B, seq:t.seq1 || 0});
      else if (t.b === clubId) out.push({gf:t.leg1B, ga:t.leg1A, seq:t.seq1 || 0});
    });
  }
  if (U && U.results){
    U.results.forEach(r => {
      if (r.a === clubId) out.push({gf:r.scoreA, ga:r.scoreB, seq:r.seq || 0});
      else if (r.b === clubId) out.push({gf:r.scoreB, ga:r.scoreA, seq:r.seq || 0});
    });
  }
  [S.season.uefa, S.season.uecl, S.season.cwc].forEach(T => {
    if (!T || !T.ties) return;
    T.ties.forEach(t => {
      if (t.a === clubId) out.push({gf:t.sa, ga:t.sb, seq:t.seq || 0});
      else if (t.b === clubId) out.push({gf:t.sb, ga:t.sa, seq:t.seq || 0});
    });
  });
  out.sort((a,b) => (a.seq || 0) - (b.seq || 0));
  return out;
}
function formOf(clubId){
  if (!FORM_CACHE) FORM_CACHE = {};
  if (FORM_CACHE[clubId]) return FORM_CACHE[clubId];
  const games = collectClubResults(clubId).slice(-6);
  if (!games.length){
    const neutral = {index:50, points:0, games:0, text:'—', hot:0};
    FORM_CACHE[clubId] = neutral;
    return neutral;
  }
  const points = games.reduce((a,g) => a + resultPoints(g.gf, g.ga), 0);
  const gd = games.reduce((a,g) => a + (g.gf - g.ga), 0);
  const raw = points / (games.length * 3) * 100 + clamp(gd, -8, 8) * 1.4;
  // по 1–2 матчам форма ещё не показательна — сглаживаем
  const reliability = Math.min(1, games.length / 4);
  const index = clamp(Math.round(50 + (raw - 50) * reliability), 0, 100);
  const text = games.map(g => g.gf > g.ga ? 'В' : g.gf === g.ga ? 'Н' : 'П').join('');
  const form = {index, points, games:games.length, text, hot:index - 50};
  FORM_CACHE[clubId] = form;
  return form;
}
function formStrength(club, weight){
  if (!club) return 60;
  return club.prestige + (formOf(club.id).index - 50) * (weight == null ? .16 : weight);
}
function pickWeighted(entries){
  const total = entries.reduce((a,e) => a + Math.max(.01, e.weight), 0);
  let r = Math.random() * total;
  for (let i=0;i<entries.length;i++){
    r -= Math.max(.01, entries[i].weight);
    if (r <= 0) return entries[i].id;
  }
  return entries[entries.length-1].id;
}
/* Вес в серии пенальти: решает форма, а не только статус клуба. */
function shootoutWeight(club){
  if (!club) return 40;
  // Клуб игрока чуть увереннее в серии пенальти.
  const edge = S && S.player && S.player.clubId === club.id ? 4 : 0;
  return Math.max(8, 40 + (club.prestige - 70) * 1.1 + (formOf(club.id).index - 50) * 1.6 + edge);
}
/* Счёт ближе к настоящему футболу: средний тотал около трёх мячей,
   топ-клуб против середняка забивает 3–4, а больше шести на двоих не бывает. */
function capMatchGoals(gf, ga){
  gf = clamp(Math.round(gf), 0, 6);
  ga = clamp(Math.round(ga), 0, 6);
  while (gf + ga > 6){
    if (gf >= ga && gf > 0) gf--;
    else if (ga > 0) ga--;
    else break;
  }
  return {gf, ga};
}
/* Насколько игрок в прайме усиливает свою команду. */
function playerPrimeFactor(){
  const p = S && S.player;
  if (!p) return 0;
  const ageF = p.age <= 20 ? .85 : p.age <= 23 ? .95 : p.age <= 30 ? 1 : p.age <= 33 ? .9 : .75;
  const ovrF = clamp((p.overall - 65) / 20, 0, 1.8);
  return ovrF * ageF;
}
function simulateAbstract(a, b, homeA, formWeight){
  const fw = formWeight == null ? .16 : formWeight;
  // «День матча»: даже топ-клуб может поймать плохой день и потерять очки с середняком.
  const sa = a.prestige + (formOf(a.id).index - 50) * fw + rnd(-3.6, 3.6);
  const sb = b.prestige + (formOf(b.id).index - 50) * fw + rnd(-3.6, 3.6);
  const diff = sa + (homeA ? 6.5 : 0) - sb;
  let gfL = clamp(1.55 + diff/17, .3, 3.8);
  let gaL = clamp(1.55 - diff/17, .3, 3.8);
  if (homeA){ gfL *= 1.10; gaL *= .90; }
  else { gfL *= .90; gaL *= 1.10; }
  const res = capMatchGoals(poisson(gfL), poisson(gaL));
  return res;
}
function simulateAbstractNat(a, b){
  const diff = a - b + rnd(-3, 3);
  const res = capMatchGoals(
    poisson(clamp(1.5 + diff/19, .3, 3.6)),
    poisson(clamp(1.5 - diff/19, .3, 3.6))
  );
  return {gf:res.gf, ga:res.ga};
}
function simulateLeagueRound(){
  const L = S.season.league;
  if (!L || L.round >= L.fixtures.length) return [];
  const fixtures = L.fixtures[L.round];
  const out = [];
  resetFormCache();
  const dateStr = matchDayLabel('league');
  const roundNo = L.round + 1;
  fixtures.forEach(([homeId, awayId]) => {
    const home = CLUB_BY_ID[homeId], away = CLUB_BY_ID[awayId];
    let hg, ag, pm = null;
    if (S.player.clubId === homeId || S.player.clubId === awayId){
      const playerHome = S.player.clubId === homeId;
      const opp = playerHome ? away : home;
      pm = playMatch('league', opp, playerHome, dateStr);
      hg = playerHome ? pm.gf : pm.ga;
      ag = playerHome ? pm.ga : pm.gf;
      out.push(pm);
      creditPlayerMatch(L, pm, S.player.clubId, playerHome ? awayId : homeId);
    } else {
      const res = simulateAbstract(home, away, true);
      hg = res.gf; ag = res.ga;
      creditAbstractGoals(L, homeId, hg);
      creditAbstractGoals(L, awayId, ag);
    }
    updateTable(L.table, homeId, awayId, hg, ag);
    L.results.push({round:roundNo, homeId, awayId, hg, ag, seq:nextResultSeq()});
  });
  L.round++;
  return out;
}
function simulateLeagueRoundAbstract(L){
  if (L.round >= L.fixtures.length) return;
  const fixtures = L.fixtures[L.round];
  const roundNo = L.round + 1;
  fixtures.forEach(([homeId, awayId]) => {
    const res = simulateAbstract(CLUB_BY_ID[homeId], CLUB_BY_ID[awayId], true);
    updateTable(L.table, homeId, awayId, res.gf, res.ga);
    creditAbstractGoals(L, homeId, res.gf);
    creditAbstractGoals(L, awayId, res.ga);
    L.results.push({round:roundNo, homeId, awayId, hg:res.gf, ag:res.ga, seq:nextResultSeq()});
  });
  L.round++;
}
function simulateCupRound(){
  const C = S.season.cup;
  if (!C || C.winner) return [];
  const teams = C.teams.slice();
  for (let i=teams.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [teams[i],teams[j]] = [teams[j],teams[i]];
  }
  const pairs = [];
  for (let i=0;i<teams.length;i+=2) pairs.push([teams[i], teams[i+1]]);
  const winners = [];
  const playerMatches = [];
  resetFormCache();
  const dateStr = matchDayLabel('cup');
  pairs.forEach(([aId, bId]) => {
    if (!bId){ winners.push(aId); return; }
    const a = CLUB_BY_ID[aId], b = CLUB_BY_ID[bId];
    let scoreA, scoreB, pm = null;
    const involves = !S.season.cupTied && (S.player.clubId === aId || S.player.clubId === bId);
    if (involves){
      const playerIsA = S.player.clubId === aId;
      const playerHome = Math.random() < .5;
      const opp = playerIsA ? b : a;
      pm = playMatch('cup', opp, playerHome, dateStr);
      if (playerIsA){ scoreA = pm.gf; scoreB = pm.ga; }
      else { scoreA = pm.ga; scoreB = pm.gf; }
      playerMatches.push(pm);
    } else {
      const res = simulateAbstract(a, b, true);
      scoreA = res.gf; scoreB = res.ga;
    }
    let winner;
    if (scoreA > scoreB) winner = aId;
    else if (scoreB > scoreA) winner = bId;
    else winner = Math.random() < .5 ? aId : bId;
    winners.push(winner);
    C.ties.push({round:C.round, a:aId, b:bId, scoreA, scoreB, winner, seq:nextResultSeq()});
  });
  C.teams = winners;
  C.round++;
  if (C.teams.length === 1){
    C.winner = C.teams[0];
    addNews(`Кубок страны выиграл ${CLUB_BY_ID[C.winner].name}.`, 'good');
  }
  return playerMatches;
}
function simulateUCLLeagueRound(){
  const U = S.season.ucl;
  if (!U || U.stage !== 'league') return [];
  if (U.round >= U.fixtures.length) return [];
  const fixtures = U.fixtures[U.round];
  const playerMatches = [];
  resetFormCache();
  const dateStr = matchDayLabel('ucl');

  fixtures.forEach(([homeId, awayId]) => {
    const home = CLUB_BY_ID[homeId], away = CLUB_BY_ID[awayId];
    let hg, ag, pm = null;
    const involves = U.playerClubId && (homeId === U.playerClubId || awayId === U.playerClubId);
    if (involves){
      const playerHome = U.playerClubId === homeId;
      const opp = playerHome ? away : home;
      pm = playMatch('ucl', opp, playerHome, dateStr);
      if (playerHome){ hg = pm.gf; ag = pm.ga; }
      else { hg = pm.ga; ag = pm.gf; }
      playerMatches.push(pm);
    } else {
      const res = simulateAbstract(home, away, true, .30);
      hg = res.gf; ag = res.ga;
    }
    updateTable(U.table, homeId, awayId, hg, ag);
    const fh = formOf(homeId), fa = formOf(awayId);
    U.results.push({stage:'league', a:homeId, b:awayId, scoreA:hg, scoreB:ag,
      formA:fh.text, formB:fa.text, formAIndex:fh.index, formBIndex:fa.index,
      seq:nextResultSeq()});
  });

  U.round++;
  if (U.round >= U.fixtures.length){
    const standings = sortedTable({table:U.table});
    U.top8 = standings.slice(0,8).map(r => r.clubId);
    U.playoffSeeds = standings.slice(8,24).map(r => r.clubId);
    U.koTeams = U.top8.slice();
    if (U.playerClubId && !standings.slice(0,24).some(r => r.clubId === U.playerClubId)){
      U.playerClubId = null;
      addNews('Клуб не прошёл в плей-офф Лиги чемпионов.', 'info');
    }
    U.stage = 'playoff';
    addNews('Лига чемпионов: топ-8 напрямую в 1/8, команды 9–24 сыграют в плей-офф.', 'info');
  }
  return playerMatches;
}
function uclPairsForStage(stage){
  const U = S.season.ucl;
  if (stage === 'playoff'){
    const seeds = U.playoffSeeds || [];
    const pairs = [];
    for (let i=0;i<8;i++){
      if (seeds[i] && seeds[15-i]) pairs.push([seeds[i], seeds[15-i]]);
    }
    return pairs;
  }
  const teams = U.koTeams || [];
  const pairs = [];
  for (let i=0;i+1<teams.length;i+=2) pairs.push([teams[i], teams[i+1]]);
  return pairs;
}
function simulateUCLTwoLegStage(stage){
  const U = S.season.ucl;
  if (!U || U.stage !== stage) return [];
  const playerMatches = [];
  resetFormCache();
  const dateStr = matchDayLabel('ucl');

  if (U.leg === 1){
    const pairs = uclPairsForStage(stage);
    U.koTies = pairs.map(([a,b]) => ({
      a, b, leg1A:0, leg1B:0, leg2A:null, leg2B:null,
      aggA:0, aggB:0, winner:null
    }));

    U.koTies.forEach(tie => {
      const a = CLUB_BY_ID[tie.a], b = CLUB_BY_ID[tie.b];
      if (!a || !b) return;
      let scoreA, scoreB;
      const involves = U.playerClubId && (a.id === U.playerClubId || b.id === U.playerClubId);
      if (involves){
        const playerIsA = U.playerClubId === a.id;
        // Первый матч — в гостях у команды A, дома играет B
        const pm = playMatch('ucl', playerIsA ? b : a, !playerIsA, dateStr);
        playerMatches.push(pm);
        // Счёт всегда пишем в порядке команд A:B. pm.gf — голы команды игрока.
        scoreA = playerIsA ? pm.gf : pm.ga;
        scoreB = playerIsA ? pm.ga : pm.gf;
      } else {
        const res = simulateAbstract(b, a, true, .30);
        scoreB = res.gf;
        scoreA = res.ga;
      }
      tie.leg1A = scoreA;
      tie.leg1B = scoreB;
      tie.aggA = scoreA;
      tie.aggB = scoreB;
      tie.seq1 = nextResultSeq();
    });

    U.leg = 2;
    addNews('Лига чемпионов: первые матчи плей-офф сыграны. Впереди ответные.', 'info');
    return playerMatches;
  }

  const ties = U.koTies || [];
  const winners = [];
  ties.forEach(tie => {
    const a = CLUB_BY_ID[tie.a], b = CLUB_BY_ID[tie.b];
    if (!a || !b){ if (a) winners.push(a.id); return; }
    let scoreA, scoreB;
    const involves = U.playerClubId && (a.id === U.playerClubId || b.id === U.playerClubId);
    if (involves){
      const playerIsA = U.playerClubId === a.id;
      // Ответный матч — дома у команды A
      const pm = playMatch('ucl', playerIsA ? b : a, playerIsA, dateStr);
      playerMatches.push(pm);
      scoreA = playerIsA ? pm.gf : pm.ga;
      scoreB = playerIsA ? pm.ga : pm.gf;
    } else {
      const res = simulateAbstract(a, b, true, .30);
      scoreA = res.gf;
      scoreB = res.ga;
    }
    tie.leg2A = scoreA;
    tie.leg2B = scoreB;
    tie.aggA += scoreA;
    tie.aggB += scoreB;
    if (tie.aggA > tie.aggB) tie.winner = tie.a;
    else if (tie.aggB > tie.aggA) tie.winner = tie.b;
    else {
      // ничья по сумме — серия пенальти, где вес клуба зависит от формы
      tie.penalties = true;
      tie.winner = pickWeighted([
        {id:tie.a, weight:shootoutWeight(a)},
        {id:tie.b, weight:shootoutWeight(b)}
      ]);
    }
    winners.push(tie.winner);

    const fa = formOf(tie.a), fb = formOf(tie.b);
    U.results.push({
      stage, a:tie.a, b:tie.b,
      scoreA:tie.aggA, scoreB:tie.aggB, winner:tie.winner,
      leg1A:tie.leg1A, leg1B:tie.leg1B, leg2A:tie.leg2A, leg2B:tie.leg2B,
      penalties:!!tie.penalties, formA:fa.text, formB:fb.text,
      formAIndex:fa.index, formBIndex:fb.index, seq:nextResultSeq()
    });
  });

  U.koTeams = winners;
  if (U.playerClubId && !winners.includes(U.playerClubId) && !(stage === 'playoff' && (U.top8 || []).includes(U.playerClubId))){
    U.playerClubId = null;
    addNews('Клуб выбыл из Лиги чемпионов.', 'info');
  }

  if (stage === 'playoff'){
    const unseeded = winners.slice();
    for (let i=unseeded.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [unseeded[i],unseeded[j]] = [unseeded[j],unseeded[i]];
    }
    const pairs = [];
    (U.top8 || []).forEach((seedId, i) => {
      if (unseeded[i]) pairs.push([seedId, unseeded[i]]);
    });
    U.koTeams = pairs.flat();
    U.stage = 'r16';
    U.leg = 1;
    addNews('Лига чемпионов: плей-офф завершён, жеребьёвка 1/8 финала.', 'info');
  } else if (stage === 'sf'){
    U.stage = 'final';
    U.leg = 1;
    addNews('Лига чемпионов: финалисты определены.', 'info');
  } else {
    U.stage = stage === 'r16' ? 'qf' : 'sf';
    U.leg = 1;
    addNews(`Лига чемпионов: ${stage === 'r16' ? '1/8' : '1/4'} финала завершён.`, 'info');
  }

  return playerMatches;
}
function simulateUCLKnockout(stage){
  const U = S.season.ucl;
  if (!U || U.stage !== stage) return [];
  const teams = U.koTeams.slice();
  const winners = [];
  const playerMatches = [];
  resetFormCache();
  const dateStr = matchDayLabel('ucl');
  const fw = stage === 'final' ? .38 : .30;
  for (let i=0;i<teams.length;i+=2){
    const a = CLUB_BY_ID[teams[i]], b = CLUB_BY_ID[teams[i+1]];
    if (!a || !b){ if (a) winners.push(a.id); continue; }
    let scoreA, scoreB, pm = null;
    const involves = U.playerClubId && (a.id === U.playerClubId || b.id === U.playerClubId);
    if (involves){
      const playerIsA = a.id === U.playerClubId;
      // «Дома» играет команда в лучшей форме, а не просто более статусная
      const home = formStrength(a, .30) >= formStrength(b, .30);
      const playerHome = playerIsA ? home : !home;
      const opp = playerIsA ? b : a;
      pm = playMatch('ucl', opp, playerHome, dateStr);
      if (playerIsA){ scoreA = pm.gf; scoreB = pm.ga; }
      else { scoreA = pm.ga; scoreB = pm.gf; }
      playerMatches.push(pm);
    } else {
      const res = simulateAbstract(a, b, formStrength(a, .30) >= formStrength(b, .30), fw);
      scoreA = res.gf; scoreB = res.ga;
    }
    let winner;
    if (scoreA > scoreB) winner = a.id;
    else if (scoreB > scoreA) winner = b.id;
    else {
      winner = pickWeighted([
        {id:a.id, weight:shootoutWeight(a)},
        {id:b.id, weight:shootoutWeight(b)}
      ]);
    }
    winners.push(winner);
    const fa = formOf(a.id), fb = formOf(b.id);
    U.results.push({stage, a:a.id, b:b.id, scoreA, scoreB, winner,
      penalties: scoreA === scoreB, formA:fa.text, formB:fb.text,
      formAIndex:fa.index, formBIndex:fb.index, seq:nextResultSeq()});
  }
  U.koTeams = winners;
  if (U.playerClubId && !winners.includes(U.playerClubId)){
    U.playerClubId = null;
    addNews('Клуб выбыл из Лиги чемпионов.', 'info');
  }
  if (stage === 'final'){
    U.winner = winners[0] || null;
    U.stage = 'done';
    if (U.winner){
      const wf = formOf(U.winner);
      const last = U.results.filter(r => r.stage === 'final').slice(-1)[0];
      const line = last ? ` (${last.scoreA}:${last.scoreB}${last.penalties ? ', по пенальти' : ''})` : '';
      addNews(`Лига чемпионов: победитель — ${CLUB_BY_ID[U.winner].name}${line}. Форма чемпиона: ${wf.text} · индекс ${wf.index}.`, 'good');
    }
  } else {
    U.stage = stage === 'r16' ? 'qf' : stage === 'qf' ? 'sf' : 'final';
    addNews(`Лига чемпионов: стадия ${stage === 'r16' ? '1/4 финала' : stage === 'qf' ? '1/2 финала' : 'финал'} определена.`, 'info');
  }
  return playerMatches;
}
function simulateUCLWeek(stage){
  const U = S.season.ucl;
  if (!U) return [];
  if (stage === 'league') return simulateUCLLeagueRound();
  if (['playoff','r16','qf','sf'].includes(stage)) return simulateUCLTwoLegStage(stage);
  return simulateUCLKnockout('final');
}
function nationalSelectionChance(){
  const p = S.player;
  const strength = nationOf(p.country);
  const x = (p.overall - (strength - 8) + p.reputation*.06) / 4;
  return clamp(1/(1+Math.exp(-x)), .02, .98);
}
function playNationalMatch(opponentName, opponentStrength, comp, dateStr){
  const p = S.player;
  const strength = nationOf(p.country);
  const available = !p.injury && p.suspension <= 0;
  const called = available && (p.overall >= strength - 14 || (p.reputation >= 30 && p.overall >= strength - 17));
  // Звезда сборной в прайме тащит команду: к 99 OVR — до +14 к силе.
  const star = called ? playerPrimeFactor() * 8 : 0;
  // Если игрок в обойме, сборная тоже получает небольшой бонус.
  const diff = strength + star + (called ? 1.5 : 0) + 2 - opponentStrength + rnd(-3, 3);
  const capped = capMatchGoals(
    poisson(clamp(1.55 + diff/19, .3, 3.6)),
    poisson(clamp(1.55 - diff/19, .3, 3.6))
  );
  const gf = capped.gf;
  const ga = capped.ga;
  let played = false, started = false, minutes = 0, goals = 0, assists = 0, rating = null;
  const goalMinutes = [], assistMinutes = [];
  if (called && Math.random() < nationalSelectionChance()){
    played = true;
    started = Math.random() < .6;
    minutes = started ? ri(60,90) : ri(12,35);
    const gShare = GOAL_SHARE[p.position] || .1;
    const aShare = ASSIST_SHARE[p.position] || .1;
    const minuteFactor = clamp(minutes/90, .12, 1);
    const ovrGoal = clamp(.45 + p.overall/70, .6, 1.8);
    const ovrAssist = clamp(.5 + p.overall/80, .65, 1.7);
    const posGoal = p.position === 'ST' ? 1.1 : p.position === 'CAM' ? 1.03 : 1;
    const posAssist = ['CAM','CM','LW','RW','LB','RB'].includes(p.position) ? 1.08 : 1;
    const pGoal = clamp(gShare * (.7 + p.attributes.shooting*.006 + p.form*.002) * ovrGoal * posGoal * minuteFactor * PLAYER_FINISH_SCALE, 0, .5);
    const pAssist = clamp(aShare * (.7 + p.attributes.passing*.006 + p.form*.002) * ovrAssist * posAssist * minuteFactor, 0, .74);
    for (let i=0;i<gf;i++){
      if (Math.random() < pGoal){ goals++; goalMinutes.push(ri(1,90)); }
      else if (Math.random() < pAssist){ assists++; assistMinutes.push(ri(1,90)); }
    }
    rating = clamp(6.1 + goals*1.05 + assists*.65 + (gf>ga ? .4 : gf===ga ? .05 : -.2) + rnd(-.5,.5), 4.5, 10);
    if (p.national.caps === 0) addNews(`Дебют за сборную ${p.country}!`, 'good');
    p.national.caps++;
    p.national.goals += goals;
    p.national.assists += assists;
    const stat = {
      apps:1, starts:started?1:0, minutes, goals, assists, rating,
      motm:rating >= 8.4 && gf >= ga, yellow:0, red:0, cleanSheet:0
    };
    addStats(p.stats.season, stat, comp || 'national');
    addStats(p.stats.career, stat, comp || 'national');
    p.form = clamp(p.form + (rating*10 - p.form)*.18, 0, 100);
    p.reputation = clamp(p.reputation + goals*.25 + assists*.12 + (rating>=8 ? .2 : 0), 0, 100);
    p.morale = clamp(p.morale + (gf>ga ? 3 : gf===ga ? 0 : -2), 0, 100);
    p.fatigue = clamp(p.fatigue + minutes*.18, 0, 100);
    p.matches.unshift({
      date:dateStr, comp:'national', opponent:opponentName, home:true,
      gf, ga, goals, assists, rating, minutes, motm:rating>=8.4 && gf>=ga
    });
  }
  const playerName = `${p.firstName} ${p.lastName}`;
  const events = [];
  const usedNames = new Set();
  const teamName = () => { let n = pick(TEAMMATE_NAMES), g = 0; while (usedNames.has(n) && g++ < 6) n = pick(TEAMMATE_NAMES); usedNames.add(n); return n; };
  const oppName = () => { let n = pick(OPPONENT_NAMES), g = 0; while (usedNames.has(n) && g++ < 6) n = pick(OPPONENT_NAMES); usedNames.add(n); return n; };
  let pg = goals, pa = assists;
  const gm = goalMinutes.slice(), am = assistMinutes.slice();
  for (let i=0;i<gf;i++){
    const minute = gm.length ? gm.shift() : ri(1,90);
    if (pg > 0){ pg--; events.push({minute, type:'goal', team:'home', title:'Гол!', text:`${playerName} забивает!`, scorer:playerName, assist:null, playerGoal:true}); }
    else if (pa > 0){ pa--; const scorer = teamName(); events.push({minute, type:'goal', team:'home', title:'Гол!', text:`${scorer} забивает после паса ${playerName}.`, scorer, assist:playerName, playerAssist:true}); }
    else { const scorer = teamName(); const assist = Math.random() < .5 ? teamName() : null; events.push({minute, type:'goal', team:'home', title:'Гол!', text:`Забивает ${scorer}${assist ? ' (ассист: ' + assist + ')' : ''}.`, scorer, assist}); }
  }
  for (let i=0;i<ga;i++){
    const minute = ri(1,90), scorer = oppName(), assist = Math.random() < .5 ? oppName() : null;
    events.push({minute, type:'goal', team:'away', title:'Гол соперника', text:`${scorer} забивает${assist ? ' (ассист: ' + assist + ')' : ''}.`, scorer, assist});
  }
  events.sort((a,b) => a.minute - b.minute);
  const teamPoss = clamp(Math.round(50 + diff*1.1 + rnd(-4,4)), 28, 72);
  const teamShots = gf*2 + ri(4,11), oppShots = ga*2 + ri(3,10);
  const teamStats = {possession:teamPoss, shots:teamShots, onTarget:Math.min(teamShots, gf + ri(1,5)), corners:ri(2,9), fouls:ri(6,16), xg:Math.round((gf*.85 + teamShots*.07 + rnd(-.2,.3))*10)/10};
  const oppStats = {possession:100 - teamPoss, shots:oppShots, onTarget:Math.min(oppShots, ga + ri(1,5)), corners:ri(2,9), fouls:ri(6,16), xg:Math.round((ga*.85 + oppShots*.07 + rnd(-.2,.3))*10)/10};
  const playerStats = {
    played, name:playerName, position:p.position, started, minutes, goals, assists, rating,
    onMinute: played ? (started ? 0 : Math.max(1,90-minutes)) : 0,
    offMinute: played ? (started ? Math.min(90,minutes) : 90) : 0,
    goalMinutes, assistMinutes,
    shots: Math.max(goals,0) + ri(0,2),
    passes: Math.round(minutes * .65 * (.8 + p.attributes.passing/100) * rnd(.8,1.2)),
    keyPasses: Math.max(assists,0) + ri(0,2),
    dribbles: Math.round((p.attributes.dribbling/100) * rnd(1,4) * (minutes/90)),
    tackles: Math.round((p.attributes.defending/100) * rnd(1,3) * (minutes/90)),
    duels: 0,
    distance: Math.round((minutes/90) * (8.5 + p.attributes.stamina/22) * 10)/10,
    saves: 0, suspended:false, injured:false, yellow:false, red:false
  };
  playerStats.duels = playerStats.tackles + ri(0,3);
  const detail = {
    comp: comp || 'national', date: dateStr, home:true, playerSide:'home',
    homeName:p.country, awayName:opponentName, homeGoals:gf, awayGoals:ga,
    events, stats:{home:teamStats, away:oppStats}, player:playerStats, trainingPoints:0
  };
  if (played && p.matches.length && p.matches[0].comp === 'national' && p.matches[0].opponent === opponentName) p.matches[0].detail = detail;

  const trainingPoints = played
    ? awardTrainingPoints(2 + Math.round(minutes / 30) +
        Math.max(0, Math.round((rating - 6.2) * 3)) +
        goals * 3 + assists * 2 +
        (gf > ga ? 2 : gf === ga ? 1 : 0) + 2)
    : 0;
  detail.trainingPoints = trainingPoints;
  return {called, played, gf, ga, goals, assists, rating, minutes, opponent:opponentName, trainingPoints, detail};
}
function simulateInternational(){
  const p = S.player;
  const others = Object.keys(NATIONS).filter(n => n !== p.country);
  const opp = pick(others);
  const res = playNationalMatch(opp, NATIONS[opp], 'national', dateLabel(S.season.dateISO));
  if (res.called){
    addNews(`Сборная ${p.country}: ${res.gf}:${res.ga} против ${opp}. ${res.played ? (res.goals ? 'Гол: ' + res.goals + '. ' : '') + 'Оценка ' + res.rating.toFixed(1) : 'Без выхода на поле'}.`, res.gf>=res.ga?'good':'info');
  } else {
    addNews(`Сборная ${p.country} сыграла ${res.gf}:${res.ga} с ${opp}. Игрок не вызван.`, 'info');
    if (nationalSelectionChance() > .3 && Math.random() < .35){
      addNews(`СМИ: тренер сборной ${p.country} следит за ${playerFullName(p)}.`, 'info');
    }
  }
  return res;
}

/* ============================================================
   MEDIA / INTERVIEWS / RUMOURS
   ============================================================ */
function mediaEvent(type, title, text, options, source){
  return {id:Date.now()+ri(0,9999), type, title, text, source:source||'СМИ', options};
}
function mediaOption(label, reply, effect){
  return {label, reply:reply||'', effect:effect||{}};
}
function interviewMediaEvent(last){
  const win = last.gf > last.ga, draw = last.gf === last.ga;
  const result = win ? 'победу' : draw ? 'ничью' : 'поражение';
  return mediaEvent('interview', 'Интервью после матча',
    `Журналисты просят прокомментировать ${result} в матче с ${last.opponent} (${last.gf}:${last.ga}).`,
    [
      mediaOption('Поблагодарить команду','«Это заслуга всей команды и тренера».',{trust:4,morale:3,followers:800,reputation:.2}),
      mediaOption('Заявить об амбициях','«Я хочу выигрывать всё. Личные цели — часть пути».',{reputation:1,followers:3500,trust:-2}),
      mediaOption('Ответить критикам','«Пусть говорят. Я отвечаю на поле».',{reputation:.5,followers:5000,trust:-4,morale:1})
    ], 'Пресса');
}
function pressMediaEvent(oppName){
  return mediaEvent('press', 'Пресс-конференция',
    `Впереди важный матч${oppName && oppName !== 'важный матч' ? ' с ' + oppName : ''}. Журналисты спрашивают о настрое команды.`,
    [
      mediaOption('Говорить о команде','«Мы готовимся как единый коллектив».',{trust:3,morale:2,reputation:.1}),
      mediaOption('Пообещать победу','«Мы выйдем и победим».',{followers:3000,reputation:1,trust:-1}),
      mediaOption('Уйти от ответа','«Всё покажет игра».',{reputation:.2})
    ], 'Пресс-конференция');
}
function conflictMediaEvent(){
  const p = S.player;
  return mediaEvent('conflict', 'Конфликт с тренером',
    `Тренер недоволен твоей игрой и поведением. Доверие: ${Math.round(p.trust)}/100.`,
    [
      mediaOption('Извиниться и работать','«Я всё понял. Буду доказывать на тренировках».',{trust:9,morale:2}),
      mediaOption('Отстоять позицию','«Я вижу игру иначе».',{trust:-5,reputation:1,followers:1500,morale:-1}),
      mediaOption('Попросить трансфер','«Если так — мне лучше уйти».',{trust:-12,morale:-5,transferRequested:true})
    ], 'Клуб');
}
function teammateConflictMediaEvent(){
  return mediaEvent('teammate', 'Ссора с одноклубником',
    'В прессе появилась информация о конфликте с партнёром по команде. Раздевалка напряжена.',
    [
      mediaOption('Поговорить лично','«Мы всё обсудили и идём дальше».',{trust:3,morale:2}),
      mediaOption('Публично извиниться','«Я был неправ».',{reputation:1,morale:1,followers:800}),
      mediaOption('Перевести всё в шутку','«Мы просто поспорили о футболе».',{followers:1500,trust:-1})
    ], 'Раздевалка');
}
function fansMediaEvent(last){
  const win = last.gf > last.ga;
  return mediaEvent('fans', 'Реакция фанатов',
    win ? 'После крупной победы фанаты ждут твоей реакции.' : 'После поражения фанаты недовольны игрой команды.',
    [
      mediaOption('Поблагодарить болельщиков','«Вы — наша сила».',{followers:2500,morale:3}),
      mediaOption('Призвать к терпению','«Нужно время».',{trust:2,morale:1}),
      mediaOption('Не обращать внимания','«Я не читаю комментарии».',{followers:-1200,morale:-2})
    ], 'Фанаты');
}
function provocationMediaEvent(){
  return mediaEvent('press', 'Провокация журналиста',
    'Журналист спрашивает, не считаешь ли ты себя больше тренера.',
    [
      mediaOption('Ответить с юмором','«Тренер пока главнее — но я учусь».',{followers:2200,reputation:.6,morale:2}),
      mediaOption('Жёстко ответить','«Я не обсуждаю решения тренера с прессой».',{followers:3500,reputation:.3,trust:-2}),
      mediaOption('Промолчать','«Без комментариев».',{trust:1})
    ], 'Пресса');
}
function fanProtestMediaEvent(last){
  return mediaEvent('fans', 'Недовольство фанатов',
    `После матча с ${last.opponent} (${last.gf}:${last.ga}) фанаты требуют объяснений.`,
    [
      mediaOption('Выйти к фанатам','«Я с вами. Мы исправим это».',{followers:3000,morale:3,trust:1}),
      mediaOption('Призвать к терпению','«Нужно время».',{trust:3,morale:1}),
      mediaOption('Игнорировать','«Это часть футбола».',{followers:-1500,morale:-2})
    ], 'Фанаты');
}
function teammatePraiseMediaEvent(){
  return mediaEvent('interview', 'Одноклубник хвалит',
    'Партнёр по команде публично назвал тебя лучшим в раздевалке.',
    [
      mediaOption('Поблагодарить','«Это заслуга всей команды».',{trust:3,morale:3,followers:1200}),
      mediaOption('Скромно согласиться','«Приятно слышать».',{reputation:.8,morale:2}),
      mediaOption('Забрать внимание','«Я и есть лидер этой команды».',{followers:3000,reputation:.5,trust:-3})
    ], 'Раздевалка');
}
function scandalMediaEvent(){
  return mediaEvent('scandal', 'Скандал в прессе',
    'Таблоиды пишут о твоей вечеринке после матча. Репутация под ударом.',
    [
      mediaOption('Публично извиниться','«Это была ошибка, я сделаю выводы».',{reputation:-1,followers:1000,trust:1}),
      mediaOption('Отрицать всё','«Это ложь».',{reputation:-3,followers:3500,trust:-2}),
      mediaOption('Судиться с изданием','«Мои юристы разберутся».',{reputation:1,followers:2000,money:-50000})
    ], 'Таблоид');
}
function nextOpponentForBigMatch(){
  if (!S || !S.season || !S.season.calendar) return null;
  const cal = S.season.calendar[S.season.weekIndex];
  if (!cal) return null;
  if (cal.ucl || cal.cup) return 'важный матч';
  const L = S.season.league;
  if (!L) return null;
  const fixtures = L.fixtures[L.round];
  if (!fixtures) return null;
  const tie = fixtures.find(([h,a]) => h === S.player.clubId || a === S.player.clubId);
  if (!tie) return null;
  const opp = CLUB_BY_ID[tie[0] === S.player.clubId ? tie[1] : tie[0]];
  const club = currentClub();
  return opp && club && opp.prestige >= club.prestige + 6 ? opp.name : null;
}
function maybeCreateMediaEvent(summary){
  if (!S || !S.season || S.season.phase !== 'season') return null;
  if (S.season.mediaEvent) return S.season.mediaEvent;
  const p = S.player;
  const played = (summary.matches || []).filter(m => m && m.played);
  const last = played[0] || null;
  const r = Math.random();
  const big = nextOpponentForBigMatch();
  let event = null;
  if (p.trust < 30 && r < .18) event = conflictMediaEvent();
  else if (p.trust < 45 && r < .08) event = conflictMediaEvent();
  else if (r < .07) event = teammateConflictMediaEvent();
  else if (r < .13) event = provocationMediaEvent();
  else if (last && last.gf < last.ga && r < .23) event = fanProtestMediaEvent(last);
  else if (r < .17) event = teammatePraiseMediaEvent();
  else if (last && (last.rating >= 8 || last.rating <= 5.5) && r < .38) event = interviewMediaEvent(last);
  else if (last && r < .20) event = interviewMediaEvent(last);
  else if (big && r < .28) event = pressMediaEvent(big);
  else if (last && Math.abs(last.gf - last.ga) >= 2 && r < .28) event = fansMediaEvent(last);
  else if (p.reputation >= 55 && r < .10) event = scandalMediaEvent();
  if (event){
    S.season.mediaEvent = event;
    addNews(`СМИ: ${event.title.toLowerCase()} — ждут твоей реакции.`, 'info');
  }
  return event;
}
function resolveMediaEvent(index){
  if (!S || !S.season || !S.season.mediaEvent) return;
  const event = S.season.mediaEvent;
  const opt = event.options[index];
  if (!opt) return;
  const p = S.player, e = opt.effect || {};
  p.morale = clamp(p.morale + (e.morale || 0), 0, 100);
  p.trust = clamp(p.trust + (e.trust || 0), 0, 100);
  p.reputation = clamp(p.reputation + (e.reputation || 0), 0, 100);
  if (e.followers > 0) addFollowers(e.followers, .5);
  else if (e.followers < 0){
    const f = p.followers, n = Math.abs(e.followers);
    f.instagram = Math.max(0, (f.instagram || 0) - Math.round(n*.38));
    f.tiktok = Math.max(0, (f.tiktok || 0) - Math.round(n*.27));
    f.youtube = Math.max(0, (f.youtube || 0) - Math.round(n*.22));
    f.telegram = Math.max(0, (f.telegram || 0) - Math.round(n*.13));
  }
  if (e.money) p.money += e.money;
  if (e.transferRequested) p.transferRequested = true;
  addNews(`${event.title}: ${opt.label}.${opt.reply ? ' ' + opt.reply : ''}`, 'info');
  p.mediaLog = p.mediaLog || [];
  p.mediaLog.unshift({season:S.season.year, week:S.season.weekIndex, type:event.type, title:event.title, choice:opt.label, text:opt.reply || ''});
  if (p.mediaLog.length > 40) p.mediaLog.length = 40;
  S.season.mediaEvent = null;
  saveGame();
  if (window._weeklySummaryOpen && window._weeklySummaryData) showWeeklySummary(window._weeklySummaryData, pendingSeasonSummary);
  else render();
}
function maybeTransferRumor(){
  if (!S || !S.season || !isTransferWindow() || !S.player.clubId) return;
  if (Math.random() > .18) return;
  const club = currentClub();
  if (!club) return;
  const pool = CLUBS.filter(c => c.id !== club.id && c.prestige >= club.prestige - 3 && c.prestige <= club.prestige + 12);
  if (!pool.length) return;
  const c = pick(pool);
  S.rumors = S.rumors || [];
  if (S.rumors.some(r => r.clubId === c.id && r.season === S.season.year)) return;
  const text = `СМИ: ${c.name} интересуется ${playerFullName(S.player)}.`;
  S.rumors.unshift({clubId:c.id, club:c.name, season:S.season.year, week:S.season.weekIndex, text});
  if (S.rumors.length > 12) S.rumors.length = 12;
  addNews(text, 'info');
}

/* ============================================================
   WEEK LOOP
   ============================================================ */
function advanceWeek(){
  if (!S || S.player.retired) return {retired:true};
  if (S.season.phase === 'offseason') return {offseason:true};
  const cal = S.season.calendar[S.season.weekIndex];
  if (!cal) return {finished:true};
  resetFormCache();
  const summary = {
    weekIndex: S.season.weekIndex,
    date: dateLabel(S.season.dateISO),
    label: cal.label || (cal.type === 'league' ? 'Тур ' + cal.round : ''),
    training: applyTraining(),
    matches: [],
    events: [],
    finance: null,
    followers: null,
    offersAdded: 0,
    seasonEnded: false
  };
  if (summary.training.injured) summary.events.push({kind:'bad', text:'Травма на тренировке — игрок выбыл.'});
  if (summary.training.healed) summary.events.push({kind:'good', text:'Восстановление после травмы завершено.'});
  if (cal.type === 'league'){
    summary.matches.push(...simulateLeagueRound());
    if (cal.cup){
      summary.matches.push(...simulateCupRound());
      if (S.season.uefa && !S.season.uefa.winner){
        summary.matches.push(...simulateKnockoutRound(S.season.uefa, S.season.uefa.playerClubId));
      }
      if (S.season.uecl && !S.season.uecl.winner){
        summary.matches.push(...simulateKnockoutRound(S.season.uecl, S.season.uecl.playerClubId));
      }
    }
    if (cal.ucl) summary.matches.push(...simulateUCLWeek(cal.ucl));
  } else if (cal.type === 'cwc'){
    if (S.season.cwc) summary.matches.push(...simulateKnockoutRound(S.season.cwc, S.player.clubId));
  } else if (cal.type === 'intl'){
    const nm = simulateInternational();
    if (nm.called){
      summary.matches.push({...nm, comp:'national', home:true, opponent:nm.opponent});
    }
  } else if (cal.type === 'intercontinental'){
    const U = S.season.ucl;
    if (U && U.winner === S.player.clubId && !S.season.intercontinental){
      const oppNames = ['Бока Хуниорс','Ривер Плейт','Фламенго','Палмейрас'];
      const opponentId = S.season.intercontinentalOpponent || pick(oppNames.map(n => (clubByName(n) || {}).id).filter(Boolean));
      S.season.intercontinentalOpponent = opponentId;
      const opp = CLUB_BY_ID[opponentId];
      if (opp){
        const pm = playMatch('intercontinental', opp, true, dateLabel(S.season.dateISO));
        const won = pm.gf > pm.ga;
        S.season.intercontinental = {opponent:opp.name, gf:pm.gf, ga:pm.ga, won, detail:pm.detail};
        if (won) addTrophy('Межконтинентальный кубок', 'intercontinental');
        addNews(`Межконтинентальный кубок: ${currentClub().name} ${pm.gf}:${pm.ga} ${opp.name}.`, won ? 'good' : 'info');
        summary.matches.push(pm);
      }
    } else {
      S.season.intercontinental = {skipped:true};
    }
  } else if (cal.type === 'uclFinal'){
    summary.matches.push(...simulateUCLWeek('final'));
    if (S.season.uefa && !S.season.uefa.winner){
      summary.matches.push(...simulateKnockoutRound(S.season.uefa, S.season.uefa.playerClubId));
    }
    if (S.season.uecl && !S.season.uecl.winner){
      summary.matches.push(...simulateKnockoutRound(S.season.uecl, S.season.uecl.playerClubId));
    }
  } else if (cal.type === 'preseason'){
    const tour = S.season.tour;
    const tm = tour && tour.matches.find(x => x.week === S.season.weekIndex);
    if (tm && !tm.result){
      const opp = CLUB_BY_ID[tm.opponentId];
      const pm = playMatch('friendly', opp, false, dateLabel(S.season.dateISO));
      tm.result = {
        gf:pm.gf, ga:pm.ga, played:pm.played, goals:pm.goals,
        assists:pm.assists, rating:pm.rating, detail:pm.detail
      };
      tm.date = S.season.dateISO;
      const club = currentClub();
      const revenue = Math.round((club.prestige*42000 + opp.prestige*18000) * rnd(.85,1.2));
      tour.revenue += revenue;
      const fans = Math.round(club.prestige*220 + opp.prestige*90);
      tour.followers += fans;
      addFollowers(fans, .5);
      S.player.money += Math.round(club.prestige*110);
      S.player.morale = clamp(S.player.morale + 2, 0, 100);
      summary.events.push({kind:'good', text:`Тур: ${club.name} — ${opp.name} ${pm.gf}:${pm.ga}. Доход клуба: ${fmtMoney(revenue)}.`});
      addNews(`Предсезонный тур: ${club.name} сыграл с ${opp.name} (${pm.gf}:${pm.ga}).`, pm.gf>=pm.ga?'good':'info');
      summary.matches.push(pm);
    }
  }
  S.player.fatigue = clamp(S.player.fatigue - 8, 0, 100);
  S.player.form = clamp(S.player.form + (55 - S.player.form)*.015, 0, 100);
  S.player.overall = calcOverall(S.player.attributes, S.player.position);
  summary.finance = weeklyFinances();
  summary.followers = weeklySocialGrowth(summary.matches);
  updateMusicBusiness();
  updateLifeWeekly();
  updateCoachTask(summary.matches);
  if (!S.player.coachTask) generateCoachTask();
  const capClub = currentClub();
  if (S.player.captain && capClub && (S.player.trust < 55 || S.player.overall < capClub.prestige - 6)){
    S.player.captain = false;
    addNews('Ты лишён капитанской повязки.', 'bad');
  } else if (!S.player.captain && capClub && S.player.age >= 24 && S.player.trust >= 82 && S.player.reputation >= 60 && S.player.overall >= capClub.prestige){
    S.player.captain = true;
    addNews('Ты назначен капитаном команды!', 'good');
  }
  const playedNow = summary.matches.find(m => m && m.played);
  const benched = summary.matches.find(m => m && !m.played && !m.suspended && !m.reserve && !S.player.injury);
  if (benched && Math.random() < .3) addNews('Тренер оставил тебя на скамейке запасных.', 'info');
  if (playedNow && playedNow.rating){
    if (playedNow.rating >= 8) addNews(`СМИ: ${playerFullName(S.player)} — лучший игрок матча (${playedNow.rating.toFixed(1)}).`, 'good');
    else if (playedNow.rating <= 5.5) addNews(`СМИ: ${playerFullName(S.player)} раскритикован за игру (${playedNow.rating.toFixed(1)}).`, 'bad');
  }
  if (isTransferWindow() && Math.random() < .35 && S.season.offers.length < 4){
    const before = S.season.offers.length;
    generateTransferOffers(1);
    summary.offersAdded = S.season.offers.length - before;
  }
  S.season.weekIndex++;
  S.season.dateISO = addDaysISO(S.season.dateISO, 7);
  recalcValue();
  if (S.season.weekIndex >= S.season.calendar.length){
    summary.seasonEnded = true;
    endSeason();
  } else {
    maybeCreateMediaEvent(summary);
    maybeTransferRumor();
    if (!isTransferWindow() && S.season.offers.length){
      S.season.offers = [];
      addNews('Трансферное окно закрылось. Непринятые предложения сняты.', 'info');
    }
  }
  saveGame();
  return {summary, seasonEnded: summary.seasonEnded, seasonSummary: S.season.summary};
}

/* ============================================================
   SEASON END / AWARDS / NATIONAL TOURNAMENTS
   ============================================================ */
function endSeason(){
  const p = S.player;
  S.season.finished = true;
  [S.season.uefa, S.season.uecl].forEach(T => {
    if (!T || T.winner) return;
    let guard = 0;
    while (!T.winner && guard++ < 7) simulateKnockoutRound(T, T.playerClubId);
  });
  const seasonClubId = p.clubId;
  if (p.loan){
    p.clubId = p.loan.parentClubId;
    p.wage = p.loan.parentWage;
    p.squadStatus = p.loan.parentStatus;
    p.loan = null;
    addNews('Аренда завершена — возвращение в родительский клуб.', 'info');
  }
  const seasonClub = CLUB_BY_ID[seasonClubId] || currentClub();
  const league = seasonClub ? LEAGUE_BY_ID[seasonClub.leagueId] : LEAGUE_BY_ID[S.season.leagueId];
  const table = sortedTable(S.season.league);
  const pos = Math.max(1, table.findIndex(r => r.clubId === seasonClubId) + 1);
  const champion = table[0] || null;
  const cupWinnerId = S.season.cup.winner;
  const uclWinnerId = S.season.ucl.winner;
  if (champion && champion.clubId === seasonClubId) addTrophy(`Чемпион лиги · ${league.name}`, 'league');
  if (cupWinnerId === seasonClubId) addTrophy(`Кубок страны · ${league.country}`, 'cup');
  if (uclWinnerId === seasonClubId) addTrophy('Победитель Лиги чемпионов', 'ucl');

  let national = null;
  const year = S.season.year;
  if (year >= 2008 && year % 4 === 0){
    const nt = prepareNationalTournament('euro', year);
    if (nt) national = S.season.tournament;
  } else if (year >= 2010 && year % 4 === 2){
    const nt = prepareNationalTournament('wc', year);
    if (nt) national = S.season.tournament;
  }
  S.season.tournament = national;

  const awards = computeAwards({pos, champion, cupWinnerId, uclWinnerId, national, clubId: seasonClubId});
  S.season.awards = awards;
  const newRecords = updateSeasonRecords();

  const st = p.stats.season;
  const contractBonuses = p.bonuses || {goals:0, assists:0, trophies:0};
  const trophiesThisSeason = p.trophies.filter(t => t.season === S.season.year).length;
  const bonusPay = (st.goals || 0) * (contractBonuses.goals || 0) +
    (st.assists || 0) * (contractBonuses.assists || 0) +
    trophiesThisSeason * (contractBonuses.trophies || 0);
  if (bonusPay > 0){
    p.money += bonusPay;
    addNews(`Бонусы по контракту: +${fmtMoney(bonusPay)}.`, 'good');
  }
  p.stats.history.push({
    year: S.season.year,
    clubId: seasonClubId,
    clubName: seasonClub ? seasonClub.name : '—',
    leagueName: league ? league.name : '—',
    position: pos,
    apps: st.apps,
    goals: st.goals,
    assists: st.assists,
    rating: avgRating(st),
    trophies: p.trophies.filter(t => t.season === S.season.year).map(t => t.name),
    awards: p.awards.filter(a => a.season === S.season.year).map(a => a.name)
  });

  p.contractYears--;
  if (p.contractYears <= 0 && currentClub()){
    p.contractYears = 2;
    p.wage = calcWage(currentClub(), p.overall, p.reputation);
    addNews(`Контракт с ${currentClub().name} продлён на 2 года.`, 'good');
  } else if (currentClub() && p.overall >= 68){
    const fair = calcWage(currentClub(), p.overall, p.reputation);
    if (p.wage < fair * .55){
      p.wage = Math.round(fair * .7);
      addNews(`Клуб пересмотрел контракт: зарплата выросла до ${fmtMoney(p.wage)}/нед.`, 'good');
    }
  }

  S.season.summary = {
    year: S.season.year,
    seasonLabel: seasonLabel(S.season.year),
    club: seasonClub ? seasonClub.name : '—',
    position: pos,
    champion: champion ? CLUB_BY_ID[champion.clubId].name : '—',
    cupWinner: cupWinnerId ? CLUB_BY_ID[cupWinnerId].name : '—',
    uclWinner: uclWinnerId ? CLUB_BY_ID[uclWinnerId].name : '—',
    cwcWinner: S.season.cwc && S.season.cwc.winner ? CLUB_BY_ID[S.season.cwc.winner].name : '—',
    uefaWinner: S.season.uefa && S.season.uefa.winner ? CLUB_BY_ID[S.season.uefa.winner].name : '—',
    uelWinner: S.season.uefa && S.season.uefa.winner ? CLUB_BY_ID[S.season.uefa.winner].name : '—',
    ueclWinner: S.season.uecl && S.season.uecl.winner ? CLUB_BY_ID[S.season.uecl.winner].name : '—',
    intercontinental: S.season.intercontinental || null,
    national,
    awards,
    records: newRecords,
    trophies: p.trophies.filter(t => t.season === S.season.year),
    stats: {...st}
  };

  S.season.phase = 'offseason';
  S.player.overall = calcOverall(p.attributes, p.position);
  recalcValue();
  if (p.age >= 40){
    p.retired = true;
    addNews('Карьера завершена: возраст берёт своё. Легенда уходит.', 'info');
  }
  S.season.offers = [];
  generateTransferOffers(3);
  maybeSponsorOffer();
  saveGame();
}
function runNationalTournament(kind, year){
  const p = S.player;
  const isEuro = kind === 'euro';
  let poolNames = isEuro ? EURO_NATIONS.filter(n => NATIONS[n]) : Object.keys(NATIONS);
  if (isEuro && p.country && !poolNames.includes(p.country)) return null;
  let entries = poolNames.map(n => ({name:n, strength:NATIONS[n]}));
  entries.sort((a,b) => b.strength - a.strength);
  const size = isEuro ? 16 : 32;
  let selected = entries.slice(0, size);
  if (!selected.some(e => e.name === p.country)){
    selected[selected.length-1] = {name:p.country, strength:NATIONS[p.country] || 70};
  }
  const groupCount = isEuro ? 4 : 8;
  const groups = Array.from({length:groupCount}, () => []);
  selected.forEach((e,i) => groups[i % groupCount].push(e));
  let playerGoals = 0, playerAssists = 0, playerMatches = 0;
  const playerDetails = [];
  const groupResults = [];
  const groupStandings = groups.map(g => {
    const table = {};
    g.forEach(e => table[e.name] = {p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0});
    for (let i=0;i<g.length;i++){
      for (let j=i+1;j<g.length;j++){
        const a = g[i], b = g[j];
        let ga, gb;
        if (a.name === p.country || b.name === p.country){
          const playerIsA = a.name === p.country;
          const opp = playerIsA ? b : a;
          const pm = playNationalMatch(opp.name, opp.strength, 'national', `Турнир ${year}`);
          if (playerIsA){ ga = pm.gf; gb = pm.ga; } else { ga = pm.ga; gb = pm.gf; }
          if (pm.played){ playerMatches++; playerGoals += pm.goals; playerAssists += pm.assists; }
          if (pm.detail) playerDetails.push({...pm.detail, stage:'Групповой этап'});
        } else {
          const r = simulateAbstractNat(a.strength, b.strength);
          ga = r.gf; gb = r.ga;
        }
        const A = table[a.name], B = table[b.name];
        A.p++; B.p++; A.gf += ga; A.ga += gb; B.gf += gb; B.ga += ga;
        if (ga > gb){ A.w++; A.pts += 3; B.l++; }
        else if (ga < gb){ B.w++; B.pts += 3; A.l++; }
        else { A.d++; B.d++; A.pts++; B.pts++; }
        groupResults.push({group:i, a:a.name, b:b.name, ga, gb});
      }
    }
    return table;
  });
  const qualifiers = [];
  groupStandings.forEach((table, gi) => {
    const arr = Object.keys(table).map(name => ({name, ...table[name]})).sort((a,b) =>
      b.pts - a.pts || (b.gf-b.ga) - (a.gf-a.ga) || b.gf - a.gf
    ).slice(0,2);
    arr.forEach((r, idx) => qualifiers.push({name:r.name, strength:NATIONS[r.name] || 70, group:gi, pos:idx}));
  });
  let teams = qualifiers;
  const knockout = [];
  let stageName = isEuro ? '1/4 финала' : '1/8 финала';
  while (teams.length > 1){
    const next = [];
    for (let i=0;i<teams.length;i+=2){
      const a = teams[i], b = teams[i+1];
      if (!b){ next.push(a); continue; }
      let ga, gb;
      if (a.name === p.country || b.name === p.country){
        const playerIsA = a.name === p.country;
        const opp = playerIsA ? b : a;
        const pm = playNationalMatch(opp.name, opp.strength, 'national', `Турнир ${year}`);
        if (playerIsA){ ga = pm.gf; gb = pm.ga; } else { ga = pm.ga; gb = pm.gf; }
        if (pm.played){ playerMatches++; playerGoals += pm.goals; playerAssists += pm.assists; }
        if (pm.detail) playerDetails.push({...pm.detail, stage:stageName});
      } else {
        const r = simulateAbstractNat(a.strength, b.strength);
        ga = r.gf; gb = r.ga;
      }
      let winner;
      if (ga > gb) winner = a;
      else if (gb > ga) winner = b;
      else winner = Math.random() < .5 ? a : b;
      next.push(winner);
      knockout.push({stage:stageName, a:a.name, b:b.name, ga, gb, winner:winner.name});
    }
    teams = next;
    if (teams.length === 1) break;
    if (teams.length === 8) stageName = '1/4 финала';
    else if (teams.length === 4) stageName = '1/2 финала';
    else if (teams.length === 2) stageName = 'Финал';
  }
  const champion = teams[0];
  const playerTrophy = champion && champion.name === p.country;
  if (playerTrophy) addTrophy(kind === 'euro' ? 'Чемпион Европы' : 'Чемпион мира', kind === 'euro' ? 'euro' : 'world');
  return {
    kind, year,
    title: kind === 'euro' ? 'Чемпионат Европы' : 'Чемпионат мира',
    winner: champion ? champion.name : '—',
    playerTrophy,
    playerGoals, playerAssists, playerMatches,
    groupResults, knockout, details: playerDetails
  };
}
/* ---------------- interactive national tournament ---------------- */
function natStrength(name){ return NATIONS[name] || 70; }
function natTableUpdate(table, aName, bName, ga, gb){
  const A = table[aName], B = table[bName];
  if (!A || !B) return;
  A.p++; B.p++; A.gf += ga; A.ga += gb; B.gf += gb; B.ga += ga;
  if (ga > gb){ A.w++; A.pts += 3; B.l++; }
  else if (gb > ga){ B.w++; B.pts += 3; A.l++; }
  else { A.d++; B.d++; A.pts++; B.pts++; }
}
function natStandings(group){
  return Object.keys(group.table).map(name => ({name, ...group.table[name]}))
    .sort((a,b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
}
function natPairWinner(pair){
  if (pair.scoreA > pair.scoreB) return pair.a;
  if (pair.scoreB > pair.scoreA) return pair.b;
  return Math.random() < .5 ? pair.a : pair.b;
}
function prepareNationalTournament(kind, year){
  const p = S.player;
  const isEuro = kind === 'euro';
  let poolNames = isEuro ? EURO_NATIONS.filter(n => NATIONS[n]) : Object.keys(NATIONS);
  if (isEuro && p.country && !poolNames.includes(p.country)) return null;
  let entries = poolNames.map(n => ({name:n, strength:natStrength(n)}));
  entries.sort((a,b) => b.strength - a.strength);
  const size = isEuro ? 16 : 32;
  let selected = entries.slice(0, size);
  if (!selected.some(e => e.name === p.country)) selected[selected.length-1] = {name:p.country, strength:natStrength(p.country)};
  for (let i=selected.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [selected[i],selected[j]] = [selected[j],selected[i]]; }
  const groupCount = isEuro ? 4 : 8;
  const groups = Array.from({length:groupCount}, () => []);
  selected.forEach((e,i) => groups[i % groupCount].push(e));
  const nt = {
    kind, year, title: isEuro ? 'Чемпионат Европы' : 'Чемпионат мира',
    playerCountry: p.country, stage:'group', groups:[], groupIndex:0,
    qualifiers:[], koStage:null, koPairs:[], winner:null, playerTrophy:false,
    playerMatches:0, playerGoals:0, playerAssists:0, details:[], summary:null
  };
  groups.forEach((g, gi) => {
    const table = {};
    g.forEach(e => table[e.name] = {p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0});
    const fixtures = [];
    for (let i=0;i<g.length;i++){
      for (let j=i+1;j<g.length;j++){
        const a = g[i], b = g[j];
        const fx = {a:a.name, b:b.name, ga:0, gb:0, played:false, player:a.name===p.country || b.name===p.country, detail:null};
        if (!fx.player){
          const r = simulateAbstractNat(a.strength, b.strength);
          fx.ga = r.gf; fx.gb = r.ga; fx.played = true;
          natTableUpdate(table, a.name, b.name, fx.ga, fx.gb);
        }
        fixtures.push(fx);
      }
    }
    nt.groups.push({teams:g, table, fixtures});
    if (g.some(e => e.name === p.country)) nt.groupIndex = gi;
  });
  S.season.nationalTournament = nt;
  S.season.tournament = {pending:true, title:nt.title, winner:'—', playerTrophy:false, playerMatches:0, playerGoals:0, playerAssists:0, details:[]};
  return nt;
}
function natSimulateAiPairs(nt){
  (nt.koPairs || []).forEach(pair => {
    if (pair.played) return;
    if (pair.a === nt.playerCountry || pair.b === nt.playerCountry) return;
    const r = simulateAbstractNat(natStrength(pair.a), natStrength(pair.b));
    pair.scoreA = r.gf; pair.scoreB = r.ga; pair.played = true;
    pair.winner = natPairWinner(pair);
  });
}
function natFinalizeGroups(nt){
  const qualifiers = [];
  nt.groups.forEach((g, gi) => {
    natStandings(g).slice(0,2).forEach((r, idx) => qualifiers.push({name:r.name, strength:natStrength(r.name), group:gi, pos:idx}));
  });
  nt.qualifiers = qualifiers;
  const pairs = [];
  for (let i=0;i<qualifiers.length;i+=2){
    if (qualifiers[i+1]) pairs.push({a:qualifiers[i].name, b:qualifiers[i+1].name, scoreA:0, scoreB:0, played:false, winner:null, detail:null});
  }
  nt.koPairs = pairs;
  nt.stage = 'ko';
  nt.koStage = qualifiers.length === 8 ? '1/4 финала' : qualifiers.length === 16 ? '1/8 финала' : 'Финал';
  natSimulateAiPairs(nt);
  if (!qualifiers.some(q => q.name === nt.playerCountry)) natSimulateRest(nt);
}
function natAdvanceRound(nt){
  natSimulateAiPairs(nt);
  const winners = nt.koPairs.map(p => p.winner).filter(Boolean);
  if (winners.length <= 1){ natFinishTournament(nt, winners[0] || null); return; }
  const pairs = [];
  for (let i=0;i<winners.length;i+=2){
    if (winners[i+1]) pairs.push({a:winners[i], b:winners[i+1], scoreA:0, scoreB:0, played:false, winner:null, detail:null});
  }
  nt.koPairs = pairs;
  nt.koStage = winners.length === 8 ? '1/4 финала' : winners.length === 4 ? '1/2 финала' : winners.length === 2 ? 'Финал' : 'Завершён';
  natSimulateAiPairs(nt);
}
function natFinishTournament(nt, winner){
  nt.stage = 'done';
  nt.winner = winner || null;
  nt.playerTrophy = !!nt.winner && nt.winner === nt.playerCountry;
  if (nt.playerTrophy) addTrophy(nt.kind === 'euro' ? 'Чемпион Европы' : 'Чемпион мира', nt.kind === 'euro' ? 'euro' : 'world');
  const groupResults = [];
  nt.groups.forEach(g => g.fixtures.forEach(f => groupResults.push({a:f.a, b:f.b, ga:f.ga, gb:f.gb})));
  const knockout = (nt.koPairs || []).map(p => ({a:p.a, b:p.b, ga:p.scoreA, gb:p.scoreB, winner:p.winner}));
  const summary = {
    kind: nt.kind, year: nt.year, title: nt.title,
    winner: nt.winner || '—', playerTrophy: nt.playerTrophy,
    playerGoals: nt.playerGoals, playerAssists: nt.playerAssists, playerMatches: nt.playerMatches,
    groupResults, knockout, details: nt.details || []
  };
  nt.summary = summary;
  S.season.tournament = summary;
  if (S.season.summary) S.season.summary.national = summary;
  addNews(`${nt.title}: победитель — ${nt.winner || '—'}.`, 'good');
  saveGame();
}
function natAutoPlayGroup(nt, fx){
  const playerIsA = fx.a === nt.playerCountry;
  const oppName = playerIsA ? fx.b : fx.a;
  const pm = playNationalMatch(oppName, natStrength(oppName), 'national', `Турнир ${nt.year}`);
  fx.ga = playerIsA ? pm.gf : pm.ga;
  fx.gb = playerIsA ? pm.ga : pm.gf;
  fx.played = true;
  fx.detail = pm.detail || null;
  natTableUpdate(nt.groups[nt.groupIndex].table, fx.a, fx.b, fx.ga, fx.gb);
  if (pm.played){ nt.playerMatches++; nt.playerGoals += pm.goals; nt.playerAssists += pm.assists; }
  if (pm.detail) nt.details.push(pm.detail);
  return pm;
}
function natAutoPlayKo(nt, pair){
  const playerIsA = pair.a === nt.playerCountry;
  const oppName = playerIsA ? pair.b : pair.a;
  const pm = playNationalMatch(oppName, natStrength(oppName), 'national', `Турнир ${nt.year}`);
  pair.scoreA = playerIsA ? pm.gf : pm.ga;
  pair.scoreB = playerIsA ? pm.ga : pm.gf;
  pair.played = true;
  pair.detail = pm.detail || null;
  pair.winner = natPairWinner(pair);
  if (pm.played){ nt.playerMatches++; nt.playerGoals += pm.goals; nt.playerAssists += pm.assists; }
  if (pm.detail) nt.details.push(pm.detail);
  return pm;
}
function natSimulateRest(nt){
  let guard = 0;
  while (nt.stage !== 'done' && guard++ < 40){
    if (nt.stage === 'group'){
      const g = nt.groups[nt.groupIndex];
      const fx = g.fixtures.find(f => f.player && !f.played);
      if (fx){ natAutoPlayGroup(nt, fx); continue; }
      natFinalizeGroups(nt);
      continue;
    }
    if (nt.stage === 'ko'){
      const pair = (nt.koPairs || []).find(p => !p.played && (p.a === nt.playerCountry || p.b === nt.playerCountry));
      if (pair){ natAutoPlayKo(nt, pair); natAdvanceRound(nt); continue; }
      natSimulateAiPairs(nt);
      if ((nt.koPairs || []).some(p => !p.played)){ natAdvanceRound(nt); continue; }
      const winners = nt.koPairs.map(p => p.winner).filter(Boolean);
      if (winners.length <= 1){ natFinishTournament(nt, winners[0] || null); break; }
      natAdvanceRound(nt);
      continue;
    }
    break;
  }
  if (nt.stage !== 'done') natFinishTournament(nt, nt.winner || null);
}
function playNationalTournamentMatch(){
  const nt = S && S.season ? S.season.nationalTournament : null;
  if (!nt || nt.stage === 'done') return {ok:false, msg:'Турнир уже завершён'};
  if (nt.stage === 'group'){
    const g = nt.groups[nt.groupIndex];
    const fx = g.fixtures.find(f => f.player && !f.played);
    if (!fx){ natFinalizeGroups(nt); return {ok:true, msg:'Групповой этап завершён'}; }
    const pm = natAutoPlayGroup(nt, fx);
    if (!g.fixtures.some(f => f.player && !f.played)) natFinalizeGroups(nt);
    saveGame();
    return {ok:true, match:pm, detail:pm.detail, stage:nt.stage};
  }
  if (nt.stage === 'ko'){
    const pair = nt.koPairs.find(p => !p.played && (p.a === nt.playerCountry || p.b === nt.playerCountry));
    if (!pair){ natSimulateRest(nt); return {ok:false, msg:'Турнир симулирован'}; }
    const pm = natAutoPlayKo(nt, pair);
    if (pair.winner === nt.playerCountry) natAdvanceRound(nt);
    else natSimulateRest(nt);
    saveGame();
    return {ok:true, match:pm, detail:pm.detail, stage:nt.stage};
  }
  return {ok:false, msg:'Турнир завершён'};
}
function simulateRestNationalTournament(){
  const nt = S && S.season ? S.season.nationalTournament : null;
  if (!nt || nt.stage === 'done') return {ok:false, msg:'Турнир уже завершён'};
  natSimulateRest(nt);
  saveGame();
  return {ok:true, msg:'Турнир симулирован'};
}
function computeAwards(ctx){
  const p = S.player;
  const st = p.stats.season;
  const avg = avgRating(st);
  const league = LEAGUE_BY_ID[S.season.leagueId];
  const seasonText = seasonLabel(S.season.year);
  const awards = [];
  const stars = STARS.map(s => {
    const attack = ['ST','LW','RW','CAM'].includes(s.pos);
    const goals = Math.round((attack ? rnd(16,34) : rnd(4,16)) * (.85 + s.base/240));
    const assists = Math.round((attack ? rnd(6,16) : rnd(8,20)) * (.9 + s.base/260));
    const rating = rnd(6.9,7.9) + (s.base-86)*.02;
    const trophies = Math.random() < .45 ? rnd(4,24) : 0;
    return {name:s.name, goals, assists, rating, score:goals*2 + assists*1.2 + rating*9 + trophies, club:s.club};
  }).sort((a,b) => b.score - a.score);
  const topStar = stars[0];
  const seasonClubId = ctx.clubId || p.clubId;
  const uclWin = ctx.uclWinnerId === seasonClubId;
  const natWin = ctx.national && ctx.national.winner === p.country;
  const posBonus = ctx.pos === 1 ? 28 : ctx.pos <= 3 ? 15 : ctx.pos <= 6 ? 6 : 0;
  const playerScore = st.goals*2.1 + st.assists*1.4 + avg*9 + posBonus +
    (ctx.cupWinnerId === seasonClubId ? 10 : 0) + (uclWin ? 38 : 0) + (natWin ? 22 : 0) + p.reputation*.25;
  const canBallon = p.overall >= 82 && avg >= 7.15 && (ctx.pos <= 3 || uclWin || natWin) && p.reputation >= 45;
  const ballonWinner = canBallon && playerScore >= topStar.score ? p : topStar;
  if (ballonWinner === p){
    addAward(`«Золотой мяч» ${seasonText}`);
    awards.push('Золотой мяч');
  } else {
    awards.push(`Золотой мяч — ${topStar.name}`);
  }
  if (p.age <= 21 && avg >= 7.0 && (st.goals >= 10 || st.assists >= 8 || playerScore > 90)){
    addAward(`Лучший молодой игрок (Golden Boy) ${seasonText}`);
    awards.push('Лучший молодой игрок');
  }
  const topGoals = Math.max(...stars.map(s => s.goals), 0);
  if (st.goals >= topGoals){
    addAward(`«Золотая бутса» ${seasonText}`);
    awards.push('Золотая бутса');
  } else {
    const best = stars.slice().sort((a,b) => b.goals - a.goals)[0];
    awards.push(`Золотая бутса — ${best.name}`);
  }
  const leagueTop = ri(17,30);
  if (st.leagueGoals >= leagueTop && league){
    addAward(`Лучший бомбардир лиги (${league.name}) ${seasonText}`);
    awards.push('Лучший бомбардир лиги');
  }
  if (st.uclGoals > 0 && st.uclGoals >= ri(7,14)){
    addAward(`Лучший бомбардир Лиги чемпионов ${seasonText}`);
    awards.push('Лучший бомбардир ЛЧ');
  }
  if (st.leagueAssists >= ri(12,20) && league){
    addAward(`Лучший ассистент лиги (${league.name}) ${seasonText}`);
    awards.push('Лучший ассистент лиги');
  }
  if (avg >= 7.3 && st.apps >= 15){
    addAward('Команда года');
    awards.push('Команда года');
  }
  if (avg >= 7.35 && st.apps >= 15 && (ctx.pos <= 3 || uclWin || natWin)){
    addAward(`Игрок года ${seasonText}`);
    awards.push('Игрок года');
  }
  if (avg >= 7.5 && ctx.pos <= 5 && league){
    addAward(`MVP лиги (${league.name}) ${seasonText}`);
    awards.push('MVP лиги');
  }
  return awards;
}
function updateSeasonRecords(){
  const p = S.player, st = p.stats.season, avg = avgRating(st);
  p.records = p.records || {seasonGoals:0, seasonAssists:0, seasonRating:0, careerGoals:0, careerAssists:0};
  const rec = p.records;
  const lines = [];
  if (st.goals > (rec.seasonGoals || 0)){ rec.seasonGoals = st.goals; lines.push(`голов за сезон — ${st.goals}`); }
  if (st.assists > (rec.seasonAssists || 0)){ rec.seasonAssists = st.assists; lines.push(`ассистов за сезон — ${st.assists}`); }
  if (avg && avg > (rec.seasonRating || 0)){ rec.seasonRating = Math.round(avg*100)/100; lines.push(`средняя оценка — ${avg.toFixed(2)}`); }
  if (p.stats.career.goals > (rec.careerGoals || 0)){ rec.careerGoals = p.stats.career.goals; lines.push(`голов за карьеру — ${p.stats.career.goals}`); }
  if (p.stats.career.assists > (rec.careerAssists || 0)){ rec.careerAssists = p.stats.career.assists; lines.push(`ассистов за карьеру — ${p.stats.career.assists}`); }
  if (lines.length) addNews(`Личные рекорды: ${lines.join(' · ')}.`, 'good');
  return lines;
}
function startNewSeason(mode){
  if (!S || S.player.retired) return {ok:false, msg:'Карьера завершена'};
  const p = S.player;
  if (p.freeAgent) return {ok:false, msg:'Сначала подпиши контракт с клубом'};
  if (S.season.nationalTournament && S.season.nationalTournament.stage !== 'done') return {ok:false, msg:'Сначала заверши турнир сборной'};
  S.season.year++;
  p.age++;
  if (p.age >= 30){
    const decline = p.age >= 36 ? 3 : p.age >= 33 ? 2 : 1;
    p.attributes.pace = clamp(p.attributes.pace - decline, 1, 99);
    p.attributes.stamina = clamp(p.attributes.stamina - decline, 1, 99);
    p.attributes.physical = clamp(p.attributes.physical - (p.age >= 33 ? 2 : 1), 1, 99);
    if (p.age >= 34) p.attributes.shooting = clamp(p.attributes.shooting - 1, 1, 99);
    p.overall = calcOverall(p.attributes, p.position);
    addNews(`${p.lastName}: возраст сказывается — физические атрибуты немного снизились.`, 'info');
  }
  p.contractYears = Math.max(p.contractYears, 0);
  if (p.contractYears <= 0 && currentClub()){
    p.contractYears = 2;
    p.wage = calcWage(currentClub(), p.overall, p.reputation);
  }
  if (p.age >= 40){
    p.retired = true;
    addNews('Карьера завершена по возрасту.', 'info');
    saveGame();
    return {ok:false, retired:true, msg:'Карьера завершена'};
  }
  p.overall = calcOverall(p.attributes, p.position);
  recalcValue();
  initSeason(S.season.year);
  if (mode === 'league'){
    const firstLeague = S.season.calendar.findIndex(c => c.type === 'league');
    S.season.weekIndex = firstLeague >= 0 ? firstLeague : 4;
    S.season.startISO = S.season.startISO || weekStartISO(`${S.season.year}-07-01`);
    S.season.dateISO = addDaysISO(S.season.startISO, S.season.weekIndex * 7);
    addNews('Сезон начат сразу с первого тура — предсезонка пропущена.', 'info');
  } else {
    addNews(`Стартовал сезон ${seasonLabel(S.season.year)} с предсезонной подготовки.`, 'good');
  }
  saveGame();
  return {ok:true, season:S.season.year, mode:mode || 'preseason'};
}
function legacyScore(){
  if (!S) return 0;
  const p = S.player, c = p.stats.career;
  const trophyPoints = p.trophies.reduce((a,t) =>
    a + (t.type === 'ucl' ? 30 : t.type === 'cwc' ? 26 : t.type === 'intercontinental' ? 22 : (t.type === 'uefa' || t.type === 'uel') ? 18 : t.type === 'uecl' ? 12 : t.type === 'world' ? 36 : t.type === 'euro' ? 26 : t.type === 'league' ? 16 : 9), 0);
  const awardPoints = p.awards.reduce((a,x) =>
    a + (x.name.includes('Золотой мяч') ? 28 : x.name.includes('Golden Boy') ? 14 : 9), 0);
  return Math.round(trophyPoints + awardPoints + c.goals*.35 + c.assists*.2 + c.apps*.15 + p.reputation*1.5 + totalFollowers(p)/50000);
}

