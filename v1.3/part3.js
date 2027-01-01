countRank=r=>hand.filter(c=>c.kind==='suit'&&c.rank===r).length;
  if(countRank(14)>=4) rank=13;
  if(rank===13 && countRank(13)>=4) rank=12;
  const choices=['♠','♥','♦','♣'].map(s=>({suit:s, rank}));
  if(meTaker && !AUTO){
    toast(`Tu prends : appelle un ${RANK_LABEL[rank]} (avant le chien)`, 2600);
    G.called=await humanCall(choices, hand);
    if(!alive()) return;
  }else{
    await T(900);
    if(!alive()) return;
    // bot : appelle la couleur où il n'a pas le Roi et le moins de cartes
    const noKing=choices.filter(c=>!hand.some(x=>x.kind==='suit'&&x.suit===c.suit&&x.rank===c.rank));
    const pool=noKing.length?noKing:choices;
    pool.sort((a,b)=>hand.filter(x=>x.kind==='suit'&&x.suit===a.suit).length - hand.filter(x=>x.kind==='suit'&&x.suit===b.suit).length);
    G.called=pool[0];
    toast(`${G.players[G.taker].name} appelle le ${RANK_LABEL[rank]} de ${SUIT_NAME[G.called.suit]} ${G.called.suit}`, 2200);
  }
  const appel=cardPhrase({kind:'suit',...G.called});
  logPlayer(G.taker,`appelles ${appel}`,`appelle ${appel}`);
  // Le preneur possède lui-même la carte appelée → seul contre 4
  if(hand.some(c=>c.kind==='suit'&&c.suit===G.called.suit&&c.rank===G.called.rank)){
    G.alone=true; G.partner=G.taker; G.partnerKnown=true;
    toast(`${G.players[G.taker].name} s'appelle lui-même : 1 contre 4 !`, 2400);
  }
  renderDonnePanel(); renderCrowns();
  await T(1200);
}
function humanCall(choices, hand){
  return new Promise(res=>{
    const bar=$('#call-bar');
    bar.querySelectorAll('button').forEach(b=>b.remove());
    choices.forEach(ch=>{
      const mine=hand.some(c=>c.kind==='suit'&&c.suit===ch.suit&&c.rank===ch.rank);
      const b=document.createElement('button');
      b.className='call-btn '+((ch.suit==='♥'||ch.suit==='♦')?'red':'black');
      b.textContent=`${RANK_LABEL[ch.rank]} ${ch.suit}${mine?' (en main)':''}`;
      b.onclick=()=>{ bar.hidden=true; res(ch); };
      bar.appendChild(b);
    });
    $('#bell-txt').textContent=`À toi d'appeler`;
    bar.hidden=false; bell();
  });
}
/* ================================================================
   CHIEN & ÉCART
   ================================================================ */
