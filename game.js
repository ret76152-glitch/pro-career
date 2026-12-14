'use strict';

/* ============================================================
   PRO CAREER 3D — 3D football career game
   ============================================================ */

const $ = s => document.querySelector(s);
const SAVE_KEY = 'pro_career_3d_v1';
const MATCH_SECONDS = 180;

const CLUBS = [
  {id:'dynamo', name:'Динамо Киев', league:'Премьер-лига', country:'Украина', prestige:72, colors:['#1d4ed8','#f8fafc'], academy:'Академия Динамо'},
  {id:'shakhtar', name:'Шахтёр Донецк', league:'Премьер-лига', country:'Украина', prestige:71, colors:['#f97316','#111827'], academy:'Академия Шахтёра'},
  {id:'ajax', name:'Аякс', league:'Эредивизи', country:'Нидерланды', prestige:79, colors:['#dc2626','#f8fafc'], academy:'Де Тукомст'},
  {id:'benfica', name:'Бенфика', league:'Примейра', country:'Португалия', prestige:80, colors:['#dc2626','#f8fafc'], academy:'Кампус'},
  {id:'sporting', name:'Спортинг', league:'Примейра', country:'Португалия', prestige:79, colors:['#16a34a','#f8fafc'], academy:'Алкошет'},
  {id:'galatasaray', name:'Галатасарай', league:'Суперлига', country:'Турция', prestige:78, colors:['#f59e0b','#b91c1c'], academy:'Академия Галатасарая'},
  {id:'feyenoord', name:'Фейеноорд', league:'Эредивизи', country:'Нидерланды', prestige:77, colors:['#dc2626','#111827'], academy:'Академия Фейеноорда'},
  {id:'braga', name:'Брага', league:'Примейра', country:'Португалия', prestige:74, colors:['#dc2626','#f8fafc'], academy:'Академия Браги'},
  {id:'celtic', name:'Селтик', league:'Премьершип', country:'Шотландия', prestige:75, colors:['#16a34a','#f8fafc'], academy:'Академия Селтика'},
  {id:'anderlecht', name:'Андерлехт', league:'Про-лига', country:'Бельгия', prestige:73, colors:['#7c3aed','#f8fafc'], academy:'Академия Андерлехта'},
  {id:'porto', name:'Порту', league:'Примейра', country:'Португалия', prestige:82, colors:['#1e3a8a','#f8fafc'], academy:'Академия Порту'},
  {id:'psv', name:'ПСВ', league:'Эредивизи', country:'Нидерланды', prestige:81, colors:['#dc2626','#f8fafc'], academy:'Академия ПСВ'}
];
const ACADEMY_CLUBS = CLUBS.slice(0, 3);
const POSITIONS = {
  ST:{name:'Нападающий', short:'ST', attrs:{pace:70,shooting:74,passing:55,dribbling:69,defending:34,physical:62}, growth:['shooting','pace','dribbling']},
  CAM:{name:'Атакующий полузащитник', short:'CAM', attrs:{pace:68,shooting:66,passing:73,dribbling:73,defending:40,physical:56}, growth:['passing','dribbling','shooting']},
  CM:{name:'Центральный полузащитник', short:'CM', attrs:{pace:65,shooting:58,passing:74,dribbling:68,defending:56,physical:61}, growth:['passing','defending','physical']},
  CB:{name:'Защитник', short:'CB', attrs:{pace:62,shooting:40,passing:56,dribbling:46,defending:76,physical:76}, growth:['defending','physical','passing']}
};
const NAMES = ['Александр','Андрей','Даниил','Максим','Артём','Никита','Роман','Егор','Марк','Лев','Тимур','Матвей'];
const LASTNAMES = ['Шевченко','Коваленко','Бондаренко','Ткаченко','Кравченко','Мельник','Петренко','Сидоренко','Мороз','Лысенко','Гончар','Савченко'];
const OPPONENT_NAMES = ['Динамо Киев','Шахтёр Донецк','Аякс','Бенфика','Спортинг','Галатасарай','Фейеноорд','Брага','Селтик','Андерлехт','Порту','ПСВ'];

let state = null;
let G = null;
let renderer = null, scene = null, camera = null;
let clock = null;
let animId = 0;
let selectedPos = 'ST';
let selectedClub = ACADEMY_CLUBS[0].id;
let lastHudUpdate = 0;

/* ---------------- storage ---------------- */
function save(){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch(e){} }
function load(){ try { const raw = localStorage.getItem(SAVE_KEY); return raw ? JSON.parse(raw) : null; } catch(e){ return null; } }
function currentClub(){ return state ? (CLUBS.find(c => c.id === state.player.clubId) || CLUBS[0]) : CLUBS[0]; }
function overallOf(attrs){
  return Math.round((attrs.pace + attrs.shooting + attrs.passing + attrs.dribbling + attrs.defending + attrs.physical) / 6);
}
function fmt(n){ return Math.round(n || 0).toLocaleString('ru-RU'); }

