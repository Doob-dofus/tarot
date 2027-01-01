// Chargé en premier : les fichiers part1 à part4 se suivent sans séparation et ne peuvent pas être intercalés.
'use strict';
/* ================================================================
   TABLE DU CLUB — le jeu posé sur la table de la photo d'accueil.
   Repères en pixels de l'image menu/table-club.webp (1402 × 1122).
   ================================================================ */
const ROOM={w:1402, h:1122, x:701, y:567, fw:600, fh:249,
  // places des adversaires : D/G = droite/gauche, 1 = devant, 2 = au fond
  D1:[1130,672], D2:[1098,478], F:[715,392], G2:[306,478], G1:[272,672]};
// sens antihoraire, comme seatAngles() : le joueur suivant est à ma droite
const ROOM_SEATS={3:['D2','G2'], 4:['D1','F','G1'], 5:['D1','D2','G2','G1']};
const sceneOn=()=>document.body.classList.contains('scene-club');
function sceneLayout(){
  const {W,H,railW,ch}=L, areaW=W-railW-24, bottomLimit=H-ch*1.5;
  const av=Math.max(40,Math.min(60,ch*0.46));
  const top=av/2+18, low=av/2+26;               // place pour l'étiquette d'enchère et pour le nom (64 px sur les côtés pour « Preneur · Garde contre »)
  const s=Math.max(.3, Math.min((areaW/2-64)/429, (bottomLimit-top-low)/(672-392)));
  const cx=12+areaW/2;
  const yMin=top+(ROOM.y-392)*s, yMax=bottomLimit-low-(672-ROOM.y)*s;
  const cy=(yMin+Math.max(yMin,yMax))/2;
  Object.assign(L,{cx,cy,fw:ROOM.fw*s,fh:ROOM.fh*s,bottomLimit,low,room:{s,x:cx-ROOM.x*s,y:cy-ROOM.y*s}});
  const r=document.documentElement.style;
  r.setProperty('--felt-x',cx+'px'); r.setProperty('--felt-y',cy+'px');
  r.setProperty('--room',roomAt(L.room));
}
const roomAt=p=>`translate(${p.x}px,${p.y}px) scale(${p.s})`;
function sceneSeat(i){
  const {s}=L.room;
  if(i===G.me) return {x:L.cx, y:Math.min(L.cy+(ROOM.fh/2+48)*s, L.bottomLimit-L.low+12)};
  const [x,y]=ROOM[ROOM_SEATS[G.n][i-1]];
  return {x:L.cx+(x-ROOM.x)*s, y:L.cy+(y-ROOM.y)*s};
}
/* Entrée : la pièce vue de loin, on s'approche, on tire la chaise, on s'installe. Un clic ou une touche passe l'animation. */
async function enterRoom(){
  const wrap=$('#table-wrap'), room=$('#room'), chair=$('#room .chaise');
  const id=(G.dealId=(G.dealId||0)+1), alive=()=>id===G.dealId;
  G.phase='idle';
  wrap.classList.add('entering');
  let skipped=false, anims=[];
  const skip=()=>{ skipped=true; anims.forEach(a=>a.finish()); };
  try{
    // téléphone tenu droit : on attend qu'il soit tourné, sinon l'entrée se jouerait derrière le message
    while(alive() && getComputedStyle($('#rotate-hint')).display!=='none') await sleep(200);
    if(!alive()) return false;
    wrap.addEventListener('click',skip); window.addEventListener('keydown',skip);
    await Promise.race([Promise.all([...room.children].map(i=>i.decode().catch(()=>{}))), sleep(2500)]);
    if(!alive()) return false;
    layout();
    if(!skipped && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      const {W,H}=L, end=L.room;
      const s0=Math.min(W/ROOM.w,H/ROOM.h), s1=end.s;
      const far={s:s0, x:(W-ROOM.w*s0)/2, y:(H-ROOM.h*s0)/2};
      const near={s:s1, x:W/2-ROOM.x*s1, y:H-ROOM.h*s1};
      const o={duration:3600};
      anims=[
        room.animate([{transform:roomAt(far),offset:0},{transform:roomAt(far),offset:.1,easing:'cubic-bezier(.45,0,.25,1)'},
          {transform:roomAt(near),offset:.5},{transform:roomAt(near),offset:.68,easing:'cubic-bezier(.4,0,.2,1)'},{transform:roomAt(end),offset:1}],o),
        chair.animate([{transform:'none',opacity:1,offset:0},{transform:'none',opacity:1,offset:.5,easing:'cubic-bezier(.3,0,.3,1)'},
          {transform:'translate(0,70px) scale(1.12)',opacity:1,offset:.7,easing:'ease-in'},
          {transform:'translate(0,420px) scale(1.6)',opacity:1,offset:.94},{transform:'translate(0,420px) scale(1.6)',opacity:0,offset:1}],o)];
      await Promise.all(anims.map(a=>a.finished));
    }
    return alive();
  }finally{
    wrap.removeEventListener('click',skip); window.removeEventListener('keydown',skip);
    if(alive()||$('#screen-table').hidden) wrap.classList.remove('entering');
  }
}
