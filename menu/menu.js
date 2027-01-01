
/* ================================================================
   ACCUEIL ET SOUS-MENUS (d'après la cinématique du Canva de Marc)
   Ce fichier est chargé après le jeu. Il ajoute les pages et relie
   les écrans existants (profil, choix de table, table) par des
   adresses #/… : le bouton « retour » du téléphone fonctionne.
   ================================================================ */
(function(){
if(AUTO){ document.body.classList.add('on-table'); return; } // parties de test : directement à table

const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const tile=(to,t,d,o={})=>`<button class="m-tile${o.main?' main':''}" data-go="${to}"><b>${t}</b><span>${d}</span>${o.soon?'<em>Bientôt</em>':''}</button>`;
const tiles=(...a)=>`<div class="m-tiles">${a.join('')}</div>`;
const panel=h=>`<div class="panel">${h}</div>`;
// La pièce à côté d'un texte ou d'un montant, et la pile en tête des pages qui en parlent.
const COIN='<i class="coin" aria-hidden="true"></i>';
const PILE=panel('<img class="m-pile" src="menu/tarocoins-pile.svg" width="204" height="139" alt="">');
// Coquille : dit ce que la page contiendra, sans rien simuler.
const shell=(intro,list)=>panel(`<span class="m-soon">Bientôt</span><p>${intro}</p>${list?`<h3>Ce que tu y trouveras</h3><ul>${list.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}`);

/* ---------- Contenus ---------- */
const lockedAvatars=()=>`<div class="m-avatars">${AVATARS.filter(a=>!a.free).map(a=>`<div>${faceImg(a)}${a.name}</div>`).join('')}</div>`;
const bigFace=()=>`<div class="m-face" style="--sc:${FRAMES[frameId(PROFILE)][1]}">${faceOf(PROFILE)}</div>`;
const idCard=()=>`<div class="m-id">${bigFace()}<div><h2>${PROFILE.id?esc(PROFILE.pseudo):'Bienvenue au club'}</h2>${PROFILE.mot?`<p>« ${esc(PROFILE.mot)} »</p>`:''}</div></div>`;

function avatarPage(){
  const mine=frameId(PROFILE);
  return panel(idCard()+`<p class="small-note">${PROFILE.id?"Ton choix est enregistré tout de suite. C'est ainsi que tu apparais à la table.":'Choisis ton avatar, puis crée ton profil pour le garder.'}</p>`)
  +(PROFILE.id?'':`<button class="cta" data-go="profil/modifier">Créer mon profil</button>`)
  +panel(`<h2>Mon avatar</h2><div class="m-avatars">${AVATARS.filter(a=>a.free).map(a=>{ const on=a.id===PROFILE.avatar;
      return `<button class="${on?'on':''}" aria-pressed="${on}" data-avatar="${a.id}">${faceImg(a)}${a.name}</button>`; }).join('')}</div>
    <h2>La couleur de mon cadre</h2><div class="m-chips">${Object.entries(FRAMES).map(([id,[n,c]])=>
      `<button class="chip m-frame${id===mine?' on':''}" aria-pressed="${id===mine}" data-frame="${id}"><i style="background:${c}"></i>${n}</button>`).join('')}</div>`)
  +panel(`<span class="m-soon">Bientôt</span><h2>Les atouts</h2><p>À débloquer en jouant, ou dans la boutique.</p>${lockedAvatars()}`);
}
// Sans profil, le choix reste en mémoire et part avec le profil à sa création.
function customize(k,v){ PROFILE[k]=v; if(PROFILE.id) saveProfiles(); }

let statsN=4;
function statsPage(){
  let s={}; try{ s=JSON.parse(store.get('tarot.stats.'+(PROFILE.id||'anon')+'.'+statsN)||'{}'); }catch(e){}
  const v=k=>s[k]||0;
  const rows=[['Donnes jouées',v('donnes')],['Contrats pris',v('prises')],['Contrats réussis',v('reussies')],
    ['Taux de réussite',v('prises')?Math.round(100*v('reussies')/v('prises'))+' %':'—'],
    ['Points gagnés',v('ptsPlus')?'+'+v('ptsPlus'):0],['Points perdus',v('ptsMoins')?'−'+v('ptsMoins'):0],['Résultat',v('ptsPlus')-v('ptsMoins')],
    ['Petit au bout gagné',v('petitGagne')],['Petit au bout perdu',v('petitPerdu')],['Poignées déclarées',v('poignees')]];
  if(statsN===5) rows.push(['Fois appelé',v('appele')]);
  return panel(`<h2>${PROFILE.id?esc(PROFILE.pseudo):'Aucun profil pour le moment'}</h2>
    <div class="m-chips">${[3,4,5].map(n=>`<button class="chip${n===statsN?' on':''}" aria-pressed="${n===statsN}" data-stats="${n}">Jeu à ${n}</button>`).join('')}</div>
    <div class="m-stats">${rows.map(r=>`<div><b>${r[1]}</b>${r[0]}</div>`).join('')}</div>
    <p class="small-note">Ces chiffres viennent des donnes jouées avec ce profil sur cet appareil.</p>`)
  +shell('Les fiches détaillées du Canva de Marc arriveront ici.',
    ['Répartition des contrats : petite, garde, garde sans, garde contre, défense, appelé','Réussite selon le nombre de bouts','Taux de participation et parties abandonnées','Petit au bout gagné, perdu, pris ou payé','Comparaison avec la moyenne nationale et classement']);
}

function settingsPage(){
  const chips=(k,list,cur)=>`<div class="m-chips">${list.map(([v,l])=>`<button class="chip${v===cur?' on':''}" aria-pressed="${v===cur}" data-set="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const off=(...l)=>`<div class="m-chips">${l.map(x=>`<button class="chip" disabled>${x}</button>`).join('')}</div>`;
  return panel(`<h2>Table</h2>${chips('theme',Object.entries(THEMES).map(([id,t])=>[id,t.name]),store.get('tarot.theme'))}
    <h2>Vitesse de jeu</h2>${chips('speed',[[1.4,'Posé'],[1,'Standard'],[0.7,'Rapide']],SPEED)}
    <h2>Musique</h2>${chips('music',[['off','Pas de musique'],['on',"Musique d'ambiance"]],G.musicOn?'on':'off')}`)
  +panel(`<span class="m-soon">Bientôt</span><h2>Choix de la musique</h2>${off('Hard rock','Harmonica','Classique')}
    <h2>Bip et clochette</h2>${off('Pas de bip','Bip à chaque action',"Clochette quand c'est à toi")}
    <h2>Vibreur</h2>${off('Pas de vibreur','À chaque action',"Quand c'est à toi")}
    <p class="small-note">Pour l'instant, la clochette et le vibreur se déclenchent quand c'est à toi de jouer.</p>`);
}

const RULES=`<h2>Le jeu</h2>
<p>Le tarot se joue à 3, 4 ou 5 avec 78 cartes : 4 couleurs de 14 cartes, 21 atouts et l'Excuse. Dans chaque couleur, l'ordre est Roi, Dame, Cavalier, Valet, puis de 10 à 1.</p>
<p>Le Petit (1 d'atout), le 21 et l'Excuse sont les trois <b>bouts</b>. Plus le preneur en a dans ses plis, moins il lui faut de points.</p>
<div class="m-scroll"><table class="score-table"><tr><th>Bouts</th><th>0</th><th>1</th><th>2</th><th>3</th></tr><tr><td>Points à faire</td><td>56</td><td>51</td><td>41</td><td>36</td></tr></table></div>
<h2>La distribution</h2>
<div class="m-scroll"><table class="score-table"><tr><th>Joueurs</th><th>Cartes</th><th>Chien</th><th>Données par</th><th>Poignées</th></tr>
<tr><td>À 3</td><td>24</td><td>6</td><td>4</td><td>13 / 15 / 18</td></tr><tr><td>À 4</td><td>18</td><td>6</td><td>3</td><td>10 / 13 / 15</td></tr><tr><td>À 5</td><td>15</td><td>3</td><td>3</td><td>8 / 10 / 13</td></tr></table></div>
<p>On tourne dans le sens inverse des aiguilles d'une montre. Un joueur qui a le Petit comme seul atout, sans l'Excuse, l'annonce et la donne est annulée.</p>
<h2>Les enchères</h2>
<dl><dt>Petite (× 1) et Garde (× 2)</dt><dd>Le preneur prend le chien dans son jeu, puis écarte le même nombre de cartes. Il ne peut écarter ni Roi ni bout, et un atout seulement s'il n'a pas le choix, en le montrant.</dd>
<dt>Garde sans le chien (× 4)</dt><dd>Personne ne voit le chien, mais ses points comptent pour le preneur.</dd>
<dt>Garde contre le chien (× 6)</dt><dd>Les points du chien comptent pour la défense.</dd></dl>
<h2>À 5 : l'appel au Roi</h2>
<p>Avant de retourner le chien, le preneur appelle un Roi. Celui qui l'a devient son partenaire, sans le dire. Si le Roi est au chien ou dans la main du preneur, il joue seul contre quatre. Au premier tour, on n'entame pas dans la couleur appelée, sauf avec la carte appelée.</p>
<h2>Jouer les cartes</h2>
<ul><li>On fournit la couleur demandée.</li><li>Si on n'en a pas, on coupe avec un atout.</li><li>À l'atout, on monte sur le plus fort atout déjà joué si on le peut, même s'il est à un partenaire.</li><li>Sans la couleur ni atout, on joue ce qu'on veut.</li>
<li>L'Excuse se joue à la place de n'importe quelle carte et reste à son camp, contre une petite carte. Jouée au dernier pli, elle change de camp, sauf en cas de chelem.</li></ul>
<h2>Compter les points</h2>
<div class="m-scroll"><table class="score-table"><tr><th>Carte</th><th>Points</th></tr><tr><td>Bout ou Roi</td><td>4,5</td></tr><tr><td>Dame</td><td>3,5</td></tr><tr><td>Cavalier</td><td>2,5</td></tr><tr><td>Valet</td><td>1,5</td></tr><tr><td>Autre carte</td><td>0,5</td></tr></table></div>
<p>On part de 25, on ajoute l'écart avec le contrat, puis on multiplie selon l'enchère. Le petit au bout vaut 10, multiplié lui aussi. Une poignée vaut 20, 30 ou 40, sans multiplication.</p>
<p><b>Exemple à 4 :</b> une garde perdue de 15 points, avec le petit au bout pour la défense, donne (25 + 15 + 10) × 2 = 100. Chaque défenseur marque 100 et le preneur perd 300.</p>
<p>Le chelem rapporte 400 s'il est annoncé et réussi, 200 s'il est réussi sans annonce, et coûte 200 s'il est annoncé et manqué.</p>
<p class="small-note">Résumé du règlement de la Fédération Française de Tarot. En cas de doute, le <a href="https://fftarot.fr/assets/documents/ReglementFFT_DonnesLibres.pdf" target="_blank" rel="noopener">texte officiel (PDF)</a> fait foi.</p>`;

const SOON_PLAY={
  club:['Dans mon club','Joue avec les membres de ton club, à une table privée.',['Rejoindre ou créer un club','Inviter des joueurs à ta table','Les concours du club, sur inscription']],
  'concours-jour':['Le concours du jour','Les mêmes donnes pour tous les participants, chaque jour.',["Les donnes du jour","Ton classement de la journée","Les résultats de la veille"]],
  'concours-semaine':['Le concours de la semaine','Un concours plus long, avec un classement sur toute la semaine.',['Les donnes de la semaine','Ton classement au fil des jours','Les vainqueurs des semaines passées']],
};

// Montants non fixés : « X » comme dans le mail du 6 décembre. Rien n'est encore débité.
const COST=`<span class="m-cost">Mise : ${COIN} X tarocoins.</span>`;
const FREE_NOW=panel("<p>Les montants en tarocoins restent à définir. Dans cette version, rien n'est débité : tu peux jouer autant que tu veux.</p>");

/* ---------- Plan des pages : titre, page parente, contenu ---------- */
const PAGES={
  'profil':{t:'Profil',up:'accueil',h:()=>panel(idCard())+tiles(
      tile('profil/modifier',PROFILE.id?'Modifier mon profil':'Créer mon profil','Pseudo, petit mot, niveau et caractère. Plusieurs profils sont possibles sur cet appareil.'),
      tile('profil/statistiques','Mes statistiques','Donnes jouées, contrats réussis, points et petits au bout.'),
      tile('profil/avatars','Mon avatar','Choisis ta figure et la couleur de ton cadre.'),
      tile('parametres','Mon tapis de table','La table du club ou une feutrine de couleur, à choisir dans les paramètres.'))
    +shell("La fiche profil du Canva sera complétée avec ces éléments.",['Prénom (facultatif)','Le décile où tu penses être, comparé à tes vrais résultats'])},
  'profil/statistiques':{t:'Mes statistiques',up:'profil',h:statsPage},
  'profil/avatars':{t:'Mon avatar',up:'profil',h:avatarPage},

  'acheter':{t:'Acheter',up:'accueil',h:()=>tiles(
      tile('acheter/tarocoins',COIN+' Tarocoins','La monnaie du club, pour miser et jouer.',{soon:1}),
      tile('acheter/avatars','Avatars','Les atouts de la galerie.',{soon:1}),
      tile('acheter/decors','Tables et dos de cartes','De quoi changer le décor de tes parties.',{soon:1}),
      tile('acheter/articles','Articles','Jeu de 78 cartes, tee-shirt, porte-clef.',{soon:1}))},
  'acheter/tarocoins':{t:'Tarocoins',up:'acheter',h:()=>PILE+shell("Les tarocoins sont la monnaie du club. Ils servent à miser pour jouer. Chaque jour, tu en reçois de quoi jouer environ 5 parties. Chaque victoire te rend de quoi en rejouer une : avec 4 victoires, tu peux refaire 4 parties.",['Ton solde de tarocoins','Les lots à acheter (tarifs à définir)'])
    +tiles(tile('promotions/jetons',COIN+' Jetons journaliers gratuits','Des tarocoins offerts chaque jour.',{soon:1}))},
  'acheter/avatars':{t:'Avatars',up:'acheter',h:()=>panel(`<span class="m-soon">Bientôt</span><p>Ces avatars pourront aussi se débloquer en jouant.</p>${lockedAvatars()}`)},
  'acheter/decors':{t:'Tables et dos de cartes',up:'acheter',h:()=>shell('De nouveaux décors pour personnaliser la table.',['Tapis de table','Dos de cartes'])+tiles(tile('parametres','Tapis déjà disponibles','La table du club ou une feutrine de couleur, à choisir dans les paramètres.'))},
  'acheter/articles':{t:'Articles',up:'acheter',h:()=>shell('De vrais objets, à recevoir chez toi.',['Jeu de tarot de 78 cartes','Tee-shirt','Porte-clef'])},

  'jouer/tutoriel':{t:'Tutoriel',up:'jouer',h:()=>shell('Des leçons courtes, à suivre carte en main.')+tiles(
      tile('jouer/tutoriel/debutant','Série débutant','Les bases, pas à pas.',{soon:1}),
      tile('jouer/tutoriel/strategie','Série stratégie','Pour affiner ton jeu.',{soon:1}),
      tile('savoir/regles','Règles du tarot','À lire en attendant les leçons.'))},
  'jouer/tutoriel/debutant':{t:'Série débutant',up:'jouer/tutoriel',h:()=>shell('Pour jouer ta première partie sans te perdre.',['Reconnaître les cartes et les bouts','Choisir son enchère','Faire son écart','Fournir, couper, monter','Compter les points'])},
  'jouer/tutoriel/strategie':{t:'Série stratégie',up:'jouer/tutoriel',h:()=>shell('Pour les joueurs qui veulent progresser.',["Évaluer sa main avant d'enchérir",'Mener ou chasser le Petit','Jouer en défense',"Bien appeler son Roi à 5"])},

  'savoir':{t:'À savoir',up:'accueil',h:()=>tiles(
      tile('savoir/debuter','Débuter','Ta première partie en trois étapes.'),
      tile('savoir/regles','Règles du tarot','Le résumé du règlement de la Fédération.'),
      tile('savoir/probabilites','Probabilités','Une main moyenne, les chances au chien.'),
      tile('savoir/aide','Aide','Astuces, lexique et questions fréquentes.'),
      tile('savoir/contacter','Contacter','Nous écrire un message.',{soon:1}))},
  'savoir/debuter':{t:'Débuter',up:'savoir',h:()=>tiles(
      tile('profil/modifier','1. Crée ton profil','Un pseudo suffit. Ton niveau règle la force des adversaires.'),
      tile('promotions/jetons','2. Prends tes tarocoins offerts','Ils te serviront à miser.',{soon:1}),
      tile('jouer','3. Joue une partie','Choisis une table à 3, 4 ou 5. Les autres joueurs sont des robots.'))
    +tiles(tile('savoir/regles','Apprendre les bases','Les cartes, les enchères et le compte des points.'))
    +panel('<h2>Les différents jeux</h2><dl><dt>À 3</dt><dd>Seul contre deux, avec 24 cartes en main.</dd><dt>À 4</dt><dd>Seul contre trois. C’est la forme jouée en compétition individuelle.</dd><dt>À 5</dt><dd>Le preneur appelle un Roi et joue à deux contre trois.</dd><dt>En duplicate</dt><dd>Tu reçois une donne déjà jouée, puis tu compares ton résultat.</dd></dl>')},
  'savoir/regles':{t:'Règles du tarot',up:'savoir',h:()=>panel(RULES)},
  'savoir/probabilites':{t:'Probabilités',up:'savoir',h:()=>panel(`<p>78 cartes : 21 atouts, l'Excuse et 56 cartes de couleur, dont 4 Rois et 16 figures en tout.</p>
    <div class="m-scroll"><table class="score-table"><tr><th></th><th>À 3</th><th>À 4</th><th>À 5</th></tr>
    <tr><td>Bouts dans une main moyenne</td><td>0,9</td><td>0,7</td><td>0,6</td></tr>
    <tr><td>Atouts, sans l'Excuse</td><td>6,5</td><td>4,8</td><td>4,0</td></tr>
    <tr><td>Rois</td><td>1,2</td><td>0,9</td><td>0,8</td></tr>
    <tr><td>Figures, Rois compris</td><td>4,9</td><td>3,7</td><td>3,1</td></tr>
    <tr><td>Au moins un bout au chien</td><td>22 %</td><td>22 %</td><td>11 %</td></tr>
    <tr><td>Au moins un Roi au chien</td><td>28 %</td><td>28 %</td><td>15 %</td></tr></table></div>`)},
  'savoir/aide':{t:'Aide',up:'savoir',h:()=>panel(`<h2>Astuces</h2><ul><li>Garde ta bonne humeur et ton fair-play.</li><li>Un simple clic joue la carte. Garde le doigt appuyé dessus pour lire son nom.</li><li>Le bouton 🃏 agrandit ta main.</li><li>Le bouton 🏠 quitte la table quand tu veux.</li></ul>
    <h2>Lexique</h2><dl><dt>Bout</dt><dd>Le Petit, le 21 ou l'Excuse.</dd><dt>Chien</dt><dd>Les cartes mises de côté à la distribution.</dd><dt>Écart</dt><dd>Les cartes que le preneur pose après avoir pris le chien.</dd><dt>Petit au bout</dt><dd>Le Petit joué au dernier pli.</dd><dt>Poignée</dt><dd>Un grand nombre d'atouts en main, que l'on montre pour une prime.</dd><dt>Chelem</dt><dd>Faire tous les plis.</dd><dt>Duplicate</dt><dd>Comme au Scrabble, tout le monde joue le même tirage : ici, une donne déjà jouée par d'autres.</dd><dt>Tarocoin</dt><dd>La monnaie du club. Elle sert à miser pour jouer, se gagne en jouant et peut s'acheter.</dd></dl>
    <h2>Questions fréquentes</h2><dl><dt>Faut-il payer pour jouer ?</dt><dd>Tu reçois chaque jour assez de tarocoins pour environ 5 parties, et chaque victoire te permet d'en rejouer une. Tu peux aussi en acheter. Dans cette version, aucune mise n'est débitée.</dd><dt>Contre qui est-ce que je joue ?</dt><dd>Contre des robots pour l'instant. Le jeu en ligne viendra plus tard.</dd><dt>Pourquoi mes statistiques ne sont-elles pas sur mon autre appareil ?</dt><dd>Le profil est enregistré dans le navigateur de chaque appareil.</dd></dl>`)},
  'savoir/contacter':{t:'Contacter',up:'savoir',h:()=>panel(`<span class="m-soon">Envoi bientôt possible</span>
    <div class="field"><label for="m-mail">Ton e-mail</label><input id="m-mail" type="email" disabled></div>
    <div class="field"><label for="m-msg">Ton message (100 caractères)</label><textarea id="m-msg" rows="3" maxlength="100" disabled></textarea></div>
    <button class="cta" disabled>Envoyer</button>
    <h3>Notre réponse</h3><p>Elle s'affichera ici, et tu pourras dire si elle t'a aidé.</p>`)},

  'promotions':{t:'Promotions',up:'accueil',h:()=>tiles(
      tile('promotions/jour','Promo du jour','Une offre différente chaque jour.',{soon:1}),
      tile('promotions/jetons',COIN+' Jetons journaliers gratuits','Des tarocoins offerts chaque jour.',{soon:1}),
      tile('promotions/chance','Tentez votre chance','Un tirage par jour.',{soon:1}))},
  'promotions/jour':{t:'Promo du jour',up:'promotions',h:()=>shell("L'offre du jour de la boutique s'affichera ici.")},
  'promotions/jetons':{t:'Jetons journaliers gratuits',up:'promotions',h:()=>PILE+shell('Chaque jour, des tarocoins offerts pour jouer environ 5 parties. Ensuite, chaque victoire te permet d’en rejouer une.')},
  'promotions/chance':{t:'Tentez votre chance',up:'promotions',h:()=>shell('Un tirage gratuit par jour, avec des tarocoins à gagner.')},

  'parametres':{t:'Paramètres',up:'accueil',h:settingsPage},
  'cgu':{t:"Conditions générales d'utilisation",up:'accueil',h:()=>panel(`<span class="m-soon">À rédiger</span><p>Le texte n'est pas encore écrit. Voici le plan prévu.</p><ol><li>Qui édite l'application</li><li>Créer et utiliser un profil</li><li>Règles de conduite et fair-play</li><li>Achats dans la boutique</li><li>Données personnelles</li><li>Responsabilité</li><li>Nous contacter</li></ol>
    <h3>Tes données aujourd'hui</h3><p>Ton profil, tes statistiques et tes donnes restent dans ce navigateur. Ils ne sont envoyés nulle part.</p>`)},
};
[3,4,5].forEach(n=>{
  PAGES['jouer/'+n]={t:'Jouer à '+n,up:'jouer',h:()=>{ const k=dupAvailable(n).length;
    return tiles(
      tile(`jouer/${n}/mise`,'Jouer une donne',`Choisis ta mise, puis joue contre ${n-1} robots.`,{main:1}),
      `<button class="m-tile" data-dup="${n}"${k?'':' disabled'}><b>Jouer en duplicate</b><span>${k?`${k} donne${k>1?'s':''} déjà jouée${k>1?'s':''} par d'autres, à comparer. ${COST}`:'Tu as joué toutes les donnes disponibles.'}</span></button>`,
      ...Object.entries(SOON_PLAY).map(([id,p])=>tile(`jouer/${n}/${id}`,p[0],`${p[1]} ${COST}`,{soon:1})))+FREE_NOW; }};
  PAGES[`jouer/${n}/mise`]={t:'Choisir sa mise',up:'jouer/'+n,h:()=>tiles(...['Petite mise','Mise moyenne','Grosse mise'].map(m=>
    `<button class="m-tile" data-play="${n}"><b>${m}</b><span>${COIN} X tarocoins. Lance une donne à ${n}.</span></button>`))+FREE_NOW};
  Object.entries(SOON_PLAY).forEach(([id,p])=>{ PAGES[`jouer/${n}/${id}`]={t:`${p[0]}, à ${n}`,up:'jouer/'+n,h:()=>shell(p[1],p[2])}; });
});

/* ---------- Écrans ---------- */
const app=$('#app');
const bar=(t,up,label='Retour')=>`<div class="m-bar"><button data-up="${up}">← ${label}</button><h1 tabindex="-1">${t}</h1><button data-go="accueil">Accueil</button></div>`;
const home=document.createElement('div'); home.className='m-home'; home.hidden=true;
home.innerHTML=`<header><h1>Tarot Marco</h1><nav aria-label="Menu principal">
  <button data-go="profil">Profil</button><button data-go="acheter">Acheter</button><button class="go" data-go="jouer">Jouer</button><button data-go="savoir">À savoir</button><button data-go="promotions">Promotions</button></nav></header>
  <div class="m-hero"><div class="m-promos"><button data-go="promotions/jour">Promo du jour</button><button data-go="promotions/jetons">${COIN} Jetons journaliers gratuits</button><button data-go="promotions/chance">Tentez votre chance</button></div></div>
  <footer><span id="m-who"></span><button data-go="parametres">Paramètres</button><button data-go="cgu">CGU</button></footer>`;
const page=document.createElement('div'); page.className='screen m-page'; page.hidden=true;
app.append(home,page);
const sProfile=$('#screen-profile'), sSelect=$('#screen-select'), sTable=$('#screen-table');
sProfile.insertAdjacentHTML('afterbegin',bar('Mon profil','profil'));
sSelect.insertAdjacentHTML('afterbegin',bar('Jouer','accueil'));
sSelect.querySelector('.mode-row').insertAdjacentHTML('afterend','<div id="m-autres"><span>Mise, duplicate, club et concours :</span>'+[3,4,5].map(n=>`<button class="chip" data-go="jouer/${n}">À ${n}</button>`).join('')+'</div><button class="m-tile" id="m-tutoriel" data-go="jouer/tutoriel"><b>Tutoriel</b><span>Apprendre ou se perfectionner, leçon par leçon.</span><em>Bientôt</em></button>');

/* ---------- Navigation ---------- */
const origSelect=showSelect, origProfile=showProfile, origStart=startTable;
let cur=null;
const hashOf=()=>decodeURI(location.hash).replace(/^#\/?/,'');
const inDeal=()=>G.phase!=='score' && G.phase!=='idle';

// back : on arrive d'un autre menu, donc « Retour » y ramène. Sinon (fin de partie, profil enregistré, lien direct) il mène à la page parente.
function go(r,replace=false,back=false){
  if((r==='jouer'||r.startsWith('jouer/')) && r!=='jouer/tutoriel' && !r.startsWith('jouer/tutoriel/') && !PROFILE.id) r='profil/modifier'; // un pseudo est obligatoire pour jouer
  if(hashOf()!==r) history[replace?'replaceState':'pushState']({back},'','#/'+r);
  render(r);
}
function render(r){
  cur=r;
  [home,page,sProfile,sSelect,sTable].forEach(e=>e.hidden=true);
  document.body.classList.toggle('on-table',r==='table');
  if(r==='table'){ sTable.hidden=false; return; }
  let el;
  if(r==='accueil'){ el=home; home.hidden=false; $('#m-who').innerHTML=(PROFILE.avatar?faceOf(PROFILE):'')+(PROFILE.id?`Joueur : ${esc(PROFILE.pseudo)}`:'Bienvenue au club'); }
  else if(r==='jouer'){ el=sSelect; origSelect(); }
  else if(r==='profil/modifier'){ el=sProfile; origProfile(); }
  else{ const p=PAGES[r]; el=page; page.hidden=false; page.innerHTML=bar(p.t,p.up)+`<div class="m-body">${p.h()}</div>`; }
  el.scrollTop=0; el.querySelector('h1[tabindex]')?.focus({preventScroll:true});
}
const known=r=>r==='accueil'||r==='jouer'||r==='profil/modifier'||r in PAGES;
function fromHash(){
  const r=hashOf();
  if(r===cur) return;
  if(cur==='table'){
    if(inDeal() && !confirm('Quitter cette donne en cours ? Elle sera abandonnée.')){ history.pushState(null,'','#/table'); return; }
    abortDeal(); document.querySelectorAll('.overlay').forEach(o=>o.hidden=true);
  }
  if(r==='table') go('jouer',true); // la donne quittée n'existe plus
  else go(known(r)?r:'accueil',true);
}
window.addEventListener('popstate',fromHash);

// Les écrans du jeu passent par la navigation ; quitter la table remplace son adresse.
showSelect=()=>go('jouer',cur==='table');
showProfile=()=>go('profil/modifier',cur==='table',cur!=='table');
startTable=(n,opts)=>{ go('table'); return origStart(n,opts); };

document.querySelectorAll('.mode-card').forEach(c=>{
  c.onclick=()=>PROFILE.id ? startTable(+c.dataset.mode) : go('jouer'); // droit à table, avec l'animation d'entrée
  c.tabIndex=0; c.setAttribute('role','button');
  c.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); c.click(); } };
});
app.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return; const d=b.dataset;
  if(d.go) go(d.go,false,true);
  else if(d.up){ if(history.state?.back) history.back(); else go(d.up); }
  else if(d.play) startTable(+d.play);
  else if(d.dup) startTable(+d.dup,{dup:pickDuplicate(+d.dup)});
  else if(d.avatar){ customize('avatar',d.avatar); refresh(`[data-avatar="${d.avatar}"]`); }
  else if(d.frame){ customize('cadre',d.frame); refresh(`[data-frame="${d.frame}"]`); }
  else if(d.stats){ statsN=+d.stats; refresh(`[data-stats="${d.stats}"]`); }
  else if(d.set){
    if(d.set==='theme') applyTheme(d.v);
    if(d.set==='speed') SPEED=+d.v;
    if(d.set==='music' && (d.v==='on')!==G.musicOn) toggleMusic();
    refresh(`[data-set="${d.set}"][data-v="${d.v}"]`);
  }
});
function refresh(sel){ page.querySelector('.m-body').innerHTML=PAGES[cur].h(); page.querySelector(sel)?.focus({preventScroll:true}); }

const first=hashOf();
go(known(first)?first:'accueil',true);
})();