async function runChien(deal){
  const alive=()=>deal===undefined||deal===G.dealId;
  G.phase='chien'; setActive(-1);
  const area=$('#chien-area'); area.innerHTML=''; area.hidden=true;
  if(G.contract==='petite' || G.contract==='garde'){
    // V1.2 : le chien est ÉTALÉ en grand au centre de la table, visible par tous 3 s une fois étalé, quelle que soit la vitesse de jeu (retour Marc 01/01)
    area.style.setProperty('--card-w', Math.round((L.cw||60)*1.3)+'px');
    area.style.setProperty('--card-h', Math.round((L.ch||86)*1.3)+'px');
    area.innerHTML='<div class="lbl">Le chien</div><div class="row"></div>';
    const row=area.querySelector('.row'); area.hidden=false;
    for(const c of G.chien){ row.appendChild(cardEl(c)); await T(180); }
    if(G.n===5 && G.called && !G.partnerKnown && G.chien.some(c=>c.kind==='suit'&&c.suit===G.called.suit&&c.rank===G.called.rank)){
      G.alone=true; G.partner=G.taker; G.partnerKnown=true;
      toast(`La carte appelée est au chien : ${G.players[G.taker].name} joue seul contre 4 !`, 2600);
      logEv('Carte appelée au chien : 1 contre 4'); renderDonnePanel(); renderCrowns();
    }
    await (AUTO ? T(3000) : sleep(3000));
    if(!alive()) return;
    setActive(G.taker); // c'est lui qu'on attend pour l'écart
    area.hidden=true; area.innerHTML='';
    logEv(`Chien révélé (${G.chien.length} cartes)`);
    if(G.taker===G.me && !AUTO){
      // écart interactif
      G.players[G.me].hand.push(...G.chien);
      G.chien=[];
      sortHand(G.players[G.me].hand);
      G.phase='ecart'; G.discardSel=new Set();
      toast(`Fais ton écart : choisis ${CFG[G.n].chien} cartes (ni bouts ni rois)`, 3200);
      renderHand();
      await waitEcart();
      if(!alive()) return;
    }else{
      toast(`${G.players[G.taker].name} fait son écart…`, 2000);
      botEcart(); logPlayer(G.taker,'fais ton écart','fait son écart');
      await T(1600);
      if(!alive()) return;
    }
  }else{
    // Garde sans / Garde contre : le chien n'est pas dévoilé
    const msg = G.contract==='gs' ? 'Garde sans : le chien reste caché (il compte pour le preneur)' : 'Garde contre : le chien reste caché (il va à la défense)';
    logEv(msg); toast(msg, 2200);
    await T(1400);
  }
  renderHand(); renderDonnePanel();
  await runPoignees();
  if(!alive()) return;
  runPlay(deal);
}
function toggleDiscard(c, el){
  const need=CFG[G.n].chien;
  if(G.discardSel.has(c.id)){ G.discardSel.delete(c.id); el.classList.remove('selected'); return; }
  if(isBout(c)||(c.kind==='suit'&&c.rank===14)){ toast('Interdit d\'écarter un bout ou un roi (FFT)'); return; }
  if(G.discardSel.size>=need){ toast(`Écart déjà complet (${need} cartes) — reclique une carte pour la retirer`); return; }
  G.discardSel.add(c.id); el.classList.add('selected');
  if(G.discardSel.size===need) confirmEcart();
}
function waitEcart(){ return new Promise(res=>{ G._ecartDone=res; }); }
async function confirmEcart(){
  const hand=G.players[G.me].hand;
  G.ecart=hand.filter(c=>G.discardSel.has(c.id));
  G.players[G.me].hand=hand.filter(c=>!G.discardSel.has(c.id));
  logPlayer(G.me,'fais ton écart','fait son écart');
  G.phase='play-prep'; renderHand();
  await T(500);
  if(G._ecartDone){ const r=G._ecartDone; G._ecartDone=null; r(); }
}
function botEcart(){
  const p=G.players[G.taker];
  p.hand.push(...G.chien); G.chien=[];
  const need=CFG[G.n].chien;
  const ok=c=>!isBout(c) && !(c.kind==='suit'&&c.rank===14);
  // jette les cartes de couleur les plus faibles, puis atouts faibles si nécessaire
  const cand=p.hand.filter(ok).sort((a,b)=>{
    const va=(a.kind==='atout'? a.num*0.05 : a.pts) , vb=(b.kind==='atout'? b.num*0.05 : b.pts);
    return va-vb;
  });
  G.ecart=cand.slice(0,need);
  const ids=new Set(G.ecart.map(c=>c.id));
  p.hand=p.hand.filter(c=>!ids.has(c.id));
}
/* ---------- Poignées ---------- */
function poigneeOf(hand){
  const nA=atouts(hand).length; const th=CFG[G.n].poignees;
  if(nA>=th[2]) return {n:nA, val:40, label:`Triple poignée (${th[2]} atouts)`};
  if(nA>=th[1]) return {n:nA, val:30, label:`Double poignée (${th[1]} atouts)`};
  if(nA>=th[0]) return {n:nA, val:20, label:`Poignée (${th[0]} atouts)`};
  return null;
}
async function runPoignees(){
  G.phase='poignee'; setActive(-1);
  for(let i=0;i<G.n;i++){
    const pg=poigneeOf(G.players[i].hand);
    if(!pg) continue;
    if(i===G.me){
      setActive(i);
      const yes=await askPoignee(pg);
      if(yes){ G.poignees[i]=pg; logPlayer(i,`déclares une ${pg.label.toLowerCase()}`,`déclare une ${pg.label.toLowerCase()}`); toast(`${pg.label} déclarée !`); }
    }else if(Math.random()<0.9){
      G.poignees[i]=pg; logEv(`${G.players[i].name} déclare une ${pg.label.toLowerCase()}`);
      toast(`${G.players[i].name} : ${pg.label.toLowerCase()} !`, 2200); await T(1100);
      if(G.phase==='idle') return;
    }
  }
}
function askPoignee(pg){
  if(AUTO) return Promise.resolve(true);
  return new Promise(res=>{
    $('#poignee-txt').textContent=`Tu as ${pg.n} atouts — ${pg.label} (+${pg.val} pts). La déclarer ?`;
    $('#poignee-overlay').hidden=false;
    $('#btn-poignee-yes').onclick=()=>{ $('#poignee-overlay').hidden=true; res(true); };
    $('#btn-poignee-no').onclick =()=>{ $('#poignee-overlay').hidden=true; res(false); };
    $('#bell-txt').textContent='Poignée possible !'; bell();
  });
}
/* ================================================================
   JEU DES PLIS — règles FFT : fournir, couper, surcouper, Excuse
   ================================================================ */