/* ---------------- screens ---------------- */
function showScreen(id){
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  if (id) $(id).classList.add('active');
}
function showStart(){
  showScreen('#screen-start');
  const btn = $('#continue-btn');
  if (btn) btn.classList.toggle('hidden', !load());
}
function showCreate(){
  buildCreate();
  showScreen('#screen-create');
}
function showHub(){
  renderHub();
  showScreen('#screen-hub');
}
function showResult(){
  showScreen('#screen-result');
}
function showSeason(){
  renderSeason();
  showScreen('#screen-season');
}
function togglePause(){
  if (!G || G.matchOver) return;
  G.paused = !G.paused;
  if (G.paused) showScreen('#screen-pause');
  else { showScreen(null); $('#hud').classList.remove('hidden'); $('#touch').classList.remove('hidden'); }
}

/* ---------------- create ---------------- */
function buildCreate(){
  const list = $('#club-list');
  list.innerHTML = ACADEMY_CLUBS.map(c => `<button class="club-option ${c.id===selectedClub?'active':''}" data-club="${c.id}" onclick="pickClub('${c.id}')"><div><b>${c.name}</b><span>${c.league} · ${c.country}</span></div><div class="stars">${'★'.repeat(Math.max(3, Math.round(c.prestige/16)))}</div></button>`).join('');
  document.querySelectorAll('#pos-chips .chip').forEach(chip => {
    chip.onclick = () => {
      selectedPos = chip.dataset.pos;
      document.querySelectorAll('#pos-chips .chip').forEach(c => c.classList.toggle('active', c === chip));
    };
  });
  const first = $('#f-first'); if (first && !first.value) first.value = '';
  const last = $('#f-last'); if (last && !last.value) last.value = '';
}
function pickClub(id){ selectedClub = id; buildCreate(); }
function startCareer(){
  const first = ($('#f-first').value || '').trim() || NAMES[Math.floor(Math.random()*NAMES.length)];
  const last = ($('#f-last').value || '').trim() || LASTNAMES[Math.floor(Math.random()*LASTNAMES.length)];
  const club = CLUBS.find(c => c.id === selectedClub) || ACADEMY_CLUBS[0];
  const base = POSITIONS[selectedPos];
  const attrs = {...base.attrs};
  const overall = overallOf(attrs);
  state = {
    version: 1,
    player: {
      firstName: first, lastName: last, position: selectedPos, number: selectedPos === 'ST' ? 9 : selectedPos === 'CAM' ? 10 : selectedPos === 'CM' ? 8 : 4,
      clubId: club.id, overall, potential: overall + 12 + Math.floor(Math.random()*6),
      age: 17, attributes: attrs
    },
    season: {year: 2026, match: 0, total: 8, goals: 0, assists: 0, ratingSum: 0, ratingCount: 0, points: 0, wins: 0, draws: 0, losses: 0},
    offers: [],
    money: 0,
    history: []
  };
  save();
  showHub();
}
function continueCareer(){
  const loaded = load();
  if (!loaded) return;
  state = loaded;
  showHub();
}

/* ---------------- hub ---------------- */
function renderHub(){
  if (!state) return;
  const p = state.player, club = currentClub(), s = state.season;
  $('#hub-season').textContent = `Сезон ${s.year}/${String(s.year+1).slice(2)}`;
  $('#hub-name').textContent = `${p.firstName} ${p.lastName}`;
  $('#hub-meta').textContent = `${POSITIONS[p.position].name} · #${p.number}`;
  $('#hub-ovr').textContent = p.overall;
  $('#hub-avatar').textContent = p.number;
  $('#hub-club').textContent = club.name;
  $('#hub-prestige').textContent = '★'.repeat(Math.max(3, Math.round(club.prestige/16)));
  $('#hub-club-meta').textContent = `${club.league} · ${club.country}`;
  const pct = Math.min(100, Math.round(s.match / s.total * 100));
  $('#hub-progress').style.width = pct + '%';
  $('#hub-progress-label').textContent = `Матч ${Math.min(s.match+1, s.total)} из ${s.total}`;
  $('#hub-stats').textContent = `${s.goals} голов · ${s.assists} ассистов · ${s.points} очков`;
  const opp = nextOpponent();
  $('#hub-next').textContent = `${club.name} — ${opp.name}`;
  const offers = state.offers || [];
  $('#hub-offers-count').textContent = offers.length;
  $('#hub-offers').innerHTML = offers.length ? offers.map((o,i) => `<div class="offer-row"><div><b>${o.name}</b><span>${o.league} · ★ ${o.prestige}</span></div><button class="btn" onclick="acceptOffer(${i})">Перейти</button></div>`).join('') : '<div class="muted" style="font-size:10px;color:#7e9389">Предложения появятся после сезона.</div>';
}
function nextOpponent(){
  const club = currentClub();
  const pool = OPPONENT_NAMES.filter(n => n !== club.name);
  return {name: pool[(state.season.match * 3 + state.season.year) % pool.length], prestige: Math.max(60, club.prestige - 4 + (state.season.match % 5))};
}
function acceptOffer(i){
  const offer = state.offers[i]; if (!offer) return;
  state.player.clubId = offer.id;
  state.player.overall = Math.min(state.player.potential, state.player.overall + 2);
  state.season = {year: state.season.year + 1, match:0, total:8, goals:0, assists:0, ratingSum:0, ratingCount:0, points:0, wins:0, draws:0, losses:0};
  state.offers = [];
  save(); showHub();
}
function stayAtClub(){
  state.season = {year: state.season.year + 1, match:0, total:8, goals:0, assists:0, ratingSum:0, ratingCount:0, points:0, wins:0, draws:0, losses:0};
  state.offers = [];
  save(); showHub();
}

