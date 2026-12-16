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
let state={version:2,tournaments:[],currentId:null,screen:'tournois',updatedAt:null};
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
function renderMenu(){
 const t=cur();
 const nav=(screen,label)=>`<button class="nav ${state.screen===screen?'active':''}" data-nav="${screen}">${label}</button>`;
 let h=`<img class="logo" src="icon.svg" alt="Padel+">${nav('tournois','Tournois')}`;
 if(t){
   const c=club(t.clubId);
   h+=`<div class="selblock"><div class="lbl">Tournoi sélectionné</div>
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
  ${state.screen!=='tournois'?'<button class="pill" id="backBtn">‹ Retour</button>':''}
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
function renderMain(){
 const t=cur();
 if(state.screen==='sauvegarde')return renderSave();
 if(state.screen==='tournois'||!t)return renderTournois();
 if(state.screen==='equipes')return renderEquipes(t);
 if(state.screen==='poules')return renderPoules(t);
 if(state.screen==='tableau')return renderTableau(t);
 if(state.screen==='classement')return renderClassement(t);
}

/* ----- Tournois ----- */
function renderTournois(){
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
function renderEquipes(t){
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
function renderPoules(t){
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
function renderTableau(t){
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
