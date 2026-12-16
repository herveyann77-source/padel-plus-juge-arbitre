'use strict';
/* Padel+ — étape 2 : un tournoi de bout en bout.
   Sauvegarde immédiate à chaque action : localStorage (synchrone) + IndexedDB. */
const KEY='padel-plus-v2', UNDO_KEY='padel-plus-v2-undo';
const $=s=>document.querySelector(s);
const uid=()=>Date.now().toString(36)+Math.random().toString(16).slice(2,8);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CATS=['P25','P50','P100','P250','P500'];
const PERIODS=['Matin','Après-midi','Soirée','Journée'];
const POOL_COLORS=['#2f7fd0','#7c4dff','#1d9e6c','#e56aa0','#f08c1e','#0aa5a0','#c0392b','#5b7a99'];
const FORMATS={
 D2:{label:'D2 · 1 set de 9 jeux',sets:[9]},
 D1:{label:'D1 · 1 set de 9 jeux',sets:[9]},
 C2:{label:'C2 · 2 sets de 4 jeux',sets:[4,4,'STB']},
 C1:{label:'C1 · 2 sets de 4 jeux',sets:[4,4,'STB']},
 B2:{label:'B2 · 2 sets de 6 jeux',sets:[6,6,'STB']},
 B1:{label:'B1 · 2 sets de 6 jeux',sets:[6,6,'STB']},
 A2:{label:'A2 · 3 sets de 6 jeux',sets:[6,6,6]},
 E:{label:'E · super tie-break',sets:['STB']},
};
let db=null;
let state={version:2,tournaments:[],currentId:null,screen:'clubs',updatedAt:null};
let undoStack=[];
let draft=null; /* création en cours */

/* ---------- Sauvegarde ---------- */
function openDb(){return new Promise((res,rej)=>{const r=indexedDB.open('padel-plus-nouveau',1);
 r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('copies',{keyPath:'id'})};
 r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function tx(store,mode,fn){return new Promise((res,rej)=>{const t=db.transaction(store,mode),q=fn(t.objectStore(store));
 q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);t.onerror=()=>rej(t.error)})}
function showSaved(at){const el=$('#saved');if(!el)return;el.classList.remove('fading');
 el.querySelector('b').textContent='Sauvegardé '+new Date(at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
 clearTimeout(showSaved.t);showSaved.t=setTimeout(()=>el.classList.add('fading'),2000)}
function save(){
 state.updatedAt=new Date().toISOString();
 try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}
 try{localStorage.setItem(UNDO_KEY,JSON.stringify(undoStack.slice(-30)))}catch(e){}
 if(db)tx('kv','readwrite',s=>s.put(structuredClone(state),'current-v2')).catch(()=>{});
 showSaved(state.updatedAt);
}
/* Toute modification passe par mutate : Annuler + sauvegarde immédiate. */
function mutate(fn){
 undoStack.push(structuredClone(state));if(undoStack.length>50)undoStack.shift();
 fn();save();render();
}
function undo(){
 if(!undoStack.length)return;
 state=undoStack.pop();save();render();
}
async function snapshot(label){
 const c={id:uid(),at:new Date().toISOString(),label,data:structuredClone(state)};
 if(db)await tx('copies','readwrite',s=>s.put(c));
 return c;
}

/* ---------- Helpers tournoi ---------- */
const cur=()=>state.tournaments.find(t=>t.id===state.currentId)||null;
const club=id=>CLUBS.find(c=>c.id===id)||CLUBS[0];
const genrePastille=(g,sm)=>`<span class="genre ${g}${sm?' sm':''}">${g==='H'?'♂':g==='F'?'♀':'♂♀'}</span>`;
const fmtDate=d=>{if(!d)return'';const s=new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});return s.charAt(0).toUpperCase()+s.slice(1)};
const pname=p=>`${esc(cap(p.first))} <b>${esc((p.last||'').toUpperCase())}</b>`;
const cap=s=>s?s.charAt(0).toUpperCase()+s.slice(1):'';
const teamById=(t,id)=>t.teams.find(x=>x.id===id)||null;
const teamRank=tm=>(Number(tm.p1.rank)||9999)+(Number(tm.p2.rank)||9999);
const seeded=t=>[...t.teams].sort((a,b)=>teamRank(a)-teamRank(b));
const teamNames=tm=>tm?`${pname(tm.p1)} <span class="sep">/</span> ${pname(tm.p2)}`:'—';

function newTournament(d){
 return{id:uid(),category:d.category,genre:d.genre,clubId:d.clubId,date:d.date,period:d.period,
  courts:d.courts,teams:[],pools:null,bracket:null,createdAt:new Date().toISOString()};
}

/* ---------- Poules ---------- */
function makePools(t){
 const teams=seeded(t),n=teams.length;
 const nbPools=Math.max(1,Math.round(n/4));
 const groups=Array.from({length:nbPools},()=>[]);
 teams.forEach((tm,i)=>{
   const round=Math.floor(i/nbPools),pos=i%nbPools;
   groups[round%2===0?pos:nbPools-1-pos].push(tm.id);
 });
 const matches=[];
 groups.forEach((g,gi)=>{
   const pairs=[];
   for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++)pairs.push([g[i],g[j]]);
   /* ordre type : 1-4, 2-3, 1-3, 2-4, 1-2, 3-4 pour 4 équipes */
   const order=g.length===4?[[0,3],[1,2],[0,2],[1,3],[0,1],[2,3]]:null;
   const list=order?order.map(([a,b])=>[g[a],g[b]]):pairs;
   list.forEach(([a,b],mi)=>matches.push({id:uid(),stage:'poule',pool:gi,num:mi+1,a,b,
     format:'D2',sets:[],winner:null,wo:false}));
 });
 return{groups,matches};
}
function poolStandings(t,gi){
 const rows=t.pools.groups[gi].map(id=>({id,pts:0,j:0,v:0,d:0,setsW:0,setsL:0,gamesW:0,gamesL:0}));
 const byId=Object.fromEntries(rows.map(r=>[r.id,r]));
 const h2h={};
 for(const m of t.pools.matches.filter(m=>m.pool===gi&&m.winner)){
   const A=byId[m.a],B=byId[m.b];if(!A||!B)continue;
   A.j++;B.j++;
   const W=m.winner===m.a?A:B,L=m.winner===m.a?B:A;
   W.v++;W.pts+=3;L.d++;h2h[m.winner+'>'+(m.winner===m.a?m.b:m.a)]=1;
   for(const[s1,s2]of m.sets){A.gamesW+=s1;A.gamesL+=s2;B.gamesW+=s2;B.gamesL+=s1;
     if(s1>s2){A.setsW++;B.setsL++}else if(s2>s1){B.setsW++;A.setsL++}}
 }
 rows.sort((x,y)=>y.pts-x.pts||(y.setsW-y.setsL)-(x.setsW-x.setsL)
   ||(y.gamesW-y.gamesL)-(x.gamesW-x.gamesL)
   ||(h2h[y.id+'>'+x.id]?1:h2h[x.id+'>'+y.id]?-1:0)
   ||teamRank(teamById(t,x.id))-teamRank(teamById(t,y.id)));
 return rows;
}

/* ---------- Tableau final ---------- */
function qualifiers(t){
 if(!t.pools)return seeded(t).map(tm=>tm.id);
 const stands=t.pools.groups.map((_,gi)=>poolStandings(t,gi));
 let size=1;while(size*2<=Math.min(t.teams.length,2*t.pools.groups.length))size*=2;
 const out=[];
 for(let place=0;out.length<size;place++){
   for(const st of stands){if(st[place]&&out.length<size)out.push(st[place].id)}
   if(place>10)break;
 }
 return out;
}
function seedOrder(size){
 let order=[1,2];
 while(order.length<size){const n=order.length*2;order=order.flatMap(s=>[s,n+1-s])}
 return order;
}
function makeBracket(t){
 const q=qualifiers(t);let size=1;while(size*2<=q.length)size*=2;
 if(size<2)return null;
 const seeds=q.slice(0,size);
 const order=seedOrder(size);
 const rounds=[];let count=size/2,roundIdx=0;
 const totalRounds=Math.log2(size);
 while(count>=1){
   const matches=[];
   for(let i=0;i<count;i++){
     let a=null,b=null;
     if(roundIdx===0){a=seeds[order[i*2]-1]||null;b=seeds[order[i*2+1]-1]||null}
     matches.push({id:uid(),stage:'tableau',round:roundIdx,num:i+1,a,b,
       format:(t.category==='P500'&&roundIdx>=totalRounds-2)?'B2':'D2',
       sets:[],winner:null,wo:false});
   }
   rounds.push(matches);count/=2;roundIdx++;
 }
 return{size,rounds};
}
function refreshBracket(t){
 if(!t.bracket)return;
 const R=t.bracket.rounds;
 for(let r=1;r<R.length;r++)for(let i=0;i<R[r].length;i++){
   const m=R[r][i];
   const wa=R[r-1][i*2].winner,wb=R[r-1][i*2+1].winner;
   if(m.a!==wa||m.b!==wb){m.a=wa;m.b=wb;if(m.winner&&m.winner!==wa&&m.winner!==wb){m.winner=null;m.sets=[];m.wo=false}}
 }
}
const ROUND_NAMES={1:'Finale',2:'Demi-finales',4:'Quarts de finale',8:'Huitièmes de finale',16:'Seizièmes de finale'};

function finalRanking(t){
 const out=[];const seen=new Set();
 const push=(id,stage)=>{if(id&&!seen.has(id)){seen.add(id);out.push({id,stage})}};
 if(t.bracket){
   const R=t.bracket.rounds,last=R[R.length-1][0];
   if(last.winner){push(last.winner,'Vainqueur');
     push(last.winner===last.a?last.b:last.a,'Finaliste')}
   for(let r=R.length-2;r>=0;r--){
     const losers=R[r].filter(m=>m.winner).map(m=>m.winner===m.a?m.b:m.a);
     const name=ROUND_NAMES[R[r].length]||'Tableau final';
     losers.forEach(id=>push(id,name.replace('Demi-finales','Demi-finaliste').replace('Quarts de finale','Quart de finaliste').replace(/s$/,'')));
   }
 }
 if(t.pools){
   const stands=t.pools.groups.map((_,gi)=>poolStandings(t,gi));
   for(let place=0;place<8;place++)for(const st of stands)
     if(st[place])push(st[place].id,(place+1)+(place===0?'er':'e')+' de poule');
 }
 seeded(t).forEach(tm=>push(tm.id,''));
 return out;
}

