atch(e){}
  if(!Array.isArray(list)){
    list=[];
    const old=store.get('tarot.profile'); // migration du profil unique V1.1
    if(old){ try{ const p=JSON.parse(old); p.id='p1'; list.push(p);
      [3,4,5].forEach(n=>{ const s=store.get('tarot.stats.'+n); if(s) store.set('tarot.stats.p1.'+n, s); });
      store.set('tarot.current','p1'); }catch(e){} }
    store.set('tarot.profiles', JSON.stringify(list));
  }
  return list;
}
/* ---------- Avatars et cadres (catalogue validé le 23/08/2026, images dans menu/avatars.jpg) ---------- */
// Le profil enregistre l'identifiant : on peut compléter la liste, mais pas changer un identifiant ni l'ordre (place dans l'image, 5 par ligne).
const AVATARS=[
  ['roi-pique','Roi de pique'],['dame-pique','Dame de pique'],['valet-pique','Valet de pique'],['roi-coeur','Roi de cœur'],['dame-coeur','Dame de cœur'],
  ['cavalier-coeur','Cavalier de cœur'],['dame-carreau','Dame de carreau'],['valet-carreau','Valet de carreau'],['roi-trefle','Roi de trèfle'],['cavalier-trefle','Cavalier de trèfle'],
  ['bateleur','Le Bateleur'],['papesse','La Papesse'],['imperatrice',"L'Impératrice"],['empereur',"L'Empereur"],['chariot','Le Chariot'],
  ['force','La Force'],['etoile',"L'Étoile"],['soleil','Le Soleil'],['excuse',"L'Excuse"],['monde','Le Monde'],
].map(([id,name],i)=>({id,name,free:i<10,pos:`${i%5*25}% ${Math.floor(i/5)*100/3}%`}));
// Pas d'orange : à la table, il désigne le preneur.
const FRAMES={rouge:['Rouge','#c94f3d'],bleu:['Bleu','#2f6fb0'],turquoise:['Turquoise','#1e9aa0'],vert:['Vert','#2f8f57'],violet:['Violet','#7d4fa3'],rose:['Rose','#d9679a'],noir:['Noir','#2b2118']};
const frameId=p=>Object.hasOwn(FRAMES,p.cadre||'')?p.cadre:'rouge';
const faceImg=a=>`<i class="face" style="background-position:${a.pos}"></i>`;
const faceOf=p=>{ const a=AVATARS.find(a=>a.id===p.avatar); return a?faceImg(a):'🙂'; };
const bigFace=p=>`<div class="m-face" style="--sc:${FRAMES[frameId(p)][1]}">${faceOf(p)}</div>`;
// Haut du formulaire de profil : l'avatar et son crayon, le bouton, les couleurs du cadre, puis la liste une fois ouverte.
const lookEditor=(p,open)=>`<div class="m-look"><button type="button" class="m-pen" data-pick aria-label="Choisir mon avatar">${bigFace(p)}<span aria-hidden="true">✏️</span></button>
  <div><button type="button" class="cta" data-pick aria-expanded="${open}">${open?'Fermer la liste':'Choisir mon avatar'}</button>
  <div class="m-dots" role="group" aria-label="Couleur de mon cadre"><span>Mon cadre</span>${Object.entries(FRAMES).map(([id,[n,c]])=>{ const on=id===frameId(p);
    return `<button type="button" class="${on?'on':''}" aria-pressed="${on}" aria-label="${n}" title="${n}" data-frame="${id}" style="background:${c}"></button>`; }).join('')}</div></div></div>
  ${open?`<div class="m-avatars">${AVATARS.filter(a=>a.free).map(a=>{ const on=a.id===p.avatar;
    return `<button type="button" class="${on?'on':''}" aria-pressed="${on}" data-avatar="${a.id}">${faceImg(a)}${a.name}</button>`; }).join('')}</div>`:''}`;
let PROFILES = loadProfiles();
let PROFILE = PROFILES.find(p=>p.id===store.get('tarot.current')) || null;
if(AUTO) PROFILE = AUTO_DUP ? {id:'robot2', pseudo:'Robot 2', niveau:4, caractere:3} : {id:'robot', pseudo:'Robot témoin', niveau:4, caractere:3};
const savedProfile = !!PROFILE;
if(!PROFILE) PROFILE={id:null, pseudo:'Moi', niveau:3, caractere:3};
let EDIT = PROFILE; // profil affiché dans le formulaire
function saveProfiles(){ store.set('tarot.profiles', JSON.stringify(PROFILES)); }
const statsKey = ()=>'tarot.stats.'+(PROFILE.id||'anon')+'.'+G.n;
function loadStats(){ G.stats = JSON.parse(store.get(statsKey()) || '{"donnes":0,"prises":0,"reussies":0,"appele":0,"ptsPlus":0,"ptsMoins":0,"petitGagne":0,"petitPerdu":0,"poignees":0}'); }
function saveStats(){ store.set(statsKey(), JSON.stringify(G.stats)); }

/* ---------- Vivier de duplicate (V0 — règles validées le 30/10/2026) ----------
   · seules les donnes jouées en GARDE ou GARDE SANS entrent dans le vivier
   · un joueur ne reçoit JAMAIS deux fois la même donne (ni une donne qu'il a lui-même jouée)
   · enchères libres pour les joueurs suivants (Petite → Garde contre)
   · comparaison à poste égal : même main (siège « Moi »), même rôle */