function ledColor(trick){
  // la couleur demandée = première carte non-Excuse du pli
  for(const t of trick){ if(t.card.kind!=='excuse') return t.card; }
  return null;
}
function legalPlays(hand){
  const pl=hand; if(!pl.length) return [];
  // ENTRAME (premier à jouer)
  if(!G.trick.length){
    // à 5 (FFT) : au PREMIER TOUR seulement, interdiction d'entamer dans la couleur appelée,
    // sauf en jouant la carte appelée elle-même. Dès le 2ᵉ tour, la couleur est libre
    // (V1.1 bloquait tant que l'appelé n'était pas révélé — bug signalé par Marc le 30/10).
    if(G.n===5 && G.called && G.trickNo===0){
      const legal=pl.filter(c=> !(c.kind==='suit'&&c.suit===G.called.suit) || (c.kind==='suit'&&c.suit===G.called.suit&&c.rank===G.called.rank));
      if(legal.length) return legal;
    }
    return [...pl];
  }
  const lead=ledColor(G.trick);
  if(!lead) return [...pl]; // Excuse en tête (cas rarissime) : libre
  const bestAtoutOnTable=Math.max(0,...G.trick.filter(t=>t.card.kind==='atout').map(t=>t.card.num));
  if(lead.kind==='atout'){
    const myAtouts=pl.filter(c=>c.kind==='atout');
    if(myAtouts.length){
      const higher=myAtouts.filter(c=>c.num>bestAtoutOnTable);
      const forced=higher.length?higher:myAtouts;
      return forced.concat(pl.filter(c=>c.kind==='excuse'));
    }
    return [...pl];
  }
  // couleur demandée
  const inSuit=pl.filter(c=>c.kind==='suit'&&c.suit===lead.suit);
  if(inSuit.length) return inSuit.concat(pl.filter(c=>c.kind==='excuse'));
  // pas la couleur → obligation de couper
  const myAtouts=pl.filter(c=>c.kind==='atout');
  if(myAtouts.length){
    if(bestAtoutOnTable>0){
      const higher=myAtouts.filter(c=>c.num>bestAtoutOnTable);
      const forced=higher.length?higher:myAtouts; // surcouper si possible, sinon pisser
      return forced.concat(pl.filter(c=>c.kind==='excuse'));
    }
    return myAtouts.concat(pl.filter(c=>c.kind==='excuse'));
  }
  return [...pl];
}
function trickWinner(trick){
  const lead=ledColor(trick);
  let win=trick[0];
  for(const t of trick){
    const c=t.card, w=win.card;
    if(c.kind==='excuse') continue;
    if(w.kind==='excuse'){ win=t; continue; }
    if(c.kind==='atout'){ if(w.kind!=='atout'||c.num>w.num) win=t; }
    else if(lead && c.kind==='suit' && c.suit===lead.suit && (w.kind!=='suit'||w.suit!==lead.suit||c.rank>w.rank)){
      if(w.kind==='atout') continue; else win=t;
    }
  }
  return win;
}
function sameTeam(a,b){
  if(a===b) return true;
  const camp=attackCamp();
  return camp.includes(a)===camp.includes(b);
}
// Ce que le joueur i sait du camp de j. À 5, tant que l'appelé n'est pas révélé, lui seul connaît son camp.
// Rend true (partenaire), false (adversaire) ou null (pas encore connu).
function knownAlly(i, j){
  if(i===j) return true;
  if(G.n!==5 || G.partnerKnown) return sameTeam(i, j);
  if(myCalledCard(G.players[i])) return j===G.taker;
  if(j===G.taker) return false;
  return null;
}
const suitCount=(p, suit)=>p.hand.filter(c=>c.kind==='suit'&&c.suit===suit).length;
function myCalledCard(p){
  if(G.n!==5 || !G.called || G.players.indexOf(p)===G.taker) return null;
  return p.hand.find(c=>c.kind==='suit'&&c.suit===G.called.suit&&c.rank===G.called.rank) || null;
}
// Retour de Véronique : le roi appelé tombe dès que sa couleur est jouée, sauf avec 6 cartes ou plus
// de cette couleur ; même dans ce cas il tombe si le cavalier ou la dame est déjà dans le pli.
function calledToPlay(p, legal){
  const mine=myCalledCard(p), lead=ledColor(G.trick);
  if(!mine || !lead || lead.kind!=='suit' || lead.suit!==mine.suit || !legal.includes(mine)) return null;
  const win=trickWinner(G.trick);
  if(win.card.kind==='atout' && win.player!==G.taker) return null; // déjà coupé par la défense : il serait perdu
  const figure=G.trick.some(t=>t.card.kind==='suit'&&t.card.suit===mine.suit&&t.card.rank>=12);
  return suitCount(p, mine.suit)<6 || figure ? mine : null;
}
// Retour de Véronique : donner le Petit quand un partenaire tient le pli avec un atout au-delà du 15,
// ou quand le partenaire est certain de gagner le pli. S'il ne reste plus d'atout ailleurs, on le garde pour le bout.
function givePetit(p){
  if(!G.trick.length || maxAtoutOutside(p)===0) return false;
  const win=trickWinner(G.trick);
  if(win.card.kind==='excuse' || knownAlly(G.players.indexOf(p), win.player)!==true) return false;
  if(G.trick.length===G.n-1) return true;
  return win.card.kind==='atout' && (win.card.num>15 || win.card.num>maxAtoutOutside(p));
}
function botPlayCard(p){
  const legal=legalPlays(p.hand);
  // FFT (tous niveaux) : jamais l'Excuse au dernier pli — avec 2 cartes en main, on s'en défausse
  // MAINTENANT, sinon elle serait forcée au dernier pli et changerait de camp (régression signalée par Marc)
  const excLegal=legal.find(c=>c.kind==='excuse');
  if(excLegal && legal.length>1 && p.hand.length===2) return excLegal;
  // Protection du Petit — TOUS niveaux (V1.2, cas de Karim filmé le 30/10) : on ne pose le Petit
  // que si l'on y est obligé ou si l'on est CERTAIN de remporter le pli (dernier à jouer et maître,
  // le Petit étant gardé pour le bout quand il ne reste plus d'atout chez les autres).
  const petitL=legal.find(isPetit);
  const called=calledToPlay(p, legal);
  if(called) return called;
  if(petitL && givePetit(p)) return petitL;
  let base=legal;
  if(petitL && legal.length>1 && !petitSure(p, petitL)) base=legal.filter(c=>!isPetit(c));
  const mine=myCalledCard(p), lead=ledColor(G.trick);
  if(mine && lead && lead.suit===mine.suit && base.length>1) base=base.filter(c=>c!==mine); // la règle dit de la garder ce tour-ci
  const card=botChoose(p, legal, base, excLegal);
  // L'appelé qui ouvre lui-même la couleur appelée le fait avec la carte appelée (même règle des 6 cartes).
  return (!G.trick.length && mine && card.suit===mine.suit && legal.includes(mine) && suitCount(p, mine.suit)<6) ? mine : card;
}
function botChoose(p, legal, base, excLegal){
  const L=p.level||1;
  const pick=rnd(base);
  if(L===1) return pick; // débutant : légal aléatoire (mais ne brade plus le Petit)
  const trick=G.trick, lead=ledColor(trick);
  const currentWin=trick.length? trickWinner(trick) : null;
  const isWinning=c=>{
    const sim=trick.concat([{player:G.players.indexOf(p), card:c}]);
    return trickWinner(sim).card===c;
  };
  const nonBout=c=>!isBout(c)&&c.kind!=='excuse';
  const cheap=list=>[...list].sort((a,b)=>a.pts-b.pts || ((a.num||a.rank)-(b.num||b.rank)))[0];
  // niveaux 2+ : en cours de donne, l'Excuse est réservée comme défausse sûre
  let pool=base;
  if(excLegal && base.length>1 && L>=2) pool=base.filter(c=>c.kind!=='excuse');
  // protection du Petit : ne le jouer pour prendre que si CERTAIN de gagner
  const petitIn=pool.find(isPetit);
  const atoutsRestantsAilleurs = ()=>{
    const played=G.tricksWon.flat().concat(G.trick.map(t=>t.card)).concat(p.hand);
    const playedAtouts=new Set(played.filter(c=>c.kind==='atout').map(c=>c.num));
    let maxOut=0;
    for(let a=21;a>=1;a--) if(!playedAtouts.has(a)){ maxOut=a; break; }
    return maxOut;
  };
  if(!trick.length){
    // ENTRAME
    if(L>=3){
      // preneur fort en atouts → faire tomber les atouts ; sinon longue
      const myA=atouts(p.hand);
      const iamTaker=G.players.indexOf(p)===G.taker;
      if(iamTaker && myA.length>=Math.ceil(p.hand.length/3)){
        const c=cheap(myA.filter(nonBout)); // jamais d'entame du Petit pour « faire tomber les atouts »
        if(c&&pool.includes(c)) return c;
      }
      // chasse au petit en défense : petit atout d'entame
      if(!iamTaker && myA.some(c=>c.num<=6 && !isPetit(c))){
        const c=cheap(myA.filter(c=>c.num<=6 && !isPetit(c)));
        if(c&&pool.includes(c)) return c;
      }
    }
    const suits=pool.filter(c=>c.kind==='suit'&&c.rank<14);
    return cheap(suits)||cheap(pool.filter(nonBout))||pool[0];
  }
  // EN COURS DE PLI
  const winners=pool.filter(c=>isWinning(c));
  const me=G.players.indexOf(p), ally=currentWin ? knownAlly(me, currentWin.player) : false;
  // camp encore inconnu : un défenseur suppose un partenaire, le preneur suppose un adversaire
  const partnerWinning=ally===true || (ally===null && me!==G.taker);
  if(partnerWinning && L>=2){
    // charge le partenaire : carte à points non-bout la plus forte
    const give=pool.filter(nonBout).sort((a,b)=>b.pts-a.pts)[0];
    if(give) return give;
    return pool[0];
  }
  if(winners.length){
    if(petitIn && winners.includes(petitIn)){
      // certitude requise pour risquer le Petit
      const sure = petitIn.num > atoutsRestantsAilleurs() || (!lead || lead.kind!=='atout') && trick.every(t=>t.card.kind!=='atout');
      if(!sure && pool.length>1){
        const alt=winners.filter(c=>!isPetit(c));
        if(alt.length) return cheap(alt);
        const discard=pool.filter(c=>!winners.includes(c)&&nonBout(c));
        if(discard.length) return cheap(discard);
      }
    }
    return cheap(winners.filter(nonBout))||cheap(winners);
  }
  // perdant → défausse économique (jamais de bout)
  return cheap(pool.filter(nonBout))||cheap(pool.filter(c=>c.kind!=='excuse'))||pool[0];
}
function maxAtoutOutside(p){
  // plus fort atout dont le bot ne connaît PAS la position (ni joué, ni dans sa main, ni dans son écart)
  const known=G.tricksWon.flat().concat(G.trick.map(t=>t.card)).concat(p.hand)
    .concat(G.players.indexOf(p)===G.taker ? G.ecart : []);
  const ks=new Set(known.filter(c=>c.kind==='atout').map(c=>c.num));
  for(let a=21;a>=1;a--) if(!ks.has(a)) return a;
  return 0;
}
function petitSure(p, petit){
  const sim=G.trick.concat([{player:G.players.indexOf(p), card:petit}]);
  if(maxAtoutOutside(p)===0) return false;          // plus aucun atout dehors : il est imprenable, on le garde pour le bout
  if(trickWinner(sim).card!==petit) return false;   // il serait capturé tout de suite
  if(G.trick.length===G.n-1) return true;           // dernier à jouer et maître du pli
  return false;
}
/* ---------- Animations : carte posée sur la table, pli qui part vers le gagnant ---------- */
function wrapPoint(el){
  const r=el.getBoundingClientRect(), w=$('#table-wrap').getBoundingClientRect();
  return {x:r.left+r.width/2-w.left, y:r.top+r.height/2-w.top};
}
async function flyToSlot(i, card, from){
  const slot=$('#slot-'+i); if(AUTO||!slot||!from) return;
  const to=wrapPoint(slot);
  const el=cardEl(card); el.classList.add('fly');
  el.style.left=from.x+'px'; el.style.top=from.y+'px'; el.style.transform='translate(-50%,-50%) scale(.75)';
  $('#table-wrap').appendChild(el);
  el.getBoundingClientRect();
  el.style.left=to.x+'px'; el.style.top=to.y+'px'; el.style.transform='translate(-50%,-50%) scale(1)';
  await sleep(290);
  el.remove();
}
async function collectTrick(w){
  const seatAv=$('#seat-'+w+' .avatar');
  if(AUTO||!seatAv){ G.trick=[]; renderTrick(); return; }
  const to=wrapPoint(seatAv);
  const wr=$('#table-wrap').getBoundingClientRect();
  const clones=[...document.querySelectorAll('#slots .slot .card')].map(c=>{
    const r=c.getBoundingClientRect(); const k=c.cloneNode(true); k.classList.add('fly');
    k.style.left=(r.left+r.width/2-wr.left)+'px'; k.style.top=(r.top+r.height/2-wr.top)+'px';
    $('#table-wrap').appendChild(k); return k;
  });
  G.trick=[]; renderTrick();
  clones.forEach((k,j)=>{ k.getBoundingClientRect(); k.style.left=(L.cx+(j-(clones.length-1)/2)*8)+'px'; k.style.top=L.cy+'px'; });
  await sleep(300);
  clones.forEach(k=>{ k.style.transition='left .5s ease-in, top .5s ease-in, transform .5s ease-in, opacity .5s ease-in';
    k.style.left=to.x+'px'; k.style.top=to.y+'px'; k.style.transform='translate(-50%,-50%) scale(.3)'; k.style.opacity='.15'; });
  await sleep(520);
  clones.forEach(k=>k.remove());
}
async function runPlay(deal){
  const alive=()=>deal===undefined||deal===G.dealId;
  G.phase='play';
  G.trickLeader=(G.dealer+1)%G.n;
  const totalTricks=G.players[0].hand.length + (G.taker===G.me?0:0);
  while(G.players.some(p=>p.hand.length)){
    G.trick=[]; renderTrick();
    for(let k=0;k<G.n;k++){
      if(!alive()) return;
      const i=(G.trickLeader+k)%G.n;
      G.turn=i; setActive(i);
      let card;
      if(i===G.me && !AUTO){
        $('#bell-txt').textContent='À toi de jouer';
        renderHand(); bell();
        card=await waitHumanCard();
      }else{
        renderHand();
        await T(650+Math.random()*550);
        card=botPlayCard(G.players[i]);
      }
      if(!alive()||!card) return; // donne abandonnée en cours de pli
      // jouer la carte : elle part de la main (ou du siège du bot) et se pose sur la table, à taille normale
      let from=null;
      if(i===G.me){ const he=document.querySelector(`#hand .card[data-cid="${card.id}"]`); if(he) from=wrapPoint(he); }
      else { const av=$('#seat-'+i+' .avatar'); if(av) from=wrapPoint(av); }
      const hand=G.players[i].hand;
      const ci=hand.indexOf(card); if(ci<0) return;
      hand.splice(ci,1);
      if(i===G.me) renderHand();
      await flyToSlot(i, card, from);
      if(!alive()) return;
      G.trick.push({player:i, card});
      logPlayer(i,`joues ${cardPhrase(card)}`,`joue ${cardPhrase(card)}`);
      // révélation de l'appelé à 5
      if(G.n===5 && G.called && !G.partnerKnown && card.kind==='suit' && card.suit===G.called.suit && card.rank===G.called.rank){
        G.partner=i; G.partnerKnown=true;
        if(i===G.taker){ G.alone=true; toast(`${G.players[i].name} joue la carte appelée… il était SEUL !`, 2400); }
        else toast(`🤝 ${G.players[i].name} est l'appelé de ${G.players[G.taker].name} !`, 2400);
        logEv(`Appelé révélé : ${G.players[i].name}`);
        renderCrowns(); renderDonnePanel();
        await T(1300);
      }
      renderTrick(); renderHand();
      await T(450);
    }
    let win=trickWinner(G.trick);
    // FFT : un camp qui a fait tous les plis et entame le dernier avec l'Excuse le remporte (chelem)
    const camp=attackCamp(), first=G.trick[0];
    if(first.card.kind==='excuse' && !G.players.some(p=>p.hand.length) && G.trickWinners.every(i=>camp.includes(i)===camp.includes(first.player))){
      win=first; G.excuseWins=true;
    }
    G.trickLeader=win.player;
    G.trickWinners.push(win.player);
    if(G.trick.some(t=>isPetit(t.card))) G.petitTrick={no:G.trickNo, winner:win.player};
    const cards=G.trick.map(t=>t.card);
    G.tricksWon[win.player].push(...cards);
    // gestion Excuse : elle reste à son camp (sauf dernier pli)
    const exc=G.trick.find(t=>t.card.kind==='excuse');
    if(exc && exc.player!==win.player){
      const lastTrick = !G.players.some(p=>p.hand.length);
      if(!lastTrick){
        // retourne dans le camp de son propriétaire ; échange d'une carte 0,5 différé en fin de donne
        G.tricksWon[win.player]=G.tricksWon[win.player].filter(c=>c.kind!=='excuse');
        G.tricksWon[exc.player].push(exc.card);
        G._excuseSwap=G._excuseSwap||[]; G._excuseSwap.push({from:win.player, to:exc.player});
      }
    }
    logPlayer(win.player,'remportes le pli','remporte le pli','pli');
    $('#slot-'+win.player).classList.add('glow'); setActive(win.player);
    await T(750);
    if(!alive()) return;
    await collectTrick(win.player); // les cartes se regroupent et partent vers le gagnant du pli
    G.trickNo++;
  }
  if(alive()) setActive(-1);
  await T(600);
  if(alive()) scoreDeal();
}
function waitHumanCard(){ return new Promise(res=>{ G._humanPlay=res; }); }
function playHumanCard(c){
  if(G.phase!=='play'||G.turn!==G.me) return;
  if(!legalPlays(G.players[G.me].hand).includes(c)) return;
  if(G._humanPlay){ const r=G._humanPlay; G._humanPlay=null; r(c); }
}
/* ================================================================
   MARQUE FFT
   ================================================================ */