/* ---------- Rendu ---------- */
function render(){renderMenu();renderTop();renderMain()}
function renderMenuOld(){
 const t=cur();
 const nav=(screen,label)=>`<button class="nav ${state.screen===screen?'active':''}" data-nav="${screen}">${label}</button>`;
 let h=`<img class="logo" src="icon.svg" alt="Padel+">${nav('tournois','Tournois')}`;
 if(t){
   const c=club(t.clubId);
   h+=`<div class="selblock"><div class="lbl">Tournoi sélectionné <button class="desel" id="deselBtn" title="Désélectionner">×</button></div>
     <img class="${t.clubId==='lesigny'?'':'sq'}" src="${c.logo}" alt="${esc(c.name)}">
     <div class="cat">${t.category} ${genrePastille(t.genre)}</div>
     <div class="date">${fmtDate(t.date)}${t.period?' · '+esc(t.period):''}</div></div>
     ${nav('equipes','Équipes')}${nav('poules','Poules')}${nav('tableau','Tableau final')}${nav('classement','Classement final')}`;
 }
 h+=`<div class="spacer"></div>${nav('sauvegarde','Sauvegarde')}`;
 $('#menu').innerHTML=h;
 document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{
   state.screen=b.dataset.nav;draft=null;save();render();
 });
}
function renderTop(){
 $('#topbar').innerHTML=`
  ${!['tournois','clubs'].includes(state.screen)?'<button class="pill" id="backBtn">‹ Retour</button>':''}
  <button class="pill" id="undoBtn" ${undoStack.length?'':'disabled'}>Annuler</button>
  <div class="saved" id="saved"><span></span><b>Prêt</b></div>`;
 const back=$('#backBtn');if(back)back.onclick=()=>{state.screen='tournois';draft=null;save();render()};
 $('#undoBtn').onclick=undo;
 if(state.updatedAt)showSaved(state.updatedAt);
}
function banner(t,title){
 const c=club(t.clubId);
 return`<div class="banner"><img class="${t.clubId==='lesigny'?'':'sq'}" src="${c.logo}" alt="">
  <div><h1>${title} · ${t.category} ${genrePastille(t.genre)}</h1>
  <div class="sub">${fmtDate(t.date)}${t.period?' · '+esc(t.period):''} · ${t.courts} piste${t.courts>1?'s':''}</div></div></div>`;
}
function renderMainOld(){
 const t=cur();
 if(state.screen==='sauvegarde')return renderSave();
 if(state.screen==='tournois'||!t)return renderTournois();
 if(state.screen==='equipes')return renderEquipes(t);
 if(state.screen==='poules')return renderPoules(t);
 if(state.screen==='tableau')return renderTableau(t);
 if(state.screen==='classement')return renderClassement(t);
}

/* ----- Tournois ----- */
function renderTournoisOld(){
 const list=[...state.tournaments].sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 let h=`<div class="banner"><h1>Tournois</h1><div class="right">
   <button class="btn" id="newBtn">Nouveau tournoi</button></div></div>`;
 if(draft)h+=draftForm();
 if(!list.length&&!draft)h+=`<div class="empty">Aucun tournoi. Touche « Nouveau tournoi ».</div>`;
 for(const t of list){
   const c=club(t.clubId);
   h+=`<button class="trow" data-open="${t.id}">
     <img class="${t.clubId==='lesigny'?'':'sq'}" src="${c.logo}" alt="${esc(c.name)}">
     <span class="cat">${t.category}</span>${genrePastille(t.genre)}
     <span class="when">${fmtDate(t.date)||'Date à fixer'}</span>
     <span class="per">${esc(t.period||'')}</span>
     <span class="nb">${t.teams.length} équipe${t.teams.length>1?'s':''}</span></button>`;
 }
 $('#main').innerHTML=h;
 $('#newBtn').onclick=()=>{draft={category:'P250',genre:'H',clubId:'carre',
   date:new Date().toISOString().slice(0,10),period:'Journée',courts:4};render()};
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{
   state.currentId=b.dataset.open;state.screen='equipes';save();render();
 });
 if(draft)bindDraft();
}
function draftForm(){
 const d=draft;
 const choices=(key,vals,fmt=v=>v)=>`<div class="choices">${vals.map(v=>
   `<button class="choice ${d[key]===v?'on':''}" data-draft="${key}" data-val="${v}">${fmt(v)}</button>`).join('')}</div>`;
 return`<section class="card"><h2>Nouveau tournoi</h2>
  <div class="field"><span>Catégorie</span>${choices('category',CATS)}</div>
  <div class="field"><span>Genre</span><div class="choices">
    ${[['H','Hommes'],['F','Dames'],['M','Mixte']].map(([v,l])=>
    `<button class="choice ${d.genre===v?'on':''}" data-draft="genre" data-val="${v}">${genrePastille(v,true)} ${l}</button>`).join('')}
  </div></div>
  <div class="field"><span>Club</span><div class="choices">
    ${CLUBS.map(c=>`<button class="choice ${d.clubId===c.id?'on':''}" data-draft="clubId" data-val="${c.id}">
      <img class="${c.id==='lesigny'?'':'sq'}" src="${c.logo}" alt="">${esc(c.name)}</button>`).join('')}
  </div></div>
  <div class="grid2">
    <div class="field"><span>Date</span><input type="date" id="dDate" value="${d.date}"></div>
    <div class="field"><span>Période</span>${choices('period',PERIODS)}</div>
  </div>
  <div class="field"><span>Pistes</span><div class="choices">
    ${[1,2,3,4,5,6,7,8].map(n=>`<button class="choice ${d.courts===n?'on':''}" data-draft="courts" data-val="${n}">${n}</button>`).join('')}
  </div></div>
  <div class="actions"><button class="btn" id="createBtn">Créer le tournoi</button>
  <button class="btn ghost" id="cancelDraft">Annuler</button></div></section>`;
}
function bindDraft(){
 document.querySelectorAll('[data-draft]').forEach(b=>b.onclick=()=>{
   draft[b.dataset.draft]=b.dataset.draft==='courts'?Number(b.dataset.val):b.dataset.val;render();
 });
 $('#dDate').oninput=e=>{draft.date=e.target.value};
 $('#cancelDraft').onclick=()=>{draft=null;render()};
 $('#createBtn').onclick=()=>{
   const d={...draft};draft=null;
   mutate(()=>{const t=newTournament(d);state.tournaments.push(t);
     state.currentId=t.id;state.screen='equipes'});
 };
}

/* ----- Équipes ----- */
function renderEquipesOld(t){
 const order=seeded(t);
 const tsOf=id=>order.findIndex(x=>x.id===id)+1;
 const player=(tm,key)=>{const p=tm[key];return`<div class="player">
   <button class="dot ${p.present?'present':''}" data-present="${tm.id}:${key}" title="Présent"></button>
   <span class="pname">${pname(p)}<button class="euro ${p.paid?'paid':''}" data-paid="${tm.id}:${key}" title="Paiement">€</button></span>
   <span></span><span class="rank">${p.rank||''}</span></div>`};
 let h=banner(t,'Équipes');
 h+=`<section class="card"><h2>Ajouter une équipe</h2>
  <form class="addform" id="addTeam">
   <label>Prénom<input name="f1" autocomplete="off" required></label>
   <label>Nom<input name="l1" autocomplete="off" required></label>
   <label>Classement<input name="r1" type="number" min="1" inputmode="numeric"></label>
   <label>Prénom<input name="f2" autocomplete="off" required></label>
   <label>Nom<input name="l2" autocomplete="off" required></label>
   <label>Classement<input name="r2" type="number" min="1" inputmode="numeric"></label>
   <button class="btn" type="submit">Ajouter</button>
  </form></section>`;
 if(!t.teams.length)h+=`<div class="empty">Aucune équipe pour l’instant.</div>`;
 for(const tm of order){
   const ts=tsOf(tm.id);
   h+=`<div class="team"><span class="ts ${ts<=8?'':'none'}">TS${ts}</span>
     ${player(tm,'p1')}${player(tm,'p2')}
     <button class="del" data-del="${tm.id}" title="Retirer l’équipe">×</button></div>`;
 }
 if(t.teams.length>=4)h+=`<div class="actions" style="margin-top:16px">
   <button class="btn navy" id="goPools">${t.pools?'Refaire les poules':'Constituer les poules'}</button></div>`;
 $('#main').innerHTML=h;
 $('#addTeam').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);
   mutate(()=>{t.teams.push({id:uid(),
     p1:{first:f.get('f1').trim(),last:f.get('l1').trim(),rank:Number(f.get('r1'))||null,present:false,paid:false},
     p2:{first:f.get('f2').trim(),last:f.get('l2').trim(),rank:Number(f.get('r2'))||null,present:false,paid:false}})});
   const first=$('#addTeam input[name=f1]');if(first)first.focus();
 };
 document.querySelectorAll('[data-present]').forEach(b=>b.onclick=()=>{
   const[id,key]=b.dataset.present.split(':');
   mutate(()=>{const p=teamById(t,id)[key];p.present=!p.present});
 });
 document.querySelectorAll('[data-paid]').forEach(b=>b.onclick=()=>{
   const[id,key]=b.dataset.paid.split(':');
   mutate(()=>{const p=teamById(t,id)[key];p.paid=!p.paid});
 });
 document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{
   if(!confirm('Retirer cette équipe ?'))return;
   mutate(()=>{t.teams=t.teams.filter(x=>x.id!==b.dataset.del);t.pools=null;t.bracket=null});
 });
 const gp=$('#goPools');if(gp)gp.onclick=()=>{
   if(t.pools&&!confirm('Refaire les poules efface les scores de poules et le tableau. Continuer ?'))return;
   mutate(()=>{t.pools=makePools(t);t.bracket=null;state.screen='poules'});
 };
}

/* ----- Matchs (affichage commun) ----- */
function matchHtml(t,m,tag,color){
 const A=teamById(t,m.a),B=teamById(t,m.b);
 const setBoxes=side=>m.sets.map(([x,y])=>{
   const v=side==='a'?x:y,other=side==='a'?y:x;
   return`<span class="setbox ${v>other?'won':''}">${v}</span>`}).join('');
 const line=(tm,side)=>{
   const isW=m.winner&&((side==='a'&&m.winner===m.a)||(side==='b'&&m.winner===m.b));
   const isL=m.winner&&!isW;
   const dots=tm?[tm.p1,tm.p2].map(p=>p.present?'<span class="dot present" style="display:inline-block"></span>':'').join(' '):'';
   return`<div class="mteam ${isW?'winner':isL?'loser':''}">
     <span>${dots}</span><span class="names">${tm?teamNames(tm):'<span class="sep">À déterminer</span>'}</span>
     <span class="sets">${m.wo&&isW?'<span class="wo">WO</span>':setBoxes(side)}</span></div>`};
 return`<div class="match ${m.winner?'done':''}">
  <div class="mhead"><span class="mtag" style="background:${color}">${tag}</span>
   <span class="mfmt">${m.format}</span><span class="sp"></span>
   ${A&&B?(m.winner?`<button class="correct" data-score="${m.id}">Corriger le score</button>`
                    :`<button class="scorebtn" data-score="${m.id}">Score</button>`):''}
  </div>${line(A,'a')}${line(B,'b')}</div>`;
}
function findMatch(t,id){
 if(t.pools){const m=t.pools.matches.find(x=>x.id===id);if(m)return m}
 if(t.bracket)for(const r of t.bracket.rounds){const m=r.find(x=>x.id===id);if(m)return m}
 return null;
}
function bindScores(t){
 document.querySelectorAll('[data-score]').forEach(b=>b.onclick=()=>{
   const m=findMatch(t,b.dataset.score);if(m)openScore(t,m);
 });
}