/* ---------------- result / season ---------------- */
function applyResult(){
  const s = state.season, p = state.player;
  const rating = G.stats.rating;
  s.goals += G.stats.goals;
  s.assists += G.stats.assists;
  s.ratingSum += rating;
  s.ratingCount++;
  if (G.scoreHome > G.scoreAway){ s.wins++; s.points += 3; }
  else if (G.scoreHome === G.scoreAway){ s.draws++; s.points += 1; }
  else s.losses++;
  s.match++;
  // progression
  const growth = POSITIONS[p.position].growth;
  const gain = rating >= 7.5 ? 1 : rating >= 6.5 ? 0.5 : 0.15;
  const attr = growth[Math.floor(Math.random()*growth.length)];
  p.attributes[attr] = Math.min(99, p.attributes[attr] + gain);
  p.overall = Math.min(p.potential, overallOf(p.attributes));
  if (s.match >= s.total) generateOffers();
  save();
}
function generateOffers(){
  const current = currentClub();
  let pool = CLUBS.filter(c => c.prestige > current.prestige + 1 && c.id !== current.id);
  if (!pool.length) pool = CLUBS.filter(c => c.id !== current.id).sort((a,b) => b.prestige - a.prestige).slice(0,3);
  pool.sort((a,b) => Math.abs(a.prestige - (current.prestige+5)) - Math.abs(b.prestige - (current.prestige+5)));
  state.offers = pool.slice(0,3).map(c => ({id:c.id, name:c.name, league:c.league, prestige:c.prestige}));
}
function closeResult(){
  applyResult();
  if (state.season.match >= state.season.total) showSeason();
  else showHub();
}
function renderSeason(){
  const s = state.season, p = state.player;
  $('#season-title').textContent = `Сезон ${s.year}/${String(s.year+1).slice(2)} завершён`;
  const avg = s.ratingCount ? (s.ratingSum/s.ratingCount).toFixed(2) : '—';
  $('#season-stats').innerHTML = `<div><b>${s.match}</b><span>матчей</span></div><div><b>${s.goals}</b><span>голов</span></div><div><b>${s.assists}</b><span>ассистов</span></div><div><b>${avg}</b><span>оценка</span></div>`;
  const offers = state.offers || [];
  $('#season-offers').innerHTML = offers.length ? offers.map((o,i)=>`<div class="offer-row"><div><b>${o.name}</b><span>${o.league} · ★ ${o.prestige}</span></div><button class="btn" onclick="acceptOffer(${i})">Перейти</button></div>`).join('') : '<div class="muted">Пока нет предложений.</div>';
}