const VIVIER_MAX = 400;
const vivierKey = n => 'tarot.vivier.'+n;
const seenKey = () => 'tarot.seen.'+(PROFILE.id||'anon');
function loadVivier(n){ try{ return JSON.parse(store.get(vivierKey(n))||'[]'); }catch(e){ return []; } }
function saveVivier(n, v){ store.set(vivierKey(n), JSON.stringify(v.slice(-VIVIER_MAX))); }
function loadSeen(){ try{ return new Set(JSON.parse(store.get(seenKey())||'[]')); }catch(e){ return new Set(); } }
function markSeen(id){ const s=loadSeen(); s.add(id); store.set(seenKey(), JSON.stringify([...s])); }
function ensureSeeds(){
  if(AUTO || store.get('tarot.seeded.v12')) return;
  [3,4,5].forEach(n=>{
    const v=loadVivier(n); const ids=new Set(v.map(d=>d.id));
    (SEED_VIVIER[n]||[]).forEach(d=>{ if(!ids.has(d.id)) v.unshift(JSON.parse(JSON.stringify(d))); });
    saveVivier(n, v);
  });
  store.set('tarot.seeded.v12','1');
}
function originSeat(d){
  const s=d.origin?.takerSeat;
  if(Number.isInteger(s) && s>=0 && s<d.n) return s;
  // V1.2: seule la main du profil créateur (siège 0) était enregistrée avec son score.
  // On ne devine pas le siège d'un bot à partir de son nom.
  const initial=(d.results||[])[0];
  return initial && initial.role==='Preneur' && initial.pseudo===d.origin?.by && d.origin?.taker===d.origin?.by ? 0 : null;
}
function dupAvailable(n){ const seen=loadSeen(); return loadVivier(n).filter(d=>!seen.has(d.id) && originSeat(d)!==null); }
function pickDuplicate(n){ const pool=dupAvailable(n); return pool.length? pool[Math.floor(Math.random()*pool.length)] : null; }
const newDealId = n => 'D'+n+'-'+Date.now().toString(36).slice(-4).toUpperCase()+Math.random().toString(36).slice(2,4).toUpperCase();

/* ---------- Cartes ---------- */
function buildDeck(){
  const d = [];
  for(const s of ['♠','♥','♦','♣']) for(let r=1;r<=14;r++)
    d.push({kind:'suit', suit:s, rank:r, pts: r===14?4.5 : r===13?3.5 : r===12?2.5 : r===11?1.5 : 0.5, id:s+r});
  for(let a=1;a<=21;a++)
    d.push({kind:'atout', num:a, pts:(a===1||a===21)?4.5:0.5, id:'A'+a});
  d.push({kind:'excuse', pts:4.5, id:'EX'});
  return d; // 78
}
const isBout = c => c.kind==='excuse' || (c.kind==='atout' && (c.num===1||c.num===21));
const isPetit = c => c.kind==='atout' && c.num===1;
const cardName = c => c.kind==='excuse' ? "L'Excuse — ★ bout"
  : c.kind==='atout' ? (c.num===1?`Le Petit — atout 1 · ★ bout` : c.num===21?`Le 21 — atout · ★ bout` : `Atout ${c.num}`)
  : `${RANK_LABEL[c.rank]||c.rank} de ${SUIT_NAME[c.suit]} ${c.suit}${isBout(c)?' · ★ bout':''}`;
// Pour l'historique : « le 7 de cœur », « la Dame de pique », « le 14 d'atout », « le Petit », « l'Excuse »
const cardPhrase = c => c.kind==='excuse' ? "l'Excuse"
  : c.kind==='atout' ? (c.num===1 ? 'le Petit' : `le ${c.num} d'atout`)
  : `${c.rank===13?'la':'le'} ${RANK_LABEL[c.rank]||c.rank} de ${SUIT_NAME[c.suit].toLowerCase()}`;
function sortHand(h){
  h.sort((a,b)=>{
    const ka = a.kind==='suit' ? SUIT_ORDER.indexOf(a.suit)*100 + a.rank : SUIT_ORDER.indexOf('A')*100 + (a.kind==='atout'?a.num:22);
    const kb = b.kind==='suit' ? SUIT_ORDER.indexOf(b.suit)*100 + b.rank : SUIT_ORDER.indexOf('A')*100 + (b.kind==='atout'?b.num:22);
    return ka-kb;
  });
}
const sumPts = cards => cards.reduce((s,c)=>s+c.pts,0);
const atouts = h => h.filter(c=>c.kind==='atout');
const rois   = h => h.filter(c=>c.kind==='suit'&&c.rank===14);
const bouts  = h => h.filter(isBout);
const rnd = a => a[Math.floor(Math.random()*a.length)];