/* ----- Poules ----- */
function renderPoulesOld(t){
 let h=banner(t,'Poules');
 if(!t.pools){
   h+=`<div class="empty">Les poules ne sont pas constituées.</div>
     <div class="actions" style="justify-content:center">
     <button class="btn navy" id="makePools" ${t.teams.length>=4?'':'disabled'}>Constituer les poules</button></div>`;
   $('#main').innerHTML=h;
   const b=$('#makePools');if(b)b.onclick=()=>mutate(()=>{t.pools=makePools(t);t.bracket=null});
   return;
 }
 t.pools.groups.forEach((g,gi)=>{
   const color=POOL_COLORS[gi%POOL_COLORS.length];
   const letter=String.fromCharCode(65+gi);
   const stands=poolStandings(t,gi);
   const allDone=t.pools.matches.filter(m=>m.pool===gi).every(m=>m.winner);
   h+=`<section class="card"><div class="poolhead">
     <span class="poolletter" style="background:${color}">${letter}</span><h2 style="margin:0">Poule ${letter}</h2></div>
     <table class="stand"><thead><tr><th></th><th>Équipe</th><th class="num">J</th><th class="num">V</th>
     <th class="num">D</th><th class="num">Sets</th><th class="num">Jeux</th><th class="num">Pts</th><th></th></tr></thead><tbody>`;
   stands.forEach((r,i)=>{
     const tm=teamById(t,r.id);
     const bg=i===0?color:i===1?color+'99':'#c8d8e4';
     h+=`<tr><td><span class="pos" style="background:${bg}">${i+1}</span></td>
       <td>${teamNames(tm)}</td><td class="num">${r.j}</td><td class="num">${r.v}</td><td class="num">${r.d}</td>
       <td class="num">${r.setsW-r.setsL>0?'+':''}${r.setsW-r.setsL}</td>
       <td class="num">${r.gamesW-r.gamesL>0?'+':''}${r.gamesW-r.gamesL}</td>
       <td class="num"><span class="pts">${r.pts}</span></td>
       <td>${allDone&&i<2?'<span class="qual">✓ Qualifié</span>':''}</td></tr>`;
   });
   h+=`</tbody></table>`;
   for(const m of t.pools.matches.filter(m=>m.pool===gi))
     h+=matchHtml(t,m,'M'+m.num,color);
   h+=`</section>`;
 });
 const poolsDone=t.pools.matches.every(m=>m.winner);
 h+=`<div class="actions"><button class="btn navy" id="goBracket">
   ${t.bracket?'Refaire le tableau final':'Tableau final'}${poolsDone?'':' (poules non terminées)'}</button></div>`;
 $('#main').innerHTML=h;bindScores(t);
 $('#goBracket').onclick=()=>{
   if(!poolsDone&&!confirm('Les poules ne sont pas terminées. Créer quand même le tableau avec le classement actuel ?'))return;
   if(t.bracket&&!confirm('Refaire le tableau efface ses scores. Continuer ?'))return;
   mutate(()=>{t.bracket=makeBracket(t);state.screen='tableau'});
 };
}

/* ----- Tableau final ----- */
function renderTableauOld(t){
 let h=banner(t,'Tableau final');
 if(!t.bracket){
   h+=`<div class="empty">Le tableau n’est pas créé.</div>
     <div class="actions" style="justify-content:center">
     <button class="btn navy" id="makeBracket" ${t.teams.length>=2?'':'disabled'}>Créer le tableau final</button></div>`;
   $('#main').innerHTML=h;
   const b=$('#makeBracket');if(b)b.onclick=()=>mutate(()=>{t.bracket=makeBracket(t)});
   return;
 }
 refreshBracket(t);
 h+=`<div class="rounds">`;
 t.bracket.rounds.forEach((round,ri)=>{
   h+=`<div class="round"><h3>${ROUND_NAMES[round.length]||'Tour '+(ri+1)}</h3>`;
   round.forEach(m=>{h+=matchHtml(t,m,'M'+m.num,'#0a2540')});
   h+=`</div>`;
 });
 h+=`</div>`;
 $('#main').innerHTML=h;bindScores(t);
}

/* ----- Classement final ----- */
function renderClassement(t){
 let h=banner(t,'Classement final');
 const ranking=finalRanking(t);
 if(!ranking.length)h+=`<div class="empty">Aucune équipe.</div>`;
 ranking.forEach((r,i)=>{
   const tm=teamById(t,r.id);
   h+=`<div class="crow ${i===0&&r.stage==='Vainqueur'?'first':''}">
     <span class="place">${i+1}</span><span>${teamNames(tm)}</span>
     <span class="stage">${esc(r.stage)}</span></div>`;
 });
 $('#main').innerHTML=h;
}

/* ----- Sauvegarde ----- */
function renderSave(){
 $('#main').innerHTML=`<div class="banner"><h1>Sauvegarde</h1></div>
 <section class="card"><p class="hint" id="storageInfo">Vérification…</p>
  <div class="actions">
   <button class="btn" id="exportBtn">Exporter dans un fichier</button>
   <label class="btn ghost" style="display:inline-flex;align-items:center">Importer un fichier
     <input id="importFile" type="file" accept="application/json,.json" hidden></label>
   <button class="btn ghost" id="snapshotBtn">Garder une copie datée</button>
  </div>
  <h2 style="margin-top:22px">Copies datées</h2><div id="history"></div>
 </section>`;
 $('#snapshotBtn').onclick=async()=>{await snapshot('Copie manuelle');renderSave()};
 $('#exportBtn').onclick=async()=>{
   await snapshot('Avant export');
   const blob=new Blob([JSON.stringify({app:'Padel+',version:2,exportedAt:new Date().toISOString(),data:state},null,2)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);
   a.download='padel-plus-sauvegarde.json';a.click();URL.revokeObjectURL(a.href);renderSave();
 };
 $('#importFile').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   try{const parsed=JSON.parse(await file.text());if(!parsed.data)throw Error('format');
     await snapshot('Avant import');
     mutate(()=>{state={...state,...parsed.data}});
     alert('Sauvegarde importée.');
   }catch(err){alert('Ce fichier ne peut pas être importé.')}
   e.target.value='';
 };
 (async()=>{
   let persisted='non demandée';
   if(navigator.storage?.persist)persisted=await navigator.storage.persist()?'accordée':'refusée par le navigateur';
   const el=$('#storageInfo');if(el)el.textContent=
     `Sauvegarde immédiate sur l’appareil à chaque action. Protection prioritaire de la mémoire : ${persisted}. ${navigator.onLine?'Réseau présent.':'Sans réseau : saisie possible, tout est gardé sur l’appareil.'}`;
   const box=$('#history');if(!box)return;
   if(!db){box.innerHTML='<p class="hint">Historique indisponible.</p>';return}
   const all=(await tx('copies','readonly',s=>s.getAll())).sort((a,b)=>b.at.localeCompare(a.at));
   box.innerHTML=all.length?'':'<p class="hint">Aucune copie pour l’instant.</p>';
   for(const c of all){
     const d=document.createElement('div');d.className='copy';
     d.innerHTML=`<time>${new Date(c.at).toLocaleString('fr-FR')}</time><span>${esc(c.label)}</span>`;
     const b=document.createElement('button');b.className='btn ghost';b.textContent='Restaurer';
     b.onclick=async()=>{await snapshot('Avant restauration');
       mutate(()=>{state=structuredClone(c.data)})};
     d.append(b);box.append(d);
   }
 })();
}

/* ---------- Saisie du score ---------- */
function openScore(t,m){
 const A=teamById(t,m.a),B=teamById(t,m.b);
 if(!A||!B)return;
 let format=m.format,sets=[],step='format';
 const modal=$('#modal');
 const close=()=>{modal.hidden=true;modal.innerHTML=''};
 const finish=(finalSets,winner,wo)=>{
   close();
   mutate(()=>{m.format=format;m.sets=finalSets;m.winner=winner;m.wo=!!wo;refreshBracket(t)});
 };
 const setsWon=side=>sets.filter(([x,y])=>side==='a'?x>y:y>x).length;
 const needed=()=>FORMATS[format].sets.length===1?1:2;
 function draw(){
   let h=`<div class="sheet"><h2>Score</h2>`;
   if(step==='format'){
     h+=`<div class="field"><span>Format du match</span><div class="choices">
       ${Object.keys(FORMATS).map(f=>`<button class="choice ${format===f?'on':''}" data-fmt="${f}">${FORMATS[f].label}</button>`).join('')}
       </div></div>
       <div class="row"><button class="btn" id="startScore">Saisir le score</button>
       <button class="btn ghost" id="woBtn">WO</button>
       <button class="btn ghost" id="closeBtn">Fermer</button></div>`;
   }else{
     const idx=sets.length,target=FORMATS[format].sets[idx];
     h+=`<div class="setline">${sets.map(([x,y])=>`<span class="setbox ${x>y?'won':''}">${x}</span>–<span class="setbox ${y>x?'won':''}">${y}</span>`).join(' ')}
       <span>${target==='STB'?'Super tie-break : qui le gagne ?':'Set '+(idx+1)+' : qui le gagne ?'}</span></div>
       <div class="winnerpick">
         <button class="wpick" data-win="a">${teamNames(A)}</button>
         <button class="wpick" data-win="b">${teamNames(B)}</button>
       </div>
       <div id="loserScores"></div>
       <div class="row"><button class="btn ghost" id="backFmt">Changer le format</button>
       <button class="btn ghost" id="closeBtn">Fermer</button></div>`;
   }
   h+=`</div>`;modal.innerHTML=h;modal.hidden=false;
   modal.querySelectorAll('[data-fmt]').forEach(b=>b.onclick=()=>{format=b.dataset.fmt;draw()});
   const cb=$('#closeBtn');if(cb)cb.onclick=close;
   const sb=$('#startScore');if(sb)sb.onclick=()=>{sets=[];step='set';draw()};
   const bf=$('#backFmt');if(bf)bf.onclick=()=>{step='format';draw()};
   const wo=$('#woBtn');if(wo)wo.onclick=()=>{
     modal.innerHTML=`<div class="sheet"><h2>WO : qui gagne ?</h2><div class="winnerpick">
       <button class="wpick" data-wo="a">${teamNames(A)}</button>
       <button class="wpick" data-wo="b">${teamNames(B)}</button></div>
       <div class="row"><button class="btn ghost" id="closeBtn2">Fermer</button></div></div>`;
     $('#closeBtn2').onclick=close;
     modal.querySelectorAll('[data-wo]').forEach(b=>b.onclick=()=>{
       const side=b.dataset.wo;
       finish([[side==='a'?9:0,side==='a'?0:9]],side==='a'?m.a:m.b,true);
     });
   };
   modal.querySelectorAll('[data-win]').forEach(b=>b.onclick=()=>{
     modal.querySelectorAll('[data-win]').forEach(x=>x.classList.toggle('on',x===b));
     const side=b.dataset.win,target=FORMATS[format].sets[sets.length];
     const winScore=target==='STB'?10:target;
     const maxLoser=target==='STB'?9:target-1;
     let opts='';
     for(let l=0;l<=maxLoser;l++)opts+=`<button class="scorepick" data-loser="${l}">${winScore}–${l}</button>`;
     if(target!=='STB')opts+=`<button class="scorepick" data-loser="${target-1}" data-tb="1">${target}–${target-1} TB</button>`;
     else opts+=`<button class="scorepick" data-loser="9" data-win2="11">11–9</button><button class="scorepick" data-loser="10" data-win2="12">12–10</button>`;
     $('#loserScores').innerHTML=`<div class="field"><span>Score du set</span><div class="scoregrid">${opts}</div></div>`;
     modal.querySelectorAll('[data-loser]').forEach(sb2=>sb2.onclick=()=>{
       const loser=Number(sb2.dataset.loser),win=Number(sb2.dataset.win2||winScore);
       sets.push(side==='a'?[win,loser]:[loser,win]);
       if(setsWon('a')>=needed()||setsWon('b')>=needed()){
         finish(sets,setsWon('a')>setsWon('b')?m.a:m.b,false);
       }else draw();
     });
   });
 }
 modal.onclick=e=>{if(e.target===modal)close()};
 draw();
}


