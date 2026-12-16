'use strict';
const FIELDS=['name','category','genre','date','courts','note'];
const KEY='padel-plus-nouveau-test-v1';
let db=null,state={name:'',category:'P250',genre:'Hommes',date:'',courts:4,note:'',updatedAt:null};
const $=id=>document.getElementById(id);
function openDb(){return new Promise((res,rej)=>{const r=indexedDB.open('padel-plus-nouveau',1);
r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('copies',{keyPath:'id'})};
r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function tx(store,mode,fn){return new Promise((res,rej)=>{const t=db.transaction(store,mode),q=fn(t.objectStore(store));
q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);t.onerror=()=>rej(t.error)})}
function showSaved(at){const el=$('saved');el.classList.remove('fading');
el.querySelector('b').textContent='Sauvegardé '+new Date(at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
clearTimeout(showSaved.t);showSaved.t=setTimeout(()=>el.classList.add('fading'),2000)}
async function save(reason='saisie'){state.updatedAt=new Date().toISOString();
try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}
if(db)await tx('kv','readwrite',s=>s.put(state,'current'));
showSaved(state.updatedAt);return state}
function fill(){for(const f of FIELDS)$(f).value=state[f]??''}
async function snapshot(label='Copie manuelle'){const c={id:Date.now()+'-'+Math.random().toString(16).slice(2),at:new Date().toISOString(),label,data:structuredClone(state)};
if(db)await tx('copies','readwrite',s=>s.put(c));await renderHistory();return c}
async function renderHistory(){const box=$('history');if(!db){box.innerHTML='<p class="hint">Historique indisponible.</p>';return}
const all=(await tx('copies','readonly',s=>s.getAll())).sort((a,b)=>b.at.localeCompare(a.at));
box.innerHTML=all.length?'':'<p class="hint">Aucune copie pour l’instant.</p>';
for(const c of all){const d=document.createElement('div');d.className='copy';
d.innerHTML=`<time>${new Date(c.at).toLocaleString('fr-FR')}</time><span>${c.label}</span>`;
const b=document.createElement('button');b.className='secondary';b.textContent='Restaurer';
b.onclick=async()=>{await snapshot('Avant restauration');state={...state,...structuredClone(c.data)};fill();await save('restauration')};
d.append(b);box.append(d)}}
async function init(){
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
$('safariAlert').hidden=standalone;
try{db=await openDb()}catch(e){db=null}
let loaded=db?await tx('kv','readonly',s=>s.get('current')):null;
if(!loaded){try{loaded=JSON.parse(localStorage.getItem(KEY))}catch(e){}}
if(loaded)state={...state,...loaded};fill();
if(state.updatedAt)showSaved(state.updatedAt);
for(const f of FIELDS)$(f).addEventListener('input',e=>{state[f]=f==='courts'?Number(e.target.value):e.target.value;save()});
$('snapshotBtn').onclick=()=>snapshot();
$('exportBtn').onclick=async()=>{await snapshot('Avant export');
const blob=new Blob([JSON.stringify({app:'Padel+',version:1,exportedAt:new Date().toISOString(),data:state},null,2)],{type:'application/json'});
const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='padel-plus-sauvegarde.json';a.click();URL.revokeObjectURL(a.href)};
$('importFile').onchange=async e=>{const file=e.target.files[0];if(!file)return;
try{const parsed=JSON.parse(await file.text());if(!parsed.data)throw Error('format');
await snapshot('Avant import');state={...state,...parsed.data};fill();await save('import');alert('Sauvegarde importée.')}
catch(err){alert('Ce fichier ne peut pas être importé.')}e.target.value=''};
let persisted='non demandée';
if(navigator.storage?.persist){persisted=await navigator.storage.persist()?'accordée':'refusée par le navigateur'}
$('storageInfo').textContent=`Sauvegarde locale immédiate active. Protection prioritaire de la mémoire : ${persisted}. Hors-ligne : ${navigator.onLine?'réseau présent':'sans réseau, saisie possible'}.`;
addEventListener('online',initStorageText);addEventListener('offline',initStorageText);
await renderHistory();
if('serviceWorker'in navigator){try{await navigator.serviceWorker.register('sw.js')}catch(e){}}
}
function initStorageText(){const el=$('storageInfo');if(el)el.textContent=el.textContent.replace(/Hors-ligne :.*$/,navigator.onLine?'Hors-ligne : réseau présent.':'Hors-ligne : sans réseau, saisie possible.')}
init();