/* ---------- Journal / toast / clochette ---------- */
const LOG_MAX=200; // environ deux donnes ; le panneau défile
function logEv(txt, cls=''){
  const j = $('#journal'); const d = document.createElement('div');
  d.className='ev '+cls; d.textContent = txt; j.appendChild(d);
  while(j.children.length>LOG_MAX) j.removeChild(j.firstChild);
  followLog();
}
// Le panneau suit la dernière ligne, sauf si on l'a fait défiler pour relire le début.
let logFollow=true;
const followLog=()=>{ const j=$('#journal'); if(logFollow) j.scrollTop=j.scrollHeight; };
$('#journal').addEventListener('scroll',e=>{ const j=e.target; logFollow = j.scrollHeight-j.scrollTop-j.clientHeight<30; });
new ResizeObserver(followLog).observe($('#journal')); // le panneau du contrat grandit : le journal rétrécit
// Phrase de l'historique : « Tu joues… » pour moi, « Karim joue… » pour les autres
const logPlayer = (i, tu, il, cls) => logEv(i===G.me && !AUTO ? `Tu ${tu}` : `${G.players[i].name} ${il}`, cls);
let toastTimer=null;
function toast(txt, ms=1800){
  const t=$('#toast'); t.textContent=txt; t.style.opacity=1;
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.style.opacity=0, ms);
}
let audioCtx=null;
function bell(){
  try{
    audioCtx = audioCtx || new (window.AudioContext||window.webkitAudioContext)();
    const o=audioCtx.createOscillator(), g=audioCtx.createGain();
    o.type='sine'; o.frequency.value=1174;
    g.gain.setValueAtTime(.0001, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.22, audioCtx.currentTime+.02);
    g.gain.exponentialRampToValueAtTime(.0001, audioCtx.currentTime+.7);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime+.75);
  }catch(e){}
  try{ if(!AUTO && navigator.vibrate) navigator.vibrate(70); }catch(e){} // petit vibreur quand c'est à toi (comme Tarot Classic)
  $('#bell').hidden=false; clearTimeout(bell._t); bell._t=setTimeout(()=>$('#bell').hidden=true, 2600);
}
/* ---------- Musique d'ambiance synthétisée (boucle légère) ---------- */
function toggleMusic(){
  try{
    audioCtx = audioCtx || new (window.AudioContext||window.webkitAudioContext)();
    if(G.musicOn){ G.musicOn=false; if(G.music) G.music.forEach(n=>{try{n.stop()}catch(e){}}); G.music=null; }
    else{
      G.musicOn=true;
      const master=audioCtx.createGain(); master.gain.value=.045; master.connect(audioCtx.destination);
      const chords=[[261.6,329.6,392],[220,261.6,329.6],[174.6,220,261.6],[196,246.9,293.7]];
      let step=0;
      const nodes=[];
      const tick=()=>{
        if(!G.musicOn) return;
        const ch=chords[step%4]; step++;
        ch.forEach((f,i)=>{
          const o=audioCtx.createOscillator(), g=audioCtx.createGain();
          o.type='triangle'; o.frequency.value=f*(i===0?0.5:1);
          g.gain.setValueAtTime(.0001,audioCtx.currentTime);
          g.gain.exponentialRampToValueAtTime(.8,audioCtx.currentTime+.4);
          g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+2.8);
          o.connect(g).connect(master); o.start(); o.stop(audioCtx.currentTime+3);
          nodes.push(o);
        });
        G.musicTimer=setTimeout(tick, 2000);
      };
      tick(); G.music=nodes;
    }
  }catch(e){}
  $('#music-state').textContent = G.musicOn?'on':'off';
}
/* ================================================================
   DÉMARRAGE D'UNE TABLE
   ================================================================ */