/* ===== Maquette complète : tous les écrans, vraies données ===== */
function extras(){
 state.ui=state.ui||{open:{tournois:true,plus:false,params:false},tab:'avenir'};
 state.settings=state.settings||{theme:'clair',tvRotate:15,joueur:true,whatsapp:'',nom:'Yann Hervé',email:'',tel:''};
 state.payments=state.payments||[]; /* versements partiels indemnités */
 state.indem=state.indem||{}; /* statut par tournoi */
 state.comm=state.comm||{sujet:'',message:''};
 state.calMonth=state.calMonth||new Date().toISOString().slice(0,7);
 for(const t of state.tournaments){t.conv=t.conv||{};t.notes=t.notes||{};t.poolClassement=t.poolClassement||'non';
  for(const tm of t.teams)for(const k of['p1','p2']){const p=tm[k];p.phone=p.phone||'';p.email=p.email||'';p.age=p.age||'';p.licence=p.licence||'';p.amount=p.amount??25;p.method=p.method||'';p.convoque=!!p.convoque;p.confirme=p.confirme||''}}
}
const CLUB_RULES={carre:{parJoueur:6,tube:3,marque:'SIUX Neo',horsBilan:true},aldea:{parJoueur:7,tube:5,marque:'BABOLAT Court',horsBilan:true},
 ozoir:{parJoueur:6,tube:5,marque:'HEAD Pro',horsBilan:true},coquelicot:{parJoueur:6,tube:5,marque:'WILSON X3',horsBilan:false},
 lesigny:{parJoueur:null,tube:5,marque:'TECNIFIBRE Padel Tour',horsBilan:false}};
const HOMOLOGATION={P25:32,P50:37,P100:42,P250:52,P500:62};
const eur=n=>(Math.round(n*100)/100).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const allMatches=t=>[...(t.pools?t.pools.matches:[]),...(t.bracket?t.bracket.rounds.flat():[])];
const ballsCount=t=>allMatches(t).filter(m=>m.balls).length;
function bilan(t){
 const players=t.teams.flatMap(tm=>[tm.p1,tm.p2]);
 const encaisse=players.filter(p=>p.paid).reduce((s,p)=>s+(Number(p.amount)||0),0);
 const parMode={};players.filter(p=>p.paid).forEach(p=>{const k=p.method||'Non précisé';parMode[k]=(parMode[k]||0)+Number(p.amount||0)});
 const rule=CLUB_RULES[t.clubId]||{tube:5};
 const homologation=HOMOLOGATION[t.category]||42;
 const balles=ballsCount(t)*rule.tube;
 const padelMatch=t.clubId==='lesigny'?(t.padelMatch??0):0;
 const reste=encaisse-homologation-balles-padelMatch;
 const indemnite=t.clubId==='lesigny'?Math.max(0,reste/2):players.length*(rule.parJoueur||6);
 return{players:players.length,encaisse,parMode,homologation,balles,padelMatch,reste,indemnite,resteClub:reste-indemnite};
}
function go(screen){extras();state.screen=screen;draft=null;save();render()}
function renderMenu(){
 extras();const t=cur(),s=state.screen,ui=state.ui;
 document.body.classList.toggle('dark',state.settings.theme==='sombre'||(state.settings.theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches));
 const nav=(screen,label,cls='')=>`<button class="nav ${cls} ${s===screen?'active':''}" data-nav="${screen}">${label}</button>`;
 const fold=(key,label,screen)=>`<div class="navrow"><button class="nav ${s===screen?'active':''}" data-nav="${screen}">${label}</button>
   <button class="chev" data-fold="${key}" aria-label="Plier ou déplier">${ui.open[key]?'▾':'▸'}</button></div>`;
 let h=`<img class="logo" src="icon.svg" alt="Padel+">`;
 h+=nav('clubs','Mes clubs');
 h+=fold('tournois','Tournois','tournois');
 if(ui.open.tournois)h+=`<div class="submenu">${t?'':nav('calendrier','Calendrier')}${nav('tournois','Mes tournois')}
   <button class="nav" id="menuNew">Nouveau tournoi</button></div>`;
 if(t){const c=club(t.clubId);
  h+=`<div class="selblock"><div class="lbl">Tournoi sélectionné <button class="desel" id="deselBtn" title="Désélectionner">×</button></div>
   <img class="${t.clubId==='lesigny'?'':'sq'}" src="${c.logo}" alt="${esc(c.name)}">
   <div class="cat">${t.category} ${genrePastille(t.genre)}</div>
   <div class="date">${fmtDate(t.date)}${t.period?' · '+esc(t.period):''}</div></div>
   ${nav('equipes','Équipes','sub')}${nav('poules','Poules','sub')}${nav('tableau','Tableau final','sub')}
   ${nav('planning','Planning','sub')}${nav('classement','Classement final','sub')}${nav('convocation','Convocation','sub')}`;
 }
 h+=nav('communication','Communication')+nav('indemnites','Mes indemnités');
 h+=fold('plus','Plus','plus');
 if(ui.open.plus)h+=`<div class="submenu">${nav('statistiques','Statistiques')}
   <a class="nav" href="https://moja.fft.fr" target="_blank" rel="noopener">Moja ↗</a>
   ${nav('reglement','Règlement FFT')}${nav('aide','Aide formule')}
   ${nav('inscriptions','Inscriptions en ligne')}${nav('gestion','Gestion du club')}</div>`;
 h+=nav('vuetv','Vue TV');
 h+=fold('params','Paramètres','parametres');
 if(ui.open.params)h+=`<div class="submenu">${nav('parametres','Paramètres')}${nav('sauvegarde','Mes sauvegardes')}</div>`;
 $('#menu').innerHTML=h;
 document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>go(b.dataset.nav));
 document.querySelectorAll('[data-fold]').forEach(b=>b.onclick=()=>{ui.open[b.dataset.fold]=!ui.open[b.dataset.fold];save();render()});
 const ds=$('#deselBtn');if(ds)ds.onclick=()=>{state.currentId=null;go('calendrier')};
 const mn=$('#menuNew');if(mn)mn.onclick=()=>{state.screen='tournois';draft={category:'P250',genre:'H',clubId:'carre',date:new Date().toISOString().slice(0,10),period:'Journée',courts:4};save();render()};
}
function pageTitle(title,right=''){return`<div class="banner"><h1>${title}</h1><div class="right">${right}</div></div>`}
function renderMain(){
 extras();const t=cur(),s=state.screen;
 if(s==='clubs')return renderClubs();
 if(s==='calendrier')return renderCalendrier();
 if(s==='tournois')return renderTournois();
 if(s==='communication')return renderCommunication();
 if(s==='indemnites')return renderIndemnites();
 if(s==='plus')return renderPlus();
 if(s==='statistiques')return renderStats();
 if(s==='reglement')return renderReglement();
 if(s==='aide')return renderAide();
 if(s==='inscriptions')return renderInscriptions();
 if(s==='gestion')return renderGestion();
 if(s==='vuetv')return renderVueTV();
 if(s==='parametres')return renderParametres();
 if(s==='sauvegarde')return renderSave();
 if(!t)return renderTournois();
 if(s==='equipes')return renderEquipes(t);
 if(s==='poules')return renderPoules(t);
 if(s==='tableau')return renderTableau(t);
 if(s==='planning')return renderPlanning(t);
 if(s==='classement')return renderClassement(t);
 if(s==='convocation')return renderConvocation(t);
 return renderClubs();
}
/* ----- Mes clubs ----- */
function renderClubs(){
 let h=pageTitle('Mes clubs');
 for(const c of CLUBS){
  const list=state.tournaments.filter(t=>t.clubId===c.id).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
  h+=`<section class="card clubcard"><div class="clubhead">
    <img class="${c.id==='lesigny'?'round big':'sq'}" src="${c.logo}" alt="${esc(c.name)}"><h2>${esc(c.name)}</h2>
    <span class="sp"></span><button class="btn ghost" data-newclub="${c.id}">Nouveau tournoi</button></div>`;
  if(!list.length)h+=`<div class="hint">Aucun tournoi.</div>`;
  for(const t of list)h+=`<button class="trow" data-open="${t.id}">
    <img class="${t.clubId==='lesigny'?'':'sq'}" src="${c.logo}" alt="">
    <span class="cat">${t.category}</span>${genrePastille(t.genre)}
    <span class="when">${fmtDate(t.date)||'Date à fixer'}</span><span class="per">${esc(t.period||'')}</span>
    <span class="nb">${t.teams.length} équipe${t.teams.length>1?'s':''}</span></button>`;
  h+=`</section>`;
 }
 $('#main').innerHTML=h;
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{state.currentId=b.dataset.open;go('equipes')});
 document.querySelectorAll('[data-newclub]').forEach(b=>b.onclick=()=>{state.screen='tournois';
  draft={category:'P250',genre:'H',clubId:b.dataset.newclub,date:new Date().toISOString().slice(0,10),period:'Journée',courts:4};save();render()});
}
/* ----- Calendrier ----- */
function renderCalendrier(){
 const[y,m]=state.calMonth.split('-').map(Number);
 const first=new Date(y,m-1,1),start=(first.getDay()+6)%7,days=new Date(y,m,0).getDate();
 const monthName=first.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
 let h=pageTitle('Calendrier',`<div class="choices">
   ${['clair','sombre','auto'].map(v=>`<button class="choice ${state.settings.theme===v?'on':''}" data-theme="${v}">${v[0].toUpperCase()+v.slice(1)}</button>`).join('')}</div>`);
 h+=`<section class="card"><div class="calhead"><button class="pill" id="calPrev">‹</button>
   <h2>${monthName.charAt(0).toUpperCase()+monthName.slice(1)}</h2><button class="pill" id="calNext">›</button></div>
   <div class="calgrid">${['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(d=>`<div class="caldow">${d}</div>`).join('')}`;
 for(let i=0;i<start;i++)h+=`<div class="calday empty-day"></div>`;
 for(let d=1;d<=days;d++){
  const iso=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const list=state.tournaments.filter(t=>t.date===iso);
  h+=`<div class="calday ${list.length>1?'split':''}" data-day="${iso}"><span class="calnum">${d}</span>
    ${list.map(t=>{const c=club(t.clubId);return`<button class="calchip" data-open="${t.id}">
      <img class="${t.clubId==='lesigny'?'':'sq'}" src="${c.logo}" alt="">${t.category}${genrePastille(t.genre,true)}
      <small>${esc(t.period||'')}</small></button>`}).join('')}</div>`;
 }
 h+=`</div></section>`;
 $('#main').innerHTML=h;
 const shift=n=>{const d=new Date(y,m-1+n,1);state.calMonth=d.toISOString().slice(0,7);save();render()};
 $('#calPrev').onclick=()=>shift(-1);$('#calNext').onclick=()=>shift(1);
 document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>mutate(()=>state.settings.theme=b.dataset.theme));
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=e=>{e.stopPropagation();state.currentId=b.dataset.open;go('equipes')});
 document.querySelectorAll('[data-day]').forEach(el=>el.onclick=()=>{
  state.screen='tournois';draft={category:'P250',genre:'H',clubId:'carre',date:el.dataset.day,period:'Journée',courts:4};save();render()});
}
/* ----- Tournois : À venir / Terminés ----- */
function renderTournois(){
 renderTournoisOld();
 const today=new Date().toISOString().slice(0,10),tab=state.ui.tab||'avenir';
 const bannerEl=$('#main .banner .right');
 if(bannerEl)bannerEl.insertAdjacentHTML('beforebegin',`<div class="choices" style="margin-right:10px">
   <button class="choice ${tab==='avenir'?'on':''}" data-tab="avenir">À venir</button>
   <button class="choice ${tab==='termines'?'on':''}" data-tab="termines">Terminés</button></div>`);
 document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{state.ui.tab=b.dataset.tab;save();render()});
 document.querySelectorAll('[data-open]').forEach(b=>{
  const t=state.tournaments.find(x=>x.id===b.dataset.open);
  const done=t&&(t.date<today||(t.bracket&&t.bracket.rounds.at(-1)[0].winner));
  b.style.display=(tab==='termines'?done:!done)?'':'none';
 });
}
/* ----- Équipes : actions + fiche joueur ----- */
function renderEquipes(t){
 renderEquipesOld(t);
 const main=$('#main');
 main.querySelector('.banner')?.insertAdjacentHTML('afterend',`<div class="actionsbar">
  <details class="actionsmenu"><summary class="btn navy">⚡ Actions</summary><div class="actionslist">
   <button data-act="present">Tout le monde présent</button>
   <button data-act="convoque">Tout le monde convoqué</button>
   <button data-act="paye">Paiement rapide : tout payé</button>
   <button data-act="effacer">Effacer toutes les équipes</button>
  </div></details>
  <button class="btn ghost" id="paramsTournoi">Paramètres du tournoi</button></div>`);
 document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>{
  const a=b.dataset.act;
  if(a==='effacer'&&!confirm('Effacer toutes les équipes ?'))return;
  mutate(()=>{if(a==='effacer'){t.teams=[];t.pools=null;t.bracket=null}
   else for(const tm of t.teams)for(const k of['p1','p2']){
    if(a==='present')tm[k].present=true;if(a==='convoque')tm[k].convoque=true;if(a==='paye')tm[k].paid=true}});
 });
 $('#paramsTournoi').onclick=()=>openParamsTournoi(t);
 /* fiche joueur : clic sur le nom */
 const order=seeded(t);
 document.querySelectorAll('.team').forEach((row,i)=>{
  const tm=order[i];if(!tm)return;
  row.querySelectorAll('.pname').forEach((el,j)=>{
   el.style.cursor='pointer';el.title='Fiche joueur';
   el.onclick=e=>{if(e.target.closest('.euro'))return;openPlayer(t,tm,j===0?'p1':'p2')};
  });
 });
}
function openParamsTournoi(t){
 const modal=$('#modal');
 modal.innerHTML=`<div class="sheet"><h2>Paramètres du tournoi</h2>
  <div class="grid2">
   <div class="field"><span>Catégorie</span><div class="choices">${CATS.map(c=>`<button class="choice ${t.category===c?'on':''}" data-p="category" data-v="${c}">${c}</button>`).join('')}</div></div>
   <div class="field"><span>Pistes</span><div class="choices">${[1,2,3,4,5,6,7,8].map(n=>`<button class="choice ${t.courts===n?'on':''}" data-p="courts" data-v="${n}">${n}</button>`).join('')}</div></div>
   <div class="field"><span>Date</span><input type="date" id="ptDate" value="${t.date||''}"></div>
   <div class="field"><span>Période</span><div class="choices">${PERIODS.map(p=>`<button class="choice ${t.period===p?'on':''}" data-p="period" data-v="${p}">${p}</button>`).join('')}</div></div>
  </div>
  <div class="field"><span>Matchs de classement des poules</span><div class="choices">
   <button class="choice ${t.poolClassement==='oui'?'on':''}" data-p="poolClassement" data-v="oui">Oui</button>
   <button class="choice ${t.poolClassement!=='oui'?'on':''}" data-p="poolClassement" data-v="non">Non</button></div></div>
  <div class="row"><button class="btn" id="ptClose">Fermer</button></div></div>`;
 modal.hidden=false;
 modal.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{mutate(()=>{t[b.dataset.p]=b.dataset.p==='courts'?Number(b.dataset.v):b.dataset.v});openParamsTournoi(t)});
 $('#ptDate').oninput=e=>mutate(()=>t.date=e.target.value);
 $('#ptClose').onclick=()=>{modal.hidden=true;modal.innerHTML=''};
 modal.onclick=e=>{if(e.target===modal){modal.hidden=true;modal.innerHTML=''}};
}
function openPlayer(t,tm,key){
 const p=tm[key],other=tm[key==='p1'?'p2':'p1'],modal=$('#modal');
 const tel=(p.phone||'').replace(/\s/g,'');
 modal.innerHTML=`<div class="sheet wide"><h2>${pname(p)}</h2>
  <div class="grid2">
   <label>Téléphone<input id="plPhone" value="${esc(p.phone)}" inputmode="tel"></label>
   <label>E-mail<input id="plEmail" value="${esc(p.email)}" inputmode="email"></label>
   <label>Âge<input id="plAge" type="number" value="${esc(p.age)}"></label>
   <label>Classement<input id="plRank" type="number" value="${p.rank||''}"></label>
   <label>Licence<input id="plLic" value="${esc(p.licence)}"></label>
   <label>Prénom<input id="plFirst" value="${esc(p.first)}"></label>
   <label>Nom<input id="plLast" value="${esc(p.last)}"></label>
  </div>
  <div class="field" style="margin-top:14px"><span>Contact</span><div class="actions">
   <a class="btn" href="sms:${tel},${(other.phone||'').replace(/\s/g,'')}">SMS à l’équipe</a>
   <a class="btn ghost" href="sms:${tel}">SMS</a>
   <a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/${tel.replace('+','')}">WhatsApp</a>
   <a class="btn ghost" href="mailto:${esc(p.email)}">E-mail</a>
   <button class="btn ghost" id="copyTel">Copier le téléphone</button>
   <button class="btn ghost" id="copyMail">Copier l’e-mail</button></div></div>
  <div class="field"><span>Paiement</span><div class="choices">
   ${['Espèces','Carte','En ligne'].map(m=>`<button class="choice ${p.method===m?'on':''}" data-method="${m}">${m}</button>`).join('')}
   ${[20,25,40,45,50].map(n=>`<button class="choice ${Number(p.amount)===n?'on':''}" data-amount="${n}">${n} €</button>`).join('')}
   <button class="choice ${p.paid?'on':''}" id="plPaid">${p.paid?'Payé ✓':'À payer'}</button>
   <button class="choice" id="plPaidBoth">Payé pour les 2</button></div></div>
  <p class="hint">Convoqué : ${p.convoque?'oui':'non'} · Confirmé : ${p.confirme?new Date(p.confirme).toLocaleString('fr-FR'):'en attente'}</p>
  <div class="row"><button class="btn" id="plSave">Fermer</button>
   <button class="btn ghost" id="plConfirm">Marquer confirmé</button>
   <button class="btn danger" id="plReplace">Remplacer ce joueur</button></div></div>`;
 modal.hidden=false;
 const saveFields=()=>{p.phone=$('#plPhone').value.trim();p.email=$('#plEmail').value.trim();
  p.age=$('#plAge').value;p.rank=Number($('#plRank').value)||null;p.licence=$('#plLic').value.trim();
  p.first=$('#plFirst').value.trim()||p.first;p.last=$('#plLast').value.trim()||p.last};
 modal.querySelectorAll('[data-method]').forEach(b=>b.onclick=()=>{saveFields();mutate(()=>{p.method=b.dataset.method;p.paid=true});openPlayer(t,tm,key)});
 modal.querySelectorAll('[data-amount]').forEach(b=>b.onclick=()=>{saveFields();mutate(()=>p.amount=Number(b.dataset.amount));openPlayer(t,tm,key)});
 $('#plPaid').onclick=()=>{saveFields();mutate(()=>p.paid=!p.paid);openPlayer(t,tm,key)};
 $('#plPaidBoth').onclick=()=>{saveFields();mutate(()=>{p.paid=true;other.paid=true});openPlayer(t,tm,key)};
 $('#plConfirm').onclick=()=>{saveFields();mutate(()=>{p.convoque=true;p.confirme=new Date().toISOString()});openPlayer(t,tm,key)};
 $('#copyTel').onclick=()=>navigator.clipboard?.writeText(p.phone);
 $('#copyMail').onclick=()=>navigator.clipboard?.writeText(p.email);
 $('#plReplace').onclick=()=>{const f=prompt('Prénom du remplaçant');if(!f)return;
  const l=prompt('Nom du remplaçant');if(!l)return;
  mutate(()=>{tm[key]={first:f,last:l,rank:null,present:false,paid:false,phone:'',email:'',age:'',licence:'',amount:25,method:'',convoque:false,confirme:''}});
  modal.hidden=true;modal.innerHTML=''};
 $('#plSave').onclick=()=>{mutate(saveFields);modal.hidden=true;modal.innerHTML=''};
 modal.onclick=e=>{if(e.target===modal){mutate(saveFields);modal.hidden=true;modal.innerHTML=''}};
}
/* ----- Poules : TS + notes ----- */
function renderPoules(t){
 renderPoulesOld(t);
 if(!t.pools)return;
 const order=seeded(t);
 $('#main .banner')?.insertAdjacentHTML('afterend',`<section class="card"><h2>Têtes de série</h2>
  ${order.slice(0,8).map((tm,i)=>`<div class="crow"><span class="place">TS${i+1}</span>
   <span>${teamNames(tm)}</span><span class="stage">${teamRank(tm)}</span></div>`).join('')}</section>`);
 document.querySelectorAll('table.stand tbody tr').forEach(tr=>{
  const name=tr.children[1]?.textContent||'';
  const tm=t.teams.find(x=>name.includes((x.p1.last||'').toUpperCase()));
  if(!tm)return;
  const td=document.createElement('td');
  td.innerHTML=`<button class="correct" data-note="${tm.id}">${esc(t.notes[tm.id]||'Note')}</button>`;
  tr.append(td);
 });
 document.querySelectorAll('[data-note]').forEach(b=>b.onclick=()=>{
  const v=prompt('Note équipe (ex. Joue en 2e rotation, Arrivée en retard)',t.notes[b.dataset.note]||'');
  if(v===null)return;mutate(()=>t.notes[b.dataset.note]=v.trim());
 });
}
/* ----- Tableau : tirage + échange ----- */
function renderTableau(t){
 renderTableauOld(t);
 const main=$('#main');
 if(!t.bracket){
  main.insertAdjacentHTML('beforeend',`<section class="card"><h2>Tirage au sort</h2>
   <div class="choices"><button class="choice ${state.ui.anim!=='sphere'?'on':''}" data-anim="vase">Animation 1 · Le vase</button>
   <button class="choice ${state.ui.anim==='sphere'?'on':''}" data-anim="sphere">Animation 2 · La sphère</button></div>
   <div class="actions" style="margin-top:14px"><button class="btn" id="drawBtn" ${t.teams.length>=2?'':'disabled'}>Lancer le tirage</button></div></section>`);
  document.querySelectorAll('[data-anim]').forEach(b=>b.onclick=()=>{state.ui.anim=b.dataset.anim;save();render()});
  const db=$('#drawBtn');if(db)db.onclick=()=>openDraw(t);
  return;
 }
 const first=t.bracket.rounds[0];
 main.insertAdjacentHTML('beforeend',`<section class="card"><h2>Échanger deux équipes</h2>
  <div class="grid2"><select id="swapA">${first.flatMap((m,i)=>['a','b'].map(s=>`<option value="${i}:${s}">${teamById(t,m[s])?teamNames(teamById(t,m[s])).replace(/<[^>]+>/g,''):'—'}</option>`)).join('')}</select>
  <select id="swapB">${first.flatMap((m,i)=>['a','b'].map(s=>`<option value="${i}:${s}">${teamById(t,m[s])?teamNames(teamById(t,m[s])).replace(/<[^>]+>/g,''):'—'}</option>`)).join('')}</select></div>
  <div class="actions" style="margin-top:12px"><button class="btn ghost" id="swapBtn">Échanger</button></div></section>`);
 $('#swapBtn').onclick=()=>{const[i1,s1]=$('#swapA').value.split(':'),[i2,s2]=$('#swapB').value.split(':');
  if(!confirm('Échanger ces deux équipes dans le tableau ?'))return;
  mutate(()=>{const m1=first[i1],m2=first[i2];[m1[s1],m2[s2]]=[m2[s2],m1[s1]];
   m1.winner=null;m1.sets=[];m2.winner=null;m2.sets=[];refreshBracket(t)})};
}
function openDraw(t){
 const modal=$('#modal'),q=qualifiers(t).map(id=>teamById(t,id)).filter(Boolean);
 const anim=state.ui.anim==='sphere'?'sphere':'vase';
 modal.innerHTML=`<div class="sheet drawsheet"><h2>${anim==='vase'?'Le vase':'La sphère'}</h2>
  <div class="drawstage ${anim}">${q.map((tm,i)=>`<div class="drawball" style="animation-delay:${i*0.35}s">
    <span>${esc(cap(tm.p1.first))} ${esc((tm.p1.last||'').toUpperCase())}</span></div>`).join('')}</div>
  <div class="row"><button class="btn" id="drawValid">Valider le tirage</button>
   <button class="btn ghost" id="drawAgain">Revoir</button>
   <button class="btn ghost" id="drawClose">Passer</button></div></div>`;
 modal.hidden=false;
 $('#drawValid').onclick=()=>{modal.hidden=true;modal.innerHTML='';mutate(()=>{t.bracket=makeBracket(t);state.screen='tableau'})};
 $('#drawAgain').onclick=()=>openDraw(t);
 $('#drawClose').onclick=()=>{modal.hidden=true;modal.innerHTML=''};
}
/* ----- Planning ----- */
function renderPlanning(t){
 let h=banner(t,'Planning');
 const matches=allMatches(t);
 if(!matches.length)h+=`<div class="empty">Aucun match. Constitue les poules d’abord.</div>`;
 const byCourt={};
 matches.forEach((m,i)=>{const court=m.court||(i%Math.max(1,t.courts))+1;byCourt[court]=byCourt[court]||[];byCourt[court].push(m)});
 for(let c=1;c<=Math.max(1,t.courts);c++){
  h+=`<section class="card"><h2>Piste ${c}</h2>`;
  const list=byCourt[c]||[];
  if(!list.length)h+=`<div class="hint">Aucun match.</div>`;
  list.forEach((m,i)=>{
   const tag=m.stage==='poule'?`Poule ${String.fromCharCode(65+m.pool)} · M${m.num}`:`Tableau · M${m.num}`;
   const stateTxt=m.winner?'Terminé':m.launchedAt?'En cours':'À venir';
   h+=`<div class="planrow ${m.winner?'done':m.launchedAt?'live':''}">
     <span class="mtag" style="background:${m.winner?'#5b7a99':m.launchedAt?'#14d8b4':'#0a2540'}">${stateTxt}</span>
     <span>${i>0&&!list[i-1].winner?'suivi de · ':''}${tag}</span>
     <span class="names">${teamById(t,m.a)?teamNames(teamById(t,m.a)):'—'} <span class="sep">/</span> ${teamById(t,m.b)?teamNames(teamById(t,m.b)):'—'}</span>
     <span class="sets">${m.sets.map(([x,y])=>`<span class="setbox ${x>y?'won':''}">${x}</span><span class="setbox ${y>x?'won':''}">${y}</span>`).join('')}</span>
     <span class="planactions">
      ${!m.winner&&!m.launchedAt&&m.a&&m.b?`<button class="scorebtn" data-launch="${m.id}">Lancer</button>`:''}
      ${m.launchedAt&&!m.winner?`<button class="correct" data-reset="${m.id}">Réinitialiser</button>`:''}
      <button class="correct ${m.balls?'ballon':''}" data-balls="${m.id}" title="Balles neuves">●</button>
      ${m.a&&m.b?`<button class="correct" data-score="${m.id}">${m.winner?'Corriger':'Score'}</button>`:''}
     </span></div>`;
  });
  h+=`</section>`;
 }
 $('#main').innerHTML=h;bindScores(t);
 document.querySelectorAll('[data-launch]').forEach(b=>b.onclick=()=>{
  const m=findMatch(t,b.dataset.launch);
  const absent=[teamById(t,m.a),teamById(t,m.b)].flatMap(tm=>[tm.p1,tm.p2]).filter(p=>!p.present);
  if(absent.length&&!confirm('Pas encore présents : '+absent.map(p=>cap(p.first)+' '+(p.last||'').toUpperCase()).join(', ')+'. Marquer présents et lancer ?'))return;
  mutate(()=>{absent.forEach(p=>p.present=true);m.launchedAt=new Date().toISOString()});
 });
 document.querySelectorAll('[data-reset]').forEach(b=>b.onclick=()=>{
  if(!confirm('Réinitialiser ce match ?'))return;
  mutate(()=>{const m=findMatch(t,b.dataset.reset);m.launchedAt=null;m.sets=[];m.winner=null;m.wo=false;m.balls=false;refreshBracket(t)});
 });
 document.querySelectorAll('[data-balls]').forEach(b=>b.onclick=()=>mutate(()=>{const m=findMatch(t,b.dataset.balls);m.balls=!m.balls}));
}
/* ----- Convocation ----- */
function convGroups(t){
 if(t.pools)return t.pools.groups.map((g,gi)=>({key:'poule'+gi,label:'Poule '+String.fromCharCode(65+gi),teamIds:g}));
 return[{key:'tous',label:'Toutes les équipes',teamIds:t.teams.map(tm=>tm.id)}];
}
function renderConvocation(t){
 let h=banner(t,'Convocation');
 const groups=convGroups(t);
 for(const g of groups){
  const c=t.conv[g.key]=t.conv[g.key]||{time:'',sentAt:'',off:[]};
  const players=g.teamIds.flatMap(id=>{const tm=teamById(t,id);return tm?[{tm,k:'p1'},{tm,k:'p2'}]:[]});
  h+=`<section class="card convcard"><div class="convhead"><h2>${g.label}</h2>
    <span class="hint">${players.length} joueurs</span>
    <input type="time" data-convtime="${g.key}" value="${c.time||''}">
    <details class="dest"><summary>Destinataires</summary><div class="destlist">
     ${players.map(({tm,k})=>{const p=tm[k],id=tm.id+':'+k;
      return`<label class="destrow"><input type="checkbox" data-dest="${g.key}|${id}" ${c.off.includes(id)?'':'checked'}>
       <span>${pname(p)}</span><span class="hint">${esc(p.email||'')}</span></label>`}).join('')}
    </div></details>
    <button class="btn" data-send="${g.key}">${c.sentAt?'Renvoyer':'Envoyer'}</button></div>
    <div class="${c.sentAt?'sentband':'hint'}">${c.sentAt?'✓ Envoyé le '+new Date(c.sentAt).toLocaleString('fr-FR'):'Pas encore envoyé'}</div>
   </section>`;
 }
 $('#main').innerHTML=h;
 document.querySelectorAll('[data-convtime]').forEach(i=>i.oninput=()=>mutate(()=>t.conv[i.dataset.convtime].time=i.value));
 document.querySelectorAll('[data-dest]').forEach(i=>i.onchange=()=>{
  const[key,id]=i.dataset.dest.split('|');
  mutate(()=>{const off=t.conv[key].off;t.conv[key].off=i.checked?off.filter(x=>x!==id):[...off,id]});
 });
 document.querySelectorAll('[data-send]').forEach(b=>b.onclick=()=>{
  const g=groups.find(x=>x.key===b.dataset.send),c=t.conv[g.key];
  const players=g.teamIds.flatMap(id=>{const tm=teamById(t,id);return tm?[tm.p1,tm.p2]:[]})
   .filter((p,i)=>{const tm=g.teamIds[Math.floor(i/2)];return!c.off.includes(tm+':'+(i%2?'p2':'p1'))});
  const emails=players.map(p=>p.email).filter(Boolean);
  const body=`Bonjour,\n\nConvocation ${t.category} du ${fmtDate(t.date)}${c.time?' à '+c.time:''}.\nLes poules peuvent être modifiées par le juge-arbitre.\n\nJe confirme mon inscription : répondre à ce message.\n\nVos données sont utilisées uniquement pour ce tournoi (RGPD), destinataires en copie cachée.`;
  mutate(()=>{c.sentAt=new Date().toISOString();players.forEach(p=>p.convoque=true)});
  location.href=`mailto:?bcc=${encodeURIComponent(emails.join(','))}&subject=${encodeURIComponent('Convocation '+t.category+' '+fmtDate(t.date))}&body=${encodeURIComponent(body)}`;
 });
}
/* ----- Communication ----- */
function renderCommunication(){
 const t=cur();
 const players=t?t.teams.flatMap(tm=>[tm.p1,tm.p2]):[];
 const emails=players.map(p=>p.email).filter(Boolean),phones=players.map(p=>p.phone).filter(Boolean);
 $('#main').innerHTML=pageTitle('Communication')+`<section class="card">
  <div class="field"><span>Sujet</span><input id="commSubject" value="${esc(state.comm.sujet)}"></div>
  <div class="field"><span>Message</span><textarea id="commBody" rows="7">${esc(state.comm.message)}</textarea></div>
  <div class="actions">
   <a class="btn" id="commMail" href="#">E-mail en copie cachée</a>
   <a class="btn ghost" id="commSms" href="#">SMS</a>
   <a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(state.comm.message)}">WhatsApp</a>
   <button class="btn ghost" id="commCopy">Copier le message</button></div>
  <p class="hint">${t?players.length+' joueurs du tournoi sélectionné · '+emails.length+' e-mails · '+phones.length+' téléphones':'Sélectionne un tournoi pour ses joueurs.'} Envoi toujours en copie cachée (Cci), données utilisées uniquement pour le tournoi.</p>
 </section>`;
 const upd=()=>{state.comm.sujet=$('#commSubject').value;state.comm.message=$('#commBody').value;save();
  $('#commMail').href=`mailto:?bcc=${encodeURIComponent(emails.join(','))}&subject=${encodeURIComponent(state.comm.sujet)}&body=${encodeURIComponent(state.comm.message)}`;
  $('#commSms').href=`sms:${phones.join(',')}?&body=${encodeURIComponent(state.comm.message)}`};
 $('#commSubject').oninput=upd;$('#commBody').oninput=upd;upd();
 $('#commCopy').onclick=()=>navigator.clipboard?.writeText(state.comm.message);
}
/* ----- Mes indemnités ----- */
const INDEM_STATUTS=['À envoyer','En attente','Partiel','Reçu'];
function indemDue(t){return bilan(t).indemnite}
function indemPaid(t){
 let rest=state.payments.filter(p=>p.clubId===t.clubId).reduce((s,p)=>s+Number(p.amount||0),0);
 const same=state.tournaments.filter(x=>x.clubId===t.clubId).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 for(const x of same){const due=indemDue(x);if(x.id===t.id)return Math.min(rest,due);rest-=Math.min(rest,due)}
 return 0;
}
function renderIndemnites(){
 const list=[...state.tournaments].sort((a,b)=>(a.date||'').localeCompare(b.date||''));
 const totalDue=list.reduce((s,t)=>s+indemDue(t),0);
 const totalPaid=state.payments.reduce((s,p)=>s+Number(p.amount||0),0);
 let h=pageTitle('Mes indemnités',`<button class="btn" id="addPayment">+ Ajouter un versement</button>`);
 h+=`<section class="card"><div class="totals">
   <div><span>Dû</span><b>${eur(totalDue)}</b></div><div><span>Versé</span><b>${eur(totalPaid)}</b></div>
   <div><span>Reste dû</span><b class="red">${eur(Math.max(0,totalDue-totalPaid))}</b></div></div>
  <details><summary class="foldline">Reste dû par club · <b class="red">${eur(Math.max(0,totalDue-totalPaid))}</b></summary>
   ${CLUBS.map(c=>{const due=list.filter(t=>t.clubId===c.id).reduce((s,t)=>s+indemDue(t),0);
    const paid=state.payments.filter(p=>p.clubId===c.id).reduce((s,p)=>s+Number(p.amount||0),0);
    return`<div class="crow"><img class="mini ${c.id==='lesigny'?'':'sq'}" src="${c.logo}" alt="">
     <span>${esc(c.name)}</span><span class="stage">Dû ${eur(due)} · Versé ${eur(paid)} · <b class="red">Reste ${eur(Math.max(0,due-paid))}</b></span></div>`}).join('')}
  </details>
  <details><summary class="foldline">Versements reçus</summary>
   ${state.payments.length?state.payments.map((p,i)=>`<div class="crow"><span>${esc(club(p.clubId).name)}</span>
     <span>${new Date(p.at).toLocaleDateString('fr-FR')}</span><span class="stage">${eur(p.amount)}
     <button class="correct" data-delpay="${i}">Supprimer</button></span></div>`).join(''):'<p class="hint">Aucun versement.</p>'}
  </details></section>`;
 const months={};
 for(const t of list){const k=(t.date||'').slice(0,7)||'Sans date';(months[k]=months[k]||[]).push(t)}
 for(const[k,ts]of Object.entries(months).sort()){
  const label=k==='Sans date'?k:new Date(k+'-15T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
  const due=ts.reduce((s,t)=>s+indemDue(t),0);
  h+=`<details class="card month" open><summary><span>${label.charAt(0).toUpperCase()+label.slice(1)}</span>
    <span class="sp"></span><b>${eur(due)}</b></summary>`;
  for(const t of ts){const c=club(t.clubId),paid=indemPaid(t),dueT=indemDue(t);
   const statut=state.indem[t.id]||(paid>=dueT&&dueT>0?'Reçu':paid>0?'Partiel':'À envoyer');
   h+=`<div class="indemrow">
     <img class="${t.clubId==='lesigny'?'round':'sq'}" src="${c.logo}" alt="${esc(c.name)}">
     <span>${fmtDate(t.date)}</span><span class="cat">${t.category}</span>${genrePastille(t.genre,true)}
     <span class="per">${esc(t.period||'')}</span><b>${eur(dueT)}</b>
     <button class="status st${INDEM_STATUTS.indexOf(statut)}" data-status="${t.id}">${statut}${statut==='Partiel'?' · reste '+eur(dueT-paid):''}</button>
     <button class="correct" data-fiche="${t.id}">Fiche / bilan</button></div>
     <div id="fiche-${t.id}"></div>`;
  }
  h+=`<details><summary class="foldline">Bilan du mois</summary>
    ${CLUBS.map(c=>{const dueC=ts.filter(t=>t.clubId===c.id).reduce((s,t)=>s+indemDue(t),0);
     return dueC?`<div class="crow"><span>${esc(c.name)}</span><span class="stage">${eur(dueC)}</span></div>`:''}).join('')}
    </details></details>`;
 }
 if(!list.length)h+=`<div class="empty">Aucun tournoi.</div>`;
 $('#main').innerHTML=h;
 $('#addPayment').onclick=()=>{
  const names=CLUBS.map((c,i)=>(i+1)+' '+c.name).join('\n');
  const n=Number(prompt('Club :\n'+names,'1'));if(!CLUBS[n-1])return;
  const amount=Number(prompt('Montant reçu (€)'));if(!amount)return;
  mutate(()=>state.payments.push({clubId:CLUBS[n-1].id,amount,at:new Date().toISOString()}));
 };
 document.querySelectorAll('[data-delpay]').forEach(b=>b.onclick=()=>mutate(()=>state.payments.splice(Number(b.dataset.delpay),1)));
 document.querySelectorAll('[data-status]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.status,curS=state.indem[id]||'À envoyer';
  mutate(()=>state.indem[id]=INDEM_STATUTS[(INDEM_STATUTS.indexOf(curS)+1)%INDEM_STATUTS.length]);
 });
 document.querySelectorAll('[data-fiche]').forEach(b=>b.onclick=()=>{
  const t=state.tournaments.find(x=>x.id===b.dataset.fiche),box=$('#fiche-'+t.id),bl=bilan(t),c=club(t.clubId),rule=CLUB_RULES[t.clubId];
  if(box.innerHTML){box.innerHTML='';return}
  box.innerHTML=`<section class="card fiche"><h2>${esc(c.name)} · ${t.category} · ${fmtDate(t.date)}</h2>
   <table class="stand"><tbody>
   <tr><td>Joueurs</td><td class="num">${bl.players}</td></tr>
   <tr><td>Total encaissé</td><td class="num">${eur(bl.encaisse)}</td></tr>
   ${Object.entries(bl.parMode).map(([k,v])=>`<tr><td>dont ${esc(k)}</td><td class="num">${eur(v)}</td></tr>`).join('')}
   <tr><td>Homologation</td><td class="num">− ${eur(bl.homologation)}</td></tr>
   <tr><td>Balles neuves (${ballsCount(t)} tubes ${esc(rule.marque||'')})</td><td class="num">− ${eur(bl.balles)}</td></tr>
   ${t.clubId==='lesigny'?`<tr><td>Frais Padel Match</td><td class="num">− ${eur(bl.padelMatch)}</td></tr>`:''}
   <tr><td>Reste</td><td class="num">${eur(bl.reste)}</td></tr>
   <tr><td><b>Indemnité juge-arbitre</b>${t.clubId==='lesigny'?' (moitié du reste)':' ('+eur(rule.parJoueur)+' × '+bl.players+' joueurs)'}</td><td class="num"><b>${eur(bl.indemnite)}</b></td></tr>
   <tr><td>Reste club</td><td class="num">${eur(bl.resteClub)}</td></tr></tbody></table>
   <div class="actions"><button class="btn ghost" onclick="window.print()">Imprimer / PDF</button>
   <button class="btn" data-mailfiche="${t.id}">Envoyer la fiche au club</button></div></section>`;
  box.querySelector('[data-mailfiche]').onclick=()=>{
   const body=`Indemnité ${t.category} du ${fmtDate(t.date)} — ${c.name}\nJoueurs : ${bl.players}\nTotal encaissé : ${eur(bl.encaisse)}\nHomologation : − ${eur(bl.homologation)}\nBalles : − ${eur(bl.balles)}\n${t.clubId==='lesigny'?'Frais Padel Match : − '+eur(bl.padelMatch)+'\n':''}Indemnité juge-arbitre : ${eur(bl.indemnite)}\nReste club : ${eur(bl.resteClub)}`;
   location.href=`mailto:?subject=${encodeURIComponent('Indemnité '+t.category+' '+fmtDate(t.date))}&body=${encodeURIComponent(body)}`;
  };
 });
}
/* ----- Plus ----- */
function renderPlus(){
 const items=[['statistiques','Statistiques'],['reglement','Règlement FFT'],['aide','Aide formule'],
  ['inscriptions','Inscriptions en ligne'],['gestion','Gestion du club']];
 $('#main').innerHTML=pageTitle('Plus')+`<section class="card">
  <a class="biglink" href="https://moja.fft.fr" target="_blank" rel="noopener">Moja ↗</a>
  ${items.map(([s,l])=>`<button class="biglink" data-nav="${s}">${l}</button>`).join('')}</section>`;
 document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>go(b.dataset.nav));
}
function renderStats(){
 const ts=state.tournaments;
 const byCat=CATS.map(c=>[c,ts.filter(t=>t.category===c).length]);
 const players=ts.reduce((s,t)=>s+t.teams.length*2,0);
 const matches=ts.reduce((s,t)=>s+allMatches(t).filter(m=>m.winner).length,0);
 $('#main').innerHTML=pageTitle('Statistiques')+`<section class="card"><div class="totals">
  <div><span>Tournois</span><b>${ts.length}</b></div><div><span>Joueurs</span><b>${players}</b></div>
  <div><span>Matchs terminés</span><b>${matches}</b></div>
  <div><span>Indemnités dues</span><b>${eur(ts.reduce((s,t)=>s+indemDue(t),0))}</b></div></div>
  ${byCat.map(([c,n])=>`<div class="crow"><span class="cat">${c}</span><span class="stage">${n} tournoi${n>1?'s':''}</span></div>`).join('')}
  ${CLUBS.map(c=>`<div class="crow"><img class="mini ${c.id==='lesigny'?'':'sq'}" src="${c.logo}" alt="">
   <span>${esc(c.name)}</span><span class="stage">${ts.filter(t=>t.clubId===c.id).length} tournois</span></div>`).join('')}
 </section>`;
}
const QUESTIONS=[
['La piste','Que se passe-t-il si la balle touche le grillage après le rebond au sol ?','Le jeu continue : après un rebond au sol dans le camp, la balle peut toucher les vitres et le grillage.'],
['La piste','La balle peut-elle sortir de la piste et être rejouée ?','Oui, si la piste le permet et que la balle est reprise avant le deuxième rebond, le point continue.'],
['Le filet','La balle touche le filet au service et retombe dans le carré : ?','Service à rejouer (let), sauf si elle touche ensuite le grillage : faute.'],
['Le filet','Peut-on toucher le filet pendant le point ?','Non : toucher le filet ou ses poteaux pendant que la balle est en jeu fait perdre le point.'],
['Les balles','Combien de balles neuves pour un match ?','Un tube de balles neuves par match selon le règlement de l’épreuve ; le juge-arbitre peut en fournir de nouvelles.'],
['Les raquettes','La dragonne est-elle obligatoire ?','Oui, la dragonne doit être portée au poignet pendant tout le jeu.'],
['Position des joueurs','Où se place le partenaire du serveur ?','Dans son camp, sans gêner l’adversaire ; il peut se placer où il veut dans son demi-terrain.'],
['Échauffement','Quelle est la durée d’échauffement ?','5 minutes avant le premier match de chaque équipe, sauf décision du juge-arbitre.'],
['Décompte du point','Que signifie « point décisif » à 40-40 ?','Un seul point décide du jeu ; l’équipe qui reçoit choisit le côté du service.'],
['Décompte du point','Comment se joue le super tie-break ?','Premier à 10 points avec 2 points d’écart ; il remplace le troisième set.'],
['La piste','La balle touche la vitre avant le sol : ?','Faute : la balle doit d’abord rebondir au sol dans le camp adverse.'],
['Le filet','Le service doit-il être frappé sous la taille ?','Oui, la balle doit être frappée à hauteur de taille ou en dessous, après un rebond au sol.'],
];
function renderReglement(){
 const cat=state.ui.regCat||'P250';
 $('#main').innerHTML=pageTitle('Règlement FFT')+`
 <section class="card"><div class="choices">${CATS.map(c=>`<button class="choice ${cat===c?'on':''}" data-regcat="${c}">${c}</button>`).join('')}</div>
  <table class="stand" style="margin-top:14px"><tbody>
  <tr><td>Homologation</td><td class="num">${eur(HOMOLOGATION[cat])}</td></tr>
  <tr><td>Format par défaut</td><td class="num">${cat==='P500'?'D2, B2 en demi-finale et finale':'D2 · 1 set de 9 jeux'}</td></tr>
  <tr><td>Matchs minimum par équipe</td><td class="num">3</td></tr>
  <tr><td>Échauffement</td><td class="num">5 minutes</td></tr></tbody></table>
  <h2>Formats de match</h2>
  ${Object.values(FORMATS).map(f=>`<div class="crow"><span>${f.label}</span></div>`).join('')}
  <div class="actions" style="margin-top:12px"><a class="btn ghost" target="_blank" rel="noopener" href="https://moja.fft.fr">Moja ↗</a></div></section>
 <section class="card"><h2>Les règles du padel en questions</h2>
  <input id="qSearch" placeholder="Pose ta question" autocomplete="off">
  <div id="qList" style="margin-top:12px"></div></section>`;
 document.querySelectorAll('[data-regcat]').forEach(b=>b.onclick=()=>{state.ui.regCat=b.dataset.regcat;save();render()});
 const draw=q=>{
  const list=QUESTIONS.filter(([ch,qu])=>(ch+' '+qu).toLowerCase().includes(q.toLowerCase()));
  $('#qList').innerHTML=list.length?list.map(([ch,qu,re])=>`<details class="qrow">
    <summary><span class="mtag" style="background:#0a2540">${ch}</span> ${qu}</summary><p>${re}</p></details>`).join('')
   :'<p class="hint">Aucune réponse trouvée.</p>'};
 draw('');$('#qSearch').oninput=e=>draw(e.target.value);
}
function aideCalc(eq,pistes,duree){
 const nbPools=Math.max(1,Math.round(eq/4)),ts=Math.max(0,eq-nbPools*4);
 const poolMatches=nbPools*6;
 let size=1;while(size*2<=Math.min(eq,2*nbPools+ts))size*=2;
 const bracketMatches=size-1,total=poolMatches+bracketMatches;
 const minutes=Math.ceil(total/Math.max(1,pistes))*duree;
 return{nbPools,ts,size,total,minutes};
}
function renderAide(){
 const a=state.ui.aide=state.ui.aide||{eq:24,pistes:4,duree:35,debut:'09:00'};
 const r=aideCalc(a.eq,a.pistes,a.duree);
 const[h,mi]=a.debut.split(':').map(Number);
 const end=new Date(2026,0,1,h,mi+Math.round(r.minutes*1.08));
 $('#main').innerHTML=pageTitle('Aide formule')+`<section class="card">
  <div class="grid2">
   <label>Équipes<input type="number" id="aideEq" value="${a.eq}" min="4"></label>
   <label>Pistes<input type="number" id="aidePistes" value="${a.pistes}" min="1"></label>
   <label>Durée d’un match (minutes)<input type="number" id="aideDuree" value="${a.duree}" min="10"></label>
   <label>Heure de début<input type="time" id="aideDebut" value="${a.debut}"></label></div>
  <div class="totals" style="margin-top:16px">
   <div><span>Formule</span><b>${r.nbPools} poules de 4${r.ts?' + '+r.ts+' TS':''}</b></div>
   <div><span>Matchs</span><b>${r.total}</b></div>
   <div><span>Tableau final</span><b>${r.size} équipes</b></div>
   <div><span>Fin estimée</span><b>${end.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</b></div></div>
 </section>`;
 const upd=()=>{a.eq=Number($('#aideEq').value)||4;a.pistes=Number($('#aidePistes').value)||1;
  a.duree=Number($('#aideDuree').value)||35;a.debut=$('#aideDebut').value||'09:00';save();render()};
 ['aideEq','aidePistes','aideDuree','aideDebut'].forEach(id=>$('#'+id).onchange=upd);
}
function renderInscriptions(){
 const t=cur();
 $('#main').innerHTML=pageTitle('Inscriptions en ligne')+`<section class="card">
  <p class="hint">Lien à partager aux joueurs${t?' pour le tournoi sélectionné':''} : numéro de licence demandé, un joueur paie pour l’équipe, avoir en cas d’annulation plutôt que remboursement.</p>
  <div class="actions"><button class="btn" id="copyInsc">Copier le lien d’inscription</button>
  <button class="btn ghost" id="addInsc">Ajouter une inscription reçue</button></div>
  <div id="inscMsg" class="hint" style="margin-top:10px"></div></section>`;
 $('#copyInsc').onclick=()=>{navigator.clipboard?.writeText(location.href.split('?')[0]+'?inscription=1');
  $('#inscMsg').textContent='Lien copié.'};
 $('#addInsc').onclick=()=>{
  if(!t){alert('Sélectionne d’abord un tournoi.');return}
  const f1=prompt('Prénom joueur 1');if(!f1)return;const l1=prompt('Nom joueur 1');if(!l1)return;
  const f2=prompt('Prénom joueur 2');if(!f2)return;const l2=prompt('Nom joueur 2');if(!l2)return;
  mutate(()=>t.teams.push({id:uid(),
   p1:{first:f1,last:l1,rank:null,present:false,paid:true,phone:'',email:'',age:'',licence:'',amount:25,method:'En ligne',convoque:false,confirme:''},
   p2:{first:f2,last:l2,rank:null,present:false,paid:true,phone:'',email:'',age:'',licence:'',amount:25,method:'En ligne',convoque:false,confirme:''}}));
  go('equipes');
 };
}
function renderGestion(){
 $('#main').innerHTML=pageTitle('Gestion du club')+`<section class="card">
  ${CLUBS.map(c=>{const rule=CLUB_RULES[c.id];const ts=state.tournaments.filter(t=>t.clubId===c.id);
   return`<div class="crow"><img class="mini ${c.id==='lesigny'?'':'sq'}" src="${c.logo}" alt="">
    <span><b>${esc(c.name)}</b><br><span class="hint">${c.id==='lesigny'?'Moitié des recettes après homologation, balles et frais Padel Match':eur(rule.parJoueur)+' par joueur'} · tube ${eur(rule.tube)} ${esc(rule.marque)}</span></span>
    <span class="stage">${ts.length} tournois · ${eur(ts.reduce((s,t)=>s+indemDue(t),0))}</span></div>`}).join('')}
 </section>`;
}
/* ----- Vue TV ----- */
function renderVueTV(){
 const t=cur()||state.tournaments[0];
 if(!t){$('#main').innerHTML=pageTitle('Vue TV')+'<div class="empty">Aucun tournoi.</div>';return}
 const c=club(t.clubId),matches=allMatches(t);
 const live=matches.filter(m=>m.launchedAt&&!m.winner),done=matches.filter(m=>m.winner).slice(-4),next=matches.filter(m=>!m.winner&&!m.launchedAt&&m.a&&m.b).slice(0,4);
 const line=m=>`<div class="tvmatch"><span>${teamById(t,m.a)?teamNames(teamById(t,m.a)):'—'}</span>
   <b>${m.sets.map(([x,y])=>x+'–'+y).join('  ')||'·'}</b>
   <span>${teamById(t,m.b)?teamNames(teamById(t,m.b)):'—'}</span></div>`;
 $('#main').innerHTML=`<section class="tv">
  <div class="tvhead"><img class="${t.clubId==='lesigny'?'round':'sq'}" src="${c.logo}" alt="">
   <h1>${t.category} ${genrePastille(t.genre)}</h1><span>${fmtDate(t.date)}</span>
   <button class="btn ghost" id="tvFull">Plein écran</button></div>
  ${live.length?`<h2>En cours</h2>${live.map(line).join('')}`:''}
  ${next.length?`<h2>À venir</h2>${next.map(line).join('')}`:''}
  ${done.length?`<h2>Résultats</h2>${done.map(line).join('')}`:''}
  ${t.pools?t.pools.groups.map((g,gi)=>`<h2>Poule ${String.fromCharCode(65+gi)}</h2>
    ${poolStandings(t,gi).map((r,i)=>`<div class="tvmatch"><span>${i+1}. ${teamNames(teamById(t,r.id))}</span><b>${r.pts} pts</b></div>`).join('')}`).join(''):''}
 </section>`;
 $('#tvFull').onclick=()=>document.querySelector('.tv')?.requestFullscreen?.();
}
/* ----- Paramètres ----- */
function renderParametres(){
 const s=state.settings;
 $('#main').innerHTML=pageTitle('Paramètres')+`
 <section class="card"><h2>Mes informations</h2><div class="grid2">
   <label>Nom<input id="setNom" value="${esc(s.nom)}"></label>
   <label>E-mail<input id="setEmail" value="${esc(s.email)}"></label>
   <label>Téléphone<input id="setTel" value="${esc(s.tel)}"></label>
   <label>Canal WhatsApp<input id="setWa" value="${esc(s.whatsapp)}"></label></div></section>
 <section class="card"><h2>Apparence</h2><div class="choices">
   ${['clair','sombre','auto'].map(v=>`<button class="choice ${s.theme===v?'on':''}" data-theme="${v}">${v[0].toUpperCase()+v.slice(1)}</button>`).join('')}</div>
  <h2 style="margin-top:18px">Écran TV</h2>
  <label>Rotation des panneaux (secondes)<input type="number" id="setTv" value="${s.tvRotate}" min="5"></label>
  <h2 style="margin-top:18px">Padel+ Joueur</h2><div class="choices">
   <button class="choice ${s.joueur?'on':''}" data-joueur="1">Activé</button>
   <button class="choice ${!s.joueur?'on':''}" data-joueur="0">Désactivé</button></div></section>
 <section class="card"><h2>Mes sauvegardes</h2>
  <div class="actions"><button class="btn" id="goSave">Ouvrir les sauvegardes</button></div></section>`;
 const bind=(id,key)=>{$(id).oninput=e=>{s[key]=e.target.value;save()}};
 bind('#setNom','nom');bind('#setEmail','email');bind('#setTel','tel');bind('#setWa','whatsapp');
 $('#setTv').oninput=e=>{s.tvRotate=Number(e.target.value)||15;save()};
 document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>mutate(()=>s.theme=b.dataset.theme));
 document.querySelectorAll('[data-joueur]').forEach(b=>b.onclick=()=>mutate(()=>s.joueur=b.dataset.joueur==='1'));
 $('#goSave').onclick=()=>go('sauvegarde');
}

/* ---------- Démarrage ---------- */
async function init(){
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 $('#safariAlert').hidden=standalone;
 try{db=await openDb()}catch(e){db=null}
 let loaded=null;
 try{loaded=JSON.parse(localStorage.getItem(KEY))}catch(e){}
 if(!loaded&&db){try{loaded=await tx('kv','readonly',s=>s.get('current-v2'))}catch(e){}}
 if(loaded&&loaded.version===2)state={...state,...loaded};
 try{undoStack=JSON.parse(localStorage.getItem(UNDO_KEY))||[]}catch(e){undoStack=[]}
 render();
 if('serviceWorker'in navigator){try{await navigator.serviceWorker.register('sw.js')}catch(e){}}
}
init();