/* ---------------- Three.js setup ---------------- */
function init3D(){
  const canvas = $('#pitch');
  renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x07110c, 1);
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07110c);
  scene.fog = new THREE.Fog(0x07110c, 55, 110);
  camera = new THREE.PerspectiveCamera(55, window.innerWidth/window.innerHeight, .1, 220);
  camera.position.set(-12, 8, -4);
  const hemi = new THREE.HemisphereLight(0xd1fae5, 0x0f1f16, 1.7);
  scene.add(hemi);
  const dir = new THREE.DirectionalLight(0xffffff, 2.1);
  dir.position.set(-20, 35, -10);
  scene.add(dir);
  const fill = new THREE.DirectionalLight(0xf5c451, .7);
  fill.position.set(25, 20, 15);
  scene.add(fill);
  buildPitch();
  window.addEventListener('resize', resize3D);
}
function resize3D(){
  if (!renderer || !camera) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w/h;
  camera.updateProjectionMatrix();
}
function buildPitch(){
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(64, 44), new THREE.MeshStandardMaterial({color:0x15803d, roughness:.95}));
  pitch.rotation.x = -Math.PI/2;
  pitch.receiveShadow = false;
  scene.add(pitch);
  // stripes
  for (let i=0;i<12;i++){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(64/12, 44), new THREE.MeshStandardMaterial({color: i%2 ? 0x16a34a : 0x15803d, roughness:1, transparent:true, opacity:.35}));
    m.rotation.x = -Math.PI/2;
    m.position.set(-32 + 64/12*(i+.5), .01, 0);
    scene.add(m);
  }
  // lines
  const lineMat = new THREE.LineBasicMaterial({color:0xffffff, transparent:true, opacity:.55});
  const line = (pts) => {
    const geo = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(p[0], .03, p[1])));
    scene.add(new THREE.Line(geo, lineMat));
  };
  line([[-32,-21],[32,-21],[32,21],[-32,21],[-32,-21]]);
  line([[0,-21],[0,21]]);
  // center circle
  const circle = [];
  for (let i=0;i<=48;i++){ const a=i/48*Math.PI*2; circle.push([Math.cos(a)*7, Math.sin(a)*7]); }
  line(circle);
  // penalty boxes
  line([[-32,-11],[-20,-11],[-20,11],[-32,11]]);
  line([[32,-11],[20,-11],[20,11],[32,11]]);
  // goals
  buildGoal(-32, 1);
  buildGoal(32, -1);
  // stands
  const standMat = new THREE.MeshStandardMaterial({color:0x0b1711, roughness:.9});
  [[0,-27,0.7,64,12],[0,27,0.7,64,12],[-38,0,0.7,12,44],[38,0,0.7,12,44]].forEach(([x,z,_,w,h])=>{
    const stand = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), standMat);
    stand.position.set(x, h/2, z);
    scene.add(stand);
  });
  // floodlights
  [[-28,-24],[28,-24],[-28,24],[28,24]].forEach(([x,z])=>{
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.18,.24,16,8), new THREE.MeshStandardMaterial({color:0x1f2937}));
    pole.position.set(x,8,z); scene.add(pole);
    const light = new THREE.Mesh(new THREE.BoxGeometry(3,.5,1.2), new THREE.MeshStandardMaterial({color:0xfefce8, emissive:0xfef3c7, emissiveIntensity:.8}));
    light.position.set(x,16,z); scene.add(light);
  });
}
function buildGoal(x, dir){
  const mat = new THREE.MeshStandardMaterial({color:0xffffff, roughness:.5});
  const postGeo = new THREE.BoxGeometry(.16, 2.6, .16);
  const zs = [-4, 4];
  zs.forEach(z => { const p = new THREE.Mesh(postGeo, mat); p.position.set(x,1.3,z); scene.add(p); });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.16,.16,8.2), mat);
  bar.position.set(x,2.6,0); scene.add(bar);
  const netMat = new THREE.LineBasicMaterial({color:0xffffff, transparent:true, opacity:.18});
  for (let z=-4; z<=4; z+=.8){
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,0,z), new THREE.Vector3(x,2.6,z)]);
    scene.add(new THREE.Line(geo, netMat));
  }
  for (let y=0; y<=2.6; y+=.65){
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,y,-4), new THREE.Vector3(x,y,4)]);
    scene.add(new THREE.Line(geo, netMat));
  }
}

/* ---------------- teams / match ---------------- */
function makePlayer(team, role, x, z, user, colors){
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({color:new THREE.Color(colors[0]), roughness:.7});
  const trimMat = new THREE.MeshStandardMaterial({color:new THREE.Color(colors[1]), roughness:.7});
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.30,.38,1.05,8), bodyMat);
  body.position.y = .9; group.add(body);
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(.38,.34,.35,8), trimMat);
  shorts.position.y = .45; group.add(shorts);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.26,10,10), new THREE.MeshStandardMaterial({color:0xe8b894, roughness:.8}));
  head.position.y = 1.65; group.add(head);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(.5,16), new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:.28}));
  shadow.rotation.x = -Math.PI/2; shadow.position.y = .02; group.add(shadow);
  if (user){
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.62,.06,8,20), new THREE.MeshBasicMaterial({color:0xf5c451}));
    ring.rotation.x = -Math.PI/2; ring.position.y = .06; group.add(ring);
  }
  group.position.set(x, 0, z);
  scene.add(group);
  return {team, role, user:!!user, group, pos:new THREE.Vector3(x,0,z), home:new THREE.Vector3(x,0,z), speed: role==='GK'?5.4:6.4, hasBall:false, face:new THREE.Vector3(team==='home'?1:-1,0,0)};
}
function buildTeams(){
  if (!G) return;
  // clear old
  if (G.players) G.players.forEach(p => scene.remove(p.group));
  const homeColors = G.homeClub.colors;
  const awayColors = G.awayClub.colors;
  const homeForm = [[-28,0],[-18,-7],[-18,7],[-7,0],[0,0]];
  const awayForm = [[28,0],[18,7],[18,-7],[7,0],[0,0]];
  const roles = ['GK','CB','CB','CM','ST'];
  const players = [];
  const userIndex = state.player.position === 'CB' ? 1 : state.player.position === 'CM' ? 3 : 4;
  for (let i=0;i<5;i++){
    const p = makePlayer('home', roles[i], homeForm[i][0], homeForm[i][1], i===userIndex, homeColors);
    if (i === userIndex) p.speed = 5.8 + state.player.attributes.pace / 25;
    players.push(p);
  }
  for (let i=0;i<5;i++){
    const p = makePlayer('away', roles[i], awayForm[i][0], awayForm[i][1], false, awayColors);
    players.push(p);
  }
  G.players = players;
  G.user = players[userIndex];
  G.user.isUser = true;
}
function setupMatch(){
  G = {
    running:true, paused:false, matchOver:false, time:MATCH_SECONDS,
    scoreHome:0, scoreAway:0, homeClub:currentClub(), awayClub:{name:nextOpponent().name, colors:['#b91c1c','#f8fafc'], prestige:nextOpponent().prestige},
    players:[], user:null, ball:null, keys:{}, joystick:{x:0,y:0},
    shootCharge:0, shooting:false, sprint:false,
    stats:{goals:0,assists:0,passes:0,tackles:0,rating:6.0,distance:0,lastPass:null},
    pauseTimer:0, kickoffTeam:'home'
  };
  buildTeams();
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(.42,16,16), new THREE.MeshStandardMaterial({color:0xffffff, emissive:0x555555, emissiveIntensity:.35, roughness:.3}));
  ballMesh.position.set(0,.4,0);
  scene.add(ballMesh);
  G.ball = {mesh:ballMesh, pos:new THREE.Vector3(0,.4,0), vel:new THREE.Vector3(), owner:null, lastTouch:null};
  resetKickoff('home');
  $('#hud').classList.remove('hidden');
  $('#touch').classList.remove('hidden');
  showScreen(null);
  updateHUD(true);
}
function resetKickoff(team){
  if (!G) return;
  const forms = {home:[[-28,0],[-18,-7],[-18,7],[-7,0],[-2,0]], away:[[28,0],[18,7],[18,-7],[7,0],[2,0]]};
  G.players.forEach((p, i) => {
    const arr = forms[p.team];
    const idx = p.team === 'home' ? i : i - 5;
    p.pos.set(arr[idx][0], 0, arr[idx][1]);
    p.home.set(arr[idx][0], 0, arr[idx][1]);
    p.hasBall = false;
    p.group.position.copy(p.pos);
  });
  G.ball.pos.set(0,.4,0);
  G.ball.vel.set(0,0,0);
  G.ball.owner = null;
  G.ball.lastTouch = null;
  G.ball.mesh.position.copy(G.ball.pos);
  // kickoff possession to nearest CM/ST
  const kick = G.players.find(p => p.team === team && p.role === 'ST') || G.players.find(p => p.team === team);
  if (kick){ G.ball.owner = kick; kick.hasBall = true; }
  G.kickoffTeam = team;
  G.pauseTimer = 1.2;
}
function nearestPlayerToBall(team, exclude){
  const list = G.players.filter(p => p.team === team && p.role !== 'GK' && p !== exclude);
  if (!list.length) return null;
  return list.reduce((a,b) => a.pos.distanceTo(G.ball.pos) < b.pos.distanceTo(G.ball.pos) ? a : b);
}
function teamHasBall(team){ return G.ball.owner && G.ball.owner.team === team; }
function clampPitch(v){ v.x = Math.max(-31.5, Math.min(31.5, v.x)); v.z = Math.max(-20.5, Math.min(20.5, v.z)); return v; }
function faceTo(p, x, z){
  const dx = x - p.pos.x, dz = z - p.pos.z;
  if (Math.abs(dx) + Math.abs(dz) > .01){
    p.face.set(dx,0,dz).normalize();
    p.group.rotation.y = Math.atan2(dx, dz) + Math.PI;
  }
}
function movePlayer(p, dx, dz, dt, speed){
  if (!dx && !dz) return;
  const len = Math.hypot(dx,dz);
  dx /= len; dz /= len;
  p.pos.x += dx * speed * dt;
  p.pos.z += dz * speed * dt;
  clampPitch(p.pos);
  p.group.position.copy(p.pos);
  faceTo(p, p.pos.x + dx, p.pos.z + dz);
}
function gainBall(p){
  if (!G || !p || p.role === 'GK') { /* GK can also hold */ }
  if (G.ball.owner && G.ball.owner !== p){
    G.ball.owner.hasBall = false;
  }
  G.ball.owner = p;
  p.hasBall = true;
  G.ball.lastTouch = p;
}
function releaseBall(){
  if (G.ball.owner) G.ball.owner.hasBall = false;
  G.ball.owner = null;
}
function shootBall(p, target, power){
  if (!G || !p) return;
  releaseBall();
  G.ball.lastTouch = p;
  const dir = new THREE.Vector3(target.x - G.ball.pos.x, 0, target.z - G.ball.pos.z).normalize();
  const speed = 16 + power * 20;
  G.ball.vel.set(dir.x * speed, 2.2 + power * 3.6, dir.z * speed);
  if (p.user){
    G.stats.rating = Math.min(10, G.stats.rating + .05);
  }
}
function passBall(p, teammate){
  if (!G || !p || !teammate) return;
  releaseBall();
  G.ball.lastTouch = p;
  const target = new THREE.Vector3(teammate.pos.x + teammate.face.x*2, .45, teammate.pos.z + teammate.face.z*2);
  const dir = target.clone().sub(G.ball.pos).normalize();
  G.ball.vel.set(dir.x*15, 1.2, dir.z*15);
  if (p.user){
    G.stats.passes++;
    G.stats.rating = Math.min(10, G.stats.rating + .03);
    G.stats.lastPass = {from:p, to:teammate, time:performance.now()};
  }
}
function findPassTarget(p){
  const mates = G.players.filter(x => x.team === p.team && x !== p && x.role !== 'GK');
  if (!mates.length) return null;
  const forward = p.team === 'home' ? 1 : -1;
  const scored = mates.map(m => {
    const dx = (m.pos.x - p.pos.x) * forward;
    const dz = Math.abs(m.pos.z - p.pos.z);
    return {m, score: dx*1.2 - dz*.5 + (m.role === 'ST' ? 2 : 0)};
  }).sort((a,b) => b.score - a.score);
  return scored[0] ? scored[0].m : null;
}