// Valeur de la donne, positive pour l'attaque et négative pour la défense.
// · Petit au bout : ±10 × contrat pour le camp qui fait le dernier pli, quel que soit le résultat.
//   `petit` vaut +10 s'il s'ajoute au résultat du camp gagnant, −10 s'il en est déduit.
// · Poignées : hors coefficient, toujours au camp qui gagne la donne, qui que ce soit qui les ait montrées.
function dealValue({diff, coef, petitCamp=null, poignees=0, chelem=0}){
  const sign=diff>=0?1:-1;
  const petit=!petitCamp ? 0 : (petitCamp==='att')===(sign>0) ? 10 : -10;
  const points=(25+Math.abs(diff)+petit)*coef;
  return {v:Math.round(sign*(points+poignees)+chelem), petit, points};
}
function scoreDeal(){
  G.phase='score';
  const n=G.n, taker=G.taker, contract=CONTRACTS.find(c=>c.id===G.contract);
  // --- attribution des cartes ---
  // à 5 : carte appelée jamais apparue (restée au chien en Garde sans / contre) → le preneur était seul
  if(n===5 && !G.partnerKnown){ G.alone=true; G.partner=taker; G.partnerKnown=true; }
  const campAtt=attackCamp();
  let attCards=[], defCards=[];
  for(let i=0;i<n;i++){
    if(campAtt.includes(i)) attCards.push(...G.tricksWon[i]);
    else defCards.push(...G.tricksWon[i]);
  }
  attCards.push(...G.ecart);
  if(contract.id==='gs') attCards.push(...G.chien);
  if(contract.id==='gc') defCards.push(...G.chien);
  // échanges différés de l'Excuse : le camp qui l'a rendue donne une carte 0,5 en retour
  let demi=0; // à ajouter aux points de l'attaque
  (G._excuseSwap||[]).forEach(sw=>{
    if(campAtt.includes(sw.to)===campAtt.includes(sw.from)) return; // pli remporté par son propre camp : rien à rendre
    const giver = campAtt.includes(sw.to)? attCards : defCards;
    const recv  = campAtt.includes(sw.to)? defCards : attCards;
    const idx=giver.findIndex(c=>c.pts===0.5 && !isBout(c) && c.kind!=='excuse');
    if(idx>=0) recv.push(giver.splice(idx,1)[0]);
    else demi=campAtt.includes(sw.to)? -.5 : .5; // aucune carte à rendre (aucun pli) : l'Excuse ne compte que 4 points
  });
  G._excuseSwap=[];
  const ptsAtt=sumPts(attCards)+demi;
  const nBouts=attCards.filter(isBout).length;
  const target=TARGET[nBouts];
  const diff=Math.round((ptsAtt-target)*2)/2;
  const success=diff>=0;
  // petit au bout : le Petit dans le DERNIER pli → prime au camp vainqueur de ce pli
  // (chelem terminé par l'Excuse : le Petit est au bout s'il est joué à l'avant-dernier pli)
  let petitCamp=null;
  const bout=G.trickNo-(G.excuseWins?2:1);
  if(G.petitTrick && G.petitTrick.no>=bout) petitCamp=campAtt.includes(G.petitTrick.winner)?'att':'def';
  // poignées
  let poigneeAtt=0, poigneeDef=0;
  Object.entries(G.poignees).forEach(([i,pg])=>{
    const inAtt=campAtt.includes(+i);
    if(inAtt) poigneeAtt+=pg.val; else poigneeDef+=pg.val;
  });
  // chelem (non annoncé : +200 ; le camp gagne TOUS les plis)
  // On compte les plis faits, pas les cartes ramassées : l'Excuse reste à son camp même s'il n'a fait aucun pli.
  const attAll = G.trickWinners.every(i=>campAtt.includes(i));
  const defAll = G.trickWinners.every(i=>!campAtt.includes(i));
  let chelem=0;
  if(attAll) chelem=200; else if(defAll) chelem=-200;
  const {v, petit}=dealValue({diff, coef:contract.coef, petitCamp, poignees:poigneeAtt+poigneeDef, chelem});
  // --- marque par configuration ---
  const deltas=G.players.map(()=>0);
  if(n===3){ deltas[taker]=2*v; G.players.forEach((_,i)=>{ if(i!==taker) deltas[i]=-v; }); }
  else if(n===4){ deltas[taker]=3*v; G.players.forEach((_,i)=>{ if(i!==taker) deltas[i]=-v; }); }
  else{
    if(G.alone){ deltas[taker]=4*v; G.players.forEach((_,i)=>{ if(i!==taker) deltas[i]=-v; }); }
    else{
      const partner=G.partner>=0?G.partner:taker;
      deltas[taker]=2*v; deltas[partner]+=1*v;
      G.players.forEach((_,i)=>{ if(i!==taker&&i!==partner) deltas[i]=-v; });
    }
  }
  deltas.forEach((d,i)=>{ G.marque[i]+=d; });
  // --- statistiques locales ---
  G.stats.donnes++;
  if(G.taker===G.me){ G.stats.prises++; if(success) G.stats.reussies++; }
  if(n===5 && G.partnerKnown && G.partner===G.me) G.stats.appele++;
  deltas[G.me]>0 ? G.stats.ptsPlus+=deltas[G.me] : G.stats.ptsMoins+=-deltas[G.me];
  if(petitCamp){ const mine=(petitCamp==='att')===campAtt.includes(G.me); if(mine) G.stats.petitGagne++; else G.stats.petitPerdu++; }
  if(G.poignees[G.me]) G.stats.poignees++;
  saveStats();
  // --- affichage ---
  const role = G.taker===G.me ? 'Preneur' : (n===5&&G.partner===G.me&&G.partnerKnown)?'Appelé':'Défense';
  $('#score-title').textContent = success
    ? `✅ ${G.players[taker].name} réussit sa ${contract.label}` : `❌ ${G.players[taker].name} chute sa ${contract.label}`;
  let html=`<table class="score-table">
    <tr><td>Points de l'attaque</td><td><b>${fmtPts(ptsAtt)}</b> / ${target} (${nBouts} bout${nBouts>1?'s':''})</td></tr>
    <tr><td>${success?'Partie gagnée de :':'Partie chutée de :'}</td><td><b>${fmtPts(Math.abs(diff))}</b></td></tr>`;
  if(petit) html+=`<tr><td>Petit au bout</td><td>10 × ${contract.coef} = <b>${10*contract.coef}</b> pour ${petitCamp==='att'?"l'attaque":'la défense'}</td></tr>`;
  html+=`<tr><td>Calcul des points</td><td>(25 + ${fmtPts(Math.abs(diff))}${petit? (petit>0?' + 10':' − 10') : ''}) × ${contract.coef} = <b>${fmtPts((25+Math.abs(diff)+petit)*contract.coef)}</b></td></tr>`;
  if(poigneeAtt+poigneeDef) html+=`<tr><td>Poignée (au camp gagnant)</td><td>+${poigneeAtt+poigneeDef}</td></tr>`;
  if(chelem) html+=`<tr><td>Chelem ${attAll?'attaque':'défense'} (non annoncé)</td><td>${chelem>0?'+':''}${chelem}</td></tr>`;
  html+=`<tr class="total"><td>Résultat de la donne</td><td>${v>0?'+':''}${v}</td></tr></table>`;
  html+=`<h3 style="margin-top:12px;">Résultats (${n===3?'preneur ±2, défenseurs ∓1':n===4?'preneur ±3, défenseurs ∓1':G.alone?'seul ±4, défenseurs ∓1':'preneur ±2, appelé ±1, défenseurs ∓1'})</h3>
    <table class="score-table">`;
  G.players.forEach((p,i)=>{
    html+=`<tr><td>${p.emoji} ${p.name}${i===G.me?' (toi)':''}${i===taker?' 👑':''}${n===5&&i===G.partner&&G.partnerKnown?' 🤝':''}</td>
      <td style="color:${deltas[i]>=0?'#2e7d32':'#c0392b'};font-weight:700;">${deltas[i]>=0?'+':''}${deltas[i]}</td>
      <td style="color:#7a6a55;">total ${G.marque[i]>=0?'+':''}${G.marque[i]}</td></tr>`;
  });
  html+=`</table><p class="small-note">Ton rôle : <b>${role}</b> · somme des points = ${deltas.reduce((a,b)=>a+b,0)} (contrôle)</p>`;
  // --- duplicate : enregistrement au vivier / comparaison à poste égal ---
  const result={pid:PROFILE.id||'anon', pseudo:PROFILE.pseudo||'Moi', delta:deltas[G.me], role, contract:G.contract, takerName:G.players[taker].name, date:Date.now()};
  if(G.dup){
    const v=loadVivier(n); const entry=v.find(d=>d.id===G.dup.id) || G.dup;
    // Anciens résultats V1.2 : seule la main 0 est connue ; ne pas mélanger les autres postes.
    const seat=originSeat(entry);
    const others=(entry.results||[]).filter((r,i)=>r.handSeat===seat || (seat===0 && r.handSeat===undefined && (i===0 ? r.role==='Preneur' : true)));
    result.handSeat=seat;
    entry.results=(entry.results||[]).concat([result]);
    if(!v.includes(entry)) v.push(entry);
    saveVivier(n, v); markSeen(entry.id);
    html+=dupCompareHtml(entry, others, result);
  }else if(G.rec && (G.contract==='garde' || G.contract==='gs')){
    const v=loadVivier(n);
    // Conserver le score du preneur de la donne initiale même si c'est un bot.
    // Lui seul possédait la main qui sera désormais rejouée en duplicate.
    const initial={pid:taker===G.me?result.pid:'bot-origin', pseudo:G.players[taker].name+(taker===G.me?'':' (bot)'), delta:deltas[taker], role:'Preneur', contract:G.contract, date:Date.now(), handSeat:taker};
    v.push({...G.rec, origin:{contract:G.contract, taker:G.players[taker].name, takerSeat:taker, by:PROFILE.pseudo||'Moi'}, results:[initial]});
    saveVivier(n, v); markSeen(G.rec.id);
    html+=`<p class="small-note">🏆 Donne <b>${G.rec.id}</b> jouée en ${contract.label} : elle entre dans le vivier de duplicate (les autres profils pourront la rejouer).</p>`;
  }
  const boutsAtt=attCards.filter(isBout).map(c=>c.kind==='excuse'?'Excuse':c.num===1?'Petit':'21');
  html=html.replace('</table>', `<tr><td>Bouts de l'attaque</td><td>${boutsAtt.length? boutsAtt.join(', ') : 'aucun'}</td></tr></table>`);
  $('#score-detail').innerHTML=html;
  updateDupButtons();
  if(AUTO){ window.__deals=(window.__deals||0)+1; (window.__sums=window.__sums||[]).push(deltas.reduce((a,b)=>a+b,0)); }
  renderDonnePanel(); renderCrowns();
  $('#score-overlay').hidden=false;
  logEv(success?`${contract.l