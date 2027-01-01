// Chargé en premier : les fichiers part1 à part4 se suivent sans séparation et ne peuvent pas être intercalés.
'use strict';
/* ================================================================
   TABLE DU CLUB — le jeu posé sur la table de la photo d'accueil.
   Repères en pixels de l'image menu/table-club.webp (1402 × 1122).
   ================================================================ */
const ROOM={w:1402, h:1122, x:701, y:567, fw:600, fh:249,
  // places au bord de la table : moi devant ; D/G = droite/gauche, 1 = devant, 2 = au fond
  me:[701,722], D1:[1025,612], D:[1030,566], D2:[938,464], F:[701,398], G2:[464,464], G:[372,566], G1:[377,612]};
// sens antihoraire, comme seatAngles() : le joueur suivant est à ma droite
const ROOM_SEATS={3:['me','D2','G2'], 4:['me','D','F','G'], 5:['me','D1','D2','G2','G1']};
const sceneOn=()=>document.body.classList.contains('scene-club');
function sceneLayout(){
  const {W,H,railW,ch}=L, areaW=W-railW-24, bottomLimit=H-ch*1.5;
  const av=Math.max(40,Math.min(60,ch*0.46));
  const top=av/2+18, low=av/2+26;               // place pour l'étiquette d'enchère et pour le nom (64 px sur les côtés pour « Preneur · Garde contre »)
  const s=Math.max(.3, Math.min((areaW/2-64)/(ROOM.D[0]-ROOM.x), (bottomLimit-top-low)/(ROOM.me[1]-ROOM.F[1])));
  const cx=12+areaW/2;
  const yMin=top+(ROOM.y-ROOM.F[1])*s, yMax=bottomLimit-low-(ROOM.me[1]-ROOM.y)*s;
  const cy=(yMin+Math.max(yMin,yMax))/2;
  Object.assign(L,{cx,cy,fw:ROOM.fw*s,fh:ROOM.fh*s,room:{s,x:cx-ROOM.x*s,y:cy-ROOM.y*s}});
  const r=document.documentElement.style;
  r.setProperty('--felt-w',L.fw+'px'); r.setProperty('--felt-x',cx+'px'); r.setProperty('--felt-y',cy+'px');
  r.setProperty('--room',roomAt(L.room));
  document.body.classList.toggle('a-quatre',G.n===4); // un joueur en face : les messages passent à côté de lui
}
const roomAt=p=>`translate(${p.x}px,${p.y}px) scale(${p.s})`;
function sceneSeat(i){
  const {s}=L.room, [x,y]=ROOM[ROOM_SEATS[G.n][i]];
  return {x:L.cx+(x-ROOM.x)*s, y:L.cy+(y-ROOM.y)*s};
}
/* Entrée et sortie de table. Un clic ou une touche passe l'animation. */
// pas = [instant, pièce, chaise, opacité de la chaise, accélération vers le pas suivant]
async function playRoom(duration, steps, alive){
  const wrap=$('#table-wrap'), room=$('#room'), chair=$('#room .chaise');
  let skipped=matchMedia('(prefers-reduced-motion: reduce)').matches, anims=[];
  const skip=e=>{ if(e.repeat) return; skipped=true; anims.forEach(a=>a.finish()); };
  await sleep(0); // le clic qui a lancé l'animation ne doit pas la passer
  wrap.addEventListener('click',skip); window.addEventListener('keydown',skip);
  try{
    await Promise.race([Promise.all([...room.children].map(i=>i.decode().catch(()=>{}))), sleep(2500)]);
    if(!alive() || skipped) return;
    layout();
    const {W,H}=L, seated=L.room, s0=Math.min(W/ROOM.w,H/ROOM.h);
    const view={seated, far:{s:s0, x:(W-ROOM.w*s0)/2, y:(H-ROOM.h*s0)/2},
      near:{s:seated.s, x:W/2-ROOM.x*seated.s, y:H-ROOM.h*seated.s}};
    const place={in:'none', out:'translate(0,70px) scale(1.12)', under:'translate(0,420px) scale(1.6)'};
    const o={duration, fill:'forwards'};
    anims=[
      room.animate(steps.map(([offset,v,,,easing='linear'])=>({offset,transform:roomAt(view[v]),easing})),o),
      chair.animate(steps.map(([offset,,c,opacity,easing='linear'])=>({offset,transform:place[c],opacity,easing})),o)];
    await Promise.all(anims.map(a=>a.finished));
  }finally{
    wrap.removeEventListener('click',skip); window.removeEventListener('keydown',skip);
    playRoom.end=()=>anims.forEach(a=>a.cancel());
  }
}
const EASE='cubic-bezier(.45,0,.25,1)';
// la pièce vue de loin, on s'approche, on tire la chaise, on s'installe
async function enterRoom(){
  const wrap=$('#table-wrap'), id=(G.dealId=(G.dealId||0)+1), alive=()=>id===G.dealId;
  G.phase='idle';
  wrap.classList.add('entering');
  // téléphone tenu droit : on attend qu'il soit tourné, sinon l'entrée se jouerait derrière le message
  while(alive() && getComputedStyle($('#rotate-hint')).display!=='none') await sleep(200);
  if(alive()) await playRoom(3600,[[0,'far','in',1],[.1,'far','in',1,EASE],[.5,'near','in',1,EASE],[.7,'near','out',1,EASE],[.94,'seated','under',1],[1,'seated','under',0]],alive);
  if(!alive()) return false;
  playRoom.end?.(); wrap.classList.remove('entering');
  return true;
}
// l'inverse : on se lève, on range la chaise, on recule
async function leaveRoom(){
  const wrap=$('#table-wrap'), id=G.dealId, alive=()=>id===G.dealId;
  wrap.classList.add('entering');
  if(getComputedStyle($('#rotate-hint')).display==='none')
    await playRoom(3200,[[0,'seated','under',0],[.08,'seated','under',1,EASE],[.34,'near','out',1,EASE],[.52,'near','in',1,EASE],[.92,'far','in',1],[1,'far','in',1]],alive);
  return alive();
}
// écran de table masqué : on remet le décor au repos
function resetRoom(){ playRoom.end?.(); $('#table-wrap').classList.remove('entering'); }