/* ---------------- AI ---------------- */
function updateAI(dt){
  const ball = G.ball;
  G.players.forEach(p => {
    if (p.user) return;
    if (p.role === 'GK'){ updateGK(p, dt); return; }
    const owner = ball.owner;
    const teamHas = owner && owner.team === p.team;
    let target = null;
    if (p === owner){
      const goalX = p.team === 'home' ? 30 : -30;
      const zTarget = Math.max(-3, Math.min(3, ball.pos.z * .4));
      target = new THREE.Vector3(goalX - (p.team==='home'?4:-4), 0, zTarget);
      const distGoal = Math.abs(goalX - p.pos.x);
      if (distGoal < 17 && Math.random() < .7){
        shootBall(p, new THREE.Vector3(goalX, .6, (Math.random()-.5)*5), .65);
        return;
      }
      if (Math.random() < .01){
        const mate = findPassTarget(p);
        if (mate) { passBall(p, mate); return; }
      }
    } else if (teamHas){
      const goalX = p.team === 'home' ? 1 : -1;
      target = new THREE.Vector3(p.home.x + goalX*8, 0, p.home.z*.75 + ball.pos.z*.2);
    } else {
      const chaser = nearestPlayerToBall(p.team);
      if (chaser === p || !chaser){
        target = new THREE.Vector3(ball.pos.x, 0, ball.pos.z);
      } else {
        target = new THREE.Vector3(p.home.x, 0, p.home.z);
      }
    }
    if (target) movePlayer(p, target.x - p.pos.x, target.z - p.pos.z, dt, p.speed);
    // ball control
    if (!ball.owner && p.pos.distanceTo(ball.pos) < 1.15 && ball.pos.y < 1.1) gainBall(p);
    // tackle
    if (owner && owner.team !== p.team && p.pos.distanceTo(owner.pos) < 1.2 && Math.random() < .025){
      owner.hasBall = false; gainBall(p);
    }
  });
}
function updateGK(gk, dt){
  const goalX = gk.team === 'home' ? -29 : 29;
  const zTarget = Math.max(-3.4, Math.min(3.4, G.ball.pos.z));
  const xTarget = goalX + (G.ball.pos.x < 0 ? (gk.team==='home'?1:-1) : (gk.team==='home'?-1:1)) * Math.min(1.5, Math.abs(G.ball.pos.x - goalX)*.05);
  movePlayer(gk, xTarget - gk.pos.x, zTarget - gk.pos.z, dt, gk.speed);
  if (!G.ball.owner && gk.pos.distanceTo(G.ball.pos) < 2.2){
    gainBall(gk);
  }
  if (gk === G.ball.owner){
    const mate = findPassTarget(gk);
    if (mate) passBall(gk, mate);
  }
}

/* ---------------- user ---------------- */
function updateUser(dt){
  const p = G.user;
  if (!p) return;
  let dx = 0, dz = 0;
  const k = G.keys;
  if (k.w || k.arrowup) dx += 1;
  if (k.s || k.arrowdown) dx -= 1;
  if (k.d || k.arrowright) dz += 1;
  if (k.a || k.arrowleft) dz -= 1;
  dx += G.joystick.y;
  dz += G.joystick.x;
  const sprint = (k.shift || G.sprint) && p.stamina > 0;
  const speed = p.speed * (sprint ? 1.42 : 1);
  movePlayer(p, dx, dz, dt, speed);
  if (dx || dz) G.stats.distance += speed * dt;
  p.stamina = Math.max(0, Math.min(100, p.stamina - (sprint ? 14 : 4) * dt));
  if (!sprint) p.stamina = Math.min(100, p.stamina + 2 * dt);
  // pick up ball
  if (!G.ball.owner && p.pos.distanceTo(G.ball.pos) < 1.15 && G.ball.pos.y < 1.1) gainBall(p);
  // shoot charge
  if (G.shooting && G.ball.owner === p){
    G.shootCharge = Math.min(1, G.shootCharge + dt * .9);
  }
}
function userShoot(){
  const p = G.user;
  if (!p) return;
  if (G.ball.owner === p){
    const power = Math.max(.25, G.shootCharge);
    const goalX = 30;
    const aim = new THREE.Vector3(goalX, .7, (Math.random()-.5) * (4.2 - power*1.5));
    shootBall(p, aim, power);
  } else if (G.ball.owner && G.ball.owner.team !== 'home' && p.pos.distanceTo(G.ball.owner.pos) < 1.7){
    if (Math.random() < .45 + p.attributes.defending/250){
      G.ball.owner.hasBall = false;
      gainBall(p);
      G.stats.tackles++;
      G.stats.rating = Math.min(10, G.stats.rating + .16);
    }
  }
  G.shootCharge = 0;
  G.shooting = false;
}
function userPass(){
  const p = G.user;
  if (!p) return;
  if (G.ball.owner === p){
    const mate = findPassTarget(p);
    if (mate) passBall(p, mate);
  }
}

/* ---------------- ball / match ---------------- */
function updateBall(dt){
  const b = G.ball;
  if (b.owner){
    const p = b.owner;
    b.pos.set(p.pos.x + p.face.x * .9, .55, p.pos.z + p.face.z * .9);
    b.vel.set(0,0,0);
    b.mesh.position.copy(b.pos);
    return;
  }
  b.vel.y -= 9.8 * dt;
  b.pos.x += b.vel.x * dt;
  b.pos.y += b.vel.y * dt;
  b.pos.z += b.vel.z * dt;
  if (b.pos.y < .4){ b.pos.y = .4; b.vel.y = -b.vel.y * .35; if (Math.abs(b.vel.y) < .5) b.vel.y = 0; }
  b.vel.x *= Math.pow(.35, dt);
  b.vel.z *= Math.pow(.35, dt);
  // side/back bounces outside goal mouth
  if (b.pos.x > 31 || b.pos.x < -31){
    if (Math.abs(b.pos.z) > 4.1 || b.pos.y > 2.7){
      b.pos.x = Math.max(-31, Math.min(31, b.pos.x));
      b.vel.x *= -.55;
    }
  }
  if (b.pos.z > 20.5 || b.pos.z < -20.5){ b.pos.z = Math.max(-20.5, Math.min(20.5, b.pos.z)); b.vel.z *= -.55; }
  b.mesh.position.copy(b.pos);
  b.mesh.rotation.x += b.vel.z * dt * .3;
  b.mesh.rotation.z -= b.vel.x * dt * .3;
  // goals
  if (b.pos.x > 30.2 && Math.abs(b.pos.z) < 4.1 && b.pos.y < 2.7){
    goal('home'); return;
  }
  if (b.pos.x < -30.2 && Math.abs(b.pos.z) < 4.1 && b.pos.y < 2.7){
    goal('away'); return;
  }
  // pickup by any player
  if (!b.owner){
    for (const p of G.players){
      if (p.pos.distanceTo(b.pos) < 1.05 && b.pos.y < 1.2){
        gainBall(p);
        break;
      }
    }
  }
}
function goal(team){
  if (G.matchOver) return;
  if (team === 'home') G.scoreHome++; else G.scoreAway++;
  // assist
  if (team === 'home' && G.stats.lastPass && G.ball.lastTouch === G.stats.lastPass.to){
    G.stats.assists++;
    G.stats.rating = Math.min(10, G.stats.rating + .6);
  }
  if (team === 'home' && G.ball.lastTouch && G.ball.lastTouch.user){
    G.stats.goals++;
    G.stats.rating = Math.min(10, G.stats.rating + 1.0);
  }
  updateHUD(true);
  G.pauseTimer = 1.6;
  G.kickoffTeam = team === 'home' ? 'away' : 'home';
  setTimeout(() => { if (G && !G.matchOver) resetKickoff(G.kickoffTeam); }, 900);
}
function updateMatch(dt){
  if (!G || !G.running || G.paused || G.matchOver) return;
  if (G.pauseTimer > 0){ G.pauseTimer -= dt; return; }
  G.time -= dt;
  updateUser(dt);
  updateAI(dt);
  updateBall(dt);
  if (G.time <= 0){ G.time = 0; endMatch(); }
}
function endMatch(){
  if (!G || G.matchOver) return;
  G.matchOver = true;
  G.running = false;
  $('#hud').classList.add('hidden');
  $('#touch').classList.add('hidden');
  // final rating
  G.stats.rating = Math.max(4, Math.min(10, G.stats.rating + (G.scoreHome > G.scoreAway ? .2 : G.scoreHome === G.scoreAway ? 0 : -.15)));
  $('#res-score').textContent = `${G.scoreHome} : ${G.scoreAway}`;
  $('#res-clubs').textContent = `${G.homeClub.name} — ${G.awayClub.name}`;
  $('#res-rating').textContent = G.stats.rating.toFixed(1);
  $('#res-goals').textContent = G.stats.goals;
  $('#res-assists').textContent = G.stats.assists;
  $('#res-passes').textContent = G.stats.passes;
  showResult();
}
function quitMatch(){
  if (G){ G.running = false; G.matchOver = true; }
  $('#hud').classList.add('hidden');
  $('#touch').classList.add('hidden');
  showHub();
}

/* ---------------- HUD ---------------- */
function updateHUD(force){
  if (!G) return;
  const now = performance.now();
  if (!force && now - lastHudUpdate < 200) return;
  lastHudUpdate = now;
  $('#hud-home').textContent = G.homeClub.name;
  $('#hud-away').textContent = G.awayClub.name;
  $('#hud-score').textContent = `${G.scoreHome} : ${G.scoreAway}`;
  const m = Math.floor(G.time/60), s = Math.floor(G.time%60);
  $('#hud-time').textContent = `${m}:${String(s).padStart(2,'0')}`;
  $('#hud-name').textContent = `${state.player.firstName} ${state.player.lastName}`;
  $('#hud-rating').textContent = G.stats.rating.toFixed(1);
  $('#hud-stamina').style.width = Math.max(0, Math.min(100, G.user ? G.user.stamina : 100)) + '%';
}
function updateCamera(dt){
  if (!G || !G.user) return;
  const p = G.user;
  const targetPos = new THREE.Vector3(p.pos.x - 11, 8.5, p.pos.z - 5.5);
  const look = new THREE.Vector3(p.pos.x + 6, 1.3, p.pos.z * .8);
  camera.position.lerp(targetPos, Math.min(1, dt * 4.5));
  camera.lookAt(look);
}

/* ---------------- input ---------------- */
function initInput(){
  window.addEventListener('keydown', e => {
    if (!G || !G.running) return;
    const k = e.key.toLowerCase();
    G.keys[k] = true;
    if (k === ' '){
      e.preventDefault();
      if (!G.shooting){ G.shooting = true; G.shootCharge = 0; }
    }
    if (k === 'e'){ e.preventDefault(); userPass(); }
  });
  window.addEventListener('keyup', e => {
    if (!G) return;
    const k = e.key.toLowerCase();
    G.keys[k] = false;
    if (k === ' '){ e.preventDefault(); if (G.shooting) userShoot(); }
  });
  // touch joystick
  const joy = $('#joystick'), stick = $('#stick');
  let joyId = null, joyCx = 0, joyCy = 0;
  joy.addEventListener('pointerdown', e => {
    joyId = e.pointerId; const r = joy.getBoundingClientRect();
    joyCx = r.left + r.width/2; joyCy = r.top + r.height/2; joy.setPointerCapture(e.pointerId); handleJoy(e);
  });
  joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) handleJoy(e); });
  const endJoy = e => { if (e.pointerId === joyId){ joyId = null; G.joystick.x = 0; G.joystick.y = 0; stick.style.transform = 'translate(0,0)'; } };
  joy.addEventListener('pointerup', endJoy); joy.addEventListener('pointercancel', endJoy);
  function handleJoy(e){
    const dx = e.clientX - joyCx, dy = e.clientY - joyCy;
    const max = 44, len = Math.hypot(dx,dy) || 1, k = Math.min(1, max/len);
    const sx = dx*k, sy = dy*k;
    stick.style.transform = `translate(${sx}px,${sy}px)`;
    G.joystick.x = sx / max;
    G.joystick.y = -sy / max;
  }
  const shoot = $('#btn-shoot');
  shoot.addEventListener('pointerdown', e => { e.preventDefault(); if (!G.shooting){ G.shooting = true; G.shootCharge = 0; } shoot.classList.add('active'); });
  const shootEnd = e => { e.preventDefault(); if (G && G.shooting) userShoot(); shoot.classList.remove('active'); };
  shoot.addEventListener('pointerup', shootEnd); shoot.addEventListener('pointercancel', shootEnd);
  $('#btn-pass').addEventListener('pointerdown', e => { e.preventDefault(); userPass(); });
  const sprint = $('#btn-sprint');
  sprint.addEventListener('pointerdown', e => { e.preventDefault(); G.sprint = true; sprint.classList.add('active'); });
  const sprintEnd = e => { e.preventDefault(); G.sprint = false; sprint.classList.remove('active'); };
  sprint.addEventListener('pointerup', sprintEnd); sprint.addEventListener('pointercancel', sprintEnd);
}

/* ---------------- loop ---------------- */
function animate(){
  animId = requestAnimationFrame(animate);
  const dt = Math.min(.05, clock ? clock.getDelta() : .016);
  if (G && G.running && !G.paused && !G.matchOver){
    updateMatch(dt);
    updateCamera(dt);
    updateHUD(false);
  } else if (G && G.user){
    updateCamera(dt);
  }
  if (renderer && scene && camera) renderer.render(scene, camera);
}
function startMatch(){
  if (!state) return;
  if (!G){ init3D(); initInput(); clock = new THREE.Clock(); }
  // remove old ball/players handled in setup
  if (G && G.ball && G.ball.mesh) scene.remove(G.ball.mesh);
  if (G && G.players) G.players.forEach(p => scene.remove(p.group));
  setupMatch();
  G.user.stamina = 100;
  if (!animId) animate();
}

/* ---------------- init ---------------- */
window.addEventListener('resize', () => { resize3D(); });
window.PRO_CAREER_3D_DEBUG = {
  get state(){ return state; },
  get G(){ return G; },
  get animId(){ return animId; },
  get debugInfo(){ return G ? {running:G.running, paused:G.paused, over:G.matchOver, time:G.time} : null; },
  startMatch, endMatch, setupMatch, updateMatch,
  forceGoal(){ if (G){ G.ball.owner = null; G.ball.lastTouch = null; G.ball.pos.set(30.6,.5,0); G.ball.vel.set(2,0,0); } }
};
showStart();
