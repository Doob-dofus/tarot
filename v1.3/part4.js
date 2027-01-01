abel} réussie`:`${contract.label} chutée`);
  if(AUTO && (window.__deals||0) < (window.__target||12)){
    setTimeout(()=>{ $('#score-overlay').hidden=true;
      if(AUTO_DUP){ const d=pickDuplicate(G.n); if(d){ newDeal(d); return; } }
      newDeal(); }, 5);
  }
}
function dupCompareHtml(entry, others, me){
  const pct=(list)=>{ if(!list.length) return null; let s=0; list.forEach(o=>{ if(me.delta>o.delta) s+=1; else if(me.delta===o.delta) s+=.5; }); return Math.round(100*s/list.length); };
  const same=others.filter(o=>o.role===me.role);
  const all=pct(others), eq=pct(same);
  const lbl=x=>CONTRACTS.find(c=>c.id===x)?.label||x;
  let h=`<div class="dup-box"><h3>🏆 Duplicate ${entry.id} — même main que les joueurs précédents</h3>`;
  h+=`<p style="font-size:15px;">Ton résultat : <b style="color:${me.delta>=0?'#2e7d32':'#c0392b'}">${me.delta>=0?'+':''}${me.delta}</b> en ${me.role} (${lbl(me.contract)}).`;
  if(eq!==null) h+=` À poste égal (${me.role.toLowerCase()}) : <b>mieux que ${eq} %</b> des ${same.length} joueur${same.length>1?'s':''}.`;
  else h+=` Tu es le premier à tenir cette main en ${me.role.toLowerCase()}.`;
  // Ne pas présenter comme comparables les points obtenus dans des rôles différents.
  h+=`</p><table class="score-table"><tr><th>Joueur</th><th>Rôle</th><th>Contrat</th><th>Points</th></tr>`;
  others.slice(-8).forEach(o=>{ h+=`<tr><td>${o.pseudo}</td><td>${o.role}</td><td>${lbl(o.contract)}</td><td>${o.delta>=0?'+':''}${o.delta}</td></tr>`; });
  h+=`<tr><td>Toi</td><td>${me.role}</td><td>${lbl(me.contract)}</td><td>${me.delta>=0?'+':''}${me.delta}</td></tr></table><p class="small-note">Comparaison locale, à rôle identique uniquement ; ce pourcentage indicatif ne constitue pas un classement FFT officiel. Enchères libres. Cette donne ne te sera plus resservie.</p></div>`;
  return h;
}
/* ================================================================
   ZOOM CARTE (survol / maintien du doigt)
   ================================================================ */
let peekTimer=null, peekLock=false;
function attachZoom(el, c){
  // V1.2 : plus de fenêtre plein écran « Retour à la main » (elle captait les clics → « triple clic »).
  // Souris : la carte se soulève + son nom s'affiche. Doigt : appui long = aperçu agrandi, sans bloquer la table.
  el.addEventListener('mouseenter',()=>{ el.classList.add('peeking'); showPeek(c,false); });
  el.addEventListener('mouseleave',()=>{ el.classList.remove('peeking'); hidePeek(); });
  el.addEventListener('touchstart',()=>{ peekLock=false; clearTimeout(peekTimer);
    peekTimer=setTimeout(()=>{ peekLock=true; el.classList.add('peeking'); showPeek(c,true); },350); },{passive:true});
  const end=()=>{ clearTimeout(peekTimer); el.classList.remove('peeking'); setTimeout(hidePeek,40); };
  el.addEventListener('touchend',end,{passive:true}); el.addEventListener('touchcancel',end,{passive:true});
}
function showPeek(c, big){
  const pk=$('#peek'); pk.innerHTML='';
  if(big){ const e=cardEl(c); e.style.setProperty('--card-w',Math.round((L.cw||60)*1.6)+'px'); e.style.setProperty('--card-h',Math.round((L.ch||86)*1.6)+'px'); pk.appendChild(e); }
  const nm=document.createElement('div'); nm.className='nm'; nm.textContent=cardName(c); pk.appendChild(nm);
  pk.hidden=false;
}
function hidePeek(){ const pk=$('#peek'); if(pk){ pk.hidden=true; pk.innerHTML=''; } }
/* ================================================================
   PANNEAUX STATS / PROBAS / PAUSE
   ================================================================ */
function renderStatsPanel(){
  const s=G.stats;
  $('#stats-mode').textContent=`— table à ${G.n}`;
  const rows=[
    ['Donnes jouées', s.donnes], ['Contrats pris', s.prises], ['Contrats réussis', s.reussies],
    ['Taux de réussite', s.prises? Math.round(100*s.reussies/s.prises)+' %':'—'],
    ['Fois appelé (à 5)', s.appele], ['Poignées déclarées', s.poignees],
    ['Points gagnés', '+'+s.ptsPlus], ['Points perdus', '−'+s.ptsMoins],
    ['Petit au bout gagné', s.petitGagne], ['Petit au bout perdu', s.petitPerdu],
    ['Points à cette table', (G.marque?G.marque[G.me]:0)],
  ];
  $('#stats-grid').innerHTML=rows.map(r=>`<div style="color:#7a6a55;">${r[0]}</div><div style="text-align:right;font-weight:700;">${r[1]}</div>`).join('');
}
function updateProbaPanel(){
  const m={
    3:{main:"À 3, une main contient en moyenne <b>0,9 bout</b>, <b>6,5 atouts</b> et <b>4,9 figures, dont 1,2 Roi</b>.", chien:"Chien de 6 cartes : au moins un bout dans 22 % des donnes (1 sur 4,6), au moins un Roi dans 28 % (1 sur 3,6). Le chien renouvelle ¼ du jeu."},
    4:{main:"À 4, une main contient en moyenne <b>0,7 bout</b>, <b>4,8 atouts</b> et <b>3,7 figures, dont 0,9 Roi</b>.", chien:"Chien de 6 cartes : au moins un bout dans 22 % des donnes (1 sur 4,6), au moins un Roi dans 28 % (1 sur 3,6). Le chien renouvelle ⅓ du jeu."},
    5:{main:"À 5, une main contient en moyenne <b>0,6 bout</b>, <b>4 atouts</b> et <b>3,1 figures, dont 0,8 Roi</b>.", chien:"Chien de 3 cartes : au moins un bout dans 11 % des donnes (1 sur 9), au moins un Roi dans 15 % (1 sur 7). Le chien renouvelle ⅕ du jeu."},
  }[G.n];
  $('#proba-main').innerHTML=m.main;
  $('#proba-chien').innerHTML=m.chien;
}
const THEMES={
  club:   {felt:'#2f6630', dark:'#234f25', light:'#3c7a3d', name:'Table du club', scene:true},
  vif:    {felt:'#1f8f4e', dark:'#146b38', light:'#3cbf73', name:'Feutrine vive'},
  clair:  {felt:'#58bd7c', dark:'#43a262', light:'#83daa1', name:'Feutrine claire'},
  classic:{felt:'#4e9e6b', dark:'#3d8557', light:'#63b57f', name:'Feutrine classique'},
  tournoi:{felt:'#b05a52', dark:'#96463f', light:'#c9756c', name:'Rouge tournoi'},
  nuit:   {felt:'#5a6f9e', dark:'#475a83', light:'#7187b5', name:'Nuit de club'},
};
function renderThemes(){
  const row=$('#theme-row'); row.innerHTML='';
  Object.entries(THEMES).forEach(([id,t])=>{
    const b=document.createElement('button');
    b.className='cta secondary'; b.style.cssText=`font-size:14px;padding:6px 12px;background:${t.felt};box-shadow:0 3px 0 ${t.dark};`;
    b.textContent=t.name;
    b.onclick=()=>applyTheme(id);
    row.appendChild(b);
  });
}
function applyTheme(id){
  const t=THEMES[id]; if(!t) return;
  const r=document.documentElement.style;
  r.setProperty('--felt',t.felt); r.setProperty('--felt-dark',t.dark); r.setProperty('--felt-light',t.light);
  store.set('tarot.theme',id);
  document.body.classList.toggle('scene-club',!!t.scene);
  if(!$('#screen-table').hidden && G.players){ renderSeats(); renderHand(); } else layout();
}
function renderSpeeds(){
  const row=$('#speed-row'); row.innerHTML='';
  [['Posé',1.4],['Standard',1],['Rapide',0.7]].forEach(([label,v])=>{
    const b=document.createElement('button');
    b.className='cta secondary'; b.style.cssText='font-size:14px;padding:6px 12px;';
    if(SPEED===v) b.style.outline='3px solid var(--accent)';
    b.textContent=label;
    b.onclick=()=>{SPEED=v; renderSpeeds();};
    row.appendChild(b);
  });
}
/* ================================================================
   NAVIGATION & DÉMARRAGE
   ================================================================ */
const NIV_LABELS={1:'1 — Débutant',2:'2 — Initié',3:'3 — Confirmé',4:'4 — Bon joueur',5:'5 — Très bon',6:'6 — Excellent'};
const CAR_LABELS={1:'très prudent',2:'prudent',3:'équilibré',4:'entreprenant',5:'audacieux',6:'casse-cou'};
function showLargeHand(){
  const box=$('#hand-large'); box.innerHTML='';
  const hand=G.players[G.me]?.hand || [];
  hand.forEach(c=>{
    const btn=document.createElement('button'); btn.type='button';
    const orig=[...document.querySelectorAll('#hand .card')].find(el=>el.dataset.cid===c.id);
    btn.appendChild(cardEl(c)); const label=document.createElement('span'); label.textContent=cardName(c); btn.appendChild(label);
    btn.disabled=!orig?.onclick; btn.onclick=()=>{ $('#hand-overlay').hidden=true; orig.click(); };
    box.appendChild(btn);
  });
  $('#hand-overlay').hidden=false;
}
function bindUI(){
  $('#p-look').onclick=e=>{
    const d=e.target.closest('button')?.dataset; if(!d) return;
    if('pick' in d) renderLook(!$('#p-look [data-avatar]'));
    else{
      if(d.avatar) LOOK.avatar=d.avatar; else LOOK.cadre=d.frame;
      if(EDIT.id){ Object.assign(EDIT,LOOK); saveProfiles(); renderProfileChips(); } // profil existant : enregistré tout de suite
      renderLook(!d.avatar && !!$('#p-look [data-avatar]')); // avatar choisi : la liste se referme
    }
    $(d.frame?`#p-look [data-frame="${d.frame}"]`:'#p-look .cta').focus({preventScroll:!d.avatar});
  };
  $('#p-niv').oninput=e=>$('#p-niv-val').textContent=NIV_LABELS[e.target.value];
  $('#p-car').oninput=e=>$('#p-car-val').textContent=CAR_LABELS[e.target.value];
  $('#btn-profile-ok').onclick=()=>{
    const vals={pseudo:$('#p-pseudo').value.trim()||'Moi', niveau:+$('#p-niv').value, caractere:+$('#p-car').value, mot:$('#p-mot').value.trim(), ...LOOK};
    if(EDIT && EDIT.id && PROFILES.some(p=>p.id===EDIT.id)) Object.assign(EDIT, vals);
    else{ EDIT={...EDIT, ...vals, id:'p'+Date.now().toString(36)}; PROFILES.push(EDIT); }
    PROFILE=EDIT; saveProfiles(); store.set('tarot.current', PROFILE.id);
    $('#screen-profile').hidden=true; showSelect();
    if(audioCtx&&audioCtx.state==='suspended') audioCtx.resume();
  };
  $('#btn-back-profile').onclick=()=>{ $('#screen-select').hidden=true; showProfile(); };
  document.querySelectorAll('.mode-card').forEach(c=>c.onclick=()=>startTable(+c.dataset.mode));
  $('#btn-dup').onclick=()=>launchDuplicate(G.n);
  $('#btn-next-dup').onclick=()=>{ $('#score-overlay').hidden=true; launchDuplicate(G.n); };
  window.addEventListener('resize',()=>{ if(!$('#screen-table').hidden){ renderSeats(); renderHand(); } else layout(); });
  const leave=()=>{ if(G.phase!=='score' && G.phase!=='idle' && !confirm('Quitter cette donne en cours ? Elle sera abandonnée.')) return; $('#pause-overlay').hidden=true; quitToSelect(); };
  $('#btn-home').onclick=leave;
  $('#btn-quit').onclick=leave;
  $('#btn-score-quit').onclick=leave;
  $('#btn-score-close').onclick=leave;
  $('#btn-next-deal').onclick=()=>{ $('#score-overlay').hidden=true; newDeal(); };
  $('#btn-hand').onclick=showLargeHand;
  $('#btn-hand-close').onclick=()=>$('#hand-overlay').hidden=true;
  $('#btn-pause').onclick=()=>{ renderThemes(); renderSpeeds(); $('#pause-overlay').hidden=false; };
  $('#btn-resume').onclick=()=>$('#pause-overlay').hidden=true;
  $('#btn-music').onclick=toggleMusic;
  $('#btn-stats').onclick=()=>{ renderStatsPanel(); $('#stats-overlay').hidden=false; };
  $('#btn-stats-close').onclick=()=>$('#stats-overlay').hidden=true;
  $('#btn-stats-reset').onclick=()=>{ store.del(statsKey()); loadStats(); renderStatsPanel(); };
  $('#btn-proba').onclick=()=>$('#proba-overlay').hidden=false;
  $('#btn-proba-close').onclick=()=>$('#proba-overlay').hidden=true;
  $('#btn-edit-profile').onclick=()=>{ abortDeal(); $('#screen-table').hidden=true; showProfile(); };
}
let LOOK={}; // avatar et cadre affichés dans le formulaire ; un nouveau profil les reçoit à sa création
function renderLook(open=false){ $('#p-look').innerHTML=lookEditor(LOOK,open); }
function fillForm(p){
  LOOK={avatar:p.avatar, cadre:p.cadre}; renderLook();
  $('#p-pseudo').value=p.pseudo||''; $('#p-mot').value=p.mot||''; $('#p-niv').value=p.niveau||3; $('#p-car').value=p.caractere||3;
  $('#p-niv-val').textContent=NIV_LABELS[p.niveau||3]; $('#p-car-val').textContent=CAR_LABELS[p.caractere||3];
}
function renderProfileChips(){
  const row=$('#profiles-row'); row.innerHTML='';
  PROFILES.forEach(p=>{
    const b=document.createElement('button'); b.className='chip'+(EDIT&&p.id===EDIT.id?' on':''); b.textContent=p.pseudo;
    if(p.avatar) b.insertAdjacentHTML('afterbegin',faceOf(p)+' ');
    b.onclick=()=>{ EDIT=p; fillForm(p); renderProfileChips(); };
    row.appendChild(b);
  });
  const add=document.createElement('button'); add.className='chip add'; add.textContent='＋ Nouveau profil';
  add.onclick=()=>{ EDIT={id:null,pseudo:'',niveau:3,caractere:3}; fillForm(EDIT); renderProfileChips(); $('#p-pseudo').focus(); };
  row.appendChild(add);
  if(EDIT && EDIT.id && PROFILES.length>1){
    const del=document.createElement('button'); del.className='chip'; del.textContent='🗑 Supprimer';
    del.onclick=()=>{ if(!confirm(`Supprimer le profil « ${EDIT.pseudo} » et ses statistiques ?`)) return;
      [3,4,5].forEach(n=>store.del('tarot.stats.'+EDIT.id+'.'+n)); store.del('tarot.seen.'+EDIT.id);
      PROFILES=PROFILES.filter(p=>p.id!==EDIT.id); saveProfiles();
      EDIT=PROFILES[0]; PROFILE=EDIT; store.set('tarot.current',EDIT.id); fillForm(EDIT); renderProfileChips(); };
    row.appendChild(del);
  }
}
function showProfile(){ EDIT=PROFILE; fillForm(EDIT); renderProfileChips(); $('#screen-profile').hidden=false; }
function updateDupButtons(){
  const row=$('#dup-row'); if(row){ row.innerHTML='';
    [3,4,5].forEach(n=>{ const k=dupAvailable(n).length; const b=document.createElement('button'); b.className='dup-btn';
      b.textContent=`🏆 Duplicate à ${n} · ${k} donne${k>1?'s':''}`; b.disabled=!k; b.onclick=()=>startTable(n,{dup:pickDuplicate(n)}); row.appendChild(b); }); }
  const k=G.n? dupAvailable(G.n).length : 0;
  const nb=$('#btn-next-dup'); if(nb){ nb.textContent=`🏆 Duplicate (${k})`; nb.disabled=!k; nb.style.opacity=k?1:.5; }
  const tb=$('#btn-dup'); if(tb) tb.title=`Duplicate : rejouer une donne déjà jouée par un autre joueur (${k} disponible${k>1?'s':''})`;
}
function showSelect(){
  $('#screen-select').hidden=false;
  $('#who').textContent=`Joueur : ${PROFILE.pseudo}${PROFILES.length>1?` · ${PROFILES.length} profils sur ce navigateur`:''}`;
  updateDupButtons();
}
function launchDuplicate(n){
  const d=pickDuplicate(n);
  if(!d){ toast(`Aucune donne de duplicate disponible à ${n} pour ${PROFILE.pseudo} — joue (ou fais jouer un autre profil) des donnes en Garde / Garde sans`, 3600); return; }
  abortDeal(true); newDeal(d);
}
function abortDeal(keepTable=false){
  // abandon propre : le jeton change → toutes les boucles de la donne s'arrêtent
  G.dealId=(G.dealId||0)+1;
  G.phase='idle'; setActive(-1);
  ['#bid-bar','#call-bar','#poignee-overlay','#score-overlay','#hand-overlay','#peek'].forEach(s=>{ const e=$(s); if(e) e.hidden=true; });
  if(G._humanPlay){ const r=G._humanPlay; G._humanPlay=null; r(null); }
  if(G._ecartDone){ const r=G._ecartDone; G._ecartDone=null; r(); }
  document.querySelectorAll('.fly').forEach(e=>e.remove());
}
async function quitToSelect(){
  if($('#table-wrap').classList.contains('entering')) return; // entrée ou sortie déjà en cours
  abortDeal();
  if(sceneOn() && !await leaveRoom()) return; // parti autrement entre-temps (bouton Retour du navigateur)
  $('#screen-table').hidden=true; resetRoom(); showSelect();
}
/* init */
bindUI(); layout(); ensureSeeds();
fillForm(PROFILE); renderProfileChips();
// La table du club est proposée une fois à tout le monde, quel que soit l'ancien thème enregistré ; chacun peut ensuite revenir à une feutrine.
// (clé v2 : la première version ne remplaçait que « vif » et laissait leur ancienne table aux autres profils)
if(!store.get('tarot.table.club.v2') || !THEMES[store.get('tarot.theme')]){ store.set('tarot.table.club.v2',1); store.set('tarot.theme','club'); }
applyTheme(store.get('tarot.theme'));
// profil déjà enregistré → on entre directement au club (retour Marc : « il ne garde pas mon profil »)
if(savedProfile){ $('#screen-profile').hidden=true; showSelect(); }
if(AUTO){ window.__target=+(location.hash.match(/n(\d+)/)||[0,12])[1]; const an=+(location.hash.match(/auto(?:dup)?(\d)/)||[0,5])[1]; startTable(an, AUTO_DUP?{dup:pickDuplicate(an)}:{}); }