function pickBots(){
  // niveau auto-évalué → composition de la table
  const niv = PROFILE.niveau;
  let levels;
  if(niv<=2)      levels = [1,1,1,1];            // Découverte
  else if(niv<=4) levels = [1,2,2,3];            // Club
  else            levels = [2,3,3,3];            // Compétition
  const pool = [...BOT_POOL].sort(()=>Math.random()-.5);
  const bots=[];
  for(let i=0;i<G.n-1;i++){
    const b=pool[i%pool.length];
    bots.push({...b, level: levels[Math.min(i,3)] || b.level});
  }
  return bots;
}
function setupPlayers(){
  const bots = pickBots();
  G.players = [{name:PROFILE.pseudo||'Moi', emoji:faceOf(PROFILE), color:FRAMES[frameId(PROFILE)][1], level:AUTO?3:0, human:!AUTO}];
  bots.forEach(b=>G.players.push(b));
  G.me=0;
}
function seatAngles(n){
  // Moi en bas au centre ; ordre de jeu ANTIHORAIRE (sens FFT — retour Marc du 30/10) :
  // le joueur qui suit est à ma DROITE, puis on tourne vers le haut et la gauche.
  if(n===3) return [90, 330, 210];
  if(n===4) return [90, 0, 270, 180];
  return [90, 18, 306, 234, 162]; // 72° réguliers
}
/* ---------- Mise en page adaptative (ordinateur, tablette, Z Fold, téléphone paysage) ---------- */
const L={};
function layout(){
  const W=window.innerWidth, H=window.innerHeight;
  const btn = H<=520 ? 36 : 44;
  const railW=Math.round(Math.max(140, Math.min(210, W*0.15)));
  const perRow=Math.max(1, Math.floor((railW+6)/(btn+6)));
  const tbH=Math.ceil(7/perRow)*(btn+6);
  const ch=Math.round(Math.max(62, Math.min(170, H*(H>520?0.19:0.165), W*0.11)));  // cartes nettement plus grandes qu'en V1.1
  const cw=Math.round(ch*0.52);                                       // proportions d'une vraie carte de tarot
  const areaW=W-railW-24;
  const handH=ch*1.5;                       // place réservée à la main, entièrement visible
  const top=12, bottomLimit=H-handH;
  const seatM=Math.max(44, Math.min(78, ch*0.5));
  let fh=Math.max(120, (bottomLimit-top-seatM*1.6)*0.82);   // table resserrée (retour Marc)
  let fw=Math.min(areaW*0.62, areaW-2*seatM-40, fh*2.0);
  fh=Math.min(fh, fw/1.45);
  const cx=12+areaW/2;
  const cy=Math.max(top+seatM+fh/2, (top+seatM*0.9 + bottomLimit-seatM*0.25)/2);
  Object.assign(L,{W,H,railW,ch,cw,fw,fh,cx,cy,seatM});
  const r=document.documentElement.style;
  document.body.classList.toggle('small-cards', ch<110);
  r.setProperty('--card-w',cw+'px'); r.setProperty('--card-h',ch+'px');
  r.setProperty('--felt-w',fw+'px'); r.setProperty('--felt-h',fh+'px');
  r.setProperty('--felt-x',cx+'px'); r.setProperty('--felt-y',cy+'px');
  r.setProperty('--rail-w',railW+'px'); r.setProperty('--tb-h',tbH+'px');
  r.setProperty('--pivot',Math.round(ch*3.4)+'px');
  r.setProperty('--av',Math.round(Math.max(40,Math.min(60,ch*0.46)))+'px');
  if(sceneOn()) sceneLayout();
}
function seatPos(angleDeg, isMe){
  const a=angleDeg*Math.PI/180;
  if(isMe) return {x:L.cx, y:L.cy+L.fh/2-4};
  const rx=L.fw/2+L.seatM*0.95, ry=L.fh/2+L.seatM*0.7;
  return {x:L.cx+rx*Math.cos(a), y:L.cy+ry*Math.sin(a)};
}
function renderSeats(){
  layout();
  const box=$('#seats'); box.innerHTML='';
  const angles=seatAngles(G.n);
  for(let i=0;i<G.n;i++){
    const p=G.players[i];
    const pos=sceneOn() ? sceneSeat(i) : seatPos(angles[i], i===G.me);
    const el=document.createElement('div');
    el.className='seat'+(i===G.me?' me':''); el.id='seat-'+i;
    el.style.left=pos.x+'px'; el.style.top=pos.y+'px';
    el.style.setProperty('--sc', p.color);
    el.innerHTML=`<div class="avatar">${p.emoji}<span class="role-crown" id="crown-${i}" hidden></span></div>
      <div class="nm">${p.name}</div>`;
    box.appendChild(el);
  }
  renderSlots(angles);
  renderCrowns();
  setActive(G.active??-1); // les sièges viennent d'être recréés (écran tourné ou redimensionné)
}
function renderSlots(angles){
  const box=$('#slots'); box.innerHTML='';
  for(let i=0;i<G.n;i++){
    const a=seatAngles(G.n)[i]*Math.PI/180;
    const [kx,ky]=sceneOn() ? [G.n===3?0.28:0.31, i===G.me?0.2:0.26] : [0.27,0.25];
    const pos={x:L.cx+L.fw*kx*Math.cos(a), y:L.cy+L.fh*ky*Math.sin(a)};
    const el=document.createElement('div');
    el.className='slot'; el.id='slot-'+i;
    el.style.left=pos.x+'px'; el.style.top=pos.y+'px';
    box.appendChild(el);
  }
  renderTrick();
}
/* ---------- Rendu des cartes ---------- */
// Images : jeu complet « Deck of french tarot playing cards » (voir cartes/SOURCE.md).
const CARD_SUIT_FILE={'♠':'P','♥':'C','♦':'K','♣':'T'};
const cardImg=c=>'cartes/'+(c.kind==='excuse' ? 'Exc' : c.kind==='atout' ? c.num+'AT'
  : ({1:'A',11:'V',12:'C',13:'D',14:'R'}[c.rank]||c.rank)+CARD_SUIT_FILE[c.suit])+'.webp';
const cardPreload=buildDeck().map(c=>{ const i=new Image(); i.src=cardImg(c); return i; }); // évite les cartes blanches à la 1ʳᵉ donne
function cardEl(c, small=false){
  const el=document.createElement('div');
  el.className='card';
  if(c.kind==='suit'){
    el.classList.add((c.suit==='♥'||c.suit==='♦')?'red':'black');
    const rl = c.rank>10? {11:'V',12:'C',13:'D',14:'R'}[c.rank] : c.rank;
    el.innerHTML=`<div class="corner">${rl}<span class="s">${c.suit}</span></div>
      <div class="pip">${c.suit}</div>
      <div class="corner br">${rl}<span class="s">${c.suit}</span></div>`;
  }else if(c.kind==='atout'){
    el.classList.add('atout');
    el.innerHTML=`<div class="frame"></div>
      <div class="corner" style="color:#8a6d1a;">${c.num}<span class="s">✦</span></div>
      <div class="tnum">${c.num}${isBout(c)?' <span class="star">★</span>':''}</div>
      <div class="corner br" style="color:#8a6d1a;">${c.num}<span class="s">✦</span></div>`;
  }else{
    el.classList.add('excuse');
    el.innerHTML=`<div class="corner" style="color:#7d5ba6;">EX<span class="s">★</span></div>
      <div style="font-size:13px;font-weight:700;color:#7d5ba6;text-align:center;line-height:1.1;">L'EXCUSE<br><span class="star">★ bout ★</span></div>
      <div class="corner br" style="color:#7d5ba6;">EX<span class="s">★</span></div>`;
  }
  const img=document.createElement('img');
  img.className='face'; img.alt=cardName(c); img.draggable=false;
  img.onerror=()=>img.remove(); // image indisponible : la carte dessinée en dessous reste visible
  img.src=cardImg(c); el.appendChild(img);
  // petits écrans : indice agrandi par-dessus l'image
  const idx=document.createElement('span'); idx.className='idx';
  idx.innerHTML=c.kind==='excuse' ? '★' : c.kind==='atout' ? c.num
    : ({1:'1',11:'V',12:'C',13:'D',14:'R'}[c.rank]||c.rank)+`<i>${c.suit}</i>`;
  el.appendChild(idx);
  el.dataset.cid=c.id;
  return el;
}
function renderHand(){
  const hand=G.players[G.me].hand||[]; sortHand(hand); // pas encore de main pendant l’entrée
  const box=$('#hand'); box.innerHTML='';
  const n=hand.length; if(!n) return;
  // Éventail à arc unique (pivot sous la main) — cartes grandes et entièrement visibles
  const cw=L.cw||58, areaW=(L.W||window.innerWidth)-(L.railW||190)-24;
  const totalArc = Math.min(34, n*2.1);
  // la rotation autour du pivot élargit aussi l'éventail : sans la déduire, les cartes du bord sortaient de l'écran à 3 joueurs
  const ch=L.ch||86, spread=2*3.4*ch*Math.sin(totalArc/2*Math.PI/180)+ch*0.3;
  const step = n>1 ? Math.min(cw*0.62, (areaW*0.97-cw-spread)/(n-1)) : 0;
  const a0 = -totalArc/2, da = n>1? totalArc/(n-1) : 0;
  const x0 = -((n-1)*step)/2;
  const legal = (G.phase==='play' && G.turn===G.me && !AUTO) ? legalPlays(hand) : null;
  hand.forEach((c,i)=>{
    const el=cardEl(c);
    el.style.setProperty('--x', (x0+step*i)+'px');
    el.style.setProperty('--r', (a0+da*i)+'deg');
    el.style.zIndex=i+1;
    if(legal){
      if(legal.includes(c)){ el.classList.add('playable'); el.onclick=()=>{ if(peekLock){ peekLock=false; return; } hidePeek(); playHumanCard(c); }; }
      else{ el.classList.add('disabled'); el.onclick=()=>{ if(peekLock){ peekLock=false; return; } explainIllegal(c, hand); }; }
    }else if(G.phase==='ecart' && G.taker===G.me && !AUTO){
      el.classList.add('playable');
      if(G.discardSel.has(c.id)) el.classList.add('selected');
      el.onclick=()=>{ if(peekLock){ peekLock=false; return; } toggleDiscard(c, el); };
    }
    attachZoom(el, c);
    box.appendChild(el);
  });
}
// Tap sur une carte grisée → on explique pourquoi elle n'est pas jouable (règles FFT : fournir / couper / surcouper)
function explainIllegal(c, hand){
  const lead=ledColor(G.trick);
  let msg;
  if(!G.trick.length && G.n===5 && G.called && G.trickNo===0 && c.kind==='suit' && c.suit===G.called.suit)
    msg=`1ᵉʳ tour : interdit d'entamer à ${SUIT_NAME[G.called.suit]} ${G.called.suit} (couleur appelée), sauf avec la carte appelée. Dès le 2ᵉ tour, c'est libre.`;
  else if(!lead) msg="L'Excuse ouvre le pli : tu peux jouer la carte de ton choix.";
  else if(lead.kind==='atout'){
    const best=Math.max(0,...G.trick.filter(t=>t.card.kind==='atout').map(t=>t.card.num));
    msg = hand.some(x=>x.kind==='atout'&&x.num>best)
      ? `Obligation de surcouper : joue un atout plus fort que le ${best}.`
      : "Obligation de jouer atout.";
  }else if(hand.some(x=>x.kind==='suit'&&x.suit===lead.suit)){
    msg = `Tu dois fournir à ${SUIT_NAME[lead.suit]} ${lead.suit}.`;
  }else if(hand.some(x=>x.kind==='atout')){
    msg = `Pas de ${SUIT_NAME[lead.suit]} ${lead.suit} en main : obligation de couper (joue un atout).`;
  }else{
    msg = "Tu n'as ni la couleur demandée ni atout : défausse libre — toutes tes cartes sont jouables.";
  }
  toast(msg, 2600);
}
function renderTrick(){
  for(let i=0;i<G.n;i++){
    const s=$('#slot-'+i); if(!s) continue;
    s.innerHTML=''; s.classList.remove('glow');
    const pl=G.trick.find(t=>t.player===i);
    if(pl) s.appendChild(cardEl(pl.card));
  }
}
function setActive(i){ // joueur attendu, -1 : personne
  G.active=i;
  document.querySelectorAll('.seat').forEach(s=>s.classList.remove('active'));
  const el=$('#seat-'+i); if(el) el.classList.add('active');
}
function setBidTag(i, txt, pass=false){
  const av=$('#seat-'+i+' .avatar'); if(!av) return;
  av.querySelectorAll('.bid-tag').forEach(t=>t.remove());
  if(!txt) return;
  const t=document.createElement('div'); t.className='bid-tag'+(pass?' pass':''); t.textContent=txt;
  av.appendChild(t);
}
function clearBidTags(){ document.querySelectorAll('.bid-tag').forEach(t=>t.remove()); }
// Couleur et taille : .role-crown.preneur dans index.html
const CROWN='<svg viewBox="0 0 48 34" aria-hidden="true"><path d="M5 29 2 9l11 8L24 3l11 14 11-8-3 20Z"/><path class="bande" d="M6 25h36"/><circle cx="2.8" cy="8" r="2.6"/><circle cx="24" cy="3.4" r="3"/><circle cx="45.2" cy="8" r="2.6"/></svg>';
function renderCrowns(){
  for(let i=0;i<G.n;i++){
    const seat=$('#seat-'+i), cr=$('#crown-'+i); if(!seat||!cr) continue;
    seat.classList.toggle('taker', i===G.taker && !!G.contract);
    seat.querySelectorAll('.called-mini,.called-suit,.role-tag').forEach(e=>e.remove());
    cr.classList.toggle('preneur', i===G.taker);
    if(i===G.taker){ cr.hidden=false; cr.innerHTML=CROWN; cr.title='Preneur'; }
    else if(G.partnerKnown && i===G.partner){ cr.hidden=false; cr.textContent='🤝'; cr.title='Appelé'; }
    else cr.hidden=true;
    if(i===G.taker && G.contract){
      const c=CONTRACTS.find(x=>x.id===G.contract);
      const tag=document.createElement('div'); tag.className='role-tag '+c.cls; tag.textContent='Preneur · '+c.label;
      seat.appendChild(tag);
      if(G.n===5 && G.called){
        // Afficher la couleur, pas une carte supplémentaire.
        const m=document.createElement('span');
        m.className='called-suit '+((G.called.suit==='♥'||G.called.suit==='♦')?'red':'black');
        m.textContent=G.called.suit;
        m.title=`Couleur appelée : ${SUIT_NAME[G.called.suit]} (${RANK_LABEL[G.called.rank]} appelé)`;
        m.setAttribute('aria-label',m.title); seat.appendChild(m);
      }
    }
  }
}
function renderDonnePanel(){
  const p=$('#donne-panel');
  let html='';
  if(G.contract){
    const c=CONTRACTS.find(x=>x.id===G.contract);
    html+=`<div class="row"><span>Contrat</span><span class="badge ${c.cls}">${c.label}</span></div>`;
    html+=`<div class="row"><span>Preneur</span><b>${G.players[G.taker].name}</b></div>`;
    if(G.n===5){
      const callLbl = G.called? `${RANK_LABEL[G.called.rank]} de ${SUIT_NAME[G.called.suit]}` : '—';
      html+=`<div class="row"><span>Appel</span><b>${callLbl}</b></div>`;
      if(G.alone) html+=`<div class="row"><span></span><span class="badge gs">Seul contre 4</span></div>`;
      else if(G.partnerKnown) html+=`<div class="row"><span>Appelé</span><span class="badge appele">${G.players[G.partner].name}</span></div>`;
    }
    const camps = attackCards();
    const nb = camps.filter(isBout).length + (G.taker===G.me ? G.players[G.me].hand.filter(isBout).length : 0);
    html+=`<div class="row"><span>Points attaque</span><b>${fmtPts(sumPts(camps))}</b></div>`;
    html+=`<div class="row"><span>Bouts (attaque)</span><b>★ ${nb}</b></div>`;
  }else{
    html=`<div style="text-align:center;color:#7a6a55;">Enchères en cours…</div>`;
  }
  if(G.dup) html=`<div class="row"><span>Donne</span><span class="badge dup">🏆 ${G.dup.id}</span></div>`+html;
  p.innerHTML=html;
  $('#my-score').textContent='Points : '+(G.marque? G.marque[G.me]:0);
}
const fmtPts = x => (Math.round(x*2)/2).toString().replace('.',',');
function attackCards(){
  // V1.2 : uniquement ce qui est PUBLIC — les plis remportés par l'attaque.
  // L'écart n'est compté que si c'est MOI le preneur (sinon le compteur trahissait les points
  // cachés de l'écart dès le premier pli : « il compte les points du chien » — retour Marc 30/10).
  let cards=[];
  attackCamp().forEach(i=>{ (G.tricksWon[i]||[]).forEach(c=>cards.push(c)); });
  if(G.taker===G.me) cards=cards.concat(G.ecart);
  return cards;
}
function attackCamp(){
  if(G.n!==5) return [G.taker];
  if(G.alone) return [G.taker];
  if(G.partnerKnown) return [G.taker, G.partner];
  return [G.taker];
}
/* ================================================================
   DÉROULEMENT D'UNE DONNE — machine à états robuste
   ================================================================ */
async function startTable(n, opts={}){
  G.n=n; loadStats(); setupPlayers();
  G.marque=G.players.map(()=>0);
  G.active=-1; $('#journal').innerHTML=''; logFollow=true;
  resetRoom(); renderSeats();
  $('#screen-select').hidden=true; $('#screen-table').hidden=false;
  $('#my-name').textContent=PROFILE.pseudo||'Moi';
  updateProbaPanel();
  if(sceneOn() && !AUTO && !await enterRoom()) return;
  await newDeal(opts.dup||null);
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
async function newDeal(dup=null){
  const deal=(G.dealId=(G.dealId||0)+1); // jeton : toute boucle d'une donne abandonnée s'arrête
  const alive=()=>deal===G.dealId;
  G.phase='deal'; G.chien=[]; G.bids=[]; G.taker=-1; G.contract=null;
  G.called=null; G.partner=-1; G.partnerKnown=false; G.alone=false;
  G.trick=[]; G.tricksWon=G.players.map(()=>[]); G.ecart=[];
  G.petitAuBout=null; G.poignees={}; G.discardSel=new Set(); G._excuseSwap=[]; G.trickNo=0;
  G.trickWinners=[]; G.petitTrick=null; G.excuseWins=false; // gagnant de chaque pli, pli du Petit, chelem fini par l'Excuse
  G.dup=dup; G.rec=null;
  const cfg=CFG[G.n];
  let hands, chienCards;
  if(dup){
    // DUPLICATE : la donne est servie à l'identique (mêmes mains, même chien, même donneur)
    const byId=Object.fromEntries(buildDeck().map(c=>[c.id,c]));
    // Rotation complète des sièges : le joueur reçoit la main du preneur initial,
    // sans modifier l'ordre relatif des autres mains ou du donneur.
    const seat=originSeat(dup);
    if(seat===null){ toast('Donne ancienne sans siège du preneur vérifiable.'); return; }
    hands=dup.hands.map((_,i)=>dup.hands[(i+seat)%G.n].map(id=>byId[id]));
    chienCards=dup.chien.map(id=>byId[id]);
    G.dealer=(dup.dealer-seat+G.n)%G.n;
    markSeen(dup.id); // règle Marc : jamais deux fois la même donne pour un même joueur (même abandonnée)
  }else{
    G.dealer=(G.dealer+1)%G.n;
    const deck=shuffle(buildDeck());
    hands=G.players.map((_,i)=>deck.slice(i*cfg.cards,(i+1)*cfg.cards));
    chienCards=deck.slice(G.n*cfg.cards);
  }
  G.players.forEach(p=>p.hand=[]);
  setActive(-1); clearBidTags(); renderCrowns(); renderDonnePanel(); renderTrick(); renderHand();
  $('#chien-area').innerHTML=''; $('#chien-area').hidden=true;
  // Distribution ANIMÉE et visible (retour Marc : voir la donne se faire)
  const first=(G.dealer+1)%G.n;
  toast(dup ? `🏆 Duplicate ${dup.id} — distribution…` : 'Distribution…', cfg.cards*G.n*70);
  // paquets de 3 par joueur, chien pioché en cours de distribution
  // (emplacements du chien DISTINCTS : un doublon amputait le chien et la main du preneur — bug bloquant)
  const chienQueue=[...chienCards];
  const chienSlots=new Set(); while(chienSlots.size<cfg.chien) chienSlots.add(Math.floor(Math.random()*(cfg.cards/3)));
  for(let pkt=0; pkt<cfg.cards/3; pkt++){
    for(let j=0;j<G.n;j++){
      if(!alive()) return; // donne abandonnée (changement de table)
      const pi=(first+j)%G.n;
      if(chienSlots.has(pkt) && chienQueue.length && j===Math.floor(G.n/2)){
        G.chien.push(chienQueue.shift());
        flyCard('chien'); await T(90);
      }
      for(let k=0;k<3;k++){
        const c=hands[pi][pkt*3+k]; G.players[pi].hand.push(c);
        if(!AUTO) flyCardToSeat(pi);
      }
      if(pi===G.me) renderHand();
      await T(110);
    }
  }
  G.chien.push(...chienQueue); // sécurité : le chien est TOUJOURS complet
  // invariant FFT : chaque main a exactement cfg.cards cartes, le chien cfg.chien
  if(G.players.some(p=>p.hand.length!==cfg.cards) || G.chien.length!==cfg.chien){
    console.warn('distribution invalide — on redonne');
    logEv('Erreur de distribution — on redonne');
    if(alive()) return newDeal();
    return;
  }
  // enregistrement de la donne (graine = distribution complète) pour le vivier de duplicate
  if(!dup) G.rec={id:newDealId(G.n), n:G.n, dealer:G.dealer, hands:G.players.map(p=>p.hand.map(c=>c.id)), chien:G.chien.map(c=>c.id), date:Date.now()};
  renderHand();
  if(dup) logEv(`Duplicate ${dup.id}`,'titre');
  logPlayer(G.dealer,'distribues','distribue',dup?'':'titre');
  await T(400);
  if(deal===G.dealId) runBidding(deal);
}
function flyCardToSeat(i){
  const seat=$('#seat-'+i); if(!seat) return;
  const r=seat.getBoundingClientRect(), w=$('#table-wrap').getBoundingClientRect();
  const d=document.createElement('div'); d.className='deal-pile';
  d.style.left=(w.left+w.width/2 - w.left)+'px'; d.style.top=(w.top+80 - w.top)+'px';
  $('#table-wrap').appendChild(d);
  requestAnimationFrame(()=>{ d.style.left=(r.left+r.width/2-w.left)+'px'; d.style.top=(r.top+r.height/2-w.top)+'px'; });
  setTimeout(()=>{d.style.opacity=0; setTimeout(()=>d.remove(),300);},300);
}
function flyCard(where){
  const d=document.createElement('div'); d.className='deal-pile';
  d.style.left='50%'; d.style.top='80px'; $('#table-wrap').appendChild(d);
  setTimeout(()=>{d.style.opacity=0; setTimeout(()=>d.remove(),300);},250);
}

/* ================================================================
   ENCHÈRES — jamais bloquantes : tout le monde passe → on redonne
   ================================================================ */
function evalBid(hand){
  const nA=atouts(hand).length, nB=bouts(hand).length, nR=rois(hand).length;
  const strongA=atouts(hand).filter(c=>c.num>=16).length;
  const pts=sumPts(hand);
  let s = nA*1.7 + nB*6 + nR*2.4 + strongA*1.2 + Math.max(0,pts-20)*0.18;
  if(hand.some(isPetit)) s+=1.5;
  return s;
}
function botBidChoice(p, currentIdx){
  const s=evalBid(p.hand);
  const n=G.n;
  // seuils adaptés à la taille de main + soupçon d'aléa pour un comportement crédible
  // (calibrés pour que les bots PRENNENT régulièrement — retour Marc : « tous les joueurs passent »)
  const base = CFG[n].cards*0.72; // 3j≈17 · 4j≈13 · 5j≈11
  const jitter = (Math.random()*6-3) + (p.level-2)*1.5;
  const v=s+jitter;
  let want=-1;
  if(v>=base+17) want=3; else if(v>=base+11) want=2; else if(v>=base+5) want=1; else if(v>=base) want=0;
  if(want<=currentIdx) return null;
  return want;
}
async function runBidding(deal){
  const alive=()=>deal===undefined||deal===G.dealId;
  G.phase='bid'; renderDonnePanel();
  const start=(G.dealer+1)%G.n;
  let best=-1, bestPlayer=-1, passCount=0;
  for(let k=0;k<G.n;k++){
    const i=(start+k)%G.n;
    if(!alive()) return;
    G.turn=i; setActive(i);
    if(i===G.me){
      const choice=await humanBid(best);
      if(!alive()) return;
      if(choice===null){ setBidTag(i,'Passe',true); passCount++; logPlayer(i,'passes','passe'); }
      else{ best=choice; bestPlayer=i; passCount=0; setBidTag(i,CONTRACTS[choice].label); logPlayer(i,`annonces une ${CONTRACTS[choice].label}`,`annonce une ${CONTRACTS[choice].label}`); }
    }else{
      await T(700+Math.random()*600);
      if(!alive()) return;
      const c=botBidChoice(G.players[i], best);
      if(c===null){ setBidTag(i,'Passe',true); passCount++; logPlayer(i,'passes','passe'); }
      else{ best=c; bestPlayer=i; passCount=0; setBidTag(i,CONTRACTS[c].label); logPlayer(i,`annonces une ${CONTRACTS[c].label}`,`annonce une ${CONTRACTS[c].label}`); toast(`${G.players[i].name} : ${CONTRACTS[c].label}`); }
    }
    // Si un joueur a enchéri et que TOUS les autres ont passé → fin immédiate
    if(bestPlayer>=0 && passCount>=G.n-1) break;
  }
  setActive(-1);
  if(!alive()) return;
  if(bestPlayer<0){
    toast('Tout le monde passe — on redonne 🔄', 2200);
    logEv('Donne annulée (tout le monde passe)');
    await T(1600);
    if(alive()) return newDeal(); // jamais bloqué (retour Marc)
    return;
  }
  G.taker=bestPlayer; G.contract=CONTRACTS[best].id;
  toast(`${G.players[bestPlayer].name} prend : ${CONTRACTS[best].label}`, 2000);
  renderCrowns(); renderDonnePanel();
  await T(1200);
  clearBidTags();
  if(!alive()) return;
  if(G.n===5) await runCallKing(deal);
  if(!alive()) return;
  await runChien(deal);
}
function humanBid(currentIdx){
  if(AUTO){ const c=botBidChoice(G.players[G.me], currentIdx); return Promise.resolve(c===null?null:c); }
  return new Promise(res=>{
    const bar=$('#bid-bar');
    bar.querySelectorAll('button').forEach(b=>b.remove());
    const mk=(label,cls,val)=>{
      const b=document.createElement('button');
      b.className='bid-btn'+cls; b.textContent=label;
      b.onclick=()=>{ bar.hidden=true; res(val); };
      bar.appendChild(b);
    };
    mk('Passe',' pass', null);
    CONTRACTS.forEach((c,idx)=>{ if(idx>currentIdx) mk(c.label,'',idx); });
    $('#bell-txt').textContent='À toi de parler';
    bar.hidden=false; bell();
  });
}

/* ---------- Appel au Roi (5 joueurs) ---------- */
async function runCallKing(deal){
  const alive=()=>deal===undefined||deal===G.dealId;
  G.phase='call';
  if(G.phase==='idle') return;
  setActive(G.taker);
  const meTaker=G.taker===G.me;
  const hand=G.players[G.taker].hand;
  // hiérarchie FFT : Roi, sinon Dame (4 rois en main), sinon Cavalier (4 dames)
  let rank=14;
  const 