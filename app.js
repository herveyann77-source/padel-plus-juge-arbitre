
/* ================= Socle réel (17/12/2026) =================
   Chaque tournoi a SES équipes, scores, paiements, convocations :
   voir TOURNOIS_DATA plus bas. Au départ, un tournoi est VIDE :
   aucune équipe fictive. TEAMS = les équipes constituées du
   tournoi ouvert (triées par poids, ids 1..N), ORG_TS les têtes
   de série, POOLS/ORG_POOLS les poules en serpentin. */
var TEAMS=[];
function T(id){
 var t=TEAMS.filter(function(x){return x.id===id;})[0];
 return t||{id:id,ts:id,p1:"Équipe "+id,p2:"",r1:0,r2:0,poids:0,
  lic1:"",lic2:"",tel:"",age1:null,age2:null};}
/* Affichage des noms, partout dans le logiciel : Prénom avec une
   majuscule puis des minuscules, NOM de famille en majuscules.
   Exemple : Hugo MARTIN. Les données ne changent pas, seul
   l'affichage est formaté, y compris après une correction. */
function fmtPrenom(mot){
 return String(mot||"").toLocaleLowerCase("fr")
  .replace(/(^|[-'’])(\S)/g,function(m,sep,c){
   return sep+c.toLocaleUpperCase("fr");});}
function fmtNom(nom){
 var parts=String(nom||"").trim().split(/\s+/).filter(Boolean);
 if(!parts.length)return "";
 return fmtPrenom(parts[0])+(parts.length>1
  ?" "+parts.slice(1).join(" ").toLocaleUpperCase("fr"):"");}
function fmtNomPoule(nom){
 var parts=String(nom||"").trim().split(/\s+/).filter(Boolean);
 if(!parts.length)return "";
 return parts.length>1
  ?parts.slice(1).join(" ").toLocaleUpperCase("fr")+" "+fmtPrenom(parts[0])
  :fmtPrenom(parts[0]);}
function nomClicAttrs(teamId,idx,nom){
 return " class='nom-clic' data-fiche-joueur='"+teamId+"-"+idx+
  "' role='button' tabindex='0' title='Ouvrir la fiche de "+
  fmtNom(nom)+"' aria-label='Ouvrir la fiche de "+fmtNom(nom)+"'";}
function teamName(id){var t=T(id);
 return "<span class='pname'"+nomClicAttrs(id,0,t.p1)+">"+
  fmtNom(t.p1)+"</span>"+
  (t.p2?" <span class='sep'>/</span> <span class='pname'"+
   nomClicAttrs(id,1,t.p2)+">"+fmtNom(t.p2)+"</span>":"");}
function teamPlain(id){var t=T(id);return fmtNom(t.p1)+(t.p2?" / "+fmtNom(t.p2):"");}
/* Fiche joueur : données d'exemple par joueur (téléphone, e-mail,
   club, naissance, paiement individuel) et corrections de Yann,
   sauvegardées à l'instant dans PLAYER_EDITS. Aucune donnée de la
   capture de Yann n'est reprise : noms et numéros sont ceux de
   l'exemple déjà en place. */
var TEAM_DEFAULTS=JSON.parse(JSON.stringify(TEAMS));
var PLAYER_EDITS={};
var PF_CLUBS=["Carré Padel","Aldea Padel","Coquelicot Padel",
 "Tennis Padel Ozoir","USC Lésigny"];
function pfSansAccents(s){
 return String(s||"").toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g,"");}
function pfEmail(nom){
 return pfSansAccents(nom).replace(/[^a-z]+/g,".")
  .replace(/^\.|\.$/g,"")+"@exemple.fr";}
function pfTel2(tel){
 var d=tel.replace(/ /g,"");
 var n=(parseInt(d.slice(-2),10)+37)%100;
 d=d.slice(0,-2)+(n<10?"0":"")+n;
 return d.replace(/(\d{2})(?=\d)/g,"$1 ");}
function ageDepuisNaissance(iso){
 var p=String(iso||"").split("-");
 if(p.length!==3)return "";
 var naiss=new Date(+p[0],+p[1]-1,+p[2],12);
 if(isNaN(naiss))return "";
 var auj=new Date();
 var age=auj.getFullYear()-naiss.getFullYear();
 var m=auj.getMonth()-naiss.getMonth();
 if(m<0||(m===0&&auj.getDate()<naiss.getDate()))age--;
 return age>=0&&age<120?age:"";}
function pfDateFr(iso){
 var p=String(iso||"").split("-");
 return p.length===3?p[2]+"/"+p[1]+"/"+p[0]:"À renseigner";}
function pfCategorie(age){
 if(age===""||age==null||isNaN(+age))return "Âge à renseigner";
 return age>=55?"+55":age>=45?"+45":age>=35?"+35":"Senior";}
function pfInitiales(nom){
 var p=String(nom||"").trim().split(/\s+/);
 return ((p[0]||"").charAt(0)+((p[1]||"").charAt(0)||"")).toUpperCase();}
function pfPrenom(nom){return fmtPrenom(String(nom||"").trim().split(/\s+/)[0]||"");}
function playerDefaults(t,idx){
 /* Aucune donnée inventée : téléphone, e-mail, club, naissance
    et paiement partent vides. Prix par défaut 25 €, modifiable. */
 var nom=idx?t.p2:t.p1,age=idx?t.age2:t.age1;
 return{nom:nom,rank:idx?t.r2:t.r1,age:age||"",
  licence:((idx?t.lic2:t.lic1)||"").replace("Licence ",""),
  tel:idx?(t.tel2||""):(t.tel||""),
  email:idx?(t.email2||""):(t.email1||""),
  club:idx?(t.club2||""):(t.club1||""),
  naissance:idx?(t.naissance2||""):(t.naissance1||""),
  genre:idx?(t.genre2||""):(t.genre1||""),
  paye:false,montant:25,mode:"Carte",payScope:"lui",payPar:"",
  statut:"En attente",remarque:""};}
function getPlayer(t,idx){
 var p=playerDefaults(t,idx);
 var e=PLAYER_EDITS[t.id+"-"+idx]||{};
 Object.keys(e).forEach(function(k){p[k]=e[k];});
 p.team=t;p.idx=idx;
 p.partnerNom=idx?t.p1:t.p2;
 return p;}
function setPlayerEdit(t,idx,key,val){
 var k=t.id+"-"+idx;
 if(!PLAYER_EDITS[k])PLAYER_EDITS[k]={};
 PLAYER_EDITS[k][key]=val;
 applyPlayerEdits();}
function applyPlayerEdits(){
 TEAMS.forEach(function(t,i){
  var d=TEAM_DEFAULTS[i]||t;
  t.p1=d.p1;t.p2=d.p2;t.r1=d.r1;t.r2=d.r2;
  t.age1=d.age1;t.age2=d.age2;t.lic1=d.lic1;t.lic2=d.lic2;});
 Object.keys(PLAYER_EDITS).forEach(function(k){
  var parts=k.split("-"),t=T(+parts[0]),idx=+parts[1];
  if(!t)return;
  var e=PLAYER_EDITS[k];
  if(e.nom!=null){if(idx)t.p2=e.nom;else t.p1=e.nom;}
  if(e.rank!=null){if(idx)t.r2=+e.rank||t.r2;else t.r1=+e.rank||t.r1;}
  if(e.age!=null){if(idx)t.age2=+e.age||t.age2;else t.age1=+e.age||t.age1;}
  if(e.licence!=null){
   if(idx)t.lic2="Licence "+e.licence;else t.lic1="Licence "+e.licence;}});
 TEAMS.forEach(function(t){t.poids=t.r1+t.r2;});}
function pfPalmares(p){return [];}
var POOLS={A:[],B:[],C:[],D:[]};
/* Poules puis poules : 2e phase, ses propres poules et ses
   propres matchs, dans le compartiment du tournoi. */
var POOLS2={},POOL2_STATE=null,POOL2_FAITE=false;
var poolPhaseVue=1;
function poulesPuisPoules(){
 return typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE&&
  BRACKET_STATE.format&&
  BRACKET_STATE.format.grandeFormule==="poules-poules";}
function poolCtx(phase){
 phase=phase||poolPhaseVue;
 if(phase===2&&poulesPuisPoules())
  return{phase:2,pools:POOLS2||{},state:POOL2_STATE};
 return{phase:1,pools:POOLS,state:POOL_STATE};}
/* Organisation à l'import Moja, exemple de Yann : 20 équipes,
   4 têtes de série en colonne dans l'ordre, puis les 16 autres
   équipes en 4 poules de 4 remplies en serpentin.
   Serpentin vérifié : A 5-12-13-20, B 6-11-14-19, C 7-10-15-18,
   D 8-9-16-17 — somme des rangs 50 dans chaque poule, aucune
   équipe en double, classements d'équipe croissants de la 1re
   à la 20e (poids = classement du joueur 1 + classement du
   joueur 2). Si 6 têtes de série, la colonne compte 6 lignes :
   c'est la même liste, dans l'ordre. */
var ORG_TS=[];
var ORG_POOLS={A:[],B:[],C:[],D:[]};
function orgPlace(id){
 /* Tableau final : pas de poule, l'équipe est TS ou n°. */
 if(typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE&&
    BRACKET_STATE.format&&BRACKET_STATE.format.direct){
  var nbTS=typeof bracketNbTS==="function"
   ?bracketNbTS(BRACKET_STATE.format.equipes,true):0;
  return id<=nbTS?"Tête de série n°"+id:"Équipe n°"+id;}
 var i=ORG_TS.indexOf(id);
 if(i>=0)return"Tête de série n°"+(i+1);
 var lettre=Object.keys(ORG_POOLS).filter(function(l){
  return ORG_POOLS[l].indexOf(id)>=0;})[0];
 return lettre?"Poule "+lettre:"";}
/* Actions Équipes : équipes ajoutées à la main ou depuis la
   base (en attente, hors poules tant que Yann ne les place pas)
   et effacement de toutes les équipes. Sauvegardé comme le
   reste, Annuler peut défaire. La base : les joueurs déjà
   connus, hors tournoi, d'exemple. */
var EQ_STATE={extra:[],effacees:true};
var EQ_BASE=[]; /* base joueurs : vide pour l'instant */
/* Résultats de poules : [équipe1, équipe2, score], au format
   par défaut D, 1 set à 9 jeux, dans le sens du vainqueur. */
var POOL_MATCHES={};
/* Anciens scores d'exemple en 6 jeux, convertis en 9 jeux une
   seule fois avec le passage au défaut D, vainqueurs inchangés.
   Clé dans le sens du vainqueur ; l'inverse est généré. */
var POOL_SCORES_6_VERS_9={
 "6-3 6-4":"9-4","6-2 6-3":"9-3","6-1 6-2":"9-2",
 "6-4 3-6 7-6":"9-7","4-6 6-3 7-6":"9-7","6-2 6-2":"9-2",
 "6-4 3-6 7-5":"9-6","6-3 6-2":"9-3","6-1 6-3":"9-2",
 "7-5 4-6 6-3":"9-7","5-7 6-4 6-3":"9-7","6-4 6-4":"9-5",
 "7-6 4-6 6-2":"9-6","6-7 6-4 6-2":"9-6","6-3 6-3":"9-3",
 "6-2 6-1":"9-2","6-4 6-3":"9-4","7-5 6-3":"9-5",
 "6-4 5-7 6-4":"9-6","6-2 6-4":"9-3",
 "7-6 3-6 7-5":"9-7","6-7 6-3 7-5":"9-7"};
function poolScoreExemple9(score){
 if(!score||score==="WO")return score;
 if(POOL_SCORES_6_VERS_9[score])return POOL_SCORES_6_VERS_9[score];
 var inverse=parseScore(score).map(function(x){
  return x[1]+"-"+x[0];}).join(" ");
 if(POOL_SCORES_6_VERS_9[inverse]){
  var n=POOL_SCORES_6_VERS_9[inverse].split("-");
  return n[1]+"-"+n[0];}
 return score;}
function parseScore(s){if(!s)return[];return String(s).split(" ").map(function(x){var p=x.split("-");return[+p[0],+p[1]];});}
function winnerOf(m){var s=parseScore(m[2]),a=0,b=0;s.forEach(function(x){if(x[0]>x[1])a++;else b++;});return a>b?m[0]:m[1];}
/* ---------- Organisation des matchs d'une poule de 4, l'ordre de
   Yann, sur le papier : M1 = 1 contre 4, M2 = 2 contre 3,
   M3 = vainqueur M1 contre perdant M2, M4 = vainqueur M2 contre
   perdant M1, M5 = les équipes qui peuvent encore se qualifier
   pour les quarts de finale, M6 = le dernier match restant.
   L'ordre est modifiable : si un match est monté, descendu ou
   lancé avant un autre, les numéros M1 à M6 suivent l'ordre réel
   et les dépendances se recalculent toutes seules (lancer le
   2 contre 3 en premier en fait le M1, et M3 devient alors
   vainqueur de ce match contre perdant de l'autre). Les deux
   matchs d'une même rotation ne font jamais jouer une équipe
   deux fois, et l'attente entre deux matchs d'une même équipe ne
   dépasse jamais 2 matchs. Démonstration : M1 et M2 sont déjà
   joués, M3 et M4 sont prêts, M5 et M6 attendent leurs équipes. */
/* Les trois premiers matchs possibles, avant lancement seulement :
   par défaut 1-4 puis 2-3 ; au choix de Yann 1-2 puis 3-4, ou
   1-3 puis 2-4. Le bouton Changer de M1 choisit, M2 est toujours
   le complément, et tout le reste suit tout seul. */
var POOL_PAIRES=[[[0,3],[1,2]],[[0,1],[2,3]],[[0,2],[1,3]]];
function poolPairesOk(p){
 if(!Array.isArray(p)||p.length!==2)return false;
 var vus=[];
 return p.every(function(x){
  return Array.isArray(x)&&x.length===2&&x.every(function(n){
   if([0,1,2,3].indexOf(n)<0||vus.indexOf(n)>=0)return false;
   vus.push(n);return true;});})&&vus.length===4;}
function poolPairesCopie(p){
 return p.map(function(x){return x.slice();});}
var POOL_SLOTS=[
 {id:"o1",kind:"ouverture"},
 {id:"o2",kind:"ouverture"},
 {id:"c1",kind:"croise"},
 {id:"c2",kind:"croise"},
 {id:"q",kind:"qualification"},
 {id:"r",kind:"restant"}];
function poolSlotDef(id){
 return POOL_SLOTS.filter(function(s){return s.id===id;})[0]
  ||{id:id,kind:"poule"};}
/* Poules réellement constituées, dans l'ordre A, B, C… (jusqu'à H). */
function poolLettres(pools){
 pools=pools||POOLS;
 return Object.keys(pools||{}).filter(function(l){
  return pools[l]&&pools[l].length;}).sort();}
function poolSlotVide(){
 return{etat:"attente",score:null,wo:false,abandon:false,
  winner:null,balles:false,lanceA:null,duree:null,piste:null,
  a:null,b:null,format:null,finiA:null};}
/* Appariements d'une poule de 3 ou 5 : tout le monde se rencontre,
   rotation régulière (chacun se repose à tour de rôle en poule de 5,
   le n°1 se repose au premier match en poule de 3). */
function poolAppariements(taille){
 if(taille===3)return[[1,2],[0,2],[0,1]];
 var joueurs=[];for(var i=0;i<taille;i++)joueurs.push(i);
 if(taille%2)joueurs.push(-1);
 var paires=[],n=joueurs.length,ordre=joueurs.slice();
 for(var r=0;r<n-1;r++){
  for(var k=0;k<n/2;k++){
   var a=ordre[k],b=ordre[n-1-k];
   if(a>=0&&b>=0)paires.push([Math.min(a,b),Math.max(a,b)]);}
  ordre=[ordre[0],ordre[n-1]].concat(ordre.slice(1,n-1));}
 return paires;}
function poolNbMatchs(taille){return taille*(taille-1)/2;}
function poolOrdreDefaut(taille){
 if(taille===4)return["o1","o2","c1","c2","q","r"];
 var out=[];for(var i=1;i<=poolNbMatchs(taille);i++)out.push("g"+i);
 return out;}
function poolPhase(kind){
 return kind==="ouverture"?0:kind==="croise"?1:2;}
/* Pistes des matchs de poule, selon le nombre de pistes du
   tournoi (Nouveau tournoi). Par défaut une piste par poule :
   A piste 1, B piste 2, C piste 3, D piste 4, E piste 5.
   Deux pistes par poule quand le tournoi en a assez (8 pistes
   pour 4 poules) : A pistes 1-2, B pistes 3-4, etc., et les
   matchs alternent d'une piste à l'autre. Moins de pistes que
   de poules : les poules se partagent les pistes dans l'ordre.
   Un clic sur « Piste N » change la piste à la main ; ce choix
   est sauvegardé et gardé quand l'ordre des matchs s'ajuste. */
function poolNbPistes(){
 var b=document.querySelector("#segTerrains button.on");
 var n=b?+b.getAttribute("data-v"):4;
 return n>=1?n:4;}
function poolPisteDefaut(letter,num,pools){
 var nb=poolNbPistes();
 var i="ABCDEFGH".indexOf(letter);if(i<0)i=0;
 var nbPoules=Math.max(poolLettres(pools).length,1);
 if(nb<=nbPoules)return (i%nb)+1;
 var parPoule=Math.floor(nb/nbPoules);
 if(parPoule<1)parPoule=1;
 return i*parPoule+((num-1)%parPoule)+1;}
function poolExampleScore(letter,a,b){
 var m=(POOL_MATCHES[letter]||[]).filter(function(x){
  return (x[0]===a&&x[1]===b)||(x[0]===b&&x[1]===a);})[0];
 if(!m)return null;
 if(m[0]===a)return m[2];
 return parseScore(m[2]).map(function(x){return x[1]+"-"+x[0];}).join(" ");}
function poolDefaultState(){
 /* Départ à vide : aucun match joué, aucun score d'exemple.
    Huit poules possibles (A à H) ; chaque poule porte les
    emplacements de la poule de 4 (o1…r, ordre validé) et ceux
    des poules de 3 et 5 (g1…g10). Seuls ceux de la taille
    réelle de la poule sont utilisés. */
 var st={};
 ["A","B","C","D","E","F","G","H"].forEach(function(letter){
  var m={};
  POOL_SLOTS.forEach(function(slot){m[slot.id]=poolSlotVide();});
  for(var i=1;i<=10;i++)m["g"+i]=poolSlotVide();
  st[letter]={ordre:["o1","o2","c1","c2","q","r"],
   paires:poolPairesCopie(POOL_PAIRES[0]),m:m};});
 return st;}
var POOL_STATE=poolDefaultState();
POOL2_STATE=poolDefaultState();
var POOL_DEFAULT_JSON=JSON.stringify(POOL_STATE);
/* Résolution d'une poule : les 6 matchs sont toujours écrits
   avec les noms des équipes, projetés selon l'ordre par défaut
   tant qu'ils ne sont pas lancés, figés dès le lancement. */
function resolvePool(letter,pools,state){
 pools=pools||POOLS;state=state||POOL_STATE;
 var seeds=(pools&&pools[letter])||[];
 if(seeds.length<2)return[];
 if(!state[letter]||typeof state[letter]!=="object")
  state[letter]=poolDefaultState()[letter];
 var st=state[letter];
 if(!st.m||typeof st.m!=="object")st.m={};
 /* Ordre des matchs : celui de la taille réelle de la poule.
    Une ancienne sauvegarde (poule de 4 seulement) est complétée
    sans perdre les scores déjà entrés. */
 var ordreDefaut=poolOrdreDefaut(seeds.length);
 var ordre=(Array.isArray(st.ordre)?st.ordre:[]).filter(function(id){
  return ordreDefaut.indexOf(id)>=0;});
 ordreDefaut.forEach(function(id){
  if(ordre.indexOf(id)<0)ordre.push(id);});
 st.ordre=ordre;
 ordre.forEach(function(id){
  if(!st.m[id]||typeof st.m[id]!=="object")st.m[id]=poolSlotVide();});
 if(seeds.length!==4){
  /* Poule de 3 ou 5 : appariements fixes, écrits dès le départ.
     Un match lancé ou terminé fige ses équipes ; les autres
     prennent les oppositions restantes dans l'ordre de rotation. */
  var pairesG=poolAppariements(seeds.length);
  var utiliseesG={},slotsG=ordre.map(function(id,i){
   var mm=st.m[id];
   var slot={id:id,kind:"poule",num:i+1,
    etat:mm.etat,score:mm.score,wo:!!mm.wo,abandon:!!mm.abandon,
    winner:mm.winner,balles:!!mm.balles,lanceA:mm.lanceA,
    duree:mm.duree,
    piste:(typeof mm.piste==="number"&&mm.piste>=1
     &&mm.piste<=poolNbPistes())?mm.piste
     :poolPisteDefaut(letter,i+1,pools),
    pisteManuelle:typeof mm.piste==="number",
    format:mm.format||null,a:null,b:null,aSeed:null,bSeed:null,
    projete:false};
   return slot;});
  function cleG(x,y){return Math.min(x,y)+"-"+Math.max(x,y);}
  function poserG(slot,x,y){
   slot.a=x;slot.b=y;slot.aSeed=seeds.indexOf(x)+1;
   slot.bSeed=seeds.indexOf(y)+1;utiliseesG[cleG(x,y)]=slot.id;}
  slotsG.forEach(function(slot){
   var mm=st.m[slot.id];
   if(seeds.indexOf(mm.a)>=0&&seeds.indexOf(mm.b)>=0&&mm.a!==mm.b
      &&!utiliseesG[cleG(mm.a,mm.b)])poserG(slot,mm.a,mm.b);});
  slotsG.forEach(function(slot){
   if(slot.a)return;
   var paire=pairesG.filter(function(pr){
    return !utiliseesG[cleG(seeds[pr[0]],seeds[pr[1]])];})[0];
   if(paire)poserG(slot,seeds[paire[0]],seeds[paire[1]]);});
  slotsG.forEach(function(slot){
   if(slot.etat!=="termine"&&slot.etat!=="encours")
    slot.etat=(slot.a&&slot.b)?"pret":"attente";
   if(slot.etat==="termine"&&!slot.winner&&slot.a&&slot.b)
    slot.winner=winnerOf([slot.a,slot.b,
     slot.wo?"6-0 6-0":slot.score]);});
  return slotsG;}
 var byId={};
 var slots=st.ordre.map(function(id,i){
  var def=poolSlotDef(id);
  var s={id:id,kind:def.kind,num:i+1,
   etat:st.m[id].etat,score:st.m[id].score,wo:!!st.m[id].wo,
   abandon:!!st.m[id].abandon,
   winner:st.m[id].winner,balles:!!st.m[id].balles,
   lanceA:st.m[id].lanceA,duree:st.m[id].duree,
   piste:(typeof st.m[id].piste==="number"&&st.m[id].piste>=1
    &&st.m[id].piste<=poolNbPistes())?st.m[id].piste
    :poolPisteDefaut(letter,i+1,pools),
   pisteManuelle:typeof st.m[id].piste==="number",
   format:st.m[id].format||null,
   a:null,b:null,aSeed:null,bSeed:null,projete:false};
  byId[id]=s;return s;});
 /* Tous les matchs sont écrits dès le départ, avec les noms des
    équipes : les 6 oppositions de la poule, dans l'ordre par
    défaut de Yann. M3 et M4 sont projetés selon les vainqueurs
    attendus de M1 et M2 (l'équipe la mieux classée de la poule
    gagne), M5 est le match de qualification projeté et M6 le
    dernier restant. Dès qu'un score est entré, la projection
    suit le résultat réel. Un match lancé ou dont le score est
    entré fige ses équipes (a et b sauvegardés) : il ne change
    plus, et les matchs pas encore lancés se réajustent sur les
    oppositions restantes, sans jamais jouer deux fois la même. */
 var toutes=[];
 for(var i=0;i<4;i++)for(var j=i+1;j<4;j++)
  toutes.push([seeds[i],seeds[j]]);
 var utilisees={};
 function cle(x,y){return Math.min(x,y)+"-"+Math.max(x,y);}
 function libre(x,y){return !utilisees[cle(x,y)];}
 function restantes(){
  return toutes.filter(function(p){return libre(p[0],p[1]);});}
 function poser(s,x,y,projete){
  s.a=x;s.b=y;
  s.aSeed=seeds.indexOf(x)+1;s.bSeed=seeds.indexOf(y)+1;
  s.projete=!!projete;utilisees[cle(x,y)]=s.id;}
 function vainqueur(s){
  if(s.etat==="termine"){
   if(s.winner)return s.winner;
   return winnerOf([s.a,s.b,s.wo?"6-0 6-0":s.score]);}
  return seeds.indexOf(s.a)<seeds.indexOf(s.b)?s.a:s.b;}
 function perdant(s){
  var w=vainqueur(s);return w===s.a?s.b:s.a;}
 function pointsProjetes(liste){
  var pts={};seeds.forEach(function(id){pts[id]=0;});
  liste.forEach(function(s){
   if(s.a&&s.b)pts[vainqueur(s)]+=3;});
  return pts;}
 function trierParImportance(paires,pts){
  return paires.slice().sort(function(x,y){
   var mx=Math.max(pts[x[0]],pts[x[1]]),
       my=Math.max(pts[y[0]],pts[y[1]]);
   if(my!==mx)return my-mx;
   var sx=pts[x[0]]+pts[x[1]],sy=pts[y[0]]+pts[y[1]];
   if(sy!==sx)return sy-sx;
   return (seeds.indexOf(x[0])+seeds.indexOf(x[1]))-
          (seeds.indexOf(y[0])+seeds.indexOf(y[1]));});}
 function poserRestante(s,listePoints){
  var choix=trierParImportance(restantes(),
   pointsProjetes(listePoints))[0];
  if(choix)poser(s,choix[0],choix[1],true);}
 /* 1. Matchs figés : lancés ou terminés, équipes sauvegardées */
 slots.forEach(function(s){
  var m=st.m[s.id];
  if(m&&seeds.indexOf(m.a)>=0&&seeds.indexOf(m.b)>=0&&
     m.a!==m.b&&libre(m.a,m.b))poser(s,m.a,m.b,false);});
 /* 2. Les deux premiers matchs, selon l'appariement choisi */
 var ouvertures=slots.filter(function(s){
  return s.kind==="ouverture";});
 var paires=poolPairesOk(st.paires)?st.paires:POOL_PAIRES[0];
 ouvertures.forEach(function(s){
  if(s.a)return;
  var paire=paires[s.id==="o1"?0:1];
  var x=seeds[paire[0]],y=seeds[paire[1]];
  if(libre(x,y))poser(s,x,y,false);
  else poserRestante(s,slots);});
 /* 3. M3 et M4 : vainqueur contre perdant, réels dès que les
    scores sont entrés, projetés avant. Si l'opposition a déjà
    été lancée comme un autre match (ex. M6 lancé en premier),
    le match prend la meilleure opposition restante. */
 var premier=ouvertures[0],second=ouvertures[1];
 var prefs={};
 prefs.c1=[vainqueur(premier),perdant(second)];
 prefs.c2=[vainqueur(second),perdant(premier)];
 var ouverturesFinies=premier.etat==="termine"&&
  second.etat==="termine";
 slots.filter(function(s){return s.kind==="croise";})
 .forEach(function(s){
  if(s.a)return;
  var p=prefs[s.id];
  if(p&&libre(p[0],p[1]))
   poser(s,p[0],p[1],!ouverturesFinies);
  else poserRestante(s,slots);});
 /* 4. M5 et M6 : les deux oppositions restantes, écrites dès le
    départ. M5 est celle qui peut décider de la qualification
    (points réels et projetés des 4 premiers matchs), M6 la
    dernière. Lancés en premier, ils figent leurs équipes et
    les autres matchs s'ajustent sur ce qui reste. */
 ["q","r"].forEach(function(id){
  var s=byId[id];if(!s||s.a)return;
  var quatre=slots.filter(function(x){
   return poolPhase(x.kind)<2;});
  var choix=trierParImportance(restantes(),
   pointsProjetes(quatre))[0];
  if(choix)poser(s,choix[0],choix[1],
   !quatre.every(function(x){return x.etat==="termine";}));});
 slots.forEach(function(s){
  if(!s.a)poserRestante(s,slots);});
 slots.forEach(function(s){
  if(s.etat!=="termine"&&s.etat!=="encours")
   s.etat=(s.a&&s.b)?"pret":"attente";
  if(s.etat==="termine"&&!s.winner)s.winner=vainqueur(s);});
 return slots;}
/* Score compté au classement pour un WO, selon le format :
   9-0 en D (1 set à 9 jeux), 4-0 en F, 10-0 en E, sinon
   6-0 6-0 (ou 4-0 4-0 en C). Toujours dans le sens du
   vainqueur, retourné ici dans l'ordre des équipes. */
function poolWoScoreGagnant(code){
 code=code||"D2";
 if(code==="D1"||code==="D2")return "9-0";
 if(code==="F")return "4-0";
 if(code==="S6")return "6-0";
 if(code==="E")return "10-0";
 if(code==="C1"||code==="C2")return "4-0 4-0";
 return "6-0 6-0";}
function poolFinished(letter,pools,state){
 return resolvePool(letter,pools,state)
  .filter(function(s){return s.etat==="termine"&&s.a&&s.b;})
  .map(function(s){
   var score=s.score;
   if(s.wo){
    var wg=poolWoScoreGagnant(
     typeof matchFormatEffectif==="function"
      ?matchFormatEffectif(s.format,null):"D2");
    score=s.winner===s.a?wg
     :parseScore(wg).map(function(x){return x[1]+"-"+x[0];}).join(" ");}
   return[s.a,s.b,score,s.winner,!!s.abandon];});}
/* Classement de poule : points (3/0), différence de sets, différence de jeux, confrontation directe */
function poolStandings(letter,pools,state){
 pools=pools||POOLS;
 var st={};(pools[letter]||[]).forEach(function(id){st[id]={id:id,pts:0,j:0,v:0,d:0,
  sets:0,setsPlus:0,setsMoins:0,jeux:0,jeuxPlus:0,jeuxMoins:0};});
 var finis=poolFinished(letter,pools,state);
 finis.forEach(function(m){
   if(!st[m[0]]||!st[m[1]])return;
   var w=m[3]||winnerOf(m),l=w===m[0]?m[1]:m[0];
   st[w].pts+=3;st[w].v++;st[l].d++;st[m[0]].j++;st[m[1]].j++;
   parseScore(m[2]).forEach(function(x,xi){
     if(m[4]&&xi===0){
      /* Abandon : le set partiel compte pour le vainqueur */
      st[w].sets++;st[w].setsPlus++;st[l].sets--;st[l].setsMoins++;}
     else if(x[0]>x[1]){st[m[0]].sets++;st[m[0]].setsPlus++;st[m[1]].sets--;st[m[1]].setsMoins++;}
     else if(x[1]>x[0]){st[m[1]].sets++;st[m[1]].setsPlus++;st[m[0]].sets--;st[m[0]].setsMoins++;}
     st[m[0]].jeux+=x[0]-x[1];st[m[1]].jeux+=x[1]-x[0];
     st[m[0]].jeuxPlus+=x[0];st[m[0]].jeuxMoins+=x[1];
     st[m[1]].jeuxPlus+=x[1];st[m[1]].jeuxMoins+=x[0];});
 });
 return Object.values(st).sort(function(a,b){
   if(b.pts!==a.pts)return b.pts-a.pts;
   if(b.sets!==a.sets)return b.sets-a.sets;
   if(b.jeux!==a.jeux)return b.jeux-a.jeux;
   var direct=finis.filter(function(m){return (m[0]===a.id&&m[1]===b.id)||(m[0]===b.id&&m[1]===a.id);})[0];
   if(direct)return (direct[3]||winnerOf(direct))===a.id?-1:1;
   return (pools[letter]||[]).indexOf(a.id)-(pools[letter]||[]).indexOf(b.id);});
}
function esc(s){return s;}
function matchHTML(m,label){
 var w=winnerOf(m);
 return "<div class='match'><div class='mlab'>"+label+"</div>"+
 [m[0],m[1]].map(function(id,i){
   var sets=parseScore(m[2]).map(function(x){return x[i];}).join(" ");
   return "<div class='mrow"+(id===w?" winner":"")+"'><span class='team'>"+teamName(id)+"</span><span class='score'>"+sets+"</span></div>";}).join("")+"</div>";
}
/* Classement de poule en visuel : place, équipe en gros, points en très gros.
   Le premier (turquoise) rejoint les 4 têtes de série en quarts de finale. */
function classementPoulesActif(){
 return typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE&&
  BRACKET_STATE.format&&BRACKET_STATE.format.classementPoules===true;}
function destinationQualifies(){
 var f=typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE
  ?bracketFormatNormalise(BRACKET_STATE.format):null;
 if(f&&f.grandeFormule==="poules-poules")
  return "la 2e phase de poules";
 var taille=f&&typeof bracketTailleDepuisFormat==="function"
  ?bracketTailleDepuisFormat(f):8;
 return taille<=2?"la finale":taille<=4?"les demi-finales"
  :taille<=8?"les quarts de finale"
  :taille<=16?"les huitièmes de finale":"le tableau final";}
function standingsTable(letter,compact){
 var lignes=poolStandings(letter);
 if(!lignes.length)return "<p class='mut'>Aucune poule constituée pour le moment.</p>";
 /* Qualifiés et destination réels de la formule du tournoi :
    jamais « Quarts de finale » quand la formule va en finale
    directe, en demi-finales ou en 2e phase de poules. */
 var fStand=typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE
  ?bracketFormatNormalise(BRACKET_STATE.format):null;
 var nbQual=fStand?fStand.qualifies:1;
 var tailleStand=fStand&&typeof bracketTailleDepuisFormat==="function"
  ?bracketTailleDepuisFormat(fStand):8;
 var destStand=fStand&&fStand.grandeFormule==="poules-poules"
  ?"2e phase de poules"
  :tailleStand<=2?"Finale"
  :tailleStand<=4?"Demi-finales"
  :tailleStand<=8?"Quarts de finale"
  :tailleStand<=16?"Huitièmes de finale":"Tableau final";
 return lignes.map(function(s,i){
  var qual=i<nbQual;
  return "<div class='standrow"+(qual?" qual":"")+"'>"+
   "<span class='rankball'>"+(i+1)+"</span>"+
   "<div><p class='standteam'>"+teamName(s.id)+"</p>"+
   "<p class='standmeta'><span>"+s.v+" victoire"+(s.v>1?"s":"")+" · "+s.d+" défaite"+(s.d>1?"s":"")+"</span>"+
   (compact?"":"<span>Sets "+(s.sets>0?"+":"")+s.sets+" · Jeux "+(s.jeux>0?"+":"")+s.jeux+"</span>")+
   (qual?"<span class='chip t'>"+destStand+"</span>"
    :classementPoulesActif()
     ?"<span class='chip'>Matchs de classement</span>"
     :"<span class='chip'>Pas de classement des poules</span>")+
   "</p></div>"+
   "<div class='standpts'><b>"+s.pts+"</b><span>points</span></div></div>";
 }).join("");
}
/* ================= Écrans ================= */
/* Logos des clubs fournis par Yann, utilisés tels quels. Coquelicot :
   la fleur seule, recadrée depuis sa capture, sur fond noir propre
   comme les autres. USC Lésigny : l'écusson seul sur son fond bleu,
   recadré depuis sa capture, sans le cercle dégradé Instagram.
   Tous les clubs ont maintenant leur logo. */
var CLUB_LOGOS={
 "Carré Padel":[IMG_1,"Logo Carré Padel",0],
 "Aldea Padel":[IMG_2,"Logo Aldea Padel",0],
 "Coquelicot Padel":[IMG_3,"Logo Coquelicot Padel",0],
 "USC Lésigny":[IMG_4,"Logo USC Lésigny",0],
 "Tennis Padel Ozoir":[IMG_5,"Logo Tennis & Padel Ozoir",1],
 "Tennis & Padel Ozoir":[IMG_5,"Logo Tennis & Padel Ozoir",1]};
/* Photo du complexe du club (convocation, confirmation, carte).
   Sources dans donnees-4.js. Club inconnu : photo neutre IMG_6. */
var CLUB_PHOTOS={"Carré Padel":IMG_14,"Aldea Padel":IMG_15,
 "Coquelicot Padel":IMG_16,"USC Lésigny":IMG_17,
 "Tennis Padel Ozoir":IMG_18,"Tennis & Padel Ozoir":IMG_18};
function clubPhoto(club){return CLUB_PHOTOS[club]||IMG_6;}
/* Même photo en adresse publique pour l'e-mail : coller une
   image intégrée de 150 Ko dans Mail serait trop lourd. */
var CLUB_PHOTOS_URL={
 "Carré Padel":"https://www.carrepadel.fr/media/images/gallery/9/big/22.webp",
 "Aldea Padel":"https://aldeapadel.fr/assets/installations-x3IBypZZ.jpg",
 "Coquelicot Padel":"https://poteau-app.com/_f/images/1op1seqs_v9GoYaSQ69n76cDpJZ~645842d0.webp",
 "USC Lésigny":"https://poteau-app.com/_f/images/HuVsR4DCX41gj6LQAfqHq1P80y1~30a97b07.webp"};
function clubPhotoURL(club){return CLUB_PHOTOS_URL[club]||null;}
function clubLogo(club,cls){
 var l=CLUB_LOGOS[club];if(!l)return "";
 return "<img class='clublogo"+(l[2]?" blanc":"")+
  (club==="USC Lésigny"?" lesigny":"")+(cls?" "+cls:"")+
  "' src='"+l[0]+"' alt='"+l[1]+"'>";
}
/* Titre de page : le titre seul. Le logo du club vit dans le menu
   du tournoi sélectionné, jamais répété à droite du titre. */
function head(eyebrow,title,sub){
 return "<div class='shead'><h2 class='stitle'>"+title+"</h2>"+
  (sub?"<p class='ssub'>"+sub+"</p>":"")+"</div>";
}
/* Titre d'écran en très gros sur fond uni bleu nuit, sans photo décorative
   en dessous : le travail remonte juste sous le titre. */
function photoHero(kick,title,sub,club){
 var logo=club?clubLogo(club):"";
 return "<div class='photohero'>"+
  "<div class='titlebar"+(logo?" clubbar":"")+"'><div>"+
  (kick?"<p class='phkick'>"+kick+"</p>":"")+"<h2>"+title+"</h2>"+
  (sub?"<p class='phsub'>"+sub+"</p>":"")+"</div>"+logo+"</div></div>";
}
function photoStrip(title,sub,club){
 var logo=club?clubLogo(club):"";
 return "<div class='photostrip'>"+
  "<div class='stripbar"+(logo?" clubstrip":"")+"'>"+logo+"<div><b>"+title+"</b>"+
  (sub?"<span>"+sub+"</span>":"")+"</div></div></div>";
}
/* Chaque tournoi : grande carte photo, catégorie et état en très gros.
   etatClass : attente (rouge) / fait (vert) / encours (turquoise) */
/* Pastille genre, le même code partout, juste après la catégorie :
   ♂ bleu Hommes, ♀ rose Dames, ♂♀ moitié bleu moitié rose Mixte.
   Le mot n'apparaît plus dans les listes et les cartes ; il reste
   dans le titre au survol et pour les lecteurs d'écran. Genre pas
   encore renseigné : pastille grise « ? ». */
/* Symboles dessinés en SVG, centrés au pixel dans la pastille :
   le caractère ♂/♀ d'une police n'est jamais centré pareil
   d'un appareil à l'autre. */
function genreSymbole(cls){
 var debut="<svg viewBox='0 0 24 24' aria-hidden='true' "+
  "fill='none' stroke='currentColor' stroke-width='2.7' "+
  "stroke-linecap='round' stroke-linejoin='round'>";
 if(cls==="messieurs")
  return debut+"<circle cx='10' cy='14' r='5'/>"+
   "<path d='M13.6 10.4 L18.6 5.4 M14 5.4 h4.6 v4.6'/></svg>";
 if(cls==="dames")
  return debut+"<circle cx='12' cy='8.6' r='5'/>"+
   "<path d='M12 13.6 V20.4 M8.6 17 h6.8'/></svg>";
 if(cls==="mixte")
  return "<svg viewBox='0 0 44 24' aria-hidden='true' "+
   "fill='none' stroke='currentColor' stroke-width='2.7' "+
   "stroke-linecap='round' stroke-linejoin='round'>"+
   "<circle cx='9.4' cy='14' r='4.7'/>"+
   "<path d='M12.8 10.6 L17.4 6 M13.2 6 h4.2 v4.2'/>"+
   "<circle cx='33' cy='8.6' r='4.7'/>"+
   "<path d='M33 13.3 V20.2 M29.8 16.8 h6.4'/></svg>";
 return "<span class='genre-point'>?</span>";}
/* Petite horloge rouge de convocation, comme dans l'ancienne
   application de Yann : réveil à cloches devant chaque heure
   de convocation, partout où elle s'affiche. */
function horlogeConvSVG(){
 return "<span class='horloge-conv' aria-hidden='true'>"+
  "<svg viewBox='0 0 24 24' fill='none'>"+
  "<path d='M5.2 3.4a3.4 3.4 0 0 1 2.5 5.2L5 6.2a3.4 3.4 0 0 1 .2-2.8z' fill='#e23b3b'/>"+
  "<path d='M18.8 3.4a3.4 3.4 0 0 0-2.5 5.2L19 6.2a3.4 3.4 0 0 0-.2-2.8z' fill='#e23b3b'/>"+
  "<path d='M7 18.6 5.4 21M17 18.6 18.6 21' stroke='#e23b3b' stroke-width='2' stroke-linecap='round'/>"+
  "<circle cx='12' cy='13' r='7.4' fill='#ffffff' stroke='#e23b3b' stroke-width='2.1'/>"+
  "<path d='M12 9.2V13l2.7 1.8' stroke='#0a2540' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'/>"+
  "</svg></span>";}
function genreBadge(o,extra){
 if(!o||o.groupe)return "";
 var g=o.genre||"",cls,mot;
 if(g==="Hommes"||g==="Messieurs"){cls="messieurs";mot="Hommes";}
 else if(g==="Dames"){cls="dames";mot="Dames";}
 else if(g==="Mixte"){cls="mixte";mot="Mixte";}
 else if(/^P\d/.test(o.cat||"")){cls="inconnu";
  mot="Genre à renseigner";}
 else return "";
 return "<span class='genre "+cls+(extra?" "+extra:"")+
  "' role='img' aria-label='"+mot+"' title='"+mot+"'>"+
  genreSymbole(cls)+"</span>";
}
/* Choix du genre (Nouveau tournoi, Paramètres du tournoi) :
   la même pastille coloriée que partout — bleu Messieurs,
   rose Dames, mi-moitié Mixte — dans un emplacement de
   largeur fixe, le mot aligné juste à côté. */
function genreChoixHTML(g){
 return "<span class='genre-choix'>"+
  genreBadge({cat:"P250",genre:g})+"</span>"+
  "<span class='genre-mot'>"+g+"</span>";
}
/* L'action d'un tournoi : petit bouton fin au contour turquoise, texte
   court (« Envoyer », « Rentré sur Moja »). Le libellé complet reste en
   aria-label pour dire exactement ce que fait le bouton. */
function tournoiAction(o){
 if(o.ouvrir)return "<button class='actbtn' type='button'"+
  " data-open-tournoi='"+o.ouvrir+"' data-open-ecran='"+
  (o.ecran||"equipes")+"' aria-label='"+o.goLabel+"'>"+
  (o.goShort||o.goLabel)+"</button>";
 if(o.go)return "<button class='actbtn' data-go='"+o.go+"' type='button'"+
  " aria-label='"+o.goLabel+"'>"+(o.goShort||o.goLabel)+"</button>";
 if(o.moja)return "<button class='actbtn' data-moja-done='"+o.moja+"' type='button'"+
  " aria-label='Marquer comme rentré sur Moja'>Rentré sur Moja</button>";
 if(o.relancePaiement)return "<button class='actbtn' data-relance-paiement='"+
  o.relancePaiement+"' type='button' aria-label='Relancer "+
  o.relancePaiement+" pour le paiement en attente'>Relancer</button>";
 return "";
}
function tournoiCard(o){
 var action=tournoiAction(o);
 return "<article class='tcard2 "+o.etatClass+"'"+(o.moja?" data-moja-card='"+o.moja+"'":"")+"><div class='tphoto'><img src='"+o.img+"' alt='"+o.alt+"'>"+
  "<span class='tdate'>"+o.date+"</span>"+
  (o.amount?"<span class='tamount'>"+o.amount+"</span>":"")+
  "</div>"+
  "<div class='tbody'><p class='tcat'>"+o.cat+genreBadge(o)+"</p>"+
  "<div class='clubrow'>"+clubLogo(o.club)+"<p class='tclub'>"+o.club+"</p></div>"+
  "<span class='etat "+o.etatClass+"'>"+o.etat+"</span>"+
  "<p class='tdetail'>"+o.detail+"</p>"+
  (action?"<div class='tbtn'>"+action+"</div>":"")+
  "</div></article>";
}
/* Même tournoi, en ligne fine dans la bande de son club : à gauche la
   date et la catégorie, Messieurs/Dames/Mixte en petit texte coloré ;
   au centre l'état en texte fin avec son point de couleur (rouge = à
   faire, vert = fait), le montant à la suite quand il y en a un, et le
   détail en dessous ; à droite le petit bouton d'action. Le club et son
   logo sont dans la bande au-dessus, pas répétés. */
/* Un tournoi = UN seul bloc, une seule fois. Dedans, ses choses à
   faire en lignes courtes, chacune avec son bouton. Jamais le même
   tournoi répété en plusieurs cases. */
function etatCourt(o){
 return o.etat
  .replace("Paiement en attente depuis 13 jours","Paiement en attente")
  .replace(" — rien à faire","");}
/* Statut sobre de la bande d'un club : le nombre réel d'actions
   en attente dedans, ou « À jour ». Même fonction au premier
   affichage et après « Rentré sur Moja » (refreshClubBands). */
function clubStatusHTML(n){
 if(n>0)return "<span class='clubstatus attente'>"+
  "<span class='clubdot' aria-hidden='true'></span>"+
  n+" à faire"+"</span>";
 return "<span class='clubstatus fait'>"+
  "<span class='clubcheck' aria-hidden='true'>✓</span>À jour</span>";
}
function tournoiRow(bloc){
 var actions=bloc.actions||[bloc];
 /* Colonnes fixes, alignées d'un tournoi à l'autre : le statut,
    le montant (vide quand il n'y en a pas), puis le bouton, tous
    de même largeur. Le montant vit hors du statut pour que
    « Rentré sur Moja » puisse réécrire le statut sans le perdre. */
 return "<article class='tblock "+(bloc.etatClass||"")+
  (bloc.annule?" annule":"")+"'>"+
  "<p class='tblock-title'><span class='tblock-date'>"+
  bloc.dateComplete+"</span>"+
  "<span class='tblock-cat'>"+bloc.cat+genreBadge(bloc)+
  (bloc.annule?annuleBadge():"")+"</span></p>"+
  actions.map(function(o){
   var action=tournoiAction(o);
   return "<div class='tact "+o.etatClass+"'"+
    (o.moja?" data-moja-card='"+o.moja+"'":"")+">"+
    "<span class='etat "+o.etatClass+"'>"+etatCourt(o)+"</span>"+
    "<span class='tact-amount'>"+(o.amount||"")+"</span>"+
    (action||"<span class='tact-none' aria-hidden='true'></span>")+
    "</div>";}).join("")+
  "</article>";
}
/* Teinte douce de chaque club, la même partout : violet très pâle pour
   Carré Padel, vert très pâle pour Aldea Padel, rouge très pâle pour
   Tennis Padel Ozoir, bleu très pâle pour Coquelicot Padel. */
var CLUB_TINTS={"Carré Padel":"carre","Aldea Padel":"aldea",
 "Tennis Padel Ozoir":"ozoir","Tennis & Padel Ozoir":"ozoir",
 "Coquelicot Padel":"coquelicot","USC Lésigny":"lesigny"};
/* Compteurs à droite de la bande du club, en texte fin avec un point de
   couleur : point rouge et actions en attente, total en attente à la
   suite ; point vert quand il n'y a rien à faire ou que c'est reçu. */
function clubMetaHTML(attente,attenteMontant,faitMontant){
 if(attente>0)return "<span class='clubmeta attente'><span><b>"+attente+
  (attente>1?" actions en attente":" action en attente")+"</b>"+
  (attenteMontant>0?" · "+attenteMontant+" € en attente":"")+"</span></span>";
 if(faitMontant>0)return "<span class='clubmeta fait'>"+faitMontant+" € reçus</span>";
 return "<span class='clubmeta fait'>Rien à faire</span>";
}
function clubMeta(items){
 var attente=0,attenteMontant=0,faitMontant=0;
 items.forEach(function(o){
  var montant=o.amount?parseInt(o.amount,10)||0:0;
  if(o.etatClass==="attente"){attente++;attenteMontant+=montant;}
  else faitMontant+=montant;});
 return clubMetaHTML(attente,attenteMontant,faitMontant);
}
/* Version B, regroupée comme Yann l'a demandé : les clubs en premier,
   puis les mois à l'intérieur de chaque club, puis les tournois.
   Clubs par ordre alphabétique, mois dans l'ordre du calendrier.
   Chaque club se replie et se déplie d'un clic sur sa bande.
   Options pour la page d'arrivée « Mes clubs » :
   clubs = tous les clubs de Yann, même sans tournoi en attente ;
   unique = le nombre de tournois compte chaque tournoi une seule fois,
   même s'il a plusieurs actions en attente (une ligne par action) ;
   startClosed = les clubs arrivent repliés, la liste d'abord. */
function tournoiList(items,prefix,options){
 options=options||{};
 var groups=[],byName={};
 function groupFor(name,club,special,tint){
  if(!byName[name]){
   byName[name]={name:name,club:club,special:!!special,
    tint:tint||CLUB_TINTS[name]||"neutre",items:[]};
   groups.push(byName[name]);}
  return byName[name];}
 (options.clubs||[]).forEach(function(club){groupFor(club,club,false);});
 items.forEach(function(o){
  groupFor(o.groupe||o.club,o.groupe?"":o.club,!!o.groupe,o.tint).items.push(o);});
 if(!options.clubs)groups.sort(function(a,b){
  if(a.special!==b.special)return a.special?1:-1;
  return a.name.localeCompare(b.name,"fr");});
 function nbTournois(list){
  if(!options.unique)return list.length;
  var seen={};
  list.forEach(function(o){seen[o.club+"|"+o.cat+"|"+o.genre+"|"+o.date]=true;});
  return Object.keys(seen).length;}
 return groups.map(function(g,gi){
  var months=[],byMonth={};
  g.items.forEach(function(o){
   if(!byMonth[o.mois]){
    byMonth[o.mois]={name:o.mois,ord:o.moisOrd||0,items:[]};
    months.push(byMonth[o.mois]);}
   byMonth[o.mois].items.push(o);});
  months.sort(function(a,b){return a.ord-b.ord;});
  var bodyId=prefix+"-club-"+gi;
  /* Bande propre : logo en colonne fixe, nom, et statut sobre à
     droite — le nombre réel d'actions à faire, ou « À jour ». */
  var nbAFaire=0;
  g.items.forEach(function(o){
   (o.actions||[o]).forEach(function(a){
    if(a.etatClass==="attente")nbAFaire++;});});
  var open=!options.startClosed;
  return "<section class='clubgroup club-"+g.tint+"'>"+
   "<button class='clubband' type='button' data-club-toggle "+
   "data-club-nom='"+g.name+"' "+
   "aria-expanded='"+open+"' aria-controls='"+bodyId+"'"+
   " aria-label='"+g.name+(nbAFaire?", "+nbAFaire+
    (nbAFaire>1?" actions à faire":" action à faire"):", à jour")+"'>"+
   "<span class='clubband-logo'>"+(g.club?clubLogo(g.club):"")+"</span>"+
   "<span class='clubband-main'><span class='clubband-name'>"+g.name+"</span></span>"+
   "<span class='clubband-meta'>"+clubStatusHTML(nbAFaire)+"</span>"+
   "<span class='clubchev' aria-hidden='true'>›</span></button>"+
   "<div class='clubbody' id='"+bodyId+"'"+(open?"":" hidden")+">"+
   (months.length?months.map(function(m){
    return "<div class='monthband'><span>"+m.name+"</span></div>"+
     m.items.map(tournoiRow).join("");}).join("")
    :"<p class='clubempty'>Aucun tournoi au calendrier "+
     "pour ce club.</p>")+
   "</div></section>";}).join("");
}
/* Les deux versions d'une tâche de Mes clubs, mêmes tournois, mêmes données :
   A grandes cartes avec logo (inchangée), B liste simple regroupée par
   club puis par mois. L'interrupteur en haut de Mes clubs montre l'une
   ou l'autre, pour les quatre tâches. */
function bureauVersions(items,prefix){
 return "<div class='tcards bureau-version-a'>"+items.map(tournoiCard).join("")+"</div>"+
  "<div class='tlist bureau-version-b' hidden>"+tournoiList(items,prefix)+"</div>";
}
/* Ligne du temps de la journée : convocation → poules → tableau → finale → clôture */
function timeline(now,label){
 var steps=[["Convocation","9 h 00"],["Poules","9 h 30"],["Tableau","13 h 30"],
  ["Finale","17 h 30"],["Clôture","18 h 40"]];
 return "<div class='timeline'><div class='tlhead'><b>La journée</b><span>"+label+"</span></div>"+
  "<div class='tlsteps'>"+steps.map(function(s,i){
   var cls=i<now?" done":i===now?" now":"";
   var mark=i<now?"✓":(i+1);
   return "<div class='tlstep"+cls+"'><span class='tldot'>"+mark+"</span>"+
    "<span class='tlname'>"+s[0]+"</span><span class='tltime'>"+s[1]+"</span></div>";
  }).join("")+"</div></div>";
}
var SCREENS=[];
function defScreen(id,group,label,html){SCREENS.push({id:id,group:group,label:label,html:html});}

/* 1 — Mes clubs : la première page, la liste des clubs de Yann.
   Chaque club en bande : logo tel quel, nom, teinte pâle propre au club,
   nombre de tournois, actions en attente et total en attente à droite.
   Un clic sur un club le déplie : les mois, puis ses tournois ligne par
   ligne, avec l'état rouge ou vert et le bouton de la tâche à effectuer.
   Les quatre tâches restent en sous-menus dans le menu de gauche :
   convocations, clôtures, indemnisations, classements à rentrer sur Moja.
   Dans chaque tâche, deux affichages à comparer, mêmes tournois des deux
   côtés : Version A grandes cartes avec logo, Version B liste simple.
   Messieurs / Dames / Mixte en toutes lettres, couleur constante, partout.
   Nouveau tournoi n'est pas ici : c'est dans l'onglet Tournois. */
/* Page d'arrivée « Mes clubs » : tous les clubs de Yann, même sans
   tournoi à traiter, et toutes les actions des quatre tâches regroupées
   club par club, mois par mois, dans l'ordre des dates, le rouge d'abord.
   Un tournoi qui a deux actions en attente a deux lignes, une par action :
   le nombre d'actions de la bande est celui des lignes rouges dedans, et
   le total en attente est la somme des montants rouges. */
var MES_CLUBS=["Aldea Padel","Carré Padel","Coquelicot Padel",
 "Tennis Padel Ozoir","USC Lésigny"];
/* Mes clubs, branché sur le vrai calendrier et les vrais états :
   prochains tournois de chaque club, tâches réelles seulement
   (équipes à constituer, convocations à envoyer, indemnité à
   calculer / fiche à envoyer / paiement en attente, classement
   à rentrer sur Moja). Aucun montant, aucune date inventés. */
function mesClubsActions(t){
 /* Tournoi annulé : rien à faire, ni équipes, ni convocation,
    ni indemnité, ni classement Moja. Juste le repère. */
 if(typeof tournoiAnnule==="function"&&tournoiAnnule(t))
  return [{etat:"Tournoi annulé",etatClass:"annule"}];
 var key=calTournoiKey(t);
 var bucket=(typeof TOURNOIS_DATA!=="undefined"&&TOURNOIS_DATA[key])||{};
 var teams=Array.isArray(bucket.teams)?bucket.teams:[];
 var actions=[];
 var jours=Math.round((new Date(t.date+"T12:00:00")-
  new Date(CAL_TODAY+"T12:00:00"))/86400000);
 if(t.date>=CAL_TODAY){
  if(!teams.length){
   actions.push({etat:jours<=21?"Équipes à constituer":"À venir",
    etatClass:jours<=21?"attente":"encours",
    ouvrir:key,ecran:"equipes",
    goLabel:"Ouvrir les équipes de ce tournoi",
    goShort:"Équipes"});}
  else{
   var envois=bucket.conv&&bucket.conv.envois
    ?Object.keys(bucket.conv.envois).length:0;
   var joueurs=teams.length*2;
   if(envois>=joueurs)
    actions.push({etat:"Convocations envoyées ("+envois+"/"+
     joueurs+")",etatClass:"fait"});
   else
    actions.push({etat:"Convocations à envoyer ("+envois+"/"+
     joueurs+")",etatClass:jours<=21?"attente":"encours",
     ouvrir:key,ecran:"convocations",
     goLabel:"Ouvrir la convocation de ce tournoi",
     goShort:"Convocation"});}}
 else{
  var alloc=(typeof allocPour==="function")?allocPour(t):null;
  if(alloc){
   if(alloc.salaire)
    actions.push({etat:"Dans le salaire",etatClass:"fait"});
   else if(!alloc.connu)
    actions.push({etat:"Indemnité à calculer",
     etatClass:"attente",go:"indemnites",
     goLabel:"Ouvrir Mes indemnités",goShort:"Indemnités"});
   else if(alloc.statut==="aenvoyer")
    actions.push({etat:"Fiche d'indemnité à envoyer",
     etatClass:"attente",amount:fmtEuros(alloc.montant),
     go:"indemnites",goLabel:"Ouvrir Mes indemnités",
     goShort:"Indemnités"});
   else if(alloc.statut==="attente"||alloc.statut==="partiel")
    actions.push({etat:"Paiement en attente",
     etatClass:"attente",amount:fmtEuros(alloc.reste),
     go:"indemnites",goLabel:"Ouvrir Mes indemnités",
     goShort:"Indemnités"});
   else if(alloc.statut==="recu")
    actions.push({etat:"Indemnité reçue",etatClass:"fait",
     amount:fmtEuros(alloc.montant)});}
  var bracket=bucket.bracket||{};
  var par=(bracket.parTaille||{})[bracket.taille]||{};
  var finaleFinie=par.f1&&par.f1.etat==="termine";
  var dejaMoja=typeof mojaDone!=="undefined"&&mojaDone&&mojaDone[key];
  if(finaleFinie&&dejaMoja)
   actions.push({etat:"Classement rentré sur Moja",
    etatClass:"fait"});
  else if(finaleFinie)
   actions.push({etat:"Classement à rentrer sur Moja",
    etatClass:"attente",moja:key});
  else if(teams.length)
   actions.push({etat:"Tournoi passé, finale pas terminée "+
    "dans Padel+",etatClass:"encours",ouvrir:key,
    ecran:(bracket.format&&bracketFormatNormalise(bracket.format)
     .grandeFormule==="poules-poules")?"poules":"tirage",
    goLabel:(bracket.format&&bracketFormatNormalise(bracket.format)
     .grandeFormule==="poules-poules")
     ?"Ouvrir les poules de ce tournoi"
     :"Ouvrir le tableau de ce tournoi",
    goShort:(bracket.format&&bracketFormatNormalise(bracket.format)
     .grandeFormule==="poules-poules")?"Poules":"Tableau"});}
 return actions;}
function mesClubsHTML(){
 if(typeof CAL_TOURNOIS==="undefined")
  return "<p class='clubempty'>Calendrier en cours de chargement.</p>";
 if(typeof synchroniserBucket==="function")synchroniserBucket();
 var blocs=[];
 var parClub={};
 CAL_TOURNOIS.slice().sort(function(a,b){
  return a.date<b.date?-1:a.date>b.date?1:0;}).forEach(function(t){
  var club=clubIndemNom(t.club);
  var actions=mesClubsActions(t);
  var aFaire=actions.some(function(a){
   return a.etatClass==="attente";});
  /* Passés : seulement s'il reste quelque chose à faire, ou
     récents (45 jours). À venir : les 6 prochains par club. */
  if(t.date<CAL_TODAY&&!aFaire){
   var jours=Math.round((new Date(CAL_TODAY+"T12:00:00")-
    new Date(t.date+"T12:00:00"))/86400000);
   if(jours>45)return;}
  if(t.date>=CAL_TODAY){
   parClub[club]=(parClub[club]||0)+1;
   if(parClub[club]>6)return;}
  var p=t.date.split("-"),d=new Date(+p[0],+p[1]-1,+p[2],12);
  var jourNom=CAL_JOURS[(d.getDay()+6)%7];
  blocs.push({club:club,cat:t.cat,genre:t.genre,
   mois:CAL_MOIS[+p[1]-1].charAt(0).toUpperCase()+
    CAL_MOIS[+p[1]-1].slice(1)+" "+p[0],
   moisOrd:(+p[0])*12+(+p[1]),
   dateComplete:jourNom.charAt(0).toUpperCase()+
    jourNom.slice(1)+" "+(+p[2])+" "+CAL_MOIS[+p[1]-1]+
    (t.date===CAL_TODAY?" · aujourd'hui":""),
   annule:tournoiAnnule(t),
   etatClass:aFaire?"attente":"fait",actions:actions});});
 return tournoiList(blocs,"mesclubs",
  {clubs:MES_CLUBS,unique:true,startClosed:true});
}
var mesClubsOuverts={};
function renderMesClubs(){
 var zone=document.getElementById("mesClubsZone");
 if(!zone)return;
 /* Garder les clubs dépliés tels que Yann les a laissés. */
 zone.querySelectorAll("[data-club-toggle]").forEach(function(b){
  var nom=b.getAttribute("data-club-nom");
  if(nom)mesClubsOuverts[nom]=
   b.getAttribute("aria-expanded")==="true";});
 zone.innerHTML=mesClubsHTML();
 zone.querySelectorAll("[data-club-toggle]").forEach(function(b){
  var nom=b.getAttribute("data-club-nom");
  if(nom&&mesClubsOuverts[nom]){
   b.setAttribute("aria-expanded","true");
   var body=document.getElementById(
    b.getAttribute("aria-controls"));
   if(body)body.hidden=false;}});
}
defScreen("afaire","Mes clubs","Mes clubs",
 /* Radicalement simple : le titre, puis les clubs. Rien d'autre.
    Un point rouge discret sur un club dit qu'il y a quelque chose
    à faire dedans ; un clic le déplie. */
 photoHero("","Mes clubs","")+
 "<section class='bureaupanel' role='tabpanel' data-bureau-panel='clubs'>"+
 "<div class='tlist' id='mesClubsZone'></div>"+
 "<button class='btn ghost fichesclubs' type='button' "+
 "data-go='indemnites' data-go-panel='clubs'><span>Fiches des clubs : adresse, e-mail, "+
 "indemnité, balles</span><span class='ficheschev' "+
 "aria-hidden='true'>›</span></button></section>");



/* 1 bis — Calendrier : tous les tournois de Yann, mois par mois,
   comme le calendrier de l'iPhone. Une case par jour, lundi à
   dimanche, aujourd'hui entouré. Chaque tournoi est une pastille
   à la couleur de son club : Aldea vert lime, Carré violet,
   Coquelicot turquoise, Ozoir rouge, USC Lésigny bleu nuit.
   Le mois affiché se copie en texte propre, prêt à coller dans
   WhatsApp ou à envoyer par mail aux joueurs. */
/* Vrais tournois de Yann, récupérés sur Moja (captures du
   15 décembre 2026), avec les indications lues sur Moja :
   numéro d'homologation, nombre d'inscrits vu sur Moja et
   paiement Ten'Up obligatoire quand Moja l'indique. Ces
   indications vivent dans la fiche du tournoi (un clic sur
   la pastille), pas dans le texte du calendrier envoyé aux
   joueurs. Plus de Matinée / Journée / Soirée (Yann
   18/12) : l'heure suffit, elle dit la même chose sans
   doublon. Horaires « 9 h 30 / 14 h 30 » pour Aldea,
   gardés tels quels. Rien n'est inventé. */
var CAL_TOURNOIS=[
 {date:"2026-11-19",cat:"P50",genre:"Hommes",club:"Tennis & Padel Ozoir",
  homologation:"P 2027 57 77 0182 00310293",inscrits:2,tenupObligatoire:true},
 {date:"2026-12-10",cat:"P100",genre:"Hommes",club:"Tennis & Padel Ozoir",
  homologation:"P 2027 57 77 0182 00310303",inscrits:2,tenupObligatoire:true},
 {date:"2026-12-12",cat:"P250",genre:"",club:"USC Lésigny",
  homologation:"P 2027 57 77 0353 00330024",inscrits:0,tenupObligatoire:false},
 {date:"2026-12-18",cat:"P100",genre:"",club:"USC Lésigny",
  homologation:"P 2027 57 77 0353 00330031",inscrits:0,tenupObligatoire:false},
 {date:"2026-12-19",cat:"P500",genre:"Hommes",club:"USC Lésigny",
  homologation:"P 2027 57 77 0353 00330032",inscrits:0,tenupObligatoire:false},
 {date:"2026-12-20",cat:"P100",genre:"Mixte",heureDebut:"09:00",club:"Tennis & Padel Ozoir",
  homologation:"P 2027 57 77 0182 00320718",inscrits:8,tenupObligatoire:true},
 {date:"2026-12-27",cat:"P250",genre:"Hommes",club:"Carré Padel",
  homologation:"P 2027 57 77 8007 00327725",inscrits:2,tenupObligatoire:false},
 {date:"2026-12-28",cat:"P500",genre:"Hommes",club:"Carré Padel",
  homologation:"P 2027 57 77 8007 00327726",inscrits:10,tenupObligatoire:false},
 {date:"2027-01-07",cat:"P250",genre:"Hommes",moment:"9 h 30 / 14 h 30",heureDebut:"09:30",club:"Aldea Padel",
  homologation:"P 2027 57 91 0512 00346300",inscrits:0,tenupObligatoire:true},
 {date:"2027-01-14",cat:"P500",genre:"Hommes",moment:"9 h 30 / 14 h 30",heureDebut:"09:30",club:"Aldea Padel",
  homologation:"P 2027 57 91 0512 00346303",inscrits:0,tenupObligatoire:true},
 {date:"2027-01-21",cat:"P250",genre:"Hommes",moment:"9 h 30 / 14 h 30",heureDebut:"09:30",club:"Aldea Padel",
  homologation:"P 2027 57 91 0512 00346302",inscrits:0,tenupObligatoire:true},
 {date:"2027-01-28",cat:"P500",genre:"Hommes",moment:"9 h 30 / 14 h 30",heureDebut:"09:30",club:"Aldea Padel",
  homologation:"P 2027 57 91 0512 00346304",inscrits:0,tenupObligatoire:true}];
/* Les 12 tournois Moja ci-dessus sont la base. Un tournoi créé dans
   « Nouveau tournoi » s'ajoute à cette même liste : il apparaît donc
   à la fois dans Mes tournois et au Calendrier, sauvegardé à la
   seconde comme tout le reste. */
var CAL_BASE=CAL_TOURNOIS.slice();
var CREATED_TOURNOIS=[];
/* Tournois supprimés définitivement par Yann (erreur, doublon) :
   le repère vit dans tournoiDetails.supprimes, sauvegardé comme
   le reste. Le tournoi disparaît partout à la fois — Mes
   tournois, Calendrier, Mes indemnités, Mes clubs, Vue TV —
   parce que toutes ces listes partent de CAL_TOURNOIS. Ce
   n'est pas « Annuler ce tournoi » : il ne reste aucune ligne.
   Annuler en haut, juste après, peut le remettre. */
function tournoiSupprimeKey(key){
 if(tournoiDetails.supprimes&&tournoiDetails.supprimes[key])
  return true;
 /* Ancien format : après un changement de date/catégorie dans
    Paramètres, la suppression a pu être rangée sous la nouvelle
    clé, avec l'origine dans params._base. Elle doit rester
    supprimée sous sa clé stable d'origine. */
 var byId=tournoiDetails.byId||{};
 return Object.keys(byId).some(function(k){
  var d=byId[k];
  return d&&d.params&&d.params._base===key&&
   tournoiDetails.supprimes&&tournoiDetails.supprimes[k];});}
/* Champs d'identité d'un tournoi, modifiables par Yann partout
   (fiche Calendrier, Paramètres du tournoi) : club, catégorie,
   genre, date, période, heure. La correction est rangée dans
   tournoiDetails.byId[clé stable].params, sauvegardée à
   l'instant et copiée sur Supabase comme le reste. La clé ne
   change JAMAIS quand on corrige : équipes, scores, paiements,
   indemnités, annulation et compartiment suivent tout seuls. */
var TOURNOI_CHAMPS_IDENTITE=["cat","genre","club","date","moment",
 "heureDebut","pistes","terrains","qualifies","matchsClassement",
 "formatMatch","meilleursSeconds","meilleursMode",
 "meilleursFormat","equipes","tetes","poules","poulesLabel",
 "grandeFormule","format"];
function tournoiParamsPourCle(key){
 var byId=(typeof tournoiDetails!=="undefined"&&
  tournoiDetails.byId)||{};
 if(byId[key]&&byId[key].params)return byId[key].params;
 /* Ancien format : params rangés sous la clé après changement,
    origine dans _base. */
 var trouve=null;
 Object.keys(byId).forEach(function(k){
  var d=byId[k];
  if(!trouve&&d&&d.params&&d.params._base===key)
   trouve=d.params;});
 return trouve;}
/* Anciennes sauvegardes : un changement de date/catégorie dans
   Paramètres déplaçait la clé du tournoi. On ramène tout sous
   la clé stable d'origine, sans rien perdre : fiche, annulation,
   suppression, indemnité, compartiment équipes/scores. */
function migrerClesTournoisAnciennes(st){
 var alias={};
 Object.keys(tournoiDetails.byId||{}).forEach(function(k){
  var d=tournoiDetails.byId[k];
  if(d&&d.params&&d.params._base&&d.params._base!==k)
   alias[k]=d.params._base;});
 Object.keys(alias).forEach(function(k){
  var base=alias[k],src=tournoiDetails.byId[k];
  var dst=tournoiDetails.byId[base]||
   (tournoiDetails.byId[base]={link:"",courts:""});
  Object.keys(src).forEach(function(f){
   if(f==="params"){
    dst.params={};
    var ancien=(tournoiDetails.byId[base].params)||{};
    Object.keys(ancien).forEach(function(x){
     dst.params[x]=ancien[x];});
    Object.keys(src.params).forEach(function(x){
     dst.params[x]=src.params[x];});
   }else if(src[f]&&!dst[f])dst[f]=src[f];});
  delete tournoiDetails.byId[k];
  if(tournoiDetails.supprimes&&tournoiDetails.supprimes[k]){
   tournoiDetails.supprimes[base]=true;
   delete tournoiDetails.supprimes[k];}
  if(typeof indemnitesState!=="undefined"&&
     indemnitesState.byKey&&indemnitesState.byKey[k]){
   if(!indemnitesState.byKey[base])
    indemnitesState.byKey[base]=indemnitesState.byKey[k];
   delete indemnitesState.byKey[k];}
  if(st&&st.tournoisData&&st.tournoisData[k]){
   if(!st.tournoisData[base])
    st.tournoisData[base]=st.tournoisData[k];
   delete st.tournoisData[k];}
  if(st&&st.openTournoi===k)st.openTournoi=base;
  if(st&&Array.isArray(st.mojaDone))
   st.mojaDone=st.mojaDone.map(function(id){
    return id===k?base:id;});
  if(typeof clubsIndemState!=="undefined"&&
     clubsIndemState.fiche&&
     clubsIndemState.fiche.tournoiKey===k)
   clubsIndemState.fiche.tournoiKey=base;});}
function rebuildTournois(){
 function preparer(orig,base){
  var t={};
  Object.keys(orig).forEach(function(k){t[k]=orig[k];});
  /* Clé stable : pour un tournoi Moja, son identité d'origine
     date|catégorie, même si Yann corrige ensuite la date ou la
     catégorie. Les anciennes sauvegardes gardent donc leurs
     compartiments et indemnités à la même clé. */
  if(base&&!t.id)t.id=orig.date+"|"+orig.cat;
  var params=tournoiParamsPourCle(calTournoiKey(t));
  if(params)TOURNOI_CHAMPS_IDENTITE.forEach(function(k){
   if(params[k]!=null)t[k]=params[k];});
  /* Anciennes sauvegardes : la période Matinée / Journée /
     Soirée disparaît partout, l'heure suffit. Les horaires
     du type « 9 h 30 / 14 h 30 » restent, ce sont des heures. */
  if(["Matinée","Journée","Soirée"].indexOf(t.moment)>=0)
   t.moment="";
  return t;}
 CAL_TOURNOIS=CAL_BASE.map(function(t){return preparer(t,true);})
  .concat(CREATED_TOURNOIS.map(function(t){
   return preparer(t,false);}))
  .filter(function(t){
   return !tournoiSupprimeKey(calTournoiKey(t));});}
function calTournoiKey(t){return t.id||(t.date+"|"+t.cat);}
function calTournoiByKey(key){
 return CAL_TOURNOIS.filter(function(t){return calTournoiKey(t)===key;})[0]||null;}
/* Ce que Yann renseigne lui-même dans la fiche d'un tournoi :
   son numéro de juge-arbitre (le même pour tous ses tournois),
   et pour chaque tournoi son lien d'inscription Ten'Up et le
   nombre de pistes mises à disposition. Rien n'est inventé :
   tant que ce n'est pas saisi, la fiche dit « À renseigner ».
   Sauvegardé à l'instant, comme tout le reste (collectState). */
var tournoiDetails={phone:"",email:"",byId:{},supprimes:{}};
rebuildTournois();
function tournoiDetailFor(key){
 if(!tournoiDetails.byId[key])tournoiDetails.byId[key]={link:"",courts:""};
 return tournoiDetails.byId[key];}
/* Lecture seule : ouvrir une fiche ne doit rien créer ni rien
   sauvegarder de nouveau, donc pas d'entrée vide dans l'état. */
function tournoiDetailRead(key){
 return tournoiDetails.byId[key]||{link:"",courts:""};}
/* Coordonnées publiques officielles des clubs, vérifiées le
   18 décembre 2026 sur les sites des clubs / Ten'Up / fiches
   tournois publiques. Rien d'inventé, aucun contact personnel
   des fiches d'indemnité ne part vers les joueurs.
   Carré : carrepadel.fr contact + mentions légales.
   Aldea : aldeapadel.fr/contact.
   Coquelicot : pas de site officiel trouvé ; adresse, téléphone
   et e-mail publics des fiches tournois / annuaires du club.
   Ozoir : fiche Ten'Up du P100 Mixte du 20/12/2026 + e-mail
   public FFT du club.
   Lésigny : site USCL Tennis et Padel, page contact. */
var CLUBS_PUBLICS={
 "Carré Padel":{adresse:"70 avenue Albert Einstein, 77550 Moissy-Cramayel",
  tel:"07 78 78 94 06",tel2:"01 86 70 80 70",
  email:"contact@carrepadel.fr"},
 "Aldea Padel":{adresse:"Centre commercial Carrefour, route de Villoison, Porte Prune, 91100 Villabé",
  tel:"01 89 40 64 10",email:"contact@aldeapadel.fr"},
 "Coquelicot Padel":{adresse:"3 allée des Coquelicots, 94470 Boissy-Saint-Léger",
  tel:"06 89 97 57 83",email:"padelcoquelicot@gmail.com"},
 "Tennis Padel Ozoir":{adresse:"3 allée du Cèdre, 77330 Ozoir-la-Ferrière",
  tel:"07 43 65 39 52",tel2:"01 60 02 75 14",email:"tco@fft.fr"},
 "Tennis & Padel Ozoir":{adresse:"3 allée du Cèdre, 77330 Ozoir-la-Ferrière",
  tel:"07 43 65 39 52",tel2:"01 60 02 75 14",email:"tco@fft.fr"},
 "USC Lésigny":{adresse:"Complexe de l'Entre Deux Parcs, avenue des Hyverneaux, 77150 Lésigny",
  tel:"07 45 25 33 49",email:"tc.lesigny@fft.fr"}};
function clubPublic(nom){return CLUBS_PUBLICS[nom]||null;}
/* Pistes par défaut par club, données par Yann le 18/12/2026 :
   Carré Padel 4, Aldea 6, Coquelicot 4, Tennis Padel Ozoir 3,
   USC Lésigny 2. Appliquées à la création (Nouveau tournoi et
   Calendrier) et affichées quand un tournoi n'a pas encore de
   nombre choisi. Un nombre choisi par Yann gagne toujours :
   les tournois existants ne sont jamais écrasés, et tout reste
   modifiable ensuite (fiche, Paramètres du tournoi). */
var CLUB_PISTES_DEFAUT={"Carré Padel":"4","Aldea Padel":"6",
 "Coquelicot Padel":"4","Tennis Padel Ozoir":"3",
 "Tennis & Padel Ozoir":"3","USC Lésigny":"2"};
function pistesDefautClub(club){
 return CLUB_PISTES_DEFAUT[String(club||"").split(" — ")[0]]||null;}
function pistesTournoi(t){
 if(!t)return null;
 var detail=tournoiDetailRead(calTournoiKey(t));
 return String(t.pistes||t.terrains||detail.courts||
  pistesDefautClub(t.club)||"")||null;}
/* Coordonnées publiques du juge-arbitre, fiche Ten'Up du
   P100 Mixte Ozoir du 20/12/2026. Modifiables dans la fiche :
   ce que Yann saisit remplace toujours ces valeurs. */
var JA_PUBLIC={nom:"Yann HERVÉ",tel:"06 10 21 11 15",
 email:"herveyann77@yahoo.com"};
function jaPhone(){return tournoiDetails.phone||JA_PUBLIC.tel;}
function jaEmail(){return tournoiDetails.email||JA_PUBLIC.email;}
/* Envoi groupé (correction 18/12) : Yann en destinataire
   principal (preuve d'envoi, Mail refuse parfois un champ
   À vide), joueurs en copie cachée. Chaque adresse est
   encodée séparément et les virgules restent lisibles :
   encoder la liste entière donnait %2C entre adresses,
   Mail lisait une seule adresse invalide et personne ne
   recevait le message groupé. */
function nettoyerEmail(m){
 var s=String(m||"").trim().toLowerCase()
  .replace(/^mailto:/,"").replace(/\s+/g,"");
 var trouve=s.match(/[^,;<>]+@[^,;<>]+/);
 s=trouve?trouve[0]:"";
 return s.replace(/[.,;]+$/,"");}
function adressesPropres(mails){
 var vus={},out=[];
 (mails||[]).forEach(function(m){
  m=nettoyerEmail(m);
  if(m&&m!=="yann.padel@icloud.com"&&!vus[m]){
   vus[m]=true;out.push(m);}});
 return out;}
function mailtoGroupe(mails,objet,corps){
 /* @ jamais code %40 dans la liste Cci : Mail sur iPad
    peut ne pas relire une liste codee et vider la copie
    cachee, Yann recoit sa copie en A et les joueurs rien. */
 var bcc=adressesPropres(mails).map(function(m){
  return encodeURIComponent(m).replace(/%40/g,"@");});
 return "mailto:yann.padel@icloud.com?"+
  (bcc.length?"bcc="+bcc.join(",")+"&":"")+
  "subject="+encodeURIComponent(objet||"")+
  (corps?"&body="+encodeURIComponent(corps):"");}
/* Mention RGPD complète, en bas de chaque e-mail / message
   aux joueurs (Yann, 18/12). Convocation d'un tournoi où le
   joueur est inscrit : organisation, cette mention suffit.
   Hors tournoi (calendrier, publicité, Tous les joueurs) :
   seuls les joueurs avec Accord coché reçoivent. */
function rgpdTexte(){
 return "\n\n—\nProtection des données (RGPD) : responsable "+
  "du traitement : Yann HERVÉ, juge-arbitre. Vos données "+
  "(nom, coordonnées, classement, licence) sont utilisées "+
  "uniquement pour l'organisation des tournois de padel et "+
  "ne sont jamais cédées à des tiers. Vous disposez d'un "+
  "droit d'accès, de rectification, de suppression et "+
  "d'opposition, en écrivant à Yann HERVÉ "+
  "(06 10 21 11 15 / herveyann77@yahoo.com / "+
  "yann.padel@icloud.com). Conservation : 3 ans. Vous "+
  "pouvez aussi saisir la CNIL (www.cnil.fr).";}
function rgpdHTML(){
 return "<p class='convgdpr'>"+rgpdTexte().replace(/^\n\n—\n/,"")+"</p>";}
/* Liens Ten'Up vérifiés publiquement, un par un. Les autres
   tournois gardent le champ lien à coller dans la fiche :
   aucun lien deviné. */
var TENUP_VERIFIES={
 "2026-12-19|P500|USC Lésigny":
  {link:"https://tenup.fft.fr/tournoi/330032",genre:"Hommes",
   tarif:"25 €",balles:"TECNIFIBRE Padel Tour",
   note:"Inscription uniquement via l'application PADEL MATCH",
   contact:"Contact club : Laurent, 06 64 54 75 98"},
 "2026-12-20|P100|Tennis Padel Ozoir":
  {link:"https://tenup.fft.fr/tournoi/320718",genre:"Mixte",
   tarif:"25 €",balles:"HEAD Padel Pro"},
 "2026-12-27|P250|Carré Padel":
  {link:"https://tenup.fft.fr/tournoi/327725",genre:"Hommes",
   tarif:"25 €",balles:"SIUX Neo",
   note:"Inscription uniquement via l'application CARRÉ PADEL"},
 "2026-12-28|P500|Carré Padel":
  {link:"https://tenup.fft.fr/tournoi/327726",genre:"Hommes",
   tarif:"25 €",balles:"SIUX Neo",
   note:"Inscription uniquement via l'application CARRÉ PADEL"},
 "2027-01-07|P250|Aldea Padel":
  {link:"https://tenup.fft.fr/tournoi/346300",genre:"Hommes",
   tarif:"25 €",balles:"BABOLAT Court"},
 "2027-01-14|P500|Aldea Padel":
  {link:"https://tenup.fft.fr/tournoi/346303",genre:"Hommes",
   tarif:"25 €",balles:""},
 "2027-01-21|P250|Aldea Padel":
  {link:"https://tenup.fft.fr/tournoi/346302",genre:"Hommes",
   tarif:"25 €",balles:""},
 "2027-01-28|P500|Aldea Padel":
  {link:"https://tenup.fft.fr/tournoi/346304",genre:"Hommes",
   tarif:"25 €",balles:""}};
function tournoiTenupVerifie(t){
 return TENUP_VERIFIES[t.date+"|"+t.cat+"|"+clubIndemNom(t.club)]||null;}
function tenupLignesJoueurs(t){
 var v=tournoiTenupVerifie(t);if(!v)return [];
 var l=["Tarif : "+v.tarif+(v.balles?" · Balles : "+v.balles:"")];
 if(v.note)l.push(v.note);
 if(v.contact)l.push(v.contact);
 return l;}
function tournoiLinkTenup(t,detail){
 return (detail&&detail.link)||
  (tournoiTenupVerifie(t)||{}).link||"";}
/* Tournoi annulé : un simple repère dans la fiche du tournoi
   (tournoiDetails, sauvegardé comme le reste). Le tournoi reste
   au Calendrier et dans Mes tournois, avec ses équipes, ses
   scores et ses paiements : rien n'est supprimé, et retirer
   l'annulation remet tout comme avant. */
function tournoiAnnule(t){
 return !!(t&&tournoiDetailRead(calTournoiKey(t)).annule);}
function annuleBadge(){
 return "<span class='annule-badge'>Annulé</span>";}
/* USC Lésigny : les tournois sont compris dans le salaire de
   Yann, donc sans indemnité par défaut — uniquement pour
   Lésigny. Exception par tournoi : Yann coche « Indemnité
   pour ce tournoi » dans Mes indemnités, et ce tournoi-là
   repasse en indemnité normale (moitié des recettes).
   Le repère vit dans tournoiDetails, sauvegardé comme le
   reste, Annuler en haut peut défaire. Un tournoi annulé
   reste « Annulé », jamais « Dans le salaire ». */
function tournoiLesigny(t){
 return !!(t&&clubIndemNom(t.club)==="USC Lésigny");}
function indemniteExceptionLesigny(t){
 return !!(t&&tournoiLesigny(t)&&
  tournoiDetailRead(calTournoiKey(t)).indemniteException);}
function tournoiDansSalaire(t){
 return tournoiLesigny(t)&&!indemniteExceptionLesigny(t)&&
  !tournoiAnnule(t);}
/* Annuler / rétablir en un seul clic, sans confirmation.
   Sauvegardé à l'instant ; Annuler en haut peut défaire. */
function basculerAnnule(key){
 var t=calTournoiByKey(key);if(!t)return false;
 var detail=tournoiDetailFor(key);
 var annule=!detail.annule;
 if(annule)detail.annule=true;else delete detail.annule;
 renderCalendar();
 renderMesTournois();
 renderOpenTournoi();
 /* Logique annulé partout : indemnités, Mes clubs et Vue TV
    suivent à l'instant, sans que Yann ait à le découvrir. */
 indAllocCache=null;
 if(typeof renderIndemnites==="function")renderIndemnites();
 if(typeof renderMesClubs==="function")renderMesClubs();
 if(typeof renderTV==="function")renderTV();
 if(tdOpenKey===key)renderTournoiDetail();
 toast(annule
  ?"Tournoi annulé : "+tournoiNom(t)+", "+
   tdDateComplete(t).toLowerCase()+
   ". Il reste au Calendrier, données "+
   "conservées — sauvegardé à l'instant, Annuler en haut peut défaire."
  :"Annulation retirée : "+tournoiNom(t)+", "+
   tdDateComplete(t).toLowerCase()+
   ". Le tournoi est rétabli — sauvegardé à l'instant, "+
   "Annuler en haut peut défaire.",6200);
 saveState();
 return true;}
/* ===== Confirmation claire, doublon, suppression définitive,
   appui long partout (demande Yann, 17/12) =====
   - Créer un tournoi qui ressemble à un tournoi déjà là
     (même club, même jour, même catégorie) : avertissement
     avant, Yann choisit — ouvrir l'existant, créer quand
     même, ou ne rien créer. Jamais de doublon en silence.
   - Supprimer = définitivement : le tournoi disparaît de
     partout, ce n'est pas « Annuler ce tournoi ». Confirmation
     claire avant, dans une fenêtre qui dit exactement ce qui
     va se passer. Annuler en haut, juste après, peut remettre.
   - Appui long sur quasiment tout : un menu d'options selon
     l'élément touché — tournoi, équipe, joueur, match de
     poule, match du tableau, match du Planning, destinataire
     de convocation — avec toujours « Supprimer » dedans. */
var confirmActionFn=null,confirmExtraFn=null,confirmNonFn=null;
function confirmerAction(o){
 var ov=document.getElementById("confirmOverlay");
 if(!ov){
  ov=document.createElement("div");
  ov.className="reset-overlay confirm-overlay";
  ov.id="confirmOverlay";ov.hidden=true;
  ov.innerHTML="<section class='reset-panel confirm-panel' "+
   "role='alertdialog' aria-modal='true' "+
   "aria-labelledby='confirmTitle'>"+
   "<h3 id='confirmTitle'></h3><p id='confirmTexte'></p>"+
   "<div class='confirm-btns'>"+
   "<button type='button' class='confirm-extra' "+
   "id='confirmExtra' hidden></button>"+
   "<button type='button' class='reset-garder' "+
   "id='confirmNon'></button>"+
   "<button type='button' class='reset-oui' "+
   "id='confirmOui'></button></div></section>";
  document.body.appendChild(ov);
  ov.addEventListener("click",function(e){
   if(e.target===ov){ov.hidden=true;
    confirmActionFn=null;confirmExtraFn=null;confirmNonFn=null;}});
  ov.addEventListener("keydown",function(e){
   if(e.key==="Escape"){ov.hidden=true;
    confirmActionFn=null;confirmExtraFn=null;confirmNonFn=null;}});
  document.getElementById("confirmNon")
   .addEventListener("click",function(){
    ov.hidden=true;var f=confirmNonFn;
    confirmActionFn=null;confirmExtraFn=null;confirmNonFn=null;
    if(f)f();});
  document.getElementById("confirmOui")
   .addEventListener("click",function(){
    ov.hidden=true;var f=confirmActionFn;
    confirmActionFn=null;confirmExtraFn=null;confirmNonFn=null;
    if(f)f();});
  document.getElementById("confirmExtra")
   .addEventListener("click",function(){
    ov.hidden=true;var f=confirmExtraFn;
    confirmActionFn=null;confirmExtraFn=null;confirmNonFn=null;
    if(f)f();});}
 document.getElementById("confirmTitle").textContent=o.titre;
 document.getElementById("confirmTexte").textContent=o.texte;
 var oui=document.getElementById("confirmOui");
 oui.textContent=o.oui||"Oui";
 oui.className=o.danger===false?"confirm-oui-ok":"reset-oui";
 document.getElementById("confirmNon").textContent=
  o.non||"Non, garder";
 var extra=document.getElementById("confirmExtra");
 extra.hidden=!o.extra;
 if(o.extra)extra.textContent=o.extra;
 confirmActionFn=o.onOui||null;
 confirmExtraFn=o.onExtra||null;
 confirmNonFn=o.onNon||null;
 ov.hidden=false;
 (o.focusOui?oui:document.getElementById("confirmNon")).focus();}
/* Le tournoi déjà là qui ressemble à celui qu'on crée :
   même club, même jour, même catégorie, genre compatible.
   La période peut différer (Matinée contre Journée) : c'est
   exactement le doublon de Yann le dimanche 20 décembre. */
function tournoiDoublonCandidat(cand,excludeKey){
 if(!cand||!cand.date||!cand.club)return null;
 var trouves=CAL_TOURNOIS.filter(function(t){
  return calTournoiKey(t)!==excludeKey&&
   t.date===cand.date&&t.club===cand.club&&
   (!cand.cat||t.cat===cand.cat)&&
   (!t.genre||!cand.genre||t.genre===cand.genre);});
 /* Un tournoi annulé avertit aussi, mais un tournoi vivant
    passe devant : c'est lui le vrai doublon. */
 trouves.sort(function(a,b){
  return (tournoiAnnule(a)?1:0)-(tournoiAnnule(b)?1:0);});
 return trouves[0]||null;}
function tournoiLigneCourte(t){
 return tournoiNom(t)+", "+tdDateComplete(t).toLowerCase()+
  (tournoiHeureTxt(t)?" · "+tournoiHeureTxt(t):"")+
  (tournoiAnnule(t)?" (annulé)":"");}
function avertirDoublon(existant,onCreer,onOuvrir){
 confirmerAction({
  titre:"Attention, doublon possible",
  texte:"Il y a déjà un tournoi à cette période-là : "+
   tournoiLigneCourte(existant)+". "+
   "Êtes-vous sûr de vouloir créer un autre tournoi "+
   "le même jour, dans le même club ?",
  oui:"Oui, créer quand même",non:"Non, ne pas créer",
  danger:false,
  extra:onOuvrir?"Ouvrir le tournoi existant":null,
  onOui:onCreer,onExtra:onOuvrir});}
/* Suppression définitive d'un tournoi, Moja compris. */
function supprimerTournoiTotal(key){
 var t=calTournoiByKey(key);if(!t)return false;
 var nom=tournoiNom(t),jour=tdDateComplete(t).toLowerCase();
 if(!tournoiDetails.supprimes)tournoiDetails.supprimes={};
 tournoiDetails.supprimes[key]=true;
 rebuildTournois();
 if(openTournoiKey===key){
  openTournoiKey=null;
  if(typeof chargerBucket==="function")chargerBucket(null);}
 if(tdOpenKey===key)closeTournoiDetail();
 if(caState)closeCalAdd();
 renderCalendar();renderMesTournois();renderOpenTournoi();
 indAllocCache=null;
 if(typeof renderIndemnites==="function")renderIndemnites();
 if(typeof renderMesClubs==="function")renderMesClubs();
 if(typeof renderTV==="function")renderTV();
 if(typeof renderClassementFinal==="function")
  renderClassementFinal();
 toast("Tournoi supprimé définitivement : "+nom+", "+jour+
  ". Il a disparu de partout. Sauvegardé à l'instant — "+
  "Annuler en haut peut le remettre.",6400);
 saveState();
 return true;}
function demanderSuppressionTournoi(key){
 var t=calTournoiByKey(key);if(!t)return;
 confirmerAction({
  titre:"Supprimer définitivement ce tournoi ?",
  texte:tournoiLigneCourte(t)+". "+
   "Il disparaîtra complètement : Calendrier, "+
   "Mes indemnités et Mes clubs. Ce n'est pas « Annuler ce "+
   "tournoi », qui garde une ligne « Annulé ». "+
   "Seul Annuler en haut, juste après, pourra le remettre.",
  oui:"Oui, supprimer définitivement",
  non:"Non, garder le tournoi",
  onOui:function(){supprimerTournoiTotal(key);}});}
/* Copier, pour le menu d'appui long. */
function copierTexteLP(texte,label){
 function ok(){toast(label+" copié. Collez-le où vous voulez.");}
 function secours(){
  var zone=document.createElement("textarea");
  zone.value=texte;zone.setAttribute("readonly","");
  zone.style.position="absolute";zone.style.left="-9999px";
  document.body.appendChild(zone);zone.select();
  try{document.execCommand("copy");ok();}
  catch(err){toast("Copie impossible ici.");}
  zone.remove();}
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(texte).then(ok,secours);
 else secours();}
/* Supprimer une équipe constituée : les autres équipes sont
   renumérotées dans l'ordre du poids, têtes de série et
   poules refaites en serpentin, paiements et notes suivent
   leur équipe. Les scores repartent à zéro : les matchs
   n'existent plus tels quels. Confirmation claire avant. */
function supprimerEquipeLP(id){
 var t=T(id);if(!t||!t.p1)return;
 confirmerAction({
  titre:"Supprimer définitivement cette équipe ?",
  texte:teamPlain(id)+" (classement de l'équipe "+t.poids+
   ") sera retirée du tournoi. Les autres équipes sont "+
   "renumérotées, les têtes de série et les poules refaites, "+
   "et les scores repartent à zéro. "+
   "Annuler en haut pourra défaire.",
  oui:"Oui, supprimer l'équipe",non:"Non, garder l'équipe",
  onOui:function(){
   var f=formatTournoiActuel();
   var restantes=TEAMS.filter(function(x){return x.id!==id;});
   var edits={},notes={},pres={},conf={};
   restantes.forEach(function(x,i){
    var nouvelId=i+1;
    [0,1].forEach(function(idx){
     var cle=x.id+"-"+idx,ncle=nouvelId+"-"+idx;
     if(PLAYER_EDITS[cle])edits[ncle]=PLAYER_EDITS[cle];
     if(CONV_STATE.presences&&CONV_STATE.presences[cle])
      pres[ncle]=CONV_STATE.presences[cle];
     if(CONV_STATE.confirmations&&
        CONV_STATE.confirmations[cle])
      conf[ncle]=CONV_STATE.confirmations[cle];});
    if(TEAM_NOTES[x.id])notes[nouvelId]=TEAM_NOTES[x.id];
    x.id=nouvelId;x.ts=nouvelId;});
   TEAMS=restantes;
   TEAM_DEFAULTS=JSON.parse(JSON.stringify(TEAMS));
   PLAYER_EDITS=edits;TEAM_NOTES=notes;
   if(CONV_STATE.presences)CONV_STATE.presences=pres;
   if(CONV_STATE.confirmations)CONV_STATE.confirmations=conf;
   ORG_TS=TEAMS.slice(0,Math.min(f.tetes,TEAMS.length))
    .map(function(x){return x.id;});
   var tailles=taillesPoules(f.poules),lettres="ABCDEFGH";
   ORG_POOLS={A:[],B:[],C:[],D:[]};
   tailles.forEach(function(_,i){ORG_POOLS[lettres[i]]=[];});
   var enPoules=TEAMS.slice(ORG_TS.length)
    .map(function(x){return x.id;});
   var places=0,tour=0;
   while(places<enPoules.length&&tailles.length){
    var seq=tailles.map(function(_,i){return i;});
    if(tour%2)seq.reverse();
    seq.forEach(function(i){
     if(ORG_POOLS[lettres[i]].length<tailles[i]&&
        places<enPoules.length){
      ORG_POOLS[lettres[i]].push(enPoules[places]);places++;}});
    tour++;}
   POOLS=ORG_POOLS;
   POOL_STATE=poolDefaultState();
   POOLS2={};POOL2_STATE=poolDefaultState();POOL2_FAITE=false;
   poolPhaseVue=1;PLAN_STATE={places:{}};
   BRACKET_STATE=bracketDefaultState();
   BRACKET_STATE.format=bracketFormatNormalise(f);
   BRACKET_STATE.taille=bracketTailleDepuisFormat(
    BRACKET_STATE.format);
   synchroniserBucket();
   eqApresChangement();
   if(typeof renderBracket==="function")renderBracket();
   if(typeof renderPlanning==="function")renderPlanning();
   if(typeof renderClassementFinal==="function")
    renderClassementFinal();
   toast("Équipe supprimée : "+fmtNom(t.p1)+" / "+
    fmtNom(t.p2)+". "+TEAMS.length+" équipes restantes, "+
    "organisation refaite, scores à zéro. Sauvegardé à "+
    "l'instant, Annuler en haut peut défaire.",6400);
   saveState();}});}
function supprimerEquipeAttenteLP(i){
 var x=EQ_STATE.extra[i];if(!x)return;
 confirmerAction({
  titre:"Supprimer définitivement cette équipe ?",
  texte:fmtNom(x.p1)+" / "+fmtNom(x.p2)+
   ", en attente, sera retirée du tournoi. "+
   "Annuler en haut pourra défaire.",
  oui:"Oui, supprimer l'équipe",non:"Non, garder l'équipe",
  onOui:function(){
   EQ_STATE.extra.splice(i,1);
   eqApresChangement();
   toast("Équipe en attente supprimée : "+fmtNom(x.p1)+
    " / "+fmtNom(x.p2)+". Sauvegardé à l'instant, "+
    "Annuler en haut peut défaire.",5600);
   saveState();}});}
/* Menu d'appui long : titre en bandeau bleu nuit, options
   selon l'élément, Supprimer toujours présent, en rouge,
   en dernier. */
var lpOptions=[];
function ouvrirMenuLP(titre,sous,options){
 var ov=document.getElementById("lpOverlay");
 if(!ov){
  ov=document.createElement("div");
  ov.className="reset-overlay lp-overlay";ov.id="lpOverlay";
  ov.hidden=true;
  ov.innerHTML="<section class='reset-panel lp-panel' "+
   "role='dialog' aria-modal='true' "+
   "aria-labelledby='lpTitle'>"+
   "<h3 id='lpTitle'></h3><p id='lpSous'></p>"+
   "<div class='lp-options' id='lpOptions'></div>"+
   "<button type='button' class='lp-fermer' id='lpFermer'>"+
   "Fermer</button></section>";
  document.body.appendChild(ov);
  ov.addEventListener("click",function(e){
   if(e.target===ov)ov.hidden=true;
   var b=e.target.closest("[data-lp-option]");
   if(b){
    var opt=lpOptions[+b.getAttribute("data-lp-option")];
    ov.hidden=true;
    if(opt&&opt.fn)opt.fn();}});
  ov.addEventListener("keydown",function(e){
   if(e.key==="Escape")ov.hidden=true;});
  document.getElementById("lpFermer")
   .addEventListener("click",function(){ov.hidden=true;});}
 lpOptions=options;
 document.getElementById("lpTitle").textContent=titre;
 document.getElementById("lpSous").textContent=sous||"";
 document.getElementById("lpOptions").innerHTML=
  options.map(function(o,i){
   return "<button type='button' class='lp-option"+
    (o.danger?" danger":"")+"' data-lp-option='"+i+"'>"+
    o.label+"</button>";}).join("");
 ov.hidden=false;
 var premier=ov.querySelector(".lp-option");
 if(premier)premier.focus();}
function lpOptionsTournoi(key){
 var t=calTournoiByKey(key);if(!t)return null;
 var annule=tournoiAnnule(t);
 return{titre:tournoiNom(t),
  sous:tdDateComplete(t)+(tournoiHeureTxt(t)?" · "+tournoiHeureTxt(t):"")+
   (annule?" · Annulé":""),
  options:[
   {label:"Ouvrir le tournoi",fn:function(){
     var ouvert=openTournoi(key,"equipes");
     if(ouvert)toast("Tournoi sélectionné : "+
      tournoiNom(ouvert)+", "+
      tdDateComplete(ouvert).toLowerCase()+".");
     saveState();}},
   {label:"Modifier ce tournoi",fn:function(){
     openCalEdit(key);}},
   {label:"Copier les infos du tournoi",fn:function(){
     copierTexteLP(tdTexteWhatsApp(t),
      "Infos du tournoi");}},
   {label:annule?"Rétablir ce tournoi":"Annuler ce tournoi",
    fn:function(){basculerAnnule(key);}},
   {label:"Supprimer définitivement",danger:true,
    fn:function(){demanderSuppressionTournoi(key);}}]};}
function lpOptionsEquipe(id){
 var t=T(id);if(!t||!t.p1)return null;
 return{titre:teamPlain(id),
  sous:"Classement de l'équipe : "+t.poids,
  options:[
   {label:"Fiche de "+fmtNom(t.p1),fn:function(){
     ouvrirFicheJoueurLP(id,0);}},
   {label:"Fiche de "+fmtNom(t.p2),fn:function(){
     ouvrirFicheJoueurLP(id,1);}},
   {label:"Copier l'équipe",fn:function(){
     copierTexteLP(teamPlain(id)+" — classement "+t.poids,
      "Équipe");}},
   {label:"Supprimer l'équipe",danger:true,
    fn:function(){supprimerEquipeLP(id);}}]};}
function ouvrirFicheJoueurLP(id,idx){
 var b=document.querySelector(
  "[data-player='"+id+"-"+idx+"']");
 if(b)b.click();
 else toast("Ouvrez d'abord Équipes pour la fiche du joueur.");}
function lpContexte(el){
 if(!el||!el.closest)return null;
 var joueur=el.closest("[data-player]");
 var carteEquipe=el.closest("[data-lp-team]");
 if(joueur&&carteEquipe){
  var parts=joueur.getAttribute("data-player").split("-");
  var idJ=+parts[0],idxJ=+parts[1],tj=T(idJ);
  if(tj&&tj.p1){
   var nomJ=idxJ?tj.p2:tj.p1;
   return{titre:fmtNom(nomJ),
    sous:"Avec "+fmtNom(idxJ?tj.p1:tj.p2)+
     " · classement "+(idxJ?tj.r2:tj.r1),
    options:[
     {label:"Ouvrir sa fiche",fn:function(){
       ouvrirFicheJoueurLP(idJ,idxJ);}},
     {label:"Copier son nom",fn:function(){
       copierTexteLP(fmtNom(nomJ),"Nom");}},
     {label:"Supprimer l'équipe",danger:true,
      fn:function(){supprimerEquipeLP(idJ);}}]};}}
 if(carteEquipe)
  return lpOptionsEquipe(+carteEquipe.getAttribute(
   "data-lp-team"));
 var attente=el.closest("[data-lp-extra]");
 if(attente){
  var i=+attente.getAttribute("data-lp-extra");
  var x=EQ_STATE.extra[i];
  if(x)return{titre:fmtNom(x.p1)+" / "+fmtNom(x.p2),
   sous:"Équipe en attente · classement "+(x.r1+x.r2),
   options:[
    {label:"Copier l'équipe",fn:function(){
      copierTexteLP(fmtNom(x.p1)+" / "+fmtNom(x.p2)+
       " — classement "+(x.r1+x.r2),"Équipe");}},
    {label:"Supprimer l'équipe",danger:true,
     fn:function(){supprimerEquipeAttenteLP(i);}}]};}
 var lignePoule=el.closest("tr[data-pool-team]");
 if(lignePoule)
  return lpOptionsEquipe(
   +lignePoule.getAttribute("data-pool-team"));
 var tsCarte=el.closest(".tscard");
 if(tsCarte){
  var bts=tsCarte.querySelector("[data-player]");
  if(bts)return lpOptionsEquipe(
   +bts.getAttribute("data-player").split("-")[0]);}
 var matchPoule=el.closest("[data-lp-poolmatch]");
 if(matchPoule){
  var pm=matchPoule.getAttribute("data-lp-poolmatch")
   .split(":");
  var lettre=pm[0],mid=pm[1];
  return{titre:"Match de poule "+lettre,
   sous:matchPoule.getAttribute("aria-label")||"",
   options:[
    {label:"Copier le match",fn:function(){
      copierTexteLP(matchPoule.innerText
       .replace(/\s+/g," ").trim(),"Match");}},
    {label:"Supprimer le score (réinitialiser)",
     danger:true,fn:function(){
      confirmerAction({
       titre:"Supprimer le score de ce match ?",
       texte:"Le match s'arrête : score, chronomètre, "+
        "piste et balles repartent à zéro, il redevient "+
        "« à lancer ». Annuler en haut pourra défaire.",
       oui:"Oui, supprimer le score",
       non:"Non, garder le match",
       onOui:function(){
        reinitialiserMatchPoule(lettre,mid,
         typeof poolPhaseVue!=="undefined"?poolPhaseVue:1);}});}}]};}
 var matchTableau=el.closest(".bm-card[data-bm-id]");
 if(matchTableau){
  var bid=matchTableau.getAttribute("data-bm-id");
  return{titre:matchTableau.getAttribute("aria-label")||
    "Match du tableau final",sous:"",
   options:[
    {label:"Copier le match",fn:function(){
      copierTexteLP(matchTableau.innerText
       .replace(/\s+/g," ").trim(),"Match");}},
    {label:"Supprimer le score (réinitialiser)",
     danger:true,fn:function(){
      var rb=matchTableau.querySelector(
       "[data-bm-action='reset-match']");
      if(rb)rb.click();
      else toast("Rien à supprimer : ce match n'a pas "+
       "encore de score.");}}]};}
 var matchPlan=el.closest(".plan-match[data-plan-key]");
 if(matchPlan){
  return{titre:matchPlan.getAttribute("aria-label")||
    "Match du Planning",sous:"",
   options:[
    {label:"Copier le match",fn:function(){
      copierTexteLP(matchPlan.innerText
       .replace(/\s+/g," ").trim(),"Match");}},
    {label:"Supprimer le score (réinitialiser)",
     danger:true,fn:function(){
      var rb=matchPlan.querySelector("[data-plan-reset]");
      if(rb)rb.click();
      else toast("Rien à supprimer : ce match n'a pas "+
       "encore de score.");}}]};}
 var dest=el.closest("[data-conv-dest]");
 if(dest){
  var cleD=dest.getAttribute("data-conv-cle");
  var pD=typeof convJoueur==="function"?convJoueur(cleD):null;
  if(pD)return{titre:fmtNom(pD.nom),
   sous:"Destinataire de la convocation",
   options:[
    {label:"Copier son nom",fn:function(){
      copierTexteLP(fmtNom(pD.nom),"Nom");}},
    {label:"Supprimer des destinataires",danger:true,
     fn:function(){
      if(dest.getAttribute("aria-pressed")==="true"){
       dest.click();
       toast(fmtNom(pD.nom)+" retiré des destinataires "+
        "de cette convocation.");}
      else toast(fmtNom(pD.nom)+
       " n'est déjà plus dans les destinataires.");}}]};}
 var tournoiEl=el.closest(
  "[data-lp-tournoi],[data-cal-tournoi],[data-ind-fiche]");
 if(tournoiEl){
  var key=tournoiEl.getAttribute("data-lp-tournoi")||
   tournoiEl.getAttribute("data-cal-tournoi")||
   tournoiEl.getAttribute("data-ind-fiche");
  return lpOptionsTournoi(key);}
 return null;}
/* Détection de l'appui long : 550 ms sans bouger, sur
   quasiment tout l'écran de travail. Le clic qui suit un
   appui long est avalé, pour ne pas ouvrir en plus. */
var lpTimer=null,lpDepart=null,lpElement=null,lpAvalerClic=false;
function lpAnnuler(){
 if(lpTimer)clearTimeout(lpTimer);
 lpTimer=null;lpDepart=null;
 if(lpElement)lpElement.classList.remove("lp-pressing");
 lpElement=null;}
document.addEventListener("pointerdown",function(e){
 if(e.button&&e.button!==0)return;
 if(e.target.closest("input,textarea,select,"+
    "[contenteditable],.side,.lp-overlay,.confirm-overlay,"+
    ".td-overlay,.ca-overlay,.bm-overlay,.reset-overlay"))
  return;
 var ctx=lpContexte(e.target);
 if(!ctx)return;
 lpDepart={x:e.clientX,y:e.clientY};
 lpElement=e.target.closest(
  "[data-lp-tournoi],[data-lp-team],[data-lp-extra],"+
  "[data-lp-poolmatch],.mtrow,.teamrow,.pmatch,.bm-card,"+
  ".plan-match,.indcard,.calpill,.tscard,"+
  "tr[data-pool-team],[data-conv-dest]")||e.target;
 lpElement.classList.add("lp-pressing");
 lpTimer=setTimeout(function(){
  lpTimer=null;lpAvalerClic=true;
  if(lpElement)lpElement.classList.remove("lp-pressing");
  if(navigator.vibrate)navigator.vibrate(10);
  ouvrirMenuLP(ctx.titre,ctx.sous,ctx.options);
 },550);},true);
document.addEventListener("pointermove",function(e){
 if(!lpDepart)return;
 if(Math.abs(e.clientX-lpDepart.x)>12||
    Math.abs(e.clientY-lpDepart.y)>12)lpAnnuler();},true);
["pointerup","pointercancel","scroll"].forEach(function(ev){
 document.addEventListener(ev,function(){
  if(lpTimer)lpAnnuler();},true);});
document.addEventListener("click",function(e){
 if(lpAvalerClic){
  lpAvalerClic=false;
  e.preventDefault();e.stopPropagation();}},true);
document.addEventListener("contextmenu",function(e){
 if(e.target.closest("input,textarea,select,[contenteditable]"))
  return;
 var ctx=lpContexte(e.target);
 if(!ctx)return;
 e.preventDefault();
 ouvrirMenuLP(ctx.titre,ctx.sous,ctx.options);});
/* Aujourd'hui : la vraie date du jour de l’appareil. */
function dateAujourdhuiISO(){
 var d=new Date();
 return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+
  "-"+String(d.getDate()).padStart(2,"0");}
var CAL_TODAY=dateAujourdhuiISO();
var calYear=+CAL_TODAY.slice(0,4),calMonth=+CAL_TODAY.slice(5,7)-1;
var CAL_MOIS=["janvier","février","mars","avril","mai","juin","juillet",
 "août","septembre","octobre","novembre","décembre"];
var CAL_JOURS=["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"];
function calKey(y,m,d){return y+"-"+String(m+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");}
function calTournoisDuMois(){
 return CAL_TOURNOIS.filter(function(t){
  var p=t.date.split("-");return +p[0]===calYear&&+p[1]===calMonth+1;})
  .sort(function(a,b){return a.date<b.date?-1:1;});}
function calHeureTxt(h){
 return h?h.replace(":"," h ").replace(/^0/,""):"";}
function calGenreClass(genre){
 return genre==="Hommes"?"messieurs":String(genre||"").toLowerCase();}
function calDetail(t){
 return [t.genre,tournoiHeureTxt(t)]
  .filter(Boolean).join(" · ");}
function calTexte(){
 var titre="Calendrier des tournois — "+
  CAL_MOIS[calMonth].charAt(0).toUpperCase()+CAL_MOIS[calMonth].slice(1)+" "+calYear;
 var tournois=calTournoisDuMois();
 var lignes=tournois.map(function(t){
  var p=t.date.split("-"),d=new Date(+p[0],+p[1]-1,+p[2],12);
  var jour=CAL_JOURS[(d.getDay()+6)%7];
  var detail=calDetail(t);
  var link=tournoiLinkTenup(t,tournoiDetailRead(calTournoiKey(t)));
  return jour.charAt(0).toUpperCase()+jour.slice(1)+" "+(+p[2])+" "+
   CAL_MOIS[calMonth]+" : "+[t.cat,detail].filter(Boolean)
   .join(" ")+(t.cat||detail?" — ":"")+t.club+
   (tournoiAnnule(t)?" — ANNULÉ":"")+
   tenupLignesJoueurs(t).map(function(x){return "\n   "+x;}).join("")+
   (link?"\n   "+((tournoiTenupVerifie(t)||{}).note
    ?"Fiche Ten'Up : ":"Inscription Ten'Up : ")+link:"");});
 var texte=titre+"\nPadel+\n\n"+
  (lignes.length?lignes.join("\n"):"Aucun tournoi ce mois-ci.");
 /* Coordonnées complètes : chaque club du mois une seule fois,
    puis le juge-arbitre. */
 var clubs=[];
 tournois.forEach(function(t){
  if(clubs.indexOf(t.club)<0&&clubPublic(t.club))clubs.push(t.club);});
 if(clubs.length){
  texte+="\n\nCoordonnées des clubs";
  clubs.forEach(function(nom){
   var c=clubPublic(nom);
   texte+="\n"+nom+"\n"+c.adresse+
    "\nTéléphone du club : "+c.tel+(c.tel2?" / "+c.tel2:"")+
    (c.email?"\nE-mail du club : "+c.email:"");});}
 texte+="\n\nJuge-arbitre : "+JA_PUBLIC.nom+
  "\nTéléphone du juge-arbitre : "+jaPhone()+
  "\nE-mail du juge-arbitre : "+jaEmail()+rgpdTexte();
 return texte;}
function renderCalendar(){
 var grid=document.getElementById("calGrid");if(!grid)return;
 var titre=CAL_MOIS[calMonth]+" "+calYear;
 document.getElementById("calTitle").textContent=titre;
 var duMois=calTournoisDuMois(),nb=duMois.length;
 var nbAnnules=duMois.filter(tournoiAnnule).length;
 document.getElementById("calCount").textContent=
  (nb===0?"Aucun tournoi ce mois-ci":
  nb===1?"1 tournoi ce mois-ci":nb+" tournois ce mois-ci")+
  (nbAnnules?" · "+nbAnnules+(nbAnnules===1?" annulé":" annulés"):"");
 var dow=CAL_JOURS.map(function(j){
  return "<div class='caldow'><span class='full'>"+
   j.charAt(0).toUpperCase()+j.slice(1)+"</span><span class='short'>"+
   j.slice(0,3)+".</span></div>";}).join("");
 var premier=new Date(calYear,calMonth,1,12);
 var decalage=(premier.getDay()+6)%7; /* lundi = première colonne */
 var debut=new Date(calYear,calMonth,1-decalage,12);
 var nbJours=new Date(calYear,calMonth+1,0,12).getDate();
 var cases=Math.ceil((decalage+nbJours)/7)*7;
 var parJour={};
 CAL_TOURNOIS.forEach(function(t){
  (parJour[t.date]=parJour[t.date]||[]).push(t);});
 /* Deux tournois le même jour : par heure de début, la
    case se scinde en deux moitiés égales (classe has2). */
 Object.keys(parJour).forEach(function(k){
  parJour[k].sort(function(a,b){
   var ha=a.heureDebut||"99:99",hb=b.heureDebut||"99:99";
   if(ha!==hb)return ha<hb?-1:1;
   return a.cat<b.cat?-1:a.cat>b.cat?1:0;});});
 var html=dow;
 for(var i=0;i<cases;i++){
  var d=new Date(debut.getFullYear(),debut.getMonth(),debut.getDate()+i,12);
  var cle=calKey(d.getFullYear(),d.getMonth(),d.getDate());
  var autreMois=d.getMonth()!==calMonth;
  var aujourdhui=cle===CAL_TODAY;
  var weekend=i%7>=5;
  var duJour=parJour[cle]||[];
  var jourLabel=CAL_JOURS[(d.getDay()+6)%7]+" "+d.getDate()+" "+
   CAL_MOIS[d.getMonth()]+" "+d.getFullYear();
  html+="<div class='calday"+(weekend?" weekend":"")+
   (autreMois?" other":"")+(aujourdhui?" today":"")+
   (duJour.length===2?" has2":duJour.length>2?" hasmany":"")+
   "' data-cal-day='"+cle+"' title='Cliquez pour ajouter un tournoi le "+
   jourLabel+"'>"+
   "<span class='caldaytop'><span class='calnum'>"+
   (aujourdhui?"<b>"+d.getDate()+"</b>":d.getDate())+
   (aujourdhui?"<span class='aujourdhui'>Aujourd'hui</span>":"")+"</span>"+
   "<button type='button' class='caldayadd' data-cal-day-add='"+cle+"'"+
   " aria-label='Ajouter un tournoi le "+jourLabel+"'"+
   " title='Ajouter un tournoi le "+jourLabel+"'>+</button></span>"+
   duJour.map(function(t){
    var detail=calDetail(t),annule=tournoiAnnule(t);
    var nom=[t.cat,detail].filter(Boolean).join(" ")+
     (t.cat||detail?" — ":"")+t.club+
     (annule?", annulé":"");
    return "<button type='button' class='calpill "+CLUB_TINTS[t.club]+
     (autreMois?" other":"")+(annule?" annule":"")+
     "' data-cal-tournoi='"+calTournoiKey(t)+"'"+
     " title='Ouvrir le tournoi dans Équipes : "+nom+"'"+
     " aria-label='Ouvrir le tournoi "+nom+" dans Équipes'>"+
     /* Même organisation dans toutes les cases (modèle
        vendredi 22, Yann 18/12) : logo du club en gros,
        catégorie et genre en ligne 1, heure en ligne 2. */
     "<span class='l1'>"+clubLogo(t.club)+
     (t.cat?"<span class='calcat'>"+t.cat+"</span>":"")+
     genreBadge(t,"genre-cal")+"</span>"+
     "<span class='l2row'>"+
     (tournoiHeureTxt(t)?"<span class='lheure'>"+
       tournoiHeureTxt(t)+"</span>":"<span class='lheure'>&nbsp;</span>")+
     (annule?annuleBadge():"")+"</span>"+
     "</button>";}).join("")+"</div>";}
 grid.innerHTML=html;
 var texte=calTexte();
 document.getElementById("calPreview").value=texte;
 document.getElementById("calWhatsApp").href=
  "https://wa.me/?text="+encodeURIComponent(texte);
 document.getElementById("calMail").href=mailtoGroupe([],
  "Calendrier des tournois — "+
   CAL_MOIS[calMonth].charAt(0).toUpperCase()+CAL_MOIS[calMonth].slice(1)+
   " "+calYear,texte);
}
/* ===== Cartes image pour les envois aux joueurs (v38) =====
   Présentation validée par Yann : photo, logo Padel+, logo et
   couleur du club, grand titre, bouton dessiné, signature.
   Une photo différente par type d'envoi, même cadre partout.
   Padel+ fabrique l'image 1080×1350 sur l'appareil et Yann la
   partage vers WhatsApp ou Mail en un geste ; rien ne part
   sans son clic dans la feuille de partage. Le bouton dessiné
   sur l'image n'est pas cliquable : le vrai « Je confirme »
   demandera un lien, chantier séparé déjà connu. */
var CARTE_CLUBS={
 "Carré Padel":{accent:"#7b2ff7",accent2:"#a855f7",kicker:"#c9a7ff",sombre:true},
 "Aldea Padel":{accent:"#5c8a00",accent2:"#8fbf1f",kicker:"#d8f79a",sombre:true},
 "Coquelicot Padel":{accent:"#0e7490",accent2:"#14d8b4",kicker:"#9ff0dc",sombre:true},
 "USC Lésigny":{accent:"#1d5fa8",accent2:"#2f8fd0",kicker:"#a8d4f5",sombre:false,rond:true},
 "Tennis Padel Ozoir":{accent:"#c33d21",accent2:"#e86a4a",kicker:"#ffb59d",sombre:false},
 "Tennis & Padel Ozoir":{accent:"#c33d21",accent2:"#e86a4a",kicker:"#ffb59d",sombre:false}};
function carteClub(club){
 return CARTE_CLUBS[club]||{accent:"#00b894",accent2:"#14d8b4",
  kicker:"#2ee6c8",sombre:false};}
function carteImg(src){
 return new Promise(function(res){
  var im=new Image();
  im.onload=function(){res(im);};
  im.onerror=function(){res(null);};
  im.src=src;});}
function carteRond(ctx,x,y,w,h,r){
 ctx.beginPath();
 ctx.moveTo(x+r,y);
 ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
 ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);
 ctx.closePath();}
function carteCover(ctx,im,x,y,w,h,focusY){
 if(!im){ctx.fillStyle="#07182e";ctx.fillRect(x,y,w,h);return;}
 var s=Math.max(w/im.width,h/im.height);
 var dw=im.width*s,dh=im.height*s;
 ctx.drawImage(im,x+(w-dw)/2,
  y+(h-dh)*(focusY===undefined?.38:focusY),dw,dh);}
function carteContenir(ctx,im,x,y,w,h){
 if(!im)return;
 var s=Math.min(w/im.width,h/im.height);
 var dw=im.width*s,dh=im.height*s;
 ctx.drawImage(im,x+(w-dw)/2,y+(h-dh)/2,dw,dh);}
function carteTexte(ctx,texte,x,y,maxW,ligneH,maxLignes){
 var mots=String(texte||"").split(/\s+/).filter(Boolean);
 var lignes=[],courante="";
 mots.forEach(function(mot){
  var essai=courante?courante+" "+mot:mot;
  if(ctx.measureText(essai).width>maxW&&courante){
   lignes.push(courante);courante=mot;}
  else courante=essai;});
 if(courante)lignes.push(courante);
 if(maxLignes&&lignes.length>maxLignes){
  lignes=lignes.slice(0,maxLignes);
  lignes[maxLignes-1]=lignes[maxLignes-1].replace(/\s+\S*$/,"")+"…";}
 lignes.forEach(function(l,i){ctx.fillText(l,x,y+i*ligneH);});
 return y+lignes.length*ligneH;}
function carteTronquer(ctx,texte,maxW){
 texte=String(texte||"");
 if(ctx.measureText(texte).width<=maxW)return texte;
 while(texte.length>4&&
  ctx.measureText(texte+"…").width>maxW)
  texte=texte.slice(0,-1);
 return texte+"…";}
async function genererCarte(spec){
 var W=1080,H=1350,canvas=document.createElement("canvas");
 canvas.width=W;canvas.height=H;
 var ctx=canvas.getContext("2d");
 var club=carteClub(spec.club);
 var accent=spec.accent||club.accent;
 var accent2=spec.accent2||club.accent2;
 var kicker=spec.kickerCouleur||club.kicker;
 ctx.fillStyle="#ffffff";ctx.fillRect(0,0,W,H);
 ctx.save();carteRond(ctx,0,0,W,H,44);ctx.clip();
 /* Photo d'en-tête, voile bleu nuit en bas pour le titre. */
 var photo=await carteImg(spec.photo);
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,430);ctx.clip();
 carteCover(ctx,photo,0,0,W,430,.38);ctx.restore();
 var voile=ctx.createLinearGradient(0,0,0,430);
 voile.addColorStop(0,"rgba(7,24,46,.18)");
 voile.addColorStop(.38,"rgba(7,24,46,0)");
 voile.addColorStop(1,"rgba(7,24,46,.88)");
 ctx.fillStyle=voile;ctx.fillRect(0,0,W,430);
 /* Logo Padel+ à gauche, logo exact du club à droite. */
 var logoPadel=await carteImg(IMG_11);
 ctx.save();
 ctx.shadowColor="rgba(0,0,0,.35)";ctx.shadowBlur=24;
 ctx.shadowOffsetY=10;
 carteRond(ctx,32,34,324,108,20);
 ctx.fillStyle="rgba(7,24,46,.78)";ctx.fill();
 ctx.shadowColor="transparent";
 carteContenir(ctx,logoPadel,48,44,292,88);
 ctx.restore();
 if(spec.club&&CLUB_LOGOS[spec.club]){
  var logoClub=await carteImg(CLUB_LOGOS[spec.club][0]);
  ctx.save();
  ctx.shadowColor="rgba(0,0,0,.35)";ctx.shadowBlur=24;
  ctx.shadowOffsetY=10;
  if(club.rond){
   ctx.beginPath();ctx.arc(W-40-56,34+56,56,0,Math.PI*2);
   ctx.fillStyle="#ffffff";ctx.fill();ctx.clip();
   carteCover(ctx,logoClub,W-40-112,34,112,112,.5);}
  else{
   var bw=logoClub?Math.max(150,Math.min(300,
    Math.round(92*logoClub.width/logoClub.height)+36)):280;
   var bh=112;
   carteRond(ctx,W-40-bw,34,bw,bh,20);
   ctx.fillStyle=club.sombre?"#050505":"#ffffff";ctx.fill();
   ctx.shadowColor="transparent";
   carteContenir(ctx,logoClub,W-40-bw+16,44,bw-32,bh-20);}
  ctx.restore();}
 /* Titre sur la photo. */
 ctx.textBaseline="alphabetic";
 ctx.fillStyle=kicker;
 ctx.font="800 25px Arial, sans-serif";
 try{ctx.letterSpacing="4px";}catch(e){}
 ctx.fillText(String(spec.kicker||"").toUpperCase(),56,300);
 try{ctx.letterSpacing="0px";}catch(e){}
 ctx.fillStyle="#ffffff";
 var tailleTitre=68;
 ctx.font="900 "+tailleTitre+"px Arial, sans-serif";
 while(tailleTitre>40&&
  ctx.measureText(spec.titre||"").width>968){
  tailleTitre-=4;
  ctx.font="900 "+tailleTitre+"px Arial, sans-serif";}
 var titre=carteTronquer(ctx,spec.titre,968);
 ctx.fillText(titre,56,368);
 if(spec.sous){
  ctx.fillStyle="#d9f6f0";
  ctx.font="600 30px Arial, sans-serif";
  ctx.fillText(carteTronquer(ctx,spec.sous,968),56,408);}
 /* Filet couleur du club. */
 var filet=ctx.createLinearGradient(0,0,W,0);
 filet.addColorStop(0,accent);filet.addColorStop(1,accent2);
 ctx.fillStyle=filet;ctx.fillRect(0,430,W,12);
 var y=492;
 /* Grandes cases (heure de convocation, début, format). */
 if(spec.grandes&&spec.grandes.length){
  var n=spec.grandes.length,bw2=(968-(n-1)*24)/n;
  for(var gi=0;gi<n;gi++){
   var g=spec.grandes[gi],gx=56+gi*(bw2+24);
   carteRond(ctx,gx,y,bw2,168,26);
   ctx.fillStyle="#eef6fb";ctx.fill();
   ctx.textAlign="center";
   ctx.fillStyle="#5b7a93";
   ctx.font="900 22px Arial, sans-serif";
   ctx.fillText(String(g.label||"").toUpperCase(),
    gx+bw2/2,y+52);
   ctx.fillStyle="#0a2540";
   ctx.font="900 "+(String(g.valeur).length>8?40:58)+
    "px Arial, sans-serif";
   var valeurTxt=carteTronquer(ctx,g.valeur,bw2-36);
   if(g.label==="Votre convocation"){
    /* Même petite horloge rouge que dans l'application,
       dessinée à gauche de la grande heure, l'ensemble
       centré dans la case. */
    var largTxt=ctx.measureText(valeurTxt).width;
    var totalH=54+16+largTxt;
    carteHorloge(ctx,gx+bw2/2-totalH/2+27,y+108,27);
    ctx.textAlign="left";
    ctx.fillText(valeurTxt,gx+bw2/2-totalH/2+70,y+128);
    ctx.textAlign="center";}
   else ctx.fillText(valeurTxt,gx+bw2/2,y+128);
   ctx.textAlign="left";}
  y+=168+34;}
 /* Lignes du calendrier : date, logo du club, tournoi, état. */
 if(spec.lignes&&spec.lignes.length){
  var rh=Math.min(112,Math.floor(586/spec.lignes.length));
  var petit=rh<100;
  for(var li=0;li<spec.lignes.length;li++){
   var l=spec.lignes[li];
   if(li>0){
    ctx.fillStyle="#e3ebf2";ctx.fillRect(56,y-6,968,2);}
   carteRond(ctx,56,y+4,118,rh-14,18);
   ctx.fillStyle="#eef6fb";ctx.fill();
   ctx.textAlign="center";
   ctx.fillStyle="#0a2540";
   ctx.font="900 "+(petit?38:46)+"px Arial, sans-serif";
   ctx.fillText(l.jour,115,y+(petit?42:58));
   ctx.fillStyle="#5b7a93";
   ctx.font="800 "+(petit?17:20)+"px Arial, sans-serif";
   ctx.fillText(String(l.jourNom||"").toUpperCase(),115,
    y+(petit?66:86));
   ctx.textAlign="left";
   var lc=carteClub(l.club);
   if(l.club&&CLUB_LOGOS[l.club]){
    var mini=await carteImg(CLUB_LOGOS[l.club][0]);
    if(lc.rond){
     ctx.save();
     ctx.beginPath();ctx.arc(198+36,y+rh/2,petit?30:36,0,
      Math.PI*2);
     ctx.clip();carteCover(ctx,mini,198,y+rh/2-(petit?30:36),
      petit?60:72,petit?60:72,.5);
     ctx.restore();}
    else{
     if(lc.sombre){
      carteRond(ctx,198,y+rh/2-36,104,72,14);
      ctx.fillStyle="#050505";ctx.fill();}
     carteContenir(ctx,mini,202,y+rh/2-32,96,64);}}
   ctx.fillStyle="#0a2540";
   ctx.font="800 "+(petit?30:34)+"px Arial, sans-serif";
   ctx.fillText(carteTronquer(ctx,l.principal,560),330,
    y+(petit?40:50));
   ctx.fillStyle="#5b7a93";
   ctx.font="600 "+(petit?23:25)+"px Arial, sans-serif";
   ctx.fillText(carteTronquer(ctx,l.secondaire,560),330,
    y+(petit?70:86));
   if(l.pastille){
    ctx.font="900 21px Arial, sans-serif";
    var pw=ctx.measureText(l.pastille).width+36;
    carteRond(ctx,W-56-pw,y+rh/2-23,pw,46,23);
    ctx.fillStyle=l.annule?"#fdecec":"#e8fbf6";ctx.fill();
    ctx.fillStyle=l.annule?"#c62828":"#067a63";
    ctx.textAlign="center";
    ctx.fillText(l.pastille,W-56-pw/2,y+rh/2+7);
    ctx.textAlign="left";}
   y+=rh;}
  y+=8;}
 /* Podium des résultats, noms réels seulement. */
 if(spec.podium&&spec.podium.length){
  spec.podium.forEach(function(p){
   carteRond(ctx,56,y,968,118,26);
   ctx.fillStyle=p.n===1?"#fff7dd":"#eef6fb";ctx.fill();
   if(p.n===1){
    ctx.strokeStyle="#f2c94c";ctx.lineWidth=3;ctx.stroke();}
   ctx.beginPath();ctx.arc(56+64,y+59,38,0,Math.PI*2);
   ctx.fillStyle=p.n===1?"#e9a800":"#0a2540";ctx.fill();
   ctx.fillStyle="#ffffff";ctx.textAlign="center";
   ctx.font="900 36px Arial, sans-serif";
   ctx.fillText(String(p.n),120,y+72);
   ctx.textAlign="left";
   ctx.fillStyle="#0a2540";
   ctx.font="800 34px Arial, sans-serif";
   ctx.fillText(p.label,176,y+52);
   ctx.fillStyle="#5b7a93";
   ctx.font="600 27px Arial, sans-serif";
   ctx.fillText(carteTronquer(ctx,p.noms,800),176,y+92);
   y+=136;});
  y+=6;}
 /* Texte du message. */
 if(spec.texte){
  ctx.fillStyle="#24455f";
  ctx.font="400 32px Arial, sans-serif";
  String(spec.texte).split(/\n{2,}/).forEach(function(par){
   y=carteTexte(ctx,par,56,y+36,968,46,7)+22;});
  y+=4;}
 /* Bouton dessiné, couleur du club (non cliquable). */
 var by=spec.bouton2?H-332:H-238;
 if(spec.bouton){
  var bg=ctx.createLinearGradient(56,0,W-56,0);
  bg.addColorStop(0,accent);bg.addColorStop(1,accent2);
  ctx.save();
  ctx.shadowColor="rgba(10,37,64,.22)";ctx.shadowBlur=30;
  ctx.shadowOffsetY=14;
  carteRond(ctx,56,by,968,96,48);
  ctx.fillStyle=bg;ctx.fill();ctx.restore();
  ctx.fillStyle="#ffffff";ctx.textAlign="center";
  ctx.font="900 34px Arial, sans-serif";
  ctx.fillText(carteTronquer(ctx,spec.bouton,900),W/2,by+61);
  ctx.textAlign="left";}
 if(spec.bouton2){
  carteRond(ctx,56,by+112,968,72,36);
  ctx.fillStyle="#eef6fb";ctx.fill();
  ctx.fillStyle="#0a2540";ctx.textAlign="center";
  ctx.font="800 28px Arial, sans-serif";
  ctx.fillText(carteTronquer(ctx,spec.bouton2,900),W/2,by+158);
  ctx.textAlign="left";}
 /* Signature. */
 ctx.fillStyle="#5b7a93";
 ctx.font="700 24px Arial, sans-serif";
 ctx.fillText("Yann HERVÉ · Juge-arbitre",56,H-44);
 ctx.textAlign="right";
 ctx.fillText("Padel+",W-56,H-44);
 ctx.textAlign="left";
 ctx.restore();
 return canvas;}
async function partagerCarte(spec,nomFichier){
 try{
  var canvas=await genererCarte(spec);
  var blob=await new Promise(function(res){
   canvas.toBlob(res,"image/png");});
  if(!blob)throw new Error("image");
  var fichier=new File([blob],nomFichier,{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[fichier]})){
   await navigator.share({files:[fichier],
    title:spec.titre,text:spec.partageTexte||spec.titre});
   toast("Carte image partagée. Le bouton dessiné sur l'image "+
    "n'est pas cliquable.",6000);
   return;}
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download=nomFichier;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  toast("Carte image téléchargée sur cet appareil : partagez-la "+
   "vers WhatsApp ou Mail. Rien n'a été envoyé.",7000);
 }catch(e){
  if(e&&e.name==="AbortError")return;
  toast("Carte image impossible sur cet appareil. "+
   "Rien n'a été envoyé.",6000);}}
function carteSpecCalendrier(){
 var mois=CAL_MOIS[calMonth];
 var nomMois=mois.charAt(0).toUpperCase()+mois.slice(1)+
  " "+calYear;
 var tournois=calTournoisDuMois();
 var lignes=tournois.slice(0,7).map(function(t){
  var p=t.date.split("-"),
   d=new Date(+p[0],+p[1]-1,+p[2],12);
  var detail=[t.genre,tournoiHeureTxt(t)]
   .filter(Boolean).join(" · ");
  return{jour:String(+p[2]),
   jourNom:CAL_JOURS[(d.getDay()+6)%7].slice(0,3)+".",
   club:t.club,
   principal:[t.cat,detail].filter(Boolean).join(" · "),
   secondaire:t.club,
   pastille:tournoiAnnule(t)?"Annulé":"À venir",
   annule:tournoiAnnule(t)};});
 if(tournois.length>7)
  lignes.push({jour:"+",jourNom:"",club:"",
   principal:"Et "+(tournois.length-7)+" autres tournois",
   secondaire:"Ce mois-ci, dans le calendrier Padel+",
   pastille:""});
 return{photo:IMG_8,kicker:"Calendrier des tournois",
  titre:nomMois,sous:"Tous vos prochains rendez-vous padel",
  club:"",lignes:lignes,
  texte:tournois.length?"":"Aucun tournoi ce mois-ci.",
  bouton:"Voir les tournois et s'inscrire",
  partageTexte:"Calendrier des tournois — "+nomMois};}
/* Petite horloge rouge dessinée sur la carte image, même
   réveil que horlogeConvSVG dans l'application. */
function carteHorloge(ctx,cx,cy,r){
 ctx.save();
 ctx.fillStyle="#e23b3b";
 [[-1,-1],[1,-1]].forEach(function(sg){
  ctx.beginPath();
  ctx.ellipse(cx+sg[0]*r*.78,cy-r*.92,r*.42,r*.30,
   sg[0]*.7,0,Math.PI*2);
  ctx.fill();});
 ctx.strokeStyle="#e23b3b";ctx.lineWidth=r*.16;
 ctx.lineCap="round";
 ctx.beginPath();
 ctx.moveTo(cx-r*.62,cy+r*.78);ctx.lineTo(cx-r*.88,cy+r*1.12);
 ctx.moveTo(cx+r*.62,cy+r*.78);ctx.lineTo(cx+r*.88,cy+r*1.12);
 ctx.stroke();
 ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
 ctx.fillStyle="#ffffff";ctx.fill();
 ctx.lineWidth=r*.17;ctx.stroke();
 ctx.strokeStyle="#0a2540";ctx.lineWidth=r*.15;
 ctx.lineJoin="round";
 ctx.beginPath();
 ctx.moveTo(cx,cy-r*.52);ctx.lineTo(cx,cy);
 ctx.lineTo(cx+r*.38,cy+r*.26);ctx.stroke();
 ctx.restore();}
function carteSpecTournoi(type,bloc){
 var t=convTournoi();
 var titre=t?t.cat+(t.genre?" "+t.genre:""):"Tournoi";
 var sous=t?tdDateComplete(t)+
  (tournoiHeureTxt(t)?" · "+tournoiHeureTxt(t):"")+" · "+t.club:"";
 if(type==="resultats"){
  var data=typeof classementFinalData==="function"
   ?classementFinalData():null;
  var labels=["Vainqueurs","Finalistes","Troisième place"];
  var podium=[];
  if(data)data.rows.slice(0,3).forEach(function(r,i){
   if(r.team&&r.etat==="connu")
    podium.push({n:i+1,label:labels[i],
     noms:r.team.plain});});
  return{photo:IMG_7,kicker:"Résultats",titre:titre,
   sous:sous,club:t?t.club:"",podium:podium,
   texte:podium.length
    ?"Merci à toutes les équipes pour cette belle journée "+
     "de padel"+(t?" à "+t.club:"")+"."
    :"Le classement final sera communiqué dès la fin du "+
     "tournoi. Merci à toutes les équipes.",
   bouton:"Voir le classement complet",
   partageTexte:"Résultats — "+titre};}
 if(type==="libre"){
  return{photo:IMG_9,kicker:"Message du juge-arbitre",
   titre:CONV_STATE.libreObjet.trim()||titre,sous:sous,
   club:t?t.club:"",
   texte:CONV_STATE.libreTexte.trim(),
   bouton:"Répondre à Yann",
   partageTexte:CONV_STATE.libreObjet.trim()||titre};}
 var heure=convHeureFr(convHeure(t,bloc?bloc.id:"TOUS"));
 var relance=type==="relance";
 var sousConv=t?tdDateComplete(t)+" · "+t.club:"";
 return{photo:clubPhoto(t?t.club:""),
  kicker:relance?"Relance":"Convocation",titre:titre,
  sous:sousConv,club:t?t.club:"",
  grandes:[{label:"Votre convocation",valeur:heure},
   {label:convBlocInfo(bloc).label,valeur:convBlocInfo(bloc).valeur}],
  texte:relance
   ?"Bonjour,\n\nNous n'avons pas encore reçu votre "+
    "confirmation pour ce tournoi. Merci de confirmer "+
    "votre inscription avec le bouton « Je confirme mon "+
    "inscription » du message."
   :"Bonjour,\n\nVous êtes convoqué à "+heure+
    (t?" à "+t.club:"")+
    (bloc?" ("+convBlocInfo(bloc).label.toLowerCase()+
     " : "+convBlocInfo(bloc).valeur+")":"")+
    ". Merci de confirmer votre inscription avec le bouton "+
    "« Je confirme mon inscription » du message. "+
    (typeof convNoteFormule==="function"
     ?convNoteFormule():""),
  bouton:"Je confirme mon inscription",
  bouton2:"Une question ? Répondre à Yann",
  partageTexte:(relance?"Relance":"Convocation")+" — "+
   titre+" · "+heure};}
document.addEventListener("click",function(e){
 var info=e.target.closest(".indmonth-info");
 if(info&&!info.classList.contains("vide")){
  e.preventDefault();e.stopPropagation();
  var deja=info.classList.contains("on");
  document.querySelectorAll(".indmonth-info.on")
   .forEach(function(x){x.classList.remove("on");});
  if(!deja)info.classList.add("on");
  return;}
 if(!e.target.closest(".indmonth-info"))
  document.querySelectorAll(".indmonth-info.on")
   .forEach(function(x){x.classList.remove("on");});
 var btn=e.target.closest("[data-carte]");
 if(!btn)return;
 var type=btn.getAttribute("data-carte");
 if(type==="calendrier"){
  partagerCarte(carteSpecCalendrier(),
   "calendrier-"+calYear+"-"+
   String(calMonth+1).padStart(2,"0")+".png");
  return;}
 var t=convTournoi();
 if(t&&tournoiAnnule(t)&&type!=="libre"){
  toast("Tournoi annulé : aucune carte à envoyer. "+
   "Le message libre reste possible.");
  return;}
 if(type==="libre"&&(!CONV_STATE.libreObjet.trim()||
    !CONV_STATE.libreTexte.trim())){
  toast("Écrivez d'abord l'objet et le message.");
  return;}
 var bloc=null;
 if(type.indexOf("conv:")===0){
  var bid=type.slice(5);
  bloc=convBlocs().filter(function(b){
   return b.id===bid;})[0]||{id:bid,titre:"Toutes les équipes"};
  type="convocation";}
 partagerCarte(carteSpecTournoi(type,bloc),
  "carte-"+type+".png");});
defScreen("calendrier","Tournois","Calendrier",
 photoHero("","Calendrier","")+
 "<div class='calmodeline'><div class='calviewseg calmodeseg' role='group' aria-label='Affichage : calendrier ou liste'>"+
 "<button type='button' data-cal-mode='calendrier' class='on' aria-pressed='true'>Calendrier</button>"+
 "<button type='button' data-cal-mode='liste' aria-pressed='false'>Liste</button>"+
 "</div></div>"+
 "<div id='calModeListe' hidden>"+
 "<div class='mthead'><div class='shead'>"+
 "<h2 class='stitle'>Liste des tournois</h2>"+
 "<p class='ssub'><span id='mesTournoisCount'></span></p></div>"+
 "<div class='mttabs' role='tablist'"+
 " aria-label='Tournois à venir ou terminés'>"+
 "<button type='button' role='tab' data-mt-onglet='avenir'"+
 " aria-selected='true' class='on'>À venir"+
 " <span class='mttabn' id='mtNbAvenir'></span></button>"+
 "<button type='button' role='tab' data-mt-onglet='termines'"+
 " aria-selected='false'>Terminés"+
 " <span class='mttabn' id='mtNbTermines'></span></button>"+
 "</div></div>"+
 "<div class='mtlist' id='mesTournoisList'></div></div>"+
 "<div id='calModeCal'>"+
 "<div class='calwrap' id='calWrap'>"+
 "<div class='calhead'><div><h3 id='calTitle'>décembre 2026</h3>"+
 "<p class='calcount' id='calCount'></p></div>"+
 "<div class='calnav'>"+
 "<button class='caltoday' type='button' data-cal-today>Aujourd'hui</button>"+
 "<button class='calbtn' type='button' data-cal-nav='-1' aria-label='Mois précédent'>‹</button>"+
 "<button class='calbtn' type='button' data-cal-nav='1' aria-label='Mois suivant'>›</button>"+
 "</div></div>"+
 "<div class='calviewbar'><span class='calviewlab'>Affichage</span>"+
 "<div class='calviewseg' role='group' aria-label='Affichage du calendrier : clair, sombre ou automatique'>"+
 "<button type='button' data-cal-view='clair' class='on' aria-pressed='true'>Clair</button>"+
 "<button type='button' data-cal-view='sombre' aria-pressed='false'>Sombre</button>"+
 "<button type='button' data-cal-view='auto' aria-pressed='false' title='Suit le réglage clair ou sombre de l’appareil'>Auto</button>"+
 "</div><span class='caladdhint'>Cliquez sur un jour pour ajouter un tournoi</span></div>"+
 "<div class='calgrid' id='calGrid' aria-label='Calendrier du mois'></div>"+
 "</div>"+
 "<div class='calshare' id='calShare'><h3>Envoyer ce calendrier aux joueurs</h3>"+
 "<p>La carte image du mois : photo, logo Padel+, logo de chaque "+
 "club. Partagez-la vers WhatsApp ou Mail en un geste. "+
 "Rien ne part sans votre clic.</p>"+
 "<div class='calsharebtns'>"+
 "<button class='btn' type='button' data-carte='calendrier'>"+
 "Partager la carte image</button>"+
 "<button class='btn ghost' type='button' id='calCopy'>Copier le texte</button>"+
 "<a class='btn ghost' id='calWhatsApp' href='#' target='_blank' rel='noopener'>WhatsApp</a>"+
 "<a class='btn ghost' id='calMail' href='#'>Envoyer par mail (Cci)</a>"+
 "<button class='btn ghost' type='button' id='calAccordCopy'>Copier les e-mails des joueurs avec accord</button>"+
 "</div>"+
 "<p><b>Envoi hors tournoi :</b> calendrier et publicité "+
 "uniquement aux joueurs avec <b>Accord</b> coché dans Tous "+
 "les joueurs. Mail toujours en <b>Cci (copie cachée)</b> : "+
 "ajoutez les joueurs en Cci, jamais en À ni en Cc, aucun "+
 "destinataire ne voit les autres. WhatsApp : liste de "+
 "diffusion (chacun reçoit en privé), jamais un groupe où "+
 "les numéros sont visibles par tous.</p>"+
 "<p class='calstatus' id='calStatus' role='status'></p>"+
 "<div class='calpreview'><label for='calPreview'>Texte, si besoin</label>"+
 "<textarea id='calPreview' readonly></textarea></div>"+
 "</div></div>");

/* 2 — Création : deux versions à comparer, mêmes réglages des deux côtés.
   Version A : un seul bloc, choix visibles, un clic. Version B : bandes déroulantes. */
function segHTML(id,opts,def,cls){
 return "<div class='seg"+(cls?" "+cls:"")+"' id='"+id+"'>"+opts.map(function(o){
  var v=Array.isArray(o)?o[0]:o,t=Array.isArray(o)?o[1]:o;
  return "<button type='button' data-v='"+v+"' aria-pressed='"+(v===def)+"'"+(v===def?" class='on'":"")+">"+t+"</button>";}).join("")+"</div>";
}
function selectHTML(id,opts,def,label){
 return "<select id='"+id+"' aria-label='"+label+"'>"+opts.map(function(o){
  var v=Array.isArray(o)?o[0]:o,t=Array.isArray(o)?(o[2]||o[1]):o;
  return "<option value='"+v+"'"+(v===def?" selected":"")+">"+t+"</option>";}).join("")+"</select>";
}
var OPT_CAT=["P25","P50","P100","P250","P500"],OPT_SEXE=[["Messieurs",genreChoixHTML("Messieurs")],["Dames",genreChoixHTML("Dames")],["Mixte",genreChoixHTML("Mixte")]];
/* Tous les nombres d'équipes possibles, de 5 à 32, pas
   seulement les pairs : un tournoi à 7, 9, 13 ou 27 équipes
   se crée comme les autres. */
var OPT_EQUIPES=(function(){var o=[];
 for(var n=5;n<=32;n++)o.push([String(n),String(n),n+" équipes"]);
 return o;})();
/* Nombre d'équipes, idée de Yann 18/12 : quelques cases
   seulement, une seule ligne au repos — 5–8, 9–12, 13–16,
   17–24, 25–32, et une dernière case de saisie manuelle
   pour plus de 32, jusqu'à 34 : au-delà, il faudrait
   plus de 8 poules (A à H) ou plus de 2 poules de 5.
   Survoler ou toucher une case fait
   apparaître ses nombres en une ligne juste en dessous,
   par-dessus le reste : rien ne se décale. Le nombre
   choisi reste visible dans sa case, en pastille. */
var TRANCHES_EQUIPES=[[5,8],[9,12],[13,16],[17,24],[25,32]];
var MAX_EQUIPES=34;
function equipesHTML(def){
 var choisi=+def||20;
 var tranches=TRANCHES_EQUIPES.map(function(t){
  var dedans=choisi>=t[0]&&choisi<=t[1];
  return "<button type='button' class='eq-tranche"+
   (dedans?" choisie":"")+"' data-eq-tranche='"+t[0]+"-"+t[1]+
   "' aria-haspopup='true' aria-expanded='false' aria-label='"+
   t[0]+" à "+t[1]+" équipes"+(dedans?", "+choisi+" choisies":"")+
   "'><span class='eq-tranche-label'>"+t[0]+"–"+t[1]+"</span>"+
   "<span class='eq-choisi' aria-hidden='true'>"+
   (dedans?choisi:"")+"</span></button>";}).join("");
 var nombres=OPT_EQUIPES.map(function(o){
  return "<button type='button' data-v='"+o[0]+
   "' data-eq-nombre aria-label='"+o[2]+"' aria-pressed='"+
   (o[0]===String(choisi))+"'"+
   (o[0]===String(choisi)?" class='on'":"")+" hidden>"+
   o[1]+"</button>";}).join("");
 var manuel=choisi>32;
 return "<div class='seg eq-choix' id='segEquipes' role='group' "+
  "aria-label='Nombre d\'équipes'>"+
  "<div class='eq-tranches'>"+tranches+
  "<input class='eq-manuel"+(manuel?" on":"")+"' id='eqManuel' "+
  "type='number' inputmode='numeric' min='33' max='"+MAX_EQUIPES+
  "' step='1' placeholder='33–"+MAX_EQUIPES+"' "+
  (manuel?"value='"+choisi+"' data-choisi='1' ":"")+
  "aria-label='Plus de 32 équipes, jusqu\'à "+MAX_EQUIPES+
  " : tapez le nombre' title='Plus de 32 équipes, jusqu’à "+
  MAX_EQUIPES+"'></div>"+
  "<div class='eq-nombres-wrap' hidden>"+
  "<div class='eq-nombres' role='group' "+
  "aria-label='Choisir le nombre d\'équipes'>"+nombres+
  "</div></div></div>";}
/* Nombre de têtes de série possibles selon le nombre d'équipes,
   choix visible en un clic. Le premier nombre après la liste est
   celui pré-sélectionné, le plus logique. */
var OPT_TETES={5:[[0,1,2],2],6:[[0,2],2],8:[[0,2,4],4],10:[[0,2,4,5],4],
 12:[[0,3,4,6],4],16:[[0,4,6,8],8],20:[[0,4,5,8,10],4],24:[[0,6,8,12],8],
 32:[[0,8,16],16]};
/* Formules de poules possibles selon le nombre d'équipes EN
   POULES : les têtes de série entrent directement dans le
   tableau final, elles ne jouent pas les poules. Exemple de
   Yann : 20 équipes, 4 têtes de série, donc 16 équipes en
   poules, 4 poules de 4, le 1er de chaque poule rejoint les
   4 têtes de série en quarts de finale. La première formule
   est la plus logique, pré-sélectionnée. Yann change d'un
   clic, tout est sauvegardé à la seconde, et le tableau final
   se reconstruit tout seul selon le format choisi. */
var OPT_POULES={
 3:[["1x3","1 poule de 3"]],
 4:[["1x4","1 poule de 4"]],
 5:[["1x5","1 poule de 5"]],
 6:[["2x3","2 poules de 3"]],
 8:[["2x4","2 poules de 4"]],
 9:[["3x3","3 poules de 3"]],
 10:[["2x5","2 poules de 5"]],
 12:[["3x4","3 poules de 4"]],
 15:[["5x3","5 poules de 3"]],
 16:[["4x4","4 poules de 4"]],
 18:[["6x3","6 poules de 3"]],
 20:[["5x4","5 poules de 4"]],
 24:[["6x4","6 poules de 4"]],
 32:[["8x4","8 poules de 4"]]};
function tetesPour(n){
 n=+n||16;
 if(OPT_TETES[n])return OPT_TETES[n];
 /* Nombres hors liste historique (7, 9, 11, 13… 31) :
    choix larges, jamais plus de la moitié des équipes
    exemptées, toujours au moins 3 équipes en poules. */
 var opts=[0,2,4,6,8,10,12,16].filter(function(ts){
  return ts<=n/2&&n-ts>=3;});
 var def=n<=6?2:(n<=23?4:8);
 if(opts.indexOf(def)<0)def=opts[opts.length-1]||0;
 return [opts,def];}
/* Formules proposées pour n équipes en poules, simples comme
   Yann les dit, dans son ordre : 1 poule de 3, 2 poules de 3,
   1 poule de 4, 2 poules de 4, 3 poules de 4, 4 poules de 4,
   1 poule de 5, 2 poules de 5 — prolongé de la même façon
   pour les grands tournois (5 poules de 4, 6 poules de 4…).
   Poules de 3 à 5 équipes, jamais 6, au maximum 2 poules
   de 5. Quand une formule propre existe (toutes les poules
   de la même taille), on ne montre qu'elle : aucun mélange
   compliqué du type « 1 poule de 4 et 4 poules de 3 ».
   Les combinaisons mixtes n'apparaissent que quand le nombre
   d'équipes l'exige, et alors seulement les plus simples :
   des poules presque égales (1 d'écart au maximum), écrites
   en clair, par exemple « 1 poule de 4 et 1 poule de 3 ».
   La conseillée reste en premier. */
function formuleValeur(sizes){
 if(sizes.every(function(x){return x===sizes[0];}))
  return sizes.length+"x"+sizes[0];
 return sizes.join("+");}
function formuleLabel(sizes){
 /* Libellés simples, comme Yann les dit : « 4 poules de 4 »,
    « 1 poule de 5 », « 2 poules de 3 »,
    « 1 poule de 4 et 1 poule de 3 ». */
 var compte={};
 sizes.forEach(function(x){compte[x]=(compte[x]||0)+1;});
 var morceaux=Object.keys(compte).map(Number)
  .sort(function(a,b){return b-a;})
  .map(function(taille){
   var n=compte[taille];
   return n+(n>1?" poules de ":" poule de ")+taille;});
 if(morceaux.length===1)return morceaux[0];
 return morceaux.slice(0,-1).join(", ")+" et "+
  morceaux[morceaux.length-1];}
var FORMULES_CACHE={};
function poulesPour(n){
 n=+n||16;
 if(FORMULES_CACHE[n])return FORMULES_CACHE[n];
 var parts=[];
 (function rec(reste,maxPart,acc){
  if(reste===0){if(acc.length)parts.push(acc.slice());return;}
  if(acc.length>=8)return; /* 8 poules maximum, A à H */
  for(var p=Math.min(maxPart,reste);p>=3;p--){
   if(p===5&&acc.filter(function(x){return x===5;}).length>=2)continue;
   if(reste-p!==0&&reste-p<3)continue;
   acc.push(p);rec(reste-p,p,acc);acc.pop();}})(n,5,[]);
 if(n>=3&&n<=5&&!parts.some(function(a){return a.length===1;}))
  parts.push([n]);
 /* Liste simple de Yann : formules propres d'abord, mixtes
    seulement si le nombre d'équipes l'exige. */
 var propres=parts.filter(function(a){
  return a.every(function(x){return x===a[0];});});
 /* Large éventail au choix de Yann : toutes les répartitions
    en poules de 3 à 5, libellés simples, aucune imposée.
    La conseillée reste première, le reste suit. */
 /* Ordre de Yann pour les formules de sa liste, puis la même
    logique prolongée : poules de 3, puis de 4, puis de 5.
    Pour les mixtes : la plus proche de poules de 4 d'abord. */
 var ordreYann=["1x3","2x3","1x4","2x4","3x4","4x4","1x5","2x5"];
 var rang=function(a){
  var i=ordreYann.indexOf(formuleValeur(a));
  return i>=0?i:ordreYann.length;};
 parts.sort(function(a,b){
  var ha=a.every(function(x){return x===a[0];}),
      hb=b.every(function(x){return x===b[0];});
  if(ha&&hb){
   if(rang(a)!==rang(b))return rang(a)-rang(b);
   if(a[0]!==b[0])return a[0]-b[0];
   return a.length-b.length;}
  var ma=a.reduce(function(x,y){return x+y;},0)/a.length,
      mb=b.reduce(function(x,y){return x+y;},0)/b.length;
  if(Math.abs(ma-4)!==Math.abs(mb-4))return Math.abs(ma-4)-Math.abs(mb-4);
  /* À moyenne égale, la plus équilibrée d'abord : pour
     13 équipes, « 1 poule de 5 et 2 poules de 4 » avant
     « 2 poules de 5 et 1 poule de 3 ». */
  var ea=Math.max.apply(null,a)-Math.min.apply(null,a),
      eb=Math.max.apply(null,b)-Math.min.apply(null,b);
  if(ea!==eb)return ea-eb;
  return a.length-b.length;});
 /* Mixtes : deux choix simples au maximum, pas une longue
    liste à déchiffrer. Avec le tableau final, tout tient
    en trois lignes visibles. */
 var out=parts.map(function(a){return [formuleValeur(a),formuleLabel(a)];});
 var hist=(OPT_POULES[n]||[])[0];
 var histTrouvee=hist?out.filter(function(f){
  return f[0]===hist[0];})[0]:null;
 if(histTrouvee){
  out=out.filter(function(f){return f[0]!==hist[0];});
  out.unshift(histTrouvee);}
 if(!out.length)out=[["1x"+n,"1 poule de "+n]];
 FORMULES_CACHE[n]=out;
 return out;}
function pouleLabel(n,v){
 if(v==="direct")return "Tableau final";
 var o=poulesPour(n).filter(function(x){return x[0]===v;})[0];
 if(o)return o[1];
 /* Ancienne formule déjà sauvegardée, plus proposée dans la
    liste simple : on l'écrit quand même en clair, sans la
    remplacer par une autre dans l'affichage. */
 if(v&&v.indexOf("x")>0){
  var p=v.split("x");
  return formuleLabel(Array(+p[0]||1).fill(+p[1]||4));}
 if(v&&v.indexOf("+")>0)
  return formuleLabel(v.split("+").map(Number));
 return poulesPour(n)[0][1];}
var OPT_TERRAINS=[["2","2","2 pistes"],["3","3","3 pistes"],["4","4","4 pistes"],
 ["5","5","5 pistes"],["6","6","6 pistes"],["8","8","8 pistes"]];
/* Formats de match du guide compétition padel FFT 2027, vérifiés :
   chaque ligne donne le code et à quoi il correspond, en clair.
   Bande déroulante vu le nombre, choix sauvegardé à la seconde.
   Par défaut D2, 1 set à 9 jeux, point décisif à égalité
   (no-ad) : c'est le format des tournois de Yann, partout,
   sauf les demi-finales et la finale d'un P500 en B2. Au
   lancement de chaque match, le format est pré-sélectionné
   ainsi et reste modifiable avant le lancement. */
var OPT_MATCH=[
 ["A1","A1 — 3 sets à 6 jeux, jeu décisif à 6-6, avec avantage"],
 ["A2","A2 — 3 sets à 6 jeux, jeu décisif à 6-6, point décisif"],
 ["B1","B1 — 2 sets à 6 jeux, 3e set en super jeu décisif à 10 points, avec avantage"],
 ["B2","B2 — 2 sets à 6 jeux, 3e set en super jeu décisif à 10 points, point décisif"],
 ["C1","C1 — 2 sets à 4 jeux, jeu décisif à 4-4, super jeu décisif, avec avantage"],
 ["C2","C2 — 2 sets à 4 jeux, jeu décisif à 4-4, super jeu décisif, point décisif"],
 ["D1","D1 — 1 set à 9 jeux, jeu décisif à 8-8, avec avantage"],
 ["D2","D2 — 1 set à 9 jeux, jeu décisif à 8-8, point décisif"],
 ["E","E — 1 super jeu décisif à 10 points"],
 ["F","F — 1 set à 4 jeux, jeu décisif à 3-3, point décisif"]];
function matchFormatLabel(code){
 if(code==="S6")return "S6 · 1 set à 6 jeux";
 var o=OPT_MATCH.filter(function(x){return x[0]===code;})[0];
 return o?o[1]:OPT_MATCH[7][1];}
/* Anciens choix d'avant les codes FFT : ramenés au code le plus proche,
   pour ne rien perdre au rechargement. */
function matchFormatCode(v){
 if(OPT_MATCH.some(function(x){return x[0]===v;}))return v;
 var anciens={"2 sets gagnants — super tie-break au 3e set":"B1",
  "2 sets gagnants — 3e set complet":"A1",
  "1 set — format court":"F",
  "2 sets, point décisif à égalité":"B2"};
 return anciens[v]||"D2";}
function crowA(label,inner,id){return "<div class='crow'"+(id?" id='"+id+"'":"")+
 "><div class='clab'>"+label+"</div><div>"+inner+"</div></div>";}
function nbPoules(formule){
 if(!formule||formule==="direct")return 0;
 if(formule.indexOf("x")>0)return +formule.split("x")[0]||0;
 return formule.split("+").length;}
defScreen("creation","Tournois","Nouveau tournoi",
 /* Cadres homogènes avec titre, un thème par cadre (Yann 18/12) :
    Le tournoi, Format du tournoi, Format des matchs, Résultat.
    Jamais « grande formule » à l'écran : le choix poules/tableau
    s'appelle Déroulement, dans Format du tournoi. */
 head("","Nouveau tournoi","")+
 "<section class='card'>"+
 "<div class='formulebloc themebloc'><h3 class='formuletitle'>Le tournoi</h3>"+
 crowA("Catégorie",segHTML("segCat",OPT_CAT,"P250"))+
 crowA("Genre",segHTML("segSexe",OPT_SEXE,"Messieurs"))+
 crowA("Club","<select id='lieu' aria-label='Club du tournoi'>"+
 ["Carré Padel — Moissy-Cramayel","Aldea Padel","Coquelicot Padel","Tennis Padel Ozoir","USC Lésigny"].map(function(l){return "<option>"+l+"</option>";}).join("")+"</select>")+
 crowA("Date","<input type='date' id='dateT' value='"+CAL_TODAY+"' aria-label='Jour du tournoi'>")+
 "</div>"+
 "<div class='formulebloc themebloc'><h3 class='formuletitle'>Format du tournoi</h3>"+
 crowA("Nombre d'équipes",equipesHTML("20"))+
 crowA("Nombre de têtes de série","<div class='seg' id='segTetes'></div>")+
 crowA("Nombre de pistes",segHTML("segTerrains",OPT_TERRAINS,"4"))+
 crowA("Heure de début du tournoi",
  "<input type='time' id='heureDebut' value='09:00' aria-label='Heure de début du tournoi'>")+
 crowA("Déroulement",segHTML("segGrandeFormule",
  [["poules-tableau","Poules puis tableau final"],
   ["poules-poules","Poules puis poules"],
   ["direct","Tableau final"]],"poules-tableau"))+
 crowA("Formules de poules au choix","<div class='seg formules' id='segPoules'></div>",
  "rowFormulesPoules")+
 crowA("Qualifiés par poule",
  segHTML("segQualifies",[["1","1er seulement"],["2","1er et 2e"]],"1"),
  "rowQualifies")+
 crowA("Meilleurs seconds qualifiés",
  "<div class='seg' id='segMeilleurs'></div>"+
  "<p class='meilleursnote' id='meilleursNote' hidden>"+
  "Les 2es sont déjà qualifiés ci-dessus.</p>","rowMeilleurs")+
 crowA("Départage des meilleurs seconds",
  segHTML("segDepartage",[["goal","Au goal-average"],
   ["match","Match entre les deuxièmes"],
   ["tirage","Tirage au sort"]],"goal"),"rowDepartage")+
 crowA("Matchs de classement des poules",
  segHTML("segClassement",[["oui","Oui"],["non","Non"]],"non"),
  "rowClassement")+
 "</div>"+
 "<div class='formulebloc themebloc'><h3 class='formuletitle'>Format des matchs</h3>"+
 crowA("Format du match",
  selectHTML("formatMatch",OPT_MATCH,"D2",
   "Format du match, guide compétition padel FFT 2027"))+
 crowA("Format du match de barrage",
  segHTML("segDepartageFormat",[["stb","Super tie-break"],
   ["set4","Set de 4 jeux"],["set6","Set de 6 jeux"],
   ["set9","Set de 9 jeux"]],"stb"),"rowDepartageFormat")+
 "</div>"+
 "<div class='formulebloc themebloc'><h3 class='formuletitle'>Résultat</h3>"+
 crowA("Aperçu","<p class='qualifresume' id='qualifResume'></p>",
  "rowResultat")+
 "</div>"+
 "</section>"+
 /* Bas de Nouveau tournoi (Yann 18/12) : aucun résumé en
    double, aucun bouton Créer ou Enregistrer. Dès que
    catégorie, club ou date est touché, le tournoi est
    enregistré tout seul ; les changements suivants
    modifient ce même tournoi. Aide formule reste en
    tout dernier. */
 /* Tout en bas de Nouveau tournoi, en dernier (Yann 18/12) :
    seul accès à Aide formule, plus aucun doublon dans le
    menu. Elle s'ouvre déjà réglée sur ses équipes, ses
    pistes et son heure de début ; Appliquer le ramène ici,
    choix fait, sans perdre ses autres réglages. */
 "<div class='aide-formule-cta'>"+
 "<button type='button' class='aide-formule-btn' data-aide-open "+
 "aria-label='Ouvrir Aide à la formule pour comparer les formules'>"+
 "<span>Aide à la formule</span>"+
 "<span class='aide-formule-arrow' aria-hidden='true'>›</span>"+
 "</button></div>");


/* 2 bis — Mes tournois : la liste simple de tous les tournois
   préparés, liés au Calendrier (même liste : les 12 tournois Moja
   plus ceux créés dans Nouveau tournoi), triés par date, une ligne
   par tournoi. Un clic ouvre le tournoi : Équipes, Poules, Tableau
   final et Planning apparaissent dans le menu, pour ce tournoi-là.
   Avant le clic, ces sous-onglets n'apparaissent pas. */
var openTournoiKey=null;
/* ===== Socle réel : un compartiment de données PAR tournoi =====
   TOURNOIS_DATA[clé du tournoi] = {teams, orgTS, orgPools,
   playerEdits, eq, pool, bracket, conv, plan, notes, comm}.
   Ouvrir un tournoi charge son compartiment dans les variables
   de travail (TEAMS, POOL_STATE…) ; collectState le resynchronise
   et sauvegarde tout ensemble : la copie Supabase contient donc
   chaque tournoi séparément, sans rien mélanger. Un tournoi
   jamais ouvert part VIDE. L'ancienne sauvegarde de démonstration
   (sans tournoisData) n'est pas reprise dans les tournois réels :
   seuls le calendrier, les clubs, les indemnités et les réglages
   généraux sont conservés. */
var TOURNOIS_DATA={};
var bucketActuelKey=null;
function tournoiDataVide(t){
 var format=(typeof bracketFormatTournoi==="function")
  ?bracketFormatTournoi(t)
  :{cat:"P250",equipes:20,tetes:4,poules:"4x4",qualifies:1,
    meilleurs:0,direct:false,classementPoules:false};
 var bracket=bracketDefaultState();
 bracket.format=bracketFormatNormalise(format);
 bracket.taille=bracketTailleDepuisFormat(bracket.format);
 return{teams:[],orgTS:[],orgPools:{A:[],B:[],C:[],D:[]},
  playerEdits:{},eq:{extra:[],effacees:true},
  pool:poolDefaultState(),
  pool2:{pools:{},state:poolDefaultState(),faite:false},
  bracket:bracket,
  conv:convNormalise(null),plan:{places:{}},
  notes:{},comm:commNormalise(null)};}
function synchroniserBucket(){
 if(!bucketActuelKey)return;
 TOURNOIS_DATA[bucketActuelKey]={
  teams:TEAMS,orgTS:ORG_TS,orgPools:ORG_POOLS,
  playerEdits:PLAYER_EDITS,eq:EQ_STATE,pool:POOL_STATE,
  pool2:{pools:POOLS2,state:POOL2_STATE,faite:POOL2_FAITE},
  bracket:BRACKET_STATE,conv:CONV_STATE,plan:PLAN_STATE,
  notes:TEAM_NOTES,comm:COMM_STATE};}
function chargerBucket(key){
 synchroniserBucket();
 var t=key?calTournoiByKey(key):null;
 if(!key||!t){
  bucketActuelKey=null;
  var vide=tournoiDataVide(null);
  TEAMS=vide.teams;ORG_TS=vide.orgTS;ORG_POOLS=vide.orgPools;
  POOLS=ORG_POOLS;PLAYER_EDITS=vide.playerEdits;
  EQ_STATE=vide.eq;POOL_STATE=vide.pool;
  POOLS2=vide.pool2.pools;POOL2_STATE=vide.pool2.state;
  POOL2_FAITE=false;poolPhaseVue=1;
  BRACKET_STATE=vide.bracket;CONV_STATE=vide.conv;
  PLAN_STATE=vide.plan;TEAM_NOTES=vide.notes;
  COMM_STATE=vide.comm;
 }else{
  if(!TOURNOIS_DATA[key]||typeof TOURNOIS_DATA[key]!=="object")
   TOURNOIS_DATA[key]=tournoiDataVide(t);
  var b=TOURNOIS_DATA[key],def=tournoiDataVide(t);
  ["teams","orgTS","orgPools","playerEdits","eq","pool","pool2",
   "bracket","conv","plan","notes","comm"].forEach(function(k){
   if(b[k]==null||typeof b[k]!=="object")b[k]=def[k];});
  if(!Array.isArray(b.teams))b.teams=[];
  if(!Array.isArray(b.orgTS))b.orgTS=[];
  if(!Array.isArray(b.eq.extra))b.eq.extra=[];
  TEAMS=b.teams;ORG_TS=b.orgTS;ORG_POOLS=b.orgPools;
  POOLS=ORG_POOLS;PLAYER_EDITS=b.playerEdits;
  EQ_STATE=b.eq;POOL_STATE=b.pool;BRACKET_STATE=b.bracket;
  if(!b.pool2.pools||typeof b.pool2.pools!=="object")b.pool2.pools={};
  if(!b.pool2.state||typeof b.pool2.state!=="object")
   b.pool2.state=poolDefaultState();
  POOLS2=b.pool2.pools;POOL2_STATE=b.pool2.state;
  POOL2_FAITE=!!b.pool2.faite;poolPhaseVue=1;
  CONV_STATE=convNormalise(b.conv);b.conv=CONV_STATE;
  PLAN_STATE=b.plan;TEAM_NOTES=b.notes;
  COMM_STATE=commNormalise(b.comm);b.comm=COMM_STATE;
  bucketActuelKey=key;
 }
 TEAM_DEFAULTS=JSON.parse(JSON.stringify(TEAMS));
 applyPlayerEdits();
 /* Réafficher tous les écrans du tournoi avec SES données */
 if(typeof renderTeams==="function"){
  var rech=document.getElementById("teamSearch");
  renderTeams(rech?rech.value:"");}
 if(typeof renderPools==="function")renderPools(currentPool,true);
 if(typeof renderBracket==="function")renderBracket();
 if(typeof renderPlanning==="function")renderPlanning();
 if(typeof renderConvocation==="function")renderConvocation();
 if(typeof renderClassementFinal==="function")
  renderClassementFinal();
 if(typeof renderComm==="function")renderComm();
 if(typeof renderTousJoueurs==="function")renderTousJoueurs();
}
/* Mes tournois, deux onglets en haut à droite : À venir par
   défaut (aujourd'hui compris, ordre chronologique), Terminés
   du plus récent au plus ancien. */
var mesTournoisOnglet="avenir";
var TOURNOI_TABS=["equipes","poules","tirage","planning",
 "classement","convocations"];
function tournoiNom(t){var tete=[t.cat,t.genre].filter(Boolean)
 .join(" ");return tete?tete+" — "+t.club:t.club;}
/* Genre en toutes lettres, comme dans Nouveau tournoi. */
function genreLabel(t){
 return !t.genre?"":t.genre==="Hommes"?"Messieurs":t.genre;}
/* Heures à la française, même pour un ancien libellé collé :
   « 9h30 / 14h30 » devient « 9 h 30 / 14 h 30 ». */
function momentFr(m){
 var s=String(m||"");
 if(["Matinée","Journée","Soirée"].indexOf(s)>=0)return "";
 return s.replace(/(\d{1,2})\s*h\s*(\d{2})/g,"$1 h $2")
  .replace(/(\d{1,2}):(\d{2})/g,"$1 h $2");}
/* L'heure du tournoi, seule : horaires « 9 h 30 / 14 h 30 »
   quand ils existent, sinon l'heure de début. Jamais de
   Matinée / Journée / Soirée en plus (Yann 18/12). */
function tournoiHeureTxt(t){
 if(!t)return "";
 var h=momentFr(t.moment);
 if(h)return h;
 return t.heureDebut?calHeureTxt(t.heureDebut):"";}
function tournoiSousTitre(t){
 var parts=[];
 if(t.date===CAL_TODAY)parts.push("<span class='auj'>Aujourd'hui</span>");
 var heureST=tournoiHeureTxt(t);
 if(heureST)parts.push(momentFr(t.moment)?heureST:
  "Début à "+heureST);
 if(t.convocation)parts.push("Convocation à "+t.convocation.replace(":"," h ").replace(/^0/,""));
 return parts.join(" · ");}
/* Mois dépliables : le mois en cours arrive ouvert, les autres
   fermés. Le choix de Yann (ouvrir / fermer un mois) est gardé
   pendant la session, onglet par onglet, pour qu'un nouvel
   affichage (annuler un tournoi, changer d'onglet) ne le défasse
   pas. Si le mois en cours n'a aucun tournoi dans l'onglet, le
   premier mois affiché s'ouvre : jamais un écran tout fermé. */
var mesTournoisMoisOuverts={};
/* Pastille originale des mois : un mini-calendrier bleu nuit,
   anneaux turquoise en haut, mois en abrégé et année, petite
   balle de padel turquoise pâle dans le coin. Même pastille
   dans Mes tournois et Mes indemnités. */
function moisPastilleHTML(cle){
 var abrev=["JAN","FÉV","MAR","AVR","MAI","JUIN","JUIL","AOÛT",
  "SEPT","OCT","NOV","DÉC"];
 var p=String(cle||"").split("-");
 return "<span class='mois-pastille' aria-hidden='true'><i></i>"+
  "<b>"+(abrev[+p[1]-1]||"")+"</b><small>"+(p[0]||"")+"</small></span>";}
function renderMesTournois(){
 var zone=document.getElementById("mesTournoisList");if(!zone)return;
 var list=CAL_TOURNOIS.slice().sort(function(a,b){
  if(a.date!==b.date)return a.date<b.date?-1:1;
  var ha=a.heureDebut||"99:99",hb=b.heureDebut||"99:99";
  return ha<hb?-1:ha>hb?1:0;});
 /* Onglets À venir / Terminés : À venir = aujourd'hui et après,
    ordre chronologique ; Terminés = avant aujourd'hui, du plus
    récent au plus ancien. Logos des clubs sur chaque ligne. */
 var aVenir=list.filter(function(t){return t.date>=CAL_TODAY;});
 var termines=list.filter(function(t){return t.date<CAL_TODAY;})
  .reverse();
 var onglet=mesTournoisOnglet==="termines"?"termines":"avenir";
 list=onglet==="termines"?termines:aVenir;
 document.querySelectorAll("[data-mt-onglet]").forEach(
  function(b){
   var on=b.getAttribute("data-mt-onglet")===onglet;
   b.classList.toggle("on",on);
   b.setAttribute("aria-selected",on?"true":"false");});
 var nbA=document.getElementById("mtNbAvenir");
 if(nbA)nbA.textContent=aVenir.length;
 var nbT=document.getElementById("mtNbTermines");
 if(nbT)nbT.textContent=termines.length;
 var count=document.getElementById("mesTournoisCount");
 var nbAnnulesListe=list.filter(tournoiAnnule).length;
  count.textContent=list.length+
  (onglet==="termines"?" tournois terminés":" tournois à venir")+
  (nbAnnulesListe?" · "+nbAnnulesListe+
   (nbAnnulesListe===1?" annulé":" annulés"):"");
 var groupes=[],parGroupe={};
 list.forEach(function(t){
  var cle=t.date.slice(0,7);
  if(!parGroupe[cle]){parGroupe[cle]={cle:cle,items:[]};
   groupes.push(parGroupe[cle]);}
  parGroupe[cle].items.push(t);});
 var cleCourante=CAL_TODAY.slice(0,7);
 var cleDefaut=parGroupe[cleCourante]?cleCourante:
  (groupes.length?groupes[0].cle:null);
 /* Le mois du tournoi sélectionné s'ouvre toujours : en revenant
    dans Mes tournois, Yann retrouve son tournoi, pas un mois fermé. */
 list.forEach(function(t){
  if(calTournoiKey(t)===openTournoiKey)
   mesTournoisMoisOuverts[onglet+":"+t.date.slice(0,7)]=true;});
 var html=groupes.map(function(g){
  var p=g.cle.split("-");
  var nomMois=CAL_MOIS[+p[1]-1];
  nomMois=nomMois.charAt(0).toUpperCase()+nomMois.slice(1)+" "+p[0];
  var cleEtat=onglet+":"+g.cle;
  var ouvert=cleEtat in mesTournoisMoisOuverts
   ?mesTournoisMoisOuverts[cleEtat]:g.cle===cleDefaut;
  var nbAnnules=g.items.filter(tournoiAnnule).length;
  var lignes=g.items.map(function(t){
  var p=t.date.split("-"),d=new Date(+p[0],+p[1]-1,+p[2],12);
  var key=calTournoiKey(t),ouvert=key===openTournoiKey;
  var annule=tournoiAnnule(t);
  var jour=CAL_JOURS[(d.getDay()+6)%7];
  var sous=tournoiSousTitre(t);
  return "<div class='mtrow "+(CLUB_TINTS[t.club]||"")+
   (t.date<CAL_TODAY?" passe":"")+(t.date===CAL_TODAY?" aujourdhui":"")+
   (ouvert?" ouvert":"")+(annule?" annule":"")+
   "' data-lp-tournoi='"+key+"'>"+
   "<button type='button' class='mtopen' data-open-tournoi='"+key+"'"+
   (ouvert?" aria-current='true'":"")+
   " aria-label='Ouvrir le tournoi "+tournoiNom(t)+", "+
   tdDateComplete(t).toLowerCase()+(annule?", annulé":"")+"'>"+
   "<span class='mtdate'><span class='j'>"+
   jour.charAt(0).toUpperCase()+jour.slice(1)+"</span>"+
   "<span class='d'>"+(+p[2])+"</span>"+
   "<span class='m'>"+CAL_MOIS[+p[1]-1]+" "+p[0]+"</span></span>"+
   "<span class='mtmain'><span class='mtcat'>"+
   "<span class='mtcatnom'>"+t.cat+"</span>"+genreBadge(t)+
   (ouvert?"<span class='mtouvert'>Ouvert</span>":"")+"</span>"+
   (sous?"<span class='mtsub' style='display:block'>"+sous+"</span>":"")+
   "</span>"+
   /* Pastille Annulé au milieu de la cellule (Yann 18/12) :
      colonne centrale fixe, toujours réservée même vide, donc
      centrée et alignée d'une ligne à l'autre, club inchangé. */
   "<span class='mtannule'>"+(annule?annuleBadge():"")+"</span>"+
   "<span class='mtclub'>"+clubLogo(t.club)+
   "<span class='mtclubname'>"+t.club+"</span></span>"+
   "</button>"+
   /* Pas de bouton Annuler/Rétablir sur la ligne (Yann 18/12) :
      l'appui long suffit, il propose Annuler / Rétablir. */
   "<span class='mtchev' aria-hidden='true'>›</span></div>";
  }).join("");
  return "<details class='mtmonthbloc' data-mt-mois='"+cleEtat+"'"+
   (ouvert?" open":"")+">"+
   "<summary class='mtmonthhead' aria-label='"+nomMois+", "+
   g.items.length+" tournoi"+(g.items.length>1?"s":"")+
   " : déplier ou replier le mois'>"+
   moisPastilleHTML(g.cle)+
   "<span class='mtmonth-txt'><span class='mtmonth-name'>"+
   nomMois+"</span>"+
   "<span class='mtmonth-count'>"+g.items.length+" tournoi"+
   (g.items.length>1?"s":"")+"</span></span>"+
   (g.cle===cleCourante
    ?"<span class='mtmonth-courant'>Mois en cours</span>":"")+
   (nbAnnules?"<span class='mtmonth-annules'>"+nbAnnules+
    (nbAnnules===1?" annulé":" annulés")+"</span>":"")+
   "<span class='mois-chev' aria-hidden='true'>›</span></summary>"+
   "<div class='mtmonthrows'>"+lignes+"</div></details>";
 }).join("");
 zone.innerHTML=html||(onglet==="termines"
  ?"<p class='mut'>Aucun tournoi terminé pour le moment.</p>"
  :"<p class='mut'>Aucun tournoi à venir. Créez-en un dans Nouveau tournoi.</p>");
}
/* Menu Tournois, deux états. Aucun tournoi sélectionné :
   Calendrier, Nouveau tournoi et Mes tournois seulement.
   Tournoi sélectionné : Calendrier disparaît aussi, remplacé
   par le nom du tournoi sélectionné, Équipes, Poules, Tableau
   final, Planning, Classement final, Convocation, et le retour
   vers Mes tournois pour sortir. */
/* Menu selon le réel : Poules seulement s'il y a de vraies
   poules ; tableau final = « Tableau final ». */
function formatTournoiOuvert(t){
 if(t&&typeof bracketFormatTournoi==="function")
  return bracketFormatTournoi(t);
 if(typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE&&
    BRACKET_STATE.format)
  return bracketFormatNormalise(BRACKET_STATE.format);
 return null;}
function poulesReellesTournoi(t){
 var f=formatTournoiOuvert(t);
 if(!f||f.direct)return false;
 return (typeof taillesPoules==="function"&&
   taillesPoules(f.poules).length>0)||
  (typeof poolLettres==="function"&&poolLettres().length>0);}
function libelleTableauTournoi(t){
 var f=formatTournoiOuvert(t);
 return f&&f.direct?"Tableau final":"Tableau final";}
function renderOpenTournoi(){
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 if(!t)openTournoiKey=null;
 TOURNOI_TABS.forEach(function(id){
  var item=document.querySelector(".subitem[data-nav='"+id+"']");
  if(item){
   item.hidden=!t||(id==="poules"&&!poulesReellesTournoi(t))||
    (id==="tirage"&&typeof poulesPuisPoules==="function"&&
     poulesPuisPoules());
   if(id==="tirage"){
    var lab=item.querySelector("span");
    if(lab)lab.textContent=libelleTableauTournoi(t);}}});
 ["calendrier","creation"]
  .forEach(function(id){
  var item=document.querySelector(
   ".subitem[data-nav='"+id+"']:not(.navretour)");
  if(item)item.hidden=!!t;});
 var bloc=document.getElementById("navTournoiOuvert");
 if(bloc){
  bloc.hidden=!t;
  if(t){
   document.getElementById("navTournoiLogo").innerHTML=
    clubLogo(t.club);
   document.getElementById("navTournoiName").innerHTML=
    t.cat+genreBadge(t)+(tournoiAnnule(t)?annuleBadge():"");
   document.getElementById("navTournoiDate").textContent=
    tdDateComplete(t)+(tournoiHeureTxt(t)?" · "+tournoiHeureTxt(t):"");}}
 var retour=document.getElementById("navRetourTournois");
 if(retour)retour.hidden=!t;
 document.querySelectorAll("[data-openbar]").forEach(function(bar){
  bar.hidden=!t;
  if(!t){bar.innerHTML="";return;}
  var sous=[tdDateComplete(t),tournoiHeureTxt(t),
   t.convocation?"convocation à "+t.convocation.replace(":"," h ").replace(/^0/,""):""]
   .filter(Boolean).join(" · ");
  var titreBar=bar.getAttribute("data-openbar-title")==="Tableau final"
   ?libelleTableauTournoi(t)
   :bar.getAttribute("data-openbar-title");
  bar.innerHTML=
   "<div class='openbar-main'><h2 class='openbar-title'>"+
   titreBar+"</h2>"+
   "<p class='openbar-tournoi'><span class='openbar-name'>"+
   t.cat+genreBadge(t)+"</span>"+
   (tournoiAnnule(t)?annuleBadge():"")+
   (sous?"<span class='openbar-date'> · "+sous+"</span>":"")+
   "</p></div>"+
   "<button class='tp-openbtn' type='button' data-tp-open "+
   "aria-label='Paramètres du tournoi : pistes, heure de début, "+
   "catégorie, genre, club, date, qualifiés, classement "+
   "des poules, format par défaut'>Paramètres du tournoi</button>";});
 /* Le menu flottant du bas suit le tournoi sélectionné : présent seulement
    quand un tournoi est ouvert, absent sinon. */
 updateFloatMenu();
}
function openTournoi(key,allerA){
 var t=calTournoiByKey(key);if(!t)return null;
 openTournoiKey=key;
 try{localStorage.setItem("padelplus-tv-dernier-tournoi",key);}catch(e){}
 var pistesOuvert=pistesTournoi(t);
 if(pistesOuvert&&typeof setSeg==="function")
  setSeg("segTerrains",pistesOuvert);
 chargerBucket(key);
 renderOpenTournoi();
 renderMesTournois();
 /* Le tableau final se reconstruit tout seul selon le format
    de ce tournoi : celui choisi dans Nouveau tournoi pour un
    tournoi créé, le format de démonstration (20 équipes,
    4 têtes de série, 4 poules de 4) pour les tournois Moja. */
 if(typeof bracketSyncFormat==="function"&&
    typeof BRACKET_STATE!=="undefined")
  bracketSyncFormat(bracketFormatTournoi(t));
 if(allerA)show(allerA);
 return t;
}
/* 3 — Équipes : l'import Moja vit ici, en haut. Pas d'onglet séparé :
   bouton « Importer de Moja », contrôles pliés dedans, et les équipes
   déjà rangées dans l'organisation du tournoi : d'abord la colonne
   des têtes de série dans l'ordre, ensuite les poules en serpentin.
   Exemple de Yann : 20 équipes, 4 têtes de série, 4 poules de 4. */
defScreen("equipes","Tournois","Équipes",
 "<div class='openbar' data-openbar data-openbar-title='Équipes' hidden></div>"+
 "<div class='eq-actionsbar'>"+
 "<button type='button' class='eq-actionsbtn' id='eqActionsBtn'"+
 " aria-expanded='false' aria-controls='eqActionsPanel'"+
 " aria-label='Actions sur les équipes'>"+
 "Actions</button>"+
 "<div class='eq-actionspanel' id='eqActionsPanel' hidden></div></div>"+
 "<input type='search' id='teamSearch' placeholder='Rechercher un joueur par prénom ou par nom' aria-label='Rechercher un joueur par prénom ou par nom'>"+
 "<div id='teamOrg'></div>");
/* 5 — Poules */
defScreen("poules","Tournois","Poules",
 "<div class='openbar' data-openbar data-openbar-title='Poules' hidden></div>"+
 "<div class='seg' id='poolTabs'></div>"+
 "<div id='poolZone'></div>");

/* 6 — Tableau final en arbre : Tableau principal et Matchs de
   classement, différentiel de colonnes très léger, traits
   d'arbre alignés sur le centre des cartes. Aucun choix de
   taille à faire : le tableau est construit automatiquement
   selon le format du tournoi mis en place dans Nouveau
   tournoi (équipes, têtes de série, poules, qualifiés). */
defScreen("tirage","Tournois","Tableau final",
 "<div class='openbar' data-openbar data-openbar-title='Tableau final' hidden></div>"+
 "<div id='bracketZone'></div>"+
 "<details class='fold'><summary>Règles du tirage — toutes respectées</summary><div class='foldbody'>"+
 ["Le tableau est construit automatiquement selon le format du tournoi : équipes, têtes de série, poules et qualifiés",
  "Les têtes de série entrent directement dans le tableau final, les qualifiés des poules les rejoignent",
  "Tête de série n°1 placée en bas du tableau","Tête de série n°2 placée en haut du tableau",
  "Nombre de têtes de série du tableau final selon le guide FFT 2027 : la moitié des places du tour d'entrée de la meilleure équipe (quarts de finale : 4, huitièmes : 8), les suivantes placées par chapeaux 3-4, 5 à 8, 9 à 16",
  "En tableau final, même avec « 0 · Aucune » tête de série exemptée des poules, les meilleures équipes au poids sont les têtes de série du tableau et sont placées selon leur poids",
  "Deux équipes d'une même poule ne se rencontrent pas avant la finale",
  "Matchs de classement des perdants du tableau final ; pour les équipes de poule, seulement si vous choisissez Oui dans Nouveau tournoi (Non par défaut)"].map(function(r){
   return "<div class='check'><span class='tick'>✓</span><div><b>"+r+"</b></div></div>";}).join("")+
 "</div></details>"+
 "<div class='bm-overlay' id='bmOverlay' hidden>"+
 "<div class='bm-backdrop' data-bm-close></div>"+
 "<section class='bm-panel' role='dialog' aria-modal='true'"+
 " aria-labelledby='bmTitle'>"+
 "<button class='bm-close' type='button' data-bm-close"+
 " aria-label='Fermer'>×</button>"+
 "<div id='bmBody'></div></section></div>");

/* 7 — Convocation, dans la suite du tournoi sélectionné :
   Équipes, Poules, Tableau final, Planning, Classement final,
   Convocation. Celle de ce tournoi uniquement, jamais dans
   Communication générale. Aucun envoi sans le clic de Yann
   sur Envoyer ; dans la maquette, rien ne part réellement. */
defScreen("convocations","Tournois","Convocation",
 "<div class='openbar' data-openbar data-openbar-title='Convocation' hidden></div>"+
 "<div id='convZone'></div>");


/* Communication générale : les messages qui ne sont pas la
   convocation d'un tournoi. La convocation, elle, vit dans le
   tournoi sélectionné. Aucun envoi sans le clic sur Envoyer ;
   dans la maquette, rien ne part réellement. */
defScreen("tousjoueurs","Communication","Tous les joueurs",
 head("","Tous les joueurs","")+
 "<div id='tjZone'></div>");
defScreen("communication","Communication","Nouveau message",
 head("","Communication","")+
 "<div class='card'><h3>Nouveau message</h3>"+
 "<label class='f' for='commRecherche'>Destinataires</label>"+
 "<div id='commDestZone'></div>"+
 "<label class='f' for='commObjet' style='margin-top:16px'>Objet</label>"+
 "<input type='text' id='commObjet' placeholder='Ex. : terrains fermés dimanche matin'>"+
 "<label class='f' for='commTexte' style='margin-top:14px'>Message</label>"+
 "<textarea id='commTexte' rows='5' placeholder='Écrivez votre message…'></textarea>"+
 "<div class='chanrow' style='margin-top:16px'>"+
 [["E-mail","Envoyer par e-mail"],["SMS","Envoyer par SMS"],["WhatsApp","Envoyer par WhatsApp"]].map(function(c){
   return "<button class='actbtn' data-comm-channel='"+c[0]+"' type='button'>"+c[1]+"</button>";}).join("")+
 "</div><div id='commApercu'></div>"+
 "<p class='mut small' style='margin-top:12px'>"+
 "<b>Hors tournoi, seuls les joueurs avec Accord coché "+
 "dans Tous les joueurs reçoivent</b> ; les autres sont "+
 "retirés, avec avertissement. E-mail toujours en copie "+
 "cachée (Cci). WhatsApp en liste de diffusion, jamais en "+
 "groupe. SMS groupé : numéros parfois visibles, préférez "+
 "l'e-mail Cci. Rien ne part sans votre clic.</p></div>");

/* 7 bis — Planning du jour, refait : colonnes Piste 1 à N selon
   le nombre de pistes du tournoi, lignes de rotations « suivi
   de », horaires début → fin sur chaque carte, heure de fin
   exacte réelle quand le match est terminé. Le Planning lit
   l'état réel des Poules et du Tableau final : aucun état
   séparé, donc toujours synchronisé quand l'ordre change en
   Poules ou qu'un score tombe dans le Tableau. Lancement
   possible depuis le Planning, avec choix de la piste libre
   et du format comme partout. Déplacement manuel par
   glisser-déposer (ou bouton Déplacer puis toucher la case),
   avec contrôles : jamais avant le match qui qualifie, jamais
   une équipe deux fois dans la même rotation, jamais plus de
   2 matchs d'attente. Ordre automatique : les matchs de
   classement jouables passent avant le tour suivant du
   tableau, mélangés quand les pistes le permettent — jamais
   de demi-finales avant un classement jouable, finale en
   dernier. Vue juge-arbitre uniquement : les joueurs ne
   voient jamais ni heure de match ni piste. */
var PLAN_STATE={places:{}};
var PLAN_DEFAULT_JSON=JSON.stringify({places:{}});
var planDragKey=null,planMoveKey=null,planLaunchKey=null;
var planLaunchFormat=null;
var planScoreKey=null,planScoreWinner=null;
var planScoreAbandon=false,planScoreAutre=false;
var planScoreAbandonSel=null;
/* Saisie set par set (formats A, B, C) et mode WO / Abandon /
   Autre, comme dans les Poules et le Tableau final. */
var planScoreSaisie=null,planScoreSpecial=null;
function planNbPistes(){return poolNbPistes();}
function planDebutMin(){
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 var h=t&&t.heureDebut;
 if(h&&/^\d{1,2}:\d{2}$/.test(h)){
  var p=h.split(":");return (+p[0])*60+(+p[1]);}
 return 570;}
function planHeure(min){
 min=((Math.round(min)%1440)+1440)%1440;
 var h=Math.floor(min/60),m=min%60;
 return h+" h "+(m<10?"0":"")+m;}
function planMinutesTs(ts){
 var d=new Date(ts);return d.getHours()*60+d.getMinutes();}
function planDureeMoy(m){
 if(m.source==="poule")return 40;
 if(m.finale)return 65;
 if(m.round==="d")return 60;
 if(m.vue==="classement"||m.vue==="grille")return 45;
 return 50;}
function planEquipePool(id){
 if(!id)return null;
 var t=T(id);
 return{ident:"t"+id,teamId:id,plain:teamPlain(id),
  lignes:[fmtNom(t.p1),fmtNom(t.p2)]};}
function planEquipeBracket(eq){
 if(!eq)return null;
 return{ident:eq.teamId?"t"+eq.teamId:eq.key,
  teamId:eq.teamId||null,key:eq.key,plain:eq.plain,
  lignes:eq.lignes.slice()};}
/* Tous les matchs du tournoi, lus dans l'état réel : poules
   A à D, tableau principal, matchs de classement et grille
   des places. Chaque match connaît ses dépendances, son
   étape dans l'ordre du jour et son état réel. */
function planBuild(){
 var matchs=[],byKey={};
 function ajoute(m){matchs.push(m);byKey[m.key]=m;return m;}
 function ajoutePhase(pools,state,phase,depsBase){
  poolLettres(pools).forEach(function(letter){
  var slotsPoule=resolvePool(letter,pools,state);
  slotsPoule.forEach(function(s){
   var st=(state[letter]&&state[letter].m[s.id])||{};
   /* Poule de 3 ou 5 : équipes connues dès le départ, aucune
      dépendance. Poule de 4 : croisés après ouvertures, puis
      qualification et restant après les croisés. */
   var pre=phase===2?"poule2-":"poule-";
   var deps=(s.kind==="croise"
    ?[pre+letter+"-o1",pre+letter+"-o2"]
    :s.kind==="ouverture"||s.kind==="poule"?[]
    :[pre+letter+"-o1",pre+letter+"-o2",
      pre+letter+"-c1",pre+letter+"-c2"]).concat(depsBase||[]);
   ajoute({key:pre+letter+"-"+s.id,source:"poule",
    letter:letter,slotId:s.id,num:s.num,phase:phase,
    label:(phase===2?"2e phase · Poule ":"Poule ")+letter+" · M"+s.num,
    cls:"p"+letter.toLowerCase(),
    etat:s.etat,stage:(phase===2?20:0)+(s.kind==="poule"?s.num*0.8:s.num),
    groupe:0,deps:deps,
    a:planEquipePool(s.a),b:planEquipePool(s.b),
    aLab:null,bLab:null,
    score:s.etat==="termine"?s.score:null,
    wo:!!s.wo,abandon:!!s.abandon,
    winnerSide:s.etat==="termine"
     ?(s.winner===s.a?0:s.winner===s.b?1:null):null,
    winnerRef:s.etat==="termine"?s.winner:null,
    /* Même verrou que dans les Poules : score corrigeable
       tant que la suite de la poule n'est pas lancée. */
    verrouille:s.kind!=="poule"&&slotsPoule.some(function(x){
     return poolPhase(x.kind)>poolPhase(s.kind)&&
      (x.etat==="encours"||x.etat==="termine");}),
    format:typeof matchFormatEffectif==="function"
     ?matchFormatEffectif(s.format,null):(s.format||"D2"),
    pistePref:s.piste,
    pisteReelle:(s.etat==="encours"||s.etat==="termine")
     &&s.pisteManuelle?s.piste:null,
    lanceA:s.lanceA,duree:s.duree,balles:!!s.balles,
    finiA:typeof st.finiA==="number"?st.finiA:null,
    projete:!!s.projete});});});}
 var directPlan=typeof BRACKET_STATE!=="undefined"&&
  BRACKET_STATE&&BRACKET_STATE.format&&
  BRACKET_STATE.format.direct;
 if(!directPlan){
  ajoutePhase(POOLS,POOL_STATE,1,[]);
  if(typeof POOL2_FAITE!=="undefined"&&POOL2_FAITE){
   var clesPhase1=matchs.map(function(m){return m.key;});
   ajoutePhase(POOLS2,POOL2_STATE,2,clesPhase1);}}
 if(typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE&&
    typeof bracketResolve==="function"&&
    !(typeof poulesPuisPoules==="function"&&
      poulesPuisPoules())){
  var B=BRACKET_STATE.taille,data=bracketResolve(B);
  var defParId={};
  data.defs.tous.forEach(function(d){defParId[d.id]=d;});
  var stageMemo={};
  function stageDef(def){
   if(stageMemo[def.id]!=null)return stageMemo[def.id];
   var deps=[def.a,def.b].filter(function(src){
    return src&&(src.type==="winner"||src.type==="loser");});
   var st;
   if(def.finale)st=100;
   else if(def.vue==="barrage")st=9.4+def.col*0.1;
   else if(!deps.length)
    /* Classement des poules (si Oui) et barrage : après les
       poules, avant l'entrée des qualifiés dans le tableau. */
    st=(def.vue==="grille"||def.id.indexOf("cp")===0)?9.5:10;
   else{
    var base=Math.max.apply(null,deps.map(function(src){
     return stageDef(defParId[src.match]);}));
    /* Classement jouable avant le tour suivant du tableau :
       étape +0,5 contre +1 pour le tableau principal. */
    st=base+(def.vue==="principal"?1:0.5);}
   stageMemo[def.id]=st;return st;}
  /* Seuls le barrage et le classement des poules (cp)
     précèdent l'entrée des qualifiés dans le tableau. La
     grille des places (vue "grille") vient des perdants du
     tableau : la mettre avant le tableau créait une boucle
     (quarts en attente des Places 3 et 4) et un Planning vide. */
  var avantTableauKeys=data.defs.tous.filter(function(d){
   return d.vue==="barrage"||d.id.indexOf("cp")===0;})
   .map(function(d){return "tab-"+d.id;});
  var poolKeys=matchs.filter(function(m){
   return m.source==="poule";}).map(function(m){return m.key;});
  data.defs.tous.forEach(function(def){
   var r=data.resolu[def.id],st=r.st||{};
   var deps=[def.a,def.b].filter(function(src){
    return src&&(src.type==="winner"||src.type==="loser");})
    .map(function(src){return "tab-"+src.match;});
   /* Barrage et classement des poules : après toutes les
      poules de 1re phase, et les qualifiés n'entrent dans le
      tableau qu'après ces matchs. */
   if(def.vue==="barrage"||def.id.indexOf("cp")===0)
    deps=deps.concat(poolKeys.filter(function(k){
     return k.indexOf("poule2-")!==0;}));
   else if(def.vue==="principal"&&!deps.length&&!def.finale)
    /* Entrée dans le tableau : après les poules de 1re phase
       (qualifiés connus), le barrage et le classement des
       poules. En tableau final, poolKeys est vide : les
       quarts remplissent le Planning dès la 1re rotation. */
    deps=deps.concat(poolKeys.filter(function(k){
     return k.indexOf("poule2-")!==0;}),avantTableauKeys);
   ajoute({key:"tab-"+def.id,source:"tableau",defId:def.id,
    vue:def.vue,round:def.round||null,finale:!!def.finale,
    label:def.label,labelCourt:def.shortLabel||def.label,
    cls:def.vue==="principal"?"ptab":"pcla",
    etat:r.etat,stage:stageDef(def),
    groupe:def.vue==="principal"
     ?((r.etat==="termine"||r.etat==="encours")?1:3):2,
    deps:deps,
    a:planEquipeBracket(r.a),b:planEquipeBracket(r.b),
    aLab:r.a?null:def.a.label,bLab:r.b?null:def.b.label,
    score:r.etat==="termine"?st.score:null,
    wo:!!st.wo,abandon:!!st.abandon,
    winnerSide:r.etat==="termine"&&r.winner
     ?(r.winner.key===r.a.key?0:1):null,
    winnerRef:r.etat==="termine"&&r.winner?r.winner.key:null,
    /* Même verrou que dans le Tableau final. */
    verrouille:!!r.verrouille,
    format:matchFormatEffectif(st.format,def),
    pistePref:typeof st.piste==="number"?st.piste:null,
    pisteReelle:(r.etat==="encours"||r.etat==="termine")
     &&typeof st.piste==="number"?st.piste:null,
    lanceA:typeof st.lanceA==="number"?st.lanceA:null,
    duree:typeof st.duree==="number"?st.duree:null,
    balles:!!st.balles,
    finiA:typeof st.finiA==="number"?st.finiA:null,
    projete:false});});}
 /* Ordre du jour : poules, premier tour du tableau mélangé
    au classement jouable, classement avant chaque tour
    suivant, finale en dernier. */
 var sequence=matchs.slice().sort(function(x,y){
  return x.stage-y.stage||x.groupe-y.groupe||
   String(x.key).localeCompare(String(y.key));});
 /* Affectation rotation par rotation : à chaque rotation,
    les matchs jouables sont pris dans l'ordre du jour —
    étape, puis équipes qui attendent depuis le plus
    longtemps, classement avant tableau à étape égale — et
    remplissent les pistes libres. La finale n'est jouable
    qu'après tous les matchs de classement. Un déplacement
    manuel est gardé tant qu'il reste possible ; sinon le
    match glisse à la première case possible, tout seul. */
 var nb=planNbPistes(),cellules={},equipesRot={};
 var dernierRot={},restants=sequence.slice();
 function identsDe(m){
  return [m.a,m.b].filter(Boolean)
   .map(function(e){return e.ident;});}
 function attenteDe(m,rot){
  var max=0;
  identsDe(m).forEach(function(id){
   var att=dernierRot[id]==null?50:rot-dernierRot[id];
   if(att>max)max=att;});
  return max;}
 for(var rot=0;restants.length&&rot<200;rot++){
  var jouables=restants.filter(function(m){
   var manuel=PLAN_STATE.places[m.key];
   if(Array.isArray(manuel)&&typeof manuel[0]==="number"&&
      manuel[0]>rot)return false;
   if(m.finale&&matchs.some(function(x){
     return (x.vue==="classement"||x.vue==="grille"||x.vue==="barrage")&&
      (x.rot==null||x.rot>=rot);}))return false;
   return m.deps.every(function(k){
    return byKey[k]&&byKey[k].rot!=null&&byKey[k].rot<rot;});});
  jouables.sort(function(x,y){
   var ex=(x.etat==="termine"||x.etat==="encours")?0:1;
   var ey=(y.etat==="termine"||y.etat==="encours")?0:1;
   return x.stage-y.stage||ex-ey||
    attenteDe(y,rot)-attenteDe(x,rot)||
    x.groupe-y.groupe||
    String(x.key).localeCompare(String(y.key));});
  var choisis=[];
  jouables.forEach(function(m){
   if(choisis.length>=nb)return;
   var idents=identsDe(m);
   if(idents.some(function(id){
     return equipesRot[rot+"-"+id];}))return;
   var manuel=PLAN_STATE.places[m.key],pistes=[];
   function pousse(pp){
    if(pp>=1&&pp<=nb&&pistes.indexOf(pp)<0)pistes.push(pp);}
   pousse(m.pisteReelle);
   if(Array.isArray(manuel))pousse(manuel[1]);
   pousse(m.pistePref);
   for(var pp=1;pp<=nb;pp++)pousse(pp);
   if(m.pisteReelle)pistes=[m.pisteReelle];
   for(var pi=0;pi<pistes.length;pi++){
    if(cellules[rot+"-"+pistes[pi]])continue;
    m.rot=rot;m.piste=pistes[pi];
    cellules[rot+"-"+pistes[pi]]=m;
    idents.forEach(function(id){
     equipesRot[rot+"-"+id]=m;dernierRot[id]=rot;});
    choisis.push(m);break;}});
  restants=restants.filter(function(m){
   return choisis.indexOf(m)<0;});}
 restants.forEach(function(m,i){
  m.rot=199;m.piste=(i%nb)+1;});
 var maxRot=matchs.reduce(function(mx,m){
  return Math.max(mx,m.rot);},0);
 /* Horaires : première rotation à 9 h 30, chaque rotation
    suivante après la fin la plus tardive de la précédente,
    plus 5 minutes. Match terminé avec heure de fin réelle :
    fin exacte, début déduit de la durée. Match en cours :
    début réel du lancement, fin estimée. À venir : début
    et fin estimés, écrits comme tels. */
 var rotDebut=[],rotFin=[];
 for(var rot=0;rot<=maxRot;rot++){
  var debutRot=rot===0?planDebutMin()
   :(rotFin[rot-1]!=null?rotFin[rot-1]+5:planDebutMin());
  rotDebut[rot]=debutRot;
  var finMax=debutRot;
  matchs.filter(function(m){return m.rot===rot;})
   .forEach(function(m){
    var moy=planDureeMoy(m);
    if(m.etat==="termine"&&m.finiA){
     m.finMin=planMinutesTs(m.finiA);
     m.debutMin=m.finMin-Math.round((m.duree||moy*60)/60);
     m.finExacte=true;}
    else if(m.etat==="termine"){
     m.debutMin=debutRot;
     m.finMin=debutRot+Math.round((m.duree||moy*60)/60);
     m.finExacte=true;}
    else if(m.etat==="encours"&&m.lanceA){
     m.debutMin=planMinutesTs(m.lanceA);
     m.finMin=m.debutMin+5+moy;m.finExacte=false;}
    else{
     m.debutMin=debutRot;m.finMin=debutRot+moy;
     m.finExacte=false;}
    finMax=Math.max(finMax,m.finMin);});
  rotFin[rot]=finMax;}
 return{matchs:matchs,byKey:byKey,sequence:sequence,
  maxRot:maxRot,nbPistes:nb,rotDebut:rotDebut,rotFin:rotFin};}
/* Contrôles du Planning : dépendances, équipe deux fois dans
   la même rotation, attente de plus de 2 matchs. Renvoie le
   premier problème en toutes lettres, ou null. */
function planControle(matchs,byKey){
 var parEquipe={};
 for(var i=0;i<matchs.length;i++){
  var m=matchs[i];
  for(var k=0;k<m.deps.length;k++){
   var avant=byKey[m.deps[k]];
   if(avant&&m.rot<=avant.rot)
    return "« "+m.label+" » ne peut pas passer avant « "+
     avant.label+" ».";}
  var idents=[m.a,m.b].filter(Boolean);
  for(var j=0;j<idents.length;j++){
   var e=idents[j];
   var doublon=matchs.some(function(x){
    return x!==m&&x.rot===m.rot&&[x.a,x.b].some(function(y){
     return y&&y.ident===e.ident;});});
   if(doublon)
    return e.plain+" jouerait deux fois dans la même rotation.";
   if(!parEquipe[e.ident])
    parEquipe[e.ident]={plain:e.plain,rots:[]};
   if(parEquipe[e.ident].rots.indexOf(m.rot)<0)
    parEquipe[e.ident].rots.push(m.rot);}}
 var finale=matchs.filter(function(m){return m.finale;})[0];
 if(finale){
  var claApres=matchs.filter(function(m){
   return (m.vue==="classement"||m.vue==="grille")&&
    m.rot>=finale.rot;})[0];
  if(claApres)
   return "La finale se joue en dernier, après « "+
    claApres.label+" ».";}
 var demis=matchs.filter(function(m){
  return m.vue==="principal"&&m.round==="d";});
 for(var di=0;di<demis.length;di++){
  var demi=demis[di];
  var jouable=matchs.filter(function(m){
   return (m.vue==="classement"||m.vue==="grille")&&
    m.rot>demi.rot&&m.deps.every(function(k){
     return byKey[k]&&byKey[k].rot<demi.rot;});})[0];
  if(jouable)
   return "Jamais de demi-finales avant un classement "+
    "jouable : « "+jouable.label+" » passe d'abord.";}
 for(var id in parEquipe){
  var rots=parEquipe[id].rots.sort(function(x,y){return x-y;});
  for(var r=1;r<rots.length;r++)
   if(rots[r]-rots[r-1]-1>2)
    return parEquipe[id].plain+
     " attendrait plus de 2 matchs entre deux matchs.";}
 return null;}
/* Équipes déjà en train de jouer, tous écrans confondus :
   impossible de lancer un deuxième match pour elles. */
function planEquipesEnCours(exclureKey){
 var occ={};
 planBuild().matchs.forEach(function(m){
  if(m.etat!=="encours"||m.key===exclureKey)return;
  [m.a,m.b].filter(Boolean).forEach(function(e){
   occ[e.ident]={match:m,equipe:e};});});
 return occ;}
function planJoueDeja(idents,exclureKey){
 var occ=planEquipesEnCours(exclureKey);
 for(var i=0;i<idents.length;i++)
  if(occ[idents[i]])return occ[idents[i]];
 return null;}
function planEtatTxt(m,suivant){
 if(m.etat==="termine")return "Terminé";
 if(m.etat==="encours")return "En cours";
 /* Tout match non lancé est « À venir », équipes connues
    ou pas encore : aucun « En attente » dans le Planning.
    « Lancer » n'apparaît que si les équipes sont connues
    (état pret). */
 return "À venir";}
function planTeamHTML(m,cote){
 var e=cote?m.b:m.a,lab=cote?m.bLab:m.aLab;
 var gagne=m.etat==="termine"&&m.winnerSide===cote;
 var score="";
 if(m.etat==="termine"&&(m.score||m.wo)){
  /* Score par set, très visible : chiffre du vainqueur du
     set en case verte, texte blanc ; perdant en case blanche,
     texte bleu nuit, bord vert. Colonnes alignées. Le score
     affiché est le bouton, comme dans les Poules : un clic
     dessus rouvre la correction du score. */
  var chiffres=m.wo
   ?"<span class='plan-digit "+(gagne?"setwin":"setlose")+
    "'>"+(gagne?"WO":"–")+"</span>"
   :parseScore(m.score).map(function(x){
     var setGagne=x[cote]>x[1-cote];
     return "<span class='plan-digit "+
      (setGagne?"setwin":"setlose")+"'>"+x[cote]+"</span>";
    }).join("");
  var scoreLu=m.wo?"WO, forfait, compté "+
    poolWoScoreGagnant(m.format)+" au classement"
   :(m.abandon?"Abandon, score ":"Score : ")+m.score;
  score="<button type='button' class='plan-scoreclick"+
   (m.verrouille?" verrouille":"")+
   "' data-plan-score='"+m.key+"' aria-label='"+m.label+
   ", "+scoreLu+(m.verrouille
    ?". Score verrouillé : la suite est déjà lancée"
    :". Touchez le score pour le corriger")+
   "' title='"+(m.verrouille
    ?"Score verrouillé : la suite est déjà lancée"
    :"Touchez le score pour le corriger")+
   "'><span class='plan-scores' aria-hidden='true'>"+
   chiffres+"</span></button>";}
 if(!e)
  return "<p class='plan-team attente-nom'>"+
   "<span class='plan-coupe vide' aria-hidden='true'></span>"+
   "<span class='nom'>"+(lab||"À déterminer")+"</span>"+score+"</p>";
 /* Coupe par équipe, comme au Tableau final : match en cours,
    toucher la coupe du vainqueur ouvre le choix du score,
    vainqueur déjà coché. Terminé : coupe dorée du vainqueur.
    Plus de bouton Score au Planning. */
 var coupe=m.etat==="encours"
  ?"<button type='button' class='plan-coupe'"+
   " data-plan-coupe='"+m.key+"' data-cote='"+cote+
   "' title='"+e.plain+" a gagné : touchez la coupe, puis le score'"+
   " aria-label='"+e.plain+" a gagné : touchez la coupe, puis le score'>🏆</button>"
  :"<span class='plan-coupe"+(gagne?"":" vide")+
   "' aria-hidden='true'>"+(gagne?"🏆":"")+"</span>";
 return "<p class='plan-team"+(gagne?" gagnant":"")+
  (m.etat==="termine"&&!gagne?" perdant":"")+
  /* Noms l'un sous l'autre au Planning : pas de slash.
     Le slash ne sert que côte à côte sur une ligne. */
  "'>"+coupe+"<span class='nom'>"+e.lignes.map(function(l,i){
   return "<span class='plan-pname'"+
    (e.teamId?nomClicAttrs(e.teamId,i,l).replace(
     " class='nom-clic'",""):"")+">"+
    (e.teamId&&typeof convPointHTML==="function"
     ?convPointHTML(e.teamId+"-"+i,true,true):"")+
    l+"</span>";}).join("")+
  "</span>"+score+"</p>";}
function planMatchHTML(m,suivant){
 var etat=m.etat;
 var deplacable=etat==="pret"||etat==="attente";
 var horaire=planHeure(m.debutMin)+" → "+planHeure(m.finMin)+
  (etat==="termine"?" · fin exacte"
   :etat==="encours"?" · fin estimée":" · estimé");
 var actions="";
 if(etat==="pret")
  actions="<button type='button' class='plan-launch'"+
   " data-plan-launch='"+m.key+"' aria-label='Lancer "+
   m.label+", choisir le format du match et une piste libre'>"+
   "Lancer</button>";
 else if(etat==="attente")
  actions="";
 else if(etat==="encours"){
  var tp=poolTimerState(m.lanceA||Date.now());
  actions="<span class='pm-timer plan-timer "+tp.phase+
   "' data-pm-timer='"+m.lanceA+"'><span class='pm-tdot'></span>"+
   "<span class='pm-tlab' data-pm-tlab>"+tp.lab+"</span>"+
   "<span class='pm-tval' data-pm-tval>"+tp.val+"</span></span>"+
   /* Flèche retour à la place de Score, comme au Tableau
      final : le score se rentre par la coupe de l'équipe. */
   "<button type='button' class='match-reset plan-reset-fleche'"+
   " data-plan-reset='"+m.key+"' title='Réinitialiser : arrêter "+
   "le match et le remettre à lancer' aria-label='Réinitialiser "+
   m.label+" : arrêter le match et le remettre à lancer'>↺</button>";}
 else
  actions="<span class='plan-next'>Piste "+m.piste+
   (m.duree?" · durée "+Math.round(m.duree/60)+" min":"")+"</span>"+
   ("<button type='button' class='plan-balles pm-balles"+
     (m.balles?" donnees":"")+"' data-plan-balles='"+m.key+
     "' aria-pressed='"+!!m.balles+"' aria-label='"+m.label+
     " : balles neuves "+(m.balles?"données":"à donner")+
     "' title='Balles neuves : "+(m.balles?"données":"à donner")+
     " — touchez pour changer'><span class='balldot' aria-hidden='true'>"+
     "<svg viewBox='0 0 24 24' focusable='false'>"+
     "<circle class='ballbody' cx='12' cy='12' r='10'></circle>"+
     "<g clip-path='url(#ballClip)'>"+
     "<circle class='ballfelt' cx='12' cy='12' r='10'></circle>"+
     "<path class='ballseamshadow' d='M5 4.8 C9 7.7 9 16.3 5 19.2'></path>"+
     "<path class='ballseamshadow' d='M19 4.8 C15 7.7 15 16.3 19 19.2'></path>"+
     "<path class='ballseam' d='M4.8 4.6 C8.8 7.5 8.8 16.5 4.8 19.4'></path>"+
     "<path class='ballseam' d='M19.2 4.6 C15.2 7.5 15.2 16.5 19.2 19.4'></path>"+
     "<ellipse class='ballhi' cx='8.6' cy='7.4' rx='5.2' ry='3.6'"+
     " transform='rotate(-24 8.6 7.4)'></ellipse></g>"+
     "</svg></span></button>")+
   "<button type='button' class='match-reset plan-reset-fleche'"+
   " data-plan-reset='"+m.key+"' title='Réinitialiser ce match'"+
   " aria-label='Réinitialiser "+m.label+
   " : effacer le score et remettre le match à lancer'>↺</button>";
 if(deplacable)
  actions+="<button type='button' class='plan-move'"+
   " data-plan-move='"+m.key+"' aria-pressed='"+
   (planMoveKey===m.key)+"' aria-label='Déplacer "+m.label+
   " vers une autre piste ou une autre rotation'"+
   " title='Glisser-déposer, ou toucher puis toucher la case de destination'>"+
   "⇅</button>";
 return "<article class='plan-match "+etat+" "+m.cls+
  (saisieMultiSets(m.format)?" multi":"")+
  (suivant?" suivant":"")+
  (planMoveKey===m.key?" deplace":"")+"' data-plan-key='"+m.key+
  "'"+(deplacable?" draggable='true'":"")+
  " aria-label='"+m.label+", "+planEtatTxt(m,suivant)+
  ", piste "+m.piste+"'>"+
  "<div class='plan-top'><span class='plan-phase "+m.cls+"'>"+
  (m.labelCourt||m.label)+"</span>"+
  "<span class='mf-badge' title='Format du match : "+
  matchFormatLabel(m.format)+"'>"+m.format+"</span>"+
  "<span class='plan-etat "+etat+(suivant?" suivant":"")+"'>"+
  planEtatTxt(m,suivant)+"</span></div>"+
  "<p class='plan-horaire'>"+horaire+"</p>"+
  "<div class='plan-teams'>"+planTeamHTML(m,0)+
  planTeamHTML(m,1)+"</div>"+
  "<div class='plan-actions'>"+actions+"</div></article>";}
function renderPlanning(){
 var zone=document.getElementById("planZone");if(!zone)return;
 if(!TEAMS.length){
  zone.innerHTML="<p class='eq-vide'>Aucune équipe constituée "+
   "dans ce tournoi pour le moment.<br>Le Planning "+
   "apparaîtra dès que les équipes seront rangées.</p>";
  return;}
 var data=planBuild(),matchs=data.matchs,nb=data.nbPistes;
 var nbT=matchs.filter(function(m){
  return m.etat==="termine";}).length;
 var nbC=matchs.filter(function(m){
  return m.etat==="encours";}).length;
 var nbA=matchs.filter(function(m){
  return m.etat==="pret"||m.etat==="attente";}).length;
 var probleme=planControle(matchs,data.byKey);
 /* Prochaine rotation : la première avec un match prêt, dans
    l'ordre du Planning — classement jouable d'abord. Libellé
    « À venir » comme les autres ; « En cours » seulement pour
    un match réellement lancé. */
 var rotSuivant=null;
 matchs.forEach(function(m){
  if(m.etat==="pret"&&(rotSuivant==null||m.rot<rotSuivant))
   rotSuivant=m.rot;});
 var colonnes="74px repeat("+nb+",minmax(0,1fr))";
 var html="<div class='plan-sum'><span><b>"+matchs.length+
  " matchs</b> · "+nb+" piste"+(nb>1?"s":"")+"</span>"+
  "<span>Début <b>"+planHeure(data.rotDebut[0])+"</b></span>"+
  "<span>Fin estimée <b>"+
  planHeure(data.rotFin[data.maxRot])+"</b></span>"+
  "<span><b>"+nbT+"</b> terminés · <b>"+nbC+
  "</b> en cours · <b>"+nbA+"</b> à venir</span>"+
  (probleme
   ?"<span class='plan-alerte'>⚠ "+probleme+"</span>"
   :"<span class='ok'>✓ Attente : jamais plus de 2 matchs</span>")+
  "</div>"+
  "<div class='plan-legend'>"+
  (function(){
   var vus={},out=[];
   matchs.forEach(function(m){
    var lab=m.source==="poule"
     ?(m.phase===2?"2e phase · Poule ":"Poule ")+m.letter
     :m.vue==="barrage"?"Barrage meilleurs seconds"
     :m.vue==="principal"
      ?(typeof poulesPuisPoules==="function"&&
        poulesPuisPoules()?"":"Tableau final")
      :"Classement du tableau final";
    if(!lab||vus[lab])return;vus[lab]=true;
    out.push("<span class='plan-phase "+m.cls+"'>"+lab+
     "</span>");});
   return out.join("");})()+"</div>"+
  "<div class='plan-table' style='--plan-cols:"+colonnes+"'>"+
  "<div class='plan-row plan-headrow'><span></span>"+
  Array.from({length:nb},function(_,i){
   return "<span class='plan-pistehead'>Piste "+(i+1)+"</span>";
  }).join("")+"</div>";
 for(var rot=0;rot<=data.maxRot+(planMoveKey?1:0);rot++){
  var derniereVide=rot===data.maxRot+1;
  var etiquette=rot===0
   ?"<b>"+planHeure(data.rotDebut[0])+"</b>"
   :"<span>suivi de</span><small>"+
    planHeure(data.rotDebut[rot]!=null?data.rotDebut[rot]
     :data.rotFin[data.maxRot]+5)+"</small>";
  html+="<div class='plan-row' aria-label='Rotation "+(rot+1)+"'>"+
   "<div class='plan-rotlab'>"+etiquette+"</div>";
  for(var piste=1;piste<=nb;piste++){
   var m=matchs.filter(function(x){
    return x.rot===rot&&x.piste===piste;})[0];
   html+="<div class='plan-cell"+
    (planMoveKey?" cible":"")+"' data-plan-cell='"+rot+"-"+piste+
    "' data-rot='"+rot+"' data-piste='"+piste+"'>"+
    (m?planMatchHTML(m,rot===rotSuivant&&m.etat==="pret")
      :"<div class='plan-match libre'><p>Libre</p></div>")+
    "</div>";}
  html+="</div>";
  if(derniereVide)break;}
 html+="</div>";
 zone.innerHTML=html;}
/* Déplacement manuel : échange si la case visée contient un
   match à venir, refus en toutes lettres si un contrôle
   casse. Sauvegardé à l'instant, annulable. */
function planDeplacer(key,rot,piste){
 var data=planBuild(),m=data.byKey[key];
 if(!m)return;
 if(m.etat!=="pret"&&m.etat!=="attente"){
  toast("« "+m.label+" » est "+
   (m.etat==="termine"?"terminé":"en cours")+
   " : il ne se déplace plus.");return;}
 if(m.rot===rot&&m.piste===piste){planMoveKey=null;renderPlanning();return;}
 var occupant=data.matchs.filter(function(x){
  return x.rot===rot&&x.piste===piste&&x.key!==key;})[0];
 if(occupant&&occupant.etat!=="pret"&&occupant.etat!=="attente"){
  toast("Impossible : la piste "+piste+" de cette rotation est "+
   "prise par « "+occupant.label+" », "+
   (occupant.etat==="termine"?"déjà terminé":"en cours")+".",5200);
  return;}
 var placesAvant=JSON.parse(JSON.stringify(PLAN_STATE.places));
 PLAN_STATE.places[key]=[rot,piste];
 if(occupant)PLAN_STATE.places[occupant.key]=[m.rot,m.piste];
 var apres=planBuild();
 var probleme=planControle(apres.matchs,apres.byKey);
 var deplace=apres.byKey[key];
 if(probleme||!deplace||deplace.rot!==rot||deplace.piste!==piste){
  PLAN_STATE.places=placesAvant;
  toast("Déplacement refusé : "+
   (probleme||"cette case n'est pas possible pour « "+
    m.label+" »."),5600);
  renderPlanning();return;}
 planMoveKey=null;
 renderPlanning();saveState();
 toast("« "+m.label+" » déplacé : rotation "+(rot+1)+
  ", piste "+piste+
  (occupant?" — échange avec « "+occupant.label+" »":"")+
  ". Sauvegardé à l'instant.",5200);}
/* Lancement depuis le Planning : même fenêtre qu'ailleurs,
   format pré-sélectionné par défaut et modifiable, pistes
   libres cliquables, occupées grisées. Impossible si une
   des deux équipes joue déjà un autre match. */
function planOuvrirLancement(key){
 var data=planBuild(),m=data.byKey[key];
 if(!m||m.etat!=="pret")return;
 planLaunchKey=key;planLaunchFormat=m.format;
 planScoreKey=null;planScoreWinner=null;
 planRenderLancement();}
function planFermerLancement(){
 planLaunchKey=null;planLaunchFormat=null;
 planScoreKey=null;planScoreWinner=null;
 planScoreAbandon=false;planScoreAutre=false;
 planScoreAbandonSel=null;
 planScoreSaisie=null;planScoreSpecial=null;
 var ov=document.getElementById("planOverlay");
 if(ov){ov.hidden=true;ov.innerHTML="";}}
function planRenderLancement(){
 var ov=document.getElementById("planOverlay");if(!ov)return;
 var data=planBuild(),m=data.byKey[planLaunchKey];
 if(!m){planFermerLancement();return;}
 var occPistes={};
 data.matchs.forEach(function(x){
  if(x.etat==="encours"&&x.pisteReelle)
   occPistes[x.pisteReelle]=x;});
 var idents=[m.a,m.b].filter(Boolean)
  .map(function(e){return e.ident;});
 var deja=planJoueDeja(idents,m.key);
 var boutons="",libres=0;
 for(var p=1;p<=data.nbPistes;p++){
  var occupant=occPistes[p];
  var bloque=!!occupant||!!deja;
  if(!bloque)libres++;
  boutons+="<button type='button' class='"+
   (bloque?"occupee":p===m.piste?"prevue":"libre")+
   "' data-plan-piste='"+p+"'"+
   (bloque?" disabled":"")+
   " aria-label='Lancer "+m.label+" sur la piste "+p+
   (occupant?", occupée par "+occupant.label:
    deja?", impossible, une équipe joue déjà":
    p===m.piste?", prévue au planning, libre":", libre")+"'>"+
   lxPisteInner(p,
    occupant?"Occupée":deja?"Impossible":
     p===m.piste?"Prévue au planning":"Libre",
    occupant?occupant.label:
     deja?"Équipe déjà en match":"")+
   "</button>";}
 ov.innerHTML="<div class='bm-backdrop' data-plan-close></div>"+
  "<section class='bm-panel' role='dialog' aria-modal='true'"+
  " aria-label='Lancer "+m.label+"'>"+
  "<h3>Lancer — "+m.label+"</h3>"+
  "<button type='button' class='bm-close' data-plan-close"+
  " aria-label='Fermer sans lancer'>×</button>"+
  "<p class='bm-sub'>"+(m.a?m.a.plain:"")+" contre "+
  (m.b?m.b.plain:"")+"</p>"+
  (deja?"<p class='plan-alerte' style='margin:10px 0'>"+
   "Impossible de lancer : "+deja.equipe.plain+
   " joue déjà « "+deja.match.label+" ». Attendez la fin de "+
   "ce match.</p>":"")+
  matchFormatSelectHTML(
   (matchFormatValide(planLaunchFormat)||planLaunchFormat==="S6")
   ?planLaunchFormat:m.format,
   "data-plan-format")+
  lxPisteSection(data.nbPistes,boutons)+
  (!deja&&!libres
   ?"<p class='lx-hint'>Aucune piste "+
    "libre : impossible de lancer pour le moment, attendez la "+
    "fin d'un match en cours.</p>":"")+
  "</section>";
 ov.hidden=false;
 var close=ov.querySelector(".bm-close");
 if(close)close.focus();}
function planLancer(piste){
 var data=planBuild(),m=data.byKey[planLaunchKey];
 if(!m||m.etat!=="pret"){planFermerLancement();return;}
 var occupant=data.matchs.filter(function(x){
  return x.etat==="encours"&&x.pisteReelle===piste;})[0];
 if(occupant){
  toast("Impossible de lancer sur la piste "+piste+
   " : elle est occupée par "+occupant.label+
   ". Choisissez une piste libre.",5200);
  planRenderLancement();return;}
 var idents=[m.a,m.b].filter(Boolean)
  .map(function(e){return e.ident;});
 var deja=planJoueDeja(idents,m.key);
 if(deja){
  toast("Impossible de lancer : "+deja.equipe.plain+
   " joue déjà « "+deja.match.label+" ».",5200);
  planRenderLancement();return;}
 demanderPresenceAvantLancement(
  [m.a&&m.a.teamId,m.b&&m.b.teamId],m.label,function(){
 var format=(matchFormatValide(planLaunchFormat)||
  planLaunchFormat==="S6")?planLaunchFormat:m.format;
 if(m.source==="poule"){
  var ctxL=poolCtx(m.phase||1);
  var st=ctxL.state[m.letter];
  var slot=resolvePool(m.letter,ctxL.pools,ctxL.state).filter(function(s){
   return s.id===m.slotId;})[0];
  st.m[m.slotId].a=slot.a;st.m[m.slotId].b=slot.b;
  /* Même renumérotation qu'un lancement depuis les Poules */
  var etats={};
  resolvePool(m.letter,ctxL.pools,ctxL.state).forEach(function(x){etats[x.id]=x.etat;});
  var cible=st.ordre.findIndex(function(x){
   return etats[x]!=="termine"&&etats[x]!=="encours";});
  var from=st.ordre.indexOf(m.slotId);
  if(cible>=0&&from>cible){
   st.ordre.splice(from,1);st.ordre.splice(cible,0,m.slotId);}
  var comp={o1:"o2",o2:"o1",c1:"c2",c2:"c1",q:"r",r:"q"}[m.slotId];
  if(comp&&etats[comp]!=="termine"&&etats[comp]!=="encours"&&cible>=0){
   var fromComp=st.ordre.indexOf(comp);
   if(fromComp!==cible+1){
    st.ordre.splice(fromComp,1);
    st.ordre.splice(cible+1,0,comp);}}
  st.m[m.slotId].etat="encours";
  st.m[m.slotId].piste=piste;
  st.m[m.slotId].format=format;
  st.m[m.slotId].lanceA=Date.now();
  st.m[m.slotId].finiA=null;
 }else{
  bracketSetMatch(m.defId,{etat:"encours",piste:piste,
   format:format,lanceA:Date.now(),finiA:null});}
 planFermerLancement();
 renderPlanning();
 if(typeof refreshPool==="function")refreshPool();
 if(typeof renderBracket==="function")renderBracket();
 saveState();
 toast(m.label+" lancé sur la piste "+piste+", format "+
  format+(echauffementSecondes()?" : échauffement "+(echauffementSecondes()/60)+" minutes en décompte, puis le ":" : le ")+
  "chronomètre du match monte tout seul. Sauvegardé à "+
  "l'instant.",5200);
});}
/* Correction d'un score depuis le Planning : clic sur le
   score d'un match terminé, même fenêtre et même déroulement
   que dans les Poules — 1. qui a gagné (vainqueur actuel déjà
   choisi), 2. le score dans le sens du vainqueur, en grandes
   cases selon le format du match, ou WO, ou Abandon avec le
   score au moment de l'arrêt, ou autre score en saisie libre.
   Rien n'est effacé avant le nouveau score. Même verrou que
   partout : impossible si la suite est déjà lancée, et le clic
   l'explique en toutes lettres. La correction écrit dans
   l'état réel des Poules ou du Tableau final : classement de
   poule, tableau, classement final et Planning se recalculent
   à l'instant. Sauvegardé à l'instant, Annuler peut défaire. */
function planScoreRefs(m){
 return m.source==="poule"
  ?[m.a.teamId,m.b.teamId]:[m.a.key,m.b.key];}
function planOuvrirScore(key,cote){
 var m=planBuild().byKey[key];
 if(!m||(m.etat!=="termine"&&m.etat!=="encours")||!m.a||!m.b)return;
 if(m.etat==="termine"&&m.verrouille){
  toast("Score verrouillé : « "+m.label+" » ne peut plus "+
   "être corrigé, la suite "+
   (m.source==="poule"?"de la poule":"du tableau")+
   " est déjà lancée.",5600);
  return;}
 planMoveKey=null;planLaunchKey=null;planLaunchFormat=null;
 planScoreKey=key;
 planScoreWinner=m.etat==="termine"?m.winnerRef
  :(cote!=null?planScoreRefs(m)[cote]:null);
 planScoreAbandon=false;planScoreAutre=false;
 planScoreAbandonSel=null;
 planScoreSaisie=saisieNeuve();planScoreSpecial=null;
 planRenderScore();}
function planRenderScore(){
 var ov=document.getElementById("planOverlay");if(!ov)return;
 var m=planBuild().byKey[planScoreKey];
 if(!m||(m.etat!=="termine"&&m.etat!=="encours")||!m.a||!m.b){
  planFermerLancement();return;}
 var refs=planScoreRefs(m),fmt=m.format;
 var equipes=[m.a,m.b];
 var multiP=saisieMultiSets(fmt);
 var titreP=m.etat==="termine"?"Corriger le score":"Entrer le score";
 var html="<div class='bm-backdrop' data-plan-close></div>"+
  "<section class='bm-panel' role='dialog' aria-modal='true'"+
  " aria-label='"+titreP+", "+m.label+"'>"+
  "<h3>"+titreP+" — "+m.label+"</h3>"+
  "<button type='button' class='bm-close' data-plan-close"+
  " aria-label='Fermer sans "+(m.etat==="termine"?"corriger":"saisir")+
  "'>×</button>"+
  "<p class='bm-sub'>"+m.a.plain+" contre "+m.b.plain+
  (multiP?" — format "+fmt+" ("+poolFormatShort(fmt)+
   "), set par set":"")+"</p>";
 if(multiP&&!planScoreSpecial){
  /* Formats A, B, C : saisie set par set, comme partout. */
  if(!planScoreSaisie)planScoreSaisie=saisieNeuve();
  html+=saisieSetsHTML({fmt:fmt,sa:planScoreSaisie,prefix:"bm",
    noms:[m.a.plain,m.b.plain],plains:[m.a.plain,m.b.plain],
    badges:null,
    teamAttr:function(cote){
     return"data-plan-set-team='"+cote+"'";},
    scoreAttr:function(sc){
     return"data-plan-set-score='"+sc+"'";},
    resetAttr:"data-plan-set-reset"})+
   "<div class='bm-special'>"+
   "<button type='button' class='bm-wobtn'"+
   " data-plan-score-special='wo'"+
   " aria-label='WO — forfait de l’équipe adverse, compté "+
   poolWoScoreGagnant(fmt)+" au classement'>WO — forfait, compté "+
   poolWoScoreGagnant(fmt)+"</button>"+
   "<button type='button' class='bm-abandonbtn'"+
   " data-plan-score-special='abandon'"+
   " aria-label='Abandon — l’équipe adverse abandonne en cours de match'>"+
   "Abandon</button>"+
   "<button type='button' class='bm-autrebtn'"+
   " data-plan-score-special='autre'>Autre score…</button></div>"+
   "</section>";
  ov.innerHTML=html;ov.hidden=false;
  var closeP=ov.querySelector(".bm-close");
  if(closeP)closeP.focus();
  return;}
 html+="<p class='bm-step'><b>1. Qui a gagné"+
  (multiP?" le match":"")+" ?</b>"+
  (multiP?" <button type='button' class='bm-setreset'"+
   " data-plan-score-retour-sets>Retour à la saisie set par set"+
   "</button>":"")+"</p>"+
  "<div class='bm-winnerchoix'>"+equipes.map(function(eq,i){
   var choisie=planScoreWinner===refs[i];
   return "<button type='button' class='bm-winnerbtn"+
    (choisie?" choisie":"")+"' data-plan-score-winner='"+i+
    "' aria-pressed='"+!!choisie+"' aria-label='"+
    eq.plain+" a gagné'><span>"+eq.plain+"</span>"+
    (choisie?"<span class='bm-check'>✓</span>":"")+
    "</button>";}).join("")+"</div>";
 if(planScoreWinner!=null){
  var vainqueur=planScoreWinner===refs[0]?m.a:m.b;
  html+=(multiP
   ?"<p class='bm-step'><b>"+vainqueur.plain+
    "</b> a gagné le match ✓</p>"
   :"<p class='bm-step'><b>"+vainqueur.plain+"</b> a gagné ✓ — "+
    "<b>2. Touchez le score</b>, toujours dans le sens du "+
    "vainqueur (format "+fmt+" — "+poolFormatShort(fmt)+
    ") :</p><div class='bm-scores'>"+
    poolScoreProposals(fmt).map(function(sc){
     return "<button type='button' class='bm-scorechip'"+
      " data-plan-score-chip='"+sc+"' aria-label='Score "+sc+
      (scoreTB(sc,fmt)?", jeu décisif":"")+"'>"+
      scoreBoxesHTML(sc,null,fmt)+"</button>";}).join("")+"</div>")+
   "<div class='bm-special'>"+
   "<button type='button' class='bm-wobtn' data-plan-score-wo"+
   " aria-label='WO — forfait de l’équipe adverse, compté "+
   poolWoScoreGagnant(fmt)+" au classement'>WO — forfait, compté "+
   poolWoScoreGagnant(fmt)+"</button>"+
   "<button type='button' class='bm-abandonbtn'"+
   " data-plan-score-abandon aria-expanded='"+planScoreAbandon+
   "' aria-label='Abandon — l’équipe adverse abandonne en cours de match'>"+
   "Abandon</button>"+
   "<button type='button' class='bm-autrebtn'"+
   " data-plan-score-autre aria-expanded='"+planScoreAutre+
   "'>Autre score…</button></div>";
  if(planScoreAbandon){
   var abPret=planScoreAbandonSel&&
    planScoreAbandonSel.w!=null&&planScoreAbandonSel.l!=null;
   html+="<div class='bm-zone'><p class='bm-step'>"+
    "Score au moment de l'abandon — <b>touchez les chiffres</b>, "+
    "vainqueur à gauche :</p>"+
    abandonChoixHTML(planScoreAbandonSel,
     "data-plan-score-abandon-num",fmt)+
    "<button type='button' class='bm-valider'"+
    " data-plan-score-valider-abandon"+
    (abPret?"":" disabled")+">Valider l'abandon</button>"+
    "<p class='bm-hint'>Classement selon le score réel : "+
    "3 points et le set pour le vainqueur, jeux réels comptés.</p></div>";}
  if(planScoreAutre){
   var nbSets=["D1","D2","E","F"].indexOf(fmt)>=0?1:3;
   var champs="";
   for(var i=1;i<=nbSets;i++)
    champs+="<label>Set "+i+" <input type='number' min='0' max='30'"+
     " id='plan-autre-w"+i+"' aria-label='Set "+i+
     ", jeux du gagnant'> – <input type='number' min='0' max='30'"+
     " id='plan-autre-l"+i+"' aria-label='Set "+i+
     ", jeux du perdant'></label>";
   html+="<div class='bm-zone'><div class='bm-autre'>"+champs+
    "</div><button type='button' class='bm-valider'"+
    " data-plan-score-valider-autre>Valider ce score</button>"+
    "<p class='bm-hint'>Gagnant à gauche, perdant à droite"+
    (nbSets===3?", 3e set seulement s'il a été joué":"")+
    ".</p></div>";}}
 html+="</section>";
 ov.innerHTML=html;
 ov.hidden=false;
 var close=ov.querySelector(".bm-close");
 if(close)close.focus();}
function planAppliquerScore(scoreGagnant,wo,abandon){
 var m=planBuild().byKey[planScoreKey];
 if(!m||(m.etat!=="termine"&&m.etat!=="encours")||
    planScoreWinner==null)return;
 if(m.etat==="termine"&&m.verrouille){planOuvrirScore(m.key);return;}
 var correctionP=m.etat==="termine";
 var dureeP=null;
 if(m.lanceA&&!correctionP){
  var ecouleP=(Date.now()-m.lanceA)/1000;
  var echP=echauffementSecondes();dureeP=Math.round(ecouleP>echP?ecouleP-echP:ecouleP);}
 var refs=planScoreRefs(m);
 var vainqueur=planScoreWinner===refs[0]?m.a:m.b;
 var scoreOriente=wo?"WO"
  :(planScoreWinner===refs[0]?scoreGagnant
   :parseScore(scoreGagnant).map(function(x){
     return x[1]+"-"+x[0];}).join(" "));
 if(m.source==="poule"){
  var ctxS=poolCtx(m.phase||1);
  var slot=resolvePool(m.letter,ctxS.pools,ctxS.state).filter(function(s){
   return s.id===m.slotId;})[0];
  var st=ctxS.state[m.letter].m[m.slotId];
  /* Équipes figées telles qu'écrites ; heure de fin et durée
     du match ne bougent pas, c'est une correction. */
  st.a=slot.a;st.b=slot.b;
  st.etat="termine";st.winner=planScoreWinner;
  st.wo=!!wo;st.abandon=!!abandon;st.score=scoreOriente;
  if(!correctionP){st.finiA=Date.now();st.duree=dureeP;}
  if(!matchFormatValide(st.format))st.format=m.format;
 }else{
  var patchP={etat:"termine",
   winner:planScoreWinner,wo:!!wo,abandon:!!abandon,
   format:m.format,score:scoreOriente};
  if(!correctionP){patchP.finiA=Date.now();patchP.duree=dureeP;}
  bracketSetMatch(m.defId,patchP);}
 planFermerLancement();
 /* Recalcul complet, à l'instant : classement de poule,
    tableau final, classement final et Planning. */
 if(typeof refreshPool==="function")refreshPool();
 if(typeof renderBracket==="function")renderBracket();
 renderPlanning();
 saveState();
 toast("Score "+(correctionP?"corrigé":"enregistré")+
  " et sauvegardé à l'instant : "+
  vainqueur.plain+" gagne "+
  (wo?"par WO, compté "+poolWoScoreGagnant(m.format)+
   " au classement"
   :abandon?"par abandon, score "+scoreGagnant+
    " au moment de l'arrêt":scoreGagnant)+
  ". Classement, tableau et planning recalculés. "+
  "Annuler, en haut, peut défaire.",5600);}
/* Gestes du Planning : lancer, déplacer au toucher,
   glisser-déposer. Délégués au document, actifs seulement
   sur l'écran Planning. */
document.addEventListener("click",function(e){
 /* Correction du score : clic sur le score d'un match terminé,
    puis la fenêtre en 2 clics, comme dans les Poules. */
 var coupeBtn=e.target.closest("[data-plan-coupe]");
 if(coupeBtn){
  planOuvrirScore(coupeBtn.getAttribute("data-plan-coupe"),
   +coupeBtn.getAttribute("data-cote"));
  return;}
 var scoreBtn=e.target.closest("[data-plan-score]");
 if(scoreBtn){
  planOuvrirScore(scoreBtn.getAttribute("data-plan-score"));
  return;}
 if(planScoreKey){
  var mScore=planBuild().byKey[planScoreKey];
  var refsScore=mScore?planScoreRefs(mScore):[];
  var setTeamBtn=e.target.closest("[data-plan-set-team]");
  if(setTeamBtn){
   if(!planScoreSaisie)planScoreSaisie=saisieNeuve();
   var coteP=+setTeamBtn.getAttribute("data-plan-set-team");
   planScoreSaisie.choix=planScoreSaisie.choix===coteP?null:coteP;
   planRenderScore();return;}
  var setScoreBtn=e.target.closest("[data-plan-set-score]");
  if(setScoreBtn){
   if(!planScoreSaisie||planScoreSaisie.choix==null)return;
   planScoreSaisie.sets.push({cote:planScoreSaisie.choix,
    score:setScoreBtn.getAttribute("data-plan-set-score")});
   planScoreSaisie.choix=null;
   if(saisieTerminee(planScoreSaisie)){
    var resP=saisieResultat(planScoreSaisie);
    planScoreWinner=refsScore[resP.cote];
    planAppliquerScore(resP.score,false,false);return;}
   planRenderScore();return;}
  if(e.target.closest("[data-plan-set-reset]")){
   planScoreSaisie=saisieNeuve();planRenderScore();return;}
  var specialBtn=e.target.closest("[data-plan-score-special]");
  if(specialBtn){
   planScoreSpecial=specialBtn.getAttribute(
    "data-plan-score-special");
   planScoreWinner=null;planScoreAbandonSel=null;
   planScoreAbandon=planScoreSpecial==="abandon";
   planScoreAutre=planScoreSpecial==="autre";
   planRenderScore();return;}
  if(e.target.closest("[data-plan-score-retour-sets]")){
   planScoreSpecial=null;planScoreWinner=null;
   planScoreAbandon=false;planScoreAutre=false;
   planRenderScore();return;}
  var winnerBtn=e.target.closest("[data-plan-score-winner]");
  if(winnerBtn){
   var refChoisie=refsScore[
    +winnerBtn.getAttribute("data-plan-score-winner")];
   planScoreWinner=planScoreWinner===refChoisie?null:refChoisie;
   planScoreAbandon=planScoreSpecial==="abandon";
   planScoreAutre=planScoreSpecial==="autre";
   planScoreAbandonSel=null;
   planRenderScore();return;}
  var chip=e.target.closest("[data-plan-score-chip]");
  if(chip){planAppliquerScore(
   chip.getAttribute("data-plan-score-chip"),false,false);return;}
  if(e.target.closest("[data-plan-score-wo]")){
   planAppliquerScore(null,true,false);return;}
  if(e.target.closest("[data-plan-score-abandon]")){
   planScoreAbandon=!planScoreAbandon;planScoreAutre=false;
   planScoreAbandonSel=null;planRenderScore();return;}
  var abNum=e.target.closest("[data-plan-score-abandon-num]");
  if(abNum){
   if(!planScoreAbandonSel)planScoreAbandonSel={w:null,l:null};
   planScoreAbandonSel[abNum.getAttribute("data-cote")]=
    +abNum.getAttribute("data-val");
   planRenderScore();return;}
  if(e.target.closest("[data-plan-score-valider-abandon]")){
   if(!planScoreAbandonSel||planScoreAbandonSel.w==null||
      planScoreAbandonSel.l==null){
    toast("Touchez le score au moment de l'abandon, "+
     "vainqueur à gauche.");return;}
   planAppliquerScore(planScoreAbandonSel.w+"-"+
    planScoreAbandonSel.l,false,true);return;}
  if(e.target.closest("[data-plan-score-autre]")){
   planScoreAutre=!planScoreAutre;planScoreAbandon=false;
   planRenderScore();return;}
  if(e.target.closest("[data-plan-score-valider-autre]")){
   var sets=[],gw=0,gl=0;
   for(var i=1;i<=3;i++){
    var iw=document.getElementById("plan-autre-w"+i),
        il=document.getElementById("plan-autre-l"+i);
    if(!iw||!il||iw.value===""||il.value==="")continue;
    var w=+iw.value,l=+il.value;
    if(isNaN(w)||isNaN(l)||w===l){
     toast("Score incomplet : chaque set joué doit avoir un "+
      "gagnant. Vérifiez les jeux entrés.");return;}
    sets.push(w+"-"+l);if(w>l)gw++;else gl++;}
   var requis=mScore&&["D1","D2","E","F"].indexOf(
    mScore.format)>=0?1:2;
   if(!sets.length||gw<requis||gl>=gw){
    toast("Ce score ne donne pas la victoire à l'équipe "+
     "choisie. Touchez d'abord la bonne équipe gagnante, ou "+
     "corrigez les jeux.");return;}
   planAppliquerScore(sets.join(" "),false,false);return;}}
 var move=e.target.closest("[data-plan-move]");
 if(move&&(!planMoveKey||
    move.getAttribute("data-plan-move")===planMoveKey)){
  var key=move.getAttribute("data-plan-move");
  planMoveKey=planMoveKey===key?null:key;
  renderPlanning();
  if(planMoveKey)toast("Touchez la case de destination : "+
   "autre piste ou autre rotation. Les contrôles vérifient "+
   "tout avant de déplacer.",4600);
  return;}
 if(planMoveKey){
  var cell=e.target.closest("[data-plan-cell]");
  if(cell){
   planDeplacer(planMoveKey,+cell.getAttribute("data-rot"),
    +cell.getAttribute("data-piste"));return;}}
 var planReset=e.target.closest("[data-plan-reset]");
 if(planReset){
  var cleR=planReset.getAttribute("data-plan-reset");
  var mR=planBuild().byKey[cleR];
  if(mR&&(mR.etat==="encours"||mR.etat==="termine"))
   demanderResetMatch(mR.label,function(){
    if(mR.source==="poule")reinitialiserMatchPoule(mR.letter,mR.slotId,mR.phase||1);
    else reinitialiserMatchTableau(mR.defId);});
  return;}
 var planBalles=e.target.closest("[data-plan-balles]");
 if(planBalles){
  var mB=planBuild().byKey[planBalles.getAttribute("data-plan-balles")];
  if(mB){
   if(mB.source==="poule")
    poolCtx(mB.phase||1).state[mB.letter].m[mB.slotId].balles=!mB.balles;
   else bracketSetMatch(mB.defId,{balles:!mB.balles});
   renderPlanning();
   if(typeof refreshPool==="function")refreshPool();
   if(typeof renderBracket==="function")renderBracket();
   if(typeof renderIndemnites==="function")renderIndemnites();
   saveState();
   toast(mB.label+" : balles neuves "+
    (!mB.balles?"données ✓":"remises à donner")+
    ". Sauvegardé à l'instant.");}
  return;}
 var launch=e.target.closest("[data-plan-launch]");
 if(launch){planOuvrirLancement(
  launch.getAttribute("data-plan-launch"));return;}
 if(e.target.closest("[data-plan-close]")){
  planFermerLancement();return;}
 var pisteBtn=e.target.closest("[data-plan-piste]");
 if(pisteBtn&&!pisteBtn.disabled){
  planLancer(+pisteBtn.getAttribute("data-plan-piste"));return;}});
document.addEventListener("change",function(e){
 var sel=e.target.closest("[data-plan-format]");
 if(sel)planLaunchFormat=sel.value;});
document.addEventListener("keydown",function(e){
 var ov=document.getElementById("planOverlay");
 if(e.key==="Escape"&&ov&&!ov.hidden)planFermerLancement();});
document.addEventListener("dragstart",function(e){
 var card=e.target.closest("[data-plan-key]");
 if(!card||!card.getAttribute("draggable"))return;
 planDragKey=card.getAttribute("data-plan-key");
 if(e.dataTransfer){
  e.dataTransfer.effectAllowed="move";
  try{e.dataTransfer.setData("text/plain",planDragKey);}
  catch(err){}}
 card.classList.add("glisse");});
document.addEventListener("dragend",function(){
 planDragKey=null;
 document.querySelectorAll(".plan-cell.survol")
  .forEach(function(c){c.classList.remove("survol");});
 document.querySelectorAll(".plan-match.glisse")
  .forEach(function(c){c.classList.remove("glisse");});});
document.addEventListener("dragover",function(e){
 if(!planDragKey)return;
 var cell=e.target.closest("[data-plan-cell]");
 if(!cell)return;
 e.preventDefault();
 if(e.dataTransfer)e.dataTransfer.dropEffect="move";
 document.querySelectorAll(".plan-cell.survol")
  .forEach(function(c){if(c!==cell)c.classList.remove("survol");});
 cell.classList.add("survol");});
document.addEventListener("drop",function(e){
 if(!planDragKey)return;
 var cell=e.target.closest("[data-plan-cell]");
 if(!cell)return;
 e.preventDefault();
 var key=planDragKey;planDragKey=null;
 planDeplacer(key,+cell.getAttribute("data-rot"),
  +cell.getAttribute("data-piste"));});
defScreen("planning","Tournois","Planning",
 "<div class='openbar' data-openbar data-openbar-title='Planning' hidden></div>"+
 "<div id='planZone'></div>"+
 "<div id='planOverlay' class='bm-overlay' hidden></div>");


/* Jour J supprimé : doublon de Poules, Tableau final et
   Planning. Lancement et score sont dans Poules, l'ordre des
   matchs dans Planning, le tableau dans Tableau final. */
/* 10 — Classement final, dans la suite du tournoi sélectionné :
   Équipes, Poules, Tableau final, Planning, Classement final.
   Places 1 à N, Prénom NOM, points gagnés, rempli au fur et
   à mesure des résultats. */
defScreen("classement","Tournois","Classement final",
 "<div class='openbar' data-openbar data-openbar-title='Classement final' hidden></div>"+
 "<div class='cf-actions'>"+
 "<button type='button' class='cf-btn' data-cf-export "+
 "aria-label='Exporter le classement final en fichier'>"+
 "Exporter le classement</button>"+
 "<button type='button' class='cf-btn ghost' data-cf-copy "+
 "aria-label='Copier le classement final pour le partager'>"+
 "Copier pour partager</button>"+
 "</div>"+
 "<div id='finalRankZone'></div>");

/* 11 — Vue Joueur : aperçu de ce que verra un joueur, rempli
   avec le tournoi ouvert quand il y en a un. La confirmation
   par le joueur n'est pas encore branchée : aucun bouton actif. */
defScreen("joueur","Plus","Vue Joueur",
 head("","Vue Joueur","")+
 "<p class='presentation-note'>Aperçu de présentation — "+
 "la confirmation par le joueur n'est pas encore en service.</p>"+
 "<div id='vueJoueurZone'></div>");
function renderVueJoueur(){
 var zone=document.getElementById("vueJoueurZone");
 if(!zone)return;
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 if(!t||!TEAMS.length){
  zone.innerHTML="<p class='eq-vide'>Aucun tournoi ouvert avec "+
   "des équipes constituées.<br>Ouvrez un tournoi dans Mes "+
   "tournois : l'aperçu joueur se remplira avec ses vraies "+
   "poules et ses vrais résultats.</p>";
  return;}
 var directJ=typeof BRACKET_STATE!=="undefined"&&
  BRACKET_STATE&&BRACKET_STATE.format&&
  BRACKET_STATE.format.direct;
 var lettres=directJ?[]:poolLettres();
 var finis=[];
 lettres.forEach(function(l){
  resolvePool(l).forEach(function(m){
   if(m.etat==="termine")finis.push({l:l,m:m});});});
 zone.innerHTML="<div class='phone'><div class='scr'>"+
  "<div class='phero'><div class='ptitlebar'>"+
  "<img class='padellogo playerlogo' src='"+IMG_11+"' alt='Padel+'>"+
  "<h3 style='font-size:32px;font-weight:800;margin-top:12px'>"+
  t.cat+genreBadge(t)+"</h3>"+
  "<div class='clubline'>"+clubLogo(t.club)+"<p class='mut'>"+
  t.club+"<br>"+tdDateComplete(t)+"</p></div></div></div>"+
  "<div class='pbody'>"+
  "<div class='card' style='box-shadow:none'>"+
  "<p class='eyebrow' style='margin:0'>Convocation</p>"+
  "<p class='mut' style='margin-top:8px'>Chaque joueur reçoit "+
  "son heure de convocation par e-mail. "+
  (directJ?"Le tableau peut être modifié par le juge-arbitre."
   :"Les poules peuvent être modifiées par le juge-arbitre.")+
  "</p>"+
  "<button class='btn' type='button' disabled "+
  "style='width:100%;margin-top:14px'>Je confirme mon "+
  "inscription</button>"+
  "<p class='mut small' style='text-align:center;margin-top:8px'>"+
  "Bouton de présentation, pas encore en service.</p></div>"+
  lettres.map(function(l){
   return "<h3 style='margin:20px 0 10px'>Poule "+l+
    " — classement</h3>"+standingsTable(l,true);}).join("")+
  "<h3 style='margin:20px 0 10px'>Résultats</h3>"+
  (finis.length?finis.map(function(x){
    var m=x.m;
    return "<div class='match'><p class='mut small'>Poule "+
     x.l+" · M"+m.num+"</p>"+
     "<div class='mrow'><span class='team'>"+teamName(m.a)+
     "</span><span class='score"+(m.winner===m.a?" win":"")+
     "'>"+(m.wo?"WO":m.score)+"</span></div>"+
     "<div class='mrow'><span class='team'>"+teamName(m.b)+
     "</span><span class='score"+(m.winner===m.b?" win":"")+
     "'></span></div></div>";}).join("")
   :"<p class='mut'>Aucun match terminé pour le moment.</p>")+
  "</div></div></div>";
}

/* 12 — Vue TV : diaporama plein écran du club, même orientation
   que l'ancienne Padel+ : en-tête logo / tournoi / heure /
   progression, pages en rotation automatique selon la réalité
   du tournoi seulement, bandeau des derniers résultats.
   Aucun écran imaginaire, jamais « En direct ». Données réelles
   du tournoi sélectionné, mises à jour à chaque score. */
var TV_PAGES=[],TV_IDX=0,TV_PAUSED=false,TV_ELAPSED=0,TV_HOVER=false;
var TV_CHOIX_FORCE=false,TV_RESTAURING=false;
var TV_DUREE=12;
function tvEsc(s){return String(s==null?"":s)
 .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function tvNomEq(eq,lab,arbre){
 if(eq&&eq.lignes)return eq.lignes.map(tvEsc).join(arbre?"<br>":" / ");
 if(eq&&eq.plain)return tvEsc(eq.plain);
 return tvEsc(lab||"À venir");}
function tvScoreEq(m,side){
 if(m.wo)return m.winnerSide===side?"WO":"";
 if(m.etat!=="termine"||!m.score)return "";
 var sets=parseScore(m.score);
 return sets.map(function(x){return x[side];}).join(" ");}
function tvMatchCard(m,cls){
 var etat=m.etat==="encours"?"En cours"
  :m.etat==="termine"?"Terminé":"À venir";
 return "<div class='tvmatch "+(cls||"")+" etat-"+m.etat+"'>"+
  "<p class='tvmatch-lab'><span>"+tvEsc(m.labelCourt||m.label)+
  "</span><b>"+etat+"</b></p>"+
  [0,1].map(function(side){
   var eq=side?m.b:m.a,lab=side?m.bLab:m.aLab;
   var gagne=m.etat==="termine"&&m.winnerSide===side;
   var badge=side?m.bBadge:m.aBadge;
   /* Arbre : emplacement badge toujours présent, même vide,
      pour que tous les noms démarrent au même x. */
   var slotBadge=(cls==="arbre"||cls==="classligne");
   return "<div class='tvmatch-row"+(gagne?" gagne":"")+"'>"+
    (badge?"<span class='tvmatch-badge'>"+tvEsc(badge)+
     "</span>":slotBadge?"<span class='tvmatch-badge vide'>"+
     "</span>":"")+
    "<span class='tvmatch-team'>"+tvNomEq(eq,lab,
     cls==="arbre"||/(^| )planning( |$)/.test(cls||""))+"</span>"+
    "<span class='tvmatch-score'>"+tvScoreEq(m,side)+
    "</span></div>";}).join("")+"</div>";}
function tvPageAccueil(t,plan,annule){
 var finis=plan?plan.matchs.filter(function(m){
  return m.etat==="termine";}).length:0;
 var total=plan?plan.matchs.length:0;
 var encours=plan?plan.matchs.filter(function(m){
  return m.etat==="encours";}).length:0;
 var pct=total?Math.round(finis/total*100):0;
 return "<div class='tvwelcome'>"+
  "<p class='tvkicker'>Bienvenue</p>"+
  "<h4>"+tvEsc(t.club)+"</h4>"+
  "<p class='tvwelcome-date'>"+tvEsc(tdDateComplete(t))+"</p>"+
  (annule?"<p class='tvannule'>Tournoi annulé</p>":
  "<div class='tvcounters'>"+
  [[TEAMS.length,"équipes"],[plan?plan.nbPistes:0,"pistes"],
   [encours,"matchs en cours"],[finis+" / "+total,"matchs terminés"]]
   .map(function(c){return "<div class='tvcounter'><b>"+c[0]+
    "</b><span>"+c[1]+"</span></div>";}).join("")+"</div>"+
  "<div class='tvprogress' role='img' aria-label='Progression "+
  pct+" pour cent'><i style='width:"+pct+"%'></i></div>"+
  "<p class='tvwelcome-note'>Progression du tournoi : "+pct+" %</p>")+
  "</div>";}
function tvPagePlanning(plan){
 var cols=[];
 for(var p=1;p<=plan.nbPistes;p++){
  var sur=plan.matchs.filter(function(m){return m.piste===p;})
   .sort(function(a,b){return a.rot-b.rot;});
  var courant=sur.filter(function(m){
   return m.etat==="encours";})[0];
  var suivants=sur.filter(function(m){
   return m.etat!=="termine"&&m!==courant&&m.a&&m.b;})
   .slice(0,courant?1:2);
  cols.push("<div class='tvpiste'>"+
   "<h5>PISTE "+p+"</h5>"+
   (courant?tvMatchCard(courant,"planning courant")
    :suivants.length?tvMatchCard(suivants.shift(),"planning prochain")
    :"<p class='tvlibre'>LIBRE</p>")+
   (suivants.length?"<p class='tvsuivants-lab'>Ensuite</p>"+
    suivants.map(function(m){
     return tvMatchCard(m,"planning suivant");}).join(""):"")+
   "</div>");}
 return "<div class='tvplanning' style='--tvpistes:"+
  plan.nbPistes+"'>"+cols.join("")+"</div>";}
function tvPagePoule(lettre,phase,f,t){
 var pools=phase===2?POOLS2:POOLS;
 var state=phase===2?POOL2_STATE:POOL_STATE;
 var lignes=poolStandings(lettre,pools,state);
 var nbQual=f?f.qualifies:1;
 var dest=typeof destinationQualifies==="function"
  ?destinationQualifies():"le tableau final";
 var qr=t?tvQrSvg(tvLienPoule(t,lettre,phase)):"";
 return "<div class='tvpoule tvpoule-"+lettre.toLowerCase()+
  (lignes.length>4?" dense":"")+"'><h4 class='tvpoule-titre'>"+
  "<span class='tvpoule-lettre'>"+lettre+"</span><span>"+
  (phase===2?"2e phase · ":"")+"Poule "+lettre+"</span>"+
  "</h4>"+
  "<div class='tvpoule-corps'><div class='tvpoule-classement'>"+
  "<div class='tvstand-head'><span></span><span>Équipe</span>"+
  "<span>J</span><span>V</span><span>D</span><span>Jeux</span>"+
  "<span>Pts</span></div>"+
  lignes.map(function(s,i){
   var qual=phase!==2&&i<nbQual;
   return "<div class='tvstand"+(qual?" qual":"")+
    (i===0?" premier":"")+"'>"+
    "<span class='tvrank'>"+(i+1)+"</span>"+
    "<span class='tvstand-team'>"+tvEsc(teamPlain(s.id))+
    (qual?" <em class='tvqual-badge'>✓ Qualifié → "+
     tvEsc(dest)+"</em>":"")+"</span>"+
    "<span>"+s.j+"</span><span>"+s.v+"</span>"+
    "<span>"+s.d+"</span>"+
    "<span>"+(s.jeux>0?"+":"")+s.jeux+"</span>"+
    "<span class='tvstand-pts'>"+s.pts+"</span></div>";}).join("")+
  "</div>"+
  (qr?"<aside class='tvqr-carte'><p class='tvqr-titre'>Poule "+
   lettre+" sur ton téléphone</p>"+qr+
   "<p class='tvqr-note'>Flashe ce QR code : classement et "+
   "matchs de la poule "+lettre+"</p></aside>":"")+
  "</div></div>";}
function tvPageResultats(finis){
 return "<div class='tvresultats'><h4>Derniers résultats</h4>"+
  "<div class='tvresultats-grid'>"+
  finis.slice(0,6).map(function(m){
   return tvMatchCard(m,"resultat");}).join("")+"</div></div>";}
/* Arbre ultra classe : colonnes par tour, traits de liaison,
   cartes fines, vainqueur vert, score jaune. Même structure
   pour le tableau final et les matchs de classement, prête
   à ajuster sur les captures de Yann. */
function tvBadgeEquipe(eq){
 if(!eq)return "";
 if(eq.badge){
  var m=String(eq.badge).match(/^(\d+)(?:er|e) ([A-H])$/);
  if(m)return m[2]+m[1];
  if(/^TS\d+$/.test(eq.badge))return eq.badge;}
 if(eq.teamId==null)return "";
 var i=(ORG_TS||[]).indexOf(eq.teamId);
 if(i>=0)return "TS"+(i+1);
 var lettres=poolLettres(POOLS);
 for(var k=0;k<lettres.length;k++){
  var l=lettres[k];
  if((POOLS[l]||[]).indexOf(eq.teamId)>=0){
   var st=poolStandings(l,POOLS,POOL_STATE);
   for(var j=0;j<st.length;j++)
    if(st[j].id===eq.teamId)return l+(j+1);
   return l;}}
 return "";}
function tvArbreCarte(def,data,uneLigne){
 var r=data.resolu[def.id]||{};
 return tvMatchCard({label:def.label,labelCourt:def.shortLabel||def.label,
  etat:r.etat||"attente",a:r.a,b:r.b,
  aBadge:tvBadgeEquipe(r.a),bBadge:tvBadgeEquipe(r.b),
  aLab:def.a&&def.a.label,bLab:def.b&&def.b.label,
  score:r.st&&r.st.score,wo:r.st&&r.st.wo,
  winnerSide:r.etat==="termine"&&r.winner
   ?(r.winner.key===(r.a&&r.a.key)?0:1):null},
  uneLigne?"classligne":"arbre");}
function tvArbreHtml(titre,defs,data){
 var cols={},ordre=[];
 defs.forEach(function(d){
  var cle=d.col==null?0:d.col;
  if(!cols[cle]){cols[cle]=[];ordre.push(cle);}
  cols[cle].push(d);});
 ordre.sort(function(a,b){return a-b;});
 return "<div class='tvarbre'><h4>"+tvEsc(titre)+"</h4>"+
  "<div class='tvarbre-cols' style='--tvcols:"+ordre.length+"'>"+
  ordre.map(function(cle,i){
   var ds=cols[cle].slice().sort(function(a,b){
    return (a.order||0)-(b.order||0);});
   var titreCol=ds[0].colTitle||
    String(ds[0].label).replace(/ n°\d+$/,"");
   /* Traits entiers : chaque paire de matchs reliée par
      horizontaux + barre verticale au milieu du couloir,
      puis horizontal jusqu'au match suivant. Paire seulement
      quand la colonne suivante compte moitié moins de matchs. */
   var nbSuivant=i<ordre.length-1?cols[ordre[i+1]].length:0;
   var parPaires=nbSuivant>0&&ds.length===nbSuivant*2;
   return "<div class='tvarbre-col"+(i===ordre.length-1?" derniere":"")+"'>"+
    "<h5>"+tvEsc(titreCol)+"</h5>"+
    "<div class='tvarbre-matchs' style='--tvrows:"+ds.length+"'>"+
    ds.map(function(d,j){
     var cls="tvarbre-noeud"+
      (parPaires?(j%2?" paire-bas":" paire-haut"):"")+
      (i>0?" recoit":"")+(i<ordre.length-1?" envoie":"")+
      (i<ordre.length-1&&!parPaires?" envoie-seul":"");
     return "<div class='"+cls+"'>"+
      (i>0?"<i class='tvlien-in'></i>":"")+
      (i<ordre.length-1?"<i class='tvlien-out'></i>":"")+
      tvArbreCarte(d,data)+"</div>";}).join("")+
    "</div></div>";}).join("")+"</div></div>";}
/* Matchs de classement, vrai arbre (Yann 18/12) : les
   demi-finales de classement reliées par des traits à la
   finale Places 5 et 6, en haut de la page. Dessous, bien
   distincts, un trait puis Places 3 et 4, un autre trait
   puis Places 7 et 8. Tout sur la même page. Autres
   tailles : arbre des colonnes, Places 3 et 4 séparées
   dessous par un trait. */
function tvClassementHtml(defs,data){
 function parLabel(lab){return defs.filter(function(d){
  return d.label===lab;})[0];}
 var semis=defs.filter(function(d){
  return /^Demi-finale classement/.test(d.label);})
  .sort(function(a,b){return (a.order||0)-(b.order||0);});
 var finale=parLabel("Places 5 et 6");
 var p34=parLabel("Places 3 et 4");
 var p78=parLabel("Places 7 et 8");
 function sep(titre){
  return "<div class='tvclass-sep'><span>"+tvEsc(titre)+
   "</span></div>";}
 if(semis.length===2&&finale&&p34&&p78&&defs.length===5){
  return "<div class='tvclass-arbre'>"+
   "<div class='tvclass-haut'>"+
   "<div class='tvclass-col'><h5>Demi-finales de classement</h5>"+
   "<div class='tvclass-semis'>"+semis.map(function(d){
    return "<div class='tvclass-noeud semi'>"+
     tvArbreCarte(d,data,true)+"</div>";}).join("")+"</div></div>"+
   "<div class='tvclass-col'><h5>Finale · Places 5 et 6</h5>"+
   "<div class='tvclass-finale'><div class='tvclass-noeud fin'>"+
   tvArbreCarte(finale,data,true)+"</div></div></div></div>"+
   sep("Places 3 et 4")+
   "<div class='tvclass-bas'><div class='tvclass-noeud seul'>"+
   tvArbreCarte(p34,data,true)+"</div></div>"+
   sep("Places 7 et 8")+
   "<div class='tvclass-bas'><div class='tvclass-noeud seul'>"+
   tvArbreCarte(p78,data,true)+"</div></div></div>";}
 var separes=defs.filter(function(d){
  return d.id==="c34"||d.label==="Places 3 et 4"||
   d.vue==="grille";});
 var reste=defs.filter(function(d){
  return separes.indexOf(d)<0;});
 return "<div class='tvclass-arbre generique'>"+
  (reste.length?tvArbreHtml("Matchs de classement",reste,data):"")+
  separes.map(function(d){
   return sep(d.label)+"<div class='tvclass-bas'>"+
    "<div class='tvclass-noeud seul'>"+tvArbreCarte(d,data,true)+
    "</div></div>";}).join("")+"</div>";}
function tvPagesArbre(){
 var data=bracketResolve(BRACKET_STATE.taille);
 var pages=[];
 if(data.defs.principal.length)
  pages.push({id:"arbre-tableau",nom:"Tableau final · arbre",
   html:tvArbreHtml("Tableau final",data.defs.principal,data)});
 var classement=data.defs.classement.concat(data.defs.grille||[]);
 if(classement.length)
  pages.push({id:"arbre-classement",
   nom:"Matchs de classement · arbre",
   html:tvClassementHtml(classement,data)});
 return pages;}
function tvPageClassement(finale){
 var data=classementFinalData();
 if(!data||!data.rows.length)return "";
 var rows=data.rows.filter(function(r){return r.team;});
 if(!rows.length)return "";
 var podium=rows.slice(0,3),reste=rows.slice(3);
 return "<div class='tvclassement'><h4>"+
  (finale?"Classement final":"Classement")+"</h4>"+
  "<div class='tvpodium'>"+podium.map(function(r,i){
   return "<div class='tvpod place-"+(i+1)+"'><b>"+
    (r.placeLabel||r.place)+"</b><span>"+
    tvEsc(r.team.plain)+"</span>"+
    (r.points!=null?"<em>"+r.points+" pts</em>":"")+
    "</div>";}).join("")+"</div>"+
  (reste.length?"<div class='tvclassement-list'>"+
   reste.map(function(r){
    return "<div class='tvclassement-row'><b>"+
     (r.placeLabel||r.place)+"</b><span>"+
     tvEsc(r.team.plain)+"</span>"+
     (r.points!=null?"<em>"+r.points+" pts</em>":"")+
     "</div>";}).join("")+"</div>":"")+"</div>";}
function tvPagesStats(plan){
 var finis=plan.matchs.filter(function(m){
  return m.etat==="termine";});
 function fmt(sec){var min=Math.round(sec/60);
  return min>=60?Math.floor(min/60)+" h "+
   String(min%60).padStart(2,"0"):min+" min";}
 var durees=finis.filter(function(m){
  return typeof m.duree==="number"&&m.duree>0;});
 var long=durees.slice().sort(function(a,b){
  return b.duree-a.duree;})[0];
 var court=durees.slice().sort(function(a,b){
  return a.duree-b.duree;})[0];
 var jeux=0,sets=0,serre=null,large=null;
 var plusJeuxMatch=null,moinsJeuxMatch=null;
 var victoires={},defaites={};
 finis.forEach(function(m){
  var diff=0,total=0;
  parseScore(m.score).forEach(function(x){
   jeux+=x[0]+x[1];sets++;total+=x[0]+x[1];
   diff+=Math.abs(x[0]-x[1]);});
  if(total&&(!serre||diff<serre.diff))
   serre={m:m,diff:diff};
  if(total&&(!large||diff>large.diff))
   large={m:m,diff:diff};
  if(total&&(!plusJeuxMatch||total>plusJeuxMatch.total))
   plusJeuxMatch={m:m,total:total};
  if(total&&(!moinsJeuxMatch||total<moinsJeuxMatch.total))
   moinsJeuxMatch={m:m,total:total};
  var g=m.winnerSide===0?m.a:m.winnerSide===1?m.b:null;
  var p=m.winnerSide===0?m.b:m.winnerSide===1?m.a:null;
  if(g&&g.plain)victoires[g.plain]=(victoires[g.plain]||0)+1;
  if(p&&p.plain)defaites[p.plain]=(defaites[p.plain]||0)+1;});
 var invaincus=Object.keys(victoires).filter(function(n){
  return !defaites[n];});
 var balles=plan.matchs.filter(function(m){return m.balles;}).length;
 function nomMatch(m){
  return m?tvNomEq(m.a,m.aLab)+" — "+tvNomEq(m.b,m.bLab):"—";}
 function scoreMatch(m){return m?(m.wo?"WO":m.score||""):"";}
 var cartes=[
  [finis.length+" / "+plan.matchs.length,"matchs terminés","Le tournoi avance"],
  [jeux,"jeux joués","Pluie de jeux"],
  [long?fmt(long.duree):"—","match le plus long","Le marathon"],
  [court?fmt(court.duree):"—","match le plus court","L'éclair"],
  [serre?scoreMatch(serre.m):"—","score le plus serré","Le suspense"],
  [large?scoreMatch(large.m):"—","plus grosse victoire","La démonstration"],
  [invaincus.length,"équipes invaincues","Les intouchables"],
  [balles,"balles neuves données","Le stock fond"],
  [plusJeuxMatch?plusJeuxMatch.total+" jeux":"—",
   "match avec le plus de jeux","Le plus de jeux"],
  [moinsJeuxMatch?moinsJeuxMatch.total+" jeux":"—",
   "match avec le moins de jeux","Le moins de jeux"],
  [finis.length?(Math.round(finis.length/
    Math.max(1,TEAMS.length)*10)/10).toString()
    .replace(".",","):"—",
   "matchs par équipe en moyenne","Moyenne matchs"],
  [finis.length?Math.round(jeux/finis.length):"—",
   "jeux par match en moyenne","Moyenne jeux"]];
 var details=[
  serre?["Le suspense",nomMatch(serre.m)]:null,
  large?["La démonstration",nomMatch(large.m)]:null,
  invaincus.length?["Les intouchables",invaincus.join(" · ")]:null,
  long?["Le marathon",nomMatch(long)]:null,
  plusJeuxMatch?["Le plus de jeux",nomMatch(plusJeuxMatch.m)]:null,
  moinsJeuxMatch?["Le moins de jeux",nomMatch(moinsJeuxMatch.m)]:null]
  .filter(Boolean);
 /* Statistiques séparées en 3 pages de 4, en très gros,
    rotation plus rapide (6 s) : le tournoi, les durées,
    les scores. Les noms des matchs concernés restent
    sous les chiffres de leur page. */
 var groupes=[
  {titre:"Statistiques · le tournoi",idx:[0,1,6,7],det:["Les intouchables"]},
  {titre:"Statistiques · les durées",idx:[2,3,10,11],det:["Le marathon"]},
  {titre:"Statistiques · les scores",idx:[4,5,8,9],
   det:["Le suspense","La démonstration",
    "Le plus de jeux","Le moins de jeux"]}];
 return groupes.map(function(g,gi){
  var det=details.filter(function(d){
   return g.det.indexOf(d[0])>=0;});
  return {id:"stats-"+(gi+1),nom:g.titre,duree:6,
   html:"<div class='tvstats tvstats-page'><h4>"+g.titre+
    " <span class='tvstats-num'>"+(gi+1)+" / "+
    groupes.length+"</span></h4>"+
    "<div class='tvstats-grid'>"+g.idx.map(function(i){
     var c=cartes[i];
     return "<div class='tvcounter'><b>"+c[0]+"</b><span>"+
      c[1]+"</span><em>"+c[2]+"</em></div>";}).join("")+
    "</div>"+
    (det.length?"<div class='tvstats-details'>"+
     det.map(function(d){
      return "<p><b>"+tvEsc(d[0])+"</b><span>"+
       tvEsc(d[1])+"</span></p>";}).join("")+"</div>":"")+
    "</div>"};});}
/* Historique réel du logiciel : tous les tournois du
   calendrier avec leurs compartiments, lus sans changer le
   tournoi ouvert. Rien n'est inventé : une page sans assez
   de données réelles n'apparaît tout simplement pas. */
function tvAvecBucket(t,fn){
 var key=calTournoiKey(t),b=TOURNOIS_DATA[key];
 if(!b||!Array.isArray(b.teams)||!b.teams.length)return null;
 var sauve={TEAMS:TEAMS,ORG_TS:ORG_TS,ORG_POOLS:ORG_POOLS,
  POOLS:POOLS,PLAYER_EDITS:PLAYER_EDITS,EQ_STATE:EQ_STATE,
  POOL_STATE:POOL_STATE,POOLS2:POOLS2,
  POOL2_STATE:POOL2_STATE,POOL2_FAITE:POOL2_FAITE,
  BRACKET_STATE:BRACKET_STATE,CONV_STATE:CONV_STATE,
  PLAN_STATE:PLAN_STATE,TEAM_NOTES:TEAM_NOTES,
  COMM_STATE:COMM_STATE,open:openTournoiKey,
  bucket:bucketActuelKey,defaults:TEAM_DEFAULTS};
 try{
  TEAMS=b.teams;ORG_TS=b.orgTS||[];ORG_POOLS=b.orgPools||{};
  POOLS=ORG_POOLS;PLAYER_EDITS=b.playerEdits||{};
  EQ_STATE=b.eq||{extra:[],effacees:true};
  POOL_STATE=b.pool||poolDefaultState();
  POOLS2=(b.pool2&&b.pool2.pools)||{};
  POOL2_STATE=(b.pool2&&b.pool2.state)||poolDefaultState();
  POOL2_FAITE=!!(b.pool2&&b.pool2.faite);
  BRACKET_STATE=b.bracket;CONV_STATE=b.conv||CONV_STATE;
  PLAN_STATE=b.plan||{places:{}};TEAM_NOTES=b.notes||{};
  COMM_STATE=b.comm||COMM_STATE;openTournoiKey=key;
  bucketActuelKey=key;
  TEAM_DEFAULTS=JSON.parse(JSON.stringify(TEAMS));
  applyPlayerEdits();
  return fn(t,b);
 }catch(e){return null;}
 finally{
  TEAMS=sauve.TEAMS;ORG_TS=sauve.ORG_TS;
  ORG_POOLS=sauve.ORG_POOLS;POOLS=sauve.POOLS;
  PLAYER_EDITS=sauve.PLAYER_EDITS;EQ_STATE=sauve.EQ_STATE;
  POOL_STATE=sauve.POOL_STATE;POOLS2=sauve.POOLS2;
  POOL2_STATE=sauve.POOL2_STATE;
  POOL2_FAITE=sauve.POOL2_FAITE;
  BRACKET_STATE=sauve.BRACKET_STATE;
  CONV_STATE=sauve.CONV_STATE;PLAN_STATE=sauve.PLAN_STATE;
  TEAM_NOTES=sauve.TEAM_NOTES;COMM_STATE=sauve.COMM_STATE;
  openTournoiKey=sauve.open;bucketActuelKey=sauve.bucket;
  TEAM_DEFAULTS=sauve.defaults;
  try{applyPlayerEdits();}catch(e){}}}
function tvJoueurCle(nom,lic){
 var l=String(lic||"").replace(/[^0-9A-Za-z]/g,"");
 if(l)return "lic:"+l;
 return "nom:"+pfSansAccents(nom).replace(/\s+/g," ").trim();}
function tvHistorique(tActuel,planActuel){
 var hist={palmares:[],joueurs:{},tournois:0,matchs:0,
  victoiresTS:{},tournoisTS:{},quarts:{ts:0,poule:0,total:0},
  forfaits:0,agesActuel:[],equipesActuel:[],
  forfaitsActuel:0};
 CAL_TOURNOIS.forEach(function(t){
  if(tournoiAnnule(t))return;
  var estActuel=openTournoiKey&&
   calTournoiKey(t)===openTournoiKey;
  var res=tvAvecBucket(t,function(tt,b){
   var plan=estActuel&&planActuel?planActuel:planBuild();
   var finis=plan.matchs.filter(function(m){
    return m.etat==="termine"&&m.a&&m.b;});
   var termine=plan.matchs.length>0&&plan.matchs.every(
    function(m){return m.etat==="termine";});
   var cf=classementFinalData();
   var vainqueur=termine&&cf&&cf.rows[0]&&cf.rows[0].team
    ?cf.rows[0].team.plain:null;
   var tsVainqueur=null;
   if(vainqueur&&cf.rows[0].team.teamId!=null){
    var wid=cf.rows[0].team.teamId;
    var iTS=(ORG_TS||[]).indexOf(wid);
    if(iTS>=0)tsVainqueur=iTS+1;
    else if(BRACKET_STATE&&BRACKET_STATE.format&&
     BRACKET_STATE.format.direct){
     var rang=TEAMS.map(function(x){return x.id;})
      .indexOf(wid);
     var nbTS=Math.max(1,Math.floor(
      (BRACKET_STATE.taille||TEAMS.length)/2));
     if(rang>=0&&rang<nbTS)tsVainqueur=rang+1;}}
   var quarts=[];
   if(BRACKET_STATE&&BRACKET_STATE.taille&&
    !(BRACKET_STATE.format&&
     BRACKET_STATE.format.grandeFormule==="poules-poules")){
    var data=bracketResolve(BRACKET_STATE.taille);
    data.defs.principal.forEach(function(d){
     if(d.round!=="q")return;
     var r=data.resolu[d.id];
     if(r&&r.etat==="termine"&&r.winner&&
      r.winner.teamId!=null)
      quarts.push({winnerId:r.winner.teamId,
       aId:r.a&&r.a.teamId,bId:r.b&&r.b.teamId});});}
   var joueurs=[];
   TEAMS.forEach(function(eq){
    [0,1].forEach(function(idx){
     var pl=getPlayer(eq,idx);
     if(!pl.nom)return;
     var age=pl.age!=null&&pl.age!==""?+pl.age:
      ageDepuisNaissance(pl.naissance);
     joueurs.push({cle:tvJoueurCle(pl.nom,pl.licence),
      nom:fmtNom(pl.nom),
      age:(age!==""&&age!=null&&!isNaN(age))?+age:null,
      teamId:eq.id,idx:idx});});});
   var matchsJoueur={};
   finis.forEach(function(m){
    [m.a,m.b].forEach(function(eq,side){
     if(!eq||eq.teamId==null)return;
     var jeuxPour=0,jeuxContre=0;
     if(!m.wo)parseScore(m.score).forEach(function(x){
      jeuxPour+=x[side];jeuxContre+=x[1-side];});
     if(!matchsJoueur[eq.teamId])
      matchsJoueur[eq.teamId]={matchs:0,v:0,d:0,
       jeuxPour:0,jeuxContre:0};
     var st=matchsJoueur[eq.teamId];
     st.matchs++;st.jeuxPour+=jeuxPour;
     st.jeuxContre+=jeuxContre;
     if(m.winnerSide===side)st.v++;else st.d++;});});
   return{finis:finis,termine:termine,
    vainqueur:vainqueur,tsVainqueur:tsVainqueur,
    quarts:quarts,joueurs:joueurs,
    matchsJoueur:matchsJoueur,
    orgTS:(ORG_TS||[]).slice(),
    forfaits:finis.filter(function(m){return m.wo;}).length,
    equipes:TEAMS.map(function(eq){
     return{id:eq.id,plain:teamPlain(eq.id)};})};});
  if(!res)return;
  hist.tournois++;
  hist.matchs+=res.finis.length;
  hist.forfaits+=res.forfaits;
  if(res.vainqueur&&t.club===tActuel.club)
   hist.palmares.push({nom:res.vainqueur,date:t.date,
    cat:t.cat||"",genre:genreLabel(t),
    dateTxt:tdDateComplete(t)});
  if(res.termine){
   var cleTS=res.tsVainqueur?String(res.tsVainqueur):"poule";
   hist.victoiresTS[cleTS]=(hist.victoiresTS[cleTS]||0)+1;
   hist.tournoisTS.total=(hist.tournoisTS.total||0)+1;}
  res.quarts.forEach(function(q){
   var gagnantTS=res.orgTS.indexOf(q.winnerId)>=0;
   var perdantId=q.winnerId===q.aId?q.bId:q.aId;
   var perdantTS=res.orgTS.indexOf(perdantId)>=0;
   if(gagnantTS!==perdantTS){
    hist.quarts.total++;
    if(gagnantTS)hist.quarts.ts++;else hist.quarts.poule++;}});
  var vus={};
  res.joueurs.forEach(function(j){
   if(!hist.joueurs[j.cle])
    hist.joueurs[j.cle]={nom:j.nom,tournois:0,matchs:0,
     v:0,d:0,jeuxPour:0,jeuxContre:0};
   var hj=hist.joueurs[j.cle];hj.nom=j.nom;
   if(!vus[j.cle]){hj.tournois++;vus[j.cle]=1;}
   var st=res.matchsJoueur[j.teamId];
   if(st){hj.matchs+=st.matchs;hj.v+=st.v;hj.d+=st.d;
    hj.jeuxPour+=st.jeuxPour;hj.jeuxContre+=st.jeuxContre;}
   if(estActuel&&j.age!=null)
    hist.agesActuel.push({nom:j.nom,age:j.age});});
  if(estActuel){
   hist.equipesActuel=res.equipes.map(function(eq){
    var st=res.matchsJoueur[eq.id]||{matchs:0,v:0,d:0,
     jeuxPour:0,jeuxContre:0};
    return{nom:eq.plain,matchs:st.matchs,v:st.v,d:st.d,
     jeuxPour:st.jeuxPour,jeuxContre:st.jeuxContre};});
   hist.forfaitsActuel=res.forfaits;}});
 hist.palmares.sort(function(a,b){
  return String(b.date).localeCompare(String(a.date));});
 return hist;}
function tvTopJoueurs(hist,cle,n){
 return Object.keys(hist.joueurs).map(function(k){
  return hist.joueurs[k];})
  .filter(function(j){return j[cle]>0;})
  .sort(function(a,b){return b[cle]-a[cle]||
   b.matchs-a.matchs||a.nom.localeCompare(b.nom);})
  .slice(0,n||3);}
function tvPodiumHtml(titre,note,lignes){
 return "<div class='tvhist'><h4>"+tvEsc(titre)+"</h4>"+
  (note?"<p class='tvhist-note'>"+tvEsc(note)+"</p>":"")+
  "<div class='tvhist-list'>"+lignes.map(function(l,i){
   return "<div class='tvhist-row rang-"+(i+1)+"'>"+
    "<b class='tvhist-medal'>"+(i+1)+"</b>"+
    "<span class='tvhist-main'><strong>"+tvEsc(l.nom)+
    "</strong>"+(l.detail?"<small>"+tvEsc(l.detail)+
    "</small>":"")+"</span>"+
    "<span class='tvhist-val'>"+tvEsc(l.val)+"</span></div>";})
   .join("")+"</div></div>";}
function tvGrandesCartes(titre,cartes){
 return "<div class='tvhist'><h4>"+tvEsc(titre)+"</h4>"+
  "<div class='tvhist-cartes'>"+cartes.map(function(c){
   return "<div class='tvhist-carte'><p>"+tvEsc(c[0])+
    "</p><b>"+tvEsc(c[1])+"</b>"+
    (c[2]?"<span>"+tvEsc(c[2])+"</span>":"")+"</div>";})
   .join("")+"</div></div>";}
function tvPagesHistorique(t,plan){
 var hist=tvHistorique(t,plan),pages=[];
 if(hist.palmares.length>=2)
  pages.push({id:"palmares",nom:"Palmarès du club",
   html:"<div class='tvhist'><h4>Les derniers vainqueurs à "+
    tvEsc(t.club)+"</h4><div class='tvhist-list'>"+
    hist.palmares.slice(0,6).map(function(v){
     return "<div class='tvhist-row palmares'>"+
      "<b class='tvhist-coupe' aria-hidden='true'>★</b>"+
      "<span class='tvhist-main'><strong>"+tvEsc(v.nom)+
      "</strong><small>"+tvEsc(v.dateTxt)+
      (v.cat?" · "+tvEsc(v.cat):"")+
      (v.genre?" "+tvEsc(v.genre):"")+
      "</small></span></div>";})
     .join("")+"</div></div>"});
 var fideles=tvTopJoueurs(hist,"tournois");
 if(hist.tournois>=2&&fideles.length&&fideles[0].tournois>=2)
  pages.push({id:"fideles",nom:"Joueurs les plus fidèles",
   html:tvPodiumHtml("Les joueurs les plus fidèles",
    "Nombre de tournois du logiciel auxquels ils ont participé",
    fideles.map(function(j){
     return{nom:j.nom,detail:j.matchs+" matchs joués",
      val:j.tournois+" tournoi"+(j.tournois>1?"s":"")};}))});
 var plusMatchs=tvTopJoueurs(hist,"matchs");
 if(hist.tournois>=2&&plusMatchs.length&&
  plusMatchs[0].matchs>=3)
  pages.push({id:"plus-matchs",nom:"Plus de matchs disputés",
   html:tvPodiumHtml("Ceux qui ont disputé le plus de matchs",
    "Total de tous leurs tournois du logiciel additionnés",
    plusMatchs.map(function(j){
     return{nom:j.nom,
      detail:"sur "+j.tournois+" tournoi"+
       (j.tournois>1?"s":"")+" · "+j.v+" victoire"+
       (j.v>1?"s":"")+" · "+j.d+" défaite"+(j.d>1?"s":""),
      val:j.matchs+" matchs"};}))});
 var totalTS=hist.tournoisTS.total||0;
 if(totalTS>=3){
  var lignesTS=[];
  for(var n=1;n<=8;n++){
   var v=hist.victoiresTS[String(n)]||0;
   if(v||n<=4)lignesTS.push({nom:"Tête de série n°"+n,
    pct:Math.round(v/totalTS*100),v:v});}
  var vPoule=hist.victoiresTS.poule||0;
  lignesTS.push({nom:"Équipes sorties de poule",
   pct:Math.round(vPoule/totalTS*100),v:vPoule});
  var maxPct=Math.max.apply(null,lignesTS.map(function(l){
   return l.pct;}));
  pages.push({id:"qui-gagne-ts",
   nom:"Qui gagne les tournois ?",
   html:"<div class='tvhist'><h4>Qui gagne les tournois ?</h4>"+
    "<p class='tvhist-note'>Part des tournois gagnés · "+
    totalTS+" tournois terminés dans le logiciel</p>"+
    "<div class='tvhist-barres'>"+lignesTS.map(function(l){
     return "<div class='tvhist-barre"+
      (l.pct===maxPct&&l.pct>0?" top":"")+"'>"+
      "<span class='tvhist-barre-lab'>"+tvEsc(l.nom)+
      (l.pct===maxPct&&l.pct>0?
       " <em>Le plus souvent</em>":"")+"</span>"+
      "<span class='tvhist-barre-rail'><i style='width:"+
      l.pct+"%'></i></span>"+
      "<b>"+l.pct+" %</b><small>"+l.v+" sur "+totalTS+
      "</small></div>";}).join("")+"</div></div>"});}
 if(hist.quarts.total>=4){
  var pctTS=Math.round(hist.quarts.ts/hist.quarts.total*100);
  pages.push({id:"quarts-qui-gagne",
   nom:"Quarts de finale : qui gagne ?",
   html:"<div class='tvhist'><h4>Quarts de finale : qui gagne ?</h4>"+
    "<p class='tvhist-note'>Quart opposant une tête de série "+
    "à une équipe sortie de poule · "+hist.quarts.total+
    " quarts dans le logiciel</p>"+
    "<div class='tvhist-duel'>"+
    "<div class='tvhist-duel-carte'><p>Équipes sorties de poule</p>"+
    "<b>"+(100-pctTS)+" %</b><span>"+hist.quarts.poule+
    " victoires sur "+hist.quarts.total+" quarts</span></div>"+
    "<div class='tvhist-duel-carte"+(pctTS>=50?" top":"")+
    "'><p>Têtes de série</p><b>"+pctTS+" %</b><span>"+
    hist.quarts.ts+" victoires sur "+hist.quarts.total+
    " quarts</span>"+
    (pctTS>50?"<em>Elles gagnent le plus souvent</em>":"")+
    "</div></div>"+
    "<div class='tvhist-duel-barre'><i style='width:"+
    (100-pctTS)+"%'></i></div></div>"});}
 var ages=hist.agesActuel;
 if(ages.length>=4){
  var somme=ages.reduce(function(a,j){return a+j.age;},0);
  var jeune=ages.slice().sort(function(a,b){
   return a.age-b.age;})[0];
  var agePlus=ages.slice().sort(function(a,b){
   return b.age-a.age;})[0];
  var moy=(somme/ages.length).toFixed(1).replace(".",",");
  pages.push({id:"ages",nom:"Âges du tournoi",
   html:tvGrandesCartes("Les âges du tournoi",[
    ["Âge moyen du tournoi",moy+" ans",
     ages.length+" joueurs avec âge connu"],
    ["Joueur le plus jeune",jeune.age+" ans",jeune.nom],
    ["Joueur le plus âgé",agePlus.age+" ans",agePlus.nom]])});
 }
 var eqs=(hist.equipesActuel||[]).filter(function(e){
  return e.matchs>0;});
 if(eqs.length>=2){
  var active=eqs.slice().sort(function(a,b){
   return b.matchs-a.matchs||b.jeuxPour-a.jeuxPour;})[0];
  var plusJeux=eqs.slice().sort(function(a,b){
   return b.jeuxPour-a.jeuxPour;})[0];
  var moinsJeux=eqs.slice().sort(function(a,b){
   return a.jeuxPour-b.jeuxPour;})[0];
  var cartes=[
   ["Équipe la plus active",active.matchs+" matchs",
    active.nom],
   ["Le plus de jeux marqués",plusJeux.jeuxPour+" jeux",
    plusJeux.nom]];
  if(moinsJeux.jeuxPour<plusJeux.jeuxPour)
   cartes.push(["Le moins de jeux marqués",
    moinsJeux.jeuxPour+" jeu"+(moinsJeux.jeuxPour>1?"x":""),
    moinsJeux.nom]);
  if(hist.forfaitsActuel>0)
   cartes.push(["Forfaits",String(hist.forfaitsActuel),
    "dans ce tournoi"]);
  pages.push({id:"records-equipes",
   nom:"Records des équipes",
   html:tvGrandesCartes("Les records du tournoi",cartes)});}
 return pages;}
function tvPagePoints(t){
 if(typeof cfPoints!=="function"||!TEAMS.length)return "";
 var genre=t.genre==="Dames"?"Dames":"Messieurs";
 var N=TEAMS.length,places=[];
 for(var p=1;p<=N;p++){
  var pts=cfPoints(t.cat||"P250",genre,N,p);
  if(pts==null)return "";
  places.push([p,pts]);}
 return "<div class='tvhist'><h4>Points à gagner</h4>"+
  "<p class='tvhist-note'>"+tvEsc(t.cat||"")+" "+
  tvEsc(genreLabel(t))+" · "+N+" équipes · points par "+
  "joueur selon la place finale (barème FFT)</p>"+
  "<div class='tvpoints-grid'>"+places.map(function(pl){
   return "<div class='tvpoints-case"+
    (pl[0]===1?" premier":"")+"'><span>"+
    (pl[0]===1?"1er":pl[0]+"e")+"</span><b>"+pl[1]+
    "</b><small>pts</small></div>";}).join("")+
  "</div></div>";}
function tvQrSvg(texte){
 if(!window.PadelQR)return "";
 try{
  var qr=PadelQR.create(texte),m=qr.modules,size=m.size;
  var d="";
  for(var y=0;y<size;y++)for(var x=0;x<size;x++)
   if(m.get(x,y))d+="M"+x+" "+y+"h1v1h-1z";
  return "<svg class='tvqr-svg' viewBox='-2 -2 "+(size+4)+
   " "+(size+4)+"' role='img' aria-label='QR code'>"+
   "<rect x='-2' y='-2' width='"+(size+4)+"' height='"+
   (size+4)+"' fill='#fff'/><path d='"+d+
   "' fill='#0a2540'/></svg>";
 }catch(e){return "";}}
function tvLienPoule(t,lettre,phase){
 var pools=phase===2?POOLS2:POOLS;
 var state=phase===2?POOL2_STATE:POOL_STATE;
 var lignes=poolStandings(lettre,pools,state);
 var slots=resolvePool(lettre,pools,state);
 var q=new URLSearchParams();
 q.set("poule",lettre);
 if(phase===2)q.set("phase","2");
 q.set("titre",(t.cat||"Tournoi")+" — "+t.club);
 q.set("club",t.club);
 q.set("date",tdDateComplete(t));
 var d=new Date();
 q.set("maj",String(d.getHours()).padStart(2,"0")+" h "+
  String(d.getMinutes()).padStart(2,"0"));
 q.set("classement",lignes.map(function(s,i){
  return (i+1)+"|"+teamPlain(s.id)+"|"+s.v+"-"+s.d+
   "|"+s.pts;}).join("\n"));
 q.set("matchs",slots.map(function(s){
  return (s.a?teamPlain(s.a):"À venir")+"|"+
   (s.b?teamPlain(s.b):"À venir")+"|"+
   (s.etat==="termine"?(s.wo?"WO":s.score||""):
    s.etat==="encours"?"En cours":"À venir");}).join("\n"));
 return location.origin+location.pathname+"?"+q.toString();}
function afficherPagePouleJoueur(){
 var q=new URLSearchParams(location.search);
 if(!q.get("poule"))return false;
 var club=q.get("club")||"";
 var accent=typeof carteClub==="function"
  ?carteClub(club).accent:"#00c2a8";
 var classement=(q.get("classement")||"").split("\n")
  .filter(Boolean).map(function(l){return l.split("|");});
 var matchs=(q.get("matchs")||"").split("\n")
  .filter(Boolean).map(function(l){return l.split("|");});
 var zone=document.createElement("div");
 zone.id="pagePouleJoueur";
 zone.setAttribute("style","position:fixed;inset:0;z-index:9999;"+
  "overflow:auto;background:#eef4f8;font-family:Arial,sans-serif");
 zone.innerHTML=
  "<div style='max-width:560px;margin:24px auto;background:#fff;"+
  "border-radius:22px;overflow:hidden;box-shadow:0 18px 50px "+
  "rgba(10,37,64,.25)'>"+
  "<div style='position:relative;height:200px;background:#0a2540'>"+
  "<img src='"+clubPhoto(club)+"' alt='"+pfEsc(club)+
  "' style='width:100%;height:100%;object-fit:cover;opacity:.92'>"+
  "<div style='position:absolute;left:20px;top:16px;background:"+
  "rgba(7,24,46,.8);border-radius:12px;padding:8px 14px'>"+
  "<img src='"+IMG_11+"' alt='Padel+' style='height:38px;display:block'></div>"+
  "<div style='position:absolute;left:0;right:0;bottom:0;height:130px;"+
  "background:linear-gradient(transparent,rgba(7,24,46,.88))'></div>"+
  "<div style='position:absolute;left:24px;bottom:16px;color:#fff'>"+
  "<div style='letter-spacing:3px;font-weight:800;font-size:13px;"+
  "color:#7ef0d4'>● VOTRE POULE</div>"+
  "<div style='font-size:34px;font-weight:900'>Poule "+
  pfEsc(q.get("poule"))+
  (q.get("phase")==="2"?" · 2e phase":"")+"</div>"+
  "<div style='font-size:16px'>"+
  pfEsc(q.get("titre")||"")+" · "+pfEsc(q.get("date")||"")+
  "</div></div></div>"+
  "<div style='height:8px;background:"+accent+"'></div>"+
  "<div style='padding:22px'>"+
  "<h2 style='color:#0a2540;margin:0 0 12px'>Classement</h2>"+
  classement.map(function(l){
   return "<div style='display:flex;gap:12px;align-items:center;"+
    "padding:11px 12px;border:1px solid #d7e5ef;border-radius:12px;"+
    "margin-bottom:8px'><b style='color:#0a2540;font-size:22px'>"+
    pfEsc(l[0])+"</b><span style='flex:1;font-weight:700;"+
    "color:#0a2540'>"+pfEsc(l[1]||"")+"</span>"+
    "<span style='color:#5b7a93'>"+pfEsc(l[2]||"")+"</span>"+
    "<b style='color:#0a7a5c;font-size:20px'>"+pfEsc(l[3]||"")+
    " pts</b></div>";}).join("")+
  "<h2 style='color:#0a2540;margin:20px 0 12px'>Matchs</h2>"+
  matchs.map(function(m){
   return "<div style='padding:11px 12px;border:1px solid #d7e5ef;"+
    "border-radius:12px;margin-bottom:8px;color:#0a2540'>"+
    "<div style='font-weight:700'>"+pfEsc(m[0]||"")+"</div>"+
    "<div style='font-weight:700'>"+pfEsc(m[1]||"")+"</div>"+
    "<div style='color:#0a7a5c;font-weight:900;margin-top:4px'>"+
    pfEsc(m[2]||"")+"</div></div>";}).join("")+
  "<p style='color:#5b7a93;font-size:14px;margin-top:16px'>"+
  "Classement au moment du scan, mis à jour à "+
  pfEsc(q.get("maj")||"")+". Rescannez le QR code de "+
  "l'écran TV pour la version la plus récente.</p>"+
  "<p style='color:#0a2540;font-weight:800'>Yann HERVÉ · "+
  "Juge-arbitre</p></div></div>";
 document.body.appendChild(zone);
 return true;}
function tvPagePyramide(t){
 if(typeof REG_CATS==="undefined")return "";
 var limitesM=["top 30 000 interdits","top 10 000 interdits",
  "top 5 000 interdits","top 1 000 interdits",
  "ouvert à tous"];
 var limitesD=["top 3 000 interdites","top 1 000 interdites",
  "top 500 interdites","top 100 interdites",
  "ouvert à toutes"];
 var cats=REG_CATS.slice().reverse();
 function pyramide(titre,symbole,limites){
  return "<div class='tvpyr-col'><h5><span aria-hidden='true'>"+
   symbole+"</span> "+titre+"</h5>"+
   cats.map(function(c,i){
    var actuel=t&&t.cat===c.cat;
    return "<div class='tvpyr-row"+(actuel?" actuel":"")+
     "' style='--pyr:"+c.coul+";margin:0 "+((cats.length-1-i)*7)+"%'>"+
     "<b>"+c.cat+"</b><span>"+limites[i]+"</span>"+
     (actuel?"<em>Ce tournoi</em>":"")+"</div>";}).join("")+
   "</div>";}
 return "<div class='tvpyramide'><h4>Classement France</h4>"+
  "<p class='tvpyr-note'>Pyramides des catégories FFT : "+
  "les mieux classés sont interdits dans les petites "+
  "catégories. Le poids d'une paire est la somme des deux "+
  "classements.</p>"+
  "<div class='tvpyr-cols'>"+
  pyramide("Messieurs","♂",limitesM)+
  pyramide("Dames","♀",limitesD)+"</div></div>";}
function tvBuildPages(t,plan){
 var pages=[];
 var annule=tournoiAnnule(t);
 pages.push({id:"logo",nom:"Padel+",
  html:"<div class='tvlogo-ecran'><img src='"+IMG_11+
   "' alt='Padel+'><p>"+tvEsc(t.club)+" · "+
   tvEsc(tdDateComplete(t))+"</p></div>"});
 pages.push({id:"accueil",nom:"Accueil",
  html:tvPageAccueil(t,plan,annule)});
 if(annule)return pages;
 if(plan&&plan.matchs.length)
  pages.push({id:"planning",nom:"Planning",
   html:tvPagePlanning(plan)});
 var f=BRACKET_STATE&&BRACKET_STATE.format
  ?bracketFormatNormalise(BRACKET_STATE.format):null;
 var direct=f&&f.direct;
 var phase2=poulesPuisPoules()&&POOL2_FAITE;
 if(!direct){
  var lettres=poolLettres(phase2?POOLS2:POOLS);
  /* 2 poules par page maximum pour rester gros et lisible :
     4 poules = 2 pages, 1 poule = pleine page. */
  for(var pi=0;pi<lettres.length;pi+=2){
   var paire=lettres.slice(pi,pi+2);
   pages.push({id:"poule-"+(phase2?"2-":"")+paire.join("-"),
    nom:(phase2?"2e phase · ":"")+
     (paire.length>1?"Poules "+paire.join(" · "):"Poule "+paire[0]),
    html:paire.length>1
     ?"<div class='tvpoules-duo'>"+paire.map(function(l){
       return tvPagePoule(l,phase2?2:1,f,t);}).join("")+"</div>"
     :tvPagePoule(paire[0],phase2?2:1,f,t)});}}
 var finis=plan?plan.matchs.filter(function(m){
  return m.etat==="termine";})
  .sort(function(a,b){
   return (b.finiA||0)-(a.finiA||0)||b.rot-a.rot;}):[];
 if(finis.length)
  pages.push({id:"resultats",nom:"Résultats",
   html:tvPageResultats(finis)});
 var termine=plan&&plan.matchs.length&&plan.matchs.every(
  function(m){return m.etat==="termine";});
 if(poulesPuisPoules()){
  var cl=tvPageClassement(termine);
  if(cl)pages.push({id:"classement",
   nom:termine?"Classement final":"Classement",html:cl});}
 else if(BRACKET_STATE&&BRACKET_STATE.taille)
  tvPagesArbre().forEach(function(pg){pages.push(pg);});
 if(termine&&!poulesPuisPoules()){
  var cf=tvPageClassement(true);
  if(cf)pages.push({id:"classement-final",
   nom:"Classement final",html:cf});}
 if(plan&&plan.matchs.length)
  tvPagesStats(plan).forEach(function(pg){pages.push(pg);});
 tvPagesHistorique(t,plan).forEach(function(pg){
  pages.push(pg);});
 var pts=tvPagePoints(t);
 if(pts)pages.push({id:"points",nom:"Points à gagner",
  html:pts});
 var pyr=tvPagePyramide(t);
 if(pyr)pages.push({id:"pyramide",
  nom:"Classement France",html:pyr});
 return pages;}

/* Dernier tournoi ouvert mémorisé : passer par le Calendrier
   désélectionne le tournoi, la Vue TV le rouvre toute seule
   au lieu d'afficher une page vide. */
function tvRestaurerDernier(){
 var scr=document.getElementById("screen-tv");
 if(openTournoiKey||TV_RESTAURING||!scr||
  !scr.classList.contains("on"))return;
 var key=null;
 try{key=localStorage.getItem("padelplus-tv-dernier-tournoi");}catch(e){}
 if(key&&calTournoiByKey(key)){
  TV_RESTAURING=true;
  try{openTournoi(key);}catch(e){}
  TV_RESTAURING=false;}}
function tvEquipesCount(key){
 var b=(typeof TOURNOIS_DATA!=="undefined")?TOURNOIS_DATA[key]:null;
 return b&&Array.isArray(b.teams)?b.teams.length:0;}
function tvChoixTournoisHtml(titre,note){
 var auj=new Date();auj.setHours(0,0,0,0);
 var liste=CAL_TOURNOIS.slice().sort(function(a,b){
  return String(a.date).localeCompare(String(b.date))||
   String(a.heureDebut||"").localeCompare(String(b.heureDebut||""));});
 var prochains=liste.filter(function(t){
  return new Date(t.date+"T00:00:00")>=auj;}).slice(0,4);
 var recents=liste.filter(function(t){
  return new Date(t.date+"T00:00:00")<auj;}).reverse().slice(0,2);
 function bloc(t){
  var key=calTournoiKey(t),nb=tvEquipesCount(key);
  var heure=typeof tournoiHeureTxt==="function"?tournoiHeureTxt(t):"";
  return "<button type='button' class='tvchoix-item"+
   (key===openTournoiKey?" actuel":"")+"' data-tv-choisir='"+
   tvEsc(key)+"'>"+clubLogo(t.club)+
   "<span class='tvchoix-main'><b>"+tvEsc(t.cat||"Tournoi")+
   genreBadge(t)+(tournoiAnnule(t)?annuleBadge():"")+"</b>"+
   "<span>"+tvEsc(t.club)+" · "+tvEsc(tdDateComplete(t))+
   (heure?" · "+tvEsc(heure):"")+"</span></span>"+
   "<span class='tvchoix-eq'>"+(nb?nb+" équipes":
    "équipes à constituer")+"</span></button>";}
 return "<div class='tvchoix'><h4>"+tvEsc(titre)+"</h4>"+
  (note?"<p class='tvchoix-note'>"+tvEsc(note)+"</p>":"")+
  (prochains.length?"<p class='tvchoix-lab'>Prochains tournois</p>"+
   "<div class='tvchoix-grid'>"+prochains.map(bloc).join("")+
   "</div>":"")+
  (recents.length?"<p class='tvchoix-lab'>Tournois récents</p>"+
   "<div class='tvchoix-grid'>"+recents.map(bloc).join("")+
   "</div>":"")+
  (!prochains.length&&!recents.length?
   "<p class='tvchoix-note'>Aucun tournoi au calendrier : "+
   "créez-en un dans Nouveau tournoi.</p>":"")+"</div>";}
function tvDureePage(){
 var pg=TV_PAGES[TV_IDX];
 return pg&&pg.duree?pg.duree:TV_DUREE;}
function tvRotationMaj(){
 var lab=document.getElementById("tvNavRotation");
 var bar=document.getElementById("tvNavProgress");
 if(lab){
  if(TV_PAGES.length<2)
   lab.textContent="Une seule page : choisissez un tournoi ci-dessus";
  else if(TV_PAUSED)
   lab.textContent="En pause — touchez Reprendre";
  else lab.textContent="Rotation automatique · page suivante dans "+
   Math.max(1,tvDureePage()-TV_ELAPSED)+" s";}
 if(bar)bar.style.width=(TV_PAGES.length<2||TV_PAUSED?0:
  Math.min(100,TV_ELAPSED/tvDureePage()*100))+"%";}
function tvMenuMaj(){
 var menu=document.getElementById("tvPagesMenu");
 if(!menu)return;
 menu.innerHTML="<div class='tvpagesmenu-head'><b>Toutes les pages</b>"+
  "<button type='button' data-tv-changer>Changer de tournoi</button>"+
  "<button type='button' data-tv-menu-close aria-label='Fermer le menu'>×</button></div>"+
  "<div class='tvpagesmenu-grid'>"+
  TV_PAGES.map(function(pg,i){
   return "<button type='button' data-tv-page='"+i+"'"+
    (i===TV_IDX?" class='actuel' aria-current='page'":"")+">"+
    "<b>"+(i+1)+"</b><span>"+tvEsc(pg.nom)+"</span></button>";}).join("")+
  "</div>";}
defScreen("tv","Vue TV","Vue TV",
 "<div class='tvfull' id='tvFull' aria-label='Écran TV du club'>"+
 "<header class='tvtop'>"+
 "<img class='padellogo tvlogo2' src='"+IMG_11+"' alt='Padel+'>"+
 "<div class='tvtitle'><h3 id='tvTitre'>Vue TV</h3>"+
 "<p id='tvSousTitre'>Aucun tournoi ouvert</p></div>"+
 "<div class='tvhead-right'><div class='tvclub' "+
 "id='tvClubLogo'></div>"+
 "<div class='tvclock'><b id='tvHeure'>--:--</b>"+
 "<span id='tvPageNom'></span></div></div></header>"+
 "<div class='tvprogressline'><i id='tvProgressBar'></i></div>"+
 "<main class='tvstage' id='tvStage'></main>"+
 "<div class='tvticker' id='tvTicker' hidden>"+
 "<span class='tvticker-lab'>Derniers résultats</span>"+
 "<div class='tvticker-rail'><div class='tvticker-track' "+
 "id='tvTickerTrack'></div></div></div>"+
 "<div class='tvpagesmenu' id='tvPagesMenu' hidden></div>"+
 "<nav class='tvnav' aria-label='Navigation Vue TV'>"+
 "<button type='button' id='btnTvPrev' "+
 "aria-label='Page précédente'>‹ <span>Précédent</span></button>"+
 "<div class='tvnav-info'><b id='tvNavCompteur'>Page 1 / 1</b>"+
 "<span id='tvNavRotation'>Rotation automatique</span>"+
 "<div class='tvnav-progress'><i id='tvNavProgress'></i></div></div>"+
 "<button type='button' id='btnTvPause' aria-pressed='false' "+
 "aria-label='Mettre le diaporama en pause'><span id='tvPauseIcone'>❚❚</span> "+
 "<span id='tvPauseLab'>Pause</span></button>"+
 "<button type='button' id='btnTvMenu' aria-expanded='false' "+
 "aria-controls='tvPagesMenu' aria-label='Toutes les pages'>☰ "+
 "<span>Toutes les pages</span></button>"+
 "<button type='button' id='btnTvNext' "+
 "aria-label='Page suivante'><span>Suivant</span> ›</button>"+
 "<button type='button' id='btnTvFull' "+
 "aria-label='Plein écran'>⛶ <span>Plein écran</span></button>"+
 "<button type='button' id='btnTvClose' "+
 "aria-label='Fermer la Vue TV'>× <span>Fermer</span></button></nav>"+
 "</div>");
function tvHeureMaj(){
 var el=document.getElementById("tvHeure");
 if(!el)return;
 var d=new Date();
 el.textContent=String(d.getHours()).padStart(2,"0")+":"+
  String(d.getMinutes()).padStart(2,"0");}
function tvShowPage(idx){
 if(!TV_PAGES.length)return;
 TV_IDX=((idx%TV_PAGES.length)+TV_PAGES.length)%TV_PAGES.length;
 TV_ELAPSED=0;
 var page=TV_PAGES[TV_IDX];
 var stage=document.getElementById("tvStage");
 if(stage)stage.innerHTML="<section class='tvpage' data-tvpage='"+
  page.id+"'>"+page.html+"</section>";
 var nom=document.getElementById("tvPageNom");
 if(nom)nom.textContent=page.nom+" · "+(TV_IDX+1)+" / "+
  TV_PAGES.length;
 var bar=document.getElementById("tvProgressBar");
 if(bar)bar.style.width=((TV_IDX+1)/TV_PAGES.length*100)+"%";
 var compteur=document.getElementById("tvNavCompteur");
 if(compteur)compteur.textContent="Page "+(TV_IDX+1)+" / "+
  TV_PAGES.length+" · "+page.nom;
 ["btnTvPrev","btnTvNext"].forEach(function(id){
  var b=document.getElementById(id);
  if(b)b.classList.toggle("tvnav-off",TV_PAGES.length<2);});
 tvMenuMaj();tvRotationMaj();}
function renderTV(){
 var titre=document.getElementById("tvTitre");
 if(!titre)return;
 tvHeureMaj();
 tvRestaurerDernier();
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 var stage=document.getElementById("tvStage");
 var ticker=document.getElementById("tvTicker");
 if(!t||!TEAMS.length||TV_CHOIX_FORCE){
  if(t){
   titre.innerHTML=tvEsc(t.cat||"Tournoi")+genreBadge(t)+
    (tournoiAnnule(t)?annuleBadge():"");
   document.getElementById("tvSousTitre").textContent=
    t.club+" · "+tdDateComplete(t);
   document.getElementById("tvClubLogo").innerHTML=clubLogo(t.club);
  }else{
   titre.textContent="Vue TV";
   document.getElementById("tvSousTitre").textContent=
    "Choisissez le tournoi à afficher";
   document.getElementById("tvClubLogo").innerHTML="";}
  var titreChoix=TV_CHOIX_FORCE?"Changer de tournoi":
   !t?"Choisissez le tournoi à afficher":
   "Pas encore d'équipes dans ce tournoi";
  var noteChoix=TV_CHOIX_FORCE?
   "Touchez un tournoi : son diaporama s'affiche tout de suite.":
   !t?"Touchez un tournoi : son diaporama s'affiche tout de suite, "+
    "et la Vue TV le rouvrira toute seule la prochaine fois.":
   "Constituez ses équipes dans Équipes, ou choisissez un autre "+
    "tournoi ci-dessous.";
  TV_PAGES=[{id:"choix",nom:"Choix du tournoi",
   html:tvChoixTournoisHtml(titreChoix,noteChoix)+
    (t&&!TEAMS.length&&!TV_CHOIX_FORCE?
     "<p class='tvchoix-actions'><button type='button' "+
     "data-tv-equipes>Ouvrir Équipes pour constituer les équipes"+
     "</button></p>":"")}];
  if(ticker)ticker.hidden=true;
  tvShowPage(0);return;}
 var annule=tournoiAnnule(t);
 titre.innerHTML=tvEsc(t.cat||"Tournoi")+genreBadge(t)+
  (annule?annuleBadge():"");
 document.getElementById("tvSousTitre").textContent=
  t.club+" · "+tdDateComplete(t)+
  (annule?" · Tournoi annulé":"");
 document.getElementById("tvClubLogo").innerHTML=
  clubLogo(t.club);
 var plan=planBuild();
 var ancienId=TV_PAGES[TV_IDX]&&TV_PAGES[TV_IDX].id;
 TV_PAGES=tvBuildPages(t,plan);
 var finis=plan.matchs.filter(function(m){
  return m.etat==="termine";})
  .sort(function(a,b){
   return (b.finiA||0)-(a.finiA||0)||b.rot-a.rot;})
  .slice(0,8);
 if(ticker){
  ticker.hidden=!finis.length||annule;
  if(finis.length&&!annule){
   var items=finis.map(function(m){
    return "<span class='tvticker-item'><b>"+
     tvEsc(m.labelCourt||m.label)+"</b> "+
     tvNomEq(m.a,m.aLab)+" <em>"+
     tvEsc(m.wo?"WO":m.score||"")+"</em> "+
     tvNomEq(m.b,m.bLab)+"</span>";}).join("");
   document.getElementById("tvTickerTrack").innerHTML=
    items+items;}}
 var idx=TV_PAGES.map(function(p){return p.id;})
  .indexOf(ancienId);
 tvShowPage(idx>=0?idx:Math.min(TV_IDX,TV_PAGES.length-1));
 if(stage)stage.setAttribute("aria-label",
  "Diaporama du tournoi "+(t.cat||"")+" à "+t.club);}

/* 13 — Statistiques : chiffres réels du tournoi ouvert.
   Aucune saison inventée. */
defScreen("stats","Plus","Statistiques",
 head("","Statistiques","")+
 "<div id='statsZone'></div>");
function renderStats(){
 var zone=document.getElementById("statsZone");
 if(!zone)return;
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 if(!t||!TEAMS.length){
  zone.innerHTML="<p class='eq-vide'>Aucun tournoi ouvert avec "+
   "des équipes constituées.<br>Les statistiques se rempliront "+
   "avec les matchs réels du tournoi ouvert.</p>";
  return;}
 var plan=planBuild();
 var finis=plan.matchs.filter(function(m){
  return m.etat==="termine";});
 var durees=finis.filter(function(m){
  return typeof m.duree==="number"&&m.duree>0;})
  .map(function(m){return m.duree;});
 function fmtDuree(sec){
  var min=Math.round(sec/60);
  return min>=60?Math.floor(min/60)+" h "+
   String(min%60).padStart(2,"0"):min+" min";}
 var moy=durees.length
  ?durees.reduce(function(a,b){return a+b;},0)/durees.length:null;
 var plusLong=durees.length?Math.max.apply(null,durees):null;
 var attendu=(BRACKET_STATE.format&&BRACKET_STATE.format.equipes)
  ||TEAMS.length;
 var remplissage=attendu
  ?Math.round(TEAMS.length/attendu*100):0;
 var phases={};
 finis.forEach(function(m){
  var cle=m.source==="poule"?"Poules"
   :m.finale?"Finale":m.round==="d"?"Demi-finales"
   :m.vue==="principal"?"Tableau final":"Classement";
  if(!phases[cle])phases[cle]={n:0,durees:[]};
  phases[cle].n++;
  if(typeof m.duree==="number"&&m.duree>0)
   phases[cle].durees.push(m.duree);});
 zone.innerHTML=
  "<p class='mut'>"+t.cat+" — "+t.club+" · "+
  tdDateComplete(t)+"</p>"+
  "<div class='grid g4'>"+
  [[String(finis.length),"Matchs terminés"],
   [moy?fmtDuree(moy):"—","Durée moyenne d'un match"],
   [plusLong?fmtDuree(plusLong):"—","Match le plus long"],
   [remplissage+" %","Remplissage : "+TEAMS.length+
    " équipes sur "+attendu]].map(function(k){
   return "<div class='card'><div class='kpi' "+
    "style='font-size:32px'>"+k[0]+"</div>"+
    "<div class='kpilab'>"+k[1]+"</div></div>";}).join("")+
  "</div>"+
  "<div class='card' style='margin-top:16px'>"+
  "<h3>Matchs terminés par phase</h3>"+
  (Object.keys(phases).length
   ?Object.keys(phases).map(function(cle){
     var ph=phases[cle];
     var m2=ph.durees.length
      ?ph.durees.reduce(function(a,b){return a+b;},0)/
       ph.durees.length:null;
     return "<div style='margin:14px 0'><div style='display:flex;"+
      "justify-content:space-between;gap:12px'><b>"+cle+"</b>"+
      "<span class='mut'>"+ph.n+" match"+(ph.n>1?"s":"")+
      (m2?" · "+fmtDuree(m2)+" en moyenne":"")+
      "</span></div></div>";}).join("")
   :"<p class='mut'>Aucun match terminé pour le moment.</p>")+
  "</div>";
}
/* Aide formule : écran hors menu (Yann 18/12, doublon
   supprimé). Seul accès : le bouton « Je ne trouve pas ma
   formule », tout en bas de Nouveau tournoi. Le groupe
   « Tournois » garde le titre du menu allumé pendant
   qu'elle est ouverte ; l'entrée de menu, elle, est
   filtrée à la construction du menu plus bas. */
defScreen("aideformule","Tournois","Aide formule",
 head("","Aide formule","")+
 "<div id='aideZone'></div>");
/* Plus — Règlement FFT */
defScreen("reglement","Plus","Règlement FFT",
 head("","Règlement FFT","")+
 "<div id='reglementZone'></div>");
/* Plus — Inscriptions en ligne */
defScreen("inscriptions","Plus","Inscriptions en ligne",
 head("","Inscriptions en ligne","")+
 "<p class='presentation-note'>Présentation — pas encore en "+
 "service. Cette fonction s'activera club par club, quand un "+
 "club donnera son accord.</p>"+
 "<div class='grid g2'>"+
 "<div class='card'><h3>Le parcours du joueur</h3>"+
 [["1 · Il saisit son numéro de licence","Padel+ le reconnaît et retrouve son classement."],
  ["2 · Il choisit son partenaire","Un seul des deux paie pour l'équipe entière."],
  ["3 · Il paie en ligne","Confirmation immédiate, place réservée dans le tournoi."],
  ["4 · En cas d'annulation","Un crédit pour un prochain tournoi, pas de remboursement à gérer."]].map(function(r){
   return "<div class='queue-item'><span style='font-weight:800'>"+r[0]+"</span><span class='mut' style='text-align:right'>"+r[1]+"</span></div>";}).join("")+"</div>"+
 "<div class='card'><h3>Côté juge-arbitre</h3>"+
 "<p class='mut' style='line-height:1.6'>Les équipes inscrites arrivent directement dans Équipes, "+
 "avec licences, classements et paiements déjà vérifiés. Vous voyez en un coup d'œil qui a payé, "+
 "qui est en liste d'attente, et les convocations partent en un geste.</p>"+
 "<div class='check'><span class='tick warn'>!</span><div><b>En préparation</b>"+
 "<p class='mut small'>Cette fonction s'activera club par club, quand un club donnera son accord. "+
 "Rien n'est encaissé depuis cette présentation.</p></div></div></div></div>");
/* Plus — Gestion du club */
defScreen("gestionclub","Plus","Gestion du club",
 head("","Gestion du club","")+
 "<p class='presentation-note'>Présentation — pas encore en "+
 "service.</p>"+
 "<div class='grid g3'>"+
 [["Réservations de pistes","Créneaux, abonnements, cours et animations sur un planning clair."],
  ["École et cours","Groupes, présences, paiements des élèves et des professeurs."],
  ["Bar et boutique","Stock, ventes, et la TVA au bon taux pour chaque produit."],
  ["Comptabilité","Ce qui est acheté, ce qui est vendu, la TVA à payer ou à récupérer : le résultat en un coup d'œil."],
  ["Membres","Licences, cotisations et relances sans tableur."],
  ["Communication","E-mails et réseaux sociaux du club, préparés en quelques touches."]].map(function(r){
   return "<div class='card'><h3>"+r[0]+"</h3><p class='mut' style='line-height:1.6'>"+r[1]+"</p></div>";}).join("")+"</div>"+
 "<p class='mut small' style='margin-top:14px'>Aucun chiffre "+
 "réel de club ici. La gestion du club rejoindra Padel+ sous "+
 "la même icône, à côté des tournois.</p>");
/* Plus — Accueil Padel+ */
defScreen("accueil","Plus","Accueil Padel+",
 head("","Accueil Padel+","")+
 "<p class='presentation-note'>Présentation — cette page "+
 "n'est plus dans le menu de travail.</p>"+
 "<div class='accueil2'>"+
 "<button type='button' data-go='mestournois'><b>Tournois</b>"+
 "<span>Mes clubs, le calendrier, les poules, le tableau final, le planning et la Vue TV. "+
 "Le juge-arbitre ne saisit que les scores.</span></button>"+
 "<button type='button' class='alt' data-go='gestionclub'><b>Gestion du club</b>"+
 "<span>Réservations, école, bar et boutique, comptabilité avec TVA. "+
 "Le club entier, aussi simple que les tournois.</span></button></div>");
/* 14 — Indemnités / Bilan */
defScreen("indemnites","Mes indemnités","Mes indemnités",
 /* Même bandeau bleu nuit que Mes clubs et Calendrier.
    Dessous : Actions, les trois totaux, les mois. La fiche
    et le bilan n'apparaissent qu'après un clic sur un tournoi. */
 photoHero("","Mes indemnités","")+
 "<div id='indemnitesZone'></div>"+
 "<div id='ficheIndemZone'></div>");

/* 15 — Réglages */
function settingRow(title,desc){
 return "<div class='setrow'><div><b>"+title+"</b>"+
 "<p class='mut small'>"+desc+"</p></div>"+
 "<span class='setetat' aria-label='Toujours actif'>✓</span></div>";
}
defScreen("reglages","Réglages","Réglages",
 head("","Réglages","Sauvegarde")+
 "<div id='sauvegardesZone'></div>"+
 "<div class='card'><h3>Tournoi par défaut</h3>"+
 "<div><label class='f' for='defFormat'>Format de match par défaut — guide FFT 2027</label>"+
 selectHTML("defFormat",OPT_MATCH,"D2","Format de match par défaut, guide compétition padel FFT 2027")+"</div>"+
 "<div style='margin-top:14px'><label class='f' for='defEchauffement'>Échauffement avant chaque match</label>"+
 "<select id='defEchauffement' aria-label='Durée de l échauffement avant chaque match'>"+
 "<option value='0'>Aucun — le chronomètre démarre tout de suite</option>"+
 "<option value='3'>3 minutes</option>"+
 "<option value='5' selected>5 minutes</option>"+
 "<option value='10'>10 minutes</option></select>"+
 "<p class='mut small' style='margin-top:6px'>Décompte au lancement du match, "+
 "puis le chronomètre du match monte tout seul.</p></div>"+
 "<div style='margin-top:14px'><label class='f' for='defMail'>Adresse d'envoi des convocations</label>"+
 "<input type='text' id='defMail' value='yann.padel@icloud.com'>"+
 "<p class='mut small' style='margin-top:6px'>Écrite dans "+
 "l'aperçu des convocations. Le brouillon s'ouvre dans votre "+
 "messagerie : l'envoi part de votre compte.</p></div></div>"+
 "<div class='card'><h3>Règles toujours actives</h3>"+
 settingRow("Matchs de classement","Générés pour chaque tournoi avec tableau final ; classement des poules seulement si vous choisissez Oui dans Nouveau tournoi.")+
 settingRow("Attente maximale : 2 matchs","Le Planning signale dès qu'une équipe risque d'attendre davantage.")+
 settingRow("Lancement manuel des matchs","Padel+ ne suggère ni ne force jamais le match suivant.")+
 settingRow("Aucun horaire côté joueur","Seule l'heure de convocation est communiquée.")+
 settingRow("Convocations en copie cachée","Toujours en Cci, avec mention RGPD.")+
 "</div>");

/* ================= Règlement FFT =================
   Valeurs vérifiées dans le Guide de la compétition padel 2027
   de la FFT (chapitres I, II et III, publications juillet et
   septembre 2026). Le guide officiel fait foi. */
var REG_CATS=[
 {cat:"P25",pts:25,coul:"#1d9e57",
  qui:[["Messieurs","Interdit au top 30 000 inclus"],["Dames","Interdit au top 3 000 inclus"],
   ["Mixte","Mêmes limites"],["Dames dans un tournoi messieurs","Oui (case à cocher dans ADOC)"],
   ["Paires minimum","Messieurs 4 · Dames 4 · Mixtes 4"],["Entrée des paires","Ordre d'inscription"],
   ["Wild card","Aucune"]],
  formule:[["Formule sportive","Libre"],
   ["Matchs garantis","3 minimum + tous les matchs de classement en TMC"],
   ["Formats tableau final et poules","C1 · C2 · D1 · D2 · E · F (E ou F conseillés)"],
   ["Formats matchs de classement","C1 · C2 · D1 · D2 · E · F (E ou F conseillés)"],
   ["Durée maximum","1 jour"]],
  balles:[["Balles neuves","3 par piste"],["En classement","Non obligatoire"]],
  orga:[["Juge-arbitre","JAP1 minimum, non-joueur, désigné et payé par le club"],
   ["Pistes minimum","1 de même nature"],["Hauteur minimale","6 m"],
   ["Coaching","Oui, 2 coachs max par paire, déclarés au JA avant le 1er match"],
   ["Salle de repos","Libre"],["Vestiaires","Obligatoires, hommes et femmes séparés (sauf règle de ligue)"]],
  admin:[["Délai d'homologation","1 semaine"],["Droits d'homologation","32 €"],
   ["Prize money","Non"],["Résultats dans MOJA","Sous 24 h après la fin"]]},
 {cat:"P50",pts:50,coul:"#3aa6a0",
  qui:[["Messieurs","Interdit au top 10 000 inclus"],["Dames","Interdit au top 1 000 inclus"],
   ["Mixte","Mêmes limites"],["Dames dans un tournoi messieurs","Oui (case à cocher dans ADOC)"],
   ["Paires minimum","Messieurs 4 · Dames 4 · Mixtes 4"],["Entrée des paires","Ordre d'inscription"],
   ["Wild card","Aucune"]],
  formule:[["Formule sportive","Libre"],
   ["Matchs garantis","3 minimum + tous les matchs de classement en TMC"],
   ["Formats tableau final et poules","Tout sauf E et F"],
   ["Formats matchs de classement","Tout sauf E et F"],
   ["Durée maximum","3 jours"]],
  balles:[["Balles neuves","3 par piste"],["En classement","Non obligatoire"]],
  orga:[["Juge-arbitre","JAP1 minimum, non-joueur, désigné et payé par le club"],
   ["Pistes minimum","1 de même nature"],["Hauteur minimale","6 m"],
   ["Coaching","Oui, 2 coachs max par paire, déclarés au JA avant le 1er match"],
   ["Salle de repos","Libre"],["Vestiaires","Obligatoires, hommes et femmes séparés (sauf règle de ligue)"]],
  admin:[["Délai d'homologation","1 semaine"],["Droits d'homologation","37 €"],
   ["Prize money","Non"],["Résultats dans MOJA","Sous 24 h après la fin"]]},
 {cat:"P100",pts:100,coul:"#4a90d9",
  qui:[["Messieurs","Interdit au top 5 000 inclus"],["Dames","Interdit au top 500 inclus"],
   ["Mixte","Mêmes limites"],["Dames dans un tournoi messieurs","Oui (case à cocher dans ADOC)"],
   ["Paires minimum","Messieurs 8 · Dames 4 · Mixtes 8"],["Entrée des paires","Ordre d'inscription"],
   ["Wild card","Aucune"]],
  formule:[["Formule sportive","Libre"],
   ["Matchs garantis","3 minimum + tous les matchs de classement en TMC"],
   ["Formats tableau final et poules","Tout sauf E et F"],
   ["Formats matchs de classement","Tout sauf E et F"],
   ["Durée maximum","3 jours"]],
  balles:[["Balles neuves","3 par piste + 3 par match dès les demi-finales"],
   ["En classement","Obligatoire pour les perdants des demi-finales"]],
  orga:[["Juge-arbitre","JAP1 minimum, non-joueur, désigné et payé par le club"],
   ["Pistes minimum","1 de même nature"],["Hauteur minimale","6 m"],
   ["Coaching","Oui, 2 coachs max par paire, déclarés au JA avant le 1er match"],
   ["Salle de repos","Libre"],["Vestiaires","Obligatoires, hommes et femmes séparés (sauf règle de ligue)"]],
  admin:[["Délai d'homologation","2 semaines"],["Droits d'homologation","42 €"],
   ["Prize money","Non"],["Résultats dans MOJA","Sous 24 h après la fin"]]},
 {cat:"P250",pts:250,coul:"#e08a2e",
  qui:[["Messieurs","Interdit au top 1 000 inclus"],["Dames","Interdit au top 100 inclus"],
   ["Mixte","Pas de limitation de classement"],["Dames dans un tournoi messieurs","Oui (case à cocher dans ADOC)"],
   ["Paires minimum","Messieurs 12 · Dames 4 · Mixtes 12"],["Entrée des paires","Ordre d'inscription"],
   ["Wild card","Aucune"]],
  formule:[["Formule sportive","Tableau final messieurs et mixtes dès les demi-finales"],
   ["Matchs garantis","3 minimum + tous les matchs de classement en TMC"],
   ["Formats tableau final et poules","Tout sauf E et F · finale en A1, A2, B1 ou B2"],
   ["Formats matchs de classement","Tout sauf E et F"],
   ["Durée maximum","3 jours"]],
  balles:[["Balles neuves","3 par piste + 3 par match dès les demi-finales"],
   ["En classement","Obligatoire pour les perdants des demi-finales"]],
  orga:[["Juge-arbitre","JAP2 minimum, non-joueur, désigné et payé par le club"],
   ["Pistes minimum","2 de même nature"],["Hauteur minimale","6 m"],
   ["Coaching","Oui, 2 coachs max par paire, déclarés au JA avant le 1er match"],
   ["Salle de repos","Libre"],["Vestiaires","Obligatoires, hommes et femmes séparés (sauf règle de ligue)"]],
  admin:[["Délai d'homologation","3 semaines"],["Droits d'homologation","52 €"],
   ["Prize money","Non"],["Résultats dans MOJA","Sous 24 h après la fin"]]},
 {cat:"P500",pts:500,coul:"#d9536a",
  qui:[["Messieurs et dames","Ouvert à tous, sélection au classement (poids de paire)"],
   ["Épreuves","Dames ou messieurs, pas de mixte"],
   ["Dames dans un tournoi messieurs","Oui"],
   ["Paires minimum","Messieurs 16 · Dames 8"],
   ["Entrée des paires","Au classement, inscriptions closes à J-7, 23 h 59"],
   ["Wild card","Aucune"]],
  formule:[["Formule sportive","Dames libre · Messieurs tableau final dès les quarts"],
   ["Matchs garantis","3 minimum, classement complet fortement recommandé"],
   ["Formats tableau final","Tout sauf E et F · demi-finales et finale en A1, A2, B1 ou B2"],
   ["Formats matchs de classement","Tout sauf E et F"],
   ["Durée maximum","3 jours"]],
  balles:[["Balles neuves","3 par match"],
   ["Changement de balles","Non obligatoire, obligatoire pour les perdants dès les quarts"]],
  orga:[["Juge-arbitre","JAP2 minimum, non-joueur, désigné et payé par le club"],
   ["Pistes minimum","2 de même nature"],["Hauteur minimale","7 m (8 à 9 m recommandés)"],
   ["Coaching","Oui, 2 coachs max par paire, déclarés au JA avant le 1er match"],
   ["Salle de repos","Obligatoire, fruits et barres offerts aux joueurs et coachs"],
   ["Vestiaires","Obligatoires, hommes et femmes séparés (sauf règle de ligue)"]],
  admin:[["Délai d'homologation","4 semaines"],["Droits d'homologation","62 €"],
   ["Prize money","0 à 1 000 €, pris en charge par le club"],
   ["Résultats dans MOJA","Sous 24 h après la fin"]]}];
var regCat="P250";
function regRows(rows){
 return rows.map(function(r){
  return "<div class='regrow'><span>"+r[0]+"</span><b>"+r[1]+"</b></div>";}).join("");}
function regCharteHTML(){
 var c=REG_CATS.filter(function(x){return x.cat===regCat;})[0]||REG_CATS[3];
 return "<div class='regtabs' role='tablist' aria-label='Catégorie du tournoi'>"+
  REG_CATS.map(function(x){
   return "<button type='button' role='tab' class='regtab"+(x.cat===regCat?" on":"")+
    "' style='background:"+x.coul+"' data-regcat='"+x.cat+"' aria-selected='"+
    (x.cat===regCat)+"'>"+x.cat+"</button>";}).join("")+"</div>"+
  "<div class='reghead' style='background:"+c.coul+"'><b>"+c.cat+"</b>"+
  "<span>"+c.pts+" pts au vainqueur, à chaque joueur de la paire</span></div>"+
  "<div class='reggrid'><div><h4>Qui peut jouer</h4>"+regRows(c.qui)+
  "<h4>Balles</h4>"+regRows(c.balles)+"</div>"+
  "<div><h4>Formule et matchs</h4>"+regRows(c.formule)+
  "<h4>Organisation</h4>"+regRows(c.orga)+"</div>"+
  "<div><h4>Administratif</h4>"+regRows(c.admin)+"</div></div>"+
  "<p class='regsrc'>Source : Guide de la compétition padel 2027, chapitres I et III (FFT). "+
  "<a href='https://fft-site.cdn.prismic.io/fft-site/tNMM-jlQXVDb9Po1_CHAPITREIIICahierdeschargesdestournois2027.pdf' target='_blank' rel='noopener noreferrer'>Ouvrir le chapitre III officiel (cahiers des charges)</a> · "+
  "<a href='https://fft-site.cdn.prismic.io/fft-site/D00_YbhPgWC-DPTj_CHAPITREI-Re%CC%80glesGe%CC%81ne%CC%81rales-2027.pdf' target='_blank' rel='noopener noreferrer'>Chapitre I (règles générales)</a>. "+
  "Le guide officiel fait foi.</p>";}
/* Barèmes officiels, chapitre II : rangs 1 à 32 et plus,
   colonnes = nombre de paires dans l'épreuve. */
var REG_TRANCHES=["4 à 8","9 à 12","13 à 16","17 à 20","21 à 24","25 à 28","29 à 32 et +"];
var REG_BAREMES={
 P25:[[25,25,25,25,25,25,25],[20,20,20,22,22,22,22],[15,16,17,19,19,19,19],
 [9,14,15,17,17,17,17],[6,10,14,15,15,15,15],[4,8,13,13,13,13,14],
 [2,7,12,12,12,12,13],[1,6,11,11,11,11,12],[null,4,8,9,9,8,10],
 [null,3,7,8,8,7,9],[null,2,6,7,7,6,8],[null,1,5,6,6,5,7],
 [null,null,4,5,5,4,6],[null,null,3,4,5,4,5],[null,null,2,3,5,4,4],
 [null,null,1,2,5,4,3],[null,null,null,1,4,3,2],[null,null,null,1,4,3,2],
 [null,null,null,1,3,3,2],[null,null,null,1,3,3,2],[null,null,null,null,2,2,2],
 [null,null,null,null,2,2,2],[null,null,null,null,1,2,2],[null,null,null,null,1,2,1],
 [null,null,null,null,null,1,1],[null,null,null,null,null,1,1],
 [null,null,null,null,null,1,1],[null,null,null,null,null,1,1],
 [null,null,null,null,null,null,1],[null,null,null,null,null,null,1],
 [null,null,null,null,null,null,1],[null,null,null,null,null,null,1]],
 P50:[[50,50,50,50,50,50,50],[40,40,40,43,43,43,43],[30,33,35,38,38,38,38],
 [20,28,30,35,35,35,35],[13,20,25,30,30,30,30],[5,15,23,28,28,28,29],
 [3,10,20,25,25,25,28],[1,5,15,23,23,23,27],[null,3,13,18,19,19,23],
 [null,2,11,15,18,18,22],[null,1,9,13,17,17,21],[null,1,8,12,16,16,20],
 [null,null,5,10,15,15,19],[null,null,3,9,14,14,18],[null,null,2,8,13,13,17],
 [null,null,1,6,12,12,16],[null,null,null,5,10,10,14],[null,null,null,3,9,9,13],
 [null,null,null,2,8,8,13],[null,null,null,1,6,7,12],[null,null,null,null,5,6,12],
 [null,null,null,null,3,5,11],[null,null,null,null,2,4,11],[null,null,null,null,1,3,10],
 [null,null,null,null,null,2,9],[null,null,null,null,null,2,8],
 [null,null,null,null,null,1,7],[null,null,null,null,null,1,6],
 [null,null,null,null,null,null,5],[null,null,null,null,null,null,4],
 [null,null,null,null,null,null,3],[null,null,null,null,null,null,2]],
 P100:[[100,100,100,100,100,100,100],[80,80,80,85,85,85,85],[60,65,70,75,75,75,75],
 [40,55,60,70,70,70,70],[25,40,50,60,60,60,60],[10,30,45,55,55,55,58],
 [5,20,40,50,50,50,56],[1,10,30,45,45,45,54],[null,5,25,35,38,38,45],
 [null,3,21,30,36,36,43],[null,2,18,25,34,34,41],[null,1,15,23,32,32,39],
 [null,null,10,20,30,30,37],[null,null,5,18,28,28,35],[null,null,3,15,26,26,33],
 [null,null,1,12,24,24,31],[null,null,null,10,20,20,27],[null,null,null,5,18,18,26],
 [null,null,null,3,15,16,25],[null,null,null,1,12,14,24],[null,null,null,null,10,12,23],
 [null,null,null,null,5,10,22],[null,null,null,null,3,8,21],[null,null,null,null,1,6,20],
 [null,null,null,null,null,4,17],[null,null,null,null,null,3,15],
 [null,null,null,null,null,2,13],[null,null,null,null,null,1,11],
 [null,null,null,null,null,null,9],[null,null,null,null,null,null,7],
 [null,null,null,null,null,null,5],[null,null,null,null,null,null,3]],
 P250:[[250,250,250,250,250,250,250],[200,200,200,213,213,213,213],[150,165,175,188,188,188,188],
 [100,140,150,175,175,175,175],[63,100,125,150,150,150,150],[25,75,115,138,138,138,145],
 [13,50,100,125,125,125,140],[3,25,75,113,113,113,135],[null,13,63,88,95,95,113],
 [null,8,53,75,90,90,108],[null,5,45,63,85,85,103],[null,3,38,58,80,80,98],
 [null,null,25,50,75,75,93],[null,null,13,45,70,70,88],[null,null,8,38,65,65,83],
 [null,null,3,30,60,60,78],[null,null,null,25,50,50,68],[null,null,null,13,45,45,65],
 [null,null,null,8,38,40,63],[null,null,null,3,30,35,60],[null,null,null,null,25,30,58],
 [null,null,null,null,13,25,55],[null,null,null,null,8,20,53],[null,null,null,null,3,15,50],
 [null,null,null,null,null,10,43],[null,null,null,null,null,8,38],
 [null,null,null,null,null,5,33],[null,null,null,null,null,3,28],
 [null,null,null,null,null,null,23],[null,null,null,null,null,null,18],
 [null,null,null,null,null,null,13],[null,null,null,null,null,null,8]]};
var REG_BAREME_P500={
 Messieurs:[500,425,375,350,300,290,280,270,225,215,205,195,185,175,165,155,
  135,130,125,120,115,110,105,100,85,75,65,55,45,35,25,15],
 Dames:[500,425,375,350,300,275,250,225,190,180,170,160,150,140,130,120,
  100,90,80,70,60,50,40,30,20]};
function regBaremeTable(cat){
 if(cat==="P500"){
  var rows=REG_BAREME_P500.Messieurs.map(function(v,i){
   var d=REG_BAREME_P500.Dames[i];
   return "<tr><td>"+(i===31?"32 et plus":(i+1)+"<sup>e</sup>")+"</td><td>"+v+"</td><td>"+
    (d===undefined?"20 (25<sup>e</sup> et plus)":d)+"</td></tr>";}).join("");
  return "<div class='bareme-wrap'><table class='bareme'><thead><tr><th>Rang final</th>"+
   "<th>P500 Messieurs</th><th>P500 Dames</th></tr></thead><tbody>"+rows+"</tbody></table></div>"+
   "<p class='mut small'>À partir du P500, le barème est le même quel que soit le nombre de paires. "+
   "Points à chaque joueur de la paire.</p>";}
 var rows=REG_BAREMES[cat].map(function(r,i){
  return "<tr><td>"+(i===31?"32 et plus":(i+1)+"<sup>e</sup>")+"</td>"+
   r.map(function(v){return "<td>"+(v===null?"—":v)+"</td>";}).join("")+"</tr>";}).join("");
 return "<div class='bareme-wrap'><table class='bareme'><thead><tr><th>Rang final</th>"+
  REG_TRANCHES.map(function(t){return "<th>"+t+" paires</th>";}).join("")+
  "</tr></thead><tbody>"+rows+"</tbody></table></div>"+
  "<p class='mut small'>Du P25 au P250, les points des rangs suivants dépendent du nombre de paires. "+
  "Points à chaque joueur de la paire. Sans matchs de classement pour départager, les paires partagent "+
  "le rang le moins favorable et les mêmes points.</p>";}
var regBaremeCat="P250";
var REG_CHAPITRES=["La piste","Le filet","Les balles","Les raquettes",
 "Position des joueurs","L'échauffement et le ré-échauffement",
 "Décompte du point","Service et relance","Situations de jeu"];
var REG_QA=[
 ["La piste","Quelles sont les dimensions d'une piste ?","Un rectangle de 10 m de large sur 20 m de long, mesures intérieures, séparé en deux par le filet.",1],
 ["Le filet","Quelle est la hauteur du filet ?","0,88 m au centre, 0,92 m aux extrémités.",14],
 ["Le filet","Peut-on toucher le filet pendant le point ?","Non : toucher le filet, avec le corps ou la raquette, balle en jeu, fait perdre le point.",17],
 ["Les balles","Combien de balles neuves par match ?","Selon la catégorie : 3 par piste du P25 au P250, plus 3 par match dès les demi-finales en P100 et P250 ; 3 par match en P500. Voir la charte ci-dessus.",null],
 ["Les raquettes","La raquette doit-elle avoir un cordon ?","Oui : le cordon de sécurité, passé au poignet, est obligatoire pendant le jeu.",null],
 ["Position des joueurs","Où se placent le partenaire du serveur et les relanceurs ?","Librement, de leur côté du filet. Seul le serveur a une position imposée, derrière la ligne de service.",52],
 ["L'échauffement et le ré-échauffement","Combien de temps d'échauffement avant le match ?","En général 5 minutes sur la piste, annoncées par le juge-arbitre. Padel+ le décompte automatiquement au lancement du match.",null],
 ["Décompte du point","Comment compte-t-on les points d'un jeu ?","Comme au tennis : 15, 30, 40, jeu. À 40 partout, avantage ou point décisif selon le format du match.",null],
 ["Service et relance","Comment sert-on ?","À la cuillère : la balle rebondit au sol derrière la ligne de service, puis est frappée à hauteur de ceinture ou en dessous, en diagonale dans le carré adverse. Deux essais par point.",107],
 ["Service et relance","Le service touche le filet et tombe dans le bon carré ?","C'est un let : le service est à rejouer, sans perdre l'essai.",120],
 ["Service et relance","Après le rebond dans le bon carré, le service touche la vitre ?","Le point continue : le relanceur peut jouer la balle après la vitre.",118],
 ["Service et relance","Après le rebond dans le bon carré, le service touche le grillage ?","Faute de service : le grillage ne doit pas être touché sur un service.",117],
 ["Service et relance","Le relanceur peut-il jouer le service de volée ?","Non : il doit laisser rebondir le service dans son carré. Jouer de volée donne le point au serveur.",null],
 ["Situations de jeu","La balle doit-elle toujours toucher le sol adverse en premier ?","Oui : une balle qui touche directement une vitre ou un grillage adverse, sans rebond au sol, fait perdre le point.",184],
 ["Situations de jeu","Après un rebond au sol, la balle touche une vitre de mon camp ?","Le point continue : vous pouvez la renvoyer avant son deuxième rebond au sol.",null],
 ["Situations de jeu","Peut-on sortir de la piste pour jouer une balle ?","Seulement sur les pistes prévues pour, avec des ouvertures des deux côtés et un espace dégagé dehors.",null],
 ["Situations de jeu","Combien de coachs par paire ?","Deux maximum, déclarés au juge-arbitre avant le premier match de la paire. Ils conseillent à tour de rôle, jamais en même temps, pendant les temps de repos.",null],
 ["Situations de jeu","Un joueur fait forfait : que devient la paire ?","Le padel se joue en double : le forfait d'un joueur entraîne le forfait de la paire.",null],
 ["Situations de jeu","Combien de matchs garantis par paire ?","Le cahier des charges impose de proposer au minimum 3 matchs par paire, et tous les matchs de classement pour un rang distinct à chaque paire en TMC.",null],
 ["Situations de jeu","Quand saisir les résultats dans MOJA ?","Dans les 24 heures suivant la fin du tournoi, par le juge-arbitre.",null],
 ["Situations de jeu","Wild card en P25, P50, P100, P250, P500 ?","Aucune. Une seule wild card existe en P1000, pour le tableau final.",null],
 ["Situations de jeu","Une dame peut-elle jouer un tournoi messieurs ?","Oui, si le club coche la case prévue dans l'homologation sur ADOC. Son classement dames est converti par la grille d'équivalence.",null]];
var regChapitre="";
function regQAHTML(q){
 q=(q||"").trim().toLowerCase();
 var list=REG_QA.filter(function(x){
  if(regChapitre&&x[0]!==regChapitre)return false;
  if(!q)return true;
  if(/^\d+$/.test(q))return x[3]===+q;
  return (x[0]+" "+x[1]+" "+x[2]).toLowerCase().indexOf(q)>=0;});
 if(!list.length)return "<p class='mut'>Aucune réponse pour « "+
  q.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+" ». "+
  "Essayez un mot simple : service, vitre, grillage, let, retard… ou un numéro de question.</p>";
 return list.map(function(x){
  return "<details class='qa'><summary style='cursor:pointer;font-weight:800;color:var(--ink)'>"+
   x[1]+(x[3]?" <span class='mut small'>(question "+x[3]+")</span>":"")+
   "</summary><p style='margin-top:6px'>"+x[2]+"</p></details>";}).join("");}
function renderReglement(){
 var zone=document.getElementById("reglementZone");if(!zone)return;
 var limites=[["P25",30000,3000],["P50",10000,1000],["P100",5000,500],["P250",1000,100]];
 zone.innerHTML=
  "<details class='fold' open><summary>La charte complète par catégorie</summary>"+
  "<div class='foldbody'>"+regCharteHTML()+"</div></details>"+
  "<details class='fold'><summary>Bon à savoir</summary><div class='foldbody'>"+
  "<ul style='line-height:1.75;margin:4px 0;padding-left:20px'>"+
  "<li><b>Moins de paires que le minimum :</b> le tournoi passe dans la catégorie qui correspond au nombre réel de paires. Moins de 4 paires : pas d'homologation.</li>"+
  "<li><b>Wild cards :</b> aucune du P25 au P500. En P1000, une seule, pour le tableau final : demande à J-5, 23 h 59, décision du comité à J-4 avant midi, placée selon son poids de paire.</li>"+
  "<li><b>Forfait avant le tirage, sans liste d'attente :</b> le juge-arbitre peut compléter les poules ou les qualifications jusqu'à une heure avant le début, à condition que la paire ajoutée figure au dernier rang.</li>"+
  "<li><b>Au-dessus du P500 :</b> homologation 6 semaines avant en P1000, 8 semaines en P2000 et P3000.</li>"+
  "<li><b>Tournois jeunes hors TNJ :</b> homologation gratuite.</li></ul>"+
  "<p class='regsrc'>Source : Guide de la compétition padel 2027, chapitres I et III (FFT). Le guide officiel fait foi.</p>"+
  "</div></details>"+
  "<details class='fold'><summary>Limites de classement — guide 2027, lecture seule</summary><div class='foldbody'>"+
  "<p class='mut' style='line-height:1.6'>Un joueur classé dans le top indiqué, borne incluse, ne peut pas jouer la catégorie. "+
  "Le guide officiel fait foi.</p>"+
  limites.map(function(l){
   return "<div class='grid g2' style='margin-top:10px'>"+
    "<div><label class='f' for='lim-"+l[0]+"-M'>"+l[0]+" messieurs — interdit au top</label>"+
    "<input type='number' readonly id='lim-"+l[0]+"-M' value='"+l[1]+"'></div>"+
    "<div><label class='f' for='lim-"+l[0]+"-D'>"+l[0]+" dames — interdit au top</label>"+
    "<input type='number' readonly id='lim-"+l[0]+"-D' value='"+l[2]+"'></div></div>";}).join("")+
  "<p class='mut small' style='margin-top:12px'>P500 et au-dessus : pas de limitation, sélection au poids de paire. "+
  "En mixte, mêmes limites qu'en messieurs et dames jusqu'au P100, pas de limitation en P250 mixte.</p>"+
  "</div></details>"+
  "<details class='fold'><summary>Barèmes des points (guide 2027)</summary><div class='foldbody'>"+
  "<div class='regtabs' role='tablist' aria-label='Catégorie du barème'>"+
  REG_CATS.map(function(x){
   return "<button type='button' role='tab' class='regtab"+(x.cat===regBaremeCat?" on":"")+
    "' style='background:"+x.coul+"' data-regbareme='"+x.cat+"' aria-selected='"+
    (x.cat===regBaremeCat)+"'>"+x.cat+"</button>";}).join("")+"</div>"+
  "<div id='regBaremeZone'>"+regBaremeTable(regBaremeCat)+"</div>"+
  "<p class='regsrc'>Source : Guide de la compétition padel 2027, chapitre II (FFT). "+
  "<a href='https://fft-site.cdn.prismic.io/fft-site/baIHcIo_vpLvATka_CHAPITREII-ClassementsBare%CC%80mes%26Assimilations2027-OKV2.pdf' target='_blank' rel='noopener noreferrer'>Ouvrir le chapitre II officiel</a>.</p>"+
  "</div></details>"+
  "<details class='fold'><summary>Questions fréquentes ("+REG_QA.length+")</summary>"+
  "<div class='foldbody'>"+
  "<p class='mut small' style='margin:2px 0 10px'>Les situations les plus fréquentes, en clair. Touchez une question pour déplier la réponse.</p>"+
  "<input type='search' id='regSearch' placeholder='Posez votre question : balle dans la grille, let, retard…' aria-label='Posez votre question sur les règles du padel'>"+
  "<div style='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px'>"+
  REG_CHAPITRES.map(function(ch){
   return "<button type='button' class='actbtn' data-regchap='"+ch+"' aria-pressed='false'>"+ch+"</button>";}).join("")+
  "</div>"+
  "<p class='mut small'>Tapez un mot ou une situation, ou un numéro de question, ou touchez un chapitre.</p>"+
  "<div id='regQaZone' style='margin-top:8px'>"+regQAHTML("")+"</div>"+
  "<p class='regsrc'>Les situations les plus fréquentes, en clair, reformulées. Le document complet de la FFT, "+
  "« Les règles du Padel en 255 notions » (2025), fait foi : "+
  "<a href='https://fft-monespacearbitrage-national.cdn.prismic.io/fft-monespacearbitrage-national/aLlNc2GNHVfTOpLL_255notionsduPadel2025.pdf' target='_blank' rel='noopener noreferrer'>ouvrir le PDF officiel FFT</a>. "+
  "Le texte intégral n'est pas recopié dans Padel+ : la FFT n'autorise pas sa reproduction sans accord écrit.</p>"+
  "</div></details>"+
  "<details class='fold'><summary>Assimilations · joueuse chez les messieurs, autres classements</summary>"+
  "<div class='foldbody'>"+
  "<h4 style='margin:6px 0'>Une joueuse dans une épreuve messieurs</h4>"+
  "<p class='mut' style='line-height:1.6'>Son classement dames est converti : on ajoute le nombre ci-dessous à son rang. "+
  "Exemple du guide : une joueuse 23<sup>e</sup> française vaut 1 023 chez les messieurs (23 + 1 000).</p>"+
  "<div class='bareme-wrap'><table class='bareme'><thead><tr><th>Classement dames</th><th>Équivalence messieurs</th></tr></thead><tbody>"+
  [["1 à 10","+ 1 000"],["11 à 30","+ 2 000"],["31 à 60","+ 3 000"],["61 à 100","+ 5 000"],
   ["101 à 200","+ 10 000"],["201 à 500","+ 15 000"],["501 à 1 000","+ 25 000"],
   ["1 001 à 2 000","+ 35 000"],["2 001 à 3 000","+ 45 000"],["3 001 à 5 000","+ 55 000"],
   ["5 001 à 10 000","+ 70 000"],["10 001 à 15 000","+ 90 000"],
   ["Au-delà de 15 001 et non classée","Non classée chez les messieurs"]].map(function(r){
    return "<tr><td>"+r[0]+"</td><td>"+r[1]+"</td></tr>";}).join("")+
  "</tbody></table></div>"+
  "<p class='mut small'>En mixte, pas d'équivalence : le poids de la paire est le rang dames de la joueuse + le rang messieurs du joueur.</p>"+
  "<h4 style='margin:18px 0 6px'>Autres assimilations</h4>"+
  "<ul style='line-height:1.75;margin:4px 0;padding-left:20px'>"+
  "<li><b>Automatique, sans démarche :</b> joueur classé 15 ou mieux au tennis au cours des vingt dernières années, ou ayant été top 15 000 messieurs / top 1 000 dames au padel depuis octobre 2018. Attribuée à l'inscription du premier tournoi.</li>"+
  "<li><b>Sur demande à la FFT (padel@fft.fr) :</b> joueurs étrangers classés FIP ou A1 Padel, sélectionnés en équipe nationale, ou au classement significatif dans leur pays.</li>"+
  "<li><b>Non classé :</b> rang du dernier classé + ex-æquo + 1, indiqué directement dans MOJA.</li></ul>"+
  "<p class='regsrc'>Source : Guide de la compétition padel 2027, chapitre II (FFT).</p>"+
  "</div></details>"+
  "<details class='fold'><summary>Pyramide des classements FFT · décembre 2026</summary>"+
  "<div class='foldbody'>"+
  "<p class='mut' style='line-height:1.6'>Le classement de décembre 2026 est sorti le mardi 1<sup>er</sup> décembre 2026. "+
  "Il est individuel, de 1 à N, publié le premier mardi de chaque mois, et retient les 12 meilleurs résultats des 12 derniers mois. "+
  "Le poids d'une paire est la somme des deux classements : plus il est faible, plus la paire est forte.</p>"+
  "<div class='pyr'>"+
  REG_CATS.map(function(c,i){
   var lim=["top 30 000 M · top 3 000 D interdits","top 10 000 M · top 1 000 D interdits",
    "top 5 000 M · top 500 D interdits","top 1 000 M · top 100 D interdits",
    "ouvert à tous, au poids de paire"][i];
   return "<div style='background:"+c.coul+";margin:0 "+(i*4)+"%'><span>"+c.cat+"</span><span>"+lim+"</span></div>";}).join("")+
  "</div>"+
  "<p class='mut small' style='margin-top:12px'>La pyramide des limites par catégorie, du plus ouvert au plus relevé. "+
  "Votre rang exact et celui de vos joueurs sont sur Ten'Up.</p>"+
  "</div></details>";
 var search=document.getElementById("regSearch");
 if(search)search.addEventListener("input",function(){
  document.getElementById("regQaZone").innerHTML=regQAHTML(search.value);});
}
document.addEventListener("click",function(e){
 var t=e.target.closest("[data-regcat]");
 if(t){regCat=t.getAttribute("data-regcat");renderReglement();return;}
 var ch=e.target.closest("[data-regchap]");
 if(ch){var nom=ch.getAttribute("data-regchap");
  regChapitre=(regChapitre===nom)?"":nom;
  document.querySelectorAll("[data-regchap]").forEach(function(x){
   var on=x.getAttribute("data-regchap")===regChapitre;
   x.setAttribute("aria-pressed",on);
   x.style.background=on?"#0a2540":"";x.style.color=on?"#ffffff":"";});
  var zq=document.getElementById("regQaZone");
  var sr=document.getElementById("regSearch");
  if(zq)zq.innerHTML=regQAHTML(sr?sr.value:"");
  return;}
 var b=e.target.closest("[data-regbareme]");
 if(b){regBaremeCat=b.getAttribute("data-regbareme");
  document.querySelectorAll("[data-regbareme]").forEach(function(x){
   var on=x.getAttribute("data-regbareme")===regBaremeCat;
   x.classList.toggle("on",on);x.setAttribute("aria-selected",on);});
  var z=document.getElementById("regBaremeZone");
  if(z)z.innerHTML=regBaremeTable(regBaremeCat);}});

/* ================= Aide formule =================
   Les formules simples proposées pour le nombre d'équipes,
   triées avec le moins de matchs d'abord. Calculs exacts :
   matchs de poules + tableau final avec classement complet,
   fin estimée avec 8 % de marge. Un clic applique la formule
   dans Nouveau tournoi. */
function aideTmcMatchs(n){
 if(n<2)return 0;
 var B=1;while(B<n)B*=2;
 var total=n-1;
 /* Groupes de perdants à classer : premier tour, puis
    quarts, demies… chaque groupe joue son classement complet. */
 var groupes=[n-B/2],taille=B/4;
 while(taille>=2){groupes.push(taille);taille=taille/2;}
 groupes.forEach(function(g){if(g>=2)total+=aideTmcMatchs(g);});
 return total;}
function aideMinTableau(n){
 if(n<2)return 0;
 var B=1;while(B<n)B*=2;
 var g=Math.max(n-B/2,2);
 return 1+Math.ceil(Math.log2(g));}
function aideFormules(n){
 var out=[];
 (tetesPour(n)[0]||[]).forEach(function(ts){
  var enPoules=n-ts;
  poulesPour(enPoules).forEach(function(f){
   var sizes=f[0].indexOf("x")>0
    ?Array(+f[0].split("x")[0]).fill(+f[0].split("x")[1])
    :f[0].split("+").map(Number);
   var matchsPoules=sizes.reduce(function(a,s){return a+s*(s-1)/2;},0);
   [1,2].forEach(function(q){
    if(q>=Math.min.apply(null,sizes)&&sizes.length>1&&q>1)return;
    var tableau=ts+sizes.length*q;
    if(tableau<4)return;
    var total=matchsPoules+aideTmcMatchs(tableau);
    var minPoule=Math.min.apply(null,sizes)-1;
    var minEquipe=Math.min(minPoule+aideMinTableau(tableau),aideMinTableau(tableau));
    if(q<Math.min.apply(null,sizes))minEquipe=Math.min(minEquipe,minPoule);
    out.push({ts:ts,poule:f[0],pouleLabel:f[1],q:q,tableau:tableau,
     matchsPoules:matchsPoules,total:total,minEquipe:minEquipe,direct:false});});});
  var totalD=aideTmcMatchs(n);
  out.push({ts:ts,poule:"direct",pouleLabel:"Tableau final",q:0,tableau:n,
   matchsPoules:0,total:totalD,minEquipe:aideMinTableau(n),direct:true});});
 var seen={},uniq=[];
 out.forEach(function(f){
  /* Même formule, même total, même tableau : une seule ligne.
     Le tableau final ne dépend pas des têtes de série. */
  var k=f.direct?"direct|"+f.total+"|"+f.tableau
   :f.ts+"|"+f.poule+"|"+f.q+"|"+f.total+"|"+f.tableau;
  if(!seen[k]){seen[k]=1;uniq.push(f);}});
 return uniq.sort(function(a,b){
  return a.total-b.total||b.minEquipe-a.minEquipe;});}
function aideHeure(mins){
 mins=Math.round(mins);
 var j=Math.floor(mins/1440),m=mins%1440;
 var h=Math.floor(m/60),mm=m%60;
 return h+" h "+(mm<10?"0":"")+mm+(j?" (lendemain)":"");}
function renderAideFormule(zoneId,prefix){
 var zone=document.getElementById(zoneId);if(!zone)return;
 if(!zone.getAttribute("data-aide-ready")){
  zone.setAttribute("data-aide-ready","1");
  var equipesDef=segValue("segEquipes")||"20";
  var pistesDef=segValue("segTerrains")||"4";
  var debutDef=(document.getElementById("heureDebut")||{}).value||"09:00";
  zone.innerHTML=
   "<div class='grid g3'>"+
   "<div><label class='f' for='"+prefix+"Equipes'>Équipes</label>"+
   selectHTML(prefix+"Equipes",OPT_EQUIPES,equipesDef,"Nombre d'équipes")+"</div>"+
   "<div><label class='f' for='"+prefix+"Pistes'>Pistes</label>"+
   selectHTML(prefix+"Pistes",OPT_TERRAINS,pistesDef,"Nombre de terrains")+"</div>"+
   "<div><label class='f' for='"+prefix+"Duree'>Durée d'un match (min)</label>"+
   "<input type='number' min='15' max='120' step='5' id='"+prefix+"Duree' value='45'></div>"+
   "<div><label class='f' for='"+prefix+"Debut'>Début</label>"+
   "<input type='time' id='"+prefix+"Debut' value='"+debutDef+"'></div>"+
   "<div><label class='f' for='"+prefix+"FinMax'>Fin au plus tard (facultatif)</label>"+
   "<input type='time' id='"+prefix+"FinMax' value=''></div>"+
   "<div><label class='f' for='"+prefix+"Min'>Matchs minimum par équipe</label>"+
   "<input type='number' min='1' max='6' step='1' id='"+prefix+"Min' value='3'></div>"+
   "<div><label class='f' for='"+prefix+"Type'>Type de formule</label>"+
   selectHTML(prefix+"Type",[["toutes","Toutes"],["poules","Poules + tableau final"],
    ["direct","Tableau final"]],"toutes","Type de formule")+"</div>"+
   "<div><label class='f' for='"+prefix+"Tableau'>Équipes dans le tableau final (facultatif)</label>"+
   "<input type='number' min='4' max='32' step='1' id='"+prefix+"Tableau' placeholder='ex. 8, 12, 16…'></div>"+
   "</div><div id='"+prefix+"Resultat' style='margin-top:16px'></div>"+
   "<p class='mut small' style='margin-top:12px'>Matchs comptés exactement : poules + tableau final avec classement complet. "+
   "Fin estimée : matchs × durée ÷ terrains, plus 8 % de marge. Touchez une formule pour l'appliquer dans Nouveau tournoi.</p>";
  ["Equipes","Pistes","Duree","Debut","FinMax","Min","Type","Tableau"].forEach(function(k){
   var el=document.getElementById(prefix+k);
   if(el){el.addEventListener("input",function(){aideMaj(prefix);});
    el.addEventListener("change",function(){aideMaj(prefix);saveState();});}});}
 aideMaj(prefix);}
function aideMaj(prefix){
 var res=document.getElementById(prefix+"Resultat");if(!res)return;
 var val=function(k){var el=document.getElementById(prefix+k);return el?el.value:"";};
 var n=+val("Equipes")||20,pistes=+val("Pistes")||4,duree=+val("Duree")||45;
 var debut=val("Debut")||"09:00",finMax=val("FinMax");
 var minEq=+val("Min")||3,type=val("Type")||"toutes",tabVoulu=+val("Tableau")||0;
 var debutMin=(+debut.split(":")[0])*60+(+debut.split(":")[1]||0);
 var finMaxMin=finMax?(+finMax.split(":")[0])*60+(+finMax.split(":")[1]||0):null;
 var list=aideFormules(n).filter(function(f){
  if(f.minEquipe<minEq)return false;
  if(type==="poules"&&f.direct)return false;
  if(type==="direct"&&!f.direct)return false;
  if(tabVoulu&&f.tableau!==tabVoulu)return false;
  f.finMin=debutMin+f.total*duree/pistes*1.08;
  if(finMaxMin!==null&&f.finMin>finMaxMin)return false;
  return true;});
 if(!list.length){
  res.innerHTML="<p class='mut'>Aucune formule ne tient dans ces limites. "+
   "Essayez plus de terrains, un début plus tôt, ou moins de matchs minimum par équipe.</p>";
  return;}
 res.innerHTML="<div class='bareme-wrap'><table class='bareme aide-table'>"+
  "<thead><tr><th style='text-align:left'>Formule</th><th>Matchs</th>"+
  "<th>Matchs min. par équipe</th><th>Fin estimée</th><th></th></tr></thead><tbody>"+
  list.slice(0,12).map(function(f,i){
   var titre=f.direct
    ?"Tableau final de "+n+" équipes"
    :f.pouleLabel+" · "+f.ts+" têtes de série · "+f.q+
     " qualifié"+(f.q>1?"s":"")+" par poule";
   var sous=f.direct
    ?"Classement complet."
    :f.tableau+" équipes au tableau · "+f.matchsPoules+
     " matchs de poules + "+(f.total-f.matchsPoules)+
     " matchs de tableau.";
   return "<tr"+(i===0?" style='background:#e6f7f1'":"")+">"+
    "<td style='text-align:left'><b>"+titre+"</b><br><span class='mut small'>"+sous+"</span></td>"+
    "<td><b>"+f.total+"</b></td><td>"+f.minEquipe+"</td>"+
    "<td><b>"+aideHeure(f.finMin)+"</b></td>"+
    "<td><button type='button' class='actbtn' data-aide-apply='"+prefix+
    "' data-n='"+n+"' data-ts='"+f.ts+"' data-poule='"+f.poule+"' data-q='"+f.q+
    "' data-pistes='"+pistes+"' data-debut='"+debut+
    "' aria-label='Appliquer cette formule dans Nouveau tournoi'>Appliquer</button></td></tr>";}).join("")+
  "</tbody></table></div>"+
  (list.length>12?"<p class='mut small'>"+list.length+" formules possibles, les 12 avec le moins de matchs sont affichées.</p>":"");}
/* Bouton de Nouveau tournoi : Aide formule s'ouvre déjà
   réglée sur le tournoi en train d'être créé, pas sur des
   valeurs par défaut à ressaisir. */
document.addEventListener("click",function(e){
 var ouvrir=e.target.closest("[data-aide-open]");if(!ouvrir)return;
 show("aideformule");
 var equipes=document.getElementById("aideEquipes");
 var pistes=document.getElementById("aidePistes");
 var debut=document.getElementById("aideDebut");
 if(equipes){
  var nbEq=segValue("segEquipes");
  if(nbEq&&!equipes.querySelector(
      "option[value='"+nbEq+"']")){
   var opt=document.createElement("option");
   opt.value=nbEq;opt.textContent=nbEq+" équipes";
   equipes.appendChild(opt);}
  equipes.value=nbEq||equipes.value;}
 if(pistes)pistes.value=segValue("segTerrains")||pistes.value;
 if(debut)debut.value=(document.getElementById("heureDebut")||{}).value||debut.value;
 aideMaj("aide");});
document.addEventListener("click",function(e){
 var b=e.target.closest("[data-aide-apply]");if(!b)return;
 var n=b.getAttribute("data-n"),ts=b.getAttribute("data-ts"),
  poule=b.getAttribute("data-poule"),q=b.getAttribute("data-q"),
  pistes=b.getAttribute("data-pistes"),debut=b.getAttribute("data-debut");
 setSeg("segEquipes",n);
 setSeg("segGrandeFormule",poule==="direct"?"direct":"poules-tableau");
 renderChoixEquipes(n,ts,poule,0);
 if(+q>=1)setSeg("segQualifies",q);
 setSeg("segTerrains",pistes);
 var hd=document.getElementById("heureDebut");if(hd)hd.value=debut;
 updateCreation();
 if(typeof syncCreationAuto==="function")syncCreationAuto(false);
 saveState();show("creation");
 toast("Formule appliquée dans Nouveau tournoi : "+n+" équipes, "+ts+
  " têtes de série. Sauvegardé à l'instant.",5200);});



/* ================= Mes sauvegardes =================
   Sauvegarde instantanée à chaque action, copies locales
   horodatées restaurables, export et import de fichier.
   La copie Supabase part en plus, automatiquement, dès
   que Yann est connecté une fois depuis l'icône. */
function sauvegardesHistorique(){
 try{return JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]");}catch(e){return [];}}

/* ================= Copie Supabase =================
   Connexion une fois depuis l'icône, puis chaque sauvegarde
   locale part en copie. Le mot de passe n'est jamais gardé :
   il sert à la connexion puis le champ est effacé. */
var supaZoneSignature="";
/* Bloc Mes sauvegardes pliable : fermé par défaut, statut
   visible même fermé ; il s'ouvre tout seul en cas d'alerte
   (copie en retard ou copie d'un autre appareil). */
var sauvegardesOuvertes=null;
function supaHeure(ts){
 var d=new Date(ts);
 return d.getHours()+" h "+("0"+d.getMinutes()).slice(-2);}
function supaStatutTexte(st){
 if(!st||!st.branche)return "Copie Supabase non branchée.";
 if(st.conflit)return "La copie Supabase vient d'un autre appareil. Choisissez ci-dessous : rien n'a été remplacé.";
 if(!st.connecte)return "Non connecté : la copie ne part pas encore. Connectez-vous une fois, depuis l'icône de l'écran d'accueil.";
 if(st.retard)return "En retard : la copie attend depuis "+supaHeure(st.depuis||Date.now())+
  ". La sauvegarde sur cet iPad est à jour."+(st.derniereErreur?" ("+st.derniereErreur+")":"");
 if(st.enAttente)return "Copie en attente d'envoi…";
 if(st.dernierEnvoiOk)return "À jour : dernière copie envoyée à "+supaHeure(st.dernierEnvoiOk)+".";
 return "Connecté. La copie partira à votre prochaine action.";}
function majSupaStatut(st){
 var retard=document.getElementById("supaRetard");
 if(retard){
  retard.hidden=!(st&&(st.retard||st.conflit));
  retard.textContent=st&&st.conflit?
   "Copie Supabase d'un autre appareil — choix dans Réglages, Mes sauvegardes":
   "Copie Supabase en retard — sauvegarde iPad OK";}
 var ligne=document.getElementById("supaStatut");
 if(ligne)ligne.textContent=supaStatutTexte(st);
 var resume=document.getElementById("supaStatutResume");
 if(resume){
  resume.textContent=supaStatutTexte(st);
  resume.className="sauv-resume"+(st&&(st.retard||st.conflit)
   ?" alerte":st&&st.connecte?" ok":" attention");}
 if(st&&(st.retard||st.conflit)&&sauvegardesOuvertes===null){
  var corps=document.getElementById("sauvegardesCorps");
  if(corps&&corps.hidden)renderSauvegardes();}
 majSupaZone(st);}
function majSupaZone(st){
 var zone=document.getElementById("supaZone");if(!zone)return;
 if(!window.PadelPlusSupabase){zone.innerHTML="";return;}
 st=st||PadelPlusSupabase.statut();
 var actif=document.activeElement;
 if(actif&&(actif.id==="supaEmail"||actif.id==="supaPassword"))return;
 var signature=[st.connecte,st.email,!!st.conflit,st.enAttente].join("|");
 if(signature===supaZoneSignature&&zone.innerHTML)return;
 supaZoneSignature=signature;
 if(st.conflit){
  zone.innerHTML=
   "<div style='display:flex;flex-wrap:wrap;gap:10px;margin-top:10px'>"+
   "<button type='button' class='btn' id='btnSupaGarderIpad'>Garder cet iPad</button>"+
   "<button type='button' class='btn ghost' id='btnSupaPrendreCopie'>Prendre la copie Supabase</button></div>";
  document.getElementById("btnSupaGarderIpad").addEventListener("click",function(){
   PadelPlusSupabase.resoudreConflit("local").then(function(){
    supaZoneSignature="";majSupaStatut(PadelPlusSupabase.statut());
    toast("Copie de cet iPad gardée : elle part sur Supabase.");});});
  document.getElementById("btnSupaPrendreCopie").addEventListener("click",function(){
   PadelPlusSupabase.resoudreConflit("supabase").then(function(ligne){
    if(ligne&&ligne.payload&&ligne.payload.state)supaAppliquer(ligne);
    supaZoneSignature="";renderSauvegardes();});});
  return;}
 if(!st.connecte){
  zone.innerHTML=
   "<div style='display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;align-items:end'>"+
   "<label class='f' style='display:flex;flex-direction:column;gap:4px'>E-mail<input type='email' id='supaEmail' value='yann.padel@icloud.com' autocomplete='username' style='min-width:260px'></label>"+
   "<label class='f' style='display:flex;flex-direction:column;gap:4px'>Mot de passe<input type='password' id='supaPassword' autocomplete='current-password' style='min-width:220px'></label>"+
   "<button type='button' class='btn' id='btnSupaConnecter'>Connecter</button></div>"+
   "<p class='mut small' style='margin-top:8px'>Le mot de passe créé sur Supabase. Il n'est pas gardé dans Padel+.</p>";
  document.getElementById("btnSupaConnecter").addEventListener("click",supaConnecter);
  return;}
 zone.innerHTML=
  "<div style='display:flex;flex-wrap:wrap;gap:10px;margin-top:10px'>"+
  "<button type='button' class='btn' id='btnSupaEnvoyer'>Envoyer maintenant</button>"+
  "<button type='button' class='btn ghost' id='btnSupaRestaurer'>Restaurer la dernière copie</button>"+
  "<button type='button' class='btn ghost' id='btnSupaCopies'>Copies datées Supabase</button>"+
  "<button type='button' class='btn ghost' id='btnSupaDeconnecter'>Déconnecter</button></div>"+
  "<div id='supaCopiesZone'></div>";
 document.getElementById("btnSupaEnvoyer").addEventListener("click",function(){
  var st2=collectState();
  PadelPlusSupabase.apresSauvegardeLocale(
   {v:1,savedAt:new Date().toISOString(),state:st2},JSON.stringify(st2));
  PadelPlusSupabase.synchroniser().then(function(ok){
   supaZoneSignature="";majSupaStatut(PadelPlusSupabase.statut());
   toast(ok?"Copie envoyée sur Supabase.":"Copie pas encore partie : elle attend et repartira toute seule.");});});
 document.getElementById("btnSupaRestaurer").addEventListener("click",function(){
  PadelPlusSupabase.recupererDernier().then(function(ligne){
   if(!ligne||!ligne.payload||!ligne.payload.state){
    toast("Aucune copie sur Supabase pour le moment.");return;}
   var quand=new Date(ligne.client_saved_at||ligne.payload.savedAt);
   confirmerAction({
    titre:"Restaurer la copie Supabase ?",
    texte:"Copie du "+
     quand.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})+
     " à "+fmtTime(quand)+". L'état actuel est gardé : "+
     "« Annuler la dernière restauration » pourra revenir en arrière.",
    oui:"Oui, restaurer cette copie",non:"Non, garder l'état actuel",
    danger:false,
    onOui:function(){
     supaAppliquer(ligne);renderSauvegardes();
     toast("Copie Supabase restaurée.",5200);}});
  }).catch(function(e){toast("Restauration impossible : "+e.message);});});
 document.getElementById("btnSupaCopies").addEventListener("click",supaListerCopies);
 document.getElementById("btnSupaDeconnecter").addEventListener("click",function(){
  function deconnecter(){
   PadelPlusSupabase.deconnecter();
   supaZoneSignature="";majSupaStatut(PadelPlusSupabase.statut());
   toast("Déconnecté de Supabase. La sauvegarde sur cet iPad continue.");}
  if(PadelPlusSupabase.statut().enAttente){
   confirmerAction({
    titre:"Déconnecter Supabase ?",
    texte:"Une copie attend encore de partir sur Supabase. "+
     "Elle repartira à la prochaine connexion.",
    oui:"Oui, déconnecter",non:"Non, rester connecté",
    danger:false,onOui:deconnecter});
   return;}
  deconnecter();});}
function supaConnecter(){
 var emailEl=document.getElementById("supaEmail");
 var passEl=document.getElementById("supaPassword");
 var email=emailEl?emailEl.value:"",pass=passEl?passEl.value:"";
 if(passEl)passEl.value="";
 if(!pass){toast("Tapez le mot de passe créé sur Supabase.");return;}
 PadelPlusSupabase.connecter(email,pass).then(function(){
  var st=collectState();
  PadelPlusSupabase.apresSauvegardeLocale(
   {v:1,savedAt:new Date().toISOString(),state:st},JSON.stringify(st));
  supaZoneSignature="";majSupaStatut(PadelPlusSupabase.statut());
  var statut=PadelPlusSupabase.statut();
  toast(statut.conflit?"Connecté. La copie vient d'un autre appareil : choisissez ci-dessous."
   :"Connecté à Supabase : la copie part toute seule à chaque action.",5600);
 }).catch(function(e){
  toast("Connexion refusée : vérifiez l'e-mail et le mot de passe. ("+e.message+")",5600);});}
function snapshotAvantRestauration(){
 if(window.PadelPlusSupabase&&PadelPlusSupabase.statut().connecte){
  var st=collectState();
  PadelPlusSupabase.apresSauvegardeLocale(
   {v:1,savedAt:new Date().toISOString(),state:st},JSON.stringify(st));
  PadelPlusSupabase.forcerCopieDatee().catch(function(){});}}
function supaAppliquer(ligne){
 snapshotAvantRestauration();
 try{localStorage.setItem(AVANT_KEY,
  JSON.stringify({v:1,savedAt:new Date().toISOString(),state:collectState()}));}catch(e){}
 applyState(ligne.payload.state);saveState();}
function supaListerCopies(){
 var zone=document.getElementById("supaCopiesZone");if(!zone)return;
 zone.innerHTML="<p class='mut small' style='margin-top:10px'>Lecture des copies…</p>";
 PadelPlusSupabase.listerCopies().then(function(copies){
  if(!copies||!copies.length){
   zone.innerHTML="<p class='mut small' style='margin-top:10px'>Aucune copie datée pour le moment.</p>";return;}
  zone.innerHTML=copies.map(function(c){
   var d=new Date(c.client_saved_at);
   return "<div class='queue-item'><span><b>"+
    d.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})+
    " à "+fmtTime(d)+"</b></span>"+
    "<button type='button' class='actbtn' data-supa-copie='"+c.emplacement+
    "'>Restaurer cette copie</button></div>";}).join("");
  zone.querySelectorAll("[data-supa-copie]").forEach(function(btn){
   btn.addEventListener("click",function(){
    PadelPlusSupabase.recupererCopie(btn.getAttribute("data-supa-copie"))
     .then(function(ligne){
      if(!ligne||!ligne.payload||!ligne.payload.state){
       toast("Cette copie est introuvable.");return;}
      confirmerAction({
       titre:"Restaurer cette copie datée ?",
       texte:"L'état actuel est gardé : « Annuler la dernière "+
        "restauration » pourra revenir en arrière.",
       oui:"Oui, restaurer cette copie",
       non:"Non, garder l'état actuel",danger:false,
       onOui:function(){
        supaAppliquer(ligne);renderSauvegardes();
        toast("Copie datée restaurée.",5200);}});
     }).catch(function(e){toast("Restauration impossible : "+e.message);});});});
 }).catch(function(e){
  zone.innerHTML="<p class='mut small' style='margin-top:10px'>Copies illisibles : "+e.message+"</p>";});}
function renderSauvegardes(){
 var zone=document.getElementById("sauvegardesZone");if(!zone)return;
 var hist=sauvegardesHistorique().slice().reverse();
 var avant=null;try{avant=localStorage.getItem(AVANT_KEY);}catch(e){}
 var derniere=lastSavedAt?fmtTime(lastSavedAt):"à l'instant";
 var stSupa=window.PadelPlusSupabase
  ?PadelPlusSupabase.statut():null;
 var alerte=!!(stSupa&&(stSupa.retard||stSupa.conflit));
 var ouvert=sauvegardesOuvertes!=null
  ?sauvegardesOuvertes:alerte;
 zone.innerHTML=
  "<div class='card sauv-card' style='margin-bottom:16px'>"+
  "<button type='button' class='sauv-head' id='sauvegardesToggle' "+
  "aria-expanded='"+ouvert+"' aria-controls='sauvegardesCorps'>"+
  "<span class='sauv-titre'>Mes sauvegardes</span>"+
  "<span class='sauv-resume"+(alerte?" alerte"
   :stSupa&&stSupa.connecte?" ok":" attention")+
  "' id='supaStatutResume'>"+supaStatutTexte(stSupa)+"</span>"+
  "<span class='sauv-chev' aria-hidden='true'>"+
  (ouvert?"▴":"▾")+"</span></button>"+
  "<div id='sauvegardesCorps'"+(ouvert?"":" hidden")+">"+
  "<div class='check'><span class='tick'>✓</span><div><b>Sauvegarde instantanée, à chaque action</b>"+
  "<p class='mut small'>Dernière sauvegarde : "+derniere+". Une copie de secours de l'état précédent est gardée aussi.</p></div></div>"+
  "<div class='check'><span class='tick'>✓</span><div><b>Copies locales horodatées</b>"+
  "<p class='mut small'>"+hist.length+" copie"+(hist.length>1?"s":"")+" sur cet appareil, restaurable"+(hist.length>1?"s":"")+" ci-dessous. "+
  "En plus, une copie part automatiquement sur Supabase dès que vous êtes connecté ci-dessous.</p></div></div>"+
  "<div class='check'><span class='tick'>✓</span><div><b>Double copie sur cet appareil</b>"+
  "<p class='mut small'>Copie de secours de l'état précédent, copies datées espacées sur des heures et des jours, "+
  "et un miroir dans un second stockage de l'appareil si le premier est effacé ou abîmé. "+
  "« Annuler » garde les dernières actions même après fermeture.</p></div></div>"+
  "<div class='check'><span class='tick'>✓</span><div><b>Copie Supabase automatique</b>"+
  "<p class='mut small' id='supaStatut'>Vérification…</p><div id='supaZone'></div></div></div>"+
  "<div style='display:flex;flex-wrap:wrap;gap:10px;margin-top:14px'>"+
  "<button type='button' class='btn' id='btnExportSave'>Exporter un fichier de sauvegarde</button>"+
  (navigator.share?"<button type='button' class='btn ghost' id='btnPartagerSave'>Partager la sauvegarde</button>":"")+
  "<button type='button' class='btn ghost' id='btnImportSave'>Restaurer un fichier</button>"+
  "<input type='file' id='fileImportSave' accept='.json,application/json' hidden aria-label='Choisir un fichier de sauvegarde'>"+
  "<button type='button' class='btn ghost' id='btnAnnulerRestauration'"+(avant?"":" disabled")+
  ">Annuler la dernière restauration</button></div>"+
  "<details class='fold' style='margin-top:16px'><summary>Toutes mes copies locales · revenir à une version</summary>"+
  "<div class='foldbody'>"+
  (hist.length?hist.map(function(h,i){
    var d=new Date(h.at);
    return "<div class='queue-item'><span><b>"+
     d.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})+
     " à "+fmtTime(d)+
     "</b></span><button type='button' class='actbtn' data-restaurer-copie='"+i+
     "'>Restaurer cette copie</button></div>";}).join("")
   :"<p class='mut'>Aucune copie pour le moment : elle se crée toute seule à vos prochaines actions.</p>")+
  "<p class='mut small' style='margin-top:10px'>Restaurer remplace l'état actuel par la copie choisie. "+
  "L'état d'avant est gardé : « Annuler la dernière restauration » revient en arrière.</p>"+
  "</div></details>"+
  "<details class='fold'><summary>Conseils pour ne rien perdre</summary><div class='foldbody'>"+
  "<ul style='line-height:1.75;margin:4px 0;padding-left:20px'>"+
  "<li>Exportez un fichier de sauvegarde après chaque tournoi, et gardez-le dans vos fichiers.</li>"+
  "<li>Avant de changer d'appareil, exportez ici, puis restaurez le fichier sur le nouvel appareil.</li>"+
  "<li>Évitez la navigation privée : le navigateur peut effacer les sauvegardes locales.</li>"+
  "<li>En cas de doute, Annuler en haut défait la dernière action, une par une.</li></ul>"+
  "</div></details>"+
  "<details class='fold'><summary>Synchronisation entre appareils</summary><div class='foldbody'>"+
  "<p class='mut' style='line-height:1.6'>Connectez-vous une fois ci-dessus, depuis l'icône de l'écran d'accueil : "+
  "chaque action part ensuite en copie sur Supabase, toute seule. Sans réseau, la copie attend sur l'iPad et repart "+
  "dès que le réseau revient. Si la copie vient d'un autre appareil, Padel+ vous demande avant de remplacer quoi que ce soit.</p>"+
  "</div></details>"+
  "<details class='fold'><summary>Changer d'appareil · récupérer, transférer</summary><div class='foldbody'>"+
  "<p class='mut' style='line-height:1.6'>1. Sur l'ancien appareil : « Exporter un fichier de sauvegarde ». "+
  "2. Envoyez-vous le fichier (e-mail, AirDrop, fichiers). "+
  "3. Sur le nouvel appareil : ouvrez Padel+, Réglages, « Restaurer un fichier », choisissez le fichier. "+
  "Tout repart comme avant : tournois, scores, indemnités et réglages.</p>"+
  "</div></details></div></div>"+
  "";
 var tog=document.getElementById("sauvegardesToggle");
 if(tog)tog.addEventListener("click",function(){
  sauvegardesOuvertes=!(sauvegardesOuvertes!=null
   ?sauvegardesOuvertes:alerte);
  renderSauvegardes();});
 var bx=document.getElementById("btnExportSave");
 if(bx)bx.addEventListener("click",function(){
  var st=collectState(),now=new Date();
  var nom="padelplus-sauvegarde-"+now.getFullYear()+
   String(now.getMonth()+1).padStart(2,"0")+String(now.getDate()).padStart(2,"0")+"-"+
   String(now.getHours()).padStart(2,"0")+String(now.getMinutes()).padStart(2,"0")+
   String(now.getSeconds()).padStart(2,"0")+".json";
  var blob=new Blob([JSON.stringify({v:1,savedAt:now.toISOString(),state:st,
   empreinte:empreinteEtat(JSON.stringify(st))},null,2)],
   {type:"application/json"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=nom;
  document.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},800);
  toast("Fichier de sauvegarde exporté : "+nom);});
 var bp=document.getElementById("btnPartagerSave");
 if(bp)bp.addEventListener("click",function(){
  var st=collectState(),now=new Date();
  var fichier=new File([JSON.stringify({v:1,savedAt:now.toISOString(),state:st,
   empreinte:empreinteEtat(JSON.stringify(st))},null,2)],
   "padelplus-sauvegarde.json",{type:"application/json"});
  if(navigator.canShare&&!navigator.canShare({files:[fichier]})){
   toast("Partage de fichier non possible ici : utilisez Exporter.");return;}
  navigator.share({files:[fichier],title:"Sauvegarde Padel+"})
   .catch(function(){});});
 var bi=document.getElementById("btnImportSave");
 var fi=document.getElementById("fileImportSave");
 if(bi&&fi)bi.addEventListener("click",function(){fi.click();});
 if(fi)fi.addEventListener("change",function(){
  var f=fi.files&&fi.files[0];if(!f)return;
  var lecteur=new FileReader();
  lecteur.onload=function(){
   try{
    var data=JSON.parse(String(lecteur.result||""));
    var st=data&&data.state?data.state:data;
    if(!st||typeof st!=="object"||!st.fields||typeof st.fields!=="object"||
     !st.segs||typeof st.segs!=="object")throw new Error("format");
    if(data.empreinte&&
     data.empreinte!==empreinteEtat(JSON.stringify(st)))
     throw new Error("empreinte");
    var quandFichier=data.savedAt?new Date(data.savedAt):null;
    confirmerAction({
     titre:"Restaurer ce fichier de sauvegarde ?",
     texte:"Fichier"+
      (quandFichier&&!isNaN(quandFichier)?" du "+
       quandFichier.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})+
       " à "+fmtTime(quandFichier):"")+
      ". L'état actuel est gardé : « Annuler la dernière "+
      "restauration » pourra revenir en arrière.",
     oui:"Oui, restaurer ce fichier",
     non:"Non, garder l'état actuel",danger:false,
     onOui:function(){
      snapshotAvantRestauration();
      try{localStorage.setItem(AVANT_KEY,
       JSON.stringify({v:1,savedAt:new Date().toISOString(),state:collectState()}));}catch(e){}
      applyState(st);saveState();renderSauvegardes();
      toast("Sauvegarde restaurée depuis le fichier. « Annuler la dernière restauration » peut revenir en arrière.",5600);}});
   }catch(e){
    toast("Ce fichier n'est pas une sauvegarde Padel+ lisible. Rien n'a été changé.");}
   fi.value="";};
  lecteur.readAsText(f);});
 var ba=document.getElementById("btnAnnulerRestauration");
 if(ba)ba.addEventListener("click",function(){
  var avantTxt=null;try{avantTxt=localStorage.getItem(AVANT_KEY);}catch(e){}
  if(!avantTxt)return;
  try{
   var data=JSON.parse(avantTxt);
   applyState(data.state);saveState();
   try{localStorage.removeItem(AVANT_KEY);}catch(e){}
   renderSauvegardes();
   toast("Restauration annulée : vous êtes revenu à l'état d'avant.",5200);
  }catch(e){toast("Impossible de revenir en arrière.");}});
 zone.querySelectorAll("[data-restaurer-copie]").forEach(function(btn){
  btn.addEventListener("click",function(){
   var hist2=sauvegardesHistorique().slice().reverse();
   var copie=hist2[+btn.getAttribute("data-restaurer-copie")];
   if(!copie)return;
   var quandCopie=new Date(copie.at);
   confirmerAction({
    titre:"Restaurer cette copie ?",
    texte:"Copie du "+
     quandCopie.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})+
     " à "+fmtTime(quandCopie)+". L'état actuel est gardé : "+
     "« Annuler la dernière restauration » pourra revenir en arrière.",
    oui:"Oui, restaurer cette copie",
    non:"Non, garder l'état actuel",danger:false,
    onOui:function(){
     try{
      try{localStorage.setItem(AVANT_KEY,
       JSON.stringify({v:1,savedAt:new Date().toISOString(),state:collectState()}));}catch(e){}
      applyState(JSON.parse(copie.stateStr));saveState();renderSauvegardes();
      toast("Copie restaurée. « Annuler la dernière restauration » peut revenir en arrière.",5600);
     }catch(e){toast("Cette copie n'a pas pu être restaurée. Rien n'a été changé.");}}});});});
 supaZoneSignature="";majSupaStatut(window.PadelPlusSupabase?PadelPlusSupabase.statut():null);
}

/* ================= Mes indemnités et Mes clubs =================
   Fiches des clubs remplies d'après les captures de Yann
   (15 décembre 2026) : adresse, e-mails, responsable,
   téléphone, règle d'indemnité, prix par joueur, prix et
   marque des balles, balles hors bilan ou non. Tout est
   modifiable et sauvegardé à l'instant.
   La fiche d'un tournoi se calcule toute seule selon le
   club : prix fixe par joueur payé, ou moitié des recettes
   après homologation et balles neuves (USC Lésigny).
   Les montants de la liste tournoi par tournoi restent des
   exemples de la maquette, étiquetés comme tels. */
var CLUBS_INDEM=[
 {nom:"Carré Padel",
  adresse:"70 avenue Albert Einstein 77550 MOISSY-CRAMAYEL",
  email:"abernotalexandre@gmail.com",monEmail:"",
  responsable:"Alexandre Abernot",tel:"07 78 78 94 06",
  regle:"fixe",prixJoueur:6,tubePrix:3,marque:"SIUX / Siux Neo",
  horsBilan:true},
 {nom:"Aldea Padel",
  adresse:"Route de Villoison 91100 VILLABÉ",
  email:"contact@aldeapadel.fr",monEmail:"",
  responsable:"Alexandre GARCIA",tel:"06 61 80 97 67",
  regle:"fixe",prixJoueur:7,tubePrix:5,marque:"BABOLAT / Court Padel",
  horsBilan:true},
 {nom:"Tennis Padel Ozoir",
  adresse:"3 allée des cèdres 77330 OZOIR LA FERRIERE",
  email:"p.chollet@fft.fr, guillaumetoullec@gmail.com",monEmail:"",
  responsable:"Benoit PREVOST",tel:"06 50 86 71 18",
  regle:"fixe",prixJoueur:6,tubePrix:5,marque:"HEAD / Padel Pro",
  horsBilan:true},
 {nom:"Coquelicot Padel",
  adresse:"3 allées des coquelicots",
  email:"permat06@gmail.com",monEmail:"",
  responsable:"Coquelicot Padel",tel:"",
  regle:"fixe",prixJoueur:6,tubePrix:5,marque:"WILSON / X3",
  horsBilan:false},
 {nom:"USC Lésigny",
  adresse:"Complexe de l'entre 2 parcs, avenue des hyverneaux 77150 LESIGNY",
  email:"presidentuscl@usclesigny.fr",monEmail:"herveyann77@yahoo.com",
  responsable:"Monsieur Francis GALOCHAT",tel:"01 60 02 19 49",
  regle:"moitie",prixJoueur:"",tubePrix:5,marque:"TECNIFIBRE / Padel Tour",
  horsBilan:false}];
/* Frais communs à tous les clubs : droits d'homologation du
   cahier des charges des tournois FFT 2027, prix du tube par
   défaut. Modifiables dans « Frais communs ». */
var FRAIS_DEFAUT={P25:32,P50:37,P100:42,P250:52,P500:62,
 P1000:62,P2000:62,P3000:62,tubeDefaut:5};
var clubsIndemState={clubs:{},frais:{},
 fiche:{club:"Carré Padel",cat:"P250",tournoiKey:"",
  onglet:"fiche",fraisPadelMatch:81.26,fraisPaiement:0,
  formePaiement:"Virement",signature:"",recuLe:"",apercu:"",
  moi:{nom:"HERVE",prenom:"Yann",
   adresse:"6 allée des chaumes 77150 LÉSIGNY",titre:"JAP2",
   email:"yann.padel@icloud.com",tel:"06 10 21 11 15"}}};
var clubsIndemOuverts={};
function clubIndemNom(nom){
 return nom==="Tennis & Padel Ozoir"?"Tennis Padel Ozoir":nom;}
function clubIndem(nom){
 nom=clubIndemNom(nom);
 var base=CLUBS_INDEM.filter(function(c){return c.nom===nom;})[0]
  ||CLUBS_INDEM[0];
 var c={};Object.keys(base).forEach(function(k){c[k]=base[k];});
 var o=clubsIndemState.clubs[nom]||{};
 Object.keys(o).forEach(function(k){c[k]=o[k];});
 c.nom=base.nom;
 return c;}
function fraisIndem(cat){
 if(!cat)return 0;
 var v=clubsIndemState.frais[cat];
 return typeof v==="number"?v:(FRAIS_DEFAUT[cat]||62);}
function tubeDefautIndem(){
 var v=clubsIndemState.frais.tubeDefaut;
 return typeof v==="number"?v:FRAIS_DEFAUT.tubeDefaut;}
function regleIndemTxt(c){
 if(c.nom==="USC Lésigny")
  return "dans le salaire, sans indemnité — exception par tournoi : moitié des recettes";
 return c.regle==="moitie"
  ?"moitié des recettes, après homologation et balles"
  :fmtEuros(+c.prixJoueur||0)+" / joueur";}
function indEsc(s){
 return String(s==null?"":s).replace(/&/g,"&amp;")
  .replace(/</g,"&lt;").replace(/>/g,"&gt;")
  .replace(/"/g,"&quot;");}
/* Versements des clubs : un club paie parfois une partie
   seulement (ex. 450 € sur 1 200 € dus). Chaque versement est
   enregistré avec son club, son montant et sa date, puis déduit
   tout seul des tournois les plus anciens de ce club.
   L'historique part vide : seuls les versements saisis par
   Yann y figurent. */
var indemnitesState={byKey:{},versements:[]};
/* Les trois états d'une indemnité, dans l'ordre du travail :
   la fiche n'est pas encore envoyée au club, elle est envoyée
   et on attend le paiement, ou l'argent est reçu. Un toucher
   sur le statut le fait avancer d'un cran. */
var IND_STATUTS=[
 {id:"aenvoyer",label:"À envoyer",suivant:"attente",
  action:"marquer la fiche envoyée"},
 {id:"attente",label:"En attente",suivant:"recu",
  action:"marquer l'argent reçu"},
 {id:"partiel",label:"Partiel",suivant:"partiel",
  action:"voir les versements de ce club"},
 {id:"recu",label:"✓ Reçu",suivant:"aenvoyer",
  action:"repasser en À envoyer"}];
function indStatut(id){
 if(id==="annule")return{id:"annule",label:"Annulé",
  suivant:"annule",action:"aucune indemnité"};
 if(id==="salaire")return{id:"salaire",label:"Dans le salaire",
  suivant:"salaire",action:"aucune indemnité, tournoi compris dans le salaire"};
 if(id==="acalculer")return{id:"acalculer",label:"À calculer",
  suivant:"acalculer",action:"saisir ou calculer le montant"};
 return IND_STATUTS.filter(function(s){return s.id===id;})[0]
  ||IND_STATUTS[0];}
/* Aucun montant, aucun statut inventé : sans saisie de Yann,
   l'indemnité est « À calculer » et ne compte dans aucun total. */
function indemnitePour(t){
 /* Tournoi annulé : aucune indemnité, 0 €, jamais « À calculer ».
    Le montant éventuellement saisi avant l'annulation reste
    conservé en mémoire et revient si Yann rétablit le tournoi,
    mais il ne compte nulle part tant que le tournoi est annulé. */
 if(typeof tournoiAnnule==="function"&&tournoiAnnule(t))
  return {montant:0,connu:true,statut:"annule",annule:true};
 /* Lésigny par défaut : compris dans le salaire, sans
    indemnité, 0 €, jamais « À calculer ». Le montant
    éventuellement saisi avant reste conservé et revient
    si Yann coche l'exception pour ce tournoi. */
 if(typeof tournoiDansSalaire==="function"&&tournoiDansSalaire(t))
  return {montant:0,connu:true,statut:"salaire",salaire:true};
 var key=calTournoiKey(t);
 var e=indemnitesState.byKey[key]||{};
 var connu=typeof e.montant==="number"&&isFinite(e.montant);
 var statut;
 if(e.statut==="acalculer"||!connu)statut="acalculer";
 else if(IND_STATUTS.some(function(x){return x.id===e.statut;}))
  statut=e.statut;
 else if(e.paye===true)statut="recu";
 else statut="aenvoyer";
 return {montant:connu?e.montant:null,connu:connu,statut:statut};}
function fmtEuros(n){
 return (+n||0).toLocaleString("fr-FR",{minimumFractionDigits:2,
  maximumFractionDigits:2})+" €";}
function arrondi2(n){return Math.round((+n||0)*100)/100;}
function versementsListe(){
 var v=indemnitesState.versements;
 if(!Array.isArray(v))return [];
 return v.filter(function(x){return x&&x.club&&
  typeof x.montant==="number"&&x.montant>0;})
  .map(function(x){return {id:String(x.id||""),
   club:clubIndemNom(x.club),montant:arrondi2(x.montant),
   date:/^\d{4}-\d{2}-\d{2}$/.test(x.date||"")?x.date:CAL_TODAY};});}
/* Répartition d'un versement : les tournois déjà joués du club,
   du plus ancien au plus récent, sont payés en premier. Ce qui
   dépasse le dû devient une avance sur les prochains tournois.
   Un tournoi marqué « Reçu » à la main est déjà payé : il ne
   reçoit pas de versement. */
var indAllocCache=null;
function allocationIndemnites(){
 var parKey={},parClub={};
 CLUBS_INDEM.forEach(function(c){
  parClub[c.nom]={nom:c.nom,du:0,verse:0,reste:0,avance:0,
   versements:0,nb:0};});
 var liste=CAL_TOURNOIS.slice().sort(function(a,b){
  return a.date<b.date?-1:a.date>b.date?1:
   calTournoiKey(a)<calTournoiKey(b)?-1:1;});
 var dus={};
 liste.forEach(function(t){
  var ind=indemnitePour(t),key=calTournoiKey(t);
  var club=clubIndemNom(t.club);
  var montantNum=ind.connu?ind.montant:0;
  parKey[key]={montant:ind.montant,connu:ind.connu,
   annule:!!ind.annule,salaire:!!ind.salaire,
   statutManuel:ind.statut,
   verse:0,reste:ind.statut==="recu"?0:montantNum,
   statut:ind.statut,club:club};
  if(t.date>CAL_TODAY||ind.statut==="recu"||ind.statut==="annule"||
   ind.statut==="salaire"||!ind.connu)return;
  if(!parClub[club])parClub[club]={nom:club,du:0,verse:0,
   reste:0,avance:0,versements:0,nb:0};
  parClub[club].du=arrondi2(parClub[club].du+montantNum);
  parClub[club].nb++;
  (dus[club]=dus[club]||[]).push(key);});
 versementsListe().forEach(function(v){
  if(!parClub[v.club])parClub[v.club]={nom:v.club,du:0,verse:0,
   reste:0,avance:0,versements:0,nb:0};
  parClub[v.club].versements=
   arrondi2(parClub[v.club].versements+v.montant);});
 Object.keys(parClub).forEach(function(club){
  var c=parClub[club],resteVerser=c.versements;
  (dus[club]||[]).forEach(function(key){
   var a=parKey[key];
   a.verse=arrondi2(Math.min(a.montant||0,resteVerser));
   resteVerser=arrondi2(resteVerser-a.verse);
   a.reste=arrondi2((a.montant||0)-a.verse);
   a.statut=a.reste<=0?"recu":a.verse>0?"partiel":a.statutManuel;
   c.verse=arrondi2(c.verse+a.verse);});
  c.reste=arrondi2(Math.max(0,c.du-c.verse));
  c.avance=arrondi2(Math.max(0,c.versements-c.verse));});
 return {parKey:parKey,parClub:parClub};}
function allocPour(t){
 if(!indAllocCache)indAllocCache=allocationIndemnites();
 return indAllocCache.parKey[calTournoiKey(t)]||
  {montant:null,connu:false,verse:0,reste:0,statut:"acalculer",
   statutManuel:"acalculer",club:clubIndemNom(t.club)};}
var versementForm={club:"USC Lésigny",montant:"",date:CAL_TODAY};
function versementApercuTxt(club,montant){
 var c=(indAllocCache||allocationIndemnites()).parClub[club];
 if(!c)return "";
 var resteApres=arrondi2(c.reste-(+montant||0));
 if(resteApres>0)
  return "Sur "+fmtEuros(c.du)+" dus par "+club+", versé "+
   fmtEuros(arrondi2(c.versements+(+montant||0)))+
   " — il restera dû <b>"+fmtEuros(resteApres)+"</b>.";
 return "Sur "+fmtEuros(c.du)+" dus par "+club+
  ", tout sera payé"+(resteApres<0
   ?" — avance de "+fmtEuros(-resteApres)+
    " sur les prochains tournois":"")+".";}
function versementsBlocHTML(alloc){
 var clubs=Object.keys(alloc.parClub).map(function(k){
  return alloc.parClub[k];}).filter(function(c){
  return c.du>0||c.versements>0;})
  .sort(function(a,b){return b.reste-a.reste;});
 var totalReste=clubs.reduce(function(n,c){return n+c.reste;},0);
 var h="<details class='versebloc' id='verseBloc' "+
  "data-indem-fold='reste-club'"+
  (indemOuverts["reste-club"]?" open":"")+">"+
  "<summary class='versesum'>"+
  "<span class='versesum-titre'>Reste dû par club</span>"+
  "<span class='versesum-total"+(totalReste>0?"":" payee")+"'>"+
  (totalReste>0?"<span>Reste dû</span><b>"+fmtEuros(totalReste)+"</b>"
   :"<b>✓ Tout est payé</b>")+"</span>"+
  "<span class='versesum-chev' aria-hidden='true'>›</span>"+
  "</summary><div class='versebody'>"+
  "<div class='versehead'>"+
  "<button type='button' class='verseadd' data-versement-ajouter>"+
  "+ Ajouter un versement</button></div>";
 if(!clubs.length)
  h+="<p class='mut small' style='margin:4px 0 8px'>Rien n'est dû.</p>";
 h+=clubs.map(function(c){
  var pct=c.du>0?Math.min(100,Math.round(c.versements/c.du*100)):100;
  return "<div class='clubreste'>"+
   "<span class='indlogo'>"+clubLogo(c.nom)+"</span>"+
   "<div><div class='clubreste-nom'>"+indEsc(c.nom)+"</div>"+
   "<div class='clubreste-txt'>Sur <b>"+fmtEuros(c.du)+"</b> dus, "+
   "versé <span class='verse'>"+fmtEuros(c.versements)+"</span>"+
   (c.avance>0?" · avance "+fmtEuros(c.avance):"")+"</div>"+
   "<div class='clubreste-bar' aria-hidden='true'><i style='width:"+
   pct+"%'></i></div></div>"+
   "<div class='clubreste-reste"+(c.reste>0?"":" payee")+"'>"+
   (c.reste>0?"<span>Reste dû</span><b>"+fmtEuros(c.reste)+"</b>"
    :"<span>Reste dû</span><b>✓ Tout est payé</b>")+"</div>"+
   "<button type='button' class='clubreste-btn' "+
   "data-versement-ajouter=\""+indEsc(c.nom)+"\">+ Versement</button>"+
   "</div>";}).join("");
 var hist=versementsListe().slice().sort(function(a,b){
  return a.date>b.date?-1:a.date<b.date?1:0;});
 h+="<details class='versehist'"+(hist.length?" open":"")+">"+
  "<summary>Historique des versements ("+hist.length+")</summary>";
 if(!hist.length)
  h+="<p class='mut small' style='margin:2px 0 8px'>Aucun versement.</p>";
 h+=hist.map(function(v){
  return "<div class='verserow'>"+
   "<input type='date' value='"+v.date+"' data-versement-field='date' "+
   "data-versement-id='"+indEsc(v.id)+"' aria-label='Date du versement de "+
   indEsc(v.club)+"'>"+
   "<span class='vclub'>"+clubLogo(v.club)+
   "<select data-versement-field='club' data-versement-id='"+
   indEsc(v.id)+"' aria-label='Club du versement'>"+
   CLUBS_INDEM.map(function(c){
    return "<option value=\""+indEsc(c.nom)+"\""+
     (c.nom===v.club?" selected":"")+">"+indEsc(c.nom)+
     "</option>";}).join("")+"</select></span>"+
   "<input type='number' class='vmontant' min='0' step='0.01' value='"+
   v.montant+"' data-versement-field='montant' data-versement-id='"+
   indEsc(v.id)+"' aria-label='Montant du versement de "+
   indEsc(v.club)+" en euros'>"+
   "<button type='button' class='versedel' data-versement-supprimer='"+
   indEsc(v.id)+"'>Supprimer</button></div>";}).join("");
 return h+"</details></div></details>";}
function versementFormHTML(){
 var f=versementForm;
 return "<section class='indpanel' id='indPanel'>"+
  "<div class='indpanel-head'><h3>Ajouter un versement d'un club</h3>"+
  "<button type='button' class='indfermer' "+
  "data-ind-panel-close>Fermer</button></div>"+
  "<div class='verseform'>"+
  "<div><label class='f' for='versementClub'>Club</label>"+
  "<select id='versementClub' data-versement-form='club'>"+
  CLUBS_INDEM.map(function(c){
   return "<option value=\""+indEsc(c.nom)+"\""+
    (c.nom===f.club?" selected":"")+">"+indEsc(c.nom)+
    "</option>";}).join("")+"</select></div>"+
  "<div><label class='f' for='versementMontant'>Montant versé (€)</label>"+
  "<input type='number' id='versementMontant' min='0' step='0.01' "+
  "inputmode='decimal' placeholder='450' value='"+indEsc(f.montant)+
  "' data-versement-form='montant'></div>"+
  "<div><label class='f' for='versementDate'>Date du versement</label>"+
  "<input type='date' id='versementDate' value='"+f.date+
  "' data-versement-form='date'></div>"+
  "<div class='verseapercu' id='versementApercu'>"+
  versementApercuTxt(f.club,parseFloat(f.montant)||0)+"</div>"+
  "<div class='verseactions'>"+
  "<button type='button' class='verseadd' data-versement-enregistrer>"+
  "Enregistrer le versement</button>"+
  "<button type='button' class='indfermer' data-ind-panel-close>"+
  "Annuler</button></div></div></section>";}
var indemOuverts={infos:false,tubes:false,menu:false,panel:""};
/* Tournoi dont la fiche est ouverte : seulement après un clic
   sur sa carte, jamais au retour sur la page, jamais sauvegardé. */
var indemTournoiOuvert="";
function moiIndem(){
 var d={nom:"HERVE",prenom:"Yann",
  adresse:"6 allée des chaumes 77150 LÉSIGNY",titre:"JAP2",
  email:"yann.padel@icloud.com",tel:"06 10 21 11 15"};
 var m=clubsIndemState.fiche.moi||{};
 Object.keys(d).forEach(function(k){if(m[k])d[k]=m[k];});
 return d;}
function tournoiFiche(){
 var key=clubsIndemState.fiche.tournoiKey;
 return key?calTournoiByKey(key):null;}
function dateFrLongue(iso){
 var p=String(iso||"").split("-");
 if(p.length!==3)return iso||"";
 var d=new Date(+p[0],+p[1]-1,+p[2],12);
 var jour=CAL_JOURS[(d.getDay()+6)%7];
 return jour+" "+(+p[2])+" "+CAL_MOIS[+p[1]-1]+" "+p[0];}
function tournoiLibelle(){
 var f=clubsIndemState.fiche,t=tournoiFiche();
 if(!t)return f.cat+" — "+f.club;
 var detail=[t.genre,tournoiHeureTxt(t)].filter(Boolean).join(" · ");
 return [t.cat,detail].filter(Boolean).join(" ")+
  (t.cat||detail?" — ":"")+clubIndemNom(t.club)+
  " — "+dateFrLongue(t.date);}
/* Paiements du tournoi : une ligne par joueur, équipe par
   équipe, exactement comme dans Équipes. Rien à ressaisir. */
function ficheBucket(){
 var key=clubsIndemState.fiche.tournoiKey;
 if(!key||key===bucketActuelKey)return null;
 if(typeof synchroniserBucket==="function")synchroniserBucket();
 return (typeof TOURNOIS_DATA!=="undefined"&&TOURNOIS_DATA[key])||null;}
function paiementsTournoi(){
 var rows=[];
 var bFiche=ficheBucket();
 var teamsFiche=bFiche?(bFiche.teams||[]):TEAMS;
 teamsFiche.forEach(function(t){[0,1].forEach(function(idx){
  var p=bFiche
   ?Object.assign(playerDefaults(t,idx),
     (bFiche.playerEdits||{})[t.id+"-"+idx]||{})
   :getPlayer(t,idx);
  var mode=p.mode==="CB"?"Carte":p.mode==="CB + Espèces"?"Carte + Espèces":(p.mode||"");
  rows.push({eq:t.id,nom:fmtNom(p.nom),paye:!!p.paye,
   mode:p.paye?mode:"À payer",
   montant:p.paye?(+p.montant||0):0});});});
 return rows;}
/* Matchs où un tube neuf a été ouvert : chaque balle cochée
   pendant le tournoi compte pour un tube, déduit tout seul. */
function matchsAvecTube(){
 var bFiche=ficheBucket();
 if(bFiche){
  var listeB=[];
  var poolB=bFiche.pool||{};
  Object.keys(poolB).forEach(function(l){
   var mB=(poolB[l]||{}).m||{};
   Object.keys(mB).forEach(function(id){
    if(mB[id]&&mB[id].balles)
     listeB.push("Poule "+l+" · match "+id);});});
  var pool2B=(bFiche.pool2||{}).state||{};
  Object.keys(pool2B).forEach(function(l){
   var m2=(pool2B[l]||{}).m||{};
   Object.keys(m2).forEach(function(id){
    if(m2[id]&&m2[id].balles)
     listeB.push("2e phase · Poule "+l+" · match "+id);});});
  var parB=((bFiche.bracket||{}).parTaille||{})
   [(bFiche.bracket||{}).taille]||{};
  Object.keys(parB).forEach(function(k){
   if(parB[k]&&parB[k].balles)
    listeB.push("Tableau final · "+k);});
  return listeB;}
 var liste=[];
 poolLettres().forEach(function(l){
  var p=POOL_STATE[l];if(!p||!p.m)return;
  resolvePool(l).forEach(function(m){
   if(!m.balles)return;
   var noms=(m.a&&m.b)?teamPlain(m.a)+" contre "+teamPlain(m.b):"";
   liste.push("Poule "+l+" · M"+m.num+(noms?" — "+noms:""));});});
 if(typeof POOL2_FAITE!=="undefined"&&POOL2_FAITE)
  poolLettres(POOLS2).forEach(function(l){
   resolvePool(l,POOLS2,POOL2_STATE).forEach(function(m){
    if(!m.balles)return;
    var noms=(m.a&&m.b)?teamPlain(m.a)+" contre "+teamPlain(m.b):"";
    liste.push("2e phase · Poule "+l+" · M"+m.num+
     (noms?" — "+noms:""));});});
 var par=(typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE)
  ?(BRACKET_STATE.parTaille||{})[BRACKET_STATE.taille]||{}:{};
 var nomsTour={pre:"Tour préliminaire",h:"Huitième de finale",
  q:"Quart de finale",d:"Demi-finale",f:"Finale",
  c:"Match de classement",cp:"Classement des poules",
  bar:"Barrage meilleurs seconds"};
 Object.keys(par).forEach(function(k){
  if(!par[k].balles)return;
  var m=k.match(/^(bar|cp|[a-z]+)-?(\d*)/);
  var lab=m&&nomsTour[m[1]]
   ?nomsTour[m[1]]+(m[2]?" n°"+m[2]:""):"Tableau final · "+k;
  liste.push(lab);});
 return liste;}
function calculFiche(){
 var f=clubsIndemState.fiche,c=clubIndem(f.club);
 var rows=paiementsTournoi();
 var recettes=0,joueursPayes=0,nonPayes=0,parMode={};
 rows.forEach(function(r){
  if(r.paye){recettes+=r.montant;joueursPayes++;
   parMode[r.mode]=(parMode[r.mode]||0)+r.montant;}
  else nonPayes++;});
 var tubesListe=matchsAvecTube(),tubes=tubesListe.length;
 var tubePrix=c.tubePrix===""||c.tubePrix==null
  ?tubeDefautIndem():(+c.tubePrix||0);
 var balles=tubes*tubePrix;
 var ballesDeduites=c.horsBilan?0:balles;
 var homologation=fraisIndem(f.cat);
 var fraisPM=c.nom==="USC Lésigny"?(+f.fraisPadelMatch||0):0;
 var fraisPaiement=+f.fraisPaiement||0;
 var reste=recettes-homologation-ballesDeduites-fraisPM-fraisPaiement;
 var indemnite=(tournoiFiche()&&(tournoiAnnule(tournoiFiche())||
   tournoiDansSalaire(tournoiFiche())))
  ?0:c.regle==="moitie"
  ?Math.max(0,reste/2):joueursPayes*(+c.prixJoueur||0);
 return{f:f,c:c,rows:rows,recettes:recettes,parMode:parMode,
  joueursPayes:joueursPayes,nonPayes:nonPayes,tubes:tubes,
  tubesListe:tubesListe,tubePrix:tubePrix,balles:balles,
  ballesDeduites:ballesDeduites,homologation:homologation,
  fraisPM:fraisPM,fraisPaiement:fraisPaiement,reste:reste,
  indemnite:indemnite,resteClub:reste-indemnite};}
function ligneCalc(label,valeur,classe){
 return "<div class='lrow"+(classe?" "+classe:"")+"'><span>"+label+
  "</span><b>"+valeur+"</b></div>";}
function ballesLabel(r){
 return "Balles ("+r.tubes+" tube"+(r.tubes>1?"s":"")+" ouvert"+
  (r.tubes>1?"s":"")+" × "+fmtEuros(r.tubePrix)+
  (r.c.marque?", "+indEsc(r.c.marque):"")+")";}
function calcLignesHTML(r,surligner){
 var h=ligneCalc("Recettes encaissées",fmtEuros(r.recettes));
 h+=ligneCalc(r.f.cat?"Homologation ("+r.f.cat+")"
  :"Homologation (catégorie à renseigner)",
  r.f.cat?"− "+fmtEuros(r.homologation):"à calculer");
 h+=ligneCalc(ballesLabel(r)+(r.c.horsBilan?" — hors bilan":""),
  r.c.horsBilan?fmtEuros(r.balles)+" (non déduit)"
   :"− "+fmtEuros(r.balles));
 if(r.fraisPM)h+=ligneCalc("Frais Padel Match","− "+fmtEuros(r.fraisPM));
 if(r.fraisPaiement)
  h+=ligneCalc("Frais de paiement","− "+fmtEuros(r.fraisPaiement));
 h+=ligneCalc("Reste après frais",fmtEuros(r.reste));
 h+=ligneCalc(r.c.regle==="moitie"
   ?"Indemnité du juge-arbitre (la moitié)"
   :"Indemnité du juge-arbitre ("+r.joueursPayes+" joueur"+
    (r.joueursPayes>1?"s":"")+" × "+fmtEuros(+r.c.prixJoueur||0)+")",
  fmtEuros(r.indemnite),surligner?"surligne":"");
 h+=ligneCalc("Reste pour le club",fmtEuros(r.resteClub));
 return h;}
function ficheCalcHTML(){
 var r=calculFiche();
 return calcLignesHTML(r)+
  "<p class='mut small' style='margin:10px 0 0'>Recettes = ce qui est "+
  "marqué « payé » dans les fiches des équipes ("+r.nonPayes+
  " joueur(s) pas encore payé). Les frais d'homologation et de balles "+
  "se règlent dans Actions › Informations des clubs.</p>"+
  "<div class='ltot' style='display:flex;justify-content:space-between;"+
  "align-items:center;gap:18px;padding:14px 0 4px;font-weight:900;"+
  "color:#0a2540;font-size:19px'><span>Total :</span>"+
  "<span class='kpi' style='font-size:30px;color:#0a2540'>"+
  fmtEuros(r.indemnite)+"</span></div>";}
function moiChamp(m,champ,label,type){
 return "<div><label class='f' for='moi-"+champ+"'>"+label+"</label>"+
  "<input type='"+(type||"text")+"' id='moi-"+champ+"' value=\""+
  indEsc(m[champ])+"\" data-moi-field='"+champ+"'></div>";}
function mesInfosHTML(){
 var m=moiIndem(),f=clubsIndemState.fiche;
 if(!indemOuverts.infos){
  return "<div class='indbox infos'>"+
  "<p style='margin:0;color:#0a2540;line-height:1.55;font-size:17px'><b>"+
  indEsc(m.prenom)+" "+indEsc(m.nom)+"</b> <span class='mut small'>"+
  indEsc(m.titre)+"</span><br>"+indEsc(m.email)+"<br>"+
  indEsc(m.tel)+"<br>"+indEsc(m.adresse)+"</p>"+
  (f.signature?"<p class='indsigok' style='margin:12px 0 0'>"+
   "✓ Signature enregistrée</p>":"")+
  "<div class='indbtns'><button type='button' class='indnavy' "+
  "data-fiche-action='infos-modifier'>Modifier mes informations"+
  "</button></div></div>";}
 var titres=["JAP1","JAP2","JAT1","JAT2"].map(function(x){
  return "<option"+(m.titre===x?" selected":"")+">"+x+"</option>";
  }).join("");
 return "<div class='indbox infos'>"+
  "<div class='clubgrid'>"+
  moiChamp(m,"nom","Nom")+moiChamp(m,"prenom","Prénom")+
  "<div class='plein'><label class='f' for='moi-adresse'>Adresse</label>"+
  "<input type='text' id='moi-adresse' value=\""+indEsc(m.adresse)+
  "\" data-moi-field='adresse'></div>"+
  "<div><label class='f' for='moi-titre'>Titre</label>"+
  "<select id='moi-titre' data-moi-field='titre'>"+titres+"</select></div>"+
  "<div></div>"+
  moiChamp(m,"email","E-mail")+moiChamp(m,"tel","Téléphone","tel")+
  "</div>"+
  "<p style='margin:16px 0 6px;font-weight:800;color:#0a2540'>"+
  "Ma signature</p>"+
  (f.signature?"<p class='indsigok' style='margin:0 0 8px'>"+
   "✓ Signature enregistrée</p>":"")+
  "<canvas class='sigcanvas' id='sigCanvas' width='640' height='260' "+
  "aria-label='Dessinez votre signature au doigt ou à la souris'></canvas>"+
  "<p class='mut small' style='margin:6px 0 0'>Dessinez-la au doigt : "+
  "elle se sauvegarde toute seule et apparaît sur la fiche.</p>"+
  "<div class='indbtns'>"+
  "<button type='button' class='indnavy' "+
  "data-fiche-action='signature-voir'>Voir</button>"+
  "<button type='button' class='indnavy' "+
  "data-fiche-action='signature-effacer'>Refaire</button></div>"+
  "<div class='indbtns'><button type='button' class='indgreen' "+
  "data-fiche-action='infos-termine'>✓ Terminé</button></div></div>";}
function ceTournoiHTML(){
 var r=calculFiche(),f=r.f,c=r.c;
 var formes=["Virement","Chèque","Espèces"].map(function(x){
  return "<option"+(f.formePaiement===x?" selected":"")+">"+x+
   "</option>";}).join("");
 var usc=c.nom==="USC Lésigny";
 return "<div class='indbox tournoi'><h4>Ce tournoi</h4>"+
  "<p class='mut small' style='margin:0'>Mode d'indemnité de ce club : "+
  "<b>"+(c.regle==="moitie"
   ?"moitié des recettes, après homologation et balles"
   :"un prix fixe par joueur ("+fmtEuros(+c.prixJoueur||0)+
    " / joueur)")+"</b> (modifiable dans Actions › "+ "Informations des clubs).</p>"+
  "<div style='margin-top:12px'><label class='f' for='ficheForme'>"+
  "Forme du paiement</label><select id='ficheForme' "+
  "data-fiche-field='formePaiement'>"+formes+"</select></div>"+
  "<div class='indbtns' style='margin-top:10px'>"+
  "<button type='button' class='indnavy' "+
  "data-fiche-action='modifier-club'>Informations de ce club"+
  "</button></div>"+
  "<div class='clubgrid'>"+
  (usc?"<div><label class='f' for='ficheFraisPM'>"+
   "Frais Padel Match (€)</label>"+
   "<input type='number' id='ficheFraisPM' min='0' step='0.01' value='"+
   f.fraisPadelMatch+"' data-fiche-field='fraisPadelMatch'></div>":"")+
  "<div><label class='f' for='ficheFraisPaiement'>"+
  "Frais de paiement (€)</label>"+
  "<input type='number' id='ficheFraisPaiement' min='0' step='0.01' "+
  "value='"+f.fraisPaiement+"' data-fiche-field='fraisPaiement'>"+
  "</div></div>"+
  "<div id='indemCalcZone' style='margin-top:8px'>"+ficheCalcHTML()+
  "</div></div>";}
/* Le document fiche, seul, exactement comme affiché : il sert
   à l'écran, à l'aperçu du mail et à la copie mise en forme. */
function ficheDocumentHTML(avecId){
 var r=calculFiche(),f=r.f,c=r.c,m=moiIndem();
 var t=tournoiFiche();
 var h="<div class='inddoc'"+(avecId?" id='ficheDoc'":"")+">"+
  "<h4>FICHE D'INDEMNISATION</h4>"+
  "<p class='inddoc-sub'>Juge-arbitre</p>";
 h+=ligneCalc("Nom",indEsc(m.nom));
 h+=ligneCalc("Prénom",indEsc(m.prenom));
 h+=ligneCalc("Adresse",indEsc(m.adresse));
 h+=ligneCalc("Titre",indEsc(m.titre));
 h+=ligneCalc("E-mail",indEsc(m.email),"surligne");
 h+=ligneCalc("Téléphone",indEsc(m.tel));
 h+=ligneCalc("Tournoi",indEsc(tournoiLibelle()));
 h+=ligneCalc("Catégorie",f.cat+
  (t&&t.genre?" "+indEsc(t.genre):""));
 h+=ligneCalc("Date",t?dateFrLongue(t.date):"Tournoi sélectionné");
 h+=ligneCalc("Lieu",indEsc(c.nom));
 h+=ligneCalc("Adresse du club",indEsc(c.adresse));
 h+=ligneCalc("E-mail du club (envoi de la fiche)",indEsc(c.email));
 if(c.tel)h+=ligneCalc("Téléphone du club",indEsc(c.tel));
 h+=calcLignesHTML(r,true);
 h+=ligneCalc("Forme du paiement",indEsc(f.formePaiement));
 h+="<div class='ltot'><span>Total de l'indemnisation</span>"+
  "<span class='kpi'>"+fmtEuros(r.indemnite)+"</span></div>";
 h+="<div class='indgrid' style='margin-top:14px'>"+
  "<div><p style='font-weight:800;color:#0a2540;margin:0 0 6px'>"+
  "Signature du juge-arbitre</p><div class='sigbox'>"+
  (f.signature?"<img alt='Signature de "+indEsc(m.prenom)+" "+
   indEsc(m.nom)+"' src='"+f.signature+"'>"
   :"<span class='mut small'>À signer dans Actions › "+    "Mes informations</span>")+
  "</div><p class='mut small' style='margin:4px 0 0'>"+
  indEsc(m.prenom)+" "+indEsc(m.nom)+"</p></div>"+
  "<div><p style='font-weight:800;color:#0a2540;margin:0 0 6px'>"+
  "Signature du club : "+indEsc(c.nom)+"</p>"+
  "<div class='sigbox'></div>"+
  "<p class='mut small' style='margin:4px 0 0'>Nom, fonction et signature</p>"+
  "</div></div></div>";
 return h;}
function ficheDocHTML(){
 var r=calculFiche();
 var h=ficheDocumentHTML(true);
 h+="<div class='indbtns'>"+
  "<button class='indnavy' type='button' data-fiche-action='imprimer'>"+
  "Imprimer / PDF</button>"+
  "<button class='indgreen' type='button' data-fiche-action='copier-fiche'>"+
  "Copier la fiche</button>"+
  (tournoiFiche()?"<button class='btn ghost' type='button' "+
   "data-fiche-action='reporter'>Reporter ce total dans la liste</button>":"")+
  "</div>";
 h+=envoiHTML(r);
 return h;}
function envoiHTML(r){
 var f=r.f,c=r.c;
 var h="<div class='indbox indenvoi'>"+
  "<h4>Envoyer au club</h4>"+
  "<p style='margin:0;color:#0a2540'>À : "+indEsc(c.email)+"</p>"+
  "<div class='indsend'>"+
  "<button type='button' data-fiche-action='envoyer-fiche'>Fiche seule"+
  "<span>L'indemnisation signée</span></button>"+
  "<button type='button' data-fiche-action='envoyer-bilan'>Fiche + bilan"+
  "<span>Dans un seul mail</span></button></div>";
 if(f.apercu){
  var avecBilan=f.apercu==="fiche+bilan";
  var objet="Indemnisation "+tournoiLibelle()+" — "+
   fmtEuros(r.indemnite);
  var corps=ficheTexte()+(avecBilan?"\n\n"+bilanTexte():"");
  var dest=c.email.replace(/\s+/g,"");
  /* Aperçu = copie exacte des documents affichés, même mise
     en forme : la fiche, et le bilan si demandé. Rien ne part
     avant que Yann ouvre sa messagerie et clique Envoyer. */
  h+="<div class='indapercu'><b>Aperçu du mail — "+
   (avecBilan?"fiche + bilan":"fiche seule")+"</b>"+
   "<p style='margin:8px 0 0;color:#0a2540'>À : "+indEsc(c.email)+
   "<br>Objet : "+indEsc(objet)+"</p>"+
   ficheDocumentHTML(false)+
   (avecBilan?bilanDocumentHTML():"")+
   "<p class='mut small' style='margin:14px 0 0'>C'est exactement "+
   "ce qui s'affiche ci-dessus. « Copier avec la mise en forme » "+
   "garde cette présentation quand vous collez dans votre mail ; "+
   "« Ouvrir dans Mail » prépare le même contenu en texte simple.</p>"+
   "<div class='indbtns'>"+
   "<button class='btn' type='button' "+
   "data-fiche-action='copier-mail-riche'>"+
   "Copier avec la mise en forme</button>"+
   "<a class='btn ghost' style='text-decoration:none' href='mailto:"+
   indEsc(dest)+"?subject="+encodeURIComponent(objet)+
   "&body="+encodeURIComponent(corps)+"'>Ouvrir dans Mail</a>"+
   "<button class='btn ghost' type='button' "+
   "data-fiche-action='copier-mail'>Copier en texte simple</button>"+
   "<button class='btn ghost' type='button' "+
   "data-fiche-action='fermer-apercu'>Fermer l'aperçu</button>"+
   "</div></div>";}
 h+="<div class='indbtns'>"+recuHTML(r)+
  "<button type='button' class='indpill' "+
  "data-fiche-action='voir-mail'>Voir le mail avant d'envoyer</button>"+
  "<button type='button' class='indpill' style='margin-left:auto' "+
  "data-fiche-action='comment' aria-expanded='"+
  !!indemOuverts.comment+"'>Comment ça marche</button></div>";
 if(indemOuverts.comment)
  h+="<p class='mut small' style='margin:12px 0 0'>Rien ne part tout "+
   "seul : vous voyez d'abord l'aperçu du mail, puis vous l'ouvrez "+
   "dans votre messagerie et c'est vous qui cliquez sur Envoyer. "+
   "Les montants viennent des paiements cochés dans Équipes, des "+
   "tubes de balles neuves cochés sur les matchs et de la fiche du "+
   "club dans Actions › Informations des clubs.</p>";
 return h+"</div>";}
function recuHTML(r){
 var f=r.f;
 if(f.recuLe)return "<span class='indsigok' style='font-size:17px'>"+
  "Argent reçu le "+dateFrLongue(f.recuLe)+"</span>"+
  "<button class='indnavy' type='button' "+
  "data-fiche-action='recu-annuler'>Annuler</button>";
 return "<label class='f' for='ficheRecuLe' style='margin:0'>"+
  "Argent reçu le</label>"+
  "<input type='date' id='ficheRecuLe' style='width:auto' value='"+
  new Date().toISOString().slice(0,10)+"'>"+
  "<button class='btn ghost' type='button' data-fiche-action='recu'>"+
  "Marquer l'argent reçu</button>";}
/* Le document bilan, seul, exactement comme affiché. */
function bilanDocumentHTML(){
 var r=calculFiche();
 var h="<div class='inddoc'><h4>BILAN FINANCIER DU TOURNOI</h4>"+
  "<p class='inddoc-sub'>"+indEsc(tournoiLibelle())+
  " · Juge-arbitre : "+indEsc(moiIndem().prenom)+" "+
  indEsc(moiIndem().nom)+"</p>"+
  "<div class='bilanrows'><div class='bilanhead'><span>Éq.</span>"+
  "<span>Joueur</span><span>Mode de paiement</span>"+
  "<span style='text-align:right'>Montant</span></div>";
 r.rows.forEach(function(row,i){
  var premiere=i%2===0;
  h+="<div class='bilanrow"+(Math.floor(i/2)%2?" alt":"")+"'>"+
   "<span class='beq"+(premiere?" eqnum":"")+"'>"+
   (premiere?row.eq:"")+"</span>"+
   "<span><b>"+indEsc(row.nom)+"</b></span>"+
   "<span class='bmode'>"+indEsc(row.mode)+"</span>"+
   "<span class='bmt"+(row.paye?"":" apayer")+"'>"+
   (row.paye?fmtEuros(row.montant):"à payer")+"</span></div>";});
 h+="</div><div class='bilantot'><span>Total encaissé</span><span>"+
  fmtEuros(r.recettes)+"</span></div>";
 Object.keys(r.parMode).forEach(function(mode){
  h+=ligneCalc("dont "+mode,fmtEuros(r.parMode[mode]));});
 if(r.nonPayes)h+=ligneCalc("Pas encore payé",
  r.nonPayes+" joueur"+(r.nonPayes>1?"s":""));
 h+=ligneCalc("Homologation ("+r.f.cat+")",
  "− "+fmtEuros(r.homologation));
 h+=ligneCalc(ballesLabel(r)+(r.c.horsBilan?" — hors bilan":""),
  r.c.horsBilan?fmtEuros(r.balles)+" (non déduit)"
   :"− "+fmtEuros(r.balles));
 if(r.fraisPM)h+=ligneCalc("Frais Padel Match","− "+fmtEuros(r.fraisPM));
 if(r.fraisPaiement)
  h+=ligneCalc("Frais de paiement","− "+fmtEuros(r.fraisPaiement));
 h+=ligneCalc("Reste après frais",fmtEuros(r.reste));
 h+=ligneCalc("Indemnité du juge-arbitre"+
  (r.c.regle==="moitie"?" (la moitié des recettes, après homologation, "+
   "balles et frais)":""),"− "+fmtEuros(r.indemnite));
 h+=ligneCalc("Reste pour le club",fmtEuros(r.resteClub));
 h+="</div>";
 return h;}
function bilanDocHTML(){
 var r=calculFiche();
 var h=bilanDocumentHTML();
 h+="<div class='indbtns'>"+
  "<button class='indorange' type='button' "+
  "data-fiche-action='envoyer-bilan'>Bilan + fiche : un seul mail"+
  "</button>"+
  "<span class='indactions'>"+
  "<button class='indnavy' type='button' data-fiche-action='actions' "+
  "aria-expanded='"+!!indemOuverts.actions+"'>Actions ▾</button>"+
  (indemOuverts.actions?"<span class='indmenu'>"+
   "<button type='button' data-fiche-action='copier-bilan'>"+
   "Copier le bilan</button>"+
   "<button type='button' data-fiche-action='copier-fiche'>"+
   "Copier la fiche</button>"+
   "<button type='button' data-fiche-action='envoyer-fiche'>"+
   "Envoyer la fiche seule</button></span>":"")+
  "</span></div>";
 h+="<details class='fold' data-indem-fold='tubes'"+
  (indemOuverts.tubes?" open":"")+" style='margin-top:14px'>"+
  "<summary>Voir les matchs avec un tube ("+r.tubes+")</summary>"+
  "<div class='foldbody'>"+
  (r.tubesListe.length?r.tubesListe.map(function(x){
    return "<div class='lrow' style='display:flex;justify-content:"+
     "space-between;gap:18px;padding:8px 0;border-bottom:1px solid "+
     "#eef3f7'><span style='color:#0a2540;font-weight:600'>"+
     indEsc(x)+"</span><b>1 tube · "+fmtEuros(r.tubePrix)+"</b></div>";
   }).join("")
   :"<p class='mut small' style='margin:0'>Aucun tube coché pour "+
    "l'instant. Chaque balle neuve cochée sur un match ajoutera "+
    "un tube ici, et le déduira du calcul.</p>")+
  "</div></details>";
 h+="<p class='mut small' style='margin-top:12px'>Les montants "+
  "viennent des fiches des équipes (paiements cochés), des tubes "+
  "cochés sur les matchs (prix du tube : réglé dans Actions › "+ "Informations des clubs) et "+
  "de la fiche du club. Rien à ressaisir.</p>";
 if(clubsIndemState.fiche.apercu)h+=envoiHTML(r);
 return h;}
function ficheTexte(){
 var r=calculFiche(),f=r.f,c=r.c,m=moiIndem(),t=tournoiFiche();
 var l=["FICHE D'INDEMNISATION — Juge-arbitre","",
  "Nom : "+m.nom,"Prénom : "+m.prenom,"Adresse : "+m.adresse,
  "Titre : "+m.titre,"E-mail : "+m.email,"Téléphone : "+m.tel,"",
  "Tournoi : "+tournoiLibelle(),
  "Catégorie : "+f.cat+(t&&t.genre?" "+t.genre:""),
  "Date : "+(t?dateFrLongue(t.date):""),
  "Lieu : "+c.nom,"Adresse du club : "+c.adresse,
  "E-mail du club : "+c.email];
 if(c.tel)l.push("Téléphone du club : "+c.tel);
 l.push("","Recettes encaissées : "+fmtEuros(r.recettes),
  f.cat?"Homologation ("+f.cat+") : − "+fmtEuros(r.homologation)
   :"Homologation : à calculer (catégorie à renseigner)",
  ballesLabel(r)+" : "+(c.horsBilan
   ?fmtEuros(r.balles)+" (hors bilan, non déduit)"
   :"− "+fmtEuros(r.balles)));
 if(r.fraisPM)l.push("Frais Padel Match : − "+fmtEuros(r.fraisPM));
 if(r.fraisPaiement)
  l.push("Frais de paiement : − "+fmtEuros(r.fraisPaiement));
 l.push("Reste après frais : "+fmtEuros(r.reste),
  "Indemnité du juge-arbitre : "+fmtEuros(r.indemnite),
  "Reste pour le club : "+fmtEuros(r.resteClub),
  "Forme du paiement : "+f.formePaiement,
  "Total de l'indemnisation : "+fmtEuros(r.indemnite),"",
  "Signature du juge-arbitre : "+m.prenom+" "+m.nom+
   (f.signature?" (signée)":""),
  "Signature du club : "+c.nom);
 return l.join("\n");}
function bilanTexte(){
 var r=calculFiche();
 var l=["BILAN FINANCIER DU TOURNOI",tournoiLibelle(),""];
 r.rows.forEach(function(row){
  l.push("Éq. "+row.eq+" — "+row.nom+" — "+row.mode+" — "+
   (row.paye?fmtEuros(row.montant):"à payer"));});
 l.push("","Total encaissé : "+fmtEuros(r.recettes));
 Object.keys(r.parMode).forEach(function(mode){
  l.push("dont "+mode+" : "+fmtEuros(r.parMode[mode]));});
 l.push(r.f.cat?"Homologation ("+r.f.cat+") : − "+fmtEuros(r.homologation)
   :"Homologation : à calculer (catégorie à renseigner)",
  ballesLabel(r)+" : "+(r.c.horsBilan
   ?fmtEuros(r.balles)+" (hors bilan, non déduit)"
   :"− "+fmtEuros(r.balles)));
 if(r.fraisPM)l.push("Frais Padel Match : − "+fmtEuros(r.fraisPM));
 if(r.fraisPaiement)
  l.push("Frais de paiement : − "+fmtEuros(r.fraisPaiement));
 l.push("Reste après frais : "+fmtEuros(r.reste),
  "Indemnité du juge-arbitre : − "+fmtEuros(r.indemnite),
  "Reste pour le club : "+fmtEuros(r.resteClub));
 return l.join("\n");}
function copierTexteIndem(texte,quoi){
 function fait(){toast(quoi+" copié — prêt à coller.");}
 function secours(){
  var ta=document.createElement("textarea");
  ta.value=texte;document.body.appendChild(ta);
  ta.select();
  try{document.execCommand("copy");fait();}
  catch(e){toast("Copie impossible ici : sélectionnez le texte à la main.");}
  ta.remove();}
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(texte).then(fait,secours);
 else secours();}
/* Copie du mail avec la mise en forme exacte des documents
   affichés : à coller dans la messagerie, présentation gardée.
   Repli en texte simple si le navigateur refuse le riche. */
function mailRicheHTML(){
 var avecBilan=clubsIndemState.fiche.apercu==="fiche+bilan";
 var style="<style>"+
  ".inddoc{border:1.5px solid #c9dbe8;border-radius:14px;"+
  "background:#ffffff;padding:22px;margin-top:16px}"+
  ".inddoc h4{text-align:center;margin:0;color:#0a2540;"+
  "font-size:19px;letter-spacing:.04em}"+
  ".inddoc-sub{text-align:center;color:#44637c;font-weight:700;"+
  "margin:2px 0 14px}"+
  ".inddoc .lrow{display:flex;justify-content:space-between;"+
  "gap:18px;padding:8px 0;border-bottom:1px solid #eef3f7;"+
  "font-size:15px}"+
  ".inddoc .lrow span:first-child{color:#44637c;font-weight:600}"+
  ".inddoc .lrow b{flex:0 0 45%;text-align:left;color:#0a2540}"+
  ".inddoc .lrow.surligne{background:#e6ebf7;"+
  "box-shadow:inset 4px 0 0 #0a2540;padding-left:10px;"+
  "padding-right:10px}"+
  ".inddoc .ltot{display:flex;justify-content:space-between;"+
  "gap:18px;padding:14px 0 4px;font-weight:900;color:#0a2540;"+
  "font-size:18px}"+
  ".inddoc .ltot .kpi{font-size:30px;color:#0a2540}"+
  ".indgrid{display:grid;grid-template-columns:1fr 1fr;gap:16px}"+
  ".sigbox{border:1.5px solid #b9cbda;border-radius:10px;"+
  "min-height:96px;text-align:center;padding:6px}"+
  ".sigbox img{max-height:110px;max-width:100%}"+
  ".mut{color:#44637c}.small{font-size:13.5px}"+
  ".bilanhead,.bilanrow{display:grid;"+
  "grid-template-columns:44px 1fr 110px 90px;gap:10px;"+
  "padding:7px 10px;font-size:15px;color:#0a2540}"+
  ".bilanhead{color:#44637c;font-weight:700;font-size:13px;"+
  "border-bottom:1.5px solid #d7e3ee}"+
  ".bilanrow.alt{background:#eef2f8}"+
  ".beq{font-weight:800;text-align:center}"+
  ".bmode{color:#3f5c74}"+
  ".bmt{text-align:right;font-weight:700}"+
  ".bmt.apayer{color:#c62828}"+
  ".bilantot{display:flex;justify-content:space-between;gap:18px;"+
  "padding:12px 10px;background:#e6ebf7;color:#0a2540;"+
  "font-size:17px;margin-top:4px;"+
  "border-left:4px solid #0a2540}"+
  "</style>";
 return "<div style=\"font-family:-apple-system,Helvetica,Arial,"+
  "sans-serif;color:#0a2540;max-width:760px\">"+style+
  ficheDocumentHTML(false)+
  (avecBilan?bilanDocumentHTML():"")+"</div>";}
function copierMailRiche(){
 var texte=ficheTexte()+
  (clubsIndemState.fiche.apercu==="fiche+bilan"
   ?"\n\n"+bilanTexte():"");
 if(navigator.clipboard&&navigator.clipboard.write&&
    typeof ClipboardItem!=="undefined"){
  var item=new ClipboardItem({
   "text/html":new Blob([mailRicheHTML()],{type:"text/html"}),
   "text/plain":new Blob([texte],{type:"text/plain"})});
  navigator.clipboard.write([item]).then(function(){
   toast("Mail copié avec la mise en forme — collez-le dans "+
    "votre messagerie.",5200);},
  function(){copierTexteIndem(texte,"Mail");});
 }else copierTexteIndem(texte,"Mail");}
function telechargerFiche(){
 var r=calculFiche();
 var doc="<!DOCTYPE html><html lang='fr'><head><meta charset='utf-8'>"+
  "<title>Fiche d'indemnisation — "+indEsc(tournoiLibelle())+"</title>"+
  "<style>body{font-family:-apple-system,Helvetica,Arial,sans-serif;"+
  "color:#0a2540;max-width:760px;margin:32px auto;padding:0 20px}"+
  "h1{text-align:center;font-size:20px;margin:0}"+
  ".sub{text-align:center;color:#5d7d95;font-weight:700;margin:4px 0 18px}"+
  ".lrow{display:flex;justify-content:space-between;gap:18px;padding:8px 0;"+
  "border-bottom:1px solid #e3ebf2}.lrow span{color:#5d7d95;font-weight:600}"+
  ".ltot{display:flex;justify-content:space-between;padding:14px 0;"+
  "font-weight:900;font-size:19px}.sigs{display:grid;"+
  "grid-template-columns:1fr 1fr;gap:18px;margin-top:18px}"+
  ".sigbox{border:1.5px solid #b9cbda;border-radius:10px;min-height:100px;"+
  "display:grid;place-items:center}.sigbox img{max-height:110px;max-width:100%}"+
  "</style></head><body>"+
  document.getElementById("ficheDoc").outerHTML+
  "<p style='color:#5d7d95;font-size:13px'>Indemnité : "+
  fmtEuros(r.indemnite)+" — "+indEsc(r.c.nom)+"</p></body></html>";
 var blob=new Blob([doc],{type:"text/html;charset=utf-8"});
 var a=document.createElement("a");
 a.href=URL.createObjectURL(blob);
 a.download="fiche-indemnisation.html";
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
 toast("Fiche téléchargée : ouvrez-la pour l'imprimer ou "+
  "l'enregistrer en PDF.",5200);}
function ficheIndemHTML(){
 var f=clubsIndemState.fiche;
 var onglet=f.onglet==="bilan"?"bilan":"fiche";
 return "<div id='ficheIndemCard'>"+
  "<div class='indfiche-head'><span class='indlib'>"+
  indEsc(tournoiLibelle())+"</span>"+
  "<button type='button' class='indfermer' "+
  "data-fiche-action='fermer-fiche'>Fermer</button></div>"+
  "<div class='indtabs' role='tablist' aria-label='Fiche ou bilan'>"+
  "<button type='button' role='tab' data-fiche-action='onglet-fiche' "+
  "aria-selected='"+(onglet==="fiche")+"' class='"+
  (onglet==="fiche"?"on":"")+"'>Fiche d'indemnisation</button>"+
  "<button type='button' role='tab' data-fiche-action='onglet-bilan' "+
  "aria-selected='"+(onglet==="bilan")+"' class='"+
  (onglet==="bilan"?"on":"")+"'>Bilan du tournoi</button></div>"+
  ceTournoiHTML()+
  "<div id='indemDocZone'>"+
  (onglet==="bilan"?bilanDocHTML():ficheDocHTML())+"</div></div>";}
function refreshIndemZones(){
 var cz=document.getElementById("indemCalcZone");
 if(cz)cz.innerHTML=ficheCalcHTML();
 var dz=document.getElementById("indemDocZone");
 if(dz)dz.innerHTML=clubsIndemState.fiche.onglet==="bilan"
  ?bilanDocHTML():ficheDocHTML();}
/* Signature dessinable : au doigt ou à la souris, sauvegardée
   à l'instant dès que le doigt se lève, affichée sur la fiche. */
function initSignature(){
 var cv=document.getElementById("sigCanvas");
 if(!cv||cv._pret)return;
 cv._pret=true;
 var ctx=cv.getContext("2d");
 ctx.lineWidth=3.4;ctx.lineCap="round";ctx.lineJoin="round";
 ctx.strokeStyle="#0a2540";
 var sig=clubsIndemState.fiche.signature;
 if(sig){var img=new Image();
  img.onload=function(){ctx.drawImage(img,0,0,cv.width,cv.height);};
  img.src=sig;}
 var dessine=false,dernier=null;
 function pos(e){
  var r=cv.getBoundingClientRect();
  return{x:(e.clientX-r.left)*cv.width/r.width,
   y:(e.clientY-r.top)*cv.height/r.height};}
 cv.addEventListener("pointerdown",function(e){
  dessine=true;dernier=pos(e);
  try{cv.setPointerCapture(e.pointerId);}catch(err){}
  e.preventDefault();});
 cv.addEventListener("pointermove",function(e){
  if(!dessine)return;
  var p=pos(e);
  ctx.beginPath();ctx.moveTo(dernier.x,dernier.y);
  ctx.lineTo(p.x,p.y);ctx.stroke();
  dernier=p;e.preventDefault();});
 function fin(){
  if(!dessine)return;
  dessine=false;
  clubsIndemState.fiche.signature=cv.toDataURL("image/png");
  saveState();
  refreshIndemZones();
  toast("Signature enregistrée et sauvegardée.");}
 cv.addEventListener("pointerup",fin);
 cv.addEventListener("pointercancel",fin);}
function clubChamp(c,champ,label,type,plein,placeholder){
 var id="club-"+c.nom.replace(/[^a-z0-9]/gi,"")+"-"+champ;
 return "<div"+(plein?" class='plein'":"")+"><label class='f' for='"+
  id+"'>"+label+"</label><input type='"+(type||"text")+"' id='"+id+
  "' value=\""+indEsc(c[champ])+"\""+
  (placeholder?" placeholder=\""+indEsc(placeholder)+"\"":"")+
  " data-club-field='"+champ+"' data-club-nom=\""+indEsc(c.nom)+
  "\"></div>";}
function clubFicheHTML(c){
 var ouvert=clubsIndemOuverts[c.nom]?" open":"";
 return "<details class='fold clubfiche' data-club-fold=\""+
  indEsc(c.nom)+"\""+ouvert+"><summary>"+clubLogo(c.nom)+
  "<span><span class='cf-sum'>"+indEsc(c.nom)+"</span> "+
  "<span class='cf-sub'>"+indEsc(c.email)+" · "+
  regleIndemTxt(c)+"</span></span></summary>"+
  "<div class='foldbody'><div class='clubgrid'>"+
  clubChamp(c,"adresse","Adresse du club","text",true)+
  clubChamp(c,"email","E-mail du club (où envoyer le bilan et la fiche)","text",true)+
  clubChamp(c,"monEmail","Mon e-mail pour ce club","text",true,
   "yann.padel@icloud.com (adresse habituelle)")+
  clubChamp(c,"responsable","Responsable")+
  clubChamp(c,"tel","Téléphone","tel")+
  "<div><label class='f' for='club-"+c.nom.replace(/[^a-z0-9]/gi,"")+
  "-regle'>Mon indemnité dans ce club</label>"+
  "<select id='club-"+c.nom.replace(/[^a-z0-9]/gi,"")+"-regle' "+
  "data-club-field='regle' data-club-nom=\""+indEsc(c.nom)+"\">"+
  "<option value='fixe'"+(c.regle==="fixe"?" selected":"")+
  ">Un prix fixe par joueur</option>"+
  "<option value='moitie'"+(c.regle==="moitie"?" selected":"")+
  ">La moitié des recettes, après homologation et balles</option>"+
  "</select></div>"+
  "<div><label class='f' for='club-"+c.nom.replace(/[^a-z0-9]/gi,"")+
  "-horsBilan'>Balles hors bilan</label>"+
  "<select id='club-"+c.nom.replace(/[^a-z0-9]/gi,"")+"-horsBilan' "+
  "data-club-field='horsBilan' data-club-nom=\""+indEsc(c.nom)+"\">"+
  "<option value='oui'"+(c.horsBilan?" selected":"")+
  ">Oui — ne pas mettre les balles dans le bilan</option>"+
  "<option value='non'"+(!c.horsBilan?" selected":"")+
  ">Non — balles dans le bilan</option></select></div>"+
  clubChamp(c,"prixJoueur","Prix par joueur (€)","number")+
  clubChamp(c,"tubePrix","Prix d'un tube de balles (€)","number")+
  clubChamp(c,"marque","Marque des balles","text",true)+
  "</div></div></details>";}
function fraisCommunsHTML(){
 var cats=["P25","P50","P100","P250","P500","P1000","P2000","P3000"];
 return "<details class='fold' data-club-fold='__frais'"+
  (clubsIndemOuverts.__frais?" open":"")+"><summary>"+
  "<span class='cf-sum'>Frais communs à tous les clubs</span> "+
  "<span class='cf-sub'>homologation, prix du tube par défaut</span>"+
  "</summary><div class='foldbody'>"+
  "<p class='mut small' style='margin:0 0 12px'>Droits "+
  "d'homologation du cahier des charges des tournois FFT 2027 "+
  "(P25 à P250 : 32, 37, 42, 52 €, puis 62 € à partir du P500). "+
  "Modifiables.</p><div class='fraisgrid'>"+
  cats.map(function(cat){
   return "<div><label class='f' for='frais-"+cat+"'>"+cat+
    "</label><input type='number' id='frais-"+cat+"' min='0' step='1' "+
    "value='"+fraisIndem(cat)+"' data-frais-field='"+cat+"'></div>";
  }).join("")+
  "<div><label class='f' for='frais-tube'>Tube par défaut (€)</label>"+
  "<input type='number' id='frais-tube' min='0' step='1' value='"+
  tubeDefautIndem()+"' data-frais-field='tubeDefaut'></div>"+
  "</div></div></details>";}
function indCarteHTML(t){
 var ind=indemnitePour(t),alloc=allocPour(t),st=indStatut(alloc.statut);
 var annule=!!ind.annule,salaire=!!ind.salaire;
 var key=calTournoiKey(t);
 var lesigny=tournoiLesigny(t),exception=indemniteExceptionLesigny(t);
 var caseException=lesigny&&!annule
  ?"<label class='ind-exception'><input type='checkbox' "+
   "data-ind-exception='"+key+"'"+(exception?" checked":"")+
   " aria-label='Indemnité pour ce tournoi de Lésigny, "+
   "exception au salaire'>"+
   "<span>Indemnité pour ce tournoi</span></label>":"";
 var p=t.date.split("-"),d=new Date(+p[0],+p[1]-1,+p[2],12);
 var jour=CAL_JOURS[(d.getDay()+6)%7];
 var dateLab=jour.charAt(0).toUpperCase()+jour.slice(1)+" "+(+p[2])+
  " "+CAL_MOIS[+p[1]-1]+" "+p[0];
 var ouvert=indemTournoiOuvert===key;
 var idm="indm-"+key.replace(/[^a-z0-9]/gi,"");
 return "<article class='indcard "+(CLUB_TINTS[t.club]||"")+
  (ouvert&&!annule&&!salaire?" sel":"")+(t.date>CAL_TODAY?" avenir":"")+
  (annule?" annule":"")+(salaire?" salaire":"")+
  (lesigny&&!annule?" lesigny-ind":"")+
  "' data-lp-tournoi='"+key+"'"+
  (annule||salaire?"":" data-ind-fiche='"+key+"'")+">"+
  "<button type='button' class='indmain'"+
  (annule||salaire?" disabled":" data-ind-fiche='"+key+"'")+" "+
  "aria-label='"+(annule
   ?"Tournoi annulé, aucune indemnité : "+t.cat+
    (t.genre?" "+t.genre:"")+", "+indEsc(t.club)+", "+dateLab
   :salaire
   ?"Tournoi de Lésigny compris dans le salaire, sans indemnité : "+
    t.cat+", "+dateLab
   :"Ouvrir la fiche et le bilan : "+t.cat+
    (t.genre?" "+t.genre:"")+", "+indEsc(t.club)+", "+dateLab)+"'>"+
  "<span class='indlogo'>"+clubLogo(t.club)+"</span>"+
  /* Date sur deux lignes, toujours : jour et mois, puis
     année (et à venir / Aujourd'hui). Même hauteur, même
     colonne, aucune date coupée ni qui déborde. */
  "<span class='inddate'><span class='inddate-jour'>"+
  jour.charAt(0).toUpperCase()+jour.slice(1)+" "+(+p[2])+
  " "+CAL_MOIS[+p[1]-1]+"</span>"+
  "<span class='inddate-an'>"+p[0]+
  (t.date===CAL_TODAY?" · Aujourd'hui":"")+
  (t.date>CAL_TODAY?" · à venir":"")+"</span></span>"+
  "<span class='indcat'>"+t.cat+"</span>"+
  genreBadge(t)+
  "</button>"+
  /* Période et pastille Annulé / Dans le salaire : colonnes
     fixes, alignées au pixel d'une ligne à l'autre, pastille
     centrée en hauteur dans la cellule. Pour « Dans le
     salaire », la case d'exception vit sous le 0,00 €, à
     droite : sinon elle pousse la pastille vers le haut.
     Exception cochée (indemnité normale) : la case reste
     sous la période. Hors du bouton principal : cliquable. */
  "<span class='indmoment'><span class='indmoment-top'>"+
  /* Annulé : pas de Journée / Soirée, colonne période vide
     gardée pour que la pastille reste sur le même axe que
     « Dans le salaire ». */
  "<span class='indperiod'>"+
  (!annule?indEsc(tournoiHeureTxt(t)):"")+"</span>"+
  (annule?"<span class='annule-badge'>Annulé</span>"
   :salaire?"<span class='salaire-badge'>Dans le salaire</span>":"")+
  "</span>"+(salaire?"":caseException)+"</span>"+
  (annule
   ?"<div class='indside indside-annule'>"+
    "<span class='indzero'>0,00 €</span></div>"
   :salaire
   ?"<div class='indside indside-salaire'>"+
    "<span class='indzero'>0,00 €</span>"+caseException+"</div>"
   /* Montant pas encore connu : un seul affichage
      « À calculer € », jamais le doublon case montant
      « À calculer » + € + statut « À calculer ». La case
      unique occupe les colonnes montant + statut, bord
      droit aligné avec les statuts et les 0,00 €. Toucher
      la case saisit le montant ; dès qu'il est connu, la
      ligne repasse en montant € + statut (À envoyer…). */
   :!ind.connu
   ?"<div class='indside indside-acalculer'>"+
    "<div class='indmontant indmontant-acalculer'>"+
    "<label class='indsr' for='"+idm+"'>Indemnité (€)</label>"+
    "<input type='number' min='0' step='0.5' value='' "+
    "placeholder='À calculer' data-ind-montant='"+key+"' id='"+idm+
    "' aria-label='Indemnité à calculer, saisir le montant en euros, "+
    t.cat+", "+indEsc(t.club)+"'>"+
    "<span class='eur' aria-hidden='true'>€</span></div></div>"
   :"<div class='indside'>"+
  "<div class='indmontant'><label class='indsr' for='"+idm+
  "'>Indemnité (€)</label>"+
  "<input type='number' min='0' step='0.5' value='"+
  (ind.connu?ind.montant:"")+"' placeholder='À calculer'"+
  " data-ind-montant='"+key+"' id='"+idm+"' " +
  "aria-label='Indemnité en euros, "+t.cat+", "+indEsc(t.club)+
  "'><span class='eur' aria-hidden='true'>€</span></div>"+
  "<button type='button' class='indstatut "+st.id+"' "+
  "data-ind-statut='"+key+"' aria-label='"+
  (alloc.statut==="partiel"
   ?"Payé en partie : versé "+fmtEuros(alloc.verse)+" sur "+
    fmtEuros(alloc.montant)+", reste dû "+fmtEuros(alloc.reste)+
    " — toucher pour voir les versements de ce club"
   :alloc.verse>0
   ?"Reçu : payé par un versement du club — toucher pour voir "+
    "les versements de ce club"
   :"Statut "+st.label+" — toucher pour "+st.action)+
  "'>"+(alloc.statut==="partiel"
   ?"Partiel<span class='reste'>reste "+fmtEuros(alloc.reste)+"</span>"
   :st.label)+"</button>"+
  "</div>")+"</article>";}
/* Bilan du mois par club : pas de logos répétés au milieu de
   chaque mois. L'en-tête du mois porte un bouton fin
   « Bilan du mois » qui déplie, sous l'en-tête, le détail des
   seuls clubs présents dans le mois : dû, versé / reçu,
   à envoyer et reste dû du mois, plus le reste dû total du
   club, tous mois joués. */
function clubsMois(m,alloc){
 var parClub={};
 m.items.forEach(function(t){
  var a=alloc.parKey[calTournoiKey(t)];
  if(a.annule||a.salaire)return; /* exclu du bilan du mois */
  if(!parClub[a.club])parClub[a.club]={nom:a.club,du:0,verse:0,
   aenvoyer:0,attente:0,reste:0,avenir:0,nb:0,acalculer:0};
  var c=parClub[a.club];c.nb++;
  if(!a.connu)c.acalculer++;
  /* Dû, versé et reste : tournois déjà joués seulement, comme
     le reste dû total du club. Les tournois à venir sont à part,
     mais leurs fiches comptent déjà dans « À envoyer ». */
  if(t.date>CAL_TODAY)c.avenir=arrondi2(c.avenir+(a.montant||0));
  else{
   c.du=arrondi2(c.du+(a.montant||0));
   c.verse=arrondi2(c.verse+
    (a.statut==="recu"&&a.verse===0?(a.montant||0):a.verse));
   if(a.statut==="attente")c.attente=arrondi2(c.attente+a.reste);
   c.reste=arrondi2(c.du-c.verse);}
  if(a.statut==="aenvoyer")c.aenvoyer=arrondi2(c.aenvoyer+a.reste);});
 return Object.keys(parClub).map(function(k){
  return parClub[k];}).sort(function(a,b){
  return b.reste-a.reste||b.du-a.du;});}
function boutonBilanMoisHTML(m,nomMois){
 var ouvert=!!indemOuverts["bilan-"+m.cle];
 return "<button type='button' class='bilanmois-btn' "+
  "data-bilan-mois='"+m.cle+"' aria-expanded='"+ouvert+"' "+
  "aria-controls='bilan-"+m.cle+"' aria-label='Bilan du mois, "+
  nomMois+" : détail par club'>Bilan du mois"+
  "<span class='bilanmois-chev' aria-hidden='true'>›</span>"+
  "</button>";}
function detailBilanMoisHTML(m,alloc,nomMois){
 var clubs=clubsMois(m,alloc);
 if(!clubs.length)return "";
 var ouvert=!!indemOuverts["bilan-"+m.cle];
 return "<div class='bilanmois' id='bilan-"+m.cle+"'"+
  (ouvert?"":" hidden")+">"+clubs.map(function(c){
  var total=alloc.parClub[c.nom]||{reste:0,avance:0};
  var stat=function(cls,lab,val){
   return "<span class='bm-stat "+cls+"'><span>"+lab+"</span>"+
    "<b>"+fmtEuros(val)+"</b></span>";};
  var sous=c.nb+" tournoi"+(c.nb>1?"s":"")+" en "+nomMois+
   (c.attente>0?" · en attente "+fmtEuros(c.attente):"")+
   (c.acalculer?" · "+c.acalculer+" à calculer":"")+
   (c.avenir>0?" · à venir connu "+fmtEuros(c.avenir):"")+
   " · reste dû total du club : "+fmtEuros(total.reste)+
   (total.avance>0?" · avance "+fmtEuros(total.avance):"");
  return "<div class='bm-row'>"+
   "<span class='bm-logo'>"+clubLogo(c.nom)+"</span>"+
   "<span><span class='bm-nom'>"+indEsc(c.nom)+"</span>"+
   "<span class='bm-sous' style='display:block'>"+sous+"</span></span>"+
   "<span class='bm-stats'>"+
   stat("","Dû (joués)",c.du)+
   stat("verse","Versé / reçu",c.verse)+
   stat("aenvoyer","À envoyer",c.aenvoyer)+
   stat("reste"+(c.reste>0?"":" payee"),"Reste dû",c.reste)+
   "</span></div>";}).join("")+"</div>";}
function renderIndemnites(){
 var zone=document.getElementById("indemnitesZone");
 var ficheZone=document.getElementById("ficheIndemZone");
 if(ficheZone)ficheZone.innerHTML=
  indemTournoiOuvert&&tournoiFiche()&&!tournoiAnnule(tournoiFiche())&&
  !tournoiDansSalaire(tournoiFiche())&&
  clubsIndemState.fiche.tournoiKey===indemTournoiOuvert
  ?ficheIndemHTML():"";
 if(!zone)return;
 var liste=CAL_TOURNOIS.slice().sort(function(a,b){
  return a.date<b.date?-1:a.date>b.date?1:0;});
 /* Totaux du haut : les tournois déjà joués seulement.
    Un tournoi à venir n'est pas encore de l'argent dû. */
 indAllocCache=allocationIndemnites();
 var alloc=indAllocCache;
 var totaux={},comptes={};
 IND_STATUTS.forEach(function(st){totaux[st.id]=0;comptes[st.id]=0;});
 totaux.acalculer=0;comptes.acalculer=0;
 var versePartiel=0,duPartiel=0,avanceTotale=0;
 Object.keys(alloc.parClub).forEach(function(k){
  avanceTotale+=alloc.parClub[k].avance;});
 liste.forEach(function(t){
  if(t.date>CAL_TODAY)return;
  var a=alloc.parKey[calTournoiKey(t)];
  if(a.annule||a.salaire)return; /* exclu des compteurs et totaux */
  if(a.statut==="partiel"){
   totaux.partiel+=a.reste;comptes.partiel++;
   versePartiel+=a.verse;duPartiel+=(a.montant||0);
   totaux.recu+=a.verse;}
  else if(a.statut==="recu"){
   totaux.recu+=a.verse>0?a.verse:(a.montant||0);comptes.recu++;}
  else if(a.statut==="acalculer")comptes.acalculer++;
  else{totaux[a.statut]+=a.reste;comptes[a.statut]++;}});
 totaux.recu+=avanceTotale;
 var versementsTotal=versementsListe().reduce(function(n,v){
  return n+v.montant;},0);
 var sousTitres={acalculer:"Montant non saisi",
  aenvoyer:"Fiches non envoyées",
  attente:"Fiches envoyées, en attente",
  partiel:"Versé "+fmtEuros(versePartiel)+" sur "+
   fmtEuros(duPartiel),
  recu:"Sur le compte"+
   (versementsTotal>0?" · dont "+fmtEuros(versementsTotal)+
    " de versements de clubs":"")+
   (avanceTotale>0?" · avance "+fmtEuros(avanceTotale):"")};
 var topHTML="<div class='indtopbar'><span class='indtopwrap'>"+
  "<button type='button' class='indtopbtn' data-ind-menu "+
  "aria-expanded='"+!!indemOuverts.menu+"' "+
  "aria-haspopup='true'>Actions</button>"+
  (indemOuverts.menu?"<span class='indtopmenu' role='menu'>"+
   "<button type='button' role='menuitem' data-ind-panel='versement'>"+
   "Ajouter un versement d'un club</button>"+
   "<button type='button' role='menuitem' data-ind-panel='infos'>"+
   "Mes informations</button>"+
   "<button type='button' role='menuitem' data-ind-panel='clubs'>"+
   "Informations des clubs</button></span>":"")+
  "</span></div>";
 var panelHTML="";
 if(indemOuverts.panel==="versement")
  panelHTML=versementFormHTML();
 else if(indemOuverts.panel==="infos")
  panelHTML="<section class='indpanel' id='indPanel'>"+
   "<div class='indpanel-head'><h3>Mes informations</h3>"+
   "<button type='button' class='indfermer' "+
   "data-ind-panel-close>Fermer</button></div>"+
   mesInfosHTML()+"</section>";
 else if(indemOuverts.panel==="clubs")
  panelHTML="<section class='indpanel' id='indPanel'>"+
   "<div class='indpanel-head'><h3>Informations des clubs</h3>"+
   "<button type='button' class='indfermer' "+
   "data-ind-panel-close>Fermer</button></div>"+
   "<p class='mut small' style='margin:0 0 12px'>Touchez un club "+
   "pour renseigner son adresse, son e-mail, votre indemnité et "+
   "le prix des balles. Ensuite, la fiche et le bilan de ses "+
   "tournois se remplissent tout seuls.</p>"+
   CLUBS_INDEM.map(function(base){
    return clubFicheHTML(clubIndem(base.nom));}).join("")+
   fraisCommunsHTML()+"</section>";
 var parAnnee={};
 liste.forEach(function(t){
  if(t.date>CAL_TODAY)return;
  var an=t.date.slice(0,4),a=alloc.parKey[calTournoiKey(t)];
  if(a.annule||a.salaire)return; /* exclu du bilan annuel */
  if(!parAnnee[an])parAnnee[an]={du:0,verse:0,reste:0,acalculer:0};
  parAnnee[an].du+=(a.montant||0);
  if(!a.connu)parAnnee[an].acalculer++;
  parAnnee[an].verse+=a.statut==="recu"&&a.verse===0
   ?(a.montant||0):a.verse;
  parAnnee[an].reste+=a.reste;});
 var anneeHTML=Object.keys(parAnnee).sort().map(function(an){
  var y=parAnnee[an];
  return "<div class='indannee'><span class='indannee-titre'>"+
   "Bilan "+an+"</span>"+
   "<span class='indannee-chiffre'>Dû<b>"+fmtEuros(y.du)+
   "</b></span>"+
   "<span class='indannee-chiffre verse'>Versé<b>"+
   fmtEuros(y.verse)+"</b></span>"+
   "<span class='indannee-chiffre reste'>Reste dû<b>"+
   fmtEuros(y.reste)+"</b></span>"+
   (y.acalculer?"<span class='indannee-chiffre'>À calculer<b>"+
    y.acalculer+" tournoi"+(y.acalculer>1?"s":"")+"</b></span>":"")+
   (avanceTotale>0&&an===CAL_TODAY.slice(0,4)
    ?"<span class='indannee-chiffre'>Avance des clubs<b>"+
     fmtEuros(avanceTotale)+"</b></span>":"")+
   "</div>";}).join("");
 var totHTML=topHTML+panelHTML+anneeHTML+"<div class='indtot'>"+
  [{id:"acalculer",label:"À calculer"}].concat(IND_STATUTS)
  .map(function(st){
  var n=comptes[st.id];
  return "<div class='card "+st.id+"'>"+
   "<div class='indlab'>"+st.label.replace("✓ ","")+"</div>"+
   "<div class='kpi'>"+(st.id==="acalculer"
     ?comptes.acalculer:fmtEuros(totaux[st.id]))+"</div>"+
   "<div class='indsub'>"+sousTitres[st.id]+" · "+n+
   " tournoi"+(n>1?"s":"")+"</div></div>";}).join("")+"</div>"+
  versementsBlocHTML(alloc);
 /* Un bloc pliable par mois, du plus ancien au plus récent.
    Le mois en cours arrive ouvert, les autres repliés avec
    leur total et le détail par statut. */
 var mois=[],parMois={};
 liste.forEach(function(t){
  var cle=t.date.slice(0,7);
  if(!parMois[cle]){parMois[cle]={cle:cle,items:[]};mois.push(parMois[cle]);}
  parMois[cle].items.push(t);});
 /* Même logique que Mes tournois : mois en cours ouvert, les
    autres fermés ; si le mois en cours n'a aucun tournoi, le
    prochain mois à venir s'ouvre (à défaut le plus récent). */
 var cleCouranteIndem=CAL_TODAY.slice(0,7);
 var cleDefautIndem=null;
 mois.forEach(function(m){
  if(m.cle===cleCouranteIndem)cleDefautIndem=m.cle;});
 if(!cleDefautIndem){
  var futurs=mois.filter(function(m){return m.cle>cleCouranteIndem;});
  cleDefautIndem=futurs.length?futurs[0].cle:
   (mois.length?mois[mois.length-1].cle:null);}
 var moisHTML="<div class='indmonths'>"+mois.map(function(m){
  var p=m.cle.split("-");
  var nom=CAL_MOIS[+p[1]-1];
  nom=nom.charAt(0).toUpperCase()+nom.slice(1)+" "+p[0];
  var parStatut={},total=0,avenirConnu=0,nbACalculer=0,nbAnnules=0,nbSalaire=0;
  IND_STATUTS.forEach(function(st){parStatut[st.id]=0;});
  m.items.forEach(function(t){
   var a=alloc.parKey[calTournoiKey(t)];
   if(a.annule){nbAnnules++;return;} /* 0 €, hors total du mois */
   if(a.salaire){nbSalaire++;return;} /* dans le salaire, hors total */
   if(!a.connu){nbACalculer++;return;}
   total+=a.montant;
   if(t.date>CAL_TODAY){avenirConnu+=a.montant;return;}
   if(a.statut==="partiel"){
    parStatut.partiel+=a.reste;parStatut.recu+=a.verse;}
   else if(a.statut==="recu")
    parStatut.recu+=a.verse>0?a.verse:a.montant;
   else parStatut[a.statut]+=a.reste;});
  var pills=IND_STATUTS.filter(function(st){
   return parStatut[st.id]>0;}).map(function(st){
   return "<span class='indpill2 "+st.id+"'>"+
    st.label.replace("✓ ","")+" "+fmtEuros(parStatut[st.id])+
    "</span>";}).join("")+
   (avenirConnu>0?"<span class='indpill2 avenir'>À venir connu "+
    fmtEuros(avenirConnu)+"</span>":"")+
   (nbACalculer?"<span class='indpill2 acalculer'>À calculer · "+
    nbACalculer+"</span>":"")+
   (nbAnnules?"<span class='indpill2 annule'>"+nbAnnules+
    (nbAnnules===1?" annulé":" annulés")+" · 0,00 €</span>":"")+
   (nbSalaire?"<span class='indpill2 salaire'>"+nbSalaire+
    " dans le salaire · 0,00 €</span>":"");
  /* Détail du mois (à calculer / annulés / dans le salaire /
     statuts) : plus dans la barre, qui garde toujours la même
     hauteur et le même format. Une petite icône, le détail
     apparaît au survol de la souris et disparaît quand elle
     part ; au toucher, un appui l'ouvre, un autre le ferme. */
  var infoMois=pills
   ?"<span class='indmonth-info' tabindex='0' role='button' "+
    "aria-label='Détail du mois "+nom+"' title='Détail du mois'>"+
    "<span class='indmonth-info-ico' aria-hidden='true'>i</span>"+
    "<span class='indmonth-pop' role='tooltip'>"+pills+
    "</span></span>"
   :"<span class='indmonth-info vide' aria-hidden='true'></span>";
  var cleOuvert="mois-"+m.cle;
  var ouvert=cleOuvert in indemOuverts
   ?indemOuverts[cleOuvert]:m.cle===cleDefautIndem;
  return "<details class='indmonth' data-indem-fold='"+cleOuvert+"'"+
   (ouvert?" open":"")+"><summary>"+
   moisPastilleHTML(m.cle)+
   "<span class='indmonth-title'><span class='indmonth-name'>"+
   nom+"</span> "+
   "<span class='indmonth-count'>· "+m.items.length+
   " tournoi"+(m.items.length>1?"s":"")+"</span></span>"+
   infoMois+
   "<span class='indmonth-total'><b>"+fmtEuros(total)+"</b>"+
   "<span>total connu du mois</span></span>"+
   (m.items.some(function(t){
     var a2=alloc.parKey[calTournoiKey(t)];
     return !a2.annule&&!a2.salaire;})
    ?boutonBilanMoisHTML(m,nom)
    :"<span class='indmonth-bilan-vide' aria-hidden='true'></span>")+
   "<span class='indmonth-chev mois-chev' aria-hidden='true'>›</span>"+
   "</summary>"+
   detailBilanMoisHTML(m,alloc,nom)+
   "<div class='indcards'>"+
   m.items.map(indCarteHTML).join("")+
   "</div></details>";}).join("")+"</div>";
 zone.innerHTML=totHTML+moisHTML;
 initSignature();
}
document.addEventListener("click",function(e){
 var bb=e.target.closest("[data-bilan-mois]");
 if(bb){
  e.preventDefault();e.stopPropagation();
  var cleB=bb.getAttribute("data-bilan-mois");
  var ouvertB=!indemOuverts["bilan-"+cleB];
  indemOuverts["bilan-"+cleB]=ouvertB;
  bb.setAttribute("aria-expanded",String(ouvertB));
  var panB=document.getElementById("bilan-"+cleB);
  if(panB)panB.hidden=!ouvertB;
  if(ouvertB){
   var detB=bb.closest("details.indmonth");
   if(detB&&!detB.open){detB.open=true;
    indemOuverts["mois-"+cleB]=true;}}
  return;}
 var mb=e.target.closest("[data-ind-menu]");
 if(mb){indemOuverts.menu=!indemOuverts.menu;renderIndemnites();
  return;}
 var pb=e.target.closest("[data-ind-panel]");
 if(pb){indemOuverts.panel=pb.getAttribute("data-ind-panel");
  if(indemOuverts.panel==="versement"){
   var allocV=indAllocCache||allocationIndemnites();
   var clubReste=Object.keys(allocV.parClub).map(function(k){
    return allocV.parClub[k];}).filter(function(c){
    return c.reste>0;}).sort(function(a,b2){
    return b2.reste-a.reste;})[0];
   if(clubReste)versementForm.club=clubReste.nom;}
  indemOuverts.menu=false;
  if(indemOuverts.panel==="infos")indemOuverts.infos=true;
  renderIndemnites();
  var pan=document.getElementById("indPanel");
  if(pan)pan.scrollIntoView({behavior:"smooth",block:"start"});
  return;}
 if(e.target.closest("[data-ind-panel-close]")){
  indemOuverts.panel="";renderIndemnites();return;}
 if(indemOuverts.menu&&!e.target.closest(".indtopwrap")){
  indemOuverts.menu=false;
  var menuEl=document.querySelector(".indtopmenu");
  if(menuEl)menuEl.remove();
  var btnEl=document.querySelector("[data-ind-menu]");
  if(btnEl)btnEl.setAttribute("aria-expanded","false");}
 var vaj=e.target.closest("[data-versement-ajouter]");
 if(vaj){
  var clubV=vaj.getAttribute("data-versement-ajouter");
  if(!clubV){
   var avecReste=Object.keys((indAllocCache||
    allocationIndemnites()).parClub).map(function(k){
    return indAllocCache.parClub[k];}).filter(function(c){
    return c.reste>0;}).sort(function(a,b2){
    return b2.reste-a.reste;})[0];
   clubV=avecReste?avecReste.nom:"USC Lésigny";}
  versementForm={club:clubV,montant:"",date:CAL_TODAY};
  indemOuverts.panel="versement";indemOuverts.menu=false;
  renderIndemnites();
  var panV=document.getElementById("indPanel");
  if(panV)panV.scrollIntoView({behavior:"smooth",block:"start"});
  var inpV=document.getElementById("versementMontant");
  if(inpV)inpV.focus();
  return;}
 if(e.target.closest("[data-versement-enregistrer]")){
  var clubE=document.getElementById("versementClub").value;
  var montE=arrondi2(parseFloat(String(
   document.getElementById("versementMontant").value)
   .replace(",","."))||0);
  var dateE=document.getElementById("versementDate").value||CAL_TODAY;
  if(!(montE>0)){
   toast("Entrez le montant versé par le club, par exemple 450.");
   document.getElementById("versementMontant").focus();return;}
  if(!Array.isArray(indemnitesState.versements))
   indemnitesState.versements=[];
  indemnitesState.versements.push({id:"v"+Date.now(),
   club:clubE,montant:montE,date:dateE});
  indemOuverts.panel="";indemOuverts["reste-club"]=true;
  renderIndemnites();saveState();
  var resteE=indAllocCache.parClub[clubE]
   ?indAllocCache.parClub[clubE].reste:0;
  toast("Versement de "+fmtEuros(montE)+" de "+clubE+
   " enregistré : reste dû "+fmtEuros(resteE)+", sauvegardé.");
  var blocE=document.getElementById("verseBloc");
  if(blocE)blocE.scrollIntoView({behavior:"smooth",block:"start"});
  return;}
 var vsup=e.target.closest("[data-versement-supprimer]");
 if(vsup){
  var idSup=vsup.getAttribute("data-versement-supprimer");
  var avantSup=versementsListe().filter(function(v){
   return v.id===idSup;})[0];
  confirmerAction({
   titre:"Supprimer ce versement ?",
   texte:(avantSup?"Versement de "+fmtEuros(avantSup.montant)+
    " de "+avantSup.club+". ":"")+
    "Les totaux et le reste dû seront recalculés. "+
    "Annuler en haut pourra défaire.",
   oui:"Oui, supprimer le versement",non:"Non, garder le versement",
   onOui:function(){
    indemnitesState.versements=versementsListe().filter(function(v){
     return v.id!==idSup;});
    renderIndemnites();saveState();
    toast("Versement supprimé, sauvegardé.");}});
  return;}
 if(e.target.closest("[data-ind-exception]"))return;
 var b=e.target.closest("[data-ind-statut]");
 if(b){
  var key=b.getAttribute("data-ind-statut");
  var t=calTournoiByKey(key);if(!t)return;
  if(tournoiAnnule(t)){toast("Tournoi annulé : aucune indemnité.");return;}
  if(tournoiDansSalaire(t)){toast("Lésigny, dans le salaire : aucune indemnité. Cochez « Indemnité pour ce tournoi » si celui-ci est une exception.");return;}
  var ind=indemnitePour(t);
  var allocS=allocPour(t);
  if(allocS.verse>0){
   var blocS=document.getElementById("verseBloc");
   if(blocS){blocS.open=true;indemOuverts["reste-club"]=true;
    blocS.scrollIntoView({behavior:"smooth",block:"start"});}
   toast(allocS.statut==="partiel"
    ?"Payé en partie : versé "+fmtEuros(allocS.verse)+" sur "+
     fmtEuros(allocS.montant)+", reste dû "+fmtEuros(allocS.reste)+"."
    :"Payé par un versement de "+allocS.club+".");
   return;}
  if(!ind.connu){
   toast("Montant à calculer d'abord : saisissez-le dans la "+
    "case, ou ouvrez la fiche du tournoi. Rien n'est inventé.");
   var champM=document.querySelector(
    "[data-ind-montant='"+key+"']");
   if(champM)champM.focus();
   return;}
  var suivant=indStatut(ind.statut).suivant;
  indemnitesState.byKey[key]={montant:ind.montant,statut:suivant};
  renderIndemnites();saveState();
  toast(suivant==="attente"
   ?"Fiche marquée envoyée : en attente du paiement, sauvegardé."
   :suivant==="recu"?"Argent reçu, sauvegardé."
   :"Repassé en « À envoyer », sauvegardé.");
  return;}
 if(e.target.closest("[data-ind-montant]"))return;
 var fb=e.target.closest("[data-ind-fiche]");
 if(fb){
  var t2=calTournoiByKey(fb.getAttribute("data-ind-fiche"));
  if(!t2)return;
  if(tournoiAnnule(t2)){toast("Tournoi annulé : aucune indemnité, pas de fiche à envoyer.");return;}
  if(tournoiDansSalaire(t2)){toast("Lésigny, dans le salaire : aucune indemnité, pas de fiche à envoyer.");return;}
  clubsIndemState.fiche.club=clubIndemNom(t2.club);
  clubsIndemState.fiche.cat=t2.cat;
  clubsIndemState.fiche.tournoiKey=calTournoiKey(t2);
  indemTournoiOuvert=calTournoiKey(t2);
  renderIndemnites();saveState();
  var card=document.getElementById("ficheIndemCard");
  if(card)card.scrollIntoView({behavior:"smooth",block:"start"});
  toast("Fiche "+t2.cat+" — "+t2.club+" : calcul automatique selon ce club.");
  return;}
 var ab=e.target.closest("[data-fiche-action]");
 if(!ab)return;
 var action=ab.getAttribute("data-fiche-action");
 var ff2=clubsIndemState.fiche;
 if(action==="onglet-fiche"||action==="onglet-bilan"){
  ff2.onglet=action==="onglet-bilan"?"bilan":"fiche";
  renderIndemnites();saveState();}
 else if(action==="imprimer"){telechargerFiche();}
 else if(action==="copier-fiche"){
  indemOuverts.actions=false;refreshIndemZones();
  copierTexteIndem(ficheTexte(),"Fiche");}
 else if(action==="copier-bilan"){
  indemOuverts.actions=false;refreshIndemZones();
  copierTexteIndem(bilanTexte(),"Bilan");}
 else if(action==="copier-mail-riche"){copierMailRiche();}
 else if(action==="copier-mail"){
  copierTexteIndem(ficheTexte()+
   (ff2.apercu==="fiche+bilan"?"\n\n"+bilanTexte():""),"Mail");}
 else if(action==="envoyer-fiche"||action==="envoyer-bilan"){
  ff2.apercu=action==="envoyer-bilan"?"fiche+bilan":"fiche";
  if(action==="envoyer-bilan"&&ff2.onglet!=="fiche"){
   renderIndemnites();saveState();
   var ap=document.querySelector(".indapercu");
   if(ap)ap.scrollIntoView({behavior:"smooth",block:"start"});
  }else{refreshIndemZones();saveState();
   var ap2=document.querySelector(".indapercu");
   if(ap2)ap2.scrollIntoView({behavior:"smooth",block:"start"});}
  toast("Aperçu prêt : rien n'est envoyé tant que vous ne cliquez pas.");}
 else if(action==="fermer-apercu"){
  ff2.apercu="";refreshIndemZones();saveState();}
 else if(action==="fermer-fiche"){
  indemTournoiOuvert="";renderIndemnites();}
 else if(action==="signature-effacer"){
  ff2.signature="";indemOuverts.infos=true;
  indemOuverts.panel="infos";
  renderIndemnites();saveState();
  toast("Signature effacée : dessinez la nouvelle.");}
 else if(action==="infos-modifier"){
  indemOuverts.infos=true;indemOuverts.panel="infos";
  renderIndemnites();}
 else if(action==="infos-termine"){
  indemOuverts.infos=false;renderIndemnites();saveState();
  toast("Mes informations enregistrées et sauvegardées.");}
 else if(action==="signature-voir"){
  var cv2=document.getElementById("sigCanvas");
  if(cv2)cv2.scrollIntoView({behavior:"smooth",block:"center"});}
 else if(action==="modifier-club"){
  indemOuverts.panel="clubs";indemOuverts.menu=false;
  clubsIndemOuverts[ff2.club]=true;
  renderIndemnites();
  var pan2=document.getElementById("indPanel");
  if(pan2)pan2.scrollIntoView({behavior:"smooth",block:"start"});}
 else if(action==="actions"){
  indemOuverts.actions=!indemOuverts.actions;
  refreshIndemZones();}
 else if(action==="voir-mail"){
  ff2.apercu=ff2.apercu||"fiche";
  refreshIndemZones();saveState();
  var ap3=document.querySelector(".indapercu");
  if(ap3)ap3.scrollIntoView({behavior:"smooth",block:"start"});}
 else if(action==="comment"){
  indemOuverts.comment=!indemOuverts.comment;
  refreshIndemZones();}
 else if(action==="recu"){
  if(clubsIndemState.fiche.tournoiKey&&
     clubsIndemState.fiche.tournoiKey!==openTournoiKey){
   toast("Ouvrez d'abord ce tournoi dans Calendrier, vue Liste : le "+
    "calcul se fait sur ses équipes, pas sur un autre tournoi.");
   return;}
  var inpR=document.getElementById("ficheRecuLe");
  ff2.recuLe=(inpR&&inpR.value)||new Date().toISOString().slice(0,10);
  var tR=tournoiFiche();
  var allocR=tR?allocPour(tR):null;
  if(tR&&allocR&&allocR.verse>0&&allocR.reste>0){
   if(!Array.isArray(indemnitesState.versements))
    indemnitesState.versements=[];
   indemnitesState.versements.push({id:"v"+Date.now(),
    club:allocR.club,montant:allocR.reste,date:ff2.recuLe});}
  else if(tR)indemnitesState.byKey[calTournoiKey(tR)]={
   montant:Math.round(calculFiche().indemnite*100)/100,statut:"recu"};
  renderIndemnites();saveState();
  toast("Argent reçu le "+dateFrLongue(ff2.recuLe)+", sauvegardé.");}
 else if(action==="recu-annuler"){
  ff2.recuLe="";renderIndemnites();saveState();
  toast("Mention « argent reçu » retirée.");}
 else if(action==="reporter"){
  var key2=clubsIndemState.fiche.tournoiKey;
  var t3=key2?calTournoiByKey(key2):null;
  if(!t3)return;
  if(key2!==openTournoiKey||!TEAMS.length){
   toast("Ouvrez d'abord ce tournoi dans Calendrier, vue Liste, avec "+
    "ses équipes constituées : le total se calcule sur elles.");
   return;}
  var ind3=indemnitePour(t3);
  var total=Math.round(calculFiche().indemnite*100)/100;
  indemnitesState.byKey[key2]={montant:total,
   statut:ind3.statut==="acalculer"?"aenvoyer":ind3.statut};
  renderIndemnites();saveState();
  toast("Total reporté dans la liste : "+fmtEuros(total)+", sauvegardé.");}

});
document.addEventListener("input",function(e){
 var vf=e.target.closest("[data-versement-form]");
 if(vf){
  versementForm[vf.getAttribute("data-versement-form")]=vf.value;
  var apV=document.getElementById("versementApercu");
  if(apV)apV.innerHTML=versementApercuTxt(versementForm.club,
   parseFloat(String(versementForm.montant).replace(",","."))||0);
  return;}
 var inp=e.target.closest("[data-fiche-field]");
 if(!inp)return;
 var champ=inp.getAttribute("data-fiche-field");
 if(champ!=="fraisPadelMatch"&&champ!=="fraisPaiement")return;
 clubsIndemState.fiche[champ]=
  Math.max(0,parseFloat(String(inp.value).replace(",","."))||0);
 refreshIndemZones();
 saveState(true);});
document.addEventListener("change",function(e){
 var ex=e.target.closest("[data-ind-exception]");
 if(ex){
  var keyEx=ex.getAttribute("data-ind-exception");
  var tEx=calTournoiByKey(keyEx);if(!tEx||!tournoiLesigny(tEx))return;
  var detailEx=tournoiDetailFor(keyEx);
  if(ex.checked)detailEx.indemniteException=true;
  else delete detailEx.indemniteException;
  if(!ex.checked&&indemTournoiOuvert===keyEx)indemTournoiOuvert="";
  indAllocCache=null;
  renderIndemnites();
  if(typeof renderMesClubs==="function")renderMesClubs();
  saveState();
  toast(ex.checked
   ?"Exception Lésigny : ce tournoi aura une indemnité, sauvegardé. Annuler en haut peut défaire."
   :"Lésigny, dans le salaire : aucune indemnité pour ce tournoi, sauvegardé. Annuler en haut peut défaire.");
  return;}
 var ve=e.target.closest("[data-versement-field]");
 if(ve){
  var idVe=ve.getAttribute("data-versement-id");
  var champVe=ve.getAttribute("data-versement-field");
  var listeVe=versementsListe();
  var vVe=listeVe.filter(function(v){return v.id===idVe;})[0];
  if(!vVe)return;
  if(champVe==="montant"){
   var montVe=arrondi2(parseFloat(String(ve.value)
    .replace(",","."))||0);
   if(!(montVe>0)){renderIndemnites();
    toast("Le montant du versement doit être supérieur à 0 €.");
    return;}
   vVe.montant=montVe;}
  else if(champVe==="date"&&ve.value)vVe.date=ve.value;
  else if(champVe==="club")vVe.club=clubIndemNom(ve.value);
  indemnitesState.versements=listeVe;
  renderIndemnites();saveState();
  var resteVe=indAllocCache.parClub[vVe.club]
   ?indAllocCache.parClub[vVe.club].reste:0;
  toast("Versement mis à jour : reste dû "+fmtEuros(resteVe)+
   " pour "+vVe.club+", sauvegardé.");
  return;}
 var inp=e.target.closest("[data-ind-montant]");
 if(inp){
  var key=inp.getAttribute("data-ind-montant");
  var t=calTournoiByKey(key);if(!t)return;
  if(tournoiAnnule(t)){renderIndemnites();
   toast("Tournoi annulé : aucune indemnité.");return;}
  if(tournoiDansSalaire(t)){renderIndemnites();
   toast("Lésigny, dans le salaire : aucune indemnité.");return;}
  var ind=indemnitePour(t);
  if(String(inp.value).trim()===""||
     isNaN(parseFloat(String(inp.value).replace(",",".")))){
   indemnitesState.byKey[key]={statut:"acalculer"};
   renderIndemnites();saveState();
   toast("Montant effacé : indemnité à calculer, sauvegardé.");
   return;}
  var v=Math.max(0,Math.round(
   parseFloat(String(inp.value).replace(",","."))*100)/100);
  indemnitesState.byKey[key]={montant:v,
   statut:ind.statut==="acalculer"?"aenvoyer":ind.statut};
  renderIndemnites();saveState();
  toast("Indemnité mise à jour : "+fmtEuros(v)+", sauvegardée.");
  return;}
 var mf=e.target.closest("[data-moi-field]");
 if(mf){
  if(!clubsIndemState.fiche.moi)clubsIndemState.fiche.moi={};
  clubsIndemState.fiche.moi[mf.getAttribute("data-moi-field")]=
   mf.value.trim();
  refreshIndemZones();saveState();
  toast("Mes informations mises à jour et sauvegardées.");
  return;}
 var ff=e.target.closest("[data-fiche-field]");
 if(ff){
  var champF=ff.getAttribute("data-fiche-field");
  if(champF==="club"||champF==="cat"){
   clubsIndemState.fiche[champF]=ff.value;
   if(champF==="club"){clubsIndemState.fiche.tournoiKey="";
    clubsIndemState.fiche.recuLe="";}
   renderIndemnites();saveState();}
  else if(champF==="formePaiement"){
   clubsIndemState.fiche.formePaiement=ff.value;
   refreshIndemZones();saveState();}
  return;}
 var cf=e.target.closest("[data-club-field]");
 if(cf){
  var nom=cf.getAttribute("data-club-nom");
  var champC=cf.getAttribute("data-club-field");
  if(!clubsIndemState.clubs[nom])clubsIndemState.clubs[nom]={};
  if(champC==="horsBilan")
   clubsIndemState.clubs[nom][champC]=cf.value==="oui";
  else if(champC==="prixJoueur"||champC==="tubePrix")
   clubsIndemState.clubs[nom][champC]=cf.value===""
    ?"":Math.max(0,parseFloat(cf.value)||0);
  else clubsIndemState.clubs[nom][champC]=cf.value.trim();
  renderIndemnites();saveState();
  toast("Fiche "+nom+" mise à jour et sauvegardée.");
  return;}
 var fr=e.target.closest("[data-frais-field]");
 if(fr){
  clubsIndemState.frais[fr.getAttribute("data-frais-field")]=
   Math.max(0,parseFloat(fr.value)||0);
  renderIndemnites();saveState();
  toast("Frais communs mis à jour et sauvegardés.");}});

/* ================= Rendu et navigation ================= */
var navEl=document.getElementById("nav"),screensEl=document.getElementById("screens");
var SECTIONS=[
 {group:"Mes clubs",first:"afaire",simple:true},
 {group:"Tournois",first:"calendrier"},
 {group:"Mes indemnités",first:"indemnites",simple:true},
 {group:"Communication",first:"tousjoueurs"},
 {group:"Plus",first:"joueur"},
 {group:"Vue TV",first:"tv",simple:true},
 {group:"Réglages",first:"reglages",simple:true}];
/* Sous-onglets dépliés dans le menu de gauche, sous leur partie */
/* Mes clubs n'a plus de sous-onglets : la liste des clubs suffit,
   on déplie un club pour travailler dedans. */
var BUREAU_TABS=[];
navEl.innerHTML=SECTIONS.map(function(sec,i){
 /* Titre simple, sans sous-menus ni flèche : Mes clubs et Calendrier.
    Titre seul, aucun sous-titre, aucun chiffre. */
 if(sec.simple){
  return "<div class='navsec' data-navsec='"+sec.group+"'>"+
   "<div class='navhead'>"+
   "<button class='navbtn main navtitle' type='button' data-section='"+sec.group+"'"+
   " aria-label='Aller à "+sec.group+"'>"+
   "<span class='nt'>"+sec.group+"</span>"+
   "</button></div></div>";}
 var subs="";
 {
  var siblings=SCREENS.filter(function(s){
   return s.group===sec.group&&s.id!=="accueil"&&
    s.id!=="aideformule"&&s.id!=="mestournois";});
  /* Suite du tournoi sélectionné, dans l'ordre du travail :
     Équipes, Poules, Tableau final, Planning, Classement
     final, Convocation. */
  if(sec.group==="Tournois"){
   var ordreTournois=["calendrier","creation",
    "equipes","poules","tirage","planning","classement",
    "convocations"];
   siblings.sort(function(a,b){
    return ordreTournois.indexOf(a.id)-
     ordreTournois.indexOf(b.id);});}
  subs=siblings.map(function(s){
   var item="<button class='subitem' type='button' data-nav='"+s.id+"'"+
    (TOURNOI_TABS.indexOf(s.id)>=0?" hidden":"")+
    "><span>"+s.label+"</span></button>";
   return item;}).join("");
  if(sec.group==="Plus"){
   subs+="<a class='subitem moja-link' href='https://moja.fft.fr'"+
    " target='_blank' rel='noopener noreferrer'"+
    " aria-label='Ouvrir Moja, le site de la FFT, dans un nouvel onglet'>"+
    "<span>Moja — site FFT ↗</span></a>";}
  if(sec.group==="Tournois"){
   /* Tournoi sélectionné : son nom en tête du sous-menu, et le
      retour vers Mes tournois pour sortir, en bas. */
   subs="<div class='navtournoi' id='navTournoiOuvert' hidden>"+
    "<span class='nt-logo' id='navTournoiLogo'></span>"+
    "<span class='nt-name' id='navTournoiName'></span>"+
    "<span class='nt-date' id='navTournoiDate'></span></div>"+subs+
    "<button class='subitem navretour' type='button'"+
    " data-nav='calendrier' id='navRetourTournois' hidden>"+
    "<span>← Calendrier</span></button>";}
 }
 var open=false;
 return "<div class='navsec"+(open?" open":"")+"' data-navsec='"+sec.group+"'>"+
  "<div class='navhead'>"+
  "<button class='navbtn main navtitle' type='button' data-section='"+sec.group+"'"+
  " aria-label='Aller à "+sec.group+"'>"+
  "<span class='nt'>"+sec.group+"</span></button>"+
  "<button class='navtoggle' type='button' data-navtoggle='"+sec.group+"'"+
  " aria-expanded='"+(open?"true":"false")+"' aria-controls='navsubs-"+i+"'"+
  " aria-label='"+(open?"Plier":"Déplier")+" les sous-menus de "+sec.group+"'>"+
  "<span class='chev' aria-hidden='true'>›</span></button></div>"+
  "<div class='navsubs' id='navsubs-"+i+"'><div class='navsubs-inner'>"+subs+"</div></div></div>";}).join("");
/* Pliage / dépliage par la flèche : indépendant pour chaque titre, sans
   changer l'écran affiché à droite. Le titre, lui, navigue toujours
   (voir le gestionnaire de clic). L'état est sauvegardé aussitôt par la
   sauvegarde immédiate (voir collectState). */
function setNavOpen(secEl,open){
 if(!secEl||!secEl.querySelector("[data-navtoggle]"))return;
 secEl.classList.toggle("open",!!open);
 var btn=secEl.querySelector("[data-navtoggle]");
 if(btn){btn.setAttribute("aria-expanded",open?"true":"false");
  btn.setAttribute("aria-label",(open?"Plier":"Déplier")+
   " les sous-menus de "+secEl.getAttribute("data-navsec"));}
 var subs=secEl.querySelector(".navsubs");
 if(subs){
  if(open){subs.removeAttribute("inert");subs.removeAttribute("aria-hidden");}
  else{subs.setAttribute("inert","");subs.setAttribute("aria-hidden","true");}
 }
}
document.querySelectorAll("[data-navsec]").forEach(function(el){
 setNavOpen(el,el.classList.contains("open"));});
screensEl.innerHTML=SCREENS.map(function(s){
 return "<section class='screen' id='screen-"+s.id+"' aria-label='"+s.label+"'>"+s.html+"</section>";}).join("");
renderCalendar();
renderIndemnites();
renderReglement();
renderSauvegardes();
renderAideFormule("aideZone","aide");
renderPlanning();
renderMesTournois();
renderOpenTournoi();
if(typeof renderMesClubs==="function")renderMesClubs();
updateCreation();
var current=0;
/* Historique pour « Retour » et pile d'actions pour « Annuler » */
var navStack=[],navReady=false,goingBack=false,undoStack=[],suppressUndo=false;
function toast(msg,ms){var t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");
 clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove("show");},ms||3400);}
function currentBureauTab(){
 var clubs=document.querySelector("[data-bureau-panel='clubs']");
 if(clubs&&!clubs.hidden)return "clubs";
 var bt=document.querySelector("[data-bureau-tab].on");
 return bt?bt.getAttribute("data-bureau-tab"):"clubs";}
function screenLabel(id){
 if(id==="score"||id==="jourj")id="poules";
 if(id==="import")id="equipes";
 if(id==="tirage"&&typeof libelleTableauTournoi==="function")
  return libelleTableauTournoi(
   openTournoiKey?calTournoiByKey(openTournoiKey):null);
 var s=SCREENS.filter(function(x){return x.id===id;})[0];
 return s?s.label:id;}
function retourLabel(entry){
 if(entry.id==="afaire"&&entry.tab){
  var tab=BUREAU_TABS.filter(function(t){return t[0]===entry.tab;})[0];
  if(tab)return "Mes clubs — "+tab[1];}
 return screenLabel(entry.id);}
function updateWorkTools(){
 var rb=document.getElementById("btnRetour"),ab=document.getElementById("btnAnnuler");
 if(!rb||!ab)return;
 var prev=navStack[navStack.length-1];
 rb.disabled=!prev;
 document.getElementById("retourSub").textContent=prev
  ?"Vers "+retourLabel(prev):"Aucune page précédente";
 rb.setAttribute("aria-label",prev?"Retour à "+retourLabel(prev):"Retour, aucune page précédente");
 var last=undoStack[undoStack.length-1];
 ab.disabled=!last;
 document.getElementById("annulerSub").textContent=last
  ?"Défaire "+last.label:"Rien à annuler";
 ab.setAttribute("aria-label",last?"Annuler "+last.label:"Annuler, rien à annuler");
}
var calMode="calendrier";
function setCalMode(mode){
 calMode=mode==="liste"?"liste":"calendrier";
 document.querySelectorAll("[data-cal-mode]").forEach(function(b){
  var on=b.getAttribute("data-cal-mode")===calMode;
  b.classList.toggle("on",on);
  b.setAttribute("aria-pressed",on?"true":"false");});
 var liste=document.getElementById("calModeListe");
 var cal=document.getElementById("calModeCal");
 if(liste)liste.hidden=calMode!=="liste";
 if(cal)cal.hidden=calMode!=="calendrier";
 if(calMode==="liste")renderMesTournois();}
document.addEventListener("click",function(e){
 var b=e.target.closest("[data-cal-mode]");
 if(b)setCalMode(b.getAttribute("data-cal-mode"));});
function show(id){
 if(id==="mestournois"){id="calendrier";setCalMode("liste");}
 if(id==="score"||id==="jourj")id="poules";
 if(id==="import")id="equipes";
 /* Quitter Nouveau tournoi termine le brouillon en cours
    (Aide formule fait partie du même brouillon). En y
    revenant, le prochain toucher catégorie / club / date
    crée un autre tournoi, il ne modifie pas le précédent
    en silence. Le tournoi déjà enregistré, lui, reste
    dans Calendrier et Mes tournois. */
 if(typeof creationAuto!=="undefined"&&creationAuto&&
    (SCREENS[current].id==="creation"||
     SCREENS[current].id==="aideformule")&&
    id!=="creation"&&id!=="aideformule")
  resetCreationAuto();
 /* Règle stricte : sur Nouveau tournoi et sur Mes tournois, aucun
    tournoi n'est sélectionné, même si un tournoi était ouvert avant.
    Sous Tournois, seuls Nouveau tournoi et Mes tournois apparaissent.
    Équipes, Poules, Tableau final et Planning ne
    réapparaissent qu'après un clic sur un tournoi précis dans
    Mes tournois (ou sa création depuis le Calendrier). */
 if((id==="calendrier"||id==="creation"||id==="aideformule"||
     id==="mestournois")&&openTournoiKey){
  openTournoiKey=null;
  /* Le compartiment de travail est vidé aussi : les écrans
     généraux ne montrent plus les équipes du dernier tournoi. */
  if(typeof chargerBucket==="function")chargerBucket(null);
  openTournoiKey=null;
  renderOpenTournoi();renderMesTournois();
  openTournoiKey=null;}
 /* Équipes, Poules, Tableau final et Planning n'existent que
    pour un tournoi sélectionné : sans tournoi sélectionné, on revient à
    Mes tournois. */
 if(TOURNOI_TABS.indexOf(id)>=0&&!openTournoiKey)id="calendrier";
 if(id==="poules"&&openTournoiKey&&
    !poulesReellesTournoi(calTournoiByKey(openTournoiKey)))
  id="tirage";
 if(id==="tirage"&&openTournoiKey&&
    typeof poulesPuisPoules==="function"&&poulesPuisPoules())
  id="poules";
 var idx=SCREENS.findIndex(function(s){return s.id===id;});
 if(idx<0)idx=0;
 if(navReady&&!goingBack&&SCREENS[current].id!==SCREENS[idx].id){
  navStack.push({id:SCREENS[current].id,tab:currentBureauTab()});
  if(navStack.length>50)navStack.shift();}
 current=idx;
 document.querySelectorAll(".screen").forEach(function(el,i){el.classList.toggle("on",i===idx);});
 document.querySelectorAll("[data-section]").forEach(function(el){
  el.classList.toggle("on",el.getAttribute("data-section")===SCREENS[idx].group);});
 document.querySelectorAll("[data-navsec]").forEach(function(el){
  el.classList.toggle("on",el.getAttribute("data-navsec")===SCREENS[idx].group);});
 /* Naviguer par un sous-menu ou un bouton de page ne force pas le pliage :
    chaque titre reste plié ou déplié comme Yann l'a laissé. Seul le clic
    sur un titre principal déplie sa partie, en y amenant toujours. */
 document.querySelectorAll(".subitem[data-nav]").forEach(function(el){
  var on=el.getAttribute("data-nav")===SCREENS[idx].id;
  el.classList.toggle("on",on);
  if(on)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");});
 document.getElementById("topchip").textContent=
  screenLabel(SCREENS[idx].id);
 document.getElementById("side").classList.remove("open");
 document.getElementById("overlay").classList.remove("show");
 /* Arrivée en haut de page, d'un coup, sans défilement doux :
    le grand titre commence sous la barre Retour/Annuler, entièrement
    visible, jamais coupé par elle. Un défilement doux interrompu
    laissait la page à mi-hauteur, titre à moitié caché. */
 var racine=document.documentElement,defilDoux=racine.style.scrollBehavior;
 racine.style.scrollBehavior="auto";
 window.scrollTo(0,0);
 racine.style.scrollBehavior=defilDoux;
 /* L'écran vient d'apparaître : ajuster les noms à la largeur
    réelle des cartes, nom et prénom côte à côte, jamais coupés. */
 requestAnimationFrame(function(){
  if(typeof fitTeamNames==="function")fitTeamNames();});
 /* Tableau final vient d'apparaître : redessiner les traits
    de l'arbre à la taille réelle des cartes. */
 if(SCREENS[idx].id==="classement"&&
    typeof renderClassementFinal==="function")
  renderClassementFinal();
 if(SCREENS[idx].id==="convocations"&&
    typeof renderConvocation==="function")
  renderConvocation();
 if(SCREENS[idx].id==="communication"&&
    typeof renderComm==="function")
  renderComm();
 if(SCREENS[idx].id==="tousjoueurs"&&
    typeof renderTousJoueurs==="function")
  renderTousJoueurs();
 if(SCREENS[idx].id==="indemnites"){
  indemTournoiOuvert="";indemOuverts.menu=false;
  indemOuverts.panel="";renderIndemnites();}
 if(SCREENS[idx].id==="afaire"&&
    typeof renderMesClubs==="function")renderMesClubs();
 if(SCREENS[idx].id==="tv"&&
    typeof renderTV==="function")renderTV();
 if(SCREENS[idx].id==="joueur"&&
    typeof renderVueJoueur==="function")renderVueJoueur();
 if(SCREENS[idx].id==="stats"&&
    typeof renderStats==="function")renderStats();
 if(SCREENS[idx].id==="reglement")renderReglement();
 if(SCREENS[idx].id==="reglages")renderSauvegardes();
 if(SCREENS[idx].id==="aideformule")renderAideFormule("aideZone","aide");
 if(SCREENS[idx].id==="creation") if(SCREENS[idx].id==="tirage"&&
    typeof drawBracketConnectors==="function")
  requestAnimationFrame(drawBracketConnectors);
 updateWorkTools();
 updateFloatMenu();
}
document.addEventListener("click",function(e){
 var tog=e.target.closest("[data-navtoggle]");
 if(tog){var togEl=tog.closest("[data-navsec]");
  setNavOpen(togEl,!togEl.classList.contains("open"));return;}
 var sec=e.target.closest("[data-section]");
 if(sec){var group=sec.getAttribute("data-section");
  var section=SECTIONS.filter(function(x){return x.group===group;})[0];
  setNavOpen(sec.closest("[data-navsec]"),true);
  if(section){
   if(group==="Mes clubs"){
    var prevTab=currentBureauTab();
    if(navReady&&SCREENS[current].id==="afaire"&&prevTab!=="clubs"){
     navStack.push({id:"afaire",tab:prevTab});
     if(navStack.length>50)navStack.shift();}
    show("afaire");setBureauTab("clubs");updateWorkTools();
   }else if(group==="Tournois"){
    /* Aucun tournoi sélectionné : le titre Tournois amène à Mes
       tournois. Tournoi sélectionné : on reste dedans, sur son
       onglet actuel ou Équipes. Sortir se fait par le retour
       « ← Mes tournois » dans le sous-menu. */
    if(openTournoiKey)
     show(TOURNOI_TABS.indexOf(SCREENS[current].id)>=0
      ?SCREENS[current].id:"equipes");
    else show("calendrier");
   }else show(section.first);
  }
  return;}
 var nav=e.target.closest("[data-nav]");if(nav){show(nav.getAttribute("data-nav"));return;}
 var go=e.target.closest("[data-go]");
 if(go){show(go.getAttribute("data-go"));
  if(go.getAttribute("data-go")==="afaire"){setBureauTab("clubs");updateWorkTools();}
  var goPanel=go.getAttribute("data-go-panel");
  if(goPanel&&typeof indemOuverts!=="undefined"){
   indemOuverts.panel=goPanel;indemOuverts.menu=false;
   renderIndemnites();
   var panGo=document.getElementById("indPanel");
   if(panGo)panGo.scrollIntoView({block:"start"});}}
});
document.getElementById("burger").addEventListener("click",function(){
 document.querySelector(".app").classList.remove("menu-hidden");
 document.getElementById("side").classList.add("open");document.getElementById("overlay").classList.add("show");});
document.getElementById("hideMenu").addEventListener("click",function(){
 document.querySelector(".app").classList.add("menu-hidden");
 document.getElementById("side").classList.remove("open");
 document.getElementById("overlay").classList.remove("show");
 requestAnimationFrame(function(){fitTeamNames();});
 /* Plein écran : le menu flottant du bas se montre un instant pour
    signaler qu'il est là, puis disparaît. */
 flashFloatMenu();});
document.getElementById("showMenu").addEventListener("click",function(){
 document.querySelector(".app").classList.remove("menu-hidden");
 requestAnimationFrame(function(){fitTeamNames();});
 if(window.innerWidth<=1080){
  document.getElementById("side").classList.add("open");
  document.getElementById("overlay").classList.add("show");}});
document.getElementById("overlay").addEventListener("click",function(){
 document.getElementById("side").classList.remove("open");this.classList.remove("show");});
/* ================= Interactions ================= */
/* Mes clubs : "clubs" = la liste des clubs, page d'arrivée ;
   sinon une des quatre tâches à effectuer, en sous-menu. */
function setBureauTab(name){
 if(name!=="clubs"&&!BUREAU_TABS.some(function(t){return t[0]===name;}))name="clubs";
 document.querySelectorAll("[data-bureau-tab]").forEach(function(b){
  var on=b.getAttribute("data-bureau-tab")===name;
  b.classList.toggle("on",on);
  if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
 document.querySelectorAll("[data-bureau-panel]").forEach(function(p){
  p.hidden=p.getAttribute("data-bureau-panel")!==name;});
 var tab=BUREAU_TABS.filter(function(t){return t[0]===name;})[0];
 var title=document.getElementById("bureauTitle");
 if(title){title.hidden=!tab;
  if(tab)title.innerHTML="Tournois — <span>"+tab[1]+"</span>";}
 var versionbar=document.getElementById("segBureauVersion");
 if(versionbar)versionbar.hidden=!tab;
}
document.querySelectorAll("[data-bureau-tab]").forEach(function(b){
 b.addEventListener("click",function(){
  var name=this.getAttribute("data-bureau-tab"),prevTab=currentBureauTab();
  if(SCREENS[current].id!=="afaire")show("afaire");
  else if(navReady&&prevTab!==name){
   navStack.push({id:"afaire",tab:prevTab});
   if(navStack.length>50)navStack.shift();}
  setBureauTab(name);
  document.getElementById("side").classList.remove("open");
  document.getElementById("overlay").classList.remove("show");
  updateWorkTools();});});

/* Mes clubs : interrupteur Version A grandes cartes / Version B liste simple.
   Vaut pour les quatre tâches ; le choix est conservé par la sauvegarde
   immédiate (chaque clic sauvegarde, voir en bas de page). */
function setBureauVersion(v){
 v=v==="B"?"B":"A";
 document.querySelectorAll("#segBureauVersion button").forEach(function(b){
  var on=b.getAttribute("data-v")===v;
  b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");});
 document.querySelectorAll(".bureau-version-a").forEach(function(el){el.hidden=v!=="A";});
 document.querySelectorAll(".bureau-version-b").forEach(function(el){el.hidden=v!=="B";});
}
var segBureauEl=document.getElementById("segBureauVersion");
if(segBureauEl)segBureauEl.addEventListener("click",function(e){
 var b=e.target.closest("button");if(!b)return;
 setBureauVersion(b.getAttribute("data-v"));});


/* Calendrier : mois précédent / suivant, retour à aujourd'hui,
   copie du texte du mois affiché pour WhatsApp ou le mail. */
document.addEventListener("click",function(e){
 var navBtn=e.target.closest("[data-cal-nav]");
 if(navBtn){
  calMonth+=+navBtn.getAttribute("data-cal-nav");
  if(calMonth<0){calMonth=11;calYear--;}
  if(calMonth>11){calMonth=0;calYear++;}
  renderCalendar();return;}
 if(e.target.closest("[data-cal-today]")){
  CAL_TODAY=dateAujourdhuiISO();
  calYear=+CAL_TODAY.slice(0,4);
  calMonth=+CAL_TODAY.slice(5,7)-1;
  renderCalendar();return;}
});
document.getElementById("calCopy").addEventListener("click",function(){
 var btn=this,texte=document.getElementById("calPreview").value;
 function confirme(){
  btn.textContent="Copié ✓ Collez-le dans WhatsApp";
  var st=document.getElementById("calStatus");
  st.textContent="Calendrier copié. Collez-le dans WhatsApp ou dans un mail, il est prêt.";
  st.classList.add("show");
  toast("Calendrier copié — prêt à coller dans WhatsApp.");
  clearTimeout(btn._h);
  btn._h=setTimeout(function(){
   btn.textContent="Copier pour WhatsApp";
   st.classList.remove("show");},4200);}
 function secours(){
  var zone=document.getElementById("calPreview");
  zone.focus();zone.select();
  try{document.execCommand("copy");confirme();}
  catch(err){toast("Texte sélectionné : copiez-le avec le clic droit ou l'appui long.");}}
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(texte).then(confirme,secours);
 }else secours();
});
document.getElementById("calAccordCopy")
 .addEventListener("click",function(){
  var mails=[],vus={};
  tousJoueursData().filter(tjAccord).forEach(function(j){
   if(j.email&&!vus[j.email.toLowerCase()]){
    vus[j.email.toLowerCase()]=true;mails.push(j.email);}});
  var st=document.getElementById("calStatus");
  if(!mails.length){
   st.textContent="Aucun joueur avec Accord coché et e-mail "+
    "pour le moment : cochez l'accord dans Tous les joueurs, "+
    "seulement quand le joueur l'a donné.";
   st.classList.add("show");return;}
  function confirme(){
   st.textContent=mails.length+" e-mail"+(mails.length>1?"s":"")+
    " de joueurs avec accord copié"+(mails.length>1?"s":"")+
    " : collez-les en Cci (copie cachée), jamais en À ni en Cc.";
   st.classList.add("show");toast(st.textContent,7000);}
  if(navigator.clipboard&&navigator.clipboard.writeText)
   navigator.clipboard.writeText(mails.join(", "))
    .then(confirme,function(){toast("Copie impossible ici.");});
  else toast("Copie impossible ici.");});

/* Calendrier : « Clair » (par défaut, le calendrier actuel inchangé),
   « Sombre » (contraste inversé, fond bleu nuit) ou « Auto » (suit le
   réglage clair ou sombre de l'appareil, et bascule tout seul quand
   ce réglage change). Le tableau d'envoi juste en dessous bascule
   avec le calendrier, ensemble. Le choix est sauvegardé à l'instant
   (collectState), sans devenir une action à annuler : c'est un
   affichage, comme les versions. */
var calView="clair",calAlt=false;
var calDarkQuery=window.matchMedia
 ?window.matchMedia("(prefers-color-scheme: dark)"):null;
function setCalView(v){
 calView=(v==="sombre"||v==="auto")?v:"clair";
 calAlt=calView==="sombre"||
  (calView==="auto"&&!!(calDarkQuery&&calDarkQuery.matches));
 var wrap=document.getElementById("calWrap"),
     share=document.getElementById("calShare");
 if(wrap)wrap.classList.toggle("alt",calAlt);
 if(share)share.classList.toggle("alt",calAlt);
 document.querySelectorAll("[data-cal-view]").forEach(function(b){
  var actif=b.getAttribute("data-cal-view")===calView;
  b.classList.toggle("on",actif);
  b.setAttribute("aria-pressed",actif?"true":"false");});
}
document.addEventListener("click",function(e){
 var viewBtn=e.target.closest("[data-cal-view]");
 if(viewBtn)setCalView(viewBtn.getAttribute("data-cal-view"));
});
/* En « Auto », si l'iPad passe en mode sombre ou revient en clair,
   le calendrier et le tableau du dessous suivent aussitôt. */
if(calDarkQuery){
 var calAutoSuivi=function(){if(calView==="auto")setCalView("auto");};
 if(calDarkQuery.addEventListener)
  calDarkQuery.addEventListener("change",calAutoSuivi);
 else if(calDarkQuery.addListener)calDarkQuery.addListener(calAutoSuivi);
}

/* ---------- Fiche d'un tournoi du Calendrier ----------
   Un clic sur la pastille d'un tournoi ouvre sa fiche en fenêtre
   par-dessus le calendrier. Tout ce qui s'y renseigne — numéro du
   juge-arbitre, lien d'inscription Ten'Up, pistes — est sauvegardé
   à l'instant par la sauvegarde immédiate, comme le reste. */
var tdOpenKey=null,tdTrigger=null;
var TD_CLUB_COLORS={"Aldea Padel":"#4d7c0f","Carré Padel":"#6d28a8",
 "Coquelicot Padel":"#0e7490","Tennis & Padel Ozoir":"#b91c1c",
 "Tennis Padel Ozoir":"#b91c1c","USC Lésigny":"#0a2540"};
function tdDateComplete(t){
 var p=t.date.split("-"),d=new Date(+p[0],+p[1]-1,+p[2],12);
 var jour=CAL_JOURS[(d.getDay()+6)%7];
 return jour.charAt(0).toUpperCase()+jour.slice(1)+" "+(+p[2])+" "+
  CAL_MOIS[+p[1]-1]+" "+p[0];}
function tdGenreHTML(t){return genreBadge(t);}
/* Numéro français avec des espaces entre les paires : 06 12 34 56 78.
   Un numéro collé en +33 est gardé en +33 6 12 34 56 78. */
function formatPhoneFR(v){
 var s=String(v||"").trim();
 if(!s)return "";
 var plus=/^\+/.test(s)||/^00/.test(s.replace(/[\s.]/g,""));
 var digits=s.replace(/\D/g,"");
 if(plus&&digits.indexOf("00")===0)digits=digits.slice(2);
 if(plus&&digits.indexOf("33")===0){
  var reste=digits.slice(2,11);
  if(!reste)return "+33";
  var parts=[reste.charAt(0)];
  for(var i=1;i<reste.length;i+=2)parts.push(reste.slice(i,i+2));
  return "+33 "+parts.join(" ");}
 digits=digits.slice(0,10);
 var groupes=[];
 for(var j=0;j<digits.length;j+=2)groupes.push(digits.slice(j,j+2));
 return groupes.join(" ");}
function tdNormalizeLink(raw){
 var s=String(raw||"").trim();
 if(!s)return "";
 if(/\s/.test(s))return null;
 if(!/^https?:\/\//i.test(s)){
  if(s.indexOf(".")<0)return null;
  s="https://"+s;}
 try{var u=new URL(s);
  if(u.protocol!=="http:"&&u.protocol!=="https:")return null;
  return u.href;}catch(e){return null;}}
function tdRefreshLinkBtn(detail,t){
 var btn=document.getElementById("tdLinkBtn"),
     hint=document.getElementById("tdLinkHint");
 var url=tdNormalizeLink(t?tournoiLinkTenup(t,detail):detail.link);
 var verifBtn=t?tournoiTenupVerifie(t):null;
 btn.textContent=(verifBtn&&verifBtn.note&&!detail.link)
  ?"Voir la fiche Ten'Up":"S'inscrire sur Ten'Up";
 if(url){
  btn.href=url;btn.classList.remove("td-disabled");
  btn.removeAttribute("aria-disabled");
  hint.textContent=detail.link
   ?"Lien enregistré. Il partira avec les infos copiées pour WhatsApp."
   :"Lien Ten'Up vérifié de ce tournoi. Il partira avec les infos copiées pour WhatsApp.";
 }else{
  btn.href="#";btn.classList.add("td-disabled");
  btn.setAttribute("aria-disabled","true");
  hint.textContent=detail.link
   ?"Ce lien semble incomplet : vérifiez-le, puis le bouton s'activera."
   :"Le lien Ten'Up de ce tournoi, à coller une fois : il partira avec les infos copiées pour WhatsApp.";
 }
 return url;}
function renderTournoiDetail(){
 var t=calTournoiByKey(tdOpenKey);if(!t)return;
 var detail=tournoiDetailRead(tdOpenKey);
 var panel=document.getElementById("tdPanel");
 panel.style.setProperty("--td-club",TD_CLUB_COLORS[t.club]||"#0a2540");
 document.getElementById("tdLogo").innerHTML=clubLogo(t.club);
 document.getElementById("tdClub").textContent=t.club;
 document.getElementById("tdTitle").innerHTML=t.cat+tdGenreHTML(t);
 document.getElementById("tdDate").innerHTML="<b>"+tdDateComplete(t)+"</b>";
 document.getElementById("tdMomentLab").textContent="Horaires";
 document.getElementById("tdMoment").textContent=
  [tournoiHeureTxt(t),
   t.convocation?"Convocation à "+t.convocation.replace(":"," h ").replace(/^0/,""):""]
  .filter(Boolean).join(" · ")||"—";
 var phone=document.getElementById("tdPhone");
 if(phone.value!==jaPhone())phone.value=jaPhone();
 document.getElementById("tdPhoneHint").innerHTML=tournoiDetails.phone
  ?"<span class='td-saved'>Sauvegardé.</span> Il servira pour tous vos tournois."
  :"Votre numéro public Ten'Up. Modifiable, il servira pour tous vos tournois.";
 var emailJA=document.getElementById("tdEmailJA");
 if(emailJA&&emailJA.value!==jaEmail())emailJA.value=jaEmail();
 var cp=clubPublic(t.club);
 document.getElementById("tdClubAdresse").textContent=
  cp?cp.adresse:"À renseigner";
 document.getElementById("tdClubTel").textContent=
  cp?cp.tel+(cp.tel2?" / "+cp.tel2:""):"À renseigner";
 document.getElementById("tdClubEmail").textContent=
  cp&&cp.email?cp.email:"À renseigner";
 var verif=tournoiTenupVerifie(t);
 document.getElementById("tdTarifRow").hidden=!verif;
 if(verif)document.getElementById("tdTarif").textContent=
  "Tarif "+verif.tarif+(verif.balles?" · Balles "+verif.balles:"");
 var tdNoteRow=document.getElementById("tdNoteRow");
 if(tdNoteRow){
  tdNoteRow.hidden=!(verif&&(verif.note||verif.contact));
  if(verif)document.getElementById("tdNote").textContent=
   [verif.note,verif.contact].filter(Boolean).join(" · ");}
 var pistesAffichees=pistesTournoi(t);
 document.querySelectorAll("[data-td-courts]").forEach(function(b){
  var on=b.getAttribute("data-td-courts")===String(pistesAffichees||"");
  b.classList.toggle("on",on);
  b.setAttribute("aria-pressed",on?"true":"false");});
 document.getElementById("tdCourtsNote").textContent=pistesAffichees
  ?pistesAffichees+" pistes"+((detail.courts||t.pistes||t.terrains)?"":" · par défaut du club")
  :"À choisir";
 var link=document.getElementById("tdLink");
 var linkAffiche=tournoiLinkTenup(t,detail);
 if(link.value!==linkAffiche)link.value=linkAffiche;
 tdRefreshLinkBtn(detail,t);
 document.getElementById("tdHomologation").textContent=t.homologation||"—";
 document.getElementById("tdInscrits").textContent=
  t.created?"Équipes à importer de Moja, dans Équipes"
  :t.inscrits===0?"Aucun inscrit pour le moment, d'après Moja"
  :t.inscrits===1?"1 inscrit, d'après Moja"
  :t.inscrits+" inscrits, d'après Moja";
 document.getElementById("tdTenupRow").hidden=!t.tenupObligatoire;
 /* Tout tournoi se modifie depuis sa fiche, Moja compris :
    club, catégorie, genre, date et période. Yann a la main
    partout, sans jamais perdre équipes ni données. */
 var annule=tournoiAnnule(t);
 document.getElementById("tdAnnuleBanner").hidden=!annule;
 var btnAnnule=document.getElementById("tdAnnule");
 btnAnnule.classList.toggle("est-annule",annule);
 btnAnnule.setAttribute("aria-pressed",annule?"true":"false");
 btnAnnule.textContent=annule?"Rétablir ce tournoi"
  :"Annuler ce tournoi";
 document.getElementById("tdEdit").hidden=false;
 /* Supprimer définitivement : possible pour tout tournoi,
    Moja compris (doublon, erreur). Confirmation claire avant,
    Annuler en haut peut remettre juste après. */
 var del=document.getElementById("tdDelete");
 del.hidden=false;
 del.classList.remove("armed");
 del.textContent="Supprimer définitivement";
}
function openTournoiDetail(key,trigger){
 var t=calTournoiByKey(key);if(!t)return;
 tdOpenKey=key;tdTrigger=trigger||null;
 var status=document.getElementById("tdStatus");
 status.classList.remove("show");status.textContent="";
 renderTournoiDetail();
 document.getElementById("tdOverlay").hidden=false;
 document.body.classList.add("td-open");
 document.getElementById("tdPanel").scrollTop=0;
 document.getElementById("tdClose").focus();
}
function closeTournoiDetail(){
 document.getElementById("tdOverlay").hidden=true;
 document.body.classList.remove("td-open");
 tdOpenKey=null;
 if(tdTrigger&&document.contains(tdTrigger))tdTrigger.focus();
 tdTrigger=null;
}
/* Calendrier : toucher un tournoi dans sa case jour ouvre
   sa fiche d'informations, avec « Ouvrir le tournoi » et
   « Modifier » bien visibles. Toucher le jour vide ou son +
   garde la création (gestionnaire du jour, plus bas, qui
   ignore la pastille tournoi). L'appui long garde son menu :
   modifier, copier, annuler, supprimer. */
document.addEventListener("click",function(e){
 var pill=e.target.closest("[data-cal-tournoi]");
 if(!pill)return;
 openTournoiDetail(pill.getAttribute("data-cal-tournoi"),pill);
});
document.getElementById("tdOverlay").addEventListener("click",function(e){
 if(e.target.closest("[data-td-close]")||e.target.closest("#tdBack")||
    e.target.closest("#tdClose")){closeTournoiDetail();return;}
 var courtBtn=e.target.closest("[data-td-courts]");
 if(courtBtn&&tdOpenKey){
  var detail=tournoiDetailFor(tdOpenKey);
  var v=courtBtn.getAttribute("data-td-courts");
  detail.courts=v;
  renderTournoiDetail();
  toast(detail.courts
   ?detail.courts+" pistes mises à disposition — sauvegardé à l'instant."
   :"Nombre de pistes effacé — sauvegardé à l'instant.");
  return;}
 if(e.target.closest("#tdLinkBtn")&&
    document.getElementById("tdLinkBtn").classList.contains("td-disabled")){
  e.preventDefault();
  toast("Collez d'abord le lien d'inscription Ten'Up de ce tournoi.");
  document.getElementById("tdLink").focus();return;}
 if(e.target.closest("#tdAnnule")&&tdOpenKey){
  basculerAnnule(tdOpenKey);
  renderTournoiDetail();return;}
 if(e.target.closest("#tdCopy")){tdCopyInfos();return;}
 if(e.target.closest("#tdPrepare")){tdPrepare();return;}
 if(e.target.closest("#tdOpen")&&tdOpenKey){
  var cleOuvrir=tdOpenKey;closeTournoiDetail();
  var tOuvrir=openTournoi(cleOuvrir,"equipes");
  if(tOuvrir)toast("Tournoi sélectionné : "+tournoiNom(tOuvrir)+", "+
   tdDateComplete(tOuvrir).toLowerCase()+".");
  saveState();return;}
 if(e.target.closest("#tdEdit")&&tdOpenKey){
  var cleEdit=tdOpenKey;closeTournoiDetail();openCalEdit(cleEdit);return;}
 var delBtn=e.target.closest("#tdDelete");
 if(delBtn&&tdOpenKey){
  demanderSuppressionTournoi(tdOpenKey);return;}
});
document.getElementById("tdPhone").addEventListener("input",function(){
 var formate=formatPhoneFR(this.value);
 if(this.value!==formate)this.value=formate;
 tournoiDetails.phone=formate;
 document.getElementById("tdPhoneHint").innerHTML=formate
  ?"<span class='td-saved'>Sauvegardé à l'instant.</span> Il servira pour tous vos tournois."
  :"Votre numéro, une seule fois : il servira pour tous vos tournois.";
});
var tdEmailJAEl=document.getElementById("tdEmailJA");
if(tdEmailJAEl)tdEmailJAEl.addEventListener("input",function(){
 tournoiDetails.email=this.value.trim();});
document.getElementById("tdLink").addEventListener("input",function(){
 if(!tdOpenKey)return;
 var detail=tournoiDetailFor(tdOpenKey);
 detail.link=this.value.trim();
 tdRefreshLinkBtn(detail,calTournoiByKey(tdOpenKey));
});
document.getElementById("tdOverlay").addEventListener("keydown",function(e){
 if(e.key==="Escape"){e.preventDefault();closeTournoiDetail();return;}
 if(e.key!=="Tab")return;
 var focusables=Array.prototype.slice.call(
  this.querySelectorAll("button,a[href],input")).filter(function(el){
   return !el.disabled&&el.offsetParent!==null;});
 if(!focusables.length)return;
 var first=focusables[0],last=focusables[focusables.length-1];
 if(e.shiftKey&&document.activeElement===first){
  e.preventDefault();last.focus();}
 else if(!e.shiftKey&&document.activeElement===last){
  e.preventDefault();first.focus();}
});
/* Texte propre du tournoi, prêt à coller dans WhatsApp : l'essentiel
   pour les joueurs, avec le lien d'inscription quand il est renseigné.
   Ni numéro d'homologation, ni nombre d'inscrits : ça reste pour Yann. */
function tdTexteWhatsApp(t){
 var detail=tournoiDetailRead(calTournoiKey(t));
 var cp=clubPublic(t.club);
 var lignes=[t.cat+(t.genre?" "+t.genre:""),
  tdDateComplete(t)+(tournoiHeureTxt(t)?" · "+tournoiHeureTxt(t):""),
  t.club];
 if(cp){
  lignes.push(cp.adresse);
  lignes.push("Téléphone du club : "+cp.tel+(cp.tel2?" / "+cp.tel2:""));
  if(cp.email)lignes.push("E-mail du club : "+cp.email);}
 lignes.push("Juge-arbitre : Yann HERVÉ");
 if(tournoiAnnule(t))lignes.splice(3,0,"Tournoi annulé");
 lignes.push("Téléphone du juge-arbitre : "+jaPhone());
 lignes.push("E-mail du juge-arbitre : "+jaEmail());
 tenupLignesJoueurs(t).forEach(function(x){lignes.push(x);});
 var pistesTxt=pistesTournoi(t);
 if(pistesTxt)
  lignes.push(pistesTxt+" pistes mises à disposition");
 var url=tdNormalizeLink(tournoiLinkTenup(t,detail));
 if(url)lignes.push(((tournoiTenupVerifie(t)||{}).note
  ?"Fiche Ten'Up : ":"Inscription sur Ten'Up : ")+url);
 if(t.tenupObligatoire)lignes.push("Paiement Ten'Up obligatoire");
 lignes.push("Padel+");
 return lignes.join("\n")+rgpdTexte();}
function tdCopyInfos(){
 var t=calTournoiByKey(tdOpenKey);if(!t)return;
 var texte=tdTexteWhatsApp(t);
 function confirme(){
  var st=document.getElementById("tdStatus");
  st.textContent="Infos du tournoi copiées. Collez-les dans WhatsApp, elles sont prêtes.";
  st.classList.add("show");
  toast("Infos du tournoi copiées — prêtes à coller dans WhatsApp.");}
 function secours(){
  var zone=document.createElement("textarea");
  zone.value=texte;zone.setAttribute("readonly","");
  zone.style.position="absolute";zone.style.left="-9999px";
  document.getElementById("tdPanel").appendChild(zone);
  zone.select();
  try{document.execCommand("copy");confirme();}
  catch(err){toast("Copie impossible ici : sélectionnez le texte du calendrier à la main.");}
  zone.remove();}
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(texte).then(confirme,secours);
 }else secours();
}
/* Nouveau tournoi depuis le calendrier : la création s'ouvre pré-remplie avec ce que
   Moja dit déjà — catégorie, Hommes/Dames/Mixte quand Moja le dit,
   club, date, matinée / journée / soirée quand Moja le dit, et les
   pistes si Yann les a choisies. Rien n'est inventé. */
function tdPrepare(){
 var t=calTournoiByKey(tdOpenKey);if(!t)return;
 /* Pré-remplir ne crée rien tout seul : nouveau brouillon,
    l'enregistrement attend le toucher de Yann sur
    catégorie, club ou date, avec avertissement doublon. */
 if(typeof resetCreationAuto==="function")resetCreationAuto();
 var detail=tournoiDetailRead(tdOpenKey);
 function regler(seg,v){if(v)setSeg(seg,v);}
 regler("segCat",t.cat);
 regler("segSexe",t.genre==="Hommes"?"Messieurs":t.genre||"");
 regler("segTerrains",pistesTournoi(t));
 var lieux={"Carré Padel":"Carré Padel — Moissy-Cramayel",
  "Tennis & Padel Ozoir":"Tennis Padel Ozoir"};
 var lieu=document.getElementById("lieu");
 if(lieu)lieu.value=lieux[t.club]||t.club;
 var dateEl=document.getElementById("dateT");
 if(dateEl)dateEl.value=t.date;
 updateCreation();
 closeTournoiDetail();
 show("creation");
 toast("Nouveau tournoi pré-rempli : "+t.cat+(t.genre?" "+t.genre:"")+", "+
  tdDateComplete(t).toLowerCase()+", "+t.club+"."+
  (t.genre?" Touchez la catégorie, le club ou la date pour l'enregistrer."
   :" Choisissez Messieurs, Dames ou Mixte, puis touchez la catégorie, le club ou la date pour l'enregistrer."),5200);
}

/* ---------- Calendrier rempli à la main ----------
   Un clic sur un jour (ou sur son +) ouvre la fenêtre centrée :
   logo du club, catégorie P25 à P500, genre Hommes / Dames /
   Mixte, période et horaire, puis Ajouter. Le tournoi entre dans
   la même liste que les tournois Moja : il apparaît aussitôt au
   Calendrier et dans Mes tournois (À venir si le jour est à
   venir), sauvegardé à l'instant, et Annuler en haut peut
   défaire. Un clic sur sa pastille rouvre sa fiche, d'où il se
   modifie (même fenêtre, pré-remplie) ou se supprime. Deux
   tournois le même jour tiennent dans la case scindée en deux
   moitiés ; le genre y est en couleur et en toutes lettres.
   Les derniers choix sont repris pour le jour suivant, pour
   remplir une série de tournois sans tout re-cliquer. */
var caState=null,caTrigger=null,caDernier=null,caDeleteArmed=false;
/* Identifiant unique à coup sûr, même pour deux tournois créés
   dans la même milliseconde : sinon la fiche, la modification et
   la suppression viseraient le premier des deux. */
function tournoiNouvelId(prefixe){
 var id;
 do{id=prefixe+"-"+Date.now()+"-"+
  Math.random().toString(36).slice(2,9);}
 while(CAL_TOURNOIS.some(function(t){return t.id===id;}));
 return id;}
function caTournoisDuJour(date,excludeKey){
 return CAL_TOURNOIS.filter(function(t){
  return t.date===date&&calTournoiKey(t)!==excludeKey;});}
/* Doublon possible : même club, même jour, même catégorie
   (la période peut différer). Avertissement avant d'ajouter,
   Yann décide : créer quand même ou pas. */
function caDuplicate(){
 if(!caState||!caState.club)return null;
 return tournoiDoublonCandidat({date:caState.date,
  cat:caState.cat,club:caState.club,genre:caState.genre,
  moment:caState.horaires||""},caState.editKey);}
var caDoublonConfirme="";
function renderCalAdd(){
 if(!caState)return;
 document.getElementById("caTitle").textContent=caState.editKey
  ?"Modifier le tournoi":"Ajouter un tournoi";
 document.getElementById("caDateLabel").textContent=caState.date
  ?tdDateComplete({date:caState.date}):"Choisissez le jour";
 var dateEl=document.getElementById("caDate");
 if(dateEl.value!==caState.date)dateEl.value=caState.date;
 var deja=caState.date
  ?caTournoisDuJour(caState.date,caState.editKey):[];
 var ex=document.getElementById("caExisting");
 ex.hidden=!deja.length;
 if(deja.length)ex.innerHTML="<b>Déjà ce jour-là :</b> "+
  deja.map(function(t){
   return t.cat+(t.genre?" "+t.genre:"")+" — "+t.club+
    (tournoiHeureTxt(t)?" · "+tournoiHeureTxt(t):"");}).join(" &nbsp;·&nbsp; ")+
  (deja.length===1
   ?"<br>Un deuxième tournoi tiendra dans l'autre moitié de la case."
   :"");
 function marquer(attr,valeur){
  document.querySelectorAll("["+attr+"]").forEach(function(b){
   var on=b.getAttribute(attr)===valeur;
   b.classList.toggle("on",on);
   b.setAttribute("aria-pressed",on?"true":"false");});}
 marquer("data-ca-club",caState.club);
 marquer("data-ca-cat",caState.cat);
 marquer("data-ca-genre",caState.genre);
 marquer("data-ca-heure",caState.heure||"");
 var libre=document.getElementById("caHeureLibre");
 if(libre.value!==(caState.heure||""))libre.value=caState.heure||"";
 var manquants=[];
 if(!caState.club)manquants.push("le club");
 if(!caState.date)manquants.push("le jour");
 var doublon=caDuplicate();
 var err=document.getElementById("caError");
 var messagesCa=[];
 if(doublon)messagesCa.push("Attention, doublon possible : "+
  "il y a déjà "+tournoiLigneCourte(doublon)+
  ". Ajouter quand même vous demandera de confirmer.");
 err.classList.toggle("show",!!messagesCa.length);
 err.textContent=messagesCa.join(" ");
 var resume=document.getElementById("caSummary");
 if(manquants.length){
  resume.textContent="Choisissez "+manquants.join(", ")+
   (caState.editKey?", puis Enregistrer.":", puis Ajouter.");
 }else{
  resume.textContent=[caState.cat,caState.genre].filter(Boolean)
   .join(" ")+(caState.cat||caState.genre?" — ":"")+
   caState.club+" · "+tdDateComplete({date:caState.date})+
   (caState.horaires?" · "+momentFr(caState.horaires):
    caState.heure?" · début à "+calHeureTxt(caState.heure):"");}
 if(caState.editKey&&caState.horaires){
  ex.hidden=false;
  ex.innerHTML=(deja.length?ex.innerHTML+"<br>":"")+
   "<b>Horaires actuels :</b> "+momentFr(caState.horaires)+
   ". Choisir une autre heure les remplace.";}
 var add=document.getElementById("caAdd");
 add.disabled=!!manquants.length;
 add.textContent=caState.editKey
  ?"Enregistrer":"Ajouter au calendrier";
 var del=document.getElementById("caDelete");
 del.hidden=!caState.editKey;
 del.classList.remove("armed");
 del.textContent="Supprimer définitivement";
}
function openCalWindow(state,trigger){
 caState=state;caTrigger=trigger||null;caDeleteArmed=false;
 caDoublonConfirme="";
 renderCalAdd();
 document.getElementById("caOverlay").hidden=false;
 document.body.classList.add("ca-open");
 document.getElementById("caPanel").scrollTop=0;
 document.getElementById("caClose").focus();}
function openCalAdd(date,trigger){
 var d=caDernier||{};
 openCalWindow({date:date,club:d.club||"",cat:d.cat||"",
  genre:d.genre||"",horaires:"",
  heure:d.heure||"",editKey:null},trigger);}
function openCalEdit(key){
 var t=calTournoiByKey(key);
 if(!t)return false;
 /* Horaires du type « 9 h 30 / 14 h 30 » : gardés tels
    quels tant que Yann ne choisit pas une autre heure. */
 openCalWindow({date:t.date,club:t.club,cat:t.cat,
  genre:t.genre==="Messieurs"?"Hommes":t.genre||"",
  horaires:momentFr(t.moment),
  heure:t.heureDebut||"",editKey:key},null);
 return true;}
function closeCalAdd(){
 document.getElementById("caOverlay").hidden=true;
 document.body.classList.remove("ca-open");
 var date=caState?caState.date:null;
 caState=null;caDeleteArmed=false;
 var cible=date?document.querySelector(
  "[data-cal-day-add='"+date+"']"):null;
 if(cible)cible.focus();
 else if(caTrigger&&document.contains(caTrigger))caTrigger.focus();
 caTrigger=null;}
function caApresChangement(date){
 var p=date.split("-");calYear=+p[0];calMonth=+p[1]-1;
 mesTournoisOnglet=date>=CAL_TODAY?"avenir":"termines";
 /* Logique partout, à l'instant : Calendrier, Mes tournois,
    menu et bandeau du tournoi sélectionné, Mes indemnités
    (club, catégorie, date et Lésigny/dans le salaire suivent),
    Mes clubs, Vue TV, Convocation et Classement final. */
 renderCalendar();
 renderMesTournois();
 renderOpenTournoi();
 indAllocCache=null;
 if(typeof renderIndemnites==="function")renderIndemnites();
 if(typeof renderMesClubs==="function")renderMesClubs();
 if(typeof renderTV==="function")renderTV();
 if(typeof renderConvocation==="function")renderConvocation();
 if(typeof renderClassementFinal==="function")
  renderClassementFinal();
 if(tdOpenKey)renderTournoiDetail();}
function avantHeureCa(){
 var t=caState&&caState.editKey?calTournoiByKey(caState.editKey):null;
 return t?(t.heureDebut||""):"";}
function caSubmit(){
 if(!caState)return;
 var doublonCa=caDuplicate();
 var signatureCa=caState.date+"|"+caState.cat+"|"+
  caState.club+"|"+caState.genre+"|"+(caState.heure||"");
 if(doublonCa&&caDoublonConfirme!==signatureCa){
  avertirDoublon(doublonCa,function(){
   caDoublonConfirme=signatureCa;caSubmit();},
   function(){
    var cleEx=calTournoiKey(doublonCa);
    closeCalAdd();openTournoiDetail(cleEx,null);});
  return;}
 if(!caState.club||!caState.date){
  renderCalAdd();return;}
 caDernier={club:caState.club,cat:caState.cat,genre:caState.genre,
  heure:caState.heure||""};
 /* Horaires « 9 h 30 / 14 h 30 » conservés seulement si
    l'heure n'a pas changé ; sinon la nouvelle heure suffit. */
 var momentCa=(caState.horaires&&
  caState.heure===(avantHeureCa()))?caState.horaires:"";
 if(caState.editKey){
  var cleModif=caState.editKey;
  var avant=calTournoiByKey(cleModif);
  if(!avant){closeCalAdd();return;}
  /* Correction rangée sous la clé stable du tournoi : un
     tournoi Moja comme un tournoi créé. Équipes, scores,
     paiements, indemnités et annulation restent attachés à
     cette même clé, rien ne bouge sauf l'identité corrigée. */
  var detailModif=tournoiDetailFor(cleModif);
  if(!detailModif.params)detailModif.params={};
  if(!detailModif.params._base)
   detailModif.params._base=cleModif;
  detailModif.params.date=caState.date;
  detailModif.params.club=caState.club;
  detailModif.params.cat=caState.cat;
  detailModif.params.genre=caState.genre;
  detailModif.params.moment=momentCa;
  detailModif.params.heureDebut=caState.heure||"";
  /* Tournoi créé : son objet sauvegardé suit aussi, pour que
     toutes les lectures disent la même chose. */
  var cree=CREATED_TOURNOIS.filter(function(x){
   return calTournoiKey(x)===cleModif;})[0];
  if(cree){
   cree.date=caState.date;cree.club=caState.club;
   cree.cat=caState.cat;cree.genre=caState.genre;
   cree.moment=momentCa;
   cree.heureDebut=caState.heure||"";}
  rebuildTournois();
  var t=calTournoiByKey(cleModif)||avant;
  /* Si c'est le tournoi sélectionné, son format suit la
     catégorie corrigée, sans toucher aux matchs joués. */
  if(openTournoiKey===cleModif&&
     typeof bracketSyncFormat==="function")
   bracketSyncFormat(bracketFormatTournoi(t));
  var dateModif=t.date,nomModif=tournoiNom(t),
      jourModif=tdDateComplete(t).toLowerCase();
  closeCalAdd();
  caApresChangement(dateModif);
  toast("Tournoi modifié : "+nomModif+", "+jourModif+
   ". Partout à jour — sauvegardé à l'instant, "+
   "Annuler en haut peut défaire.",5600);
  saveState();return;}
 var nouveau={id:tournoiNouvelId("manuel"),date:caState.date,
  cat:caState.cat,genre:caState.genre,moment:momentCa,
  club:caState.club,homologation:"",inscrits:0,
  tenupObligatoire:false,created:true,manuel:true,
  pistes:pistesDefautClub(caState.club)||"",
  terrains:pistesDefautClub(caState.club)||"",
  heureDebut:caState.heure||""};
 CREATED_TOURNOIS.push(nouveau);
 rebuildTournois();
 var dateAjout=nouveau.date,nomAjout=tournoiNom(nouveau),
     jourAjout=tdDateComplete(nouveau).toLowerCase(),
     aVenir=dateAjout>=CAL_TODAY;
 closeCalAdd();
 caApresChangement(dateAjout);
 toast("Tournoi ajouté : "+nomAjout+", "+jourAjout+
  ". Il est au Calendrier et dans Mes tournois ("+
  (aVenir?"À venir":"Terminés")+
  ") — sauvegardé à l'instant, Annuler en haut peut défaire.",5600);
 saveState();}
/* Suppression définitive, tout tournoi (Moja compris) :
   voir supprimerTournoiTotal. Confirmation claire avant. */
function caDeleteTournoi(key){
 demanderSuppressionTournoi(key);}
/* Clic sur un jour du calendrier : la fenêtre de création
   s'ouvre pour ce jour-là. Un clic sur la pastille d'un
   tournoi ne passe pas ici : il ouvre directement le
   fiche du tournoi. */
document.addEventListener("click",function(e){
 var addBtn=e.target.closest("[data-cal-day-add]");
 if(addBtn){
  openCalAdd(addBtn.getAttribute("data-cal-day-add"),addBtn);return;}
 if(e.target.closest("[data-cal-tournoi]"))return;
 var jour=e.target.closest("[data-cal-day]");
 if(jour)openCalAdd(jour.getAttribute("data-cal-day"),jour);});
document.getElementById("caOverlay").addEventListener("click",
 function(e){
  if(e.target.closest("[data-ca-close]")||
     e.target.closest("#caClose")||
     e.target.closest("#caCancel")){closeCalAdd();return;}
  if(!caState)return;
  var choix=[["data-ca-club","club"],["data-ca-cat","cat"],
   ["data-ca-genre","genre"],["data-ca-heure","heure"]];
  for(var i=0;i<choix.length;i++){
   var b=e.target.closest("["+choix[i][0]+"]");
   if(b){var valChoix=b.getAttribute(choix[i][0]);
    /* Recliquer la catégorie ou le genre déjà choisi le
       désélectionne : rien en bleu, rien d'inventé, le
       tournoi peut être créé sans catégorie ni genre. */
    if((choix[i][1]==="cat"||choix[i][1]==="genre")&&
       caState[choix[i][1]]===valChoix)valChoix="";
    caState[choix[i][1]]=valChoix;
    caDeleteArmed=false;caDoublonConfirme="";
    renderCalAdd();return;}}
  if(e.target.closest("#caAdd")){caSubmit();return;}
  if(e.target.closest("#caDelete")&&caState.editKey){
   caDeleteTournoi(caState.editKey);return;}
 });
document.getElementById("caDate").addEventListener("change",function(){
 if(!caState)return;
 caState.date=this.value;caDeleteArmed=false;renderCalAdd();});
document.getElementById("caHeureLibre").addEventListener("input",
 function(){
  if(!caState)return;
  caState.heure=this.value;caDeleteArmed=false;
  renderCalAdd();});
document.getElementById("caOverlay").addEventListener("keydown",
 function(e){
  if(e.key==="Escape"){e.preventDefault();closeCalAdd();return;}
  if(e.key!=="Tab")return;
  var focusables=Array.prototype.slice.call(
   this.querySelectorAll("button,input")).filter(function(el){
    return !el.disabled&&!el.hidden&&el.offsetParent!==null;});
  if(!focusables.length)return;
  var first=focusables[0],last=focusables[focusables.length-1];
  if(e.shiftKey&&document.activeElement===first){
   e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){
   e.preventDefault();first.focus();}
 });

/* Version B : un clic sur la bande d'un club le replie ou le déplie,
   mois et tournois compris, comme les mois sur la page de Yann. */
document.addEventListener("click",function(e){
 var btn=e.target.closest("[data-club-toggle]");
 if(!btn)return;
 var body=document.getElementById(btn.getAttribute("aria-controls"));
 var open=btn.getAttribute("aria-expanded")==="true";
 btn.setAttribute("aria-expanded",open?"false":"true");
 if(body)body.hidden=open;
 var nom=btn.getAttribute("data-club-nom");
 if(nom)mesClubsOuverts[nom]=!open;});
/* Les compteurs de la bande suivent l'état réel des lignes : quand un
   classement est marqué comme rentré sur Moja, son club passe au vert. */
/* Le point rouge de la bande suit l'état réel des lignes : quand
   tout est fait dans un club, le point disparaît. */
function refreshClubBands(){
 document.querySelectorAll(".clubgroup").forEach(function(group){
  var nb=group.querySelectorAll(".tact.attente").length;
  var meta=group.querySelector(".clubband-meta");
  if(meta)meta.innerHTML=clubStatusHTML(nb);
  var band=group.querySelector(".clubband"),
      name=group.querySelector(".clubband-name");
  if(band&&name)band.setAttribute("aria-label",
   name.textContent+(nb?", "+nb+(nb>1?" actions à faire":
    " action à faire"):", à jour"));});
}

/* Rentrer les classements sur Moja : marquer comme fait passe la carte en vert */
var mojaDone={};
function refreshMoja(){
 /* Chaque tournoi existe des deux côtés (carte Version A et ligne Version B) :
    on met à jour les deux, mais on ne compte chaque tournoi qu'une fois. */
 var rest=0,seen={};
 document.querySelectorAll("[data-moja-card]").forEach(function(card){
  var id=card.getAttribute("data-moja-card"),done=!!mojaDone[id];
  card.classList.toggle("fait",done);
  card.classList.toggle("attente",!done);
  var etat=card.querySelector(".etat"),btn=card.querySelector("[data-moja-done]");
  if(done){etat.className="etat fait";
   etat.textContent="Classement rentré sur Moja";
   if(btn){btn.disabled=true;btn.textContent="✓ Rentré";}}
  else{if(!seen[id]){seen[id]=true;rest++;}etat.className="etat attente";
   etat.textContent="Classement à rentrer sur Moja";
   if(btn){btn.disabled=false;btn.textContent="Rentré sur Moja";}}});
 var intro=document.getElementById("mojaIntro");
 if(intro)intro.innerHTML=rest===0
  ?"<b>Tous les classements sont rentrés sur Moja.</b> Rien à faire."
  :"<b>"+rest+" classement"+(rest>1?"s":"")+" à rentrer sur Moja.</b>";
 refreshClubBands();
}
document.addEventListener("click",function(e){
 var btn=e.target.closest("[data-moja-done]");
 if(!btn||btn.disabled)return;
 mojaDone[btn.getAttribute("data-moja-done")]=true;
 if(typeof renderMesClubs==="function")renderMesClubs();
 refreshMoja();
 toast("Classement marqué comme rentré sur Moja, sauvegardé.");
 saveState();});
refreshMoja();
/* Relancer un club pour un paiement en attente : rien ne part sans
   le clic de Yann, et la relance est préparée, pas envoyée seule. */


/* Création : un seul bloc de réglages, résumé en direct */
function segValue(id){
 if(id==="segEquipes"){
  var m=document.getElementById("eqManuel");
  if(m&&m.getAttribute("data-choisi")==="1"&&m.value)
   return m.value;}
 var b=document.querySelector("#"+id+" button.on");
 return b?b.getAttribute("data-v"):"";}
function setSeg(id,v){
 document.querySelectorAll("#"+id+" button").forEach(function(b){
  var on=b.getAttribute("data-v")===v;
  b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false");});
 if(id==="segEquipes")syncEquipesChoix(v);
}
/* La case qui contient le nombre choisi le montre en
   pastille, au repos comme après Appliquer dans Aide
   formule ou une restauration : le choix reste visible. */
function syncEquipesChoix(v){
 var n=+v;if(!n)return;
 document.querySelectorAll("#segEquipes .eq-tranche")
  .forEach(function(b){
   var t=b.getAttribute("data-eq-tranche").split("-").map(Number);
   var dedans=n>=t[0]&&n<=t[1];
   b.classList.toggle("choisie",dedans);
   b.setAttribute("aria-label",t[0]+" à "+t[1]+" équipes"+
    (dedans?", "+n+" choisies":""));
   var pill=b.querySelector(".eq-choisi");
   if(pill)pill.textContent=dedans?n:"";});
 var m=document.getElementById("eqManuel");
 if(m){
  if(n>32){m.value=n;m.setAttribute("data-choisi","1");
   m.classList.add("on");}
  else{m.value="";m.removeAttribute("data-choisi");
   m.classList.remove("on");}}}
function ouvrirEquipes(trancheBtn){
 var zone=document.getElementById("segEquipes");if(!zone)return;
 var wrap=zone.querySelector(".eq-nombres-wrap");
 var t=trancheBtn.getAttribute("data-eq-tranche")
  .split("-").map(Number);
 zone.querySelectorAll(".eq-tranche").forEach(function(b){
  var ouverte=b===trancheBtn;
  b.classList.toggle("ouverte",ouverte);
  b.setAttribute("aria-expanded",ouverte?"true":"false");});
 var nb=0;
 zone.querySelectorAll("[data-eq-nombre]").forEach(function(b){
  var n=+b.getAttribute("data-v");
  var vu=n>=t[0]&&n<=t[1];
  b.hidden=!vu;if(vu)nb++;});
 /* La ligne de nombres a la largeur de ses nombres, calée
    sous sa case, sans jamais dépasser le bloc. */
 var zr=zone.getBoundingClientRect(),
     br=trancheBtn.getBoundingClientRect();
 var cellule=(zr.width-7*8)/8;
 var largeur=Math.min(zr.width,nb*cellule+(nb-1)*8+16);
 var gauche=Math.max(0,Math.min(br.left-zr.left,
  zr.width-largeur));
 wrap.style.width=largeur+"px";
 wrap.style.left=gauche+"px";
 wrap.hidden=false;
 zone.classList.add("eq-ouvert");}
function fermerEquipes(){
 var zone=document.getElementById("segEquipes");if(!zone)return;
 zone.classList.remove("eq-ouvert");
 zone.querySelectorAll(".eq-tranche").forEach(function(b){
  b.classList.remove("ouverte");
  b.setAttribute("aria-expanded","false");});
 var wrap=zone.querySelector(".eq-nombres-wrap");
 if(wrap)wrap.hidden=true;}
(function(){
 var zone=document.getElementById("segEquipes");if(!zone)return;
 /* Survol : la case touchée par la souris montre ses
    nombres ; passer à la case voisine change la ligne. */
 zone.addEventListener("mouseover",function(e){
  var b=e.target.closest(".eq-tranche");
  if(b)ouvrirEquipes(b);});
 zone.addEventListener("mouseleave",fermerEquipes);
 /* Toucher / clic sur une case : ouvre, sans choisir et
    sans refermer aussitôt (le toucher envoie aussi un
    survol avant le clic). */
 zone.addEventListener("click",function(e){
  var b=e.target.closest(".eq-tranche");
  if(b)ouvrirEquipes(b);});
 zone.addEventListener("focusin",function(e){
  var b=e.target.closest(".eq-tranche");
  if(b)ouvrirEquipes(b);});
 zone.addEventListener("focusout",function(e){
  if(!zone.contains(e.relatedTarget))fermerEquipes();});
 zone.addEventListener("keydown",function(e){
  if(e.key==="Escape")fermerEquipes();});
 document.addEventListener("click",function(e){
  if(!zone.contains(e.target))fermerEquipes();});
 /* Dernière case, saisie manuelle au-delà de 32 : le
    nombre tapé s'applique dès qu'il est valable (33 ou
    34), formules et têtes de série suivent comme pour
    les autres nombres. Au-delà de 34, limite honnête
    affichée, jamais un tournoi cassé en silence. */
 var manuel=document.getElementById("eqManuel");
 function appliquerManuel(n){
  fermerEquipes();
  setSeg("segEquipes",String(n));
  updateCreation();
  if(typeof bracketSyncDepuisCreation==="function")
   bracketSyncDepuisCreation();
  if(typeof syncCreationAuto==="function")
   syncCreationAuto(false);
  saveState();}
 if(manuel){
  manuel.addEventListener("input",function(){
   var n=+manuel.value;
   if(n>32&&n<=MAX_EQUIPES)appliquerManuel(n);});
  manuel.addEventListener("change",function(){
   var brut=manuel.value.trim();
   if(!brut){syncEquipesChoix(segValue("segEquipes"));return;}
   var n=Math.round(+brut);
   if(!(n>=5)){
    toast("5 équipes minimum. Le nombre choisi n'a pas changé.");
    syncEquipesChoix(segValue("segEquipes"));return;}
   if(n>MAX_EQUIPES){
    toast(MAX_EQUIPES+" équipes maximum pour le moment : "+
     "au-delà, il faudrait plus de 8 poules (A à H) ou "+
     "plus de 2 poules de 5.",6200);
    appliquerManuel(MAX_EQUIPES);return;}
   appliquerManuel(n);});
  manuel.addEventListener("keydown",function(e){
   if(e.key==="Enter"){e.preventDefault();manuel.blur();}});}
})();
var CREATION_SEGS=["segCat","segSexe","segEquipes",
 "segTetes","segGrandeFormule","segPoules","segQualifies","segMeilleurs","segDepartage",
 "segDepartageFormat","segClassement",
 "segTerrains"];
document.getElementById("segSexe").setAttribute("role","group");
document.getElementById("segSexe").setAttribute("aria-label",
 "Genre : Messieurs, Dames ou Mixte");
/* Les choix qui dépendent du nombre d'équipes sont réécrits en
   lignes cliquables visibles : têtes de série dans le bloc Formule,
   puis les formules proposées, la conseillée en avant et les autres
   formules possibles en dessous, tableau final compris. Si le choix
   actuel n'existe plus pour ce nombre d'équipes, la conseillée est
   pré-sélectionnée, bien visible. */
var FORMULES_OUVERTES=false;
function renderChoixEquipes(n,tetesChoisi,pouleChoisie,meilleursChoisi){
 n=+n||20;
 var tetes=tetesPour(n),zoneT=document.getElementById("segTetes");
 var tv=tetes[0].indexOf(+tetesChoisi)>=0?+tetesChoisi:tetes[1];
 if(zoneT){
  zoneT.innerHTML=tetes[0].map(function(v){
   return "<button type='button' data-v='"+v+"' aria-pressed='"+(v===tv)+"'"+
    (v===tv?" class='on'":"")+">"+(v===0?"0 · Aucune":v)+"</button>";}).join("");}
 /* Les têtes de série ne jouent pas les poules : les formules
    proposées portent sur les équipes restantes. 20 équipes et
    4 têtes de série donnent 16 équipes en poules, 4 poules de 4. */
 var formules=poulesPour(n-tv),
     zoneP=document.getElementById("segPoules");
 if(zoneP){
  var pv=formules.some(function(f){return f[0]===pouleChoisie;})
   ?pouleChoisie:formules[0][0];
  /* Conseillée en premier, les deux suivantes, puis le bouton
     « Autres formules » qui déplie la liste simple complète.
     Si la formule choisie est plus bas, la liste reste dépliée. */
  var idxChoisi=formules.findIndex(function(f){return f[0]===pv;});
  if(idxChoisi>=3)FORMULES_OUVERTES=true;
  var visibles=formules;
  zoneP.innerHTML=visibles.map(function(f){
   var i=formules.indexOf(f);
   var cls=(i===0?"conseillee":"")+(f[0]===pv?(i===0?" on":"on"):"");
   return "<button type='button' data-v='"+f[0]+"' aria-pressed='"+
    (f[0]===pv)+"'"+(cls?" class='"+cls+"'":"")+"><span>"+f[1]+"</span>"+
    (i===0?"<span class='conseilleebadge'>Conseillée</span>":"")+
    "</button>";}).join("");}
 var grande=segValue("segGrandeFormule")||"poules-tableau";
 var direct=grande==="direct";
 var rowFP=document.getElementById("rowFormulesPoules");
 if(rowFP)rowFP.hidden=direct;
 /* Qualifiés et meilleurs seconds : si le 1er et le 2e de chaque
    poule sont déjà qualifiés, il n'y a pas de meilleur second à
    ajouter. Si seul le 1er est qualifié, on peut ajouter les
    meilleurs seconds : aucun, 1, 2 ou 4, selon le nombre de poules. */
 var qualifies=+segValue("segQualifies")||2;
 var nb=nbPoules(segValue("segPoules"));
 var zoneM=document.getElementById("segMeilleurs");
 if(zoneM){
  var options=qualifies>=2?[0]
   :[0,1,2,4].filter(function(v){return v<=Math.max(nb,1);});
  var mv=options.indexOf(+meilleursChoisi)>=0?+meilleursChoisi:0;
  zoneM.innerHTML=options.map(function(v){
   return "<button type='button' data-v='"+v+"' aria-pressed='"+
    (v===mv)+"'"+(v===mv?" class='on'":"")+">"+
    (v===0?"Aucun":v)+"</button>";}).join("");}
 var depRow=document.getElementById("rowDepartage"),
     depFmtRow=document.getElementById("rowDepartageFormat"),
     nbMeilleurs=+segValue("segMeilleurs")||0;
 if(depRow)depRow.hidden=direct||nbMeilleurs===0;
 if(depFmtRow)depFmtRow.hidden=direct||nbMeilleurs===0||
  segValue("segDepartage")!=="match";
 var mNote=document.getElementById("meilleursNote");
 if(mNote)mNote.hidden=direct||qualifies<2;
 ["rowQualifies","rowMeilleurs","rowClassement"].forEach(function(id){
  var row=document.getElementById(id);
  if(row)row.hidden=direct||grande==="poules-poules";});
}
function reconcileCreation(){updateCreation();}
function updateCreation(){
 renderChoixEquipes(segValue("segEquipes"),
  segValue("segTetes"),segValue("segPoules"),segValue("segMeilleurs"));
 var fm=document.getElementById("formatMatch");
 var code=fm?matchFormatCode(fm.value):"D2";
 if(fm&&fm.value!==code)fm.value=code;
 var grande=segValue("segGrandeFormule")||"poules-tableau";
 var direct=grande==="direct";
 var resume=document.getElementById("qualifResume");
 if(resume){
  if(direct){
   var nbTSD=bracketNbTS(+segValue("segEquipes")||0,true);
   resume.textContent="Tableau final : tableau de "+
    segValue("segEquipes")+" équipes, sans poules. "+
    "Placement selon le poids des équipes : "+nbTSD+
    " têtes de série dans le tableau, TS2 en haut, TS1 en bas"+
    (nbTSD>=4?", TS3 et TS4 dans les moitiés opposées":"")+
    (nbTSD>=8?", TS5 à TS8 dans des huitièmes différents":"")+
    ".";
  }else if(grande==="poules-poules"){
   var enP2=(+segValue("segEquipes")||0)-(+segValue("segTetes")||0);
   resume.textContent="Poules puis poules : "+
    pouleLabel(enP2,segValue("segPoules"))+" ("+enP2+
    " équipes en poules), puis nouvelles poules selon le classement.";
  }else{
   var nb=nbPoules(segValue("segPoules")),
       parPoule=+segValue("segQualifies")||1,
       qualifies=nb*parPoule,
       meilleurs=+segValue("segMeilleurs")||0,
       tetes=+segValue("segTetes")||0,
       enPoules=(+segValue("segEquipes")||0)-tetes;
   resume.textContent=pouleLabel(enPoules,segValue("segPoules"))+
     " ("+enPoules+" équipes en poules) → "+tetes+
     " têtes de série + "+qualifies+" qualifié"+
     (qualifies>1?"s":"")+
     (meilleurs?" + "+meilleurs+" meilleur"+
      (meilleurs>1?"s seconds":" second"):"")+
     " = tableau de "+(tetes+qualifies+meilleurs)+". "+
     (meilleurs?departageTexte(segValue("segDepartage"),
       segValue("segDepartageFormat"))+". ":"")+
     (segValue("segClassement")==="oui"
      ?"Matchs de classement des poules : Oui."
      :"Pas de matchs de classement pour les équipes de poule.");}}
}
CREATION_SEGS.forEach(function(id){
 document.getElementById(id).addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;
  if(b.hasAttribute("data-eq-tranche"))return;
  if(b.hasAttribute("data-autres-formules")){
   FORMULES_OUVERTES=!FORMULES_OUVERTES;updateCreation();return;}
  setSeg(id,b.getAttribute("data-v"));
  if(id==="segEquipes")fermerEquipes();
  updateCreation();
  /* Format mis en place : le tableau final se reconstruit tout
     seul, sans aucun choix de taille à faire dans le tableau. */
  if(["segCat","segEquipes","segTetes","segGrandeFormule","segPoules",
      "segQualifies","segMeilleurs","segDepartage",
      "segDepartageFormat","segClassement"].indexOf(id)>=0&&
     typeof bracketSyncDepuisCreation==="function")
   bracketSyncDepuisCreation();
  /* Catégorie touchée : enregistrement automatique.
     Les autres choix modifient le même tournoi s'il
     existe déjà, sans en créer un avant l'heure. */
  if(typeof syncCreationAuto==="function")
   syncCreationAuto(id==="segCat",id);});
});
["lieu","dateT","heureDebut","formatMatch"].forEach(function(id){
 document.getElementById(id).addEventListener("change",function(){
  /* Club choisi : ses pistes par défaut se mettent toutes
     seules, modifiables juste après dans Nombre de pistes. */
  if(id==="lieu"){
   var pistesClub=pistesDefautClub(this.value);
   if(pistesClub)setSeg("segTerrains",pistesClub);}
  updateCreation();
  /* Club ou date touché : enregistrement automatique. */
  if(typeof syncCreationAuto==="function")
   syncCreationAuto(id==="lieu"||id==="dateT",id);});});

/* Mes tournois : un clic sur une ligne ouvre le tournoi et amène
   dans Équipes, ses sous-onglets désormais visibles dans le menu. */
document.addEventListener("click",function(e){
 var ongletBtn=e.target.closest("[data-mt-onglet]");
 if(ongletBtn){
  mesTournoisOnglet=ongletBtn.getAttribute("data-mt-onglet");
  renderMesTournois();return;}
 var row=e.target.closest("[data-open-tournoi]");
 if(!row)return;
 var t=openTournoi(row.getAttribute("data-open-tournoi"),
  row.getAttribute("data-open-ecran")||"equipes");
 if(t)toast("Tournoi sélectionné : "+tournoiNom(t)+", "+
  tdDateComplete(t).toLowerCase()+".");
 saveState();
});
/* Nouveau tournoi sans bouton Créer ni Enregistrer
   (Yann 18/12) : catégorie, club et date sont toujours
   affichés avec une valeur. Le premier toucher de Yann
   sur l'un des trois enregistre le tournoi tout seul,
   dans Calendrier et Mes tournois, sans quitter
   l'écran. Ensuite, chaque changement sur cet écran
   modifie ce même tournoi, jamais un doublon.
   Abandon avant ce premier toucher : rien n'est créé.
   Abandon après : le tournoi enregistré reste, Annuler
   en haut défait la création ou le dernier changement,
   suppression définitive possible comme les autres.
   Quitter l'écran termine le brouillon (voir show). */
var creationAuto={key:null,confirme:""};
function resetCreationAuto(){
 creationAuto={key:null,confirme:""};}
function valeursCreation(){
 var sexe=segValue("segSexe");
 var club=document.getElementById("lieu").value.split(" — ")[0];
 if(club==="Tennis Padel Ozoir")club="Tennis & Padel Ozoir";
 var grande=segValue("segGrandeFormule")||"poules-tableau";
 var direct=grande==="direct";
 return{date:document.getElementById("dateT").value,
  cat:segValue("segCat"),
  genre:sexe==="Messieurs"?"Hommes":sexe,
  club:club,moment:"",
  heureDebut:document.getElementById("heureDebut").value,
  format:direct?"Tableau final":
   grande==="poules-poules"?"Poules puis poules":
   "Poules puis tableau final",
  grandeFormule:grande,
  formatMatch:matchFormatCode(
   document.getElementById("formatMatch").value),
  equipes:segValue("segEquipes"),
  tetes:segValue("segTetes"),
  poules:direct?"":segValue("segPoules"),
  poulesLabel:pouleLabel((+segValue("segEquipes")||0)-
   (+segValue("segTetes")||0),segValue("segPoules")),
  qualifies:direct?"":segValue("segQualifies"),
  meilleursSeconds:direct?"":segValue("segMeilleurs"),
  meilleursMode:direct?"":segValue("segDepartage"),
  meilleursFormat:direct?"":segValue("segDepartageFormat"),
  matchsClassement:direct?"":segValue("segClassement"),
  pistes:segValue("segTerrains"),
  terrains:segValue("segTerrains")};}
function signatureCreation(v){
 return v.date+"|"+v.cat+"|"+v.club+"|"+v.genre+
  "|"+(v.heureDebut||"");}
function appliquerValeursCreation(v){
 setSeg("segCat",v.cat);
 setSeg("segSexe",v.genre==="Hommes"?"Messieurs":v.genre);
 var lieux={"Carré Padel":"Carré Padel — Moissy-Cramayel",
  "Tennis & Padel Ozoir":"Tennis Padel Ozoir"};
 var lieu=document.getElementById("lieu");
 if(lieu)lieu.value=lieux[v.club]||v.club;
 var dateEl=document.getElementById("dateT");
 if(dateEl)dateEl.value=v.date;
 setSeg("segGrandeFormule",
  v.grandeFormule||"poules-tableau");
 setSeg("segEquipes",String(v.equipes||"20"));
 renderChoixEquipes(v.equipes,v.tetes,
  v.poules||undefined,v.meilleursSeconds);
 if(v.qualifies)setSeg("segQualifies",v.qualifies);
 if(v.meilleursMode)setSeg("segDepartage",v.meilleursMode);
 if(v.meilleursFormat)
  setSeg("segDepartageFormat",v.meilleursFormat);
 if(v.matchsClassement)
  setSeg("segClassement",v.matchsClassement);
 setSeg("segTerrains",String(v.pistes||v.terrains||"4"));
 var hd=document.getElementById("heureDebut");
 if(hd&&v.heureDebut)hd.value=v.heureDebut;
 var fm=document.getElementById("formatMatch");
 if(fm&&v.formatMatch)fm.value=matchFormatCode(v.formatMatch);
 updateCreation();
 if(typeof bracketSyncDepuisCreation==="function")
  bracketSyncDepuisCreation();}
function majTournoiCreation(obj,v){
 Object.keys(v).forEach(function(k){obj[k]=v[k];});
 /* Si une correction d'identité avait été rangée dans
    params (Calendrier, Paramètres), elle suit aussi :
    sinon l'ancienne valeur reviendrait par-dessus. */
 var detail=tournoiDetails.byId[calTournoiKey(obj)];
 if(detail&&detail.params)
  TOURNOI_CHAMPS_IDENTITE.forEach(function(k){
   if(v[k]!=null)detail.params[k]=v[k];});
 rebuildTournois();
 if(typeof caApresChangement==="function")
  caApresChangement(v.date);}
function ouvrirExistantCreation(existant){
 resetCreationAuto();
 var t=openTournoi(calTournoiKey(existant),"equipes");
 if(t)toast("Tournoi existant ouvert : "+
  tournoiLigneCourte(t)+".",5200);
 saveState();}
function syncCreationAuto(declencheur,source){
 var v=valeursCreation();
 if(!v.cat||!v.club)return;
 if(!v.date){
  if(creationAuto.key){
   var objDate=CREATED_TOURNOIS.filter(function(x){
    return calTournoiKey(x)===creationAuto.key;})[0];
   if(objDate){
    document.getElementById("dateT").value=objDate.date;
    toast("Choisissez le jour du tournoi : "+
     "la date enregistrée n'a pas changé.");}}
  return;}
 var signature=signatureCreation(v);
 if(!creationAuto.key){
  /* Réglages de formule avant catégorie / club / date :
     rien n'est créé, tout sera pris à l'enregistrement. */
  if(!declencheur)return;
  var existant=tournoiDoublonCandidat(v,null);
  if(existant&&creationAuto.confirme!==signature){
   avertirDoublon(existant,function(){
    creationAuto.confirme=signature;
    syncCreationAuto(true);saveState();},
    function(){ouvrirExistantCreation(existant);});
   return;}
  var t={id:tournoiNouvelId("cree"),
   homologation:"",inscrits:0,tenupObligatoire:false,
   created:true};
  Object.keys(v).forEach(function(k){t[k]=v[k];});
  CREATED_TOURNOIS.push(t);
  creationAuto.key=t.id;
  creationAuto.confirme=signature;
  rebuildTournois();
  if(typeof bracketSyncDepuisCreation==="function")
   bracketSyncDepuisCreation();
  if(typeof caApresChangement==="function")
   caApresChangement(v.date);
  toast("Tournoi enregistré : "+tournoiNom(t)+", "+
   tdDateComplete(t).toLowerCase()+
   ". Il est au Calendrier, en vue Calendrier et en vue Liste. "+
   "Continuez ici : chaque changement modifie "+
   "ce même tournoi.",6200);
  return;}
 var obj=CREATED_TOURNOIS.filter(function(x){
  return calTournoiKey(x)===creationAuto.key;})[0];
 if(!obj||tournoiSupprimeKey(creationAuto.key)){
  resetCreationAuto();return;}
 var avant={};
 Object.keys(v).forEach(function(k){avant[k]=obj[k];});
 var identiteChangee=
  avant.date!==v.date||avant.cat!==v.cat||
  avant.club!==v.club||avant.genre!==v.genre;
 if(identiteChangee&&creationAuto.confirme!==signature){
  var doublon=tournoiDoublonCandidat(v,creationAuto.key);
  if(doublon){
   /* On remet l'écran comme avant le toucher, puis
      Yann décide. Rien n'a été modifié entre-temps. */
   appliquerValeursCreation(avant);
   confirmerAction({
    titre:"Attention, doublon possible",
    texte:"Il y a déjà un tournoi à cette période-là : "+
     tournoiLigneCourte(doublon)+". "+
     "Modifier ce tournoi ainsi créerait un doublon "+
     "le même jour, dans le même club.",
    oui:"Oui, modifier quand même",
    non:"Non, garder comme avant",
    danger:false,
    extra:"Ouvrir le tournoi existant",
    onOui:function(){
     creationAuto.confirme=signature;
     appliquerValeursCreation(v);
     syncCreationAuto(false);saveState();},
    onExtra:function(){
     ouvrirExistantCreation(doublon);}});
   return;}}
 creationAuto.confirme=signature;
 majTournoiCreation(obj,v);}

/* Import Moja, depuis Équipes : les équipes arrivent déjà rangées
   dans l'organisation du tournoi, jamais en vrac. Import simulé
   dans la maquette, sauvegardé à l'instant comme tout le reste. */
/* Réimport Moja : seulement depuis les Paramètres du tournoi,
   en petit bouton discret. La page Équipes reste propre :
   les équipes déjà importées, rien d'autre. */
function reimporterMoja(btn){
 var ov=document.getElementById("tpOverlay");
 if(ov)ov.hidden=true;
 show("equipes");
 var panel=document.getElementById("eqActionsPanel");
 var bouton=document.getElementById("eqActionsBtn");
 if(panel&&bouton){
  renderEqActions("moja");
  panel.hidden=false;
  bouton.setAttribute("aria-expanded","true");}}
/* Équipes : colonne des têtes de série, poules en serpentin,
   recherche qui met l'équipe en évidence sans casser l'organisation,
   coordonnées en fenêtre au milieu de l'écran au toucher. */
function sansAccents(s){
 return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
/* Paiement de l'équipe, en bas de carte : payé en vert avec le mode
   de paiement, à payer en rouge. Exemple : les équipes 15 et 16,
   aussi en attente de confirmation, n'ont pas encore payé. */
/* Paiement, les mêmes mots partout : Carte, Espèces, En ligne.
   Le prix choisi dans le menu déroulant : 20, 25, 40, 45, 50,
   Offert ou Avoir. Pour l'équipe, le montant entier est porté
   par celui qui paie, son partenaire est payé par lui. */
function pfModeLabel(m){
 return m==="CB"||m==="CB + Espèces"?"Carte":(m||"");}
function pfPrixLabel(prix){
 return prix==="offert"?"Offert":prix==="avoir"?"Avoir":prix+" €";}
function pfPayLabel(p){
 if(p.prix==="offert")return "Offert";
 if(p.prix==="avoir")return "Avoir";
 if(p.paye&&p.payScope==="equipe"&&!(+p.montant)&&p.payPar)
  return "Payé par "+pfPrenom(p.payPar)+" · "+pfModeLabel(p.mode);
 if(p.paye)return "Payé · "+p.montant+" € · "+pfModeLabel(p.mode);
 if(p.payScope==="equipe"&&!(+p.montant)&&p.payPar)
  return "À payer pour les 2 · "+p.prix+" €";
 return "À payer · "+p.montant+" €";}
/* La ligne fine qui reste quand le bloc Paiement est plié :
   « Paiement — Payé · 25 € · Carte ». */
function pfPaySummary(p){
 if(p.prix==="offert"||p.prix==="avoir")
  return pfPrixLabel(p.prix)+
   (p.payScope==="equipe"?" pour les 2":"");
 if(p.paye&&p.payScope==="equipe"&&!(+p.montant)&&p.payPar)
  return "Payé par "+pfPrenom(p.payPar)+" · "+pfModeLabel(p.mode);
 if(p.paye)return "Payé"+(p.payScope==="equipe"?" pour les 2":"")+
  " · "+p.montant+" € · "+pfModeLabel(p.mode);
 return pfPayLabel(p);}
/* Ligne du bas de la carte équipe, fine et en un coup d'œil :
   0/2 rouge, 1/2 orange, 2/2 vert, avec le montant et le
   moyen. Offert et Avoir en turquoise. Le petit € devant le
   classement de chaque joueur dit qui a payé. */
function paiementEquipe(t){
 var a=getPlayer(t,0),b=getPlayer(t,1);
 var total=(+a.montant||0)+(+b.montant||0);
 var paye=a.paye&&b.paye;
 var nbPaye=(a.paye?1:0)+(b.paye?1:0);
 var ma=pfModeLabel(a.mode),mb=pfModeLabel(b.mode);
 var specialA=a.prix==="offert"||a.prix==="avoir";
 var specialB=b.prix==="offert"||b.prix==="avoir";
 var pourLes2=a.payScope==="equipe"||b.payScope==="equipe";
 if(paye&&(specialA||specialB)&&!total){
  var mot=a.prix==="avoir"||b.prix==="avoir"?"Avoir":"Offert";
  return{paye:paye,total:total,cls:"payspecial",libelle:"2/2",
   mode:mot+(pourLes2?" pour les 2":"")};}
 if(paye){
  var modes=ma===mb?ma:[ma,mb].filter(function(m){
   return m&&m!=="Offert"&&m!=="Avoir";}).join("/");
  var mode=total+" €"+(modes?" · "+modes:"");
  if(specialA||specialB)
   mode=(specialA?pfPrixLabel(a.prix):pfPrixLabel(b.prix))+
    " + "+mode;
  return{paye:paye,total:total,cls:"payok",mode:mode,
   libelle:"2/2"};}
 if(nbPaye===1){
  var reste=(a.paye?+b.montant||0:+a.montant||0);
  var fait=specialA||specialB
   ?pfPrixLabel(specialA?a.prix:b.prix)
   :(a.paye?ma:mb);
  return{paye:false,total:total,cls:"paypart",libelle:"1/2",
   mode:(fait?fait+" · ":"")+"reste "+reste+" €"};}
 return{paye:false,total:total,cls:"paytodo",libelle:"0/2",
  mode:total+" € à payer"};}
function teamRowHTML(id,badge,f){
 var t=T(id),pay=paiementEquipe(t);
 var trouve=!f||sansAccents(t.p1+" "+t.p2).indexOf(f)>=0;
 function joueur(idx){
  var nom=idx?t.p2:t.p1,rank=idx?t.r2:t.r1;
  var p=getPlayer(t,idx);
  var special=p.paye&&(p.prix==="offert"||p.prix==="avoir");
  var euroCls=special?"special":p.paye?"ok":"todo";
  var euroMot=special?pfPrixLabel(p.prix)
   :p.paye?"payé":"à payer";
  var cleConv=t.id+"-"+idx;
  var etatConv=typeof convEtatLabel==="function"
   ?convEtatLabel(cleConv):"Pas encore convoqué";
  var pointConv=typeof convPointHTML==="function"
   ?convPointHTML(cleConv,true):"";
  return "<span class='tp'>"+pointConv+
   "<button type='button' class='tpnamebtn' data-player='"+
   t.id+"-"+idx+
   "' aria-label='Ouvrir la fiche de "+fmtNom(nom)+", classement "+rank+
   ", convocation : "+etatConv.toLowerCase()+
   ", paiement : "+euroMot+"'>"+
   "<span class='tpname'>"+fmtNom(nom)+
   "<span class='tpeuro "+euroCls+"' aria-hidden='true'>€</span></span>"+
   "<span class='tprankline'>"+
   "<span class='tprank'>"+rank+"</span></span>"+
   "<span class='tpchev' aria-hidden='true'>›</span></button></span>";}
 return "<article class='teamrow"+(f?(trouve?" found":" dim"):"")+
  "' data-lp-team='"+t.id+
  "' aria-label='"+badge+" : "+fmtNom(t.p1)+" et "+fmtNom(t.p2)+
  ". Classement de l'équipe : "+t.poids+
  ". Paiement : "+pay.libelle+(pay.mode?", "+pay.mode:"")+".'>"+
  "<span class='teamtop'><span class='teambadge'>"+badge+"</span>"+
  "<span class='teampoids'>Équipe<b>"+t.poids+"</b></span></span>"+
  "<span class='teamplayers'>"+joueur(0)+joueur(1)+"</span>"+
  "<span class='teampay "+pay.cls+"'>"+
  "<span class='"+pay.cls+"'>"+pay.libelle+"</span>"+
  "<span class='paymode'>· "+pay.mode+"</span></span>"+
  "</article>";}
/* Nom et prénom côte à côte, en entier, jamais coupés, sur
   toutes les cartes : Équipes, Poules, Tableau final, Planning,
   Classement final, Convocation, Tous les joueurs, Vue TV.
   Si un nom très long dépasse la largeur de sa carte, on réduit
   sa taille juste ce qu'il faut pour qu'il tienne sur une seule
   ligne. La carte garde la même hauteur, l'alignement ne bouge
   pas. */
var NOMS_CARTES_SELECTEUR=[
 "#teamOrg .tpname",".tsname",".poolplayer .nom-clic",
 ".pm-names .pname","#screen-tirage .bm-names .nom-clic",
 ".plan-pname",".cf-names b",".convnom .nom-clic",
 ".tj-nom",".tvteam .nom-clic",".tvteam .pname",
 ".bar-noms .nom-clic",".eq-paynom",".comm-nom"].join(",");
function fitTeamNames(){
 var noms=document.querySelectorAll(NOMS_CARTES_SELECTEUR);
 var mesure=document.createRange();
 function largeurTexte(el){
  mesure.selectNodeContents(el);
  /* Union des rectangles du texte : elle compte aussi le €
     accolé au nom et sa marge, pour qu'il ne soit jamais
     coupé au bord sur les noms longs. */
  var rects=mesure.getClientRects(),gauche=Infinity,droite=0;
  for(var j=0;j<rects.length;j++){
   gauche=Math.min(gauche,rects[j].left);
   droite=Math.max(droite,rects[j].right);}
  return droite>gauche?droite-gauche:0;}
 for(var i=0;i<noms.length;i++){
  var el=noms[i];
  if(!el.getClientRects().length)continue;
  el.style.fontSize="";
  /* Un pixel de sécurité : même un demi-pixel de trop compte. */
  var dispo=el.clientWidth-1,besoin=largeurTexte(el);
  if(dispo<=0||besoin<=dispo)continue;
  var taille=parseFloat(window.getComputedStyle(el).fontSize)||15;
  var mini=el.classList.contains("plan-pname")?8
   :(el.classList.contains("tpname")?7.8:9.5);
  var reduite=Math.max(mini,Math.floor(taille*dispo/besoin*99)/100);
  el.style.fontSize=reduite+"px";
  /* Second passage, au cas où l'arrondi laisserait un pixel de trop. */
  while(largeurTexte(el)>dispo&&reduite>mini){
   reduite=Math.round((reduite-0.25)*100)/100;
   el.style.fontSize=reduite+"px";}}}
var fitNomsTimer=null;
function fitNomsCartesBientot(){
 clearTimeout(fitNomsTimer);
 fitNomsTimer=setTimeout(fitTeamNames,60);}
/* Après chaque nouvel affichage de cartes (score rentré, groupe
   de convocation déplié, recherche…), les noms sont réajustés.
   Les chronomètres, qui ne changent que du texte, sont ignorés. */
if(window.MutationObserver){
 var fitNomsObserver=new MutationObserver(function(mutations){
  for(var i=0;i<mutations.length;i++){
   var ajoutes=mutations[i].addedNodes;
   for(var j=0;j<ajoutes.length;j++){
    var n=ajoutes[j];
    if(n.nodeType!==1)continue;
    if(n.matches&&n.matches(NOMS_CARTES_SELECTEUR)){
     fitNomsCartesBientot();return;}
    if(n.querySelector&&n.querySelector(NOMS_CARTES_SELECTEUR)){
     fitNomsCartesBientot();return;}}}});
 var zoneEcrans=document.getElementById("screens");
 if(zoneEcrans)fitNomsObserver.observe(zoneEcrans,
  {childList:true,subtree:true});}
/* Constitution réelle des équipes : quand le nombre attendu
   est atteint (format du tournoi), les équipes en attente sont
   triées par poids (classement joueur 1 + joueur 2), les têtes
   de série d'abord, puis les poules en serpentin. Scores,
   paiements et convocations repartent à zéro pour CE tournoi. */
function formatTournoiActuel(){
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 return bracketFormatTournoi(t);}
function equipesAttendues(){return formatTournoiActuel().equipes;}
function taillesPoules(formule){
 if(!formule||formule==="direct")return[];
 if(formule.indexOf("x")>0){
  var p=formule.split("x");
  return Array.from({length:+p[0]||0},function(){return +p[1]||4;});}
 return formule.split("+").map(function(x){return +x||4;});}
function constituerEquipesSiPlein(){
 if(TEAMS.length)return false;
 var f=formatTournoiActuel();
 if(EQ_STATE.extra.length<f.equipes)return false;
 /* Classement manquant : on ne constitue pas, aucun rang inventé. */
 if(EQ_STATE.extra.slice(0,f.equipes).some(function(x){
  return !(x.r1>0)||!(x.r2>0);}))return false;
 var liste=EQ_STATE.extra.slice(0,f.equipes).slice()
  .sort(function(a,b){return (a.r1+a.r2)-(b.r1+b.r2);});
 var reste=EQ_STATE.extra.slice(f.equipes);
 TEAMS=liste.map(function(x,i){
  return{id:i+1,ts:i+1,p1:x.p1,p2:x.p2,r1:x.r1,r2:x.r2,
   poids:x.r1+x.r2,lic1:x.lic1||"",lic2:x.lic2||"",
   tel:x.tel||"",tel2:x.tel2||"",
   email1:x.email1||"",email2:x.email2||"",
   club1:x.club1||"",club2:x.club2||"",
   naissance1:x.naissance1||"",naissance2:x.naissance2||"",
   genre1:x.genre1||"",genre2:x.genre2||"",
   statutMoja:x.statutMoja||"",payeMoja:!!x.payeMoja,
   age1:x.age1||null,age2:x.age2||null};});
 TEAM_DEFAULTS=JSON.parse(JSON.stringify(TEAMS));
 ORG_TS=TEAMS.slice(0,Math.min(f.tetes,TEAMS.length))
  .map(function(t){return t.id;});
 var tailles=taillesPoules(f.poules);
 ORG_POOLS={A:[],B:[],C:[],D:[]};
 var lettres="ABCDEFGH";
 tailles.forEach(function(_,i){ORG_POOLS[lettres[i]]=[];});
 var enPoules=TEAMS.slice(ORG_TS.length).map(function(t){return t.id;});
 var ordre=[],tour=0;
 while(ordre.length<enPoules.length&&tailles.length){
  var seq=tailles.map(function(_,i){return i;});
  if(tour%2)seq.reverse();
  seq.forEach(function(i){
   if(ORG_POOLS[lettres[i]].length<tailles[i]&&
      ordre.length<enPoules.length){
    ORG_POOLS[lettres[i]].push(enPoules[ordre.length]);
    ordre.push(i);}});
  tour++;}
 POOLS=ORG_POOLS;
 EQ_STATE={extra:reste,effacees:false};
 POOL_STATE=poolDefaultState();
 POOLS2={};POOL2_STATE=poolDefaultState();POOL2_FAITE=false;
 poolPhaseVue=1;
 var heures=CONV_STATE.heures;
 CONV_STATE=convNormalise(null);CONV_STATE.heures=heures;
 PLAYER_EDITS={};TEAM_NOTES={};PLAN_STATE={places:{}};
 /* Paiement déjà fait sur Moja/Ten'Up : les deux joueurs payés
    en ligne, modifiable ensuite dans la fiche. */
 TEAMS.forEach(function(t){
  if(!t.payeMoja)return;
  [0,1].forEach(function(idx){
   PLAYER_EDITS[t.id+"-"+idx]={paye:true,mode:"En ligne",
    montant:25,prix:"25",payScope:"lui",payPar:""};});});
 BRACKET_STATE=bracketDefaultState();
 BRACKET_STATE.format=bracketFormatNormalise(f);
 BRACKET_STATE.taille=bracketTailleDepuisFormat(BRACKET_STATE.format);
 synchroniserBucket();
 return true;}
function renderTeams(filter){
 var f=sansAccents((filter||"").trim());
 var zone=document.getElementById("teamOrg");if(!zone)return;
 var recherche=document.getElementById("teamSearch");
 if(recherche)recherche.hidden=
  !TEAMS.length&&!(EQ_STATE.extra&&EQ_STATE.extra.length);
 var trouvees=f?TEAMS.filter(function(t){
  return sansAccents(t.p1+" "+t.p2).indexOf(f)>=0;}).length:TEAMS.length;
 /* 5 colonnes côte à côte : Têtes de série convoquées à 13 h 00
    pour le tableau, poules convoquées à 9 h 00. */
 function heureCol(blocId,defaut){
  return typeof convHeure==="function"&&
   typeof CONV_STATE!=="undefined"&&CONV_STATE
   ?convHeureFr(convHeure(convTournoi(),blocId)):defaut;}
 /* Têtes de série en 2 groupes : l'en-tête dit les deux heures. */
 function heureTS(){
  var deux=typeof CONV_STATE!=="undefined"&&CONV_STATE&&
   CONV_STATE.heures&&CONV_STATE.heures.tsDeuxGroupes;
  if(!deux)return heureCol("TS","13 h 00");
  function compact(h){
   return /:00$/.test(h)?convHeureFr(h).replace(" h 00"," h")
    :convHeureFr(h);}
  return compact(convHeure(convTournoi(),"TS1"))+" / "+
   compact(convHeure(convTournoi(),"TS2"));}
 var formatDirect=typeof BRACKET_STATE!=="undefined"&&
  BRACKET_STATE&&BRACKET_STATE.format&&
  BRACKET_STATE.format.direct;
 /* Tableau final, règle de Yann : jusqu'à 8 équipes,
    présentation horizontale validée, deux lignes visuelles,
    les têtes de série du tableau (guide FFT) 1 à 4 sur la
    première ligne, 5 à 8 sur la deuxième, cartes côte à
    côte, 4 par ligne. Au-delà de 8 équipes, présentation
    verticale : des colonnes de 4 équipes empilées dans
    l'ordre du poids (12 équipes = TS1 à TS4, n°5 à n°8,
    n°9 à n°12), badges TS puis n°. Au-delà de 16, on garde
    4 colonnes au maximum pour que les noms restent entiers,
    les colonnes grandissent en hauteur. */
 var nbTSDirect=formatDirect&&typeof bracketNbTS==="function"
  ?bracketNbTS(TEAMS.length,true):0;
 function directHTML(){
  var ids=TEAMS.map(function(t){return t.id;});
  var vertical=ids.length>8;
  var parGroupe=vertical&&ids.length>16
   ?Math.ceil(ids.length/4):4;
  var lignes=[];
  for(var i=0;i<ids.length;i+=parGroupe)
   lignes.push(ids.slice(i,i+parGroupe));
  /* Heure réelle : une seule pour tout le monde, ou du
     premier au dernier tour si l'arrivée est échelonnée. */
  var infoConv=typeof convGroupesReels==="function"
   ?convGroupesReels():null;
  var heuresConv=infoConv?infoConv.groupes.map(function(g){
   return heureCol(g.id,"9 h 00");}):[heureCol("TOUS","9 h 00")];
  var heureAffichee=heuresConv[0]===
   heuresConv[heuresConv.length-1]?heuresConv[0]
   :heuresConv[0]+" → "+heuresConv[heuresConv.length-1];
  function carteDirect(id){
   var badge=id<=nbTSDirect?"TS"+id:"n°"+id;
   var html=teamRowHTML(id,badge,f);
   if(id<=nbTSDirect)
    html=html.replace("class='teamrow","class='teamrow est-ts");
   return html;}
  function titreGroupe(groupe){
   var premier=groupe[0],dernier=groupe[groupe.length-1];
   function nom(id){return id<=nbTSDirect?"TS"+id:"n°"+id;}
   return premier===dernier?nom(premier)
    :nom(premier)+" à "+nom(dernier);}
  var groupesHTML=vertical
   ?"<div class='orgdirect-colonnes' style='--direct-cols:"+
    lignes.length+"'>"+
    lignes.map(function(colonne){
     var queTS=colonne.every(function(id){
      return id<=nbTSDirect;});
     return "<div class='orgdirect-colonne"+
      (queTS?" colonne-ts":"")+"'>"+
      "<h4 class='orgdirect-lab'>"+titreGroupe(colonne)+
      "</h4><div class='orgdirect-pile'>"+
      colonne.map(carteDirect).join("")+
      "</div></div>";}).join("")+"</div>"
   :lignes.map(function(ligne,li){
     var queTS=ligne.every(function(id){return id<=nbTSDirect;});
     return "<div class='orgdirect-ligne"+(queTS?" ligne-ts":"")+"'>"+
      (queTS&&li===0
       ?"<h4 class='orgdirect-lab'>Têtes de série</h4>":"")+
      "<div class='orgdirect-cartes'>"+
      ligne.map(carteDirect).join("")+
      "</div></div>";}).join("");
  return "<section class='orgcol col-ts orgdirect"+
   (vertical?" orgdirect-vertical":"")+"' "+
   "aria-label='Équipes, tableau final, "+TEAMS.length+
   " équipes, convocation à "+heureAffichee+"'>"+
   "<div class='orghead'><h3>Équipes — tableau final</h3>"+
   "<div class='orgheadsub'><span>"+TEAMS.length+" équipes</span>"+
   "<span class='orgheure'>"+horlogeConvSVG()+heureAffichee+
   "</span></div></div>"+groupesHTML+
   "</section>";}
 var colonnes=formatDirect?[]
  :(ORG_TS.length?[{cls:"col-ts",titre:"Têtes de série",
   heure:heureTS(),
   ids:ORG_TS,badge:function(id,i){return "TS"+(i+1);}}]:[])
  .concat(Object.keys(ORG_POOLS).filter(function(lettre){
   return ORG_POOLS[lettre].length;}).map(function(lettre){
   return{cls:"col-"+lettre.toLowerCase(),titre:"Poule "+lettre,
    heure:heureCol(lettre,"9 h 00"),ids:ORG_POOLS[lettre],
    badge:function(id){return String(id);}};})).concat([]);
 if(!TEAMS.length){
  var attendu=equipesAttendues();
  zone.innerHTML="<p class='eq-vide'>Aucune équipe constituée "+
   "dans ce tournoi pour le moment.<br>"+
   EQ_STATE.extra.length+" / "+attendu+" équipes en attente. "+
   "Actions, en haut : ajouter une équipe. Dès que les "+
   attendu+" équipes sont là, elles sont rangées toutes "+
   "seules : têtes de série, puis poules en serpentin.</p>"+
   (EQ_STATE.extra.length?
    "<div class='orgcols orgcols-1'><section class='orgcol col-attente'>"+
    "<div class='orghead'><h3>En attente</h3>"+
    "<div class='orgheadsub'><span>"+EQ_STATE.extra.length+
    " équipe"+(EQ_STATE.extra.length>1?"s":"")+"</span>"+
    "<span class='orgheure'>à constituer</span></div></div>"+
    EQ_STATE.extra.map(function(x,i){
     return "<article class='teamrow' data-lp-extra='"+i+"'><span class='teamtop'>"+
      "<span class='teambadge'>+"+(i+1)+"</span>"+
      "<span class='teampoids'>Équipe<b>"+(x.r1+x.r2)+
      "</b></span></span><span class='teamplayers'>"+
      "<span class='tp'><span class='tpname nom-clic'"+
      " data-fiche-extra='"+i+"-0' role='button' tabindex='0'"+
      " aria-label='Ouvrir la fiche de "+fmtNom(x.p1)+"'>"+
      fmtNom(x.p1)+
      "</span><span class='tprankline'><span class='tprank'>"+
      x.r1+"</span></span></span>"+
      "<span class='tp'><span class='tpname nom-clic'"+
      " data-fiche-extra='"+i+"-1' role='button' tabindex='0'"+
      " aria-label='Ouvrir la fiche de "+fmtNom(x.p2)+"'>"+
      fmtNom(x.p2)+
      "</span><span class='tprankline'><span class='tprank'>"+
      x.r2+"</span></span></span></span></article>";}).join("")+
    "</section></div>":"");
  return;}
 zone.innerHTML=
  (f&&!trouvees?"<p class='orgnone'>Aucun joueur trouvé. Essayez un autre prénom ou un autre nom.</p>":"")+
  "<p class='convlegende'>"+
  "<span><span class='convpoint gris'></span>Rien fait</span>"+
  "<span><span class='convicon rouge'>"+convEnveloppeSVG()+
  "</span>Convocation envoyée</span>"+
  "<span><span class='convicon bleu'>"+convEnveloppeSVG()+
  "</span>Confirmé</span>"+
  "<span><span class='convpoint vert'></span>Présent</span>"+
  "<span>Touchez le point : gris, rouge, bleu, vert, gris</span></p>"+
  (formatDirect?directHTML():"<div class='orgcols orgcols-"+Math.min(5,Math.max(1,colonnes.length))+"'>"+
  colonnes.map(function(col){
   return "<section class='orgcol "+col.cls+"' aria-label='"+col.titre+", "+
    col.ids.length+" équipes, convocation à "+col.heure+"'>"+
    "<div class='orghead'><h3>"+col.titre+"</h3>"+
    "<div class='orgheadsub'><span>"+col.ids.length+" équipes</span>"+
    "<span class='orgheure'>"+horlogeConvSVG()+col.heure+"</span></div></div>"+
    col.ids.map(function(id,i){
     return teamRowHTML(id,col.badge(id,i),f);}).join("")+
    "</section>";}).join("")+"</div>")+
  /* Équipes ajoutées : en attente, hors poules / tableau. */
  (EQ_STATE.extra.length?
   "<section class='orgcol col-attente"+
   (formatDirect?" orgdirect-attente":"")+
   "' aria-label='Équipes en "+
   "attente, "+EQ_STATE.extra.length+" équipes'>"+
   "<div class='orghead'><h3>En attente</h3>"+
   "<div class='orgheadsub'><span>"+EQ_STATE.extra.length+
   " équipe"+(EQ_STATE.extra.length>1?"s":"")+"</span>"+
   "<span class='orgheure'>à placer</span></div></div>"+
   EQ_STATE.extra.map(function(x,i){
    var trouve=!f||sansAccents(x.p1+" "+x.p2).indexOf(f)>=0;
    return "<article class='teamrow"+(f?(trouve?" found":" dim"):"")+
     "' data-lp-extra='"+i+
     "' aria-label='Équipe en attente : "+fmtNom(x.p1)+" et "+
     fmtNom(x.p2)+"'>"+
     "<span class='teamtop'><span class='teambadge'>+"+(i+1)+
     "</span><span class='teampoids'>Équipe<b>"+
     (x.r1+x.r2)+"</b></span></span>"+
     "<span class='teamplayers'>"+
     "<span class='tp'><span class='tpname nom-clic'"+
     " data-fiche-extra='"+i+"-0' role='button' tabindex='0'"+
     " aria-label='Ouvrir la fiche de "+fmtNom(x.p1)+"'>"+
     fmtNom(x.p1)+
     "</span><span class='tprankline'><span class='tprank'>"+
     x.r1+"</span></span></span>"+
     "<span class='tp'><span class='tpname nom-clic'"+
     " data-fiche-extra='"+i+"-1' role='button' tabindex='0'"+
     " aria-label='Ouvrir la fiche de "+fmtNom(x.p2)+"'>"+
     fmtNom(x.p2)+
     "</span><span class='tprankline'><span class='tprank'>"+
     x.r2+"</span></span></span></span>"+
     "<span class='teampay paytodo'><span class='paytodo'>0/2</span>"+
     "<span class='paymode'>· à payer</span></span>"+
     "</article>";}).join("")+
   "</section>":"");
 fitTeamNames();}
renderTeams("");
/* Rotation de l'iPad, menu masqué ou affiché, police arrivée :
   on réajuste les noms pour qu'aucun ne soit jamais coupé. */
var fitTimer=null;
window.addEventListener("resize",function(){
 clearTimeout(fitTimer);fitTimer=setTimeout(fitTeamNames,120);});
if(document.fonts&&document.fonts.ready)
 document.fonts.ready.then(function(){fitTeamNames();});
document.getElementById("teamSearch").addEventListener("input",function(){renderTeams(this.value);});
/* Actions, en haut d'Équipes : menu caché, panneau plié par
   défaut. Heures de convocation par groupe, paiement rapide de
   tous les joueurs, tout le monde d'un coup, constitution des
   équipes depuis Moja, ajout d'équipe (à la main ou depuis la
   base), effacement avec confirmation. Tout est sauvegardé à
   l'instant, Annuler en haut peut défaire. */
var eqView="menu";
function eqVueHead(titre){
 return "<div class='eq-vue-head'>"+
  "<button type='button' class='eq-retour' data-eq-vue='menu'>"+
  "← Actions</button><h3>"+titre+"</h3></div>";}
function eqMenuHTML(){
 var items=[
  ["heures","Heures de convocation",
   "Par groupe : têtes de série, poules"],
  ["paiement","Paiement rapide",
   "Tous les joueurs sur un seul écran"],
  ["toutlemonde","Tout le monde d'un coup",
   "Convoqués, confirmés, arrivés"],
  ["moja","Importer les équipes depuis Moja",
   "Fichier Excel des inscrits, aperçu avant validation"],
  ["ajouter","Ajouter une équipe",
   "Deux joueurs, à la main"],
  ["base","Ajouter une équipe depuis la base",
   "Joueurs déjà connus"],
  ["effacer","Effacer toutes les équipes",
   "Une confirmation sera demandée","danger"]];
 return "<div class='eq-menu'>"+
  items.map(function(it){
   return "<button type='button' class='eq-menuitem"+
    (it[3]?" "+it[3]:"")+"' data-eq-vue='"+it[0]+"'>"+
    "<span class='eq-menu-txt'><b>"+it[1]+"</b></span>"+
    "<span class='eq-chev' aria-hidden='true'>›</span></button>";
  }).join("")+"</div>";}
function eqHeureChamp(bloc,titre,couleur,valeur){
 return "<label class='eq-heure'>"+
  "<span class='eq-heure-titre'><span class='eq-dot'"+
  " style='background:"+couleur+"' aria-hidden='true'></span>"+
  titre+"</span>"+
  "<span class='eq-heure-champ'>"+horlogeConvSVG()+
  "<input type='time' data-eq-heure='"+bloc+"' value='"+valeur+
  "' aria-label='Heure de convocation "+titre+"'></span></label>";}
/* Groupes de convocation réels, selon la formule du
   tournoi ouvert — jamais de groupe imaginaire :
   - tableau final, tout le monde à la même heure :
     un seul groupe, « Toutes les équipes » ;
   - tableau final échelonné : un groupe par tour
     d'entrée (Tour 1, Tour 2…), chacun son créneau ;
     le 24 par vagues est échelonné par nature (5 tours) ;
   - poules : les têtes de série exemptées s'il y en a,
     puis les poules réellement constituées, seulement
     celles-là. */
function convFormatReel(){
 if(typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE&&
    BRACKET_STATE.format)
  return bracketFormatNormalise(BRACKET_STATE.format);
 return formatTournoiActuel();}
function convRangeLabel(ids){
 var trie=ids.slice().sort(function(a,b){return a-b;});
 if(!trie.length)return "";
 if(trie.length===1)return "n°"+trie[0];
 return "n°"+trie[0]+" à "+trie[trie.length-1];}
function convToursDirect(f){
 var cols={},ordre=[];
 try{bracketDefs(f.equipes).principal.forEach(function(d){
  [d.a,d.b].forEach(function(src){
   if(src&&src.type==="entrant"){
    if(!cols[d.col]){
     cols[d.col]={col:d.col,titreTour:d.colTitle,ids:[]};
     ordre.push(cols[d.col]);}
    if(cols[d.col].ids.indexOf(src.seed)<0)
     cols[d.col].ids.push(src.seed);}});});}catch(e){}
 ordre.sort(function(a,b){return a.col-b.col;});
 var vagues=typeof bracketVagues24==="function"&&
  bracketVagues24(f.equipes);
 var couleurs=["#33566f","#1b6fd1","#6d4fc2","#c2185b",
  "#14d8b4","#0e7a3d"];
 return ordre.map(function(c,i){
  var ids=c.ids.slice().sort(function(a,b){return a-b;});
  var nom=(c.titreTour||"").toLowerCase()
   .replace(" de finale","");
  if(/tour$/.test(nom)||nom==="tour préliminaire")nom="";
  return{id:vagues?(i<4?"V"+(i+1):"TS"):"T"+(i+1),
   titre:"Tour "+(i+1)+" — "+(i>0&&nom?nom+", ":"")+
    convRangeLabel(ids)+(i>0?" entrent":""),
   couleur:couleurs[i%couleurs.length],ids:ids};});}
function convDirectEchelonne(f,tours){
 if(!tours||tours.length<2)return false;
 var h=typeof CONV_STATE!=="undefined"&&CONV_STATE
  ?CONV_STATE.heures:null;
 if(h&&typeof h.directEchelonne==="boolean")
  return h.directEchelonne;
 return typeof bracketVagues24==="function"&&
  bracketVagues24(f.equipes);}
function convGroupesReels(){
 var f=convFormatReel();
 if(f.direct){
  var tours=convToursDirect(f);
  var tous=TEAMS.length?TEAMS.map(function(t){return t.id;})
   :Array.from({length:f.equipes},function(_,i){return i+1;});
  if(convDirectEchelonne(f,tours))
   return{format:f,direct:true,echelonne:true,tours:tours,
    groupes:tours.map(function(tr){
     return{id:tr.id,titre:tr.titre,couleur:tr.couleur,
      ids:tr.ids.filter(function(id){
       return tous.indexOf(id)>=0;})};})
     .filter(function(g){return g.ids.length;})};
  return{format:f,direct:true,echelonne:false,tours:tours,
   groupes:[{id:"TOUS",titre:"Toutes les équipes",
    couleur:"#0aa887",ids:tous}]};}
 var lettres=poolLettres();
 if(!lettres.length)
  lettres=taillesPoules(f.poules).map(function(_,i){
   return "ABCDEFGH"[i];});
 var couleursPoules={A:"#1b6fd1",B:"#6d4fc2",C:"#0e7a3d",
  D:"#c2185b",E:"#0e7490",F:"#b45309",G:"#4d7c0f",
  H:"#7c2d12"};
 var groupes=[];
 var nbTS=ORG_TS.length||f.tetes||0;
 if(nbTS>0){
  var deux=CONV_STATE.heures&&
   CONV_STATE.heures.tsDeuxGroupes&&nbTS>=4;
  var idsTS=ORG_TS.length?ORG_TS.slice()
   :Array.from({length:nbTS},function(_,i){return i+1;});
  if(deux){
   groupes.push({id:"TS1",titre:"Têtes de série 1–2",
    couleur:"#14d8b4",ids:idsTS.slice(0,2)});
   groupes.push({id:"TS2",titre:"Têtes de série 3–4",
    couleur:"#0aa887",ids:idsTS.slice(2)});}
  else groupes.push({id:"TS",titre:"Têtes de série",
   couleur:"#14d8b4",ids:idsTS});}
 lettres.forEach(function(l){
  groupes.push({id:l,titre:"Poule "+l,
   couleur:couleursPoules[l]||"#33475c",
   ids:(POOLS[l]||[]).slice()});});
 /* Aucune équipe constituée oubliée, même si d'anciennes
    données ne la rangent nulle part. */
 if(TEAMS.length){
  var vus={};
  groupes.forEach(function(g){
   g.ids.forEach(function(id){vus[id]=true;});});
  var oubliees=TEAMS.map(function(t){return t.id;})
   .filter(function(id){return !vus[id];});
  if(oubliees.length)
   groupes.push({id:"AUTRES",titre:"Équipes à placer",
    couleur:"#8aa5b8",ids:oubliees});}
 return{format:f,direct:false,echelonne:false,tours:[],
  groupes:groupes};}
function eqHeuresHTML(){
 var t=convTournoi();
 var info=convGroupesReels();
 var champs="",bascule="",note="";
 if(info.direct){
  if(info.tours.length>=2){
   function choix(mode,libelle,actif){
    return "<button type='button' class='eq-toggle' "+
     "data-eq-direct-mode='"+mode+"' aria-pressed='"+actif+
     "'><span class='eq-toggle-dot' aria-hidden='true'>"+
     (actif?"✓":"")+"</span>"+libelle+"</button> ";}
   bascule=choix("meme","Tout le monde à la même heure",
     !info.echelonne)+
    choix("echelonne","Arrivée échelonnée, tour par tour",
     info.echelonne);}
  note=info.echelonne
   ?"Un créneau par tour d'entrée : à vous de choisir "+
    "chaque heure. La page Convocation suit à l'instant."
   :"Tableau final : tout le monde convoqué à la même "+
    "heure. La page Convocation suit à l'instant.";
  champs=info.groupes.map(function(g){
   return eqHeureChamp(g.id,g.titre,g.couleur,
    convHeure(t,g.id));}).join("");
 }else{
  var poules=info.groupes.filter(function(g){
   return /^[A-H]$/.test(g.id);});
  var nbTS=ORG_TS.length||info.format.tetes||0;
  if(nbTS>=4){
   var deux=!!(CONV_STATE.heures&&
    CONV_STATE.heures.tsDeuxGroupes);
   bascule="<button type='button' class='eq-toggle' "+
    "data-eq-ts2 aria-pressed='"+deux+"'>"+
    "<span class='eq-toggle-dot' aria-hidden='true'>"+
    (deux?"✓":"")+"</span>"+
    "Les têtes de série en 2 groupes (TS1–TS2, TS3–TS4)"+
    "</button>";}
  note="Une heure par groupe réel : les en-têtes des "+
   "colonnes ici et la page Convocation suivent à l'instant.";
  info.groupes.forEach(function(g){
   /* Raccourci seulement s'il y a plusieurs vraies poules,
      juste avant la première poule. */
   if(poules.length>=2&&g.id===poules[0].id){
    var heuresPoules=poules.map(function(p){
     return convHeure(t,p.id);});
    var commune=heuresPoules.every(function(h){
     return h===heuresPoules[0];})?heuresPoules[0]:"";
    champs+=eqHeureChamp("TOUTES",
     "Toutes les poules d'un coup","#33475c",commune);}
   champs+=eqHeureChamp(g.id,g.titre,g.couleur,
    convHeure(t,g.id));});
 }
 return eqVueHead("Heures de convocation")+
  "<p class='eq-note'>"+note+"</p>"+bascule+
  "<div class='eq-heures'>"+champs+"</div>";}
/* Paiement rapide : tous les joueurs, Prénom NOM, un toucher
   fait tourner En ligne → Espèces → Carte → À payer, un
   toucher sur le prix fait tourner le prix. */
function eqPrixActuel(p){
 var opts=["20","25","40","45","50","offert","avoir"];
 return opts.indexOf(String(p.prix))>=0?String(p.prix)
  :String(+p.montant||25);}
function eqModeActuel(p){
 if(!p.paye)return "À payer";
 if(p.prix==="offert"||p.prix==="avoir")
  return pfPrixLabel(p.prix);
 return pfModeLabel(p.mode)||"Carte";}
function eqPayNormaliserPartenaire(t,idx){
 var partner=getPlayer(t,1-idx);
 if(partner.payScope==="equipe"||partner.payPar){
  setPlayerEdit(t,1-idx,"payScope","lui");
  setPlayerEdit(t,1-idx,"payPar","");
  if(partner.paye&&!(+partner.montant)&&
     partner.prix!=="offert"&&partner.prix!=="avoir"){
   setPlayerEdit(t,1-idx,"montant",25);
   setPlayerEdit(t,1-idx,"prix","25");}}}
function eqPayAppliquer(t,idx,mode,prix){
 eqPayNormaliserPartenaire(t,idx);
 var special=prix==="offert"||prix==="avoir";
 if(mode==="À payer"){
  setPlayerEdit(t,idx,"paye",false);
  setPlayerEdit(t,idx,"montant",special?25:+prix);
  setPlayerEdit(t,idx,"prix",special?"25":prix);
 }else{
  setPlayerEdit(t,idx,"paye",true);
  setPlayerEdit(t,idx,"mode",special?pfPrixLabel(prix):mode);
  setPlayerEdit(t,idx,"montant",special?0:+prix);
  setPlayerEdit(t,idx,"prix",prix);}
 setPlayerEdit(t,idx,"payScope","lui");
 setPlayerEdit(t,idx,"payPar","");}
function eqPaiementHTML(){
 if(!TEAMS.length)
  return eqVueHead("Paiement rapide")+
   "<p class='eq-note'>Aucune équipe constituée dans ce "+
   "tournoi pour le moment.</p>";
 var nbPaye=0;
 TEAMS.forEach(function(t){
  [0,1].forEach(function(idx){
   if(getPlayer(t,idx).paye)nbPaye++;});});
 var infoPay=convGroupesReels();
 var nbTSPay=infoPay.direct
  ?bracketNbTS(infoPay.format.equipes,true):0;
 function badgePay(g){
  return function(id){
   if(g.id==="TS"||g.id==="TS1"||g.id==="TS2")
    return "TS"+(ORG_TS.indexOf(id)+1);
   if(infoPay.direct)
    return id<=nbTSPay?"TS"+id:"n°"+id;
   return String(id);};}
 var colonnes=[];
 infoPay.groupes.forEach(function(g){
  var ids=g.ids.filter(function(id){return T(id);});
  if(!ids.length)return;
  /* Un seul gros groupe (direct, même heure) : lignes de 4,
     comme l'écran Équipes, plutôt qu'une colonne sans fin. */
  if(infoPay.groupes.length===1&&ids.length>4){
   for(var i=0;i<ids.length;i+=4){
    var part=ids.slice(i,i+4);
    colonnes.push({titre:(part.every(function(id){
      return id<=nbTSPay;})?"TS":"n°")+
      part[0]+" à "+part[part.length-1],
     ids:part,badge:badgePay(g)});}}
  else colonnes.push({titre:g.titre,ids:ids,
   badge:badgePay(g)});});
 return eqVueHead("Paiement rapide")+
  "<p class='eq-note'>Touchez le moyen de paiement pour le "+
  "faire tourner : En ligne → Espèces → Carte → À payer. "+
  "Touchez le prix pour le changer. Sauvegardé à chaque "+
  "toucher.</p>"+
  "<div class='eq-paytop'><span class='eq-paycount'>"+nbPaye+
  " / "+(TEAMS.length*2)+" joueurs payés</span>"+
  "<button type='button' class='eq-retour' data-eq-toutligne>"+
  "Tout le monde en ligne · 25 €</button></div>"+
  "<div class='eq-paycols'>"+colonnes.map(function(col){
   return "<div class='eq-paycol'><h4>"+col.titre+"</h4>"+
    col.ids.map(function(id,i){
     var t=T(id);
     return "<div class='eq-payteam'>"+
      "<span class='eq-paybadge'>"+col.badge(id,i)+
      " · Équipe "+t.poids+"</span>"+
      [0,1].map(function(idx){
       var p=getPlayer(t,idx);
       var mode=eqModeActuel(p);
       return "<div class='eq-payrow'>"+
        "<span class='eq-paynom'"+
        nomClicAttrs(t.id,idx,p.nom)+">"+fmtNom(p.nom)+"</span>"+
        "<button type='button' class='eq-paymode "+
        (p.paye?"ok":"todo")+"' data-eq-paymode='"+
        t.id+"-"+idx+"' aria-label='Paiement de "+
        fmtNom(p.nom)+" : "+mode+
        ". Toucher pour changer.'>"+mode+"</button>"+
        "<button type='button' class='eq-payprix' "+
        "data-eq-payprix='"+t.id+"-"+idx+
        "' aria-label='Prix pour "+fmtNom(p.nom)+" : "+
        pfPrixLabel(eqPrixActuel(p))+
        ". Toucher pour changer.'>"+
        pfPrixLabel(eqPrixActuel(p))+"</button></div>";
      }).join("")+"</div>";
    }).join("")+"</div>";
  }).join("")+"</div>";}
function eqComptes(){
 var c={convoques:0,confirmes:0,presents:0};
 TEAMS.forEach(function(t){
  [0,1].forEach(function(idx){
   var cle=t.id+"-"+idx;
   if(CONV_STATE.envois[cle])c.convoques++;
   if(CONV_STATE.confirmations[cle])c.confirmes++;
   if(CONV_STATE.presences[cle])c.presents++;});});
 return c;}
function eqToutLeMondeHTML(){
 if(!TEAMS.length)
  return eqVueHead("Tout le monde d'un coup")+
   "<p class='eq-note'>Aucune équipe constituée dans ce "+
   "tournoi pour le moment.</p>";
 var c=eqComptes();
 function gros(action,titre,compte){
  return "<button type='button' class='eq-grosbtn' "+
   "data-eq-tout='"+action+"'><b>"+titre+"</b>"+
   "<span class='eq-compte'>"+compte+" / "+(TEAMS.length*2)+"</span></button>";}
 return eqVueHead("Tout le monde d'un coup")+
  "<p class='eq-note'>Un seul toucher pour les "+
  (TEAMS.length*2)+" joueurs. "+
  "Convoqués = enveloppe rouge, confirmés = enveloppe "+
  "bleue, arrivés = point vert présent. "+
  "Annuler, en haut, peut défaire.</p>"+
  gros("convoques","Tous convoqués",c.convoques)+
  gros("confirmes","Tous confirmés",c.confirmes)+
  gros("presents","Tous arrivés",c.presents);}
/* ================= Import Moja réel =================
   Moja n'a pas de liaison directe ouverte aux logiciels : l'échange
   passe par le fichier Excel des inscrits exporté depuis Moja
   (feuilles tableau final, qualifications, liste d'attente).
   Ici : dépôt du fichier (.xlsx, .xls, .csv) ou texte collé,
   colonnes reconnues toutes seules (nom, prénom, date de
   naissance, e-mail, téléphone, club, classement, licence,
   genre), aperçu complet, doublons signalés, rien n'est importé
   avant le clic de validation de Yann. Le fichier reste sur
   l'iPad, il n'est envoyé nulle part. */
var MOJA_IMPORT=null;
var MOJA_CHAMPS=[
 ["nom","Nom"],["prenom","Prénom"],["nomComplet","Nom complet"],
 ["licence","Licence"],["classement","Classement"],
 ["naissance","Date de naissance"],["email","E-mail"],
 ["tel","Téléphone"],["club","Club"],["genre","Genre"]];
function mojaNorm(s){
 return pfSansAccents(String(s==null?"":s))
  .replace(/[^a-z0-9]+/g," ").trim();}
function mojaEsc(s){
 return String(s==null?"":s).replace(/&/g,"&amp;")
  .replace(/</g,"&lt;").replace(/>/g,"&gt;")
  .replace(/"/g,"&quot;").replace(/'/g,"&#39;");}
var MOJA_SYNONYMES={
 nom:["nom","nom de famille","nom joueur","lastname","last name"],
 prenom:["prenom","firstname","first name"],
 nomComplet:["nom complet","nom prenom","prenom nom",
  "nom et prenom","prenom et nom","joueur","player","nom du joueur"],
 licence:["licence","n licence","numero licence","num licence",
  "licence fft","n de licence","numero de licence","lic"],
 classement:["classement","rang","rank","classement padel","clt",
  "classement fft","rang padel"],
 naissance:["date de naissance","naissance","ne le","nee le",
  "date naissance","birth","ddn"],
 email:["email","e mail","courriel","mail","adresse email",
  "adresse e mail","adresse courriel"],
 tel:["telephone","tel","portable","mobile","telephone portable",
  "numero de telephone","gsm","telephone mobile"],
 club:["club","club de rattachement","rattachement",
  "club padel","structure","club fft"],
 genre:["genre","sexe","civilite"],
 statut:["statut","liste","phase","tableau"],
 paiement:["paiement","paye","reglement","statut paiement",
  "paiement en ligne"],
 equipe:["equipe","paire","n equipe","numero equipe","team",
  "n paire","numero paire"]};
/* En-tête de colonne -> {joueur:1|2|0, champ} ou null.
   Reconnaît « Nom joueur 1 », « Licence partenaire », « J2 club »… */
function mojaColonne(entete){
 var h=mojaNorm(entete);
 if(!h)return null;
 var joueur=0,m;
 if(m=h.match(/^(?:joueur|partenaire|player|j)\s*([12])\s+(.+)$/)){
  joueur=+m[1];h=m[2];}
 else if(m=h.match(/^partenaire\s+(.+)$/)){joueur=2;h=m[1];}
 else if(m=h.match(/^(.+?)\s+(?:joueur|partenaire|player|j)\s*([12])$/)){
  h=m[1];joueur=+m[2];}
 else if(m=h.match(/^(.+?)\s+([12])$/)){h=m[1];joueur=+m[2];}
 var champs=Object.keys(MOJA_SYNONYMES);
 for(var i=0;i<champs.length;i++){
  if(MOJA_SYNONYMES[champs[i]].indexOf(h)>=0)
   return{joueur:joueur,champ:champs[i]};}
 return null;}
function mojaMappingAuto(entetes){
 var map={j1:{},j2:{},commun:{}};
 entetes.forEach(function(entete,idx){
  var c=mojaColonne(entete);
  if(!c)return;
  var cible=c.joueur===2?map.j2:c.joueur===1?map.j1:
   (c.champ==="statut"||c.champ==="paiement"||c.champ==="equipe")
   ?map.commun:map.j1;
  if(cible[c.champ]==null)cible[c.champ]=entete;});
 return map;}
function mojaScoreEntetes(entetes){
 var champs={};
 entetes.forEach(function(e){
  var c=mojaColonne(e);if(c)champs[c.champ]=1;});
 return Object.keys(champs).length+
  ((champs.nom||champs.nomComplet)?3:0)+
  (champs.licence?2:0)+(champs.classement?2:0);}
/* Texte délimité : CSV Moja/Excel, point-virgule français,
   tabulations quand on colle depuis Excel ou Numbers. */
function mojaParseTexte(texte){
 texte=String(texte||"").replace(/^\ufeff/,"");
 var lignes=texte.split(/\r\n|\r|\n/).filter(function(l){
  return l.trim()!=="";}).slice(0,5);
 var delim=";",best=-1;
 [";","\t",",","|"].forEach(function(d){
  var n=lignes.reduce(function(s,l){
   return s+l.split(d).length-1;},0);
  if(n>best){best=n;delim=d;}});
 var rows=[],row=[],cell="",q=false;
 for(var i=0;i<texte.length;i++){
  var ch=texte[i];
  if(q){
   if(ch==='"'){
    if(texte[i+1]==='"'){cell+='"';i++;}
    else q=false;}
   else cell+=ch;}
  else if(ch==='"'&&cell==="")q=true;
  else if(ch===delim){row.push(cell);cell="";}
  else if(ch==="\n"||ch==="\r"){
   if(ch==="\r"&&texte[i+1]==="\n")i++;
   row.push(cell);cell="";
   if(row.some(function(c){return String(c).trim()!=="";}))
    rows.push(row);
   row=[];}
  else cell+=ch;}
 row.push(cell);
 if(row.some(function(c){return String(c).trim()!=="";}))
  rows.push(row);
 return rows;}
/* Fichier Excel .xlsx lu sur l'iPad, sans bibliothèque :
   décompression du zip, feuilles et textes partagés. */
function mojaZipEntrees(buf){
 var dv=new DataView(buf),n=buf.byteLength,eocd=-1;
 for(var i=n-22;i>=Math.max(0,n-66000);i--){
  if(dv.getUint32(i,true)===0x06054b50){eocd=i;break;}}
 if(eocd<0)throw new Error("zip");
 var total=dv.getUint16(eocd+10,true);
 var pos=dv.getUint32(eocd+16,true),entrees={};
 for(var k=0;k<total;k++){
  if(dv.getUint32(pos,true)!==0x02014b50)break;
  var methode=dv.getUint16(pos+10,true);
  var tailleComp=dv.getUint32(pos+20,true);
  var lenNom=dv.getUint16(pos+28,true);
  var lenExtra=dv.getUint16(pos+30,true);
  var lenCom=dv.getUint16(pos+32,true);
  var offset=dv.getUint32(pos+42,true);
  var nom=new TextDecoder().decode(
   new Uint8Array(buf,pos+46,lenNom));
  entrees[nom]={methode:methode,tailleComp:tailleComp,
   offset:offset};
  pos+=46+lenNom+lenExtra+lenCom;}
 return entrees;}
function mojaZipLire(buf,entree){
 var dv=new DataView(buf);
 var lenNom=dv.getUint16(entree.offset+26,true);
 var lenExtra=dv.getUint16(entree.offset+28,true);
 var debut=entree.offset+30+lenNom+lenExtra;
 var data=new Uint8Array(buf,debut,entree.tailleComp);
 if(entree.methode===0)
  return Promise.resolve(new TextDecoder().decode(data));
 if(typeof DecompressionStream==="undefined")
  return Promise.reject(new Error("decompression"));
 var flux=new Blob([data]).stream()
  .pipeThrough(new DecompressionStream("deflate-raw"));
 return new Response(flux).text();}
function mojaXmlTexte(noeud){
 var out="";
 noeud.childNodes.forEach(function(enfant){
  if(enfant.nodeType===3)out+=enfant.nodeValue;
  else if(enfant.nodeType===1)out+=mojaXmlTexte(enfant);});
 return out;}
function mojaColIndex(ref){
 var lettres=String(ref||"").match(/^[A-Z]+/);
 if(!lettres)return 0;
 var n=0;
 lettres[0].split("").forEach(function(c){
  n=n*26+(c.charCodeAt(0)-64);});
 return n-1;}
function mojaParseXlsx(buf){
 var entrees=mojaZipEntrees(buf);
 function lire(nom){
  return entrees[nom]?mojaZipLire(buf,entrees[nom])
   :Promise.resolve("");}
 return Promise.all([lire("xl/workbook.xml"),
  lire("xl/_rels/workbook.xml.rels"),
  lire("xl/sharedStrings.xml")]).then(function(parts){
  var parser=new DOMParser();
  var wb=parser.parseFromString(parts[0],"text/xml");
  var rels=parser.parseFromString(parts[1],"text/xml");
  var cibles={};
  rels.querySelectorAll("Relationship").forEach(function(r){
   cibles[r.getAttribute("Id")]=r.getAttribute("Target");});
  var partages=[];
  if(parts[2]){
   var ss=parser.parseFromString(parts[2],"text/xml");
   ss.querySelectorAll("si").forEach(function(si){
    partages.push(mojaXmlTexte(si));});}
  var feuilles=[];
  wb.querySelectorAll("sheet").forEach(function(s){
   var rid=s.getAttribute("r:id")||
    s.getAttributeNS(
     "http://schemas.openxmlformats.org/officeDocument/2006/relationships","id");
   var cible=cibles[rid]||"";
   if(cible.charAt(0)==="/")cible=cible.slice(1);
   else if(cible.indexOf("xl/")!==0)cible="xl/"+cible;
   feuilles.push({nom:s.getAttribute("name")||"Feuille",
    chemin:cible});});
  if(!feuilles.length)
   feuilles=[{nom:"Feuille",chemin:"xl/worksheets/sheet1.xml"}];
  return Promise.all(feuilles.map(function(f){
   return lire(f.chemin).then(function(xml){
    var doc=parser.parseFromString(xml,"text/xml");
    var rows=[];
    doc.querySelectorAll("row").forEach(function(r){
     var ligne=[];
     r.querySelectorAll("c").forEach(function(c){
      var idx=mojaColIndex(c.getAttribute("r"));
      var type=c.getAttribute("t"),val="";
      var v=c.querySelector("v"),is=c.querySelector("is");
      if(type==="s"&&v)val=partages[+v.textContent]||"";
      else if(type==="inlineStr"&&is)val=mojaXmlTexte(is);
      else if(v)val=v.textContent;
      ligne[idx]=val;});
     for(var i=0;i<ligne.length;i++)
      if(ligne[i]==null)ligne[i]="";
     if(ligne.some(function(c){
      return String(c).trim()!=="";}))rows.push(ligne);});
    return{nom:f.nom,rows:rows};});}));
 }).then(function(feuilles){
  return feuilles.filter(function(f){return f.rows.length;});});}
function mojaParseHtmlTable(texte){
 var doc=new DOMParser().parseFromString(texte,"text/html");
 var feuilles=[];
 doc.querySelectorAll("table").forEach(function(table,i){
  var rows=[];
  table.querySelectorAll("tr").forEach(function(tr){
   var ligne=[];
   tr.querySelectorAll("td,th").forEach(function(td){
    ligne.push(td.textContent.trim());});
   if(ligne.some(function(c){return c!=="";}))rows.push(ligne);});
  if(rows.length)feuilles.push({nom:"Feuille "+(i+1),rows:rows});});
 return feuilles;}
/* Une feuille brute -> en-têtes + lignes de données. La ligne de
   titres est cherchée dans les 15 premières lignes : Moja met
   parfois le nom du tournoi au-dessus du tableau. */
function mojaFeuillePreparee(feuille){
 var bestIdx=-1,bestScore=0;
 feuille.rows.slice(0,15).forEach(function(row,i){
  var score=mojaScoreEntetes(row);
  if(score>bestScore){bestScore=score;bestIdx=i;}});
 if(bestIdx<0||bestScore<5){
  var largeur=Math.max.apply(null,feuille.rows.map(
   function(r){return r.length;}));
  return{nom:feuille.nom,sansTitres:true,
   entetes:Array.from({length:largeur},function(_,i){
    return "Colonne "+(i+1);}),
   rows:feuille.rows};}
 return{nom:feuille.nom,sansTitres:false,
  entetes:feuille.rows[bestIdx].map(function(e,i){
   return String(e).trim()||("Colonne "+(i+1));}),
  rows:feuille.rows.slice(bestIdx+1)};}
function mojaDateISO(val){
 var s=String(val==null?"":val).trim();
 if(!s)return"";
 if(/^\d+(\.\d+)?$/.test(s)){
  var serial=+s;
  if(serial>20000&&serial<80000){
   var d=new Date(Date.UTC(1899,11,30)+serial*86400000);
   return d.toISOString().slice(0,10);}
  return"";}
 var m=s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
 if(m)return m[1]+"-"+("0"+m[2]).slice(-2)+"-"+("0"+m[3]).slice(-2);
 m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
 if(m)return m[3]+"-"+("0"+m[2]).slice(-2)+"-"+("0"+m[1]).slice(-2);
 m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2})$/);
 if(m){
  var an=+m[3]+(+m[3]>30?1900:2000);
  return an+"-"+("0"+m[2]).slice(-2)+"-"+("0"+m[1]).slice(-2);}
 return"";}
function mojaTelFr(val){
 var s=String(val==null?"":val).trim();
 if(!s)return"";
 var d=s.replace(/[^0-9+]/g,"");
 if(d.indexOf("+33")===0)d="0"+d.slice(3);
 else if(d.indexOf("0033")===0)d="0"+d.slice(4);
 if(/^0\d{9}$/.test(d))
  return d.replace(/(\d{2})(?=.)/g,"$1 ").trim();
 return s;}
function mojaGenre(val){
 var s=mojaNorm(val);
 if(!s)return"";
 if(["f","femme","dame","dames","madame","mme","female","w"]
  .indexOf(s)>=0)return"Dames";
 if(["h","m","homme","hommes","monsieur","male","messieurs"]
  .indexOf(s)>=0)return"Hommes";
 return String(val).trim();}
function mojaJoueur(row,entetes,mapJoueur){
 function val(champ){
  var entete=mapJoueur[champ];
  if(entete==null)return"";
  var idx=entetes.indexOf(entete);
  return idx>=0?String(row[idx]==null?"":row[idx]).trim():"";}
 var nom=val("nom"),prenom=val("prenom");
 if(!nom&&!prenom&&val("nomComplet")){
  var complet=val("nomComplet").replace(/\s+/g," ");
  var enteteComplet=mojaNorm(mapJoueur.nomComplet);
  var parts=complet.split(" ");
  if(parts.length>1){
   if(enteteComplet==="prenom nom"||
      enteteComplet==="prenom et nom"){
    prenom=parts[0];nom=parts.slice(1).join(" ");}
   else{nom=parts.slice(0,-1).join(" ");
    prenom=parts[parts.length-1];}}
  else nom=complet;}
 var classementBrut=val("classement");
 var classement=null;
 var mc=classementBrut.replace(/\s/g,"").match(/\d+/);
 if(mc&&+mc[0]>0)classement=+mc[0];
 return{
  nom:nom.toLocaleUpperCase("fr"),
  prenom:prenom?fmtPrenom(prenom):"",
  licence:val("licence").replace(/\s+/g,"").toUpperCase(),
  classement:classement,
  classementBrut:classementBrut,
  naissance:mojaDateISO(val("naissance")),
  naissanceBrute:val("naissance"),
  email:val("email").toLowerCase(),
  tel:mojaTelFr(val("tel")),
  club:val("club"),
  genre:mojaGenre(val("genre"))};}
function mojaJoueurVide(j){
 return !j.nom&&!j.prenom&&!j.licence;}
function mojaCleJoueur(j){
 return j.licence?"lic:"+j.licence
  :"nom:"+mojaNorm(j.prenom+" "+j.nom);}
function mojaStatutFeuille(nomFeuille,valeurStatut){
 var s=mojaNorm((valeurStatut||"")+" "+(nomFeuille||""));
 if(s.indexOf("attente")>=0)return"Liste d'attente";
 if(s.indexOf("qualif")>=0)return"Qualifications";
 if(s.indexOf("tableau final")>=0)return"Tableau final";
 return"";}
function mojaPaiement(val){
 var s=mojaNorm(val);
 if(!s)return null;
 if(s.indexOf("paye")>=0||s==="oui"||s.indexOf("en ligne")>=0||
    s.indexOf("regle")>=0)return true;
 if(s.indexOf("non")>=0||s.indexOf("attente")>=0||
    s.indexOf("impaye")>=0)return false;
 return null;}
/* Construit les équipes depuis les feuilles et le mapping.
   Deux formes acceptées : une ligne = une paire (colonnes
   joueur 1 et joueur 2), ou une ligne = un joueur (paires
   regroupées par numéro d'équipe, sinon deux par deux). */
function mojaConstruireEquipes(){
 var imp=MOJA_IMPORT,equipes=[];
 imp.feuilles.forEach(function(feuille){
  var map={
   j1:{},j2:{},commun:{}};
  ["j1","j2","commun"].forEach(function(groupe){
   Object.keys(imp.mapping[groupe]).forEach(function(champ){
    var entete=imp.mapping[groupe][champ];
    if(feuille.entetes.indexOf(entete)>=0)
     map[groupe][champ]=entete;});});
  if(!Object.keys(map.j1).length&&!Object.keys(map.j2).length){
   var auto=mojaMappingAuto(feuille.entetes);
   map=auto;}
  var paireParLigne=Object.keys(map.j2).length>0;
  function commun(row,champ){
   var entete=map.commun[champ];
   if(entete==null)return"";
   var idx=feuille.entetes.indexOf(entete);
   return idx>=0?String(row[idx]==null?"":row[idx]).trim():"";}
  if(paireParLigne){
   feuille.rows.forEach(function(row){
    var j1=mojaJoueur(row,feuille.entetes,map.j1);
    var j2=mojaJoueur(row,feuille.entetes,map.j2);
    if(mojaJoueurVide(j1)&&mojaJoueurVide(j2))return;
    equipes.push({j1:j1,j2:j2,
     statut:mojaStatutFeuille(feuille.nom,commun(row,"statut")),
     paye:mojaPaiement(commun(row,"paiement"))});});
  }else{
   var groupes={},ordre=[];
   feuille.rows.forEach(function(row,i){
    var j=mojaJoueur(row,feuille.entetes,map.j1);
    if(mojaJoueurVide(j))return;
    var cle=commun(row,"equipe")||("ligne"+Math.floor(i/2));
    if(!groupes[cle]){
     groupes[cle]={joueurs:[],
      statut:mojaStatutFeuille(feuille.nom,commun(row,"statut")),
      paye:mojaPaiement(commun(row,"paiement"))};
     ordre.push(cle);}
    groupes[cle].joueurs.push(j);});
   ordre.forEach(function(cle){
    var g=groupes[cle];
    for(var i=0;i<g.joueurs.length;i+=2){
     equipes.push({j1:g.joueurs[i],
      j2:g.joueurs[i+1]||mojaJoueur([],[],{}),
      statut:g.statut,paye:g.paye});}});}});
 /* Doublons : dans le fichier, et contre le tournoi ouvert. */
 var existants={};
 TEAMS.forEach(function(t){
  [t.p1,t.p2].forEach(function(n){
   existants["nom:"+mojaNorm(n)]=fmtNom(n);});
  [t.lic1,t.lic2].forEach(function(l){
   var lic=String(l||"").replace(/^Licence\s*/i,"")
    .replace(/\s+/g,"").toUpperCase();
   if(lic)existants["lic:"+lic]=lic;});});
 (EQ_STATE.extra||[]).forEach(function(x){
  [x.p1,x.p2].forEach(function(n){
   existants["nom:"+mojaNorm(n)]=fmtNom(n);});
  [x.lic1,x.lic2].forEach(function(l){
   var lic=String(l||"").replace(/^Licence\s*/i,"")
    .replace(/\s+/g,"").toUpperCase();
   if(lic)existants["lic:"+lic]=lic;});});
 var vus={};
 equipes.forEach(function(eq,i){
  eq.id=i;eq.alertes=[];eq.erreurs=[];
  [eq.j1,eq.j2].forEach(function(j,idx){
   var qui="Joueur "+(idx+1);
   if(mojaJoueurVide(j)){
    eq.erreurs.push(qui+" manquant");return;}
   if(!j.nom||!j.prenom)
    eq.alertes.push(qui+" : nom ou prénom incomplet");
   if(!j.classement)
    eq.alertes.push(qui+" : classement "+
     (j.classementBrut?"« "+j.classementBrut+" » non lu":"manquant"));
   if(!j.licence)eq.alertes.push(qui+" : licence manquante");
   if(!j.email)eq.alertes.push(qui+" : e-mail manquant");
   else if(j.email.indexOf("@")<0)
    eq.alertes.push(qui+" : e-mail illisible");
   if(!j.tel)eq.alertes.push(qui+" : téléphone manquant");
   if(j.naissanceBrute&&!j.naissance)
    eq.alertes.push(qui+" : date de naissance illisible");
   var cle=mojaCleJoueur(j);
   if(existants[cle])
    eq.alertes.push(qui+" déjà dans ce tournoi (doublon)");
   else if(vus[cle])
    eq.alertes.push(qui+" en double dans le fichier");
   vus[cle]=true;});
  eq.doublon=eq.alertes.some(function(a){
   return a.indexOf("doublon")>=0||a.indexOf("en double")>=0;});
  eq.coche=!eq.erreurs.length&&!eq.doublon&&
   eq.statut!=="Liste d'attente";});
 return equipes;}
function mojaNomAffiche(j){
 return mojaEsc(fmtNom((j.prenom+" "+j.nom).trim()));}
function mojaDetailJoueur(j){
 var bits=[];
 if(j.licence)bits.push("Licence "+j.licence);
 if(j.genre)bits.push(j.genre);
 if(j.naissance)bits.push("né(e) le "+pfDateFr(j.naissance));
 if(j.club)bits.push(j.club);
 if(j.email)bits.push(j.email);
 if(j.tel)bits.push(j.tel);
 return bits.join(" · ");}
function mojaMappingHTML(){
 var imp=MOJA_IMPORT;
 var entetes=[];
 imp.feuilles.forEach(function(f){
  f.entetes.forEach(function(e){
   if(entetes.indexOf(e)<0)entetes.push(e);});});
 function select(groupe,champ,label){
  var valeur=imp.mapping[groupe][champ]||"";
  return "<label class='moja-map'>"+label+
   "<select data-moja-map='"+groupe+"."+champ+"' "+
   "aria-label='Colonne "+label+"'>"+
   "<option value=''>— absente —</option>"+
   entetes.map(function(e){
    return "<option value='"+mojaEsc(e)+"'"+
     (e===valeur?" selected":"")+">"+mojaEsc(e)+"</option>";})
   .join("")+"</select></label>";}
 var incomplet=!imp.equipes.length||
  imp.equipes.some(function(eq){return eq.erreurs.length;});
 return "<details class='moja-mapping'"+(incomplet?" open":"")+">"+
  "<summary>Colonnes reconnues — corriger si besoin</summary>"+
  "<div class='moja-mapgrid'><h4>Joueur 1</h4>"+
  MOJA_CHAMPS.map(function(c){
   return select("j1",c[0],c[1]);}).join("")+"</div>"+
  "<div class='moja-mapgrid'><h4>Joueur 2 (si une ligne = une paire)</h4>"+
  MOJA_CHAMPS.map(function(c){
   return select("j2",c[0],c[1]);}).join("")+"</div>"+
  "</details>";}
function mojaApercuHTML(){
 var imp=MOJA_IMPORT;
 if(!imp)return"";
 if(imp.erreur)
  return "<p class='moja-erreur'>"+mojaEsc(imp.erreur)+"</p>";
 var cochees=imp.equipes.filter(function(eq){
  return eq.coche;}).length;
 var attendu=equipesAttendues();
 var deja=TEAMS.length+(EQ_STATE.extra||[]).length;
 var html="<div class='moja-apercu'>"+
  "<p class='moja-resume'><b>"+imp.equipes.length+
  " équipe"+(imp.equipes.length>1?"s":"")+" lue"+
  (imp.equipes.length>1?"s":"")+"</b>"+
  (imp.source?" dans "+mojaEsc(imp.source):"")+
  " · "+cochees+" cochée"+(cochees>1?"s":"")+
  " · tournoi prévu : "+attendu+" équipes"+
  (deja?" · déjà "+deja+" dans ce tournoi":"")+"</p>"+
  mojaMappingHTML()+
  "<div class='moja-choix'>"+
  "<button type='button' class='eq-retour' data-moja-tout='1'>"+
  "Tout cocher</button>"+
  "<button type='button' class='eq-retour' data-moja-tout='0'>"+
  "Tout décocher</button></div>"+
  "<div class='moja-liste'>";
 html+=imp.equipes.map(function(eq){
  var poids=(eq.j1.classement&&eq.j2.classement)
   ?eq.j1.classement+eq.j2.classement:null;
  return "<label class='moja-eq"+(eq.erreurs.length?" erreur":"")+
   (eq.doublon?" doublon":"")+"'>"+
   "<input type='checkbox' data-moja-eq='"+eq.id+"'"+
   (eq.coche?" checked":"")+(eq.erreurs.length?" disabled":"")+
   " aria-label='Importer cette équipe'>"+
   "<span class='moja-eqmain'>"+
   "<span class='moja-eqnoms'><span class='nom-clic'"+
   " data-fiche-moja='"+eq.id+"-0' role='button' tabindex='0'>"+
   mojaNomAffiche(eq.j1)+"</span>"+
   " <span class='moja-rank'>"+(eq.j1.classement||"?")+"</span>"+
   " / <span class='nom-clic' data-fiche-moja='"+eq.id+"-1'"+
   " role='button' tabindex='0'>"+mojaNomAffiche(eq.j2)+"</span>"+
   " <span class='moja-rank'>"+(eq.j2.classement||"?")+"</span>"+
   (poids?" <span class='moja-poids'>Équipe "+poids+"</span>":"")+
   (eq.statut?" <span class='moja-statut'>"+mojaEsc(eq.statut)+
    "</span>":"")+
   (eq.paye===true?" <span class='moja-paye'>Payé</span>":"")+
   "</span>"+
   "<span class='moja-eqdetail'>"+mojaEsc(mojaDetailJoueur(eq.j1))+
   "</span>"+
   "<span class='moja-eqdetail'>"+mojaEsc(mojaDetailJoueur(eq.j2))+
   "</span>"+
   eq.erreurs.map(function(a){
    return "<span class='moja-alerte forte'>"+mojaEsc(a)+"</span>";})
   .join("")+
   eq.alertes.map(function(a){
    return "<span class='moja-alerte'>"+mojaEsc(a)+"</span>";})
   .join("")+
   "</span></label>";}).join("");
 html+="</div>";
 if(TEAMS.length)
  html+="<p class='eq-note'>Les équipes de ce tournoi sont déjà "+
   "constituées : l'import ira en attente, sans toucher aux "+
   "matchs, scores ni paiements en cours.</p>";
 if((EQ_STATE.extra||[]).length&&!TEAMS.length)
  html+="<div class='moja-mode' role='radiogroup' "+
   "aria-label='Que faire des équipes déjà en attente'>"+
   "<label><input type='radio' name='mojaMode' value='ajouter'"+
   (imp.mode!=="remplacer"?" checked":"")+
   "> Ajouter aux "+EQ_STATE.extra.length+
   " équipes en attente</label>"+
   "<label><input type='radio' name='mojaMode' value='remplacer'"+
   (imp.mode==="remplacer"?" checked":"")+
   "> Remplacer les équipes en attente</label></div>";
 html+="<button type='button' class='eq-grosbtn primaire' "+
  "data-moja-importer "+(cochees?"":"disabled")+">"+
  "<b>Importer les "+cochees+" équipes cochées</b>"+
  "<span class='eq-compte'>sauvegardé à l'instant, "+
  "Annuler peut défaire</span></button></div>";
 return html;}
function eqMojaHTML(){
 return eqVueHead("Importer les équipes depuis Moja")+
  "<p class='eq-note'>Sur Moja, ouvrez le tournoi et exportez "+
  "les inscrits en Excel. Déposez ce fichier ici : nom, prénom, "+
  "date de naissance, e-mail, téléphone, club, classement, "+
  "licence et genre sont lus tout seuls. Vous vérifiez l'aperçu, "+
  "puis vous validez. Le fichier reste sur cet iPad.</p>"+
  "<label class='moja-depot'>"+
  "<b>Choisir le fichier Moja</b>"+
  "<span>Excel (.xlsx, .xls) ou CSV — tableau final, "+
  "qualifications et liste d'attente lus ensemble</span>"+
  "<input type='file' id='mojaFichier' "+
  "accept='.xlsx,.xls,.csv,.tsv,.txt' "+
  "aria-label='Choisir le fichier exporté depuis Moja'></label>"+
  "<details class='moja-coller'><summary>Ou coller le tableau "+
  "copié depuis Moja ou Excel</summary>"+
  "<textarea id='mojaColle' rows='6' "+
  "aria-label='Coller les lignes copiées depuis Moja' "+
  "placeholder='Collez ici les lignes, titres compris'></textarea>"+
  "<button type='button' class='eq-grosbtn' data-moja-analyser>"+
  "<b>Lire le tableau collé</b></button></details>"+
  "<div id='mojaZone'>"+mojaApercuHTML()+"</div>";}
function mojaRafraichir(){
 var zone=document.getElementById("mojaZone");
 if(zone)zone.innerHTML=mojaApercuHTML();}
function mojaRecevoirFeuilles(feuilles,source){
 var preparees=feuilles.map(mojaFeuillePreparee)
  .filter(function(f){return f.rows.length;});
 if(!preparees.length){
  MOJA_IMPORT={erreur:"Aucune ligne lisible dans ce fichier. "+
   "Vérifiez que c'est bien l'export des inscrits de Moja, "+
   "puis réessayez.",equipes:[],feuilles:[],mapping:
   {j1:{},j2:{},commun:{}},source:source,mode:"ajouter"};
  mojaRafraichir();return;}
 MOJA_IMPORT={feuilles:preparees,source:source,mode:"ajouter",
  mapping:mojaMappingAuto(preparees[0].entetes),equipes:[]};
 MOJA_IMPORT.equipes=mojaConstruireEquipes();
 mojaRafraichir();
 if(!MOJA_IMPORT.equipes.length)
  toast("Aucune équipe reconnue : vérifiez les colonnes "+
   "ci-dessous, corrigez-les si besoin.",6200);}
function mojaLireFichier(fichier){
 if(!fichier)return;
 var nom=fichier.name||"fichier";
 var bas=nom.toLowerCase();
 function erreur(msg){
  MOJA_IMPORT={erreur:msg,equipes:[],feuilles:[],
   mapping:{j1:{},j2:{},commun:{}},source:nom,mode:"ajouter"};
  mojaRafraichir();}
 if(bas.endsWith(".xlsx")){
  fichier.arrayBuffer().then(mojaParseXlsx)
   .then(function(feuilles){
    mojaRecevoirFeuilles(feuilles,nom);})
   .catch(function(){
    erreur("Ce fichier Excel n'a pas pu être lu. "+
     "Réexportez les inscrits depuis Moja, ou enregistrez "+
     "le fichier en CSV puis déposez-le ici.");});
  return;}
 fichier.text().then(function(texte){
  if(texte.indexOf("<table")>=0||texte.indexOf("<TABLE")>=0){
   mojaRecevoirFeuilles(mojaParseHtmlTable(texte),nom);return;}
  if(/[\x00-\x08\x0e-\x1f]/.test(texte.slice(0,2000))){
   erreur("Ancien format Excel (.xls) illisible ici. "+
    "Ouvrez le fichier dans Excel ou Numbers et "+
    "enregistrez-le en .xlsx ou en CSV, puis déposez-le ici.");
   return;}
  mojaRecevoirFeuilles([{nom:"Tableau",rows:mojaParseTexte(texte)}],
   nom);}).catch(function(){
  erreur("Le fichier n'a pas pu être lu sur cet iPad.");});}
function mojaImporter(){
 var imp=MOJA_IMPORT;
 if(!imp||!imp.equipes)return;
 var choisies=imp.equipes.filter(function(eq){return eq.coche;});
 if(!choisies.length)return;
 var nouvelles=choisies.map(function(eq){
  return{
   p1:(eq.j1.prenom+" "+eq.j1.nom).trim(),
   p2:(eq.j2.prenom+" "+eq.j2.nom).trim(),
   r1:eq.j1.classement||0,r2:eq.j2.classement||0,
   lic1:eq.j1.licence,lic2:eq.j2.licence,
   tel:eq.j1.tel,tel2:eq.j2.tel,
   email1:eq.j1.email,email2:eq.j2.email,
   club1:eq.j1.club,club2:eq.j2.club,
   naissance1:eq.j1.naissance,naissance2:eq.j2.naissance,
   genre1:eq.j1.genre,genre2:eq.j2.genre,
   statutMoja:eq.statut||"",
   payeMoja:eq.paye===true};});
 if(imp.mode==="remplacer"&&!TEAMS.length)
  EQ_STATE.extra=nouvelles;
 else
  EQ_STATE.extra=(EQ_STATE.extra||[]).concat(nouvelles);
 if(!TEAMS.length)EQ_STATE.effacees=true;
 var constitue=constituerEquipesSiPlein();
 MOJA_IMPORT=null;
 renderEqActions("menu");
 eqApresChangement();
 if(typeof renderBracket==="function")renderBracket();
 if(typeof renderPlanning==="function")renderPlanning();
 if(typeof renderConvocation==="function")renderConvocation();
 toast(constitue
  ?nouvelles.length+" équipes importées de Moja et constituées : "+
   TEAMS.length+" équipes rangées, têtes de série puis poules "+
   "en serpentin. Sauvegardé à l'instant ; Annuler peut défaire."
  :nouvelles.length+" équipes importées de Moja, en attente ("+
   EQ_STATE.extra.length+" / "+equipesAttendues()+
   "). Sauvegardé à l'instant ; Annuler peut défaire.",7000);}
var eqDoublonConfirme=null;
function eqDoublonJoueur(nom){
 var cible=pfSansAccents(nom).trim();
 var trouve=null;
 TEAMS.forEach(function(t){
  [t.p1,t.p2].forEach(function(n){
   if(pfSansAccents(n).trim()===cible)trouve=fmtNom(n);});});
 (EQ_STATE.extra||[]).forEach(function(x){
  [x.p1,x.p2].forEach(function(n){
   if(pfSansAccents(n).trim()===cible)trouve=fmtNom(n);});});
 return trouve;}
function eqAjouterHTML(){
 return eqVueHead("Ajouter une équipe")+
  "<p class='eq-note'>L'équipe arrive en attente, après "+
  "les poules, le temps de la placer.</p>"+
  "<form class='eq-form' id='eqAddForm'>"+
  "<label>Joueur 1 — prénom et nom"+
  "<input id='eqAddP1' type='text' autocomplete='off' "+
  "aria-label='Joueur 1, prénom et nom' "+
  "placeholder='Prénom NOM'></label>"+
  "<label>Son classement"+
  "<input id='eqAddR1' type='number' min='1' inputmode='numeric' "+
  "aria-label='Classement du joueur 1' "+
  "placeholder='Ex. 640'></label>"+
  "<label>Joueur 2 — prénom et nom"+
  "<input id='eqAddP2' type='text' autocomplete='off' "+
  "aria-label='Joueur 2, prénom et nom' "+
  "placeholder='Prénom NOM'></label>"+
  "<label>Son classement"+
  "<input id='eqAddR2' type='number' min='1' inputmode='numeric' "+
  "aria-label='Classement du joueur 2' "+
  "placeholder='Ex. 720'></label>"+
  "<div class='eq-form-actions'>"+
  "<button type='submit' class='eq-grosbtn primaire'>"+
  "<b>Ajouter l'équipe en attente</b></button></div></form>";}
function eqBaseHTML(){
 if(!EQ_BASE.length)
  return eqVueHead("Ajouter une équipe depuis la base")+
   "<p class='eq-note'>La base de joueurs est vide pour "+
   "l'instant : elle se remplira avec vos vrais joueurs.</p>";
 var options=EQ_BASE.map(function(j,i){
  return "<option value='"+i+"'>"+fmtNom(j.nom)+
   " · classement "+j.rank+"</option>";}).join("");
 return eqVueHead("Ajouter une équipe depuis la base")+
  "<p class='eq-note'>Deux joueurs déjà connus, hors tournoi. "+
  "L'équipe arrive en attente, après les poules.</p>"+
  "<form class='eq-form' id='eqBaseForm'>"+
  "<label>Joueur 1<select id='eqBase1' "+
  "aria-label='Joueur 1 dans la base'>"+options+
  "</select></label>"+
  "<label>Joueur 2<select id='eqBase2' "+
  "aria-label='Joueur 2 dans la base'>"+options+
  "</select></label>"+
  "<div class='eq-form-actions'>"+
  "<button type='submit' class='eq-grosbtn primaire'>"+
  "<b>Ajouter l'équipe en attente</b></button></div></form>";}
function eqEffacerHTML(){
 if(!TEAMS.length&&!EQ_STATE.extra.length)
  return eqVueHead("Effacer toutes les équipes")+
   "<p class='eq-note'>Il n'y a déjà aucune équipe "+
   "dans ce tournoi.</p>";
 return eqVueHead("Effacer toutes les équipes")+
  "<p class='eq-note'>Les équipes de CE tournoi seulement "+
  "disparaissent, avec leurs scores, paiements et "+
  "convocations. Les autres tournois ne sont pas touchés. "+
  "Annuler, en haut, peut défaire.</p>"+
  "<button type='button' class='eq-grosbtn danger' "+
  "data-eq-effacer><b>Oui, effacer les équipes de ce tournoi</b>"+
  "</button>"+
  "<button type='button' class='eq-grosbtn' data-eq-vue='menu'>"+
  "<b>Non, garder les équipes</b></button>";}
function renderEqActions(vue){
 var panel=document.getElementById("eqActionsPanel");
 if(!panel||typeof CONV_STATE==="undefined"||!CONV_STATE)return;
 if(vue)eqView=vue;
 panel.classList.toggle("eq-menu-open",eqView==="menu");
 panel.innerHTML=
  eqView==="heures"?eqHeuresHTML():
  eqView==="paiement"?eqPaiementHTML():
  eqView==="toutlemonde"?eqToutLeMondeHTML():
  eqView==="moja"?eqMojaHTML():
  eqView==="ajouter"?eqAjouterHTML():
  eqView==="base"?eqBaseHTML():
  eqView==="effacer"?eqEffacerHTML():
  eqMenuHTML();
 if(eqView==="base"){
  var s2=document.getElementById("eqBase2");
  if(s2&&EQ_BASE.length>1)s2.selectedIndex=1;}}
function eqApresChangement(){
 renderTeams(document.getElementById("teamSearch").value);
 if(typeof renderConvocation==="function")renderConvocation();
 if(typeof refreshPool==="function")refreshPool();
 if(typeof renderTousJoueurs==="function")renderTousJoueurs();
 saveState();}
document.getElementById("eqActionsBtn")
 .addEventListener("click",function(){
  var panel=document.getElementById("eqActionsPanel");
  var ouvrir=panel.hidden;
  if(ouvrir)renderEqActions("menu");
  panel.hidden=!ouvrir;
  this.setAttribute("aria-expanded",ouvrir?"true":"false");});
function eqFermerActions(){
 var panel=document.getElementById("eqActionsPanel");
 var btn=document.getElementById("eqActionsBtn");
 if(panel&&!panel.hidden){panel.hidden=true;
  if(btn)btn.setAttribute("aria-expanded","false");}}
document.addEventListener("click",function(e){
 var panel=document.getElementById("eqActionsPanel");
 var btn=document.getElementById("eqActionsBtn");
 if(!panel||panel.hidden)return;
 /* composedPath : le clic dans la fenêtre peut la reconstruire
    (choix d'un outil), la cible d'origine n'est alors plus dans
    la page, mais le chemin du clic, lui, reste vrai. */
 var chemin=e.composedPath?e.composedPath():[];
 if(chemin.indexOf(panel)>=0||chemin.indexOf(btn)>=0)return;
 eqFermerActions();});
document.addEventListener("keydown",function(e){
 if(e.key==="Escape")eqFermerActions();});
document.getElementById("eqActionsPanel")
 .addEventListener("click",function(e){
  var vue=e.target.closest("[data-eq-vue]");
  if(vue){renderEqActions(vue.getAttribute("data-eq-vue"));
   return;}
  var modeDirect=e.target.closest("[data-eq-direct-mode]");
  if(modeDirect){
   var infoMode=convGroupesReels();
   var echelonne=modeDirect.getAttribute(
    "data-eq-direct-mode")==="echelonne";
   CONV_STATE.heures.directEchelonne=echelonne;
   if(echelonne){
    /* Chaque tour part de l'heure commune, puis Yann
       ajuste chaque créneau. */
    var heureCommune=convHeure(convTournoi(),"TOUS");
    infoMode.tours.forEach(function(tr){
     if(!CONV_STATE.heures[tr.id])
      CONV_STATE.heures[tr.id]=heureCommune;});
   }else if(infoMode.tours.length){
    CONV_STATE.heures.TOUS=convHeure(convTournoi(),
     infoMode.tours[0].id);}
   renderEqActions("heures");eqApresChangement();
   toast(echelonne
    ?"Arrivée échelonnée : un créneau par tour, à vous "+
     "de choisir chaque heure. Sauvegardé à l'instant."
    :"Tout le monde à la même heure : un seul créneau. "+
     "Sauvegardé à l'instant.",5200);
   return;}
  if(e.target.closest("[data-eq-ts2]")){
   var deux=!(CONV_STATE.heures&&
    CONV_STATE.heures.tsDeuxGroupes);
   CONV_STATE.heures.tsDeuxGroupes=deux;
   if(deux){
    if(!CONV_STATE.heures.TS1)
     CONV_STATE.heures.TS1=convHeure(convTournoi(),"TS");
    if(!CONV_STATE.heures.TS2)
     CONV_STATE.heures.TS2=convHeure(convTournoi(),"TS");
   }else{
    CONV_STATE.heures.TS=convHeure(convTournoi(),"TS1");}
   renderEqActions("heures");eqApresChangement();
   toast(deux
    ?"Têtes de série en 2 groupes : TS1–TS2 à "+
     convHeureFr(convHeure(convTournoi(),"TS1"))+", TS3–TS4 à "+
     convHeureFr(convHeure(convTournoi(),"TS2"))+
     ". Convocation suit, sauvegardé à l'instant."
    :"Têtes de série regroupées à "+
     convHeureFr(convHeure(convTournoi(),"TS"))+
     ". Convocation suit, sauvegardé à l'instant.",5200);
   return;}
  var payMode=e.target.closest("[data-eq-paymode]");
  if(payMode){
   var parts=payMode.getAttribute("data-eq-paymode").split("-");
   var t=T(+parts[0]),idx=+parts[1],p=getPlayer(t,idx);
   var ordre=["En ligne","Espèces","Carte","À payer"];
   var actuel=eqModeActuel(p);
   var suivant=ordre[(ordre.indexOf(actuel)+1)%ordre.length];
   var prix=eqPrixActuel(p);
   if(suivant!=="À payer"&&(prix==="offert"||prix==="avoir"))
    prix="25";
   eqPayAppliquer(t,idx,suivant,prix);
   renderEqActions("paiement");eqApresChangement();
   toast(fmtNom(p.nom)+" : "+
    (suivant==="À payer"?"remis à payer"
     :"payé en "+suivant.toLowerCase()+
      " · "+pfPrixLabel(prix))+
    ", sauvegardé à l'instant.");
   return;}
  var payPrix=e.target.closest("[data-eq-payprix]");
  if(payPrix){
   var parts2=payPrix.getAttribute("data-eq-payprix").split("-");
   var t2=T(+parts2[0]),idx2=+parts2[1],p2=getPlayer(t2,idx2);
   var opts=["20","25","40","45","50","offert","avoir"];
   var nouveau=opts[(opts.indexOf(eqPrixActuel(p2))+1)%opts.length];
   var mode2=eqModeActuel(p2);
   if(nouveau==="offert"||nouveau==="avoir")
    eqPayAppliquer(t2,idx2,pfPrixLabel(nouveau),nouveau);
   else
    eqPayAppliquer(t2,idx2,
     mode2==="Offert"||mode2==="Avoir"?"Carte":mode2,nouveau);
   renderEqActions("paiement");eqApresChangement();
   toast(fmtNom(p2.nom)+" : prix "+pfPrixLabel(nouveau)+
    ", sauvegardé à l'instant.");
   return;}
  if(e.target.closest("[data-eq-toutligne]")){
   TEAMS.forEach(function(eq){
    [0,1].forEach(function(i){
     eqPayAppliquer(eq,i,"En ligne","25");});});
   renderEqActions("paiement");eqApresChangement();
   toast("Tout le monde a payé en ligne · 25 €. "+
    "Touchez ensuite les exceptions. Sauvegardé à l'instant ; "+
    "Annuler, en haut, peut défaire.",5600);
   return;}
  var tout=e.target.closest("[data-eq-tout]");
  if(tout){
   var action=tout.getAttribute("data-eq-tout");
   var maintenant=Date.now();
   TEAMS.forEach(function(eq){
    [0,1].forEach(function(i){
     var cle=eq.id+"-"+i;
     if(!CONV_STATE.envois[cle])
      CONV_STATE.envois[cle]=maintenant;
     if(action!=="convoques"){
      if(!CONV_STATE.confirmations[cle])
       CONV_STATE.confirmations[cle]=maintenant;
      setPlayerEdit(eq,i,"statut","Confirmé");}
     if(action==="presents"&&!CONV_STATE.presences[cle])
      CONV_STATE.presences[cle]=maintenant;});});
   renderEqActions("toutlemonde");eqApresChangement();
   toast(action==="presents"
    ?"Tout le monde est arrivé, sauvegardé à "+
     "l'instant. Annuler, en haut, peut défaire."
    :action==="confirmes"
    ?"Tout le monde est confirmé, "+
     "sauvegardé à l'instant. Annuler, en haut, peut défaire."
    :"Tout le monde est convoqué, "+
     "sauvegardé à l'instant. Annuler, en haut, peut défaire.",
    5600);
   return;}
  if(e.target.closest("[data-moja-analyser]")){
   var colle=document.getElementById("mojaColle");
   if(!colle||!colle.value.trim()){
    toast("Collez d'abord les lignes copiées depuis Moja, "+
     "titres compris.");return;}
   mojaRecevoirFeuilles(
    [{nom:"Tableau collé",rows:mojaParseTexte(colle.value)}],
    "le tableau collé");
   return;}
  var toutMoja=e.target.closest("[data-moja-tout]");
  if(toutMoja&&MOJA_IMPORT){
   var cocher=toutMoja.getAttribute("data-moja-tout")==="1";
   MOJA_IMPORT.equipes.forEach(function(eq){
    eq.coche=cocher&&!eq.erreurs.length;});
   mojaRafraichir();return;}
  if(e.target.closest("[data-moja-importer]")){
   mojaImporter();return;}
  if(e.target.closest("[data-eq-effacer]")){
   TEAMS=[];TEAM_DEFAULTS=[];ORG_TS=[];
   ORG_POOLS={A:[],B:[],C:[],D:[]};POOLS=ORG_POOLS;
 POOLS2={};POOL2_STATE=poolDefaultState();POOL2_FAITE=false;poolPhaseVue=1;
   PLAYER_EDITS={};TEAM_NOTES={};PLAN_STATE={places:{}};
   POOL_STATE=poolDefaultState();
   BRACKET_STATE=bracketDefaultState();
   BRACKET_STATE.format=bracketFormatNormalise(
    formatTournoiActuel());
   BRACKET_STATE.taille=bracketTailleDepuisFormat(
    BRACKET_STATE.format);
   var heuresEff=CONV_STATE.heures;
   CONV_STATE=convNormalise(null);CONV_STATE.heures=heuresEff;
   EQ_STATE={extra:[],effacees:true};
   synchroniserBucket();
   renderEqActions("menu");eqApresChangement();
   toast("Équipes de ce tournoi effacées. Les autres "+
    "tournois ne sont pas touchés. Annuler, en haut, peut "+
    "défaire.",6200);
   return;}});
document.getElementById("eqActionsPanel")
 .addEventListener("submit",function(e){
  e.preventDefault();
  if(e.target.id==="eqAddForm"){
   var p1=document.getElementById("eqAddP1").value.trim();
   var p2=document.getElementById("eqAddP2").value.trim();
   var r1=+document.getElementById("eqAddR1").value;
   var r2=+document.getElementById("eqAddR2").value;
   if(!p1||!p2){
    toast("Il faut les deux joueurs : prénom et nom de "+
     "chacun.");return;}
   if(!(r1>0)||!(r2>0)){
    toast("Classement manquant : saisissez le classement des "+
     "deux joueurs, aucun classement n'est inventé.");
    document.getElementById(!(r1>0)?"eqAddR1":"eqAddR2")
     .focus();
    return;}
   var doublon=eqDoublonJoueur(p1)||eqDoublonJoueur(p2);
   var signatureDoublon=pfSansAccents(p1)+"|"+pfSansAccents(p2);
   if(doublon&&eqDoublonConfirme!==signatureDoublon){
    eqDoublonConfirme=signatureDoublon;
    toast("Attention, doublon possible : "+doublon+
     " est déjà dans ce tournoi. Touchez encore « Ajouter » "+
     "si c'est bien un homonyme.",7000);
    return;}
   eqDoublonConfirme=null;
   EQ_STATE.extra.push({p1:p1,p2:p2,r1:r1,r2:r2});
   var constitue=constituerEquipesSiPlein();
   if(!TEAMS.length)EQ_STATE.effacees=true;
   renderEqActions("menu");eqApresChangement();
   if(typeof renderBracket==="function")renderBracket();
   if(typeof renderPlanning==="function")renderPlanning();
   if(typeof renderConvocation==="function")renderConvocation();
   toast(constitue
    ?"Équipes constituées : "+TEAMS.length+" équipes rangées"+
     (formatTournoiActuel().direct
      ?" pour le tableau final. "
      :", "+ORG_TS.length+" têtes de série, poules en serpentin. ")+
     "Sauvegardé à l'instant."
    :fmtNom(p1)+" / "+fmtNom(p2)+" : équipe en attente ("+
     EQ_STATE.extra.length+" / "+equipesAttendues()+"). "+
     "Sauvegardé à l'instant.",5600);
   return;}
  if(e.target.id==="eqBaseForm"){
   var i1=+document.getElementById("eqBase1").value;
   var i2=+document.getElementById("eqBase2").value;
   if(i1===i2){
    toast("Choisissez deux joueurs différents.");return;}
   var j1=EQ_BASE[i1],j2=EQ_BASE[i2];
   EQ_STATE.extra.push({p1:j1.nom,p2:j2.nom,
    r1:j1.rank,r2:j2.rank});
   constituerEquipesSiPlein();
   if(!TEAMS.length)EQ_STATE.effacees=true;
   renderEqActions("menu");eqApresChangement();
   toast(fmtNom(j1.nom)+" / "+fmtNom(j2.nom)+" : équipe "+
    "ajoutée depuis la base, en attente après les "+
    "poules. Sauvegardé à l'instant ; Annuler, en haut, "+
    "peut défaire.",5600);}});
document.addEventListener("change",function(e){
 if(e.target.id==="mojaFichier"){
  mojaLireFichier(e.target.files&&e.target.files[0]);return;}
 var caseMoja=e.target.closest("[data-moja-eq]");
 if(caseMoja&&MOJA_IMPORT){
  var eqMoja=MOJA_IMPORT.equipes[+caseMoja.getAttribute("data-moja-eq")];
  if(eqMoja)eqMoja.coche=caseMoja.checked;
  mojaRafraichir();return;}
 var mapMoja=e.target.closest("[data-moja-map]");
 if(mapMoja&&MOJA_IMPORT){
  var partsMoja=mapMoja.getAttribute("data-moja-map").split(".");
  if(mapMoja.value)
   MOJA_IMPORT.mapping[partsMoja[0]][partsMoja[1]]=mapMoja.value;
  else delete MOJA_IMPORT.mapping[partsMoja[0]][partsMoja[1]];
  MOJA_IMPORT.equipes=mojaConstruireEquipes();
  mojaRafraichir();return;}
 if(e.target.name==="mojaMode"&&MOJA_IMPORT){
  MOJA_IMPORT.mode=e.target.value;return;}
 var champ=e.target.closest("[data-eq-heure]");
 if(!champ||!champ.value)return;
 var bloc=champ.getAttribute("data-eq-heure");
 var titre;
 var infoChamp=convGroupesReels();
 var lettresReelles=infoChamp.groupes
  .filter(function(g){return /^[A-H]$/.test(g.id);})
  .map(function(g){return g.id;});
 if(bloc==="TOUTES"){
  lettresReelles.forEach(function(l){
   CONV_STATE.heures[l]=champ.value;});
  titre="Toutes les poules";
 }else{
  CONV_STATE.heures[bloc]=champ.value;
  var groupeChamp=infoChamp.groupes.filter(function(g){
   return g.id===bloc;})[0];
  titre=groupeChamp?groupeChamp.titre:bloc;}
 /* Les autres champs d'heure du panneau suivent sans le
    refermer : toutes les poules, et le champ commun. */
 var t=convTournoi();
 document.querySelectorAll("[data-eq-heure]").forEach(
  function(input){
   var b=input.getAttribute("data-eq-heure");
   if(b==="TOUTES"){
    var hs=lettresReelles.map(function(l){
     return convHeure(t,l);});
    input.value=hs.length&&hs.every(function(h){
     return h===hs[0];})?hs[0]:"";
   }else input.value=convHeure(t,b);});
 renderTeams(document.getElementById("teamSearch").value);
 if(typeof renderConvocation==="function")renderConvocation();
 saveState();
 toast(titre+" : convocation à "+convHeureFr(champ.value)+
  ". En-tête de la colonne et Convocation à jour, "+
  "sauvegardé à l'instant. Annuler, en haut, peut défaire.",
  5200);});
/* Fiche joueur en fenêtre au milieu de l'écran : un clic sur un
   nom ouvre SA fiche. Téléphone, e-mail, classement et âge se
   corrigent directement dans la fenêtre ; chaque modification est
   sauvegardée à l'instant. SMS à l'équipe en premier (le plus
   utilisé), puis SMS, WhatsApp, e-mail : le clic ouvre le message
   tout prêt, rien ne part sans que Yann appuie sur Envoyer. */
var teamLastFocus=null,pfCurrent=null;
var PF_ICONS={
 sms:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'/></svg>",
 equipe:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2'/><circle cx='9' cy='7' r='4'/><path d='M23 21v-2a4 4 0 0 0-3-3.87'/><path d='M16 3.13a4 4 0 0 1 0 7.75'/></svg>",
 wa:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z'/></svg>",
 mail:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect x='2' y='4' width='20' height='16' rx='2'/><path d='m22 7-10 6L2 7'/></svg>",
 copy:"<svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect x='9' y='9' width='13' height='13' rx='2'/><path d='M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'/></svg>",
 check:"<svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M20 6 9 17l-5-5'/></svg>"};
function pfEsc(s){
 return String(s==null?"":s).replace(/&/g,"&amp;")
  .replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")
  .replace(/'/g,"&#39;");}
function pfDigits(tel){return String(tel||"").replace(/[^0-9+]/g,"");}
function pfWaNum(tel){
 var d=pfDigits(tel).replace(/^\+/,"");
 if(d.charAt(0)==="0")d="33"+d.slice(1);
 return d;}
function accordCaseHTML(coche,attrs){
 return "<label class='pf-accord' style='display:flex;gap:10px;"+
  "align-items:flex-start;margin:14px 0;padding:12px 14px;"+
  "border:1px solid #c9d8e4;border-radius:10px;background:#f7fbfd;"+
  "cursor:pointer'><input type='checkbox' "+attrs+
  (coche?" checked":"")+" style='width:22px;height:22px;"+
  "margin-top:2px;flex:none'><span><b>Accord informations</b><br>"+
  "<span class='mut small'>"+ACCORD_TEXTE+"</span></span></label>";}
function pfContactLinks(p,partner){
 var prenom=pfPrenom(p.nom),prenom2=pfPrenom(partner.nom);
 var msgSolo="Bonjour "+prenom+", c'est Yann HERVÉ, juge-arbitre. ";
 var msgEquipe="Bonjour "+prenom+" et "+prenom2+
  ", c'est Yann HERVÉ, juge-arbitre. ";
 var nums=[pfDigits(p.tel),pfDigits(partner.tel)]
  .filter(function(n){return n;});
 return{
  sms:p.tel?"sms:"+pfDigits(p.tel)+"?&body="+
   encodeURIComponent(msgSolo):"",
  equipe:nums.length?"sms:"+nums.join(",")+"?&body="+
   encodeURIComponent(msgEquipe):"",
  wa:p.tel?"https://wa.me/"+pfWaNum(p.tel)+"?text="+
   encodeURIComponent(msgSolo):"",
  mail:p.email?"mailto:"+p.email+"?subject="+
   encodeURIComponent("Tournoi de padel — message du juge-arbitre")+
   "&body="+encodeURIComponent(msgSolo):""};}
function pfSavedNote(){
 var el=document.getElementById("pfSaved");
 if(el)el.innerHTML="<i aria-hidden='true'></i>Modification "+
  "sauvegardée à l'instant · "+
  fmtTime(new Date());}
function pfRefreshCard(){
 renderTeams(document.getElementById("teamSearch").value);
 if(typeof renderPoolTS==="function")renderPoolTS();}
function openPlayerModal(t,idx,fromBtn){
 var p=getPlayer(t,idx),partner=getPlayer(t,1-idx);
 var prixOptions=["20","25","40","45","50","offert","avoir"];
 var payPrix=prixOptions.indexOf(String(p.prix))>=0?String(p.prix)
  :prixOptions.indexOf(String(p.montant))>=0?String(p.montant):"25";
 pfCurrent={teamId:t.id,idx:idx,
  payScope:p.payScope==="equipe"?"equipe":"lui",payPrix:payPrix};
 if(fromBtn)teamLastFocus=fromBtn;
 var place=orgPlace(t.id);
 var links=pfContactLinks(p,partner);
 var paySummary="<span class='pf-paysummary "+(p.paye?"ok":"todo")+
  "' id='pfPaySummary'>— "+pfEsc(pfPaySummary(p))+"</span>";
 var total=(+p.montant||0)+(+partner.montant||0);
 var payIcons={
  carte:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect x='2' y='5' width='20' height='14' rx='2'/><path d='M2 10h20'/></svg>",
  especes:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect x='2' y='6' width='20' height='12' rx='2'/><circle cx='12' cy='12' r='2.6'/></svg>",
  ligne:"<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='12' cy='12' r='10'/><path d='M2 12h20'/><path d='M12 2a15.3 15.3 0 0 1 0 20 15.3 15.3 0 0 1 0-20z'/></svg>"};
 function scopeBtn(val,titre,sous){
  var on=pfCurrent.payScope===val;
  return "<button type='button' class='pf-choice"+(on?" on":"")+
   "' data-pay-scope='"+val+"' aria-pressed='"+on+"'>"+titre+
   "<small>"+sous+"</small></button>";}
 function modeBtn(val,icon){
  var on=p.paye&&pfModeLabel(p.mode)===val;
  return "<button type='button' class='pf-choice"+(on?" on":"")+
   "' data-pay-mode='"+val+"' aria-pressed='"+on+"'>"+icon+
   val+"</button>";}
 var parts=p.nom.trim().split(/\s+/);
 var prenom=fmtPrenom(parts[0]||""),nomFamille=parts.slice(1).join(" ");
 function cbtn(cls,href,icon,titre,sous,id){
  return "<a class='pf-cbtn "+cls+(href?"":" off")+"' id='"+id+
   "' href='"+pfEsc(href||"#")+"'"+
   (href&&href.indexOf("https:")===0
    ?" target='_blank' rel='noopener'":"")+
   (href?"":" aria-disabled='true' tabindex='-1'")+">"+
   icon+"<span>"+titre+"</span><small>"+sous+"</small></a>";}
 function copyBtn(cible,libelle){
  return "<button type='button' class='pf-copy' data-copy='"+cible+
   "' aria-label='Copier "+libelle+" de "+pfEsc(fmtNom(p.nom))+"'>"+
   PF_ICONS.copy+"</button>";}
 document.getElementById("teamModalBody").innerHTML=
  "<div class='pf-head'><div class='pf-headrow'>"+
  "<div class='pf-avatar' id='pfAvatar' aria-hidden='true'>"+
  pfEsc(pfInitiales(p.nom))+"</div><div>"+
  "<h3 class='pf-name' id='teamModalTitle'>"+pfEsc(fmtNom(p.nom))+"</h3>"+
  "<div class='pf-meta'>"+
   "<span id='pfMetaAge'>"+(p.age===""||p.age==null
   ?"<b>Âge à renseigner</b>"
   :"<b>"+p.age+" ans</b> · "+pfCategorie(p.age))+"</span>"+
  "<span>Classement <b id='pfMetaRank'>"+p.rank+"</b></span>"+
  "<span>Équipe <b id='pfMetaPoids'>"+t.poids+"</b></span>"+
  "<span>avec <b class='nom-clic' data-partner"+
  " role='button' tabindex='0' aria-label='Ouvrir la fiche de "+
  pfEsc(fmtNom(partner.nom))+"'>"+pfEsc(fmtNom(partner.nom))+
  "</b></span>"+
  "</div>"+
  "<div class='pf-teamnote' id='pfTeamNoteHead'>"+
  (teamNote(t.id)?teamNoteBtnHTML(t.id):"")+"</div>"+
  "</div></div></div>"+
  "<div class='pf-body'>"+
  "<p class='pf-saved' id='pfSaved' role='status'>"+
  "<i aria-hidden='true'></i>Tout est sauvegardé. "+
  "Chaque correction l'est à l'instant.</p>"+
  "<div class='pf-cols'><div class='pf-col pf-col-left'>"+
  "<div class='pf-grid'>"+
  "<div class='pf-field'><label for='pfTel'>Téléphone</label>"+
  "<div class='pf-inrow'><input id='pfTel' data-edit='tel' type='tel'"+
  " inputmode='tel' autocomplete='off' value='"+pfEsc(p.tel)+
  "' placeholder='À renseigner'>"+copyBtn("tel","le téléphone")+
  "</div></div>"+
  "<div class='pf-field'><label for='pfEmail'>E-mail</label>"+
  "<div class='pf-inrow'><input id='pfEmail' data-edit='email'"+
  " type='email' inputmode='email' autocomplete='off' value='"+
  pfEsc(p.email)+"' placeholder='À renseigner'>"+
  copyBtn("email","l'e-mail")+"</div></div>"+
  "</div>"+
  "<div class='pf-grid4'>"+
  "<div class='pf-field'><span class='pf-lab'>Licence</span>"+
  "<span class='pf-val' id='pfLicenceVal'>"+pfEsc(p.licence)+"</span></div>"+
  "<div class='pf-field'><label for='pfRank'>Classement</label>"+
  "<input id='pfRank' data-edit='rank' type='number' inputmode='numeric'"+
  " min='1' aria-label='Classement' value='"+p.rank+"'></div>"+
  "<div class='pf-field'><label for='pfAge'>Âge</label>"+
  "<input id='pfAge' data-edit='age' type='number' inputmode='numeric'"+
  " min='10' max='99' aria-label='Âge' value='"+p.age+"'></div>"+
  "<div class='pf-field'><span class='pf-lab'>Club</span>"+
  "<span class='pf-val' id='pfClubVal'>"+pfEsc(p.club)+"</span></div>"+
  "</div>"+
  accordCaseHTML(accordParIdentite(p.email,p.nom,p.licence),
   "data-pf-accord aria-label='Accord informations de "+
   pfEsc(fmtNom(p.nom))+"'")+
  "<div class='pf-contact' aria-label='Contacter'>"+
  cbtn("main",links.equipe,PF_ICONS.equipe,"SMS à l'équipe",
   pfEsc(pfPrenom(p.nom))+" + "+pfEsc(pfPrenom(partner.nom)),"pfBtnEquipe")+
  cbtn("",links.sms,PF_ICONS.sms,"SMS",pfEsc(prenom),"pfBtnSms")+
  cbtn("wa",links.wa,PF_ICONS.wa,"WhatsApp",pfEsc(prenom),"pfBtnWa")+
  cbtn("mail",links.mail,PF_ICONS.mail,"E-mail",pfEsc(prenom),"pfBtnMail")+
  "</div>"+
  "<p class='pf-note'>Le message s'ouvre tout prêt dans votre "+
  "application : rien ne part tant que vous n'appuyez pas sur "+
  "Envoyer. SMS à l'équipe : les deux partenaires voient le "+
  "numéro l'un de l'autre.</p>"+
  "<details class='pf-fold'><summary>Modifier les informations"+
  "<span class='pf-foldchev' aria-hidden='true'>›</span></summary>"+
  "<div class='pf-foldbody'>"+
  "<p class='pf-note' style='margin:12px 0 14px'>Téléphone, e-mail, "+
  "classement et âge se corrigent directement en haut de la fiche. "+
  "Ici : l'identité.</p>"+
  "<div class='pf-grid'>"+
  "<div class='pf-field'><label for='pfPrenom'>Prénom</label>"+
  "<input id='pfPrenom' data-edit='prenom' type='text' value='"+
  pfEsc(prenom)+"'></div>"+
  "<div class='pf-field'><label for='pfNom'>Nom</label>"+
  "<input id='pfNom' data-edit='nomFamille' type='text' value='"+
  pfEsc(nomFamille.toLocaleUpperCase("fr"))+"'></div>"+
  "<div class='pf-field'><label for='pfLicence'>Licence</label>"+
  "<input id='pfLicence' data-edit='licence' type='text'"+
  " inputmode='numeric' value='"+pfEsc(p.licence)+"'></div>"+
  "<div class='pf-field'><label for='pfClub'>Club</label>"+
  "<input id='pfClub' data-edit='club' type='text' value='"+
  pfEsc(p.club)+"'></div>"+
  "<div class='pf-field'><label for='pfNaissance'>Naissance</label>"+
  "<input id='pfNaissance' data-edit='naissance' type='date' value='"+
  pfEsc(p.naissance)+"'></div>"+
  "<div class='pf-field'><span class='pf-lab'>Naissance (lue)</span>"+
  "<span class='pf-val' id='pfNaissanceVal'>"+
  pfDateFr(p.naissance)+"</span></div>"+
  "</div></div></details>"+
  "</div><div class='pf-col pf-col-right'>"+
  /* Payé : plié d'emblée, une seule ligne fine. À payer : déplié. */
  "<details class='pf-fold' id='pfPayFold'"+(p.paye?"":" open")+
  "><summary><span>Paiement</span>"+paySummary+
  "<span class='pf-foldchev' aria-hidden='true'>›</span></summary>"+
  "<div class='pf-foldbody'>"+
  "<div class='pf-paystep'><span class='pf-paylab'>Qui paie ?</span>"+
  "<div class='pf-choices scope' role='group' "+
  "aria-label='Qui paie'>"+
  scopeBtn("lui","Individuel",pfEsc(pfPrenom(p.nom)))+
  scopeBtn("equipe","Pour les 2",
   pfEsc(pfPrenom(p.nom))+" + "+pfEsc(pfPrenom(partner.nom)))+
  "</div></div>"+
  "<div class='pf-paystep'><span class='pf-paylab'>Moyen de paiement</span>"+
  "<div class='pf-choices mode' role='group' "+
  "aria-label='Moyen de paiement'>"+
  modeBtn("Espèces",payIcons.especes)+
  modeBtn("Carte",payIcons.carte)+
  modeBtn("En ligne",payIcons.ligne)+
  "</div></div>"+
  "<div class='pf-paystep'><div class='pf-payamount'>"+
  "<label class='pf-paylab' for='pfMontant'>Prix</label>"+
  "<select id='pfMontant' data-edit='prix' "+
  "aria-label='Prix du paiement'>"+
  prixOptions.map(function(v){
   return "<option value='"+v+"'"+
    (v===payPrix?" selected":"")+">"+pfPrixLabel(v)+"</option>";})
   .join("")+"</select></div></div>"+
  "<div class='pf-paystatus "+(p.paye?"ok":"todo")+
  "' id='pfPayStatus' role='status'><span id='pfPayStatusTxt'></span>"+
  "<button type='button' class='pf-payreset' data-pay-reset"+
  (p.paye?"":" hidden")+">Remettre à payer</button></div>"+
  "<div class='pf-row'><span class='pf-rlab'>"+pfEsc(fmtNom(partner.nom))+"</span>"+
  "<span id='pfPartnerPay'></span>"+
  "<button type='button' class='pf-partner' data-partner>"+
  "Voir sa fiche ›</button>"+
  "<span class='pf-total' id='pfTotal'>Équipe : <b>"+total+" €</b></span>"+
  "</div></div></details>"+
  "<details class='pf-fold'><summary>Pour ce tournoi"+
  "<span class='pf-badge info'>"+pfEsc(place)+"</span>"+
  "<span class='pf-foldchev' aria-hidden='true'>›</span></summary>"+
  "<div class='pf-foldbody'>"+
  "<div class='pf-row'><span class='pf-rlab'>Partenaire</span>"+
  "<button type='button' class='pf-partner' data-partner>"+
  pfEsc(fmtNom(partner.nom))+" · classement "+partner.rank+" ›</button></div>"+
  "<div id='pfConvZone'>"+pfConvHTML(t,idx)+"</div>"+
  "<div id='pfTeamNoteZone'>"+teamNoteFicheHTML(t.id)+"</div>"+
  "<div class='pf-row'><label class='pf-rlab' for='pfRemarque'>"+
  "Remarque</label>"+
  "<textarea class='pf-textarea' id='pfRemarque' data-edit='remarque'"+
  " placeholder='Ex. : arrive à 8 h 30, paie sur place…'>"+
  pfEsc(p.remarque)+"</textarea></div>"+
  "</div></details>"+
  "<button type='button' class='pf-replace' id='pfReplaceBtn'"+
  " aria-expanded='false'>Remplacer ce joueur</button>"+
  "<div id='pfReplaceZone' hidden>"+
  "<details class='pf-fold' open><summary>Qui le remplace ?"+
  "<span class='pf-foldchev' aria-hidden='true'>›</span></summary>"+
  "<div class='pf-foldbody'>"+
  "<p class='pf-note' style='margin:12px 0'>Le remplaçant prend sa "+
  "place dans l'équipe, avec "+pfEsc(fmtNom(partner.nom))+". "+
  "Vous pourrez annuler avec le bouton Annuler en haut de la page.</p>"+
  (function(){
   var attente=[];
   (EQ_STATE.extra||[]).forEach(function(x){
    attente.push({nom:x.p1,rank:x.r1});
    attente.push({nom:x.p2,rank:x.r2});});
   return "<div class='pf-row'><label class='pf-rlab' "+
    "for='pfReplaceSel'>Liste d'attente</label>"+
    (attente.length
     ?"<select class='pf-select' id='pfReplaceSel'>"+
      attente.map(function(a){
       return "<option value='"+pfEsc(a.nom)+"|"+(+a.rank||0)+"'>"+
        pfEsc(fmtNom(a.nom))+" · classement "+(+a.rank||0)+
        "</option>";}).join("")+"</select>"
     :"<span>Aucune équipe en attente dans ce tournoi.</span>")+
    "</div>"+
    "<div class='pf-row'><label class='pf-rlab' "+
    "for='pfReplaceNom'>Ou nouveau joueur</label>"+
    "<input class='pf-select' id='pfReplaceNom' "+
    "placeholder='Prénom NOM'>"+
    "<input class='pf-select' id='pfReplaceRank' type='number' "+
    "min='1' placeholder='Classement' style='max-width:130px'>"+
    "<button type='button' class='pf-partner' id='pfReplaceGo'>"+
    "Confirmer le remplacement</button></div>";})()+
  "</div></details></div>"+
  "<details class='pf-fold'><summary>Palmarès"+
  "<span class='pf-badge info'>"+pfPalmares(p).length+"</span>"+
  "<span class='pf-foldchev' aria-hidden='true'>›</span></summary>"+
  "<div class='pf-foldbody'>"+
  pfPalmares(p).map(function(r){
   return "<div class='pf-palm'><b>"+r[0]+"</b><span>"+r[1]+
    "</span></div>";}).join("")+
  "</div></details>"+
  "<button type='button' class='pf-closebtn' data-pf-close>Fermer</button>"+
  "</div></div></div>";
 pfUpdatePaymentUI();
 var ov=document.getElementById("teamOverlay");
 ov.hidden=false;
 document.body.classList.add("team-open");
 document.getElementById("teamClose").focus();}
function closeTeamModal(){
 var ov=document.getElementById("teamOverlay");
 if(ov.hidden)return;
 ov.hidden=true;
 document.body.classList.remove("team-open");
 pfCurrent=null;
 if(teamLastFocus&&document.contains(teamLastFocus))teamLastFocus.focus();
 teamLastFocus=null;}

/* Fiche individuelle hors tournoi ouvert : Tous les joueurs,
   équipe en attente, aperçu Moja. Même fenêtre que la fiche
   d'Équipes, coordonnées et contact sous la main ; les
   corrections se font dans le tournoi du joueur. */
function ouvrirFicheIndividuelle(d,fromBtn){
 if(fromBtn)teamLastFocus=fromBtn;
 pfCurrent=null;
 var p={nom:d.nom||"",tel:d.tel||"",email:d.email||""};
 var partenaire={nom:d.partenaire||"",tel:d.partenaireTel||""};
 var links=pfContactLinks(p,partenaire);
 function ligne(lab,val){
  return "<div class='pf-field'><span class='pf-lab'>"+lab+
   "</span><span class='pf-val'>"+
   (val?pfEsc(val):"À renseigner")+"</span></div>";}
 function cbtn(cls,href,icon,titre){
  return "<a class='pf-cbtn "+cls+(href?"":" off")+
   "' href='"+pfEsc(href||"#")+"'"+
   (href&&href.indexOf("https:")===0
    ?" target='_blank' rel='noopener'":"")+
   (href?"":" aria-disabled='true' tabindex='-1'")+">"+
   icon+"<span>"+titre+"</span><small>"+
   pfEsc(pfPrenom(p.nom))+"</small></a>";}
 var age=d.naissance?ageDepuisNaissance(d.naissance):"";
 document.getElementById("teamModalBody").innerHTML=
  "<div class='pf-head'><div class='pf-headrow'>"+
  "<div class='pf-avatar' aria-hidden='true'>"+
  pfEsc(pfInitiales(p.nom))+"</div><div>"+
  "<h3 class='pf-name' id='teamModalTitle'>"+
  pfEsc(fmtNom(p.nom))+
  (d.genre?" "+genreBadge({cat:"P250",
   genre:d.genre==="Hommes"?"Messieurs":d.genre==="Femmes"?"Dames":d.genre}):"")+"</h3>"+
  "<div class='pf-meta'>"+
  (age!==""?"<span><b>"+age+" ans</b> · "+pfCategorie(age)+
   "</span>":"")+
  (d.rank?"<span>Classement <b>"+d.rank+"</b></span>":"")+
  (d.partenaire?"<span>avec <b>"+
   pfEsc(fmtNom(d.partenaire))+"</b></span>":"")+
  (d.contexte?"<span>"+pfEsc(d.contexte)+"</span>":"")+
  "</div></div></div></div>"+
  "<div class='pf-body'>"+
  "<div class='pf-grid4'>"+
  ligne("Téléphone",p.tel)+ligne("E-mail",p.email)+
  ligne("Licence",d.licence)+ligne("Club",d.club)+
  ligne("Naissance",d.naissance?pfDateFr(d.naissance):"")+
  "</div>"+
  accordCaseHTML(d.accordId?accordParIdentite(p.email,p.nom,d.licence)
   :accordParIdentite(p.email,p.nom,d.licence),
   "data-pf-accord-fiche data-accord-email='"+pfEsc(p.email)+
   "' data-accord-nom='"+pfEsc(p.nom)+"' data-accord-licence='"+
   pfEsc(d.licence||"")+"' aria-label='Accord informations de "+
   pfEsc(fmtNom(p.nom))+"'")+
  "<div class='pf-contact' aria-label='Contacter'>"+
  cbtn("",links.sms,PF_ICONS.sms,"SMS")+
  cbtn("wa",links.wa,PF_ICONS.wa,"WhatsApp")+
  cbtn("mail",links.mail,PF_ICONS.mail,"E-mail")+
  "</div>"+
  "<p class='pf-note'>Le message s'ouvre tout prêt dans votre "+
  "application : rien ne part tant que vous n'appuyez pas sur "+
  "Envoyer.</p>"+
  (d.tournois&&d.tournois.length
   ?"<details class='pf-fold' open><summary>Ses tournois"+
    "<span class='pf-badge info'>"+d.tournois.length+"</span>"+
    "<span class='pf-foldchev' aria-hidden='true'>›</span>"+
    "</summary><div class='pf-foldbody'>"+
    d.tournois.map(function(t){
     return "<div class='pf-row'><span>"+pfEsc(t)+
      "</span></div>";}).join("")+"</div></details>":"")+
  (d.note?"<p class='pf-note'>"+pfEsc(d.note)+"</p>":"")+
  "<button type='button' class='pf-closebtn' data-pf-close>"+
  "Fermer</button></div>";
 var ov=document.getElementById("teamOverlay");
 ov.hidden=false;
 document.body.classList.add("team-open");
 document.getElementById("teamClose").focus();}
/* Partout, un clic sur le nom d'un joueur ouvre sa fiche
   individuelle (Yann, 18/12) : Équipes, Poules, Tableau,
   Planning, Classement final, Convocation, Communication,
   Tous les joueurs, attente, Moja, Vue Joueur, Vue TV.
   Le clic sur le nom passe avant l'action de la carte
   (vainqueur, échange, cocher…) ; le reste de la carte garde
   son action. Exceptions : le film du tirage (animation),
   les choix de score/échange où le nom est le libellé du
   bouton d'action, les listes déroulantes et le document
   d'indemnisation imprimable. */
function ficheDepuisNom(el){
 var cle=el.getAttribute("data-fiche-joueur");
 if(cle){
  var parts=cle.split("-"),id=+parts[0],idx=+parts[1];
  var t=TEAMS.filter(function(x){return x.id===id;})[0];
  if(t){openPlayerModal(t,idx,el);return true;}
  return false;}
 var extra=el.getAttribute("data-fiche-extra");
 if(extra){
  var pe=extra.split("-"),x=(EQ_STATE.extra||[])[+pe[0]];
  if(!x)return false;
  var ie=+pe[1];
  var tournoi=openTournoiKey?calTournoiByKey(openTournoiKey):null;
  ouvrirFicheIndividuelle({
   nom:ie?x.p2:x.p1,rank:ie?x.r2:x.r1,
   licence:String((ie?x.lic2:x.lic1)||"").replace("Licence ",""),
   tel:ie?(x.tel2||""):(x.tel||""),
   email:ie?(x.email2||""):(x.email1||""),
   club:ie?(x.club2||""):(x.club1||""),
   naissance:ie?(x.naissance2||""):(x.naissance1||""),
   genre:tjGenreBrut(ie?x.genre2:x.genre1),
   partenaire:ie?x.p1:x.p2,
   partenaireTel:ie?(x.tel||""):(x.tel2||""),
   contexte:"Équipe en attente"+
    (tournoi?" · "+tournoiNom(tournoi):""),
   note:"Équipe en attente : la fiche complète (paiement, "+
    "remplacement) s'ouvre quand l'équipe est constituée."},el);
  return true;}
 var moja=el.getAttribute("data-fiche-moja");
 if(moja&&typeof MOJA_IMPORT!=="undefined"&&MOJA_IMPORT){
  var pm=moja.split("-");
  var eq=(MOJA_IMPORT.equipes||[]).filter(function(e){
   return e.id===+pm[0];})[0];
  if(!eq)return false;
  var im=+pm[1],jm=im?eq.j2:eq.j1,autre=im?eq.j1:eq.j2;
  ouvrirFicheIndividuelle({
   nom:(jm.prenom+" "+jm.nom).trim(),rank:jm.classement||0,
   licence:jm.licence,tel:jm.tel,email:jm.email,club:jm.club,
   naissance:jm.naissance,genre:tjGenreBrut(jm.genre),
   partenaire:(autre.prenom+" "+autre.nom).trim(),
   partenaireTel:autre.tel,
   contexte:"Aperçu de l'import Moja"+
    (eq.statut?" · "+eq.statut:""),
   note:"Lu dans le fichier Moja, pas encore importé : "+
    "rien n'est enregistré tant que l'import n'est pas validé."},el);
  return true;}
 var tj=el.getAttribute("data-tj-fiche");
 if(tj){
  var j=tousJoueursData().filter(function(y){
   return y.id===tj;})[0];
  if(!j)return false;
  /* Joueur du tournoi ouvert : sa vraie fiche complète. */
  var occ=(j.occurrences||[]).filter(function(o){
   return o.tournoiKey===bucketActuelKey&&!o.attente&&
    o.teamId!=null;})[0];
  if(occ){
   var tOcc=TEAMS.filter(function(x){
    return x.id===occ.teamId;})[0];
   if(tOcc){openPlayerModal(tOcc,occ.idx,el);return true;}}
  ouvrirFicheIndividuelle({
   nom:j.nom,rank:j.rank,licence:j.licence,tel:j.tel,
   email:j.email,club:j.club,naissance:j.naissance,
   genre:j.genre,partenaire:j.partenaire,
   accord:tjAccord(j)?"Oui":"Non",accordId:j.id,
   contexte:j.nbTournois+" tournoi"+
    (j.nbTournois>1?"s":""),
   tournois:j.participations.map(function(part){
    return tjDateFr(part.date)+" · "+part.cat+
     (part.genre?" "+part.genre:"")+" · "+part.club+
     (part.annule?" · annulé":"")+
     (part.attente?" · liste d'attente":"");}),
   note:"Pour corriger ses coordonnées ou son paiement, "+
    "ouvrez son tournoi puis Équipes : la fiche complète "+
    "y est modifiable, sauvegardée à l'instant."},el);
  return true;}
 return false;}
document.addEventListener("click",function(e){
 /* Le point présence vit devant le nom : le toucher fait
    tourner gris/rouge/bleu/vert, il n'ouvre pas la fiche. */
 if(e.target.closest("[data-conv-cycle]"))return;
 var el=e.target.closest(
  "[data-fiche-joueur],[data-fiche-extra],"+
  "[data-fiche-moja],[data-tj-fiche]");
 if(!el)return;
 if(ficheDepuisNom(el)){
  e.preventDefault();e.stopPropagation();}},true);
document.addEventListener("keydown",function(e){
 if(e.key!=="Enter"&&e.key!==" ")return;
 if(e.target.closest&&e.target.closest("[data-conv-cycle]"))return;
 var el=e.target.closest&&e.target.closest(
  "[data-fiche-joueur],[data-fiche-extra],"+
  "[data-fiche-moja],[data-tj-fiche]");
 if(!el)return;
 if(ficheDepuisNom(el)){
  e.preventDefault();e.stopPropagation();}},true);
function pfUpdateContact(){
 if(!pfCurrent)return;
 var t=T(pfCurrent.teamId);
 var p=getPlayer(t,pfCurrent.idx),partner=getPlayer(t,1-pfCurrent.idx);
 var links=pfContactLinks(p,partner);
 [["pfBtnEquipe",links.equipe],["pfBtnSms",links.sms],
  ["pfBtnWa",links.wa],["pfBtnMail",links.mail]].forEach(function(x){
  var a=document.getElementById(x[0]);if(!a)return;
  a.href=x[1]||"#";
  a.classList.toggle("off",!x[1]);
  if(x[1]){a.removeAttribute("aria-disabled");
   a.removeAttribute("tabindex");}
  else{a.setAttribute("aria-disabled","true");
   a.setAttribute("tabindex","-1");}});}
function pfUpdatePayBadge(){pfUpdatePaymentUI();}
function pfPayStatusText(p,partner){
 var scope=pfCurrent.payScope;
 var pour=scope==="equipe"?"pour les 2":"en Individuel";
 if(p.paye){
  var par=p.payPar&&p.payPar!==p.nom
   ?" par "+pfPrenom(p.payPar):"";
  if(p.prix==="offert"||p.prix==="avoir")
   return pfPrixLabel(p.prix)+" "+pour+par+".";
  return "Payé "+pour+par+" · "+pfModeLabel(p.mode)+" · "+
   pfPrixLabel(pfCurrent.payPrix)+".";}
 return "À payer · "+pfPrixLabel(pfCurrent.payPrix)+" "+pour+
  " — touchez Carte, Espèces ou En ligne quand c'est payé.";}
function pfUpdatePaymentUI(){
 if(!pfCurrent)return;
 var t=T(pfCurrent.teamId);
 var p=getPlayer(t,pfCurrent.idx),partner=getPlayer(t,1-pfCurrent.idx);
 var sommaire=document.getElementById("pfPaySummary");
 if(sommaire){
  sommaire.className="pf-paysummary "+(p.paye?"ok":"todo");
  sommaire.textContent="— "+pfPaySummary(p);}
 document.querySelectorAll("[data-pay-scope]").forEach(function(b){
  var on=b.getAttribute("data-pay-scope")===pfCurrent.payScope;
  b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);});
 document.querySelectorAll("[data-pay-mode]").forEach(function(b){
  var on=p.paye&&pfModeLabel(p.mode)===
   b.getAttribute("data-pay-mode");
  b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);});
 var sel=document.getElementById("pfMontant");
 if(sel)sel.value=pfCurrent.payPrix;
 var st=document.getElementById("pfPayStatus");
 if(st)st.className="pf-paystatus "+(p.paye?"ok":"todo");
 var stTxt=document.getElementById("pfPayStatusTxt");
 if(stTxt)stTxt.textContent=pfPayStatusText(p,partner);
 var reset=document.querySelector("[data-pay-reset]");
 if(reset)reset.hidden=!p.paye;
 var pp=document.getElementById("pfPartnerPay");
 if(pp)pp.innerHTML="<b style='color:"+
  (partner.paye?"#0e7a3d":"#a61f1f")+"'>"+
  pfEsc(pfPayLabel(partner))+"</b>";
 var tot=document.getElementById("pfTotal");
 if(tot){
  var total=(+p.montant||0)+(+partner.montant||0);
  tot.innerHTML="Équipe : <b>"+
   (total?total+" €"
    :p.prix==="avoir"||partner.prix==="avoir"?"Avoir"
    :p.prix==="offert"||partner.prix==="offert"?"Offert":"0 €")+
   "</b>";}}
/* Enregistrer le paiement : pour lui seul, ou pour l'équipe
   entière portée par celui qui paie. Offert et Avoir règlent
   aussi le paiement, sans mode. Sauvegarde à l'instant. */
function pfApplyPayment(t,idx,mode){
 var p=getPlayer(t,idx),partner=getPlayer(t,1-idx);
 var scope=pfCurrent.payScope,prix=pfCurrent.payPrix;
 var special=prix==="offert"||prix==="avoir";
 var modeFinal=special?pfPrixLabel(prix):mode;
 if(scope==="lui"&&partner.payScope==="equipe"&&partner.payPar){
  if(partner.payPar===p.nom){
   /* Il ne couvre plus son partenaire : à payer pour lui. */
   setPlayerEdit(t,1-idx,"paye",false);
   setPlayerEdit(t,1-idx,"montant",25);
   setPlayerEdit(t,1-idx,"prix","25");
   setPlayerEdit(t,1-idx,"payScope","lui");
   setPlayerEdit(t,1-idx,"payPar","");
  }else if(p.payPar===partner.nom){
   /* Son partenaire ne paie plus que pour lui-même. */
   var prixPart={ "40":"20","45":"25","50":"25"}[partner.prix]||"25";
   setPlayerEdit(t,1-idx,"montant",+prixPart);
   setPlayerEdit(t,1-idx,"prix",prixPart);
   setPlayerEdit(t,1-idx,"payScope","lui");
   setPlayerEdit(t,1-idx,"payPar","");}}
 var cibles=scope==="equipe"?[idx,1-idx]:[idx];
 cibles.forEach(function(i){
  setPlayerEdit(t,i,"paye",true);
  setPlayerEdit(t,i,"montant",
   special?0:(i===idx?+prix:0));
  setPlayerEdit(t,i,"prix",prix);
  setPlayerEdit(t,i,"mode",modeFinal);
  setPlayerEdit(t,i,"payScope",scope);
  setPlayerEdit(t,i,"payPar",scope==="equipe"?p.nom:"");});
 pfUpdatePaymentUI();pfRefreshCard();saveState();pfSavedNote();
 /* C'est payé : le bloc se plie tout seul, il ne reste que la
    ligne fine. Un clic dessus le déplie pour corriger. */
 var pli=document.getElementById("pfPayFold");
 if(pli){
  pli.open=false;
  var ligne=pli.querySelector("summary");
  if(ligne)ligne.focus({preventScroll:true});}
 toast(fmtNom(p.nom)+" : "+
  (special?pfPrixLabel(prix):"payé en "+modeFinal)+
  (scope==="equipe"?" pour les 2":" en Individuel")+
  (special?"":" · "+pfPrixLabel(prix))+
  ", sauvegardé à l'instant.");}
function pfResetPayment(t,idx){
 var p=getPlayer(t,idx);
 var scope=pfCurrent.payScope;
 if(pfCurrent.payPrix==="offert"||pfCurrent.payPrix==="avoir")
  pfCurrent.payPrix=scope==="equipe"?"50":"25";
 var prix=pfCurrent.payPrix;
 var cibles=scope==="equipe"?[idx,1-idx]:[idx];
 cibles.forEach(function(i){
  setPlayerEdit(t,i,"paye",false);
  setPlayerEdit(t,i,"montant",i===idx?+prix:0);
  setPlayerEdit(t,i,"prix",prix);
  setPlayerEdit(t,i,"payScope",scope);
  setPlayerEdit(t,i,"payPar",scope==="equipe"?p.nom:"");});
 pfUpdatePaymentUI();pfRefreshCard();saveState();pfSavedNote();
 /* À payer : le bloc reste déplié, prêt à encaisser. */
 var pli=document.getElementById("pfPayFold");
 if(pli)pli.open=true;
 toast(fmtNom(p.nom)+" : remis à payer"+
  (scope==="equipe"?" pour les 2":" en Individuel")+
  ", sauvegardé à l'instant.");}
document.getElementById("teamOrg").addEventListener("click",function(e){
 var b=e.target.closest("[data-player]");if(!b)return;
 var parts=b.getAttribute("data-player").split("-");
 openPlayerModal(T(+parts[0]),+parts[1],b);});
document.getElementById("teamModalBody").addEventListener("input",
 function(e){
  var el=e.target.closest("[data-edit]");
  if(!el||!pfCurrent)return;
  var t=T(pfCurrent.teamId),idx=pfCurrent.idx;
  var key=el.getAttribute("data-edit"),val=el.value;
  if(key==="prix"){
   /* Le seul menu déroulant du paiement : le montant. */
   pfCurrent.payPrix=val;
   var p0=getPlayer(t,idx);
   var mode0=pfModeLabel(p0.mode);
   if(["Carte","Espèces","En ligne"].indexOf(mode0)<0)mode0="Carte";
   if(val==="offert"||val==="avoir"||p0.paye)
    pfApplyPayment(t,idx,mode0);
   else pfUpdatePaymentUI();
   return;}
  if(key==="rank"||key==="age")
   val=val===""?"":+val;
  if(key==="prenom"||key==="nomFamille"){
   var cur=getPlayer(t,idx).nom.trim().split(/\s+/);
   var prenom=key==="prenom"?val:(cur[0]||"");
   var famille=key==="nomFamille"?val:cur.slice(1).join(" ");
   setPlayerEdit(t,idx,"nom",(prenom+" "+famille).trim());
   var titre=document.getElementById("teamModalTitle");
   if(titre)titre.textContent=fmtNom(getPlayer(t,idx).nom);
   var av=document.getElementById("pfAvatar");
   if(av)av.textContent=pfInitiales(getPlayer(t,idx).nom);
  }else{
   setPlayerEdit(t,idx,key,val);}
  if(key==="naissance"&&val){
   var ageReel=ageDepuisNaissance(val);
   if(ageReel!=="")setPlayerEdit(t,idx,"age",ageReel);
   var nv=document.getElementById("pfNaissanceVal");
   if(nv)nv.textContent=pfDateFr(val);
   var ageEl=document.getElementById("pfAge");
   if(ageEl)ageEl.value=getPlayer(t,idx).age;}
  if(key==="licence"){
   var lv=document.getElementById("pfLicenceVal");
   if(lv)lv.textContent=val||"À renseigner";}
  if(key==="club"){
   var cv=document.getElementById("pfClubVal");
   if(cv)cv.textContent=val||"À renseigner";}
  var p=getPlayer(t,idx);
  var metaAge=document.getElementById("pfMetaAge");
  if(metaAge)metaAge.innerHTML=p.age===""||p.age==null
   ?"<b>Âge à renseigner</b>"
   :"<b>"+p.age+" ans</b> · "+pfCategorie(p.age);
  var metaRank=document.getElementById("pfMetaRank");
  if(metaRank)metaRank.textContent=p.rank;
  var metaPoids=document.getElementById("pfMetaPoids");
  if(metaPoids)metaPoids.textContent=t.poids;
  pfUpdateContact();pfUpdatePayBadge();pfRefreshCard();
  saveState(true);pfSavedNote();});
document.getElementById("teamModalBody").addEventListener("click",
 function(e){
  if(e.target.closest("[data-pf-close]")){
   closeTeamModal();return;}
  if(!pfCurrent)return;
  var t=T(pfCurrent.teamId),idx=pfCurrent.idx;
  var copy=e.target.closest("[data-copy]");
  if(copy){
   var p=getPlayer(t,idx);
   var valeur=copy.getAttribute("data-copy")==="tel"?p.tel:p.email;
   var libelle=copy.getAttribute("data-copy")==="tel"
    ?"Téléphone":"E-mail";
   if(!valeur){toast(libelle+" à renseigner avant de copier.");return;}
   var fait=function(){
    copy.innerHTML=PF_ICONS.check;
    copy.style.background="#e6f4ec";
    copy.style.borderColor="#0e7a3d";
    copy.style.color="#0e7a3d";
    toast(libelle+" copié : "+valeur);
    setTimeout(function(){
     copy.innerHTML=PF_ICONS.copy;
     copy.style.background="";copy.style.borderColor="";
     copy.style.color="";},2200);};
   if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(valeur).then(fait,function(){
     toast("Copie impossible ici : "+valeur);});
   }else{
    var ta=document.createElement("textarea");
    ta.value=valeur;document.body.appendChild(ta);
    ta.select();
    try{document.execCommand("copy");fait();}
    catch(err){toast("Copie impossible ici : "+valeur);}
    document.body.removeChild(ta);}
   return;}
  var scopeBtn=e.target.closest("[data-pay-scope]");
  if(scopeBtn){
   var scope=scopeBtn.getAttribute("data-pay-scope");
   if(scope!==pfCurrent.payScope){
    pfCurrent.payScope=scope;
    /* Le prix suit : 20/25 en Individuel, 40/50 Pour les 2. */
    var suivi=scope==="equipe"
     ?{"20":"40","25":"50"}:{"40":"20","45":"25","50":"25"};
    if(suivi[pfCurrent.payPrix])
     pfCurrent.payPrix=suivi[pfCurrent.payPrix];
    var pS=getPlayer(t,idx);
    if(pS.paye){
     var modeS=pfModeLabel(pS.mode);
     if(["Carte","Espèces","En ligne"].indexOf(modeS)<0)
      modeS="Carte";
     pfApplyPayment(t,idx,modeS);
    }else pfUpdatePaymentUI();}
   return;}
  var modeBtn=e.target.closest("[data-pay-mode]");
  if(modeBtn){
   /* Un clic sur le moyen de paiement : c'est payé. */
   if(pfCurrent.payPrix==="offert"||pfCurrent.payPrix==="avoir")
    pfCurrent.payPrix=pfCurrent.payScope==="equipe"?"50":"25";
   pfApplyPayment(t,idx,modeBtn.getAttribute("data-pay-mode"));
   return;}
  if(e.target.closest("[data-pay-reset]")){
   pfResetPayment(t,idx);return;}
  if(e.target.closest("[data-pf-simuler-confirmation]")){
   var cleSim=t.id+"-"+idx;
   CONV_STATE.confirmations[cleSim]=Date.now();
   setPlayerEdit(t,idx,"statut","Confirmé");
   var zoneSim=document.getElementById("pfConvZone");
   if(zoneSim)zoneSim.innerHTML=pfConvHTML(t,idx);
   pfRefreshCard();
   if(typeof renderConvocation==="function")renderConvocation();
   saveState();pfSavedNote();
   renderTeams(document.getElementById("teamSearch").value);
   toast(fmtNom(getPlayer(t,idx).nom)+" : confirmé, "+
    "enveloppe bleue dans Équipes. Le jour J, touchez-la : "+
    "point vert, présent. Sauvegardé ; Annuler peut défaire.",5600);
   return;}
  if(e.target.closest("[data-pf-remettre-attente]")){
   var cleAtt=t.id+"-"+idx;
   delete CONV_STATE.confirmations[cleAtt];
   delete CONV_STATE.presences[cleAtt];
   setPlayerEdit(t,idx,"statut","En attente");
   var zoneAtt=document.getElementById("pfConvZone");
   if(zoneAtt)zoneAtt.innerHTML=pfConvHTML(t,idx);
   pfRefreshCard();
   if(typeof renderConvocation==="function")renderConvocation();
   saveState();pfSavedNote();
   renderTeams(document.getElementById("teamSearch").value);
   toast(fmtNom(getPlayer(t,idx).nom)+" : remis en attente "+
    "de confirmation, point gris. Sauvegardé.",5200);
   return;}
  if(e.target.closest("[data-partner]")){
   openPlayerModal(t,1-idx,null);return;}
  if(e.target.closest("#pfReplaceBtn")){
   var zone=document.getElementById("pfReplaceZone");
   zone.hidden=!zone.hidden;
   e.target.closest("#pfReplaceBtn")
    .setAttribute("aria-expanded",!zone.hidden);
   if(!zone.hidden)
    (document.getElementById("pfReplaceSel")||
     document.getElementById("pfReplaceNom")).focus();
   return;}
  if(e.target.closest("#pfReplaceGo")){
   var nomLibre=(document.getElementById("pfReplaceNom").value||"").trim();
   var selEl=document.getElementById("pfReplaceSel");
   var sel=nomLibre
    ?[nomLibre,document.getElementById("pfReplaceRank").value||0]
    :(selEl?selEl.value.split("|"):null);
   if(!sel||!sel[0]){
    toast("Choisissez un joueur en attente ou écrivez le nom du remplaçant.");
    return;}
   var ancien=getPlayer(t,idx).nom;
   var partenaire=getPlayer(t,1-idx);
   if(partenaire.payScope==="equipe"&&partenaire.payPar===ancien){
    setPlayerEdit(t,1-idx,"paye",false);
    setPlayerEdit(t,1-idx,"montant",25);
    setPlayerEdit(t,1-idx,"prix","25");
    setPlayerEdit(t,1-idx,"payScope","lui");
    setPlayerEdit(t,1-idx,"payPar","");}
   setPlayerEdit(t,idx,"nom",sel[0]);
   setPlayerEdit(t,idx,"rank",+sel[1]);
   setPlayerEdit(t,idx,"email","");
   setPlayerEdit(t,idx,"tel","");
   setPlayerEdit(t,idx,"licence","");
   setPlayerEdit(t,idx,"statut","En attente");
   setPlayerEdit(t,idx,"paye",false);
   setPlayerEdit(t,idx,"montant",25);
   setPlayerEdit(t,idx,"prix","25");
   setPlayerEdit(t,idx,"mode","Carte");
   setPlayerEdit(t,idx,"payScope","lui");
   setPlayerEdit(t,idx,"payPar","");
   pfRefreshCard();saveState();
   openPlayerModal(t,idx,null);
   toast(fmtNom(sel[0])+" remplace "+fmtNom(ancien)+
    ". Téléphone et licence à renseigner, tout est sauvegardé.",5600);
   return;}
  if(e.target.closest("[data-pf-close]"))closeTeamModal();});
document.getElementById("teamClose").addEventListener("click",closeTeamModal);
document.getElementById("teamOverlay").addEventListener("click",function(e){
 if(e.target.closest("[data-team-close]"))closeTeamModal();});
document.addEventListener("keydown",function(e){
 var ov=document.getElementById("teamOverlay");
 if(ov.hidden)return;
 if(e.key==="Escape"){e.preventDefault();closeTeamModal();return;}
 if(e.key!=="Tab")return;
 var focusables=ov.querySelectorAll(
  "button,a[href],input,select,textarea,summary");
 focusables=Array.prototype.filter.call(focusables,function(el){
  return el.offsetParent!==null&&!el.disabled;});
 if(!focusables.length)return;
 var first=focusables[0],last=focusables[focusables.length-1];
 if(e.shiftKey&&document.activeElement===first){
  e.preventDefault();last.focus();}
 else if(!e.shiftKey&&document.activeElement===last){
  e.preventDefault();first.focus();}});

/* Poules : onglets colorés comme les colonnes d'Équipes.
   Bandeau d'état, classement, puis les matchs en dessous.
   Aucun texte explicatif entre le classement et les matchs :
   seule la place qualifiée est indiquée, en légende courte. */
function poolDiff(v){
 var cls=v>0?"pooldiff-pos":v<0?"pooldiff-neg":"pooldiff-zero";
 return "<span class='"+cls+"'>"+(v>0?"+"+v:v)+"</span>";}
/* Matchs de la poule : cartes M1 à M6 dans l'ordre réel.
   Lancer un match démarre l'échauffement de 5 minutes en
   décompte, puis le chronomètre du match monte tout seul.
   Balles neuves : mini-pastille de 18 px à droite de la ligne,
   contour gris vide = pas encore données, turquoise pleine avec
   petit point = données, libellé fin au survol seulement.
   Gagnant d'un coup d'œil : petit ✓ fin à côté du nom, texte
   bleu nuit gras sur fond vert très pâle, perdant grisé.
   Score en 2 clics : 1. l'équipe gagnante, 2. le score proposé
   selon le format du tournoi (ou WO, ou un autre score). */
var currentPool="A",poolSelWinner=null,poolAutreOpen=null,
 poolChangerOpen=null,poolPisteOpen=null,poolScoreOpen=null,
 poolAbandonOpen=null,poolLancerOpen=null,poolAbandonSel=null,
 poolLancerFormat=null;
/* Saisie set par set en cours dans les Poules (formats A, B, C) :
   {letter,matchId,sa,special} — special = "wo", "abandon" ou
   "autre" quand on sort de la saisie set par set. */
var poolSaisie=null;
/* Correction : format choisi en attente, appliqué seulement
   quand le nouveau score est entré (classement recalculé). */
var poolFormatOpen=null,poolFormatChoix=null;
function poolFormatSaisie(letter,id,base){
 return poolFormatChoix&&poolFormatChoix.letter===letter&&
  poolFormatChoix.matchId===id&&matchFormatValide(poolFormatChoix.code)
  ?poolFormatChoix.code:base;}
function poolSaisiePour(letter,id){
 if(!poolSaisie||poolSaisie.letter!==letter||
    poolSaisie.matchId!==id)
  poolSaisie={letter:letter,matchId:id,sa:saisieNeuve(),
   special:null};
 return poolSaisie;}
function poolPistesOccupees(){
 var occ={};
 poolLettres().forEach(function(l){
  resolvePool(l).forEach(function(x){
   if(x.etat==="encours")occ[x.piste]={letter:l,slot:x,
    label:"M"+x.num+" poule "+l};});});
 if(typeof POOLS2!=="undefined"&&POOL2_FAITE)
  poolLettres(POOLS2).forEach(function(l){
   resolvePool(l,POOLS2,POOL2_STATE).forEach(function(x){
    if(x.etat==="encours")occ[x.piste]={letter:"2e phase "+l,
     slot:x,label:"M"+x.num+" poule "+l+" (2e phase)"};});});
 /* Les matchs du tableau final en cours occupent aussi leur
    piste : impossible de lancer deux matchs sur la même. */
 if(typeof bracketPistesOccupees==="function"){
  var bo=bracketPistesOccupees();
  Object.keys(bo).forEach(function(pl){occ[pl]=bo[pl];});}
 return occ;}
/* Format du match, par match : au clic Lancer, il est
   pré-sélectionné par défaut et modifiable avant le lancement,
   puis sauvegardé avec le match. Défaut : D2, 1 set à 9 jeux,
   point décisif à égalité (no-ad), partout — poules, tableau
   et matchs de classement — sauf les demi-finales et la finale
   du tableau principal d'un P500, en B2 (2 sets à 6 jeux, 3e
   set en super jeu décisif, point décisif). Le format choisi
   est écrit en petit sur la carte et détermine la saisie du
   score : scores proposés, WO compté, abandon, autre score. */
function tournoiCategorie(){
 if(typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE.format&&
    BRACKET_STATE.format.cat)return BRACKET_STATE.format.cat;
 var b=document.querySelector("#segCat button.on");
 return b?b.getAttribute("data-v"):"P250";}
function matchFormatValide(code){
 return OPT_MATCH.some(function(x){return x[0]===code;});}
function matchFormatDefaut(def){
 if(def&&def.vue==="barrage")return barrageFormatCode(
  bracketFormatNormalise(BRACKET_STATE.format));
 if(tournoiCategorie()==="P500"&&def&&def.vue==="principal"&&
    (def.round==="d"||def.round==="f"))return "B2";
 var el=document.getElementById("defFormat");
 var code=el?matchFormatCode(el.value):"D2";
 return matchFormatValide(code)?code:"D2";}
function matchFormatEffectif(code,def){
 if(code==="S6")return "S6";
 if(def&&def.vue==="barrage"&&!matchFormatValide(code))
  return barrageFormatCode(
   bracketFormatNormalise(BRACKET_STATE.format));
 return matchFormatValide(code)?code:matchFormatDefaut(def);}
function matchFormatBadgeHTML(code,def){
 var c=matchFormatEffectif(code,def);
 return "<span class='mf-badge' title='Format du match : "+
  matchFormatLabel(c)+"'>"+c+"</span>";}
/* Fenêtre Lancer, un seul modèle partout (Planning, Tableau,
   Poules) : deux sections au titre identique et numéroté,
   « 1 Format du match » puis « 2 Sur quelle piste ? », format
   pleine largeur, pistes en grille régulière de cases toutes
   de la même taille. Libre blanc à bord turquoise, prévue au
   planning en turquoise clair, occupée grisée et impossible. */
function lxHead(num,titre,note){
 return "<p class='lx-head'><span class='lx-num' aria-hidden='true'>"+
  num+"</span><span class='lx-title'>"+titre+"</span>"+
  "<span class='lx-rule' aria-hidden='true'></span>"+
  (note?"<span class='lx-note'>"+note+"</span>":"")+"</p>";}
function lxPisteInner(p,etat,small){
 return "<span class='lx-pname'>Piste "+p+"</span>"+
  "<span class='lx-petat'><span class='lx-dot' aria-hidden='true'>"+
  "</span>"+etat+"</span>"+
  (small?"<small>"+small+"</small>":"");}
function lxPisteSection(nb,boutons,note){
 var cols=nb<=4?nb:3;
 return "<div class='lx-sec'>"+
  lxHead(2,"Sur quelle piste ?",note||"Touchez une piste libre pour lancer")+
  "<div class='lx-grid' style='--lx-cols:"+cols+"'>"+boutons+
  "</div></div>";}
function matchFormatSelectHTML(code,attrs){
 return "<div class='lx-sec'>"+
  lxHead(1,"Format du match","Pré-réglé, modifiable")+
  "<label class='lx-format'><select "+attrs+
  " aria-label='Format du match'>"+
  (code==="S6"?[["S6","S6 · 1 set à 6 jeux (barrage)"]].concat(OPT_MATCH):OPT_MATCH).map(function(o){
   return "<option value='"+o[0]+"'"+
    (o[0]===code?" selected":"")+">"+o[1]+"</option>";}).join("")+
  "</select></label></div>";}
function poolScoreProposals(code){
 code=code||"D2";
 if(code==="A1"||code==="A2")return["6-0 6-0","6-1 6-2","6-2 6-3",
  "6-3 6-4","6-4 6-4","6-4 7-5","7-6 7-5","6-4 3-6 6-3",
  "4-6 6-4 6-2","6-3 4-6 7-5"];
 if(code==="C1"||code==="C2")return["4-0 4-0","4-1 4-1","4-1 4-2",
  "4-2 4-2","4-2 4-3","5-4 4-2","4-2 2-4 10-8","2-4 4-2 10-7"];
 if(code==="D1"||code==="D2")return["9-0","9-1","9-2","9-3",
  "9-4","9-5","9-6","9-7","9-8"];
 if(code==="E")return["10-0","10-4","10-6","10-8","11-9","12-10"];
 if(code==="F")return["4-0","4-1","4-2","4-3"];
 if(code==="S6")return["6-0","6-1","6-2","6-3","6-4","7-5","7-6"];
 return["6-0 6-0","6-1 6-2","6-2 6-2","6-3 6-3","6-3 6-4",
  "6-4 6-4","6-4 7-5","7-5 7-6","6-4 3-6 10-8","4-6 6-4 10-8",
  "6-3 4-6 10-6","3-6 6-3 11-9"];}
/* ---------- Saisie du score set par set (formats A, B, C) ----------
   Le même déroulement partout — Poules, Tableau final, Planning :
   « Qui a gagné le set 1 ? » clic sur l'équipe, clic sur le score
   du set ; « Qui a gagné le set 2 ? » pareil. 2-0 : match terminé,
   enregistré tout seul. 1-1 : « Qui a gagné le super tie-break ? »
   (formats B et C) ou le 3e set (format A, set complet), clic sur
   l'équipe, clic sur le score, terminé. Aucun score de match
   entier à choisir dans une liste. WO, Abandon et Autre score
   restent accessibles en dessous. */
function saisieMultiSets(fmt){
 return ["A1","A2","B1","B2","C1","C2"].indexOf(fmt)>=0;}
function saisieSetScores(fmt,idx){
 /* Scores d'un set, toujours dans le sens du gagnant du set. */
 if(idx===2&&fmt.charAt(0)!=="A")
  return["10-0","10-1","10-2","10-3","10-4","10-5","10-6",
   "10-7","10-8","11-9","12-10"];
 if(fmt.charAt(0)==="C")return["4-0","4-1","4-2","4-3","5-4"];
 return["6-0","6-1","6-2","6-3","6-4","7-5","7-6"];}
function saisieNeuve(){return{sets:[],choix:null};}
function saisieSetsGagnes(sa){
 var g=[0,0];sa.sets.forEach(function(x){g[x.cote]++;});return g;}
function saisieTerminee(sa){
 var g=saisieSetsGagnes(sa);return g[0]===2||g[1]===2;}
function saisieResultat(sa){
 /* {cote du vainqueur du match, score dans son sens} */
 var g=saisieSetsGagnes(sa),cote=g[0]===2?0:1;
 return{cote:cote,score:sa.sets.map(function(x){
  if(x.cote===cote)return x.score;
  var p=x.score.split("-");return p[1]+"-"+p[0];}).join(" ")};}
function saisieNomEtape(fmt,idx){
 if(idx===0)return"le set 1";
 if(idx===1)return"le set 2";
 return fmt.charAt(0)==="A"?"le 3e set":"le super tie-break";}
function saisieSetsHTML(o){
 /* o : fmt, sa, noms (HTML), plains, badges (HTML ou null),
    prefix ("pm" Poules, "bm" Tableau et Planning),
    teamAttr(cote), scoreAttr(score), resetAttr. */
 var p=o.prefix,idx=o.sa.sets.length;
 var html="";
 if(o.sa.sets.length){
  html+="<div class='"+p+"-setrecap'>"+o.sa.sets.map(
   function(x,i){
    return"<span class='"+p+"-setfait'><b>"+
     (i===2?(o.fmt.charAt(0)==="A"?"3e set":"Super tie-break")
      :"Set "+(i+1))+"</b> "+o.plains[x.cote]+" "+
     scoreBoxesHTML(x.score,null,o.fmt)+"</span>";}).join("")+
   "<button type='button' class='"+p+"-setreset' "+o.resetAttr+
   ">Recommencer la saisie</button></div>";}
 html+="<p class='"+p+"-step'><b>"+
  (idx===2?"1-1 — Qui a gagné ":"Qui a gagné ")+
  saisieNomEtape(o.fmt,idx)+" ?</b></p>"+
  "<div class='"+p+"-winnerchoix'>"+[0,1].map(function(cote){
   var choisie=o.sa.choix===cote;
   return"<button type='button' class='"+p+"-winnerbtn"+
    (choisie?" choisie":"")+"' "+o.teamAttr(cote)+
    " aria-pressed='"+!!choisie+"' aria-label='"+o.plains[cote]+
    " a gagné "+saisieNomEtape(o.fmt,idx)+"'>"+
    (o.badges?o.badges[cote]:"")+"<span>"+o.noms[cote]+"</span>"+
    (choisie?"<span class='"+p+"-check'>✓</span>":"")+
    "</button>";}).join("")+"</div>";
 if(o.sa.choix!=null){
  html+="<p class='"+p+"-step'><b>"+o.plains[o.sa.choix]+
   "</b> a gagné "+saisieNomEtape(o.fmt,idx)+" ✓ — "+
   "<b>touchez le score</b> :</p><div class='"+p+"-scores'>"+
   saisieSetScores(o.fmt,idx).map(function(sc){
    return"<button type='button' class='"+p+"-scorechip sets-1' "+
     o.scoreAttr(sc)+" aria-label='Score du set : "+sc+"'>"+
     scoreBoxesHTML(sc,null,o.fmt)+"</button>";}).join("")+"</div>";}
 return html;}
/* Affichage flagrant des sets, toujours dans le sens entré
   (vainqueur du match d'abord quand on touche un score) :
   dans chaque set, le chiffre du vainqueur du set en fond vert,
   texte blanc, dans un cadre ; l'autre en blanc/gris, cadre fin.
   Ex. 9-3 : le 9 en vert, le 3 en blanc. 9-8 en format D (et
   4-3 en format F) porte la mention TB : jeu décisif à 8-8. */
function scoreTB(score,code){
 code=code||"D2";
 return (code==="D1"||code==="D2")&&score==="9-8"||
  code==="F"&&score==="4-3";}
function scoreBoxesHTML(score,winnerSide,code){
 var sets=parseScore(score);
 return "<span class='pm-setboxes' aria-hidden='true'>"+
  sets.map(function(x){
   var win0=winnerSide===0||(winnerSide==null&&x[0]>x[1]);
   var win1=winnerSide===1||(winnerSide==null&&x[1]>x[0]);
   return "<span class='pm-set'>"+
    "<span class='pm-digit"+(win0?" setwin":"")+"'>"+x[0]+"</span>"+
    "<span class='pm-setdash'>–</span>"+
    "<span class='pm-digit"+(win1?" setwin":"")+"'>"+x[1]+"</span>"+
    "</span>";}).join("")+
  (scoreTB(score,code)?"<span class='pm-tb'>TB</span>":"")+"</span>";}
function poolFormatShort(code){
 code=code||"D2";
 if(code==="D1")return "1 set à 9 jeux, avec avantage";
 if(code==="D2")return "1 set à 9 jeux, point décisif";
 if(code==="B2")return "2 sets à 6 jeux, super jeu décisif au 3e, point décisif";
 if(code==="F")return "1 set à 4 jeux";
 if(code==="S6")return "1 set à 6 jeux";
 if(code==="E")return "1 super jeu décisif à 10 points";
 if(code==="C1"||code==="C2")return "2 sets à 4 jeux";
 if(code==="A1"||code==="A2")return "3 sets à 6 jeux";
 return "2 sets à 6 jeux, super jeu décisif au 3e";}
/* Abandon : score au moment de l'arrêt en cases cliquables,
   rien à taper. Deux rangées de chiffres : jeux du vainqueur,
   jeux de l'équipe qui abandonne, toujours vainqueur à gauche
   (ex. 6-5, 2-1). Le maximum suit le format du match. */
function abandonMax(code){
 code=code||"D2";
 if(code==="D1"||code==="D2")return 8;
 if(code==="F"||code==="C1"||code==="C2")return 4;
 if(code==="S6")return 6;
 if(code==="E")return 10;
 return 7;}
function abandonChoixHTML(sel,attrs,code){
 var max=abandonMax(code);
 function rangee(cote,titre){
  var boutons="";
  for(var n=0;n<=max;n++){
   var on=sel&&sel[cote]===n;
   boutons+="<button type='button' class='ab-num"+(on?" on":"")+
    "' "+attrs+" data-cote='"+cote+"' data-val='"+n+
    "' aria-pressed='"+!!on+"' aria-label='"+
    titre.replace(/'/g,"’")+" : "+n+"'>"+
    n+"</button>";}
  return "<div class='ab-rangee'><span class='ab-lab'>"+titre+
   "</span><span class='ab-nums'>"+boutons+"</span></div>";}
 var pret=sel&&sel.w!=null&&sel.l!=null;
 return "<div class='ab-choix'>"+
  rangee("w","Jeux du vainqueur")+
  rangee("l","Jeux de l'équipe qui abandonne")+
  "<p class='ab-resume'>"+(pret
   ?"Abandon <b>"+sel.w+"-"+sel.l+"</b>, vainqueur à gauche."
   :"Touchez un chiffre dans chaque rangée.")+"</p></div>";}
function fmtChrono(sec){
 sec=Math.max(0,Math.round(sec));
 var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;
 function deux(n){return(n<10?"0":"")+n;}
 return h?h+":"+deux(m)+":"+deux(s):m+":"+deux(s);}
function echauffementSecondes(){
 var el=document.getElementById("defEchauffement");
 var min=el?parseInt(el.value,10):5;
 return (isNaN(min)?5:min)*60;}
function poolTimerState(lanceA){
 var ecoule=(Date.now()-lanceA)/1000,ech=echauffementSecondes();
 if(ecoule<ech)return{phase:"echauffement",lab:"Échauffement",
  val:fmtChrono(ech-ecoule)};
 return{phase:"match",lab:"Match",val:fmtChrono(ecoule-ech)};}
function poolTeamCell(letter,s,side){
 var id=side==="a"?s.a:s.b;
 var seed=side==="a"?s.aSeed:s.bSeed;
 var lab=side==="a"?s.aLab:s.bLab;
 if(!id)return "<span class='pm-team attente'>"+
  "<span class='pm-seed'>?</span><span class='pm-names'>"+
  (lab?lab.lab:"")+"</span></span>";
 var tEq=T(id);
 /* Un joueur par ligne, son point vert juste devant son nom :
    jamais le point du 2e joueur accroché à la fin de la ligne
    du 1er. Les deux points sont alignés l'un sous l'autre. */
 var noms="<span class='pm-names'>"+
  "<span class='pm-player'>"+
  (typeof convPointPresentHTML==="function"
   ?convPointPresentHTML(id+"-0"):"")+
  "<span class='pname'"+nomClicAttrs(id,0,tEq.p1)+">"+
  fmtNomPoule(tEq.p1)+"</span>"+
  "<span class='sep'>/</span></span>"+
  "<span class='pm-player'>"+
  (typeof convPointPresentHTML==="function"
   ?convPointPresentHTML(id+"-1"):"")+
  "<span class='pname'"+nomClicAttrs(id,1,tEq.p2)+">"+
  fmtNomPoule(tEq.p2)+"</span></span></span>";
 var badge="<span class='pm-seed' title='Équipe "+seed+
  " de la poule'>"+seed+"</span>";
 if(s.etat==="termine"){
  var gagne=s.winner===id;
  /* Vainqueur d'un coup d'œil : encadré vert fin, fond vert très
     pâle et noms en gras. Pas de coche verte en plus, doublon.
     Perdant en gris. */
  return "<span class='pm-team "+(gagne?"gagnante":"perdante")+
   "'"+(gagne?" aria-label='Vainqueur : "+teamPlain(id)+"'":"")+">"+
   badge+noms+"</span>";}
 var choisie=poolSelWinner&&poolSelWinner.letter===letter&&
  poolSelWinner.matchId===s.id&&poolSelWinner.teamId===id;
 return "<button type='button' class='pm-team"+(choisie?" choisie":"")+
  "' data-pm-action='winner' data-match='"+s.id+"' data-team='"+id+
  "' aria-pressed='"+!!choisie+"' aria-label='M"+s.num+" : cliquez si "+
  teamPlain(id)+" a gagné'>"+
  badge+noms+(choisie?"<span class='pm-check'>✓</span>":"")+"</button>";}
function poolMatchHTML(letter,s,slots){
 var idx=slots.indexOf(s);
 var suivant=slots.filter(function(x){return x.etat==="pret";})[0];
 var suivantId=suivant?suivant.id:null;
 /* M1 à M6 seuls : aucun libellé en plus. Le numéro d'équipe est
    déjà à côté de chaque nom ; pour M3 et M4, les équipes en
    attente s'appellent « Vainqueur M1 », « Perdant M2 », etc.
    Petit bouton Changer sous M1 : choisir le premier match
    avant lancement, ensuite tout s'ajuste tout seul. */
 var aucunLance=!slots.some(function(x){
  return x.etat==="encours"||x.etat==="termine";});
 var changer=(s.num===1&&s.kind==="ouverture"&&aucunLance)
  ?"<button type='button' class='pm-changer'"+
   " data-pm-action='changer' aria-expanded='"+
   (poolChangerOpen===letter)+"' title='Choisir le premier match'>"+
   "Changer</button>":"";
 /* Colonne score / chrono. Score rentré : plus de bouton Score,
    le score affiché est lui-même le bouton — un clic dessus
    rouvre la modification (sauf verrouillé si la suite de la
    poule est déjà lancée). */
 var etatTop="",meta="",rowScores=["",""];
 var fmt=matchFormatEffectif(s.format,null);
 var scoreOuvert=poolScoreOpen===letter+"-"+s.id;
 var peutCorriger=!slots.some(function(x){
  return poolPhase(x.kind)>poolPhase(s.kind)&&
   (x.etat==="encours"||x.etat==="termine");});
 if(s.etat==="termine"){
  var scoreAttrs=" data-pm-action='score-open' data-match='"+s.id+
   "' aria-expanded='"+scoreOuvert+"'"+
   (peutCorriger?" title='Touchez le score pour le modifier'":
    " disabled title='Score verrouillé : la suite de la poule "+
    "est déjà lancée'");
  /* Score de chaque équipe en face de sa ligne, une case par
     set, colonnes alignées : équipe du haut 4 3 10, équipe du
     bas 1 4 0. WO et Abandon : le score compté / au moment de
     l'arrêt, réparti de la même façon entre les deux lignes. */
  var scoreVainqueur=s.wo?poolWoScoreGagnant(fmt)
   :s.winner===s.a?s.score
   :parseScore(s.score).map(function(x){
     return x[1]+"-"+x[0];}).join(" ");
  var setsAB=(s.wo||s.abandon)
   ?parseScore(scoreVainqueur).map(function(x){
     return s.winner===s.a?x:[x[1],x[0]];})
   :parseScore(s.score);
  var scoreAria=s.wo
   ?"WO, forfait, compté "+scoreVainqueur+" au classement"
   :s.abandon
   ?"Abandon, score "+scoreVainqueur+" dans le sens du vainqueur"
   :"Score : "+s.score+(scoreTB(s.score,fmt)?", jeu décisif":"");
  rowScores=[0,1].map(function(cote){
   return "<button type='button' class='pm-rowscore'"+scoreAttrs+
    " aria-label='"+scoreAria+
    (peutCorriger?", touchez pour modifier":"")+"'>"+
    setsAB.map(function(x){
     return "<span class='pm-digit"+
      (x[cote]>x[1-cote]?" setwin":"")+"' aria-hidden='true'>"+
      x[cote]+"</span>";}).join("")+"</button>";});
  meta=s.wo?"WO — forfait, compté "+scoreVainqueur+" au classement"
   :s.abandon?"Abandon — score au moment de l'arrêt, classement selon ce score"
   :(scoreTB(s.score,fmt)?"Jeu décisif (TB) · ":"")+
    (s.duree!=null?"durée "+Math.round(s.duree/60)+" min":"terminé");}
 else if(s.etat==="encours"){
  var t=poolTimerState(s.lanceA||Date.now());
  etatTop="<span class='pm-timer "+t.phase+"' data-pm-timer='"+s.lanceA+"'>"+
   "<span class='pm-tdot'></span><span class='pm-tlab' data-pm-tlab>"+
   t.lab+"</span><span class='pm-tval' data-pm-tval>"+t.val+"</span></span>";}
 /* Ni « Suivant » ni « À lancer » au-dessus du bouton :
    Lancer seul suffit (demande Yann 17/12). */
 else if(s.etat==="pret")etatTop="";
 else etatTop="<span class='pm-etatlab'>En attente</span>";
 /* Colonne action : Lancer déplie les pistes ; match en cours,
    un bouton Score déplie la saisie. Match terminé : aucun
    bouton, le score affiché rouvre la modification au clic. */
 var action="";
 if(s.etat==="termine")
  action="<button type='button' class='match-reset'"+
   " data-pm-action='reset-match' data-match='"+s.id+
   "' aria-label='Réinitialiser le match M"+s.num+" de la poule "+
   letter+" : effacer le score et remettre le match à lancer'>"+
   "↺ Réinitialiser</button>";
 else if(s.etat==="encours")
  action="<button type='button' class='pm-scorebtn'"+
   " data-pm-action='score-open' data-match='"+s.id+
   "' aria-expanded='"+scoreOuvert+
   "' aria-label='Entrer le score du match M"+s.num+
   "'>✎ Score</button>"+
   "<button type='button' class='match-reset'"+
   " data-pm-action='reset-match' data-match='"+s.id+
   "' aria-label='Réinitialiser le match M"+s.num+" de la poule "+
   letter+" : arrêter le match et le remettre à lancer'>"+
   "Réinitialiser</button>";
 else if(s.etat==="pret")
  action="<button type='button' class='pm-lancer'"+
   " data-pm-action='lancer' data-match='"+s.id+
   "' aria-expanded='"+(poolLancerOpen===letter+"-"+s.id)+
   "' aria-label='Lancer le match M"+s.num+
   ", choisir le format du match et une piste libre'>Lancer</button>";
 else action="";
 /* Balles neuves : mini-pastille discrète à droite de la ligne.
    Contour gris vide = pas encore données, turquoise pleine avec
    petit point = données. Le libellé fin n'apparaît qu'au survol. */
 var balles="<button type='button' class='pm-balles"+
  (s.balles?" donnees":"")+"' data-pm-action='balles' data-match='"+
  s.id+"' aria-pressed='"+s.balles+"' aria-label='M"+s.num+
  " : balles neuves "+(s.balles?"données":"à donner")+
  "' title='Balles neuves : "+
  (s.balles?"données":"à donner")+
  " — touchez pour changer'><span class='balldot' aria-hidden='true'>"+
  "<svg viewBox='0 0 24 24' focusable='false'>"+
  "<circle class='ballbody' cx='12' cy='12' r='10'></circle>"+
  "<g clip-path='url(#ballClip)'>"+
  "<circle class='ballfelt' cx='12' cy='12' r='10'></circle>"+
  "<path class='ballseamshadow' d='M5 4.8 C9 7.7 9 16.3 5 19.2'></path>"+
  "<path class='ballseamshadow' d='M19 4.8 C15 7.7 15 16.3 19 19.2'></path>"+
  "<path class='ballseam' d='M4.8 4.6 C8.8 7.5 8.8 16.5 4.8 19.4'></path>"+
  "<path class='ballseam' d='M19.2 4.6 C15.2 7.5 15.2 16.5 19.2 19.4'></path>"+
  "<ellipse class='ballhi' cx='8.6' cy='7.4' rx='5.2' ry='3.6'"+
  " transform='rotate(-24 8.6 7.4)'></ellipse></g>"+
  "</svg></span></button>";
 /* Ligne dépliée sous le match : saisie du score et pistes.
    Bouton Score (en cours ou terminé) ou clic sur une équipe :
    1. qui a gagné, 2. le score dans le sens du vainqueur, en
    grandes cases selon le format du match (défaut D2), ou WO,
    ou Abandon avec le score au moment de l'arrêt, ou autre
    score en saisie libre. Terminé : correction sans rien
    effacer avant le nouveau score. */
 var sel=poolSelWinner&&poolSelWinner.letter===letter&&
  poolSelWinner.matchId===s.id;
 var deplie="";
 if((poolScoreOpen===letter+"-"+s.id||sel)&&s.a&&s.b&&
    (s.etat==="pret"||s.etat==="encours"||s.etat==="termine")){
  var titreScore=s.etat==="termine"?"Corriger le score":"Entrer le score";
  var fmtSaisie=poolFormatSaisie(letter,s.id,fmt);
  var formatBar="";
  if(s.etat==="termine"){
   formatBar="<div class='pm-formatbar'>"+
    "<span class='pm-formatlab'>Format du match : <b>"+fmtSaisie+"</b></span>"+
    (fmtSaisie!==fmt?"<span class='pm-formatnote'>Nouveau format — "+
     "entrez le score ci-dessous, le classement se recalculera.</span>":"")+
    "<button type='button' class='pm-formatchange'"+
    " data-pm-action='format-open' data-match='"+s.id+"'"+
    " aria-expanded='"+(poolFormatOpen===letter+"-"+s.id)+"'>"+
    "Changer le format</button></div>"+
    (poolFormatOpen===letter+"-"+s.id
     ?"<div class='pm-formatchoix'><p class='pm-step'>"+
      "<b>Choisissez le format du match :</b></p>"+
      "<div class='pm-formatgrid'>"+OPT_MATCH.map(function(o){
       return "<button type='button' class='pm-formatbtn"+
        (o[0]===fmtSaisie?" on":"")+"' data-pm-action='format-choix'"+
        " data-match='"+s.id+"' data-format='"+o[0]+"'"+
        " aria-pressed='"+(o[0]===fmtSaisie)+"'"+
        " aria-label='Format "+o[1]+"'>"+o[0]+"</button>";}).join("")+
      "</div><p class='pm-formatdesc'>"+matchFormatLabel(fmtSaisie)+
      "</p></div>":"");}
  var multi=saisieMultiSets(fmtSaisie);
  var ps=multi?poolSaisiePour(letter,s.id):null;
  if(multi&&!ps.special){
   /* Formats A, B, C : saisie set par set. Qui a gagné le set 1,
      clic sur l'équipe, clic sur le score ; set 2 pareil ; 2-0
      terminé, 1-1 super tie-break (3e set en format A). */
   deplie="<div class='pm-scorezone'>"+formatBar+"<p class='pm-step'>"+
    titreScore+" — format "+fmtSaisie+" ("+poolFormatShort(fmtSaisie)+
    "), set par set</p>"+
    saisieSetsHTML({fmt:fmtSaisie,sa:ps.sa,prefix:"pm",
     noms:[teamName(s.a),teamName(s.b)],
     plains:[teamPlain(s.a),teamPlain(s.b)],badges:null,
     teamAttr:function(cote){
      return"data-pm-action='set-team' data-match='"+s.id+
       "' data-cote='"+cote+"'";},
     scoreAttr:function(sc){
      return"data-pm-action='set-score' data-match='"+s.id+
       "' data-score='"+sc+"'";},
     resetAttr:"data-pm-action='set-reset' data-match='"+s.id+"'"})+
    "<div class='pm-special'>"+
    "<button type='button' class='pm-wobtn'"+
    " data-pm-action='saisie-special' data-special='wo'"+
    " data-match='"+s.id+"' aria-label='WO — forfait, compté "+
    poolWoScoreGagnant(fmtSaisie)+" au classement'>WO — forfait, compté "+
    poolWoScoreGagnant(fmtSaisie)+"</button>"+
    "<button type='button' class='pm-abandonbtn'"+
    " data-pm-action='saisie-special' data-special='abandon'"+
    " data-match='"+s.id+
    "' aria-label='Abandon — l&rsquo;équipe adverse abandonne en cours de match'>"+
    "Abandon</button>"+
    "<button type='button' class='pm-scorechip autre'"+
    " data-pm-action='saisie-special' data-special='autre'"+
    " data-match='"+s.id+"'>Autre score…</button></div></div>";
  }else{
  deplie="<div class='pm-scorezone'>"+formatBar+"<p class='pm-step'>"+titreScore+
   " — <b>1. qui a gagné"+(multi?" le match":"")+" ?</b>"+
   (multi?" <button type='button' class='pm-setreset'"+
    " data-pm-action='saisie-retour' data-match='"+s.id+
    "'>Retour à la saisie set par set</button>":"")+
   "</p><div class='pm-winnerchoix'>"+
   [s.a,s.b].map(function(tid){
    var choisie=sel&&poolSelWinner.teamId===tid;
    return "<button type='button' class='pm-winnerbtn"+
     (choisie?" choisie":"")+"' data-pm-action='winner' data-match='"+
     s.id+"' data-team='"+tid+"' aria-pressed='"+!!choisie+
     "' aria-label='M"+s.num+" : "+teamPlain(tid)+" a gagné'>"+
     "<span>"+teamName(tid)+"</span>"+
     (choisie?"<span class='pm-check'>✓</span>":"")+"</button>";}).join("")+
   "</div>";
  if(sel){
   /* Format multi-sets en mode WO / Abandon / Autre : pas de
      scores de match entier, seulement l'action choisie. */
   deplie+=(multi
    ?"<p class='pm-step'><b>"+teamPlain(poolSelWinner.teamId)+
     "</b> a gagné le match ✓</p>"
    :"<p class='pm-step'><b>"+teamPlain(poolSelWinner.teamId)+
     "</b> a gagné ✓ — <b>2. touchez le score</b>, toujours dans "+
     "le sens du vainqueur (format "+fmtSaisie+" — "+
     poolFormatShort(fmtSaisie)+") :</p><div class='pm-scores'>"+
     poolScoreProposals(fmtSaisie).map(function(sc){
      return "<button type='button' class='pm-scorechip sets-"+
       parseScore(sc).length+"' data-pm-action='score' data-match='"+
       s.id+"' data-score='"+sc+"' aria-label='Score "+sc+
       (scoreTB(sc,fmtSaisie)?", jeu décisif":"")+"'>"+
       scoreBoxesHTML(sc,null,fmtSaisie)+"</button>";}).join("")+"</div>")+
    "<div class='pm-special'>"+
    "<button type='button' class='pm-wobtn' data-pm-action='wo'"+
    " data-match='"+s.id+"' aria-label='WO — forfait de l&rsquo;équipe adverse, "+
    "compté "+poolWoScoreGagnant(fmtSaisie)+" au classement'>WO — forfait, compté "+
    poolWoScoreGagnant(fmtSaisie)+"</button>"+
    "<button type='button' class='pm-abandonbtn'"+
    " data-pm-action='abandon' data-match='"+s.id+
    "' aria-expanded='"+(poolAbandonOpen===letter+"-"+s.id)+
    "' aria-label='Abandon — l&rsquo;équipe adverse abandonne en cours de match'>"+
    "Abandon</button>"+
    "<button type='button' class='pm-scorechip autre'"+
    " data-pm-action='autre' data-match='"+s.id+
    "' aria-expanded='"+(poolAutreOpen===letter+"-"+s.id)+
    "'>Autre score…</button></div>";
   if(poolAbandonOpen===letter+"-"+s.id){
    var abPret=poolAbandonSel&&poolAbandonSel.w!=null&&
     poolAbandonSel.l!=null;
    deplie+="<div class='pm-autre pm-abandonzone'>"+
     "<p class='pm-step'>Score au moment de l'abandon — "+
     "<b>touchez les chiffres</b>, vainqueur à gauche :</p>"+
     abandonChoixHTML(poolAbandonSel,
      "data-pm-action='abandon-num' data-match='"+s.id+"'",fmtSaisie)+
     "<button type='button' class='pm-valider'"+
     " data-pm-action='valider-abandon' data-match='"+s.id+"'"+
     (abPret?"":" disabled")+">Valider l'abandon</button>"+
     "<span class='pm-hint'>Classement selon le score réel : "+
     "3 points et le set pour le vainqueur, jeux réels comptés.</span></div>";}
   if(poolAutreOpen===letter+"-"+s.id){
    var nbSets=["D1","D2","E","F"].indexOf(fmtSaisie)>=0?1:3;
    var champs="";
    for(var i=1;i<=nbSets;i++)
     champs+="<label>Set "+i+" <input type='number' min='0' max='30'"+
      " id='pm-autre-w"+i+"' aria-label='Set "+i+
      ", jeux du gagnant'> – <input type='number' min='0' max='30'"+
      " id='pm-autre-l"+i+"' aria-label='Set "+i+
      ", jeux du perdant'></label>";
    deplie+="<div class='pm-autre'>"+champs+
     "<button type='button' class='pm-valider'"+
     " data-pm-action='valider-autre' data-match='"+s.id+
     "'>Valider ce score</button>"+
     "<span class='pm-hint'>Gagnant à gauche, perdant à droite"+
     (nbSets===3?", 3e set seulement s'il a été joué":"")+".</span></div>";}}
  deplie+="</div>";}}
 /* Lancement : le format du match s'affiche pré-sélectionné
    par défaut (D2 en poule), modifiable avant le lancement,
    puis les pistes : libres cliquables, occupées grisées et
    non choisissables. Le clic sur une piste libre lance le
    match dessus, avec le format choisi. */
 if(poolLancerOpen===letter+"-"+s.id&&s.etat==="pret"){
  var occL=poolPistesOccupees(),nbPL=poolNbPistes(),boutonsL="",libres=0;
  for(var pl=1;pl<=nbPL;pl++){
   var occupeeL=occL[pl];
   if(!occupeeL)libres++;
   boutonsL+="<button type='button' class='"+
    (occupeeL?"occupee":pl===s.piste?"prevue":"libre")+
    "' data-pm-action='lancer-piste'"+
    " data-match='"+s.id+"' data-piste='"+pl+"'"+
    (occupeeL?" disabled":"")+
    " aria-label='Lancer M"+s.num+" sur la piste "+pl+
    (occupeeL?", occupée par "+occupeeL.label:
     pl===s.piste?", prévue au planning, libre":", libre")+"'>"+
    lxPisteInner(pl,
     occupeeL?"Occupée":pl===s.piste?"Prévue au planning":"Libre",
     occupeeL?occupeeL.label:"")+"</button>";}
  deplie+="<div class='pm-changezone'><p class='pm-step'>"+
   "Lancer M"+s.num+"</p>"+
   matchFormatSelectHTML(poolLancerFormat||matchFormatDefaut(null),
    "data-pm-format data-match='"+s.id+"'")+
   lxPisteSection(nbPL,boutonsL)+
   (libres?"":"<p class='lx-hint'>"+
    "Aucune piste libre : impossible de lancer pour le moment, "+
    "attendez la fin d'un match en cours.</p>")+"</div>";}
 /* Changement manuel de piste : piste libre = on s'y met ;
    piste occupée par un match en cours = échange de pistes
    avec le match occupant. Match terminé : pas d'échange. */
 if(poolPisteOpen===letter+"-"+s.id){
  var occP=poolPistesOccupees(),nbP=poolNbPistes(),choixP="";
  for(var pi=1;pi<=nbP;pi++){
   var occupant=occP[pi];
   var memeMatch=occupant&&occupant.letter===letter&&
    occupant.slot.id===s.id;
   var echange=occupant&&!memeMatch&&s.etat!=="termine"&&
    occupant.letter.length===1;
   choixP+="<button type='button' class='"+
    (s.piste===pi?"on":occupant&&!memeMatch?"occupee":"libre")+
    "' data-pm-action='choix-piste' data-match='"+s.id+
    "' data-piste='"+pi+"' aria-pressed='"+(s.piste===pi)+"'"+
    (occupant&&!memeMatch&&(s.etat==="termine"||
     occupant.letter.length>1)?" disabled":"")+
    " aria-label='Piste "+pi+
    (s.piste===pi?", piste actuelle":
     occupant?", occupée par "+occupant.label:", libre")+"'>"+
    lxPisteInner(pi,
     s.piste===pi?"Piste actuelle ✓":
      occupant?(echange?"Occupée · échanger":"Occupée"):"Libre",
     memeMatch?"Votre match en cours ici":
      occupant?occupant.label:"")+"</button>";}
  deplie+="<div class='pm-changezone'>"+
   lxPisteSection(nbP,choixP,
    "Occupée : échange possible")+
   (s.pisteManuelle
    ?"<p class='lx-hint'><button type='button' class='pm-reset'"+
     " data-pm-action='choix-piste' data-match='"+s.id+
     "' data-piste='0'>Revenir à la piste automatique</button></p>"
    :"")+"</div>";}
 if(s.num===1&&s.kind==="ouverture"&&aucunLance&&
    poolChangerOpen===letter){
  var commence=false;
  var etatCtx=poolCtx().state[letter]||{};
  var pairesActuelles=poolPairesOk(etatCtx.paires)
   ?etatCtx.paires:POOL_PAIRES[0];
  deplie+="<div class='pm-changezone'><p class='pm-hint'>"+
   (commence
    ?"Des matchs sont déjà lancés. Recommencer la poule avec :"
    :"<b>Premier match :</b> touchez votre choix, M2 et la suite "+
     "s'ajustent tout seuls.")+"</p><div class='pm-choix'>"+
   POOL_PAIRES.map(function(p,i){
    var on=JSON.stringify(p)===JSON.stringify(pairesActuelles);
    return "<button type='button' class='"+(on?"on":"")+
     "' data-pm-action='choix-paires' data-choix='"+i+
     "' aria-pressed='"+on+"'>"+(p[0][0]+1)+" – "+(p[0][1]+1)+
     " &nbsp;·&nbsp; "+(p[1][0]+1)+" – "+(p[1][1]+1)+
     (on?" ✓":"")+"</button>";}).join("")+
   "</div></div>";}
 var teams=[s.a,s.b].filter(Boolean).join(" ");
 var multi=saisieMultiSets(fmt);
 function pmRow(side,scoreHTML){
  var id=side==="a"?s.a:s.b;
  var cls=s.etat==="termine"&&id
   ?(s.winner===id?" gagnante":" perdante"):"";
  return "<div class='pm-row"+cls+"'>"+
   poolTeamCell(letter,s,side)+(scoreHTML||"")+"</div>";}
 var scoreCol="";
 if(s.etat==="termine"){
  var setsCol=(s.wo||s.abandon)
   ?parseScore(s.winner===s.a?s.score:parseScore(s.score).map(function(x){return x[1]+"-"+x[0];}).join(" ")).map(function(x){return s.winner===s.a?x:[x[1],x[0]];})
   :parseScore(s.score);
  scoreCol="<button type='button' class='pm-scorecol' data-pm-action='score-open' data-match='"+s.id+"' aria-expanded='"+scoreOuvert+"'"+(peutCorriger?" title='Touchez le score pour le modifier'":" disabled")+">"+
   setsCol.map(function(x){return "<span class='pm-setpair'><span class='pm-digit"+(x[0]>x[1]?" setwin":"")+"'>"+x[0]+"</span><span class='pm-dash'>-</span><span class='pm-digit"+(x[1]>x[0]?" setwin":"")+"'>"+x[1]+"</span></span>";}).join("")+
   (s.duree!=null?"<span class='pm-duree2'>durée "+Math.round(s.duree/60)+" min</span>":"")+"</button>";}
 var corpsMulti=multi
  ?"<div class='pm-multirows'>"+pmRow("a",rowScores[0])+
   pmRow("b",rowScores[1])+
   (s.etat==="termine"
    ?"<div class='pm-multiduree'>"+meta+"</div>":"")+"</div>"+
   (s.etat==="termine"
    ?"<span class='pm-rightcol'><span class='pm-action'>"+action+"</span></span>"
    :"<span class='pm-rightcol'>"+etatTop+
     (action?"<span class='pm-action'>"+action+"</span>":"")+
     "</span>")
  :pmRow("a")+"<span class='pm-contre'>contre</span>"+pmRow("b")+
   (scoreCol?scoreCol+"<span class='pm-rightcol'><span class='pm-action'>"+action+"</span></span>"
    :"<span class='pm-rightcol'>"+etatTop+
    (action?"<span class='pm-action'>"+action+"</span>":"")+"</span>");
 return "<article class='pmatch "+s.etat+(multi?" multi":"")+
  (suivantId===s.id?" suivant":"")+"' data-pm-id='"+s.id+
  "' data-lp-poolmatch='"+letter+":"+s.id+
  "' data-match-teams='"+teams+
  "' aria-label='Match M"+s.num+"'>"+
  "<div class='pm-line'>"+
  "<span class='pm-idcol'><span class='pm-num'>M"+s.num+"</span>"+
  "<button type='button' class='pm-piste"+
  (s.pisteManuelle?" manuelle":"")+
  "' data-pm-action='piste' data-match='"+s.id+
  "' aria-expanded='"+(poolPisteOpen===letter+"-"+s.id)+
  "' aria-label='M"+s.num+" : piste "+s.piste+
  ", touchez pour changer de piste' title='Changer de piste'>"+
  "Piste "+s.piste+"</button>"+changer+"</span>"+corpsMulti+
  "<span class='pm-ballescol'>"+balles+"</span></div>"+
  deplie+"</article>";}
/* Sous-onglet TS, à côté de Poule A à D : TS1, TS2, TS3,
   TS4 les unes sous les autres, chacune avec sa couleur,
   Prénom NOM en entier, classement de chaque joueur aligné,
   classement de l'équipe en grand à droite. Clic sur un nom :
   sa fiche s'ouvre, comme dans Équipes. */
var TS_COULEURS=[["#0aa887","#00705c","#e6f8f3"],
 ["#1b6fd1","#14549e","#e8f1fd"],
 ["#6d4fc2","#52379e","#f0eafd"],
 ["#c2185b","#9c1450","#fdeaf2"],
 ["#d96a00","#a34e00","#fdf0e0"],
 ["#0e7a3d","#0a5c2e","#e6f4ec"]];
function poolTSHTML(){
 return ORG_TS.map(function(id,i){
  var t=T(id),c=TS_COULEURS[i%TS_COULEURS.length];
  return "<article class='tscard' style='--ts:"+c[0]+
   ";--ts-dark:"+c[1]+";--ts-bg:"+c[2]+"'"+
   " aria-label='Tête de série "+
   (i+1)+" : "+teamPlain(id)+", classement de l'équipe "+
   t.poids+"'>"+
   "<span class='tsbadge'>TS"+(i+1)+"</span>"+
   "<div class='tsplayers'>"+
   [0,1].map(function(idx){
    var nom=idx?t.p2:t.p1,rank=idx?t.r2:t.r1;
    return "<span class='tsplayer'>"+
     "<button type='button' class='tsnamebtn'"+
     " data-player='"+id+"-"+idx+
     "' aria-label='Ouvrir la fiche de "+fmtNom(nom)+
     ", classement "+rank+"'><span class='tsname'>"+
     (typeof convPointPresentHTML==="function"
      ?convPointPresentHTML(id+"-"+idx):"")+
     fmtNom(nom)+"</span><span class='tsrank'>"+rank+
     "</span></button></span>";}).join("")+"</div>"+
   "<div class='tspoids'><span>Équipe</span><b>"+t.poids+
   "</b></div></article>";}).join("");}
function poolTSViewHTML(){
 return "<section class='tsview' aria-label='Têtes de série'>"+
  "<h3 class='tsview-title'>Têtes de série</h3>"+
  "<div class='tsview-grid'>"+poolTSHTML()+"</div></section>";}
function poolMatchesHTML(letter,slots){
 return "<div class='poolresults poolmatches'>"+
  "<div class='pm-head'><h4>Matchs</h4>"+
  "<button type='button' class='pm-reset' data-pm-action='reset'"+
  " aria-label='Recommencer la poule à zéro'>Recommencer</button></div>"+
  "<div class='pm-list'>"+slots.map(function(s){
   return poolMatchHTML(letter,s,slots);}).join("")+"</div></div>";}
/* Qualifiés par poule : le choix de la formule, dans Nouveau
   tournoi (« 1er seulement » ou « 1er et 2e »). Le repère du
   classement suit ce choix : 1er en couleur pleine, 2e en même
   couleur plus claire seulement s'il est qualifié. */

/* Note d'équipe, à la place de l'ancien badge de position :
   cliquable dans le classement de la poule, choix rapides
   « Joue en 2e rotation » / « Arrivée en retard » ou texte
   libre, visible en orange discret dans le classement et dans
   la fiche des deux joueurs, sauvegardée à l'instant. */
var TEAM_NOTES={};
function teamNote(id){
 var n=TEAM_NOTES&&TEAM_NOTES[id];
 return typeof n==="string"?n.trim():"";}
function teamNoteBtnHTML(id){
 var note=teamNote(id);
 return "<button type='button' class='poolnote"+(note?"":" vide")+
  "' data-team-note='"+id+"' aria-label='"+
  (note?"Note de l&#39;équipe : "+pfEsc(note)+". Touchez pour modifier"
       :"Ajouter une note à l&#39;équipe "+pfEsc(teamPlain(id)))+"'>"+
  "<span class='poolnote-pen' aria-hidden='true'>✎</span>"+
  (note?pfEsc(note):"")+"</button>";}
function teamNoteFicheHTML(id){
 var note=teamNote(id);
 return "<div class='pf-row'><span class='pf-rlab'>Note équipe</span>"+
  teamNoteBtnHTML(id)+
  (note?"":"<span>Visible dans le classement de la poule.</span>")+
  "</div>";}
var teamNoteEditId=null;
function ouvrirNoteEquipe(id){
 teamNoteEditId=id;
 var ov=document.getElementById("noteOverlay");
 if(!ov){
  ov=document.createElement("div");
  ov.className="reset-overlay note-overlay";ov.id="noteOverlay";
  ov.hidden=true;
  ov.innerHTML="<section class='reset-panel note-panel' "+
   "role='dialog' aria-modal='true' aria-labelledby='noteTitle'>"+
   "<h3 id='noteTitle'>Note de l'équipe</h3>"+
   "<p id='noteEquipe'></p>"+
   "<div class='note-quick'>"+
   "<button type='button' data-note-rapide='Joue en 2e rotation'>"+
   "Joue en 2e rotation</button>"+
   "<button type='button' data-note-rapide='Arrivée en retard'>"+
   "Arrivée en retard</button></div>"+
   "<label for='noteTexte' style='display:block;font-weight:700;"+
   "margin-bottom:7px'>Ou votre texte</label>"+
   "<textarea id='noteTexte' maxlength='120' "+
   "placeholder='Ex. : arrive à 9 h 30, joue après les autres…'>"+
   "</textarea>"+
   "<div class='reset-btns'>"+
   "<button type='button' class='reset-garder' id='noteAnnuler'>"+
   "Annuler</button>"+
   "<button type='button' class='note-effacer' id='noteEffacer'>"+
   "Effacer la note</button>"+
   "<button type='button' class='note-save' id='noteSave'>"+
   "Enregistrer</button></div></section>";
  document.body.appendChild(ov);
  function fermer(){ov.hidden=true;teamNoteEditId=null;}
  ov.addEventListener("click",function(e){
   if(e.target===ov)fermer();
   var rapide=e.target.closest("[data-note-rapide]");
   if(rapide){
    enregistrerNoteEquipe(teamNoteEditId,
     rapide.getAttribute("data-note-rapide"));fermer();}});
  ov.addEventListener("keydown",function(e){
   if(e.key==="Escape")fermer();});
  document.getElementById("noteAnnuler")
   .addEventListener("click",fermer);
  document.getElementById("noteEffacer")
   .addEventListener("click",function(){
    enregistrerNoteEquipe(teamNoteEditId,"");fermer();});
  document.getElementById("noteSave")
   .addEventListener("click",function(){
    enregistrerNoteEquipe(teamNoteEditId,
     document.getElementById("noteTexte").value);fermer();});}
 document.getElementById("noteEquipe").textContent=teamPlain(id);
 document.getElementById("noteTexte").value=teamNote(id);
 document.getElementById("noteEffacer").hidden=!teamNote(id);
 ov.hidden=false;
 document.getElementById("noteTexte").focus();}
function enregistrerNoteEquipe(id,texte){
 if(id==null)return;
 texte=String(texte||"").trim().slice(0,120);
 if(texte)TEAM_NOTES[id]=texte;else delete TEAM_NOTES[id];
 if(typeof refreshPool==="function")refreshPool();
 var zone=document.getElementById("pfTeamNoteZone");
 if(zone&&typeof pfCurrent!=="undefined"&&pfCurrent)
  zone.innerHTML=teamNoteFicheHTML(pfCurrent.teamId);
 var head=document.getElementById("pfTeamNoteHead");
 if(head&&typeof pfCurrent!=="undefined"&&pfCurrent)
  head.innerHTML=teamNote(pfCurrent.teamId)
   ?teamNoteBtnHTML(pfCurrent.teamId):"";
 saveState();
 toast(texte
  ?"Note enregistrée pour "+teamPlain(id)+" : « "+texte+
   " ». Sauvegardée à l'instant."
  :"Note effacée pour "+teamPlain(id)+". Sauvegardé à l'instant.",
  5200);}
document.addEventListener("click",function(e){
 var b=e.target.closest("[data-team-note]");
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 ouvrirNoteEquipe(+b.getAttribute("data-team-note"));});
function poolNbQualifies(){
 var n=+segValue("segQualifies");
 return n===1?1:2;}
function poolPointHTML(cle){
 /* Même point touchable que partout, jamais rouge :
    gris rien fait, rouge envoyée, bleu confirmé, vert présent. */
 return convPointHTML(cle,true,true);}
/* Poules puis poules, 2e phase : nouvelles poules en
   serpentin selon le classement général de la 1re phase
   (rang dans la poule, puis points, sets, jeux). Les têtes
   de série, qui ne jouent pas la 1re phase, entrent en 2e
   phase en tête du serpentin. Toutes les équipes jouent la
   2e phase ; le classement final suit le rang en 2e phase,
   départagé au goal-average entre poules. */
function phase1Terminee(){
 var lettres=poolLettres();
 return lettres.length>0&&lettres.every(function(l){
  var sl=resolvePool(l);
  return sl.length>0&&sl.every(function(x){
   return x.etat==="termine";});});}
function classementGeneralPhase1(){
 var lignes=[];
 poolLettres().forEach(function(l){
  poolStandings(l).forEach(function(st,i){
   lignes.push({id:st.id,lettre:l,rang:i+1,pts:st.pts,
    sets:st.sets,jeux:st.jeux});});});
 lignes.sort(function(a,b){
  return a.rang-b.rang||b.pts-a.pts||b.sets-a.sets||
   b.jeux-a.jeux||a.lettre.localeCompare(b.lettre);});
 return lignes;}
function constituerPhase2(){
 if(!poulesPuisPoules()||POOL2_FAITE)return false;
 if(!phase1Terminee())return false;
 var ordre=ORG_TS.slice().concat(
  classementGeneralPhase1().map(function(x){return x.id;}));
 /* Sécurité : chaque équipe une seule fois */
 ordre=ordre.filter(function(id,i){return ordre.indexOf(id)===i;});
 TEAMS.forEach(function(t){
  if(ordre.indexOf(t.id)<0)ordre.push(t.id);});
 var formules=poulesPour(ordre.length);
 var tailles=formules.length?taillesPoules(formules[0][0]):[];
 if(!tailles.length)return false;
 POOLS2={};var lettres="ABCDEFGH";
 tailles.forEach(function(_,i){POOLS2[lettres[i]]=[];});
 var places=0,tour=0;
 while(places<ordre.length){
  var seq=tailles.map(function(_,i){return i;});
  if(tour%2)seq.reverse();
  seq.forEach(function(i){
   if(POOLS2[lettres[i]].length<tailles[i]&&places<ordre.length)
    POOLS2[lettres[i]].push(ordre[places++]);});
  tour++;}
 POOL2_STATE=poolDefaultState();
 POOL2_FAITE=true;poolPhaseVue=2;
 return true;}
function poolCard(letter,phase){
 var ctx=poolCtx(phase);
 var standings=poolStandings(letter,ctx.pools,ctx.state);
 var slots=resolvePool(letter,ctx.pools,ctx.state);
 var joues=slots.filter(function(s){return s.etat==="termine";}).length;
 var terminee=slots.length>0&&joues>=slots.length;
 var taillePoule=standings.length;
 var premier=standings[0];
 var nbQ=ctx.phase===2?1:poulesPuisPoules()?0:poolNbQualifies();
 var deuxieme=standings[1];
 var bandeau="<div class='poolbanner'>"+
  "<span class='pb-letter' aria-hidden='true'>"+letter+"</span>"+
  "<div class='pb-main'>"+
  "<p class='pb-etat'>"+(terminee?"<span class='pb-check'>✓</span>":"")+
  "<span class='pb-title'>Poule "+letter+"</span>"+(terminee?" terminée":" en cours")+"</p>"+
  "<p class='pb-sub'>"+(terminee&&ctx.phase===2
   ?"Classement final selon ce rang, départagé au goal-average entre les poules de 2e phase."
   :terminee&&poulesPuisPoules()
   ?"1. <b>"+teamPlain(premier.id)+"</b> en tête : le classement général donne les poules de 2e phase."
   :terminee
   ?(nbQ>=2
     ?"1. <b>"+teamPlain(premier.id)+"</b> et 2. <b>"+
      teamPlain(deuxieme.id)+"</b> sont qualifiés pour "+
      destinationQualifies()+"."
     :"1. <b>"+teamPlain(premier.id)+"</b> est qualifié pour "+
      destinationQualifies()+".")
   :joues===0?"Aucun match joué pour le moment."
   :joues+" match"+(joues>1?"s":"")+" joué"+(joues>1?"s":"")+
    " sur "+slots.length+".")+"</p></div>"+
  (terminee&&ctx.phase===1&&tirageQuartsPossible()&&poolLettres().length&&poolLettres().every(function(l){
    var sl=resolvePool(l);
    return sl.length>0&&sl.every(function(x){
     return x.etat==="termine";});})
   ?"<button type='button' class='pb-drawbtn' data-tirage-launch "+
    "aria-label='Lancer le tirage au sort des quarts de finale'>"+
    "Lancer le tirage au sort</button>":"")+
  (poulesPuisPoules()
   ?"<button type='button' class='pb-btn' data-pool-phase='"+
    (ctx.phase===2?"1":"2")+"'>"+
    (ctx.phase===2?"Voir la 1re phase":"Voir la 2e phase")+
    "</button>"
   :"<button type='button' class='pb-btn' data-go='tirage'>Voir le tableau →</button>")+"</div>";
 var seuil=standings.length&&nbQ>0
  ?standings[Math.min(nbQ,standings.length)-1].pts:0;
 var lignes=standings.map(function(st,i){
  var t=T(st.id);
  /* Repère qualifié : les places qualificatives de la formule
     (1er, et 2e si les deux premiers sont qualifiés), dès qu'un
     match est joué. 1er en couleur pleine de la poule, 2e en
     même couleur plus claire. Possible : encore en course tant
     que la poule n'est pas terminée, sans trait coloré. Éliminé
     du tableau final ensuite : matchs de classement. */
  var qualifie=joues>0&&i<nbQ;
  var etat=qualifie?"qualifie qualifie-"+(i+1):
   (!terminee&&st.pts+3*Math.max(0,taillePoule-1-st.j)>=seuil)
   ?"possible":"elimine";
  /* « ✓ Qualifié » seulement
     quand c'est certain : poule terminée, ou plus assez de
     points en jeu pour que les équipes derrière puissent
     rattraper (à égalité de points, le départage pourrait
     encore passer devant, donc égalité possible = pas certain). */
  var rivauxPeuventRattraper=standings.filter(function(x){
   return x.id!==st.id&&
    x.pts+3*Math.max(0,taillePoule-1-x.j)>=st.pts;}).length;
  var qualifieCertain=joues>0&&
   (terminee?i<nbQ:rivauxPeuventRattraper<nbQ);
  var badge=qualifieCertain&&!poulesPuisPoules()
   ?"<span class='poolbadge poolbadge-"+(i+1)+"'>"+
    "✓ Qualifié</span>":"";
  return "<tr class='"+etat+"' data-pool-team='"+st.id+"' tabindex='0'"+
   " role='button' aria-pressed='false'"+
   " aria-label='Mettre en valeur les matchs de "+teamPlain(st.id)+
   (qualifieCertain?", qualifié":"")+"'>"+
   "<td><span class='poolnum'>"+(i+1)+"</span></td>"+
   "<td class='left'><div class='poolteam'><div class='poolnames'>"+
    "<p class='poolplayer'>"+
    poolPointHTML(t.id+"-0")+
    "<span"+nomClicAttrs(t.id,0,t.p1)+">"+fmtNomPoule(t.p1)+"</span>"+
    "<span class='pclt'>("+t.r1+")</span></p>"+
    "<p class='poolplayer'>"+
    poolPointHTML(t.id+"-1")+
    "<span"+nomClicAttrs(t.id,1,t.p2)+">"+fmtNomPoule(t.p2)+"</span>"+
    "<span class='pclt'>("+t.r2+")</span></p>"+
    teamNoteBtnHTML(st.id)+"</div>"+badge+
    "</div></td>"+
   "<td class='poolrang hide-sm'>"+(t.id===1?"1er":t.id+"e")+"</td>"+
   "<td class='poolclt hide-sm'>"+t.poids+"</td>"+
   "<td>"+st.j+"</td><td class='poolv'>"+st.v+"</td>"+
   "<td class='poold'>"+st.d+"</td>"+
   "<td>"+poolDiff(st.sets)+"</td>"+
   "<td class='hide-sm'>"+st.jeuxPlus+"</td>"+
   "<td class='hide-sm'>"+st.jeuxMoins+"</td>"+
   "<td>"+poolDiff(st.jeux)+"</td>"+
   "<td><span class='poolpts'>"+st.pts+"</span></td></tr>";}).join("");
 var tableau="<div class='pooltablewrap'><table class='pooltable' "+
  "aria-label='Classement de la poule "+letter+"'>"+
  "<thead><tr><th rowspan='2'>#</th><th rowspan='2' class='left'>Équipe</th>"+
  "<th rowspan='2' class='hide-sm'>Rang</th>"+
  "<th rowspan='2' class='hide-sm'>Clt<br>équipe</th>"+
  "<th colspan='3' class='grp'>Matchs</th>"+
  "<th class='grp'>Sets</th>"+
  "<th colspan='3' class='grp'>Jeux</th>"+
  "<th rowspan='2'>Pts</th></tr>"+
  "<tr><th class='sub'>J</th><th class='sub'>V</th><th class='sub'>D</th>"+
  "<th class='sub'>Δ</th>"+
  "<th class='sub hide-sm'>+</th><th class='sub hide-sm'>−</th>"+
  "<th class='sub'>Δ</th></tr></thead>"+
  "<tbody>"+lignes+"</tbody></table></div>";
 /* Pas de légende : les points verts à côté des noms disent
    déjà tout, et « ✓ Qualifié » n'apparaît que si c'est certain. */
 return "<section class='poolview pv-"+letter.toLowerCase()+"' "+
  "aria-label='Poule "+letter+"'>"+bandeau+tableau+
  poolMatchesHTML(letter,slots)+"</section>";
}
/* Une seule poule à la fois, choisie par les onglets A à D, avec
   ses matchs dessous. Pas de vue des 4 poules ensemble : un ancien
   choix sauvegardé « Toutes » retombe sur la poule A. */
var poolSelTeam=null;
function applyPoolHighlight(id){
 document.querySelectorAll("#poolZone tr[data-pool-team]")
  .forEach(function(row){
   var sel=row.getAttribute("data-pool-team")===String(poolSelTeam);
   row.classList.toggle("sel",sel);
   row.setAttribute("aria-pressed",sel?"true":"false");});
 document.querySelectorAll("#poolZone [data-match-teams]")
  .forEach(function(item){
   var teams=item.getAttribute("data-match-teams").split(" ");
   var hl=id!=null&&teams.indexOf(String(id))>=0;
   item.classList.toggle("hl",hl);
   item.classList.toggle("dim",id!=null&&!hl);});
}
function renderPools(sel,keep){
 var pp=poulesPuisPoules();
 if(!pp)poolPhaseVue=1;
 var ctx=poolCtx();
 var lettres=poolLettres(ctx.pools);
 var aTS=ctx.phase===1&&typeof ORG_TS!=="undefined"&&
  ORG_TS&&ORG_TS.length>0;
 var onglets=(aTS?["TS"]:[]).concat(lettres);
 if(onglets.indexOf(sel)<0)sel=lettres[0]||(aTS?"TS":"A");
 currentPool=sel;
 if(!keep){poolSelTeam=null;poolSelWinner=null;poolAutreOpen=null;
  poolChangerOpen=null;poolPisteOpen=null;poolScoreOpen=null;
  poolAbandonOpen=null;poolLancerOpen=null;}
 var screen=document.getElementById("screen-poules");
 if(screen)screen.setAttribute("data-pool",sel);
 var tabs=document.getElementById("poolTabs");
 if(tabs){
  tabs.innerHTML=(pp
   ?"<span class='poolphase' role='group' aria-label='Phase des poules'>"+
    [[1,"1re phase"],[2,"2e phase"]].map(function(ph){
     var on=poolPhaseVue===ph[0];
     return "<button type='button' class='poolphasebtn"+
      (on?" on":"")+"' data-pool-phase='"+ph[0]+
      "' aria-pressed='"+on+"'>"+ph[1]+"</button>";}).join("")+
    "</span>":"")+
   onglets.map(function(l){
   return "<button type='button' data-v='"+l+"' class='tab-"+
    l.toLowerCase()+(l===sel?" on":"")+"' aria-pressed='"+
    (l===sel)+"'>"+(l==="TS"?"Têtes de série":"Poule "+l)+
    "</button>";}).join("");
  tabs.hidden=!onglets.length&&!pp;}
 var zone=document.getElementById("poolZone");
 if(!TEAMS.length){
  zone.innerHTML="<p class='eq-vide'>Aucune équipe constituée dans ce "+
   "tournoi pour le moment.<br>Ajoutez les équipes dans "+
   "Équipes : les poules apparaîtront toutes seules.</p>";}
 else if(typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE&&
    BRACKET_STATE.format&&BRACKET_STATE.format.direct){
  zone.innerHTML="<p class='eq-vide'>Tableau final : pas de poules dans "+
   "ce tournoi.<br>Tout se joue dans Tableau final et "+
   "Planning.</p>";}
 else if(pp&&poolPhaseVue===2&&!POOL2_FAITE){
  var finie=phase1Terminee();
  zone.innerHTML="<section class='poolview phase2-vide'>"+
   "<div class='poolbanner'><div class='pb-main'>"+
   "<p class='pb-etat'><span class='pb-title'>2e phase</span></p>"+
   "<p class='pb-sub'>"+(finie
    ?"La 1re phase est terminée. Les nouvelles poules se constituent en serpentin selon le classement général"+
     (ORG_TS.length?", têtes de série en tête":"")+"."
    :"Les nouvelles poules se constituent quand toutes les poules de 1re phase sont terminées, en serpentin selon le classement général"+
     (ORG_TS.length?", têtes de série en tête":"")+".")+
   "</p></div>"+
   "<button type='button' class='pb-drawbtn' data-phase2-constituer"+
   (finie?"":" disabled")+">Constituer les poules de 2e phase</button>"+
   "</div></section>";}
 else zone.innerHTML=sel==="TS"?poolTSViewHTML()
  :lettres.indexOf(sel)>=0?poolCard(sel,ctx.phase)
  :"<p class='eq-vide'>Aucune poule constituée pour le moment.</p>";
 if(keep)applyPoolHighlight(poolSelTeam);
}
/* Réordonnancement visible : quand un lancement (ou un score entré
   hors de l'ordre par défaut) fait changer les matchs de place, les
   cartes glissent en ~500 ms vers leur nouvelle place au lieu de
   sauter d'un coup. Yann voit l'ordre se réajuster tout seul.
   Technique FLIP : positions avant, rendu, écart appliqué en
   transform, puis transition vers zéro. */
function refreshPoolFlip(){
 var zone=document.getElementById("poolZone");
 var avant={},cartes=zone?zone.querySelectorAll(".pmatch[data-pm-id]"):[];
 var reduit=window.matchMedia&&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(reduit||!cartes.length){refreshPool();return;}
 cartes.forEach(function(c){
  avant[c.getAttribute("data-pm-id")]=c.getBoundingClientRect().top;});
 refreshPool();
 var bougees=[];
 zone.querySelectorAll(".pmatch[data-pm-id]").forEach(function(c){
  var id=c.getAttribute("data-pm-id");
  if(avant[id]==null)return;
  var dy=avant[id]-c.getBoundingClientRect().top;
  if(Math.abs(dy)<3)return;
  c.style.transition="none";
  c.style.transform="translateY("+dy+"px)";
  c.classList.add("flip");
  bougees.push(c);});
 if(!bougees.length)return;
 /* Forcer le navigateur à prendre l'écart en compte, puis glisser */
 void zone.offsetHeight;
 requestAnimationFrame(function(){
  bougees.forEach(function(c){
   c.style.transition="transform .5s cubic-bezier(.22,.9,.28,1)";
   c.style.transform="";});
  setTimeout(function(){
   bougees.forEach(function(c){
    c.style.transition="";c.classList.remove("flip");});},560);});
}
function refreshPool(){
 renderPools(currentPool,true);
 /* Le Planning suit l'état réel des poules, à l'instant */
 if(typeof renderPlanning==="function")renderPlanning();
 /* Le Classement final se remplit au fur et à mesure */
 if(typeof renderClassementFinal==="function")
  renderClassementFinal();
 /* La Vue TV suit l'état réel, à l'instant */
 if(typeof renderTV==="function")renderTV();
}
renderPools("A");
/* Changer « Qualifiés par poule » dans Nouveau tournoi met le
   repère du classement à jour tout de suite : 2e en couleur
   claire seulement si les deux premiers sont qualifiés. */
document.getElementById("segQualifies").addEventListener("click",
 function(){refreshPool();});
/* Changer le nombre de pistes du tournoi recalcule tout de suite
   les pistes automatiques des matchs de poule ; les pistes
   choisies à la main restent. */
document.getElementById("segTerrains").addEventListener("click",
 function(){refreshPool();});
document.getElementById("poolZone").addEventListener("click",function(e){
 var ph2=e.target.closest("[data-pool-phase]");
 if(ph2){poolPhaseVue=+ph2.getAttribute("data-pool-phase");
  renderPools(currentPool);return;}
 var c2=e.target.closest("[data-phase2-constituer]");
 if(c2&&!c2.disabled){
  if(constituerPhase2()){
   renderPools("A");saveState();
   toast("Poules de 2e phase constituées en serpentin selon le classement général de la 1re phase. Sauvegardé à l'instant, Annuler peut défaire.",6200);}
  return;}
 var b=e.target.closest("[data-player]");if(!b)return;
 var parts=b.getAttribute("data-player").split("-");
 openPlayerModal(T(+parts[0]),+parts[1],b);});
document.getElementById("poolTabs").addEventListener("click",function(e){
 var ph=e.target.closest("[data-pool-phase]");
 if(ph){poolPhaseVue=+ph.getAttribute("data-pool-phase");
  renderPools(currentPool);return;}
 var b=e.target.closest("button[data-v]");if(!b)return;
 this.querySelectorAll("button").forEach(function(x){
  x.classList.remove("on");x.setAttribute("aria-pressed","false");});
 b.classList.add("on");b.setAttribute("aria-pressed","true");
 renderPools(b.getAttribute("data-v"));});
/* Survol d'une équipe du classement : aperçu de ses matchs en
   valeur. Clic : sélection gardée, les autres matchs atténués.
   Nouveau clic sur la même équipe : désélection. */
(function(){
 var zone=document.getElementById("poolZone");
 function rowOf(e){return e.target.closest("tr[data-pool-team]");}
 var hoverSuppress=null;
 zone.addEventListener("mouseover",function(e){
  if(!window.matchMedia("(hover:hover)").matches)return;
  var row=rowOf(e);if(!row)return;
  var id=row.getAttribute("data-pool-team");
  if(id===hoverSuppress)return;
  applyPoolHighlight(id);});
 zone.addEventListener("mouseout",function(e){
  var row=rowOf(e);if(!row)return;
  var next=e.relatedTarget&&e.relatedTarget.closest
   ?e.relatedTarget.closest("tr[data-pool-team]"):null;
  if(next===row)return;
  hoverSuppress=null;
  if(next)return;
  applyPoolHighlight(poolSelTeam);});
 zone.addEventListener("click",function(e){
  var row=rowOf(e);if(!row)return;
  var id=row.getAttribute("data-pool-team");
  poolSelTeam=poolSelTeam===id?null:id;
  /* Après désélection, le survol ne rallume pas la mise en valeur
     tant que la souris reste sur la ligne. */
  hoverSuppress=poolSelTeam?null:id;
  applyPoolHighlight(poolSelTeam);});
 zone.addEventListener("keydown",function(e){
  if(e.target.closest("[data-team-note]"))return;
  if(e.key!=="Enter"&&e.key!==" ")return;
  var row=rowOf(e);if(!row)return;
  e.preventDefault();
  var id=row.getAttribute("data-pool-team");
  poolSelTeam=poolSelTeam===id?null:id;
  applyPoolHighlight(poolSelTeam);});
})();

/* Actions sur les matchs de la poule : ordre, lancement, balles,
   score en 2 clics. Chaque action sauvegarde à l'instant et peut
   être annulée avec le bouton Annuler en haut de la page. */
(function(){
 var zone=document.getElementById("poolZone");
 function slotOf(letter,id){
  return resolvePool(letter,poolCtx().pools,poolCtx().state).filter(function(s){
   return s.id===id;})[0];}
 /* Lancement ou score entré hors de l'ordre par défaut : le
    match glisse à la place du prochain match à lancer et se
    renumérote, son match complémentaire (l'autre match de la
    même rotation, équipes disjointes) passe juste après lui,
    les autres décalent en gardant leur ordre. Ex. lancer M6
    en premier : il devient M1 et l'ancien M5 devient M2.
    Lancer M2 en premier : il devient M1, l'ancien M1 devient
    M2. L'effet visuel est le glissement FLIP de refreshPoolFlip. */
 function reordonnerApresChoix(letter,id){
  var st=poolCtx().state[letter],etats={};
  resolvePool(letter,poolCtx().pools,poolCtx().state).forEach(function(x){etats[x.id]=x.etat;});
  var cible=st.ordre.findIndex(function(x){
   return etats[x]!=="termine"&&etats[x]!=="encours";});
  if(cible<0)return;
  var from=st.ordre.indexOf(id);
  if(from>cible){
   st.ordre.splice(from,1);st.ordre.splice(cible,0,id);}
  var comp={o1:"o2",o2:"o1",c1:"c2",c2:"c1",q:"r",r:"q"}[id];
  if(!comp){
   /* Poule de 3 ou 5 : complémentaire = autre match prêt dont
      les équipes ne jouent pas le match choisi. */
   var slotsR=resolvePool(letter,poolCtx().pools,poolCtx().state);
   var choisi=slotsR.filter(function(x){return x.id===id;})[0];
   var autre=choisi?slotsR.filter(function(x){
    return x.id!==id&&x.a&&x.b&&
     [x.a,x.b].indexOf(choisi.a)<0&&
     [x.a,x.b].indexOf(choisi.b)<0&&
     etats[x.id]!=="termine"&&etats[x.id]!=="encours";})[0]:null;
   comp=autre?autre.id:null;}
  if(comp&&etats[comp]!=="termine"&&etats[comp]!=="encours"){
   var fromComp=st.ordre.indexOf(comp),place=cible+1;
   if(fromComp!==place){
    st.ordre.splice(fromComp,1);
    st.ordre.splice(place,0,comp);}}}
 function appliquerScore(letter,s,winnerId,scoreGagnant,wo,abandon){
  var m=poolCtx().state[letter].m[s.id];
  /* Score entré : les équipes écrites sont figées telles quelles */
  m.a=s.a;m.b=s.b;
  if(s.etat==="pret")reordonnerApresChoix(letter,s.id);
  var correction=s.etat==="termine";
  m.etat="termine";m.winner=winnerId;m.wo=!!wo;m.abandon=!!abandon;
  if(!correction)m.finiA=Date.now();
  var ancienFormat=m.format;
  if(poolFormatChoix&&poolFormatChoix.letter===letter&&
     poolFormatChoix.matchId===s.id&&
     matchFormatValide(poolFormatChoix.code))
   m.format=poolFormatChoix.code;
  if(!matchFormatValide(m.format))
   m.format=matchFormatDefaut(null);
  var formatChange=ancienFormat!==m.format?m.format:null;
  poolFormatChoix=null;poolFormatOpen=null;
  m.score=wo?"WO":(winnerId===s.a?scoreGagnant
   :parseScore(scoreGagnant).map(function(x){
     return x[1]+"-"+x[0];}).join(" "));
  if(m.lanceA&&!correction){
   var ecoule=(Date.now()-m.lanceA)/1000;
   var echD=echauffementSecondes();m.duree=Math.round(ecoule>echD?ecoule-echD:ecoule);}
  poolSelWinner=null;poolAutreOpen=null;poolAbandonOpen=null;
  poolScoreOpen=null;poolLancerOpen=null;poolSaisie=null;
  refreshPoolFlip();saveState();
  var slots=resolvePool(letter,poolCtx().pools,poolCtx().state);
  var prets=slots.filter(function(x){return x.etat==="pret";});
  var prochain=prets[0];
  toast("Score enregistré et sauvegardé à l'instant : "+
   teamPlain(winnerId)+" gagne "+
   (wo?"par WO, compté "+poolWoScoreGagnant(m.format)+
    " au classement"
    :abandon?"par abandon, score "+scoreGagnant+" au moment de l'arrêt"
    :scoreGagnant)+
   (formatChange?". Format changé en "+formatChange:"")+
". Classement recalculé.",5200);}
 zone.addEventListener("click",function(e){
  var btn=e.target.closest("[data-pm-action]");
  if(!btn||btn.disabled)return;
  var letter=currentPool,action=btn.getAttribute("data-pm-action");
  var st=poolCtx().state[letter];
  if(action==="reset"){
   confirmerAction({
    titre:"Recommencer la poule "+letter+" à zéro ?",
    texte:"Tous les scores, chronomètres, pistes et balles de "+
     "cette poule repartent à zéro. Annuler en haut pourra défaire.",
    oui:"Oui, recommencer la poule",non:"Non, garder la poule",
    onOui:function(){
   poolCtx().state[letter]=poolDefaultState()[letter];
   poolSelWinner=null;poolAutreOpen=null;poolChangerOpen=null;poolPisteOpen=null;poolScoreOpen=null;poolAbandonOpen=null;poolLancerOpen=null;
   poolScoreOpen=null;poolAbandonOpen=null;poolLancerOpen=null;
   refreshPool();saveState();
   toast("Poule "+letter+" recommencée à zéro : les matchs "+
    "sont de nouveau dans l'ordre, prêts à lancer. Annuler, "+
    "en haut, revient en arrière.",5200);}});
   return;}
  if(action==="changer"){
   poolChangerOpen=poolChangerOpen===letter?null:letter;
   poolPisteOpen=null;
   refreshPool();return;}
  if(action==="choix-paires"){
   var choix=POOL_PAIRES[+btn.getAttribute("data-choix")];
   if(!choix)return;
   var commence=Object.keys(st.m).some(function(k){
    return st.m[k].etat==="encours"||st.m[k].etat==="termine";});
   if(commence){
    poolCtx().state[letter]=poolDefaultState()[letter];
    poolCtx().state[letter].paires=poolPairesCopie(choix);}
   else{
    st.paires=poolPairesCopie(choix);
    st.ordre=["o1","o2","c1","c2","q","r"];}
   poolSelWinner=null;poolAutreOpen=null;poolChangerOpen=null;poolPisteOpen=null;poolScoreOpen=null;poolAbandonOpen=null;poolLancerOpen=null;
   poolScoreOpen=null;poolAbandonOpen=null;poolLancerOpen=null;
   refreshPool();saveState();
   toast("M1 : équipes "+(choix[0][0]+1)+" et "+(choix[0][1]+1)+
    ", M2 : équipes "+(choix[1][0]+1)+" et "+(choix[1][1]+1)+
    ". M3, M4, M5 et M6 suivent tout seuls. Sauvegardé à "+
    "l'instant.",5200);
   return;}
  var id=btn.getAttribute("data-match");
  var s=slotOf(letter,id);if(!s)return;
  if(action==="piste"){
   poolPisteOpen=poolPisteOpen===letter+"-"+id?null:letter+"-"+id;
   poolChangerOpen=null;
   refreshPool();return;}
  if(action==="choix-piste"){
   var np=+btn.getAttribute("data-piste");
   if(np>=1&&np!==s.piste){
    var occupant=poolPistesOccupees()[np];
    var memeMatch=occupant&&occupant.letter===letter&&
     occupant.slot.id===id;
    if(occupant&&!memeMatch){
     /* Échange : le match occupant prend l'ancienne piste.
        Impossible si cette ancienne piste est déjà occupée
        par un troisième match en cours, ou match terminé. */
     var ancienne=s.piste;
     var tiers=poolPistesOccupees()[ancienne];
     if(occupant.letter!==letter&&occupant.letter.length>1){
     toast("Échange impossible : la piste "+np+
      " est occupée par "+occupant.label+
      ". Choisissez une piste libre.");return;}
    if(s.etat==="termine"||(tiers&&
        !(tiers.letter===letter&&tiers.slot.id===id))){
      toast("Échange impossible : la piste "+ancienne+
       " est déjà occupée par un match en cours. "+
       "Choisissez une piste libre.");return;}
     poolCtx().state[occupant.letter].m[occupant.slot.id].piste=ancienne;
     st.m[id].piste=np;
     poolPisteOpen=null;
     refreshPool();saveState();
     toast("Pistes échangées : M"+s.num+" poule "+letter+
      " passe piste "+np+", M"+occupant.slot.num+" poule "+
      occupant.letter+" passe piste "+ancienne+
      ". Sauvegardé à l'instant.",5200);
     return;}}
   st.m[id].piste=np>=1?np:null;
   poolPisteOpen=null;
   var apres=slotOf(letter,id);
   refreshPool();saveState();
   toast("M"+apres.num+" : piste "+apres.piste+
    (np>=1?" choisie à la main, elle restera même si l'ordre "+
     "des matchs s'ajuste":" automatique")+
    ". Sauvegardé à l'instant.");
   return;}
  if(action==="reset-match"){
   if(s.etat!=="encours"&&s.etat!=="termine")return;
   demanderResetMatch("Poule "+letter+" · M"+s.num,function(){
    reinitialiserMatchPoule(letter,id,poolPhaseVue);});
   return;}
  if(action==="format-open"){
   poolFormatOpen=poolFormatOpen===letter+"-"+id?null:letter+"-"+id;
   poolScoreOpen=letter+"-"+id;
   refreshPool();return;}
  if(action==="format-choix"){
   var codeChoisi=btn.getAttribute("data-format");
   if(!matchFormatValide(codeChoisi))return;
   poolFormatChoix={letter:letter,matchId:id,code:codeChoisi};
   poolFormatOpen=null;poolSaisie=null;
   poolAutreOpen=null;poolAbandonOpen=null;poolAbandonSel=null;
   /* Saisie dans le nouveau format : set par set pour A/B/C,
      vainqueur puis score pour D/E/F (vainqueur actuel gardé). */
   poolSelWinner=!saisieMultiSets(codeChoisi)&&s.winner
    ?{letter:letter,matchId:id,teamId:s.winner}:null;
   poolScoreOpen=letter+"-"+id;
   refreshPool();return;}
  if(action==="score-open"){
   if(poolScoreOpen===letter+"-"+id){
    poolScoreOpen=null;poolSelWinner=null;poolSaisie=null;
    poolFormatChoix=null;poolFormatOpen=null;
    poolAutreOpen=null;poolAbandonOpen=null;}
   else{
    poolScoreOpen=letter+"-"+id;poolLancerOpen=null;poolPisteOpen=null;
    poolSaisie=null;
    if(s.etat==="termine"&&s.winner)
     poolSelWinner={letter:letter,matchId:id,teamId:s.winner};}
   refreshPool();return;}
  if(action==="winner"){
   var teamId=+btn.getAttribute("data-team");
   /* Clic sur une équipe du match, format multi-sets : c'est
      l'équipe qui a gagné le set 1, la saisie set par set
      s'ouvre directement sur le score du set. En mode WO /
      Abandon / Autre, le clic choisit le vainqueur du match. */
   if(saisieMultiSets(poolFormatSaisie(letter,id,matchFormatEffectif(s.format,null)))&&
      !(poolSaisie&&poolSaisie.letter===letter&&
        poolSaisie.matchId===id&&poolSaisie.special)){
    poolSaisie={letter:letter,matchId:id,sa:saisieNeuve(),
     special:null};
    poolSaisie.sa.choix=teamId===s.a?0:1;
    poolSelWinner=null;
    poolScoreOpen=letter+"-"+id;poolLancerOpen=null;
    poolAutreOpen=null;poolAbandonOpen=null;
    refreshPool();return;}
   poolSelWinner=(poolSelWinner&&poolSelWinner.letter===letter&&
    poolSelWinner.matchId===id&&poolSelWinner.teamId===teamId)
    ?null:{letter:letter,matchId:id,teamId:teamId};
   poolScoreOpen=letter+"-"+id;poolLancerOpen=null;
   poolAutreOpen=poolSaisie&&poolSaisie.special==="autre"
    ?letter+"-"+id:null;
   poolAbandonOpen=poolSaisie&&poolSaisie.special==="abandon"
    ?letter+"-"+id:null;
   poolAbandonSel=null;
   refreshPool();return;}
  if(action==="set-team"||action==="set-score"||
     action==="set-reset"||action==="saisie-special"||
     action==="saisie-retour"){
   var ps=poolSaisiePour(letter,id);
   if(action==="set-team"){
    var cote=+btn.getAttribute("data-cote");
    ps.sa.choix=ps.sa.choix===cote?null:cote;}
   else if(action==="set-score"){
    if(ps.sa.choix==null)return;
    ps.sa.sets.push({cote:ps.sa.choix,
     score:btn.getAttribute("data-score")});
    ps.sa.choix=null;
    if(saisieTerminee(ps.sa)){
     var res=saisieResultat(ps.sa);
     appliquerScore(letter,s,res.cote?s.b:s.a,res.score,false);
     return;}}
   else if(action==="set-reset")ps.sa=saisieNeuve();
   else if(action==="saisie-special"){
    ps.special=btn.getAttribute("data-special");
    poolSelWinner=null;poolAbandonSel=null;
    poolAbandonOpen=ps.special==="abandon"?letter+"-"+id:null;
    poolAutreOpen=ps.special==="autre"?letter+"-"+id:null;}
   else{
    ps.special=null;poolSelWinner=null;
    poolAutreOpen=null;poolAbandonOpen=null;}
   poolScoreOpen=letter+"-"+id;
   refreshPool();return;}
  if(action==="autre"){
   poolAutreOpen=poolAutreOpen===letter+"-"+id?null:letter+"-"+id;
   poolAbandonOpen=null;
   refreshPool();return;}
  if(action==="abandon"){
   poolAbandonOpen=poolAbandonOpen===letter+"-"+id?null:letter+"-"+id;
   poolAutreOpen=null;poolAbandonSel=null;
   refreshPool();return;}
  if(action==="abandon-num"){
   if(!poolAbandonSel)poolAbandonSel={w:null,l:null};
   poolAbandonSel[btn.getAttribute("data-cote")]=
    +btn.getAttribute("data-val");
   refreshPool();return;}
  if(action==="valider-abandon"){
   if(!poolSelWinner||poolSelWinner.matchId!==id)return;
   if(!poolAbandonSel||poolAbandonSel.w==null||
      poolAbandonSel.l==null){
    toast("Touchez le score au moment de l'abandon, "+
     "vainqueur à gauche.");return;}
   appliquerScore(letter,s,poolSelWinner.teamId,
    poolAbandonSel.w+"-"+poolAbandonSel.l,false,true);
   poolAbandonSel=null;
   return;}
  if(action==="score"||action==="wo"){
   if(!poolSelWinner||poolSelWinner.matchId!==id)return;
   appliquerScore(letter,s,poolSelWinner.teamId,
    btn.getAttribute("data-score"),action==="wo");
   return;}
  if(action==="valider-autre"){
   if(!poolSelWinner||poolSelWinner.matchId!==id)return;
   var sets=[],gw=0,gl=0;
   for(var i=1;i<=3;i++){
    var iw=document.getElementById("pm-autre-w"+i),
        il=document.getElementById("pm-autre-l"+i);
    if(!iw||!il||iw.value===""||il.value==="")continue;
    var w=+iw.value,l=+il.value;
    if(isNaN(w)||isNaN(l)||w===l){
     toast("Score incomplet : chaque set joué doit avoir un "+
      "gagnant. Vérifiez les jeux entrés.");return;}
    sets.push(w+"-"+l);if(w>l)gw++;else gl++;}
   var requis=["D1","D2","E","F"].indexOf(
    poolFormatSaisie(letter,id,matchFormatEffectif(s.format,null)))>=0?1:2;
   if(!sets.length||gw<requis||gl>=gw){
    toast("Ce score ne donne pas la victoire à "+
     teamPlain(poolSelWinner.teamId)+
     ". Touchez d'abord la bonne équipe gagnante, ou corrigez "+
     "les jeux.");return;}
   appliquerScore(letter,s,poolSelWinner.teamId,sets.join(" "),false);
   return;}
  if(action==="balles"){
   st.m[id].balles=!st.m[id].balles;
   refreshPool();
   if(typeof renderIndemnites==="function")renderIndemnites();
   saveState();
   toast("M"+s.num+" : balles neuves "+
    (st.m[id].balles?"données ✓":"remises à donner")+
    ". Sauvegardé à l'instant.");
   return;}
  if(action==="lancer"){
   if(s.etat!=="pret")return;
   poolLancerOpen=poolLancerOpen===letter+"-"+id?null:letter+"-"+id;
   poolLancerFormat=matchFormatDefaut(null);
   poolScoreOpen=null;poolPisteOpen=null;
   refreshPool();return;}
  if(action==="lancer-piste"){
   if(s.etat!=="pret")return;
   var pisteChoisie=+btn.getAttribute("data-piste");
   var dejaL=typeof planJoueDeja==="function"
    ?planJoueDeja(["t"+s.a,"t"+s.b],
      (poolPhaseVue===2?"poule2-":"poule-")+letter+"-"+id):null;
   if(dejaL){
    toast("Impossible de lancer : "+dejaL.equipe.plain+
     " joue déjà « "+dejaL.match.label+" ». Attendez la fin "+
     "de ce match.",5200);
    refreshPool();return;}
   var occupantL=poolPistesOccupees()[pisteChoisie];
   if(occupantL){
    toast("Impossible de lancer sur la piste "+pisteChoisie+
     " : elle est occupée par M"+occupantL.slot.num+" poule "+
     occupantL.letter+". Choisissez une piste libre.",5200);
    refreshPool();return;}
   demanderPresenceAvantLancement([s.a,s.b],
    "M"+s.num+" poule "+letter,function(){
   st.m[id].piste=pisteChoisie;
   st.m[id].format=matchFormatValide(poolLancerFormat)
    ?poolLancerFormat:matchFormatDefaut(null);
   /* Équipes figées telles qu'écrites, puis glissement visuel
      à la place du prochain match à lancer, complémentaire
      juste après, tout se renumérote. */
   st.m[id].a=s.a;st.m[id].b=s.b;
   reordonnerApresChoix(letter,id);
   st.m[id].etat="encours";st.m[id].lanceA=Date.now();
   st.m[id].finiA=null;
   poolLancerOpen=null;
   var lance=slotOf(letter,id);
   var suivantL=resolvePool(letter,poolCtx().pools,poolCtx().state).filter(function(x){
    return x.etat==="pret";})[0];
   refreshPoolFlip();saveState();
   toast("M"+lance.num+" lancé sur la piste "+lance.piste+
    ", format "+st.m[id].format+
    (echauffementSecondes()?" : échauffement "+(echauffementSecondes()/60)+" minutes en décompte, puis le ":" : le ")+
    "chronomètre du match monte tout seul."+
    " Sauvegardé à l'instant.",5200);
   });
   return;}
  if(action==="corriger"){
   poolScoreOpen=letter+"-"+id;poolSaisie=null;
   if(s.winner)
    poolSelWinner={letter:letter,matchId:id,teamId:s.winner};
   poolAutreOpen=null;poolAbandonOpen=null;
   refreshPool();
   toast("Score de M"+s.num+" rouvert : touchez la bonne équipe "+
    "gagnante, puis le bon score. Rien n'est effacé avant.",5200);
   return;}
 });
 zone.addEventListener("change",function(e){
  var sel=e.target.closest("[data-pm-format]");
  if(sel)poolLancerFormat=sel.value;});
 /* Chronomètres : échauffement en décompte, puis match qui monte */
 setInterval(function(){
  document.querySelectorAll("[data-pm-timer]").forEach(function(el){
   var t=poolTimerState(+el.getAttribute("data-pm-timer"));
   /* Garder la classe de la carte (bm-timer, plan-timer) :
      sans elle, le chrono du tableau perdait son style fin
      au bout d'une seconde et la bande s'épaississait. */
   var extra=el.classList.contains("bm-timer")?" bm-timer"
    :el.classList.contains("plan-timer")?" plan-timer":"";
   el.className="pm-timer"+extra+" "+t.phase;
   var lab=el.querySelector("[data-pm-tlab]"),
       val=el.querySelector("[data-pm-tval]");
   if(lab)lab.textContent=t.lab;
   if(val)val.textContent=t.val;});
 },1000);
})();


/* ================= Tableau final en arbre =================
   Tableau principal et Matchs de classement, en arbre :
   différentiel de colonnes très léger, barres de titre des
   cartes à peine plus foncées, traits d'arbre nets alignés
   sur le centre des cartes, 1/4 n°1 à n°4, 1/2, Finale, TS
   en badge bleu nuit bien apparent, Prénom NOM en entier.
   Aucun choix de taille : le tableau est construit tout seul
   automatiquement selon le format du tournoi mis en place
   dans Nouveau tournoi (équipes, têtes de série, poules,
   qualifiés par poule, meilleurs seconds, tableau final).
   Lancer sur une piste libre seulement (piste occupée
   grisée, impossible à choisir), format du match
   pré-sélectionné par défaut et modifiable avant le
   lancement, score en 2 clics dans le sens du vainqueur, WO
   en très gros avec le score compté en tout petit dessous,
   abandon en chiffres cliquables. Le vainqueur avance tout
   seul, le perdant part en matchs de classement.
   Sauvegardé à l'instant, annulable avec Annuler, comme
   les poules. */
/* Format du tournoi sélectionné, d'où le tableau est construit.
   Démonstration : 20 équipes, 4 têtes de série directement en
   quarts, 4 poules de 4, le 1er de chaque poule qualifié,
   donc un tableau de 8. */
var BRACKET_FORMAT_DEMO={cat:"P250",equipes:20,tetes:4,
 poules:"4x4",qualifies:1,meilleurs:0,direct:false,
 classementPoules:false};
function bracketFormatNormalise(f){
 f=f||{};
 var equipes=+f.equipes||20;
 var tetes=+f.tetes;
 if(!(tetes>=0))tetes=4;
 return{cat:OPT_CAT.indexOf(f.cat)>=0?f.cat:"P250",
  equipes:equipes,tetes:Math.min(tetes,equipes),
  poules:typeof f.poules==="string"&&f.poules?f.poules:"4x4",
  qualifies:+f.qualifies===2?2:1,
  meilleurs:[0,1,2,4].indexOf(+f.meilleurs)>=0?+f.meilleurs:0,
  meilleursMode:["goal","match","tirage"].indexOf(f.meilleursMode)>=0
   ?f.meilleursMode:"goal",
  meilleursFormat:["stb","set4","set6","set9"]
   .indexOf(f.meilleursFormat)>=0?f.meilleursFormat:"stb",
  direct:!!f.direct||f.grandeFormule==="direct",
  grandeFormule:["poules-tableau","poules-poules","direct"].indexOf(f.grandeFormule)>=0?f.grandeFormule:(f.direct?"direct":"poules-tableau"),
  /* Classement des poules : Non par défaut, Oui seulement
     si Yann l'a choisi dans Nouveau tournoi. */
  classementPoules:f.classementPoules===true};}
/* Taille du tableau, calculée, jamais choisie : tableau
   direct = toutes les équipes ; poules = les têtes de série,
   qui entrent directement dans le tableau, plus les qualifiés
   des poules et les meilleurs seconds. */

/* Départage des meilleurs seconds, choix du juge-arbitre :
   au goal-average, match de barrage entre les deuxièmes
   (format au choix), ou tirage au sort. Le barrage se joue
   avant le tableau final, bloc en haut de la page Tableau. */
function departageTexte(mode,format){
 if(mode==="match")return "Départage des meilleurs seconds : "+
  "match entre les deuxièmes, "+
  ({stb:"super tie-break",set4:"set de 4 jeux",
    set6:"set de 6 jeux",set9:"set de 9 jeux"}[format]||
   "super tie-break")+", avant le tableau";
 if(mode==="tirage")return "Départage des meilleurs seconds : "+
  "tirage au sort";
 return "Départage des meilleurs seconds : au goal-average";}
function meilleursSecondsCandidats(f){
 return poolLettres().map(function(l){
  var st=poolStandings(l)[1];
  return st?{lettre:l,id:st.id,pts:st.pts,sets:st.sets,
   jeux:st.jeux}:null;}).filter(Boolean)
  .sort(function(a,b){
   return b.pts-a.pts||b.sets-a.sets||b.jeux-a.jeux;});}
function barrageRounds(candidats,places){
 /* Appariements semés au goal-average : 1er contre dernier.
    On joue jusqu'à ce qu'il reste le nombre de places ;
    l'exempt éventuel est le mieux classé restant. */
 var rounds=[],restants=candidats.slice(),r=0;
 while(restants.length>places&&r<6){
  r++;
  var matchs=[],suivants=[];
  var aJouer=restants.slice();
  if(aJouer.length%2===1&&aJouer.length-1>=places*1){
   suivants.push(aJouer.shift());}
  for(var i=0;i<aJouer.length/2;i++){
   matchs.push({id:"r"+r+"m"+(i+1),
    a:aJouer[i],b:aJouer[aJouer.length-1-i]});}
  rounds.push({numero:r,matchs:matchs,exempts:suivants.slice()});
  var vainqueurs=matchs.map(function(m){
   var par=(BRACKET_STATE.parTaille||{})[BRACKET_STATE.taille]||{};
   var stB=par["bar-"+m.id]||{};
   var w=stB.etat==="termine"?stB.winner:null;
   if(w==="t"+m.a.id)return m.a;
   if(w==="t"+m.b.id)return m.b;
   var wl=(BRACKET_STATE.barrage||{})[m.id];
   return wl===m.a.id?m.a:wl===m.b.id?m.b:null;});
  if(vainqueurs.indexOf(null)>=0)break;
  restants=suivants.concat(vainqueurs)
   .sort(function(x,y){
    return candidats.indexOf(x)-candidats.indexOf(y);});}
 return{rounds:rounds,restants:restants};}
/* Seconds réellement qualifiés : goal-average = les premiers
   au goal-average ; tirage = les tirés au sort ; match = les
   vainqueurs du barrage terminé. Barrage pas terminé : aucun
   qualifié inventé, le tableau attend. */
function meilleursSecondsQualifies(f){
 f=bracketFormatNormalise(f||BRACKET_STATE.format);
 if(!f.meilleurs||f.direct||f.grandeFormule==="poules-poules")
  return[];
 var candidats=meilleursSecondsCandidats(f);
 var places=Math.min(f.meilleurs,candidats.length);
 if(f.meilleursMode==="tirage"){
  var tires=BRACKET_STATE.meilleursTirage||[];
  return candidats.filter(function(c){
   return tires.indexOf(c.id)>=0;}).slice(0,places);}
 if(f.meilleursMode==="match"){
  var res=barrageRounds(candidats,places);
  return res.restants.length===places?res.restants:[];}
 return candidats.slice(0,places);}
function barrageFormatCode(f){
 return{stb:"E",set4:"F",set6:"S6",set9:"D2"}
  [f.meilleursFormat]||"E";}
function barrageHTML(){
 var f=bracketFormatNormalise(BRACKET_STATE.format);
 if(f.direct||!f.meilleurs||f.grandeFormule==="poules-poules")
  return"";
 var candidats=meilleursSecondsCandidats(f);
 if(!candidats.length)return"";
 var places=Math.min(f.meilleurs,candidats.length);
 function ligne(c,qualifie,extra){
  var t=T(c.id);
  return "<div class='bar-ligne"+(qualifie?" qual":"")+"'>"+
   "<span class='bar-poule'>2e poule "+c.lettre+"</span>"+
   "<span class='bar-noms'><span"+nomClicAttrs(c.id,0,t.p1)+">"+
   fmtNomPoule(t.p1)+"</span> / <span"+
   nomClicAttrs(c.id,1,t.p2)+">"+fmtNomPoule(t.p2)+
   "</span></span>"+
   "<span class='bar-stats'>"+c.pts+" pts · sets "+
   (c.sets>0?"+":"")+c.sets+" · jeux "+
   (c.jeux>0?"+":"")+c.jeux+"</span>"+
   (qualifie?"<span class='bar-badge'>✓ Qualifié</span>":"")+
   (extra||"")+"</div>";}
 var titre,corps="";
 if(f.meilleursMode==="goal"){
  titre="Meilleurs seconds — au goal-average";
  corps=candidats.map(function(c,i){
   return ligne(c,i<places);}).join("");}
 else if(f.meilleursMode==="tirage"){
  titre="Meilleurs seconds — tirage au sort";
  var tires=BRACKET_STATE.meilleursTirage||[];
  corps=candidats.map(function(c){
   return ligne(c,tires.indexOf(c.id)>=0);}).join("")+
   "<button type='button' class='bar-btn' data-barrage-tirage>"+
   (tires.length?"Refaire le tirage au sort"
    :"Lancer le tirage au sort")+" ("+places+" place"+
   (places>1?"s":"")+")</button>";}
 else{
  titre="Matchs des meilleurs seconds — à jouer avant le tableau";
  var dataBar=bracketResolve(BRACKET_STATE.taille);
  var defsBar=dataBar.defs.barrage||[];
  var poolFinies=poolLettres().length>0&&poolLettres().every(
   function(l){var sl=resolvePool(l);
    return sl.length>0&&sl.every(function(x){
     return x.etat==="termine";});});
  corps="<p class='bar-format'>Format : "+
   ({stb:"super tie-break",set4:"set de 4 jeux",
     set6:"set de 6 jeux",set9:"set de 9 jeux"}
    [f.meilleursFormat]||"super tie-break")+
   (poolFinies?" · Lancer, piste, échauffement, chrono et score, comme un match du tableau."
    :" · Les équipes se figent quand toutes les poules sont terminées.")+
   "</p>"+
   (defsBar.length
    ?"<div class='bar-cartes'>"+defsBar.map(function(d){
      return bracketCardHTML(dataBar.resolu[d.id]);}).join("")+"</div>"
    :"<p class='bar-format'>Aucun barrage à jouer : les places sont déjà prises.</p>");}
 return "<section class='bar-bloc'><h3>"+titre+"</h3>"+corps+
  "</section>";}
document.addEventListener("click",function(e){
 var bt=e.target.closest("[data-barrage-tirage]");
 if(bt){
  var f=bracketFormatNormalise(BRACKET_STATE.format);
  var candidats=meilleursSecondsCandidats(f);
  var places=Math.min(f.meilleurs,candidats.length);
  var melange=candidats.slice();
  for(var i=melange.length-1;i>0;i--){
   var j=Math.floor(Math.random()*(i+1));
   var tmp=melange[i];melange[i]=melange[j];melange[j]=tmp;}
  BRACKET_STATE.meilleursTirage=
   melange.slice(0,places).map(function(c){return c.id;});
  renderBracket();saveState();
  toast("Tirage au sort des meilleurs seconds fait et sauvegardé.");
  return;}
 var bm=e.target.closest("[data-barrage-match]");
 if(bm){
  if(!BRACKET_STATE.barrage)BRACKET_STATE.barrage={};
  BRACKET_STATE.barrage[bm.getAttribute("data-barrage-match")]=
   +bm.getAttribute("data-barrage-vainqueur");
  renderBracket();saveState();return;}
 var br=e.target.closest("[data-barrage-reset]");
 if(br&&BRACKET_STATE.barrage){
  delete BRACKET_STATE.barrage[br.getAttribute("data-barrage-reset")];
  renderBracket();saveState();}});
function bracketTailleDepuisFormat(f){
 f=bracketFormatNormalise(f);
 if(f.direct)return f.equipes;
 return f.tetes+nbPoules(f.poules)*f.qualifies+f.meilleurs;}
function bracketFormatCreation(){
 return bracketFormatNormalise({
  cat:segValue("segCat"),equipes:+segValue("segEquipes"),
  tetes:+segValue("segTetes"),poules:segValue("segPoules"),
  qualifies:+segValue("segQualifies"),
  meilleurs:+segValue("segMeilleurs"),
  meilleursMode:segValue("segDepartage"),
  meilleursFormat:segValue("segDepartageFormat"),
  direct:segValue("segGrandeFormule")==="direct",grandeFormule:segValue("segGrandeFormule"),
  classementPoules:segValue("segClassement")==="oui"});}
function bracketFormatTournoi(t){
 if(t&&!t.equipes){
  var demo=bracketFormatNormalise({cat:"P250",equipes:20,tetes:4,poules:"4x4",qualifies:1,meilleurs:0,direct:false,classementPoules:false});
  if(OPT_CAT.indexOf(t.cat)>=0)demo.cat=t.cat;
  if(t.qualifies)demo.qualifies=+t.qualifies===2?2:1;
  demo.classementPoules=t.matchsClassement==="oui";
  return demo;}
 if(t&&t.equipes)return bracketFormatNormalise({
  cat:t.cat,equipes:+t.equipes,tetes:+t.tetes,
  poules:t.poules,qualifies:+t.qualifies,
  meilleurs:+t.meilleursSeconds,
  meilleursMode:t.meilleursMode,
  meilleursFormat:t.meilleursFormat,
  direct:t.format==="Tableau final direct"||t.format==="Tableau direct"||!t.poules,grandeFormule:t.grandeFormule,
  classementPoules:t.matchsClassement==="oui"});
 return bracketFormatNormalise({cat:"P250",equipes:20,tetes:4,poules:"4x4",qualifies:1,meilleurs:0,direct:false,classementPoules:false});}
function bracketSyncFormat(f){
 BRACKET_STATE.format=bracketFormatNormalise(f);
 BRACKET_STATE.taille=
  bracketTailleDepuisFormat(BRACKET_STATE.format);
 if(typeof bmClose==="function")bmClose();
 renderBracket();}
function bracketSyncDepuisCreation(){
 bracketSyncFormat(bracketFormatCreation());}
function bracketFormatDemo(){
 var f=BRACKET_STATE.format||BRACKET_FORMAT_DEMO;
 return !f.direct&&f.equipes===20&&f.tetes===4&&
  f.poules==="4x4"&&f.qualifies===1&&!f.meilleurs;}
function bracketDefaultState(){
 /* Départ à vide : aucun quart déjà terminé. */
 return{taille:8,vue:"principal",tirageAnimation:"vase",
  format:bracketFormatNormalise(BRACKET_FORMAT_DEMO),
  placements:{},parTaille:{}};}
var BRACKET_STATE=bracketDefaultState();
var BRACKET_DEFAULT_JSON=JSON.stringify(BRACKET_STATE);
var bmOpen=null;
/* Nombre de têtes de série du tableau final, guide de la
   compétition padel FFT 2027, chapitre I, « Constitution des
   tableaux » : la moitié des places du tour auquel la paire
   la mieux classée est admise (demi-finales : 2, quarts de
   finale : 4, huitièmes : 8…), au maximum la moitié de
   l'effectif du tableau. Toutes les paires sont ordonnées
   de 1 à N par poids et placées selon cet ordre : TS1 en bas
   du tableau, TS2 en haut, les suivantes par chapeaux
   (3-4, puis 5 à 8, puis 9 à 16…). Ce nombre ne dépend donc
   pas du choix « Nombre de têtes de série » de Nouveau
   tournoi, qui dit seulement combien d'équipes sont
   exemptées des poules : en tableau final, même avec
   « 0 · Aucune », les meilleures équipes au poids sont les
   têtes de série du tableau et sont placées comme telles.
   Tableau final de 24 par vagues : les 4 meilleures entrent
   en quarts de finale, donc 4 têtes de série. */
function bracketNbTS(B,direct){
 if(B<4)return Math.floor(B/2);
 if(direct&&B===24)return 4;
 var S=1;while(S<B)S*=2;
 if(B===S)return B/2;
 return Math.min(Math.floor(B/2),S/4);}
/* Ordre des têtes de série dans l'arbre : TS2 en haut,
   TS1 en bas, TS3 et TS4 dans les moitiés opposées. */
function bracketFavoris(n){
 if(n<=2)return[2,1].slice(0,n);
 var prev=bracketFavoris(n/2),out=[];
 prev.forEach(function(x){
  if(x===1)out.push(n,1);
  else out.push(x,n+1-x);});
 return out;}
function bracketEntrant(B,seed){
 var f=BRACKET_STATE.format||BRACKET_FORMAT_DEMO;
 var nbTS=bracketNbTS(B,f.direct);
 /* Équipes réelles du tournoi ouvert : têtes de série = les
    premières au poids ; qualifiés = le classement réel des
    poules (1ers, puis 2es si qualifiés, puis meilleurs
    seconds) ; tableau final = l'ordre au poids. */
 if(TEAMS.length){
  var teamId=null,badge="";
  if(f.direct){
   if(seed<=TEAMS.length){teamId=seed;
    badge=seed<=nbTS?"TS"+seed:"n°"+seed;}
  }else if(seed<=f.tetes){
   teamId=seed;badge="TS"+seed;
  }else{
   var lettres=Object.keys(POOLS).filter(function(l){
    return POOLS[l]&&POOLS[l].length;});
   var idx=seed-f.tetes-1;
   var nbQual=lettres.length*(f.qualifies||1);
   if(idx<nbQual&&lettres.length){
    var place=Math.floor(idx/lettres.length);
    var lettre=lettres[idx%lettres.length];
    var st=poolStandings(lettre)[place];
    if(st){teamId=st.id;
     badge=(place+1)+(place===0?"er":"e")+" "+lettre;}
   }else if(f.meilleurs&&idx-nbQual<f.meilleurs){
    var cand=meilleursSecondsQualifies(f);
    var c=cand[idx-nbQual];
    if(c){teamId=c.id;badge="2e "+c.lettre;}
    else badge="2e barrage";
   }else if(seed>B){
    /* Places des équipes de poule non qualifiées (grille des
       places) : par rang dans la poule, puis lettre. Les
       meilleurs seconds qualifiés sont retirés de la liste. */
    var idsMeilleurs=f.meilleurs
     ?meilleursSecondsQualifies(f)
       .map(function(c){return c.id;}):[];
    var elim=[];
    lettres.forEach(function(l){
     poolStandings(l).slice(f.qualifies||1).forEach(
      function(st2,i){
       if(idsMeilleurs.indexOf(st2.id)<0)
        elim.push({id:st2.id,lettre:l,
         rang:(f.qualifies||1)+i+1});});});
    elim.sort(function(a,b){
     return a.rang-b.rang||a.lettre.localeCompare(b.lettre);});
    var e=elim[seed-B-1];
    if(e){teamId=e.id;
     badge=e.rang+(e.rang===1?"er":"e")+" "+e.lettre;}
   }
  }
  if(teamId){
   var t=T(teamId);
   return{key:"t"+seed,teamId:teamId,seed:seed,
    ts:seed<=nbTS||seed<=f.tetes,badge:badge,
    lignes:[fmtNomPoule(t.p1),fmtNomPoule(t.p2)],
    plain:teamPlain(teamId)};}
 }
 /* Aucune équipe réelle à cette place pour le moment :
    attente honnête, jamais d'équipe inventée. */
 var ts=seed<=nbTS;
 return{key:"e"+B+"-"+seed,teamId:null,seed:seed,ts:ts,
  badge:ts?"TS"+seed:(f.direct?"n°"+seed:"Q"+seed),
  lignes:["À venir",
   ts?"Tête de série":f.direct?"":"Qualifiée des poules"],
  plain:"À venir"};}
var BRACKET_ROUNDS={
 sz:{col:"Seizièmes de finale",sing:"Seizième de finale",short:"1/16"},
 h:{col:"Huitièmes de finale",sing:"Huitième de finale",short:"1/8"},
 q:{col:"Quarts",sing:"Quart de finale",short:"1/4"},
 d:{col:"Demi-finales",sing:"Demi-finale",short:"1/2"},
 f:{col:"Finale",sing:"Finale",short:"Finale"},
 pre:{col:"Tour préliminaire",sing:"Tour préliminaire",short:"Prélim."}};
function bracketVagues24(B){
 return B===24&&typeof BRACKET_STATE!=="undefined"&&
  BRACKET_STATE&&BRACKET_STATE.format&&
  BRACKET_STATE.format.direct===true;}
function bracketDefs(B){
 var defs=[],principal=[],classement=[],grille=[];
 function srcEntrant(seed){return{type:"entrant",seed:seed,
  label:bracketEntrant(B,seed).plain};}
 if(bracketVagues24(B)){
  /* Tableau final 24 équipes par vagues, la formule de Yann :
     1er tour, les 8 dernières équipes (n°17 à 24) ;
     les vainqueurs rencontrent les n°13 à 16 au 2e tour,
     puis les n°9 à 12 au 3e, puis les n°5 à 8 au 4e ;
     les 4 meilleures (n°1 à 4) entrent en quart de finale.
     À chaque tour, les perdants jouent leurs matchs de
     classement : places 21-24, 17-20, 13-16, 9-12, 5-8, 3-4.
     Chemins équilibrés : le n°1 et le n°2 ne peuvent se
     rencontrer qu'en finale. */
  /* Quarts de haut en bas : TS2 en haut, TS1 en bas,
     TS3 et TS4 dans les moitiés opposées (guide FFT 2027).
     Chaque chemin garde ses entrées par vagues équilibrées :
     5 à 8 au 4e tour, 9 à 12 au 3e, 13 à 16 au 2e, dans des
     quarts tous différents. */
  var chemins=[
   {quart:2,entrent:[7,10,15],tour1:[18,23]},
   {quart:3,entrent:[6,11,14],tour1:[19,22]},
   {quart:4,entrent:[5,12,13],tour1:[20,21]},
   {quart:1,entrent:[8,9,16],tour1:[17,24]}];
  var titres=["1er tour","2e tour","3e tour","4e tour","Quarts",
   "Demi-finales","Finale"];
  function srcM(type,def){return{type:type,match:def.id,
   label:(type==="winner"?"Vainqueur ":"Perdant ")+
    def.shortLabel};}
  var prev=null;
  for(var tour=1;tour<=4;tour++){
   var roundDefs=[];
   chemins.forEach(function(ch,i){
    var def={id:"v"+tour+"_"+(i+1),vue:"principal",
     round:"v"+tour,col:tour-1,order:i+1,
     label:titres[tour-1]+" n°"+(i+1),
     shortLabel:titres[tour-1]+" n°"+(i+1),
     colTitle:titres[tour-1],finale:false};
    if(tour===1){
     def.a=srcEntrant(ch.tour1[0]);
     def.b=srcEntrant(ch.tour1[1]);}
    else{
     def.a=srcEntrant(ch.entrent[4-tour]);
     def.b=srcM("winner",prev[i]);}
    roundDefs.push(def);principal.push(def);});
   prev=roundDefs;}
  var quarts=[];
  chemins.forEach(function(ch,i){
   var def={id:"q"+(i+1),vue:"principal",round:"q",col:4,
    order:i+1,label:"Quart de finale n°"+(i+1),
    shortLabel:"1/4 n°"+(i+1),colTitle:"Quarts",finale:false,
    a:srcEntrant(ch.quart),b:srcM("winner",prev[i])};
   quarts.push(def);principal.push(def);});
  var demis=[1,2].map(function(i){
   var def={id:"d"+i,vue:"principal",round:"d",col:5,order:i,
    label:"Demi-finale n°"+i,shortLabel:"1/2 n°"+i,
    colTitle:"Demi-finales",finale:false,
    a:srcM("winner",quarts[2*i-2]),
    b:srcM("winner",quarts[2*i-1])};
   principal.push(def);return def;});
  principal.push({id:"f1",vue:"principal",round:"f",col:6,
   order:1,label:"Finale",shortLabel:"Finale",
   colTitle:"Finale",finale:true,
   a:srcM("winner",demis[0]),b:srcM("winner",demis[1])});
  /* Classement à chaque tour : arbre complet des perdants. */
  var compteur=0;
  function genC(sources,place,col){
   var n=sources.length;
   if(n<2)return;
   if(n===2){
    compteur++;
    classement.push({id:"c"+compteur,vue:"classement",
     round:null,col:col,order:compteur,
     colTitle:"Places "+place+" et "+(place+1),
     label:"Places "+place+" et "+(place+1),
     shortLabel:"Places "+place+"-"+(place+1),
     a:sources[0],b:sources[1]});return;}
   var vainqueurs=[],perdants=[];
   for(var i=0;i+1<n;i+=2){
    compteur++;
    var def={id:"c"+compteur,vue:"classement",round:null,
     col:col,order:compteur,
     colTitle:"Classement "+place+" à "+(place+n-1),
     label:"Classement places "+place+" à "+(place+n-1)+
      " n°"+(i/2+1),
     shortLabel:"Classement "+place+"-"+(place+n-1)+
      " n°"+(i/2+1),
     placesRange:[place,place+n-1],
     a:sources[i],b:sources[i+1]};
    classement.push(def);
    vainqueurs.push(srcM("winner",def));
    perdants.push(srcM("loser",def));}
   genC(vainqueurs,place,col+1);
   genC(perdants,place+Math.ceil(n/2),col+1);}
  [[0,21],[1,17],[2,13],[3,9],[4,5],[5,3]].forEach(function(x){
   var tourDefs=principal.filter(function(d){
    return d.col===x[0];});
   genC(tourDefs.map(function(d){
    return srcM("loser",d);}),x[1],x[0]*2);});
  /* Placement manuel : même règle que le tableau classique. */
  var placements=BRACKET_STATE.placements
   ?BRACKET_STATE.placements[B]:null;
  if(Array.isArray(placements)){
   var emplacements=[];
   principal.forEach(function(d){
    ["a","b"].forEach(function(cote){
     if(d[cote]&&d[cote].type==="entrant")
      emplacements.push([d,cote]);});});
   var origine=emplacements.map(function(x){
    return x[0][x[1]].seed;});
   if(placements.length===emplacements.length&&
      placements.slice().sort(function(a,b){return a-b;})
       .join(",")===origine.slice()
       .sort(function(a,b){return a-b;}).join(","))
    emplacements.forEach(function(x,i){
     x[0][x[1]].seed=placements[i];
     x[0][x[1]].label=
      bracketEntrant(B,placements[i]).plain;});}
  return{principal:principal,classement:classement,grille:[],
   barrage:[],tous:principal.concat(classement)};}
 function srcMatch(type,def){return{type:type,match:def.id,
  label:(type==="winner"?"Vainqueur ":"Perdant ")+
   (def.shortLabel||def.label)};}
 /* --- Tableau principal, construit selon la taille calculée.
    Taille en puissance de 2 : premier tour complet. Sinon,
    tour préliminaire pour les moins bien classés, les mieux
    classés entrent au tour suivant, puis quarts, demies,
    finale selon le nombre de matchs. --- */
 var S=1;while(S<B)S*=2;
 var preliminaire=B<S&&B!==24;
 var pairesToutes=null,prelimParPaire={};
 if(preliminaire)
  pairesToutes=bracketFavoris(S/2).map(function(fav){
   return[fav,S+1-fav];});
 var rounds=[];
 if(B===24)rounds=[["pre",8],["h",8],["q",4],["d",2],["f",1]];
 else{
  if(preliminaire)rounds.push(["pre",B-S/2]);
  var compte=preliminaire?S/4:S/2;
  var cleParCompte={16:"sz",8:"h",4:"q",2:"d",1:"f"};
  while(compte>=1){
   rounds.push([cleParCompte[compte],compte]);compte/=2;}}
 var prevRound=null;
 rounds.forEach(function(rd,col){
  var key=rd[0],count=rd[1],meta=BRACKET_ROUNDS[key],roundDefs=[];
  for(var i=1;i<=count;i++){
   var def={id:key+i,vue:"principal",round:key,col:col,order:i,
    label:count>1?meta.sing+" n°"+i:meta.sing,
    shortLabel:count>1?meta.short+" n°"+i:meta.short,
    colTitle:meta.col,finale:key==="f"};
   if(B===8&&key==="q"&&tirageQuartsPossible()){
    /* Quarts réels : TS2 en haut, TS1 en bas, TS3/TS4 dans
       les moitiés opposées, adversaires 5 à 8 en face.
       Avant le tirage validé : placement fixe du guide. */
    var fQ=bracketFormatNormalise(BRACKET_STATE.format);
    var paires=(tiragePairesValides(BRACKET_STATE.tirage)
     ||(fQ.direct?[[2,7],[3,6],[4,5],[1,8]]
       :[[2,8],[4,6],[3,7],[1,5]]))[i-1];
    def.a=srcEntrant(paires[0]);def.b=srcEntrant(paires[1]);}
   else if(B===24&&key==="pre"){
    var favPre=bracketFavoris(8)[i-1],pos=17-favPre;
    def.a=srcEntrant(pos);def.b=srcEntrant(33-pos);}
   else if(B===24&&key==="h"){
    var favH=bracketFavoris(8)[i-1];
    def.a=srcEntrant(favH);
    def.b=srcMatch("winner",prevRound[i-1]);}
   else if(preliminaire&&col===0){
    var pairesPre=pairesToutes.filter(function(pr){
     return pr[0]<=B&&pr[1]<=B;});
    var pairePre=pairesPre[i-1];
    def.a=srcEntrant(pairePre[0]);def.b=srcEntrant(pairePre[1]);
    prelimParPaire[pairesToutes.indexOf(pairePre)]=def;}
   else if(preliminaire&&col===1){
    /* Chaque match reçoit les deux paires du tour préliminaire
       qui le nourrissent : vainqueur du préliminaire, ou équipe
       exemptée qui entre directement à ce tour. */
    var sources=[pairesToutes[2*i-2],pairesToutes[2*i-1]]
     .map(function(pr,idx){
      var prelim=prelimParPaire[2*i-2+idx];
      if(prelim)return srcMatch("winner",prelim);
      return srcEntrant(pr[0]<=B?pr[0]:pr[1]);});
    def.a=sources[0];def.b=sources[1];}
   else if(col===0){
    var fav=bracketFavoris(count)[i-1];
    def.a=srcEntrant(fav);def.b=srcEntrant(B+1-fav);}
   else{
    def.a=srcMatch("winner",prevRound[2*i-2]);
    def.b=srcMatch("winner",prevRound[2*i-1]);}
   roundDefs.push(def);principal.push(def);}
  prevRound=roundDefs;});
 /* --- Matchs de classement en arbre : les perdants du
    premier tour du tableau principal jouent leur classement
    en arbre, jusqu'à la dernière place. Nombre impair de
    perdants : la dernière équipe est exemptée du premier
    tour de classement et rejoint les vainqueurs. --- */
 var premierTour=principal.filter(function(d){return d.col===0;});
 var placeDepart=B-premierTour.length+1;
 var compteurC=0;
 function genClassement(sources,place,col,prefixe){
  var n=sources.length;
  if(n<2)return;
  if(n===2){
   compteurC++;
   classement.push({id:(prefixe||"c")+compteurC,vue:"classement",round:null,
    col:col,order:compteurC,
    label:"Places "+place+" et "+(place+1),
    shortLabel:"Places "+place+"-"+(place+1),
    a:sources[0],b:sources[1]});return;}
  var vainqueurs=[],perdants=[];
  for(var i=0;i+1<n;i+=2){
   compteurC++;
   var tour=n===4?"Demi-finale classement"
    :n===8?"Quart de finale classement"
    :n>8?"Huitième classement":"Match de classement";
   var tourCourt=n===4?"1/2 classement"
    :n===8?"1/4 classement"
    :n>8?"1/8 classement":"Classement";
   var def={id:(prefixe||"c")+compteurC,vue:"classement",round:null,col:col,
    order:compteurC,
    label:tour+" n°"+(i/2+1),
    shortLabel:tourCourt+" n°"+(i/2+1),
    placesRange:[place,place+n-1],
    a:sources[i],b:sources[i+1]};
   classement.push(def);
   vainqueurs.push(srcMatch("winner",def));
   perdants.push(srcMatch("loser",def));}
  if(n%2)vainqueurs.push(sources[n-1]);
  genClassement(vainqueurs,place,col+1,prefixe);
  genClassement(perdants,place+Math.ceil(n/2),col+1,prefixe);}
 genClassement(premierTour.map(function(d){
  return srcMatch("loser",d);}),placeDepart,0);
 if(B===8&&bracketFormatDemo()){
  /* Places 3 et 4, dans la dernière colonne de l'arbre */
  var demis=principal.filter(function(d){return d.col===1;});
  var maxCol=Math.max.apply(null,classement.map(function(d){
   return d.col;}));
  classement.push({id:"c34",vue:"classement",round:null,
   col:maxCol,order:0,
   label:"Places 3 et 4",shortLabel:"Places 3-4",
   a:srcMatch("loser",demis[0]),b:srcMatch("loser",demis[1])});}
 /* --- Autres places, en grille sous l'arbre --- */
 /* Places 9 à 20 : ce sont les équipes de poule. Elles ne
    jouent un classement que si « Matchs de classement des
    poules » vaut Oui ; par défaut, Non, rien n'est généré,
    ni au tableau ni au Planning. Le classement des perdants
    du tableau final, lui, reste toujours. */
 /* Classement des poules (Oui seulement), tous formats :
    un match par paire d'équipes de poule non qualifiées,
    rangées par rang dans la poule puis lettre (voir
    bracketEntrant), pour une place exacte chacune :
    Places B+1/B+2, B+3/B+4, jusqu'à la dernière. Un arbre
    complet demanderait deux matchs de plus par équipe avant
    l'entrée des qualifiés : intenable au Planning. Nombre
    impair : la dernière équipe est exemptée, sa place est
    connue sans match inventé. Ces matchs se jouent après
    les poules (et le barrage), avant l'entrée des qualifiés
    dans le tableau. */
 var fGrille=BRACKET_STATE.format||{};
 if(fGrille.classementPoules&&!fGrille.direct&&
    fGrille.grandeFormule!=="poules-poules"&&
    (fGrille.equipes||0)>B){
  var compteurP=0;
  for(var sp=B+1;sp+1<=(fGrille.equipes||0);sp+=2){
   compteurP++;
   classement.push({id:"cp"+compteurP,vue:"classement",
    round:null,col:0,order:100+compteurP,
    label:"Places "+sp+" et "+(sp+1),
    shortLabel:"Places "+sp+"-"+(sp+1),
    a:srcEntrant(sp),b:srcEntrant(sp+1)});}}
 if(!(B===8&&bracketFormatDemo())){
  rounds.forEach(function(rd,col){
   if(col===0||rd[0]==="f")return;
   var count=rd[1],tour=principal.filter(function(d){
    return d.col===col;});
   for(var i=0;i<count;i+=2){
    var place=count+1+i;
    grille.push({id:"g"+place,vue:"grille",round:null,col:0,
     order:place,
     label:"Places "+place+" et "+(place+1),
     shortLabel:"Places "+place+"-"+(place+1),
     a:srcMatch("loser",tour[i]),b:srcMatch("loser",tour[i+1])});}});}
 /* Barrage des meilleurs seconds en matchs réels : mêmes
    cartes que le tableau (Lancer, piste libre, échauffement,
    chrono, score, WO, abandon, balles, Réinitialiser), avant
    le tableau, au Planning aussi. */
 var barrageDefs=[];
 var fBar=bracketFormatNormalise(fGrille);
 if(fBar.meilleurs&&!fBar.direct&&
    fBar.grandeFormule!=="poules-poules"&&TEAMS.length){
  var candBar=meilleursSecondsCandidats(fBar);
  var placesBar=Math.min(fBar.meilleurs,candBar.length);
  if(fBar.meilleursMode==="match"&&candBar.length>placesBar){
   var resBar=barrageRounds(candBar,placesBar);
   var defParBarId={};
   resBar.rounds.forEach(function(rd){
    rd.matchs.forEach(function(m,mi){
     function srcBar(c){
      return c&&c.lettre
       ?{type:"second",lettre:c.lettre,
         label:"2e poule "+c.lettre}
       :{type:"winner",match:"bar-"+c.matchId,
         label:"Vainqueur barrage"};}
     var defBar={id:"bar-"+m.id,vue:"barrage",round:null,
      col:rd.numero-1,order:mi+1,
      label:"Barrage meilleurs seconds"+
       (resBar.rounds.length>1?" · tour "+rd.numero:"")+
       (rd.matchs.length>1?" n°"+(mi+1):""),
      shortLabel:"Barrage"+(rd.matchs.length>1?" n°"+(mi+1):""),
      colTitle:"Barrage",finale:false,
      a:srcBar(m.a),b:srcBar(m.b)};
     barrageDefs.push(defBar);defParBarId[m.id]=defBar;});});
   /* Tours suivants : les vainqueurs réels alimentent la suite
      dès qu'ils sont connus (barrageRounds ne construit le
      tour suivant qu'après les scores du tour précédent). */
  }}
 /* Placement manuel des équipes, choisi par Yann dans le
    tableau : la liste des équipes qualifiées dans l'ordre des
    emplacements du premier tour. Appliqué seulement si c'est
    exactement le même ensemble d'équipes, juste échangées de
    place — jamais une équipe en plus ou en moins. */
 var placementsManuels=typeof BRACKET_STATE!=="undefined"&&
  BRACKET_STATE&&BRACKET_STATE.placements
  ?BRACKET_STATE.placements[B]:null;
 if(Array.isArray(placementsManuels)){
  var emplacementsDefs=[];
  principal.forEach(function(d){
   ["a","b"].forEach(function(cote){
    if(d[cote]&&d[cote].type==="entrant")
     emplacementsDefs.push([d,cote]);});});
  var grainesOrigine=emplacementsDefs.map(function(p){
   return p[0][p[1]].seed;});
  var memeEnsemble=placementsManuels.length===
   emplacementsDefs.length&&
   placementsManuels.slice().sort(function(x,y){return x-y;})
    .join(",")===grainesOrigine.slice()
    .sort(function(x,y){return x-y;}).join(",");
  if(memeEnsemble)
   emplacementsDefs.forEach(function(p,i){
    p[0][p[1]].seed=placementsManuels[i];
    p[0][p[1]].label=
     bracketEntrant(B,placementsManuels[i]).plain;});}
 defs=principal.concat(classement).concat(grille)
  .concat(barrageDefs);
 return{principal:principal,classement:classement,grille:grille,
  barrage:barrageDefs,tous:defs};}
function bracketStateMatch(B,id){
 var par=BRACKET_STATE.parTaille[B]||{};
 return par[id]||{};}
function bracketResolve(B){
 var defs=bracketDefs(B),parId={},resolu={};
 defs.tous.forEach(function(d){parId[d.id]=d;});
 function identite(src){
  if(!src)return null;
  if(src.type==="entrant")return bracketEntrant(B,src.seed);
  if(src.type==="second"){
   var st2=poolStandings(src.lettre)[1];
   if(!st2)return null;
   var t2=T(st2.id);
   return{key:"t"+st2.id,teamId:st2.id,seed:null,ts:false,
    badge:"2e "+src.lettre,
    lignes:[fmtNomPoule(t2.p1),fmtNomPoule(t2.p2)],
    plain:teamPlain(st2.id)};}
  var r=resoudre(parId[src.match]);
  if(!r||r.etat!=="termine")return null;
  return src.type==="winner"?r.winner:r.loser;}
 function resoudre(def){
  if(resolu[def.id])return resolu[def.id];
  var st=bracketStateMatch(B,def.id);
  var r={def:def,st:st,a:identite(def.a),b:identite(def.b),
   etat:"attente",winner:null,loser:null};
  resolu[def.id]=r;
  if(st.etat==="termine"&&r.a&&r.b&&st.winner){
   r.winner=st.winner===r.a.key?r.a
    :st.winner===r.b.key?r.b:null;
   if(r.winner){
    r.etat="termine";
    r.loser=r.winner===r.a?r.b:r.a;}}
  if(r.etat!=="termine"){
   if(st.etat==="encours"&&r.a&&r.b)r.etat="encours";
   else r.etat=r.a&&r.b?"pret":"attente";}
  r.verrouille=defs.tous.some(function(d){
   return [d.a,d.b].some(function(src){
    return src&&(src.type==="winner"||src.type==="loser")&&
     src.match===def.id&&
     ["encours","termine"].indexOf(
      bracketStateMatch(B,d.id).etat)>=0;});});
  return r;}
 defs.tous.forEach(resoudre);
 return{defs:defs,resolu:resolu};}
function bracketPistesOccupees(){
 var occ={},B=BRACKET_STATE.taille;
 bracketDefs(B).tous.forEach(function(d){
  var st=bracketStateMatch(B,d.id);
  if(st.etat==="encours"&&st.piste)
   occ[st.piste]={letter:"Tableau",slot:{id:d.id,num:d.shortLabel},
    label:d.label};});
 return occ;}
function bracketBallHTML(r){
 var donnees=!!r.st.balles;
 return "<button type='button' class='bm-balles pm-balles"+
  (donnees?" donnees":"")+"' data-bm-action='balles' data-match='"+
  r.def.id+"' aria-pressed='"+donnees+"' aria-label='"+
  r.def.label+" : balles neuves "+(donnees?"données":"à donner")+
  "' title='Balles neuves : "+(donnees?"données":"à donner")+
  " — touchez pour changer'><span class='balldot' aria-hidden='true'>"+
  "<svg viewBox='0 0 24 24' focusable='false'>"+
  "<circle class='ballbody' cx='12' cy='12' r='10'></circle>"+
  "<g clip-path='url(#ballClip)'>"+
  "<circle class='ballfelt' cx='12' cy='12' r='10'></circle>"+
  "<path class='ballseamshadow' d='M5 4.8 C9 7.7 9 16.3 5 19.2'></path>"+
  "<path class='ballseamshadow' d='M19 4.8 C15 7.7 15 16.3 19 19.2'></path>"+
  "<path class='ballseam' d='M4.8 4.6 C8.8 7.5 8.8 16.5 4.8 19.4'></path>"+
  "<path class='ballseam' d='M19.2 4.6 C15.2 7.5 15.2 16.5 19.2 19.4'></path>"+
  "<ellipse class='ballhi' cx='8.6' cy='7.4' rx='5.2' ry='3.6'"+
  " transform='rotate(-24 8.6 7.4)'></ellipse></g>"+
  "</svg></span></button>";}
function bracketRowHTML(r,cote){
 var eq=cote==="a"?r.a:r.b,src=cote==="a"?r.def.a:r.def.b;
 if(!eq)
  return "<div class='bm-row attente'>"+
   "<span class='bm-trophee vide' aria-hidden='true'></span>"+
   "<span class='bm-team'>"+
   "<span class='bm-badge attente'>?</span>"+
   "<span class='bm-names'><span>"+src.label+"</span></span>"+
   "</span></div>";
 var gagne=r.etat==="termine"&&r.winner&&r.winner.key===eq.key;
 var perdu=r.etat==="termine"&&!gagne;
 /* Coupe par équipe (demande Yann 18/12) : match en cours,
    chaque équipe a sa coupe ; toucher la coupe du vainqueur
    ouvre directement le choix du score, vainqueur déjà
    coché. Plus de bouton Score sur la carte. Terminé : la
    coupe dorée entourée du vainqueur, comme validé. */
 var coupe=r.etat==="encours"
  ?"<button type='button' class='bm-trophee bm-coupe'"+
   " data-bm-action='coupe' data-match='"+r.def.id+
   "' data-team='"+eq.key+"' data-cote='"+cote+
   "' title='"+eq.plain+" a gagné : touchez la coupe, puis le score'"+
   " aria-label='"+eq.plain+" a gagné : touchez la coupe, puis le score'>🏆</button>"
  :"<span class='bm-trophee"+(gagne?"":" vide")+"' aria-hidden='true'>"+(gagne?"🏆":"")+"</span>";
 var noms="<span class='bm-badge"+(eq.ts?" ts":"")+"'>"+eq.badge+
  "</span><span class='bm-names'>"+
  eq.lignes.map(function(l,i){
   return "<span"+(eq.teamId
    ?nomClicAttrs(eq.teamId,i,l)
    :(i===1?" class='bm-prov'":""))+">"+
    (eq.teamId&&typeof convPointHTML==="function"
     ?convPointHTML(eq.teamId+"-"+i,true,true):"")+
    l+"</span>";}).join("")+"</span>";
 /* Clic sur une équipe : au premier tour, match pas encore
    lancé, la fenêtre d'échange avec une autre équipe
    qualifiée. Match en cours, ou équipe venue d'un match
    précédent : la saisie du score, comme avant. Match
    terminé : équipe figée, le clic l'explique. */
 var emplacementLibre=r.etat==="pret"&&
  r.def.vue==="principal"&&src&&src.type==="entrant";
 var team=emplacementLibre
  ?"<button type='button' class='bm-team' data-bm-action='team'"+
   " data-match='"+r.def.id+"' data-team='"+eq.key+
   "' data-cote='"+cote+"' aria-label='"+r.def.label+" : "+
   eq.plain+". Touchez pour échanger cette équipe avec une "+
   "autre équipe qualifiée'>"+noms+"</button>"
  :(r.etat==="pret"||r.etat==="encours")
  ?"<button type='button' class='bm-team' data-bm-action='team'"+
   " data-match='"+r.def.id+"' data-team='"+eq.key+
   "' data-cote='"+cote+"' aria-label='"+r.def.label+
   " : cliquez si "+eq.plain+
   " a gagné'>"+noms+"</button>"
  :r.etat==="termine"
  ?"<button type='button' class='bm-team'"+
   " data-bm-action='team-figee' data-match='"+r.def.id+
   "' data-cote='"+cote+"' aria-label='"+r.def.label+" : "+
   eq.plain+", match terminé, équipe figée'>"+noms+"</button>"
  :"<span class='bm-team'>"+noms+"</span>";
 var score="";
 if(r.etat==="termine"){
  var attrs=" data-bm-action='score-open' data-match='"+r.def.id+"'"+
   (r.verrouille
    ?" disabled title='Score verrouillé : la suite du tableau "+
     "est déjà lancée'"
    :" title='Touchez le score pour le modifier'");
  if(r.st.wo){
   var woScore=poolWoScoreGagnant(
    matchFormatEffectif(r.st.format,r.def));
   score=gagne
    ?"<button type='button' class='bm-score'"+attrs+
     " aria-label='WO, forfait, compté "+woScore+
     " au classement"+(r.verrouille?"":", touchez pour modifier")+
     "'><span class='bm-wo'><span class='bm-wo-gros'>WO</span>"+
     "<span class='bm-wo-petit'>"+woScore+
     "</span></span></button>"
    :"<span class='bm-score' aria-hidden='true'>"+
     "<span class='bm-tiret'>—</span></span>";}
  else{
   var idx=cote==="a"?0:1;
   var boxes=parseScore(r.st.score).map(function(x){
    return "<span class='bm-box"+(x[idx]>x[1-idx]?" win":"")+"'>"+
     x[idx]+"</span>";}).join("");
   score="<button type='button' class='bm-score'"+attrs+
    " aria-label='Score : "+r.st.score+
    (r.st.abandon?", abandon":"")+
    (r.verrouille?"":", touchez pour modifier")+"'>"+boxes+
    "</button>";}}
 return "<div class='bm-row"+(gagne?" gagnante":perdu?" perdante":"")+
  "'>"+coupe+team+score+"</div>";}
function bracketCardHTML(r){
 /* Carte fine, noms dominants (demande Yann 18/12) : une
    seule bande du haut, petite et sur une ligne — n° du
    match, format, piste, chrono, balle. Lancer / Score en
    petit bouton à droite des noms, Réinitialiser en icône
    dessous. Chaque état ne montre que ce qui sert : à
    lancer = piste + balle + Lancer ; en cours = piste +
    chrono + balle + Score ; en attente = rien d'autre ;
    terminé = les scores, coupe entourée, comme validé. */
 var etatTxt=r.etat==="termine"?"Terminé":"En attente";
 var etat=(r.etat==="termine"||r.etat==="attente")
  ?"<span class='bm-etat "+r.etat+" bm-push'>"+etatTxt+"</span>":"";
 var meta="";
 if(r.etat==="pret"||r.etat==="encours"){
  var piste=r.st.piste;
  var pisteBtn="<button type='button' class='bm-piste"+
   (r.etat==="pret"?" bm-push":"")+"'"+
   " data-bm-action='piste' data-match='"+r.def.id+"'"+
   " aria-label='"+r.def.label+" : "+
   (piste?"piste "+piste+", touchez pour changer":"choisir la piste")+
   "'>"+(piste?"Piste "+piste:"Piste ?")+"</button>";
  if(r.etat==="encours"){
   /* Demande Yann 18/12 : le chronomètre à côté de la
      piste, sur la première ligne ; La balle passe à droite de la deuxième ligne pour
      laisser la place au chrono sur la première ligne.
      Pas de bouton Score : la coupe de chaque équipe,
      clic vainqueur puis score. */
   var t=poolTimerState(r.st.lanceA||Date.now());
   /* Version 50, demande Yann 18/12 : une seule ligne fine,
      Quart, format, piste, chronomètre et balle alignés au
      centre, même hauteur. Réinitialiser en toute petite
      icône en bout de ligne. */
   meta=pisteBtn+
    "<span class='pm-timer bm-timer "+t.phase+
    "' data-pm-timer='"+r.st.lanceA+"'><span class='pm-tdot'>"+
    "</span><span class='pm-tlab' data-pm-tlab>"+t.lab+
    "</span><span class='pm-tval' data-pm-tval>"+t.val+
    "</span></span>"+
    "<span class='bm-push'>"+bracketBallHTML(r)+"</span>"+
    "<button type='button' class='match-reset bm-reset-ico'"+
    " data-bm-action='reset-match' data-match='"+r.def.id+
    "' title='Réinitialiser'"+
    " aria-label='Réinitialiser "+r.def.label+
    " : arrêter le match et le remettre à lancer'>↺</button>";}
  else{
   /* Version 50, demande Yann 18/12 : le bouton « Lancer »
      disparaît, remplacé par une petite flèche ronde au
      bout de la bande. Match lancé, la flèche laisse la
      place à la flèche retour ↺ au même endroit ; score
      rentré, tout disparaît sauf le score. */
   meta=pisteBtn+bracketBallHTML(r)+
    "<button type='button' class='bm-lancer bm-lancer-fleche'"+
    " data-bm-action='lancer' data-match='"+r.def.id+
    "' title='Lancer' aria-label='Lancer : "+r.def.label+
    ", choisir le format du match et une piste libre'>▶</button>";}}
 var multiTab=saisieMultiSets(matchFormatEffectif(r.st.format,r.def));
 /* Version 50, demande Yann 18/12 : match terminé, tout
    disparaît sauf le score, comme sa capture — plus de
    piste, de chronomètre, de balle ni de durée sur la
    carte. Bande : n° du match et « Terminé » seulement. */
 var piedMulti="";
 if(r.etat==="termine")meta="<button type='button' class='match-reset bm-reset-ico'"+
  " data-bm-action='reset-match' data-match='"+r.def.id+
  "' title='Réinitialiser ce match'"+
  " aria-label='Réinitialiser "+r.def.label+
  " : effacer le score et remettre le match à lancer'>↺</button>";
 return "<article class='bm-card "+r.etat+(multiTab?" multi":"")+
  (r.def.finale?" finale":"")+"' data-bm-id='"+r.def.id+
  "' aria-label='"+r.def.label+"'>"+
  "<div class='bm-head'><span class='bm-label' title='"+
  r.def.label+"'>"+(r.def.round==="q"
   ?r.def.label.replace("Quart de finale","Quart")
   :(r.def.shortLabel||r.def.label))+
  "</span>"+(r.etat==="termine"?"":matchFormatBadgeHTML(r.st.format,r.def))+
  etat+meta+"</div>"+
  bracketRowHTML(r,"a")+bracketRowHTML(r,"b")+piedMulti+"</article>";}
function bracketColColor(i,total){
 /* Différentiel très léger : à peine plus foncé d'une colonne
    à l'autre, finale comprise. */
 var shades=["#f8fbfc","#f4f8fa","#f0f5f8","#ecf2f6","#e8eff4"];
 if(total<=1)return shades[1];
 return shades[Math.round(i*(shades.length-1)/(total-1))];}
function bracketTreeHTML(defs,resolu){
 var cols={};
 defs.forEach(function(d){
  if(!cols[d.col])cols[d.col]=[];
  cols[d.col].push(d);});
 var colNums=Object.keys(cols).map(Number).sort(function(a,b){
  return a-b;});
 var total=colNums.length;
 var html="<div class='bm-scroll'><div class='bm-tree'"+
  " style='grid-template-columns:repeat("+total+",312px);"+
  "min-width:"+(total*312+(total-1)*36)+"px'>"+
  "<svg class='bm-links' aria-hidden='true'></svg>";
 colNums.forEach(function(c,i){
  var liste=cols[c].slice().sort(function(a,b){
   return a.order-b.order;});
  var titre=liste[0].colTitle;
  if(!titre){
   var places=liste.map(function(d){
    if(d.placesRange)return d.placesRange;
    var m=d.label.match(/Places (\d+) et (\d+)/);
    return m?[+m[1],+m[2]]:null;}).filter(Boolean);
   if(places.length){
    var min=Math.min.apply(null,places.map(function(x){return x[0];})),
        max=Math.max.apply(null,places.map(function(x){return x[1];}));
    titre=(i===total-1?"Places ":"Classement ")+min+" à "+max;}
   else titre="Classement";}
  html+="<section class='bm-col"+(i===total-1&&total>1?" fonce":"")+
   "' style='background:"+bracketColColor(i,total)+
   "' aria-label='"+titre+"'>"+
   "<h4 class='bm-col-title'>"+titre+"</h4>"+
   "<div class='bm-col-cards'>"+
   liste.map(function(d){return bracketCardHTML(resolu[d.id]);})
    .join("")+"</div></section>";});
 return html+"</div></div>";}
/* Choix de l'animation du tirage : caché plié, on déplie
   seulement si Yann veut changer. */
var bmAnimOuvert=false;
function renderBracket(){
 var zone=document.getElementById("bracketZone");
 if(!zone)return;
 if(!TEAMS.length){
  zone.innerHTML="<p class='eq-vide'>Aucune équipe constituée "+
   "dans ce tournoi pour le moment.<br>Le "+
   libelleTableauTournoi(
    openTournoiKey?calTournoiByKey(openTournoiKey):null)
    .toLowerCase()+
   " apparaîtra dès que les équipes seront rangées.</p>";
  return;}
 if(poulesPuisPoules()){
  zone.innerHTML="<p class='eq-vide'>Poules puis poules : pas de "+
   "tableau final dans ce tournoi.<br>"+
   (POOL2_FAITE
    ?"La 2e phase est constituée : tout se joue dans Poules, 2e phase, et au Planning. Le classement final suit le rang en 2e phase."
    :"Quand la 1re phase est terminée, constituez les poules de 2e phase dans Poules.")+
   "</p>";
  if(typeof renderClassementFinal==="function")renderClassementFinal();
  if(typeof renderPlanning==="function")renderPlanning();
  return;}
 /* Taille recalculée du format à chaque affichage : aucun
    choix de taille n'existe dans le tableau. */
 BRACKET_STATE.taille=
  bracketTailleDepuisFormat(BRACKET_STATE.format);
 var B=BRACKET_STATE.taille,vue=BRACKET_STATE.vue;
 var data=bracketResolve(B);
 var finale=data.resolu.f1;
 var champion=finale&&finale.etat==="termine"&&finale.winner
  ?finale.winner:null;
 /* Tirage au sort : avant validation, une petite ligne
    pliable en haut du tableau — titre, bouton Lancer de
    taille classique, choix de l'animation caché plié
    (Le vase par défaut). Après validation, le cadre
    disparaît entièrement : le tableau seul. */
 var tirageValide=tirageQuartsPossible()
  ?tiragePairesValides(BRACKET_STATE.tirage):null;
 var html="";
 if(tirageQuartsPossible()&&!tirageValide){
  var parT=BRACKET_STATE.parTaille[8]||{};
  var matchsCommences=Object.keys(parT).some(function(id){
   return parT[id]&&(parT[id].etat==="encours"||
    parT[id].etat==="termine");});
  var animChoisie=tirageAnimationChoisie();
  html+="<div class='bm-drawbar bm-drawbar-slim'>"+
   "<div class='bm-drawbar-txt'>"+
   "<b>Tirage au sort des quarts de finale</b>"+
   "<span>"+(matchsCommences
    ?"Pas encore validé : les quarts ci-dessous sont "+
     "le placement en cours."
    :"TS1 et TS2 placées, TS3 et TS4 tirées dans les "+
     "moitiés opposées, puis les adversaires 5 à 8.")+
    "</span></div>"+
   "<button type='button' class='bm-animpli'"+
   " data-bm-action='tirage-animation-pli' aria-expanded='"+
   bmAnimOuvert+"' aria-label='Choisir l’animation du "+
   "tirage, actuellement "+
   (animChoisie==="sphere"?"La sphère":"Le vase")+"'>"+
   "Animation : "+(animChoisie==="sphere"?"La sphère":"Le vase")+
   " <span aria-hidden='true'>"+(bmAnimOuvert?"▴":"▾")+
   "</span></button>"+
   "<button type='button' class='bm-drawbtn'"+
   " data-bm-action='tirage' aria-label='Lancer le tirage au "+
   "sort des quarts de finale'>▶ Lancer le tirage au sort</button>"+
   (bmAnimOuvert
    ?"<div class='bm-animchoix' role='group' "+
     "aria-label='Choisir l’animation du tirage au sort'>"+
     [["vase","Animation 1 · Le vase"],
      ["sphere","Animation 2 · La sphère"]].map(function(a){
      var on=animChoisie===a[0];
      return "<button type='button' class='bm-animbtn"+
       (on?" on":"")+"' data-bm-action='tirage-animation' "+
       "data-animation='"+a[0]+"' aria-pressed='"+on+"'>"+
       a[1]+"</button>";}).join("")+
     "</div>"
    :"")+
   "</div>";}
 if(vue==="principal")html+=barrageHTML();
 html+="<div class='bm-toolbar'>"+
  "<div class='bm-tabs' role='group' aria-label='Tableau principal ou classement du tableau final'>"+
  [["principal","Tableau principal"],
   ["classement","Classement du tableau final"]].map(function(t){
   return "<button type='button' class='bm-tab"+
    (vue===t[0]?" on":"")+"' data-bm-action='vue' data-vue='"+t[0]+
    "' aria-pressed='"+(vue===t[0])+"'>"+t[1]+"</button>";}).join("")+
  "</div>"+
  "<button type='button' class='bm-reset'"+
  " data-bm-action='reset' aria-label='Recommencer le tableau "+
  "à zéro'>Recommencer</button></div>";
 /* Placement manuel : signalé tant qu'il diffère du tirage,
    règles cassées en toutes lettres, sans rien bloquer. */
 if(bracketPlacementManuel(B)){
  var alertesManuelles=bracketReglesTirage(B,
   bracketEmplacements(B).map(function(s){return s.seed;}));
  html+="<p class='bm-manuel-note'>Placement manuel des "+
   "équipes dans le tableau."+
   (alertesManuelles.length
    ?" <span class='alerte'>⚠ "+alertesManuelles.join(" ")+
     "</span>"
    :" Règles du tirage respectées.")+"</p>";}
 if(champion)
  html+="<p class='bm-champion'><span>Vainqueur du tournoi :</span>"+
   "<b>"+champion.plain+"</b></p>";
 if(vue==="principal")
  html+=bracketTreeHTML(data.defs.principal,data.resolu);
 else{
  if(data.defs.classement.length)
   html+=bracketTreeHTML(data.defs.classement,data.resolu);
  if(data.defs.grille.length){
   var places=data.defs.grille.map(function(d){
    var m=d.label.match(/Places (\d+) et (\d+)/);
    return m?[+m[1],+m[2]]:null;}).filter(Boolean);
   var minP=Math.min.apply(null,places.map(function(x){return x[0];})),
       maxP=Math.max.apply(null,places.map(function(x){return x[1];}));
   html+="<h3 class='bm-grid-title'>Places "+minP+" à "+maxP+
    (bracketFormatDemo()?" · équipes de poule":"")+"</h3>"+
    "<div class='bm-grid'>"+
    data.defs.grille.slice().sort(function(a,b){
     return a.order-b.order;}).map(function(d){
     return bracketCardHTML(data.resolu[d.id]);}).join("")+"</div>";}}
 zone.innerHTML=html;
 if(typeof renderClassementFinal==="function")renderClassementFinal();
 requestAnimationFrame(drawBracketConnectors);
 setTimeout(drawBracketConnectors,60);
 /* Le Planning suit l'état réel du tableau, à l'instant */
 if(typeof renderPlanning==="function")renderPlanning();}
/* Traits de l'arbre : du centre droit de la carte de départ
   au centre gauche de la carte d'arrivée, en coude net.
   Vainqueur : trait plein bleu nuit. Perdant vers le
   classement : trait pointillé turquoise. */
function drawBracketConnectors(){
 var tree=document.querySelector("#bracketZone .bm-tree");
 if(!tree)return;
 var svg=tree.querySelector(".bm-links");
 var B=BRACKET_STATE.taille,vue=BRACKET_STATE.vue;
 var data=bracketResolve(B);
 var defs=vue==="principal"?data.defs.principal
  :data.defs.classement;
 var parId={};defs.forEach(function(d){parId[d.id]=d;});
 var treeRect=tree.getBoundingClientRect();
 var w=tree.scrollWidth,h=tree.scrollHeight;
 svg.setAttribute("width",w);svg.setAttribute("height",h);
 svg.setAttribute("viewBox","0 0 "+w+" "+h);
 var paths="";
 defs.forEach(function(d){
  [d.a,d.b].forEach(function(src){
   if(!src||src.type==="entrant")return;
   var source=parId[src.match];
   if(!source||source.col!==d.col-1)return;
   var from=tree.querySelector("[data-bm-id='"+src.match+"']"),
       to=tree.querySelector("[data-bm-id='"+d.id+"']");
   if(!from||!to)return;
   var fr=from.getBoundingClientRect(),tr=to.getBoundingClientRect();
   var x1=fr.right-treeRect.left,y1=fr.top+fr.height/2-treeRect.top;
   var x2=tr.left-treeRect.left,y2=tr.top+tr.height/2-treeRect.top;
   var xm=(x1+x2)/2;
   paths+="<path d='M"+x1+" "+y1+" H"+xm+" V"+y2+" H"+x2+
    "' fill='none' stroke='"+(src.type==="winner"?"#14549e":"#0aa887")+
    "' stroke-width='2.5'"+
    (src.type==="loser"?" stroke-dasharray='6 5'":"")+
    " stroke-linejoin='round'/>"+
    "<circle cx='"+x1+"' cy='"+y1+"' r='3.5' fill='"+
    (src.type==="winner"?"#14549e":"#0aa887")+"'/>"+
    "<circle cx='"+x2+"' cy='"+y2+"' r='3.5' fill='"+
    (src.type==="winner"?"#14549e":"#0aa887")+"'/>";});});
 svg.innerHTML=paths;}
window.addEventListener("resize",drawBracketConnectors);
/* Fenêtre score / piste */
function bmResolved(id){
 var data=bracketResolve(BRACKET_STATE.taille);
 return{data:data,r:data.resolu[id]};}
function bmClose(){
 bmOpen=null;
 var ov=document.getElementById("bmOverlay");
 if(ov)ov.hidden=true;}
/* Changement manuel d'équipe dans le tableau final : les
   emplacements du premier tour, dans l'ordre du tableau.
   Clic sur une équipe, choix d'une autre équipe qualifiée,
   confirmation, les deux équipes échangent leur place.
   Possible seulement avant le lancement des deux matchs.
   Règles du tirage cassées : signalées en toutes lettres,
   jamais bloquantes — Yann décide. Recalcul du tableau, du
   Planning et du classement final à l'instant, sauvegarde
   immédiate, Annuler peut défaire. */
function bracketEmplacements(B){
 var data=bracketResolve(B),slots=[];
 data.defs.principal.forEach(function(d){
  ["a","b"].forEach(function(cote){
   var src=d[cote];
   if(src&&src.type==="entrant"){
    var r=data.resolu[d.id];
    slots.push({index:slots.length,defId:d.id,cote:cote,
     seed:src.seed,eq:cote==="a"?r.a:r.b,
     matchLabel:d.label,
     matchCourt:d.shortLabel||d.label,etat:r.etat});}});});
 return slots;}
function bracketEmplacementsOriginaux(B){
 var placements=BRACKET_STATE.placements;
 if(placements&&Array.isArray(placements[B])){
  var copie=placements[B];
  delete placements[B];
  var graines=bracketEmplacements(B).map(function(s){
   return s.seed;});
  placements[B]=copie;
  return graines;}
 return bracketEmplacements(B).map(function(s){
  return s.seed;});}
function bracketPlacementManuel(B){
 var placements=BRACKET_STATE.placements&&
  BRACKET_STATE.placements[B];
 if(!Array.isArray(placements))return false;
 return placements.join(",")!==
  bracketEmplacementsOriginaux(B).join(",");}
/* Règles du tirage, vérifiées sur un placement donné :
   TS2 en haut et TS1 en bas dans le tournoi exemple,
   TS1/TS2, TS3/TS4 et TS5/TS6 dans des moitiés opposées,
   jamais deux têtes de série face à face au premier tour,
   et dans l'exemple un 1er de poule en face de chaque tête
   de série. Renvoie les règles cassées, en toutes lettres. */
function bracketReglesTirage(B,graines){
 var alertes=[],slots=bracketEmplacements(B);
 var f=BRACKET_STATE.format||BRACKET_FORMAT_DEMO;
 var nbTS=Math.max(bracketNbTS(B,f.direct),
  Math.min(f.tetes||0,B));
 var parMatch={},ordreMatchs=[];
 slots.forEach(function(s,i){
  if(!parMatch[s.defId]){
   parMatch[s.defId]=[];ordreMatchs.push(s.defId);}
  parMatch[s.defId].push(graines[i]);});
 ordreMatchs.forEach(function(defId){
  var paire=parMatch[defId];
  if(paire.length!==2)return;
  var slot=slots.filter(function(s){
   return s.defId===defId;})[0];
  var nbTetes=paire.filter(function(g){
   return g<=nbTS;}).length;
  if(nbTetes===2)
   alertes.push("Deux têtes de série se rencontrent dès "+
    "le premier tour, "+slot.matchLabel.toLowerCase()+
    " : TS"+paire[0]+" contre TS"+paire[1]+".");
  else if(nbTetes===0&&nbTS*2===B)
   alertes.push("Aucune tête de série dans "+
    slot.matchLabel.toLowerCase()+
    " : deux équipes qualifiées se rencontrent dès le "+
    "premier tour.");});
 /* Moitiés du tableau : seulement quand le premier tour est
    complet, deux équipes qualifiées par match. */
 var premierTourComplet=ordreMatchs.length*2===B&&
  ordreMatchs.every(function(defId){
   return parMatch[defId].length===2;});
 if(premierTourComplet){
  function moitie(graine){
   var idx=graines.indexOf(graine);
   if(idx<0)return null;
   var defId=slots[idx].defId;
   return ordreMatchs.indexOf(defId)<ordreMatchs.length/2
    ?0:1;}
  [[1,2],[3,4],[5,6],[7,8]].forEach(function(paire){
   if(paire[1]>nbTS)return;
   var m1=moitie(paire[0]),m2=moitie(paire[1]);
   if(m1!=null&&m1===m2)
    alertes.push("TS"+paire[0]+" et TS"+paire[1]+
     " sont dans la même moitié du tableau.");});
  if(B===8&&bracketFormatDemo()){
   if(graines.indexOf(2)>1)
    alertes.push("TS2 n'est plus en haut du tableau "+
     "(quart de finale n°1).");
   if(graines.indexOf(1)<6)
    alertes.push("TS1 n'est plus en bas du tableau "+
     "(quart de finale n°4).");}}
 return alertes.filter(function(a,i){
  return alertes.indexOf(a)===i;});}
function bmRender(){
 var ov=document.getElementById("bmOverlay"),
     body=document.getElementById("bmBody");
 if(!ov||!body||!bmOpen){if(ov)ov.hidden=true;return;}
 var r=bmResolved(bmOpen.id).r;
 if(!r){bmClose();return;}
 var html="";
 if(bmOpen.mode==="equipe"){
  var B=BRACKET_STATE.taille;
  var slots=bracketEmplacements(B);
  var courant=slots.filter(function(s){
   return s.defId===bmOpen.id&&s.cote===bmOpen.cote;})[0];
  if(!courant||courant.etat!=="pret"){bmClose();return;}
  if(bmOpen.echangeCible==null){
   html="<h3 id='bmTitle'>Changer d'équipe — "+
    courant.matchLabel+"</h3>"+
    "<p class='bm-sub'>"+courant.eq.plain+"</p>"+
    "<p class='bm-step'><b>Choisissez l'équipe à échanger "+
    "avec elle :</b> les deux équipes échangent leur place "+
    "dans le tableau.</p>"+
    "<div class='bm-equipechoix'>"+slots.filter(function(s){
      return s.index!==courant.index;}).map(function(s){
      var bloque=s.etat!=="pret";
      return "<button type='button' class='bm-equipebtn'"+
       " data-bm-action='equipe-choix' data-match='"+courant.defId+"' data-slot='"+s.index+"'"+
       (bloque?" disabled":"")+
       " aria-label='Échanger avec "+s.eq.plain+", "+
       s.matchLabel+(bloque
        ?", impossible, match "+
         (s.etat==="termine"?"terminé":"en cours")
        :"")+"'>"+
       "<span class='bm-badge"+(s.eq.ts?" ts":"")+"'>"+
       s.eq.badge+"</span><span>"+s.eq.plain+"</span>"+
       "<span class='bm-slot'>"+s.matchCourt+
       (bloque?"<br>Match "+
        (s.etat==="termine"?"terminé":"en cours"):"")+
       "</span></button>";}).join("")+"</div>"+
    "<button type='button' class='bm-score-lien'"+
    " data-bm-action='equipe-score' data-match='"+r.def.id+
    "' data-team='"+courant.eq.key+
    "'>Entrer le score de ce match</button>";
  }else{
   var cible=slots[bmOpen.echangeCible];
   if(!cible||cible.etat!=="pret"){bmClose();return;}
   var graines=slots.map(function(s){return s.seed;});
   graines[courant.index]=cible.seed;
   graines[cible.index]=courant.seed;
   var alertes=bracketReglesTirage(B,graines);
   function paireApres(defId){
    return slots.filter(function(s){
     return s.defId===defId;}).map(function(s){
      return bracketEntrant(B,graines[s.index]).plain;
     }).join(" contre ");}
   var matchsApres=[courant.defId,cible.defId]
    .filter(function(id,i,liste){
     return liste.indexOf(id)===i;});
   html="<h3 id='bmTitle'>Confirmer l'échange</h3>"+
    "<p class='bm-sub'>"+courant.eq.plain+" ↔ "+
    cible.eq.plain+"</p>"+
    "<div class='bm-echange-recap'>"+
    "<p><b>"+courant.eq.plain+"</b> prend la place de "+
    cible.eq.plain+" dans "+cible.matchLabel.toLowerCase()+
    ".</p>"+
    "<p><b>"+cible.eq.plain+"</b> prend la place de "+
    courant.eq.plain+" dans "+
    courant.matchLabel.toLowerCase()+".</p>"+
    matchsApres.map(function(defId){
     var slot=slots.filter(function(s){
      return s.defId===defId;})[0];
     return "<p>"+slot.matchLabel+" : "+
      paireApres(defId)+".</p>";}).join("")+"</div>"+
    (alertes.length
     ?"<p class='bm-regle-alerte'>⚠ Règle"+
      (alertes.length>1?"s":"")+" du tirage cassée"+
      (alertes.length>1?"s":"")+" :<br>"+
      alertes.join("<br>")+
      "<br>Vous pouvez valider quand même.</p>"
     :"<p class='bm-regle-ok'>Règles du tirage respectées.</p>")+
    "<div class='bm-echange-actions'>"+
    "<button type='button' class='bm-retourchoix'"+
    " data-bm-action='equipe-retour' data-match='"+courant.defId+"'>"+
    "Choisir une autre équipe</button>"+
    "<button type='button' class='bm-valider'"+
    " data-bm-action='equipe-valider' data-match='"+courant.defId+"'>"+
    (alertes.length?"Valider quand même":"Valider l'échange")+
    "</button></div>";}}
 else if(bmOpen.mode==="piste"){
  var occ=poolPistesOccupees(),nb=poolNbPistes(),boutons="",libres=0;
  for(var pl=1;pl<=nb;pl++){
   var occupant=occ[pl];
   var meme=occupant&&occupant.letter==="Tableau"&&
    occupant.slot.id===r.def.id&&
    BRACKET_STATE.taille===BRACKET_STATE.taille&&
    r.st.piste===pl;
   if(!occupant)libres++;
   var prevueB=!occupant&&r.etat==="pret"&&r.st.piste===pl;
   boutons+="<button type='button' class='"+
    (meme?"on":occupant?"occupee":prevueB?"prevue":"libre")+
    "' data-bm-action='lancer-piste' data-match='"+r.def.id+
    "' data-piste='"+pl+"'"+(occupant&&!meme?" disabled":"")+
    " aria-label='Piste "+pl+
    (meme?", piste actuelle du match"
     :occupant?", occupée par "+occupant.label:
      prevueB?", prévue au planning, libre":", libre")+"'>"+
    lxPisteInner(pl,
     meme?"Piste actuelle ✓":occupant?"Occupée":
      prevueB?"Prévue au planning":"Libre",
     meme?"Votre match ici":occupant?occupant.label:"")+
    "</button>";}
  html="<h3 id='bmTitle'>"+(r.etat==="pret"?"Lancer":"Changer de piste")+
   " — "+r.def.label+"</h3>"+
   "<p class='bm-sub'>"+r.a.plain+" contre "+r.b.plain+"</p>"+
   (r.etat==="pret"
    ?matchFormatSelectHTML(
      bmOpen.format||matchFormatDefaut(r.def),
      "data-bm-format data-match='"+r.def.id+"'")
    :"<div class='lx-sec'>"+lxHead(1,"Format du match","")+
     "<p class='lx-format-val'><b>"+
     matchFormatEffectif(r.st.format,r.def)+"</b>"+
     poolFormatShort(matchFormatEffectif(r.st.format,r.def))+
     "</p></div>")+
   lxPisteSection(nb,boutons,
    r.etat==="pret"?"Touchez une piste libre pour lancer":
     "Touchez une piste libre pour changer")+
   (libres?"":"<p class='lx-hint'>"+
    "Aucune piste libre : impossible de lancer pour le moment, "+
    "attendez la fin d'un match en cours.</p>");}
 else{
  var titre=r.etat==="termine"?"Corriger le score":"Entrer le score";
  var fmtB=matchFormatEffectif(r.st.format,r.def);
  var multiB=saisieMultiSets(fmtB);
  if(multiB&&!bmOpen.special){
   /* Formats A, B, C : saisie set par set, comme dans les Poules. */
   if(!bmOpen.saisie)bmOpen.saisie=saisieNeuve();
   html="<h3 id='bmTitle'>"+titre+" — "+r.def.label+"</h3>"+
    "<p class='bm-sub'>"+r.a.plain+" contre "+r.b.plain+
    " — format "+fmtB+" ("+poolFormatShort(fmtB)+
    "), set par set</p>"+
    saisieSetsHTML({fmt:fmtB,sa:bmOpen.saisie,prefix:"bm",
     noms:[r.a.plain,r.b.plain],plains:[r.a.plain,r.b.plain],
     badges:[r.a,r.b].map(function(eq){
      return"<span class='bm-badge"+(eq.ts?" ts":"")+"'>"+
       eq.badge+"</span>";}),
     teamAttr:function(cote){
      return"data-bm-action='set-team' data-match='"+r.def.id+
       "' data-cote='"+cote+"'";},
     scoreAttr:function(sc){
      return"data-bm-action='set-score' data-match='"+r.def.id+
       "' data-score='"+sc+"'";},
     resetAttr:"data-bm-action='set-reset' data-match='"+
      r.def.id+"'"})+
    "<div class='bm-special'>"+
    "<button type='button' class='bm-wobtn'"+
    " data-bm-action='saisie-special' data-special='wo'"+
    " data-match='"+r.def.id+"' aria-label='WO, forfait, compté "+
    poolWoScoreGagnant(fmtB)+" au classement'>WO — forfait, compté "+
    poolWoScoreGagnant(fmtB)+"</button>"+
    "<button type='button' class='bm-abandonbtn'"+
    " data-bm-action='saisie-special' data-special='abandon'"+
    " data-match='"+r.def.id+"'>Abandon</button>"+
    "<button type='button' class='bm-autrebtn'"+
    " data-bm-action='saisie-special' data-special='autre'"+
    " data-match='"+r.def.id+"'>Autre score…</button></div>";
  }else{
  html="<h3 id='bmTitle'>"+titre+" — "+r.def.label+"</h3>"+
   "<p class='bm-sub'>"+r.a.plain+" contre "+r.b.plain+"</p>"+
   "<p class='bm-step'><b>1. Qui a gagné"+(multiB?" le match":"")+
   " ?</b>"+
   (multiB?" <button type='button' class='bm-setreset'"+
    " data-bm-action='saisie-retour' data-match='"+r.def.id+
    "'>Retour à la saisie set par set</button>":"")+"</p>"+
   "<div class='bm-winnerchoix'>"+[r.a,r.b].map(function(eq){
    var choisie=bmOpen.winnerKey===eq.key;
    return "<button type='button' class='bm-winnerbtn"+
     (choisie?" choisie":"")+"' data-bm-action='winner'"+
     " data-match='"+r.def.id+"' data-team='"+eq.key+
     "' aria-pressed='"+choisie+"' aria-label='"+eq.plain+
     " a gagné'><span class='bm-badge"+(eq.ts?" ts":"")+"'>"+
     eq.badge+"</span><span>"+eq.plain+"</span>"+
     (choisie?"<span class='bm-check'>✓</span>":"")+
     "</button>";}).join("")+"</div>";
  if(bmOpen.winnerKey){
   var vainqueur=bmOpen.winnerKey===r.a.key?r.a:r.b;
   var fmt=matchFormatEffectif(r.st.format,r.def);
   html+=(multiB
    ?"<p class='bm-step'><b>"+vainqueur.plain+
     "</b> a gagné le match ✓</p>"
    :"<p class='bm-step'><b>"+vainqueur.plain+"</b> a gagné ✓ — "+
     "<b>2. Touchez le score</b>, toujours dans le sens du "+
     "vainqueur (format "+fmt+" — "+poolFormatShort(fmt)+
     ") :</p><div class='bm-scores'>"+
     poolScoreProposals(fmt).map(function(sc){
      return "<button type='button' class='bm-scorechip'"+
       " data-bm-action='score' data-match='"+r.def.id+
       "' data-score='"+sc+"' aria-label='Score "+sc+
       (scoreTB(sc,fmt)?", jeu décisif":"")+"'>"+
       scoreBoxesHTML(sc,null,fmt)+"</button>";}).join("")+"</div>")+
    "<div class='bm-special'>"+
    "<button type='button' class='bm-wobtn' data-bm-action='wo'"+
    " data-match='"+r.def.id+"' aria-label='WO, forfait, compté "+
    poolWoScoreGagnant(fmt)+" au classement'>WO — forfait, compté "+
    poolWoScoreGagnant(fmt)+"</button>"+
    "<button type='button' class='bm-abandonbtn'"+
    " data-bm-action='abandon' data-match='"+r.def.id+
    "' aria-expanded='"+!!bmOpen.abandon+"'>Abandon</button>"+
    "<button type='button' class='bm-autrebtn'"+
    " data-bm-action='autre' data-match='"+r.def.id+
    "' aria-expanded='"+!!bmOpen.autre+"'>Autre score…</button>"+
    "</div>";
   if(bmOpen.abandon){
    var pret=bmOpen.abandonSel&&bmOpen.abandonSel.w!=null&&
     bmOpen.abandonSel.l!=null;
    html+="<div class='bm-zone'><p class='bm-step'>"+
     "Score au moment de l'abandon — <b>touchez les chiffres</b>, "+
     "vainqueur à gauche :</p>"+
     abandonChoixHTML(bmOpen.abandonSel,
      "data-bm-action='abandon-num' data-match='"+r.def.id+"'",fmt)+
     "<button type='button' class='bm-valider'"+
     " data-bm-action='valider-abandon' data-match='"+r.def.id+"'"+
     (pret?"":" disabled")+">Valider l'abandon</button></div>";}
   if(bmOpen.autre){
    var nbSets=["D1","D2","E","F"].indexOf(fmt)>=0?1:3;
    var champs="";
    for(var i=1;i<=nbSets;i++)
     champs+="<label>Set "+i+" <input type='number' min='0' max='30'"+
      " id='bm-autre-w"+i+"' aria-label='Set "+i+
      ", jeux du gagnant'> – <input type='number' min='0' max='30'"+
      " id='bm-autre-l"+i+"' aria-label='Set "+i+
      ", jeux du perdant'></label>";
    html+="<div class='bm-zone'><div class='bm-autre'>"+champs+
     "</div><button type='button' class='bm-valider'"+
     " data-bm-action='valider-autre' data-match='"+r.def.id+
     "'>Valider ce score</button>"+
     "<p class='bm-hint'>Gagnant à gauche, perdant à droite"+
     (nbSets===3?", 3e set seulement s'il a été joué":"")+".</p></div>";}}}}
 body.innerHTML=html;
 ov.hidden=false;}
function bmOpenModal(id,mode,winnerKey){
 var r0=bmResolved(id).r;
 bmOpen={id:id,mode:mode,winnerKey:winnerKey||null,
  abandon:false,autre:false,abandonSel:null,
  saisie:saisieNeuve(),special:null,
  format:r0?matchFormatEffectif(r0.st.format,r0.def):"D2"};
 /* Clic sur une équipe, format multi-sets : c'est l'équipe qui
    a gagné le set 1, on ouvre directement sur le score du set.
    Match terminé (correction) : saisie set par set à refaire. */
 if(mode==="score"&&winnerKey&&r0&&r0.etat!=="termine"&&
    saisieMultiSets(bmOpen.format))
  bmOpen.saisie.choix=winnerKey===r0.a.key?0:1;
 bmRender();
 var close=document.querySelector("#bmOverlay .bm-close");
 if(close)close.focus();}
function bmOpenEquipe(id,cote){
 bmOpen={id:id,mode:"equipe",cote:cote,echangeCible:null,
  winnerKey:null,abandon:false,autre:false,abandonSel:null,
  format:"D2"};
 bmRender();
 var close=document.querySelector("#bmOverlay .bm-close");
 if(close)close.focus();}
/* Échange confirmé : les deux équipes échangent leur place,
   tableau, Planning et classement final recalculés à
   l'instant, sauvegarde immédiate, Annuler peut défaire.
   Retour au placement du tirage : la mention manuelle
   disparaît toute seule. */
function bracketAppliquerEchange(){
 var B=BRACKET_STATE.taille;
 var slots=bracketEmplacements(B);
 var courant=slots.filter(function(s){
  return s.defId===bmOpen.id&&s.cote===bmOpen.cote;})[0];
 var cible=slots[bmOpen.echangeCible];
 if(!courant||!cible||courant.etat!=="pret"||
    cible.etat!=="pret"){bmClose();return;}
 var graines=slots.map(function(s){return s.seed;});
 graines[courant.index]=cible.seed;
 graines[cible.index]=courant.seed;
 var alertes=bracketReglesTirage(B,graines);
 if(!BRACKET_STATE.placements)BRACKET_STATE.placements={};
 if(graines.join(",")===
    bracketEmplacementsOriginaux(B).join(","))
  delete BRACKET_STATE.placements[B];
 else BRACKET_STATE.placements[B]=graines;
 var nomCourant=courant.eq.plain,nomCible=cible.eq.plain;
 bmClose();
 renderBracket();
 if(typeof renderPlanning==="function")renderPlanning();
 saveState();
 toast("Échange fait et sauvegardé à l'instant : "+
  nomCourant+" ↔ "+nomCible+
  ". Tableau, planning et classement recalculés."+
  (alertes.length?" Attention : "+alertes[0]:"")+
  " Annuler, en haut, peut défaire.",6200);}
function bracketSetMatch(id,patch){
 var B=BRACKET_STATE.taille;
 if(!BRACKET_STATE.parTaille[B])BRACKET_STATE.parTaille[B]={};
 var st=BRACKET_STATE.parTaille[B][id]||{};
 Object.keys(patch).forEach(function(k){st[k]=patch[k];});
 BRACKET_STATE.parTaille[B][id]=st;
 return st;}
function bracketApplyScore(r,winnerKey,scoreGagnant,wo,abandon){
 var vainqueur=winnerKey===r.a.key?r.a:r.b;
 var correction=r.etat==="termine";
 var patch={etat:"termine",winner:winnerKey,wo:!!wo,
  abandon:!!abandon,finiA:correction?r.st.finiA||null:Date.now(),
  format:matchFormatEffectif(r.st.format,r.def),
  score:wo?"WO":(winnerKey===r.a.key?scoreGagnant
   :parseScore(scoreGagnant).map(function(x){
     return x[1]+"-"+x[0];}).join(" "))};
 if(r.st.lanceA&&!correction){
  var ecoule=(Date.now()-r.st.lanceA)/1000;
  var echB=echauffementSecondes();patch.duree=Math.round(ecoule>echB?ecoule-echB:ecoule);}
 bracketSetMatch(r.def.id,patch);
 bmClose();
 renderBracket();
 if(typeof refreshPool==="function")refreshPool();
 saveState();
 var data=bracketResolve(BRACKET_STATE.taille);
 var suivant=data.defs.tous.filter(function(d){
  return [d.a,d.b].some(function(src){
   return src&&src.type==="winner"&&src.match===r.def.id;});})[0];
 toast("Score enregistré et sauvegardé à l'instant : "+
  vainqueur.plain+" gagne "+
  (wo?"par WO, compté "+
   poolWoScoreGagnant(patch.format)+" au classement"
   :abandon?"par abandon, score "+scoreGagnant+
    " au moment de l'arrêt":scoreGagnant)+"."+
  (r.def.finale?" Vainqueur du tournoi."
   :suivant?" Il avance en "+suivant.label.toLowerCase()+".":"")+
  " Le perdant part en matchs de classement.",5200);}
document.getElementById("screen-tirage").addEventListener("click",
 function(e){
  if(e.target.closest("[data-bm-close]")){bmClose();return;}
  var btn=e.target.closest("[data-bm-action]");
  if(!btn||btn.disabled)return;
  var action=btn.getAttribute("data-bm-action");
  if(action==="vue"){
   BRACKET_STATE.vue=btn.getAttribute("data-vue");
   renderBracket();saveState();return;}
  if(action==="tirage"){lancerTirageFilm();return;}
  if(action==="tirage-revoir"){revoirTirageFilm();return;}
  if(action==="tirage-animation-pli"){
   bmAnimOuvert=!bmAnimOuvert;renderBracket();return;}
  if(action==="tirage-animation"){
   BRACKET_STATE.tirageAnimation=
    btn.getAttribute("data-animation")==="sphere"
     ?"sphere":"vase";
   bmAnimOuvert=false;
   renderBracket();saveState();
   toast("Animation du tirage : "+
    (BRACKET_STATE.tirageAnimation==="sphere"
     ?"Animation 2, La sphère.":"Animation 1, Le vase.")+
    " Choix sauvegardé à l'instant.");return;}
  if(action==="reset-match"){
   var idR=btn.getAttribute("data-match");
   var rR=bmResolved(idR).r;
   if(!rR||(rR.etat!=="encours"&&rR.etat!=="termine"))return;
   demanderResetMatch(rR.def.label,function(){
    reinitialiserMatchTableau(idR);});
   return;}
  if(action==="reset"){
   confirmerAction({
    titre:"Recommencer le tableau final à zéro ?",
    texte:"Tous les scores du tableau repartent à zéro. "+
     "Annuler en haut pourra défaire.",
    oui:"Oui, recommencer le tableau",non:"Non, garder le tableau",
    onOui:function(){
   BRACKET_STATE.parTaille[BRACKET_STATE.taille]={};
   if(BRACKET_STATE.placements)
    delete BRACKET_STATE.placements[BRACKET_STATE.taille];
   bmClose();renderBracket();
   if(typeof refreshPool==="function")refreshPool();
   saveState();
   toast("Tableau recommencé à zéro. Annuler, en haut, revient "+
    "en arrière.",5200);}});return;}
  var id=btn.getAttribute("data-match");
  var r=bmResolved(id).r;
  if(!r)return;
  if(action==="balles"){
   bracketSetMatch(id,{balles:!r.st.balles});
   renderBracket();
   if(typeof renderIndemnites==="function")renderIndemnites();
   saveState();
   toast(r.def.label+" : balles neuves "+
    (bracketStateMatch(BRACKET_STATE.taille,id).balles
     ?"données ✓":"remises à donner")+
    ". Sauvegardé à l'instant.");return;}
  if(action==="lancer"||action==="piste"){
   if(r.etat!=="pret"&&r.etat!=="encours")return;
   bmOpenModal(id,"piste");return;}
  if(action==="lancer-piste"){
   var piste=+btn.getAttribute("data-piste");
   var occupant=poolPistesOccupees()[piste];
   var meme=occupant&&occupant.letter==="Tableau"&&
    occupant.slot.id===id&&r.st.piste===piste;
   if(occupant&&!meme){
    toast("Impossible de lancer sur la piste "+piste+
     " : elle est occupée par "+occupant.label+
     ". Choisissez une piste libre.",5200);
    bmRender();return;}
   if(meme){bmClose();return;}
   if(r.etat==="pret"&&typeof planJoueDeja==="function"){
    var dejaB=planJoueDeja(
     [r.a,r.b].filter(Boolean).map(function(eq){
      return eq.teamId?"t"+eq.teamId:eq.key;}),"tab-"+id);
    if(dejaB){
     toast("Impossible de lancer : "+dejaB.equipe.plain+
      " joue déjà « "+dejaB.match.label+" ». Attendez la fin "+
      "de ce match.",5200);
     bmRender();return;}}
   var lancerTableau=function(){
   if(r.etat==="pret")
    bracketSetMatch(id,{etat:"encours",piste:piste,
     lanceA:Date.now(),finiA:null,
     format:bmOpen&&(matchFormatValide(bmOpen.format)||
      bmOpen.format==="S6")
      ?bmOpen.format:matchFormatDefaut(r.def)});
   else bracketSetMatch(id,{piste:piste});
   bmClose();renderBracket();
   if(typeof refreshPool==="function")refreshPool();
   saveState();
   toast(r.etat==="pret"
    ?r.def.label+" lancé sur la piste "+piste+", format "+
     bracketStateMatch(BRACKET_STATE.taille,id).format+
     (echauffementSecondes()?" : échauffement "+(echauffementSecondes()/60)+" minutes en décompte, puis le ":" : le ")+
     "chronomètre du match monte tout seul. Sauvegardé à l'instant."
    :r.def.label+" : piste "+piste+". Sauvegardé à l'instant.",
    5200);};
   if(r.etat==="pret")
    demanderPresenceAvantLancement(
     [r.a&&r.a.teamId,r.b&&r.b.teamId],r.def.label,lancerTableau);
   else lancerTableau();
   return;}
  if(action==="team-figee"){
   toast("Équipe figée : « "+r.def.label+" » est terminé. "+
    "Pour corriger une erreur de score, touchez le score.",5200);
   return;}
  if(action==="team"){
   var srcTeam=btn.getAttribute("data-cote")==="b"
    ?r.def.b:r.def.a;
   if(r.etat==="pret"&&r.def.vue==="principal"&&srcTeam&&
      srcTeam.type==="entrant"){
    bmOpenEquipe(id,btn.getAttribute("data-cote"));return;}
   if(r.etat!=="pret"&&r.etat!=="encours")return;
   bmOpenModal(id,"score",btn.getAttribute("data-team"));return;}
  if(action==="equipe-choix"){
   if(!bmOpen||bmOpen.mode!=="equipe")return;
   bmOpen.echangeCible=+btn.getAttribute("data-slot");
   bmRender();return;}
  if(action==="equipe-retour"){
   if(!bmOpen||bmOpen.mode!=="equipe")return;
   bmOpen.echangeCible=null;bmRender();return;}
  if(action==="equipe-valider"){
   if(!bmOpen||bmOpen.mode!=="equipe"||
      bmOpen.echangeCible==null)return;
   bracketAppliquerEchange();return;}
  if(action==="equipe-score"){
   bmOpenModal(id,"score",btn.getAttribute("data-team"));
   return;}
  if(action==="coupe"){
   /* Coupe de l'équipe gagnante : score, vainqueur coché. */
   if(r.etat!=="encours")return;
   bmOpenModal(id,"score",btn.getAttribute("data-team"));return;}
  if(action==="score-open"){
   if(r.verrouille)return;
   bmOpenModal(id,"score",
    r.etat==="termine"?r.winner.key:null);return;}
  if(!bmOpen||bmOpen.id!==id)return;
  if(action==="set-team"||action==="set-score"||
     action==="set-reset"||action==="saisie-special"||
     action==="saisie-retour"){
   if(!bmOpen.saisie)bmOpen.saisie=saisieNeuve();
   if(action==="set-team"){
    var coteB=+btn.getAttribute("data-cote");
    bmOpen.saisie.choix=bmOpen.saisie.choix===coteB?null:coteB;}
   else if(action==="set-score"){
    if(bmOpen.saisie.choix==null)return;
    bmOpen.saisie.sets.push({cote:bmOpen.saisie.choix,
     score:btn.getAttribute("data-score")});
    bmOpen.saisie.choix=null;
    if(saisieTerminee(bmOpen.saisie)){
     var resB=saisieResultat(bmOpen.saisie);
     bracketApplyScore(r,resB.cote?r.b.key:r.a.key,
      resB.score,false,false);
     return;}}
   else if(action==="set-reset")bmOpen.saisie=saisieNeuve();
   else if(action==="saisie-special"){
    bmOpen.special=btn.getAttribute("data-special");
    bmOpen.winnerKey=null;bmOpen.abandonSel=null;
    bmOpen.abandon=bmOpen.special==="abandon";
    bmOpen.autre=bmOpen.special==="autre";}
   else{
    bmOpen.special=null;bmOpen.winnerKey=null;
    bmOpen.abandon=false;bmOpen.autre=false;}
   bmRender();return;}
  if(action==="winner"){
   var team=btn.getAttribute("data-team");
   bmOpen.winnerKey=bmOpen.winnerKey===team?null:team;
   bmOpen.abandon=bmOpen.special==="abandon";
   bmOpen.autre=bmOpen.special==="autre";
   bmOpen.abandonSel=null;
   bmRender();return;}
  if(action==="abandon"){
   bmOpen.abandon=!bmOpen.abandon;bmOpen.autre=false;
   bmOpen.abandonSel=null;bmRender();return;}
  if(action==="abandon-num"){
   if(!bmOpen.abandonSel)bmOpen.abandonSel={w:null,l:null};
   bmOpen.abandonSel[btn.getAttribute("data-cote")]=
    +btn.getAttribute("data-val");
   bmRender();return;}
  if(action==="autre"){
   bmOpen.autre=!bmOpen.autre;bmOpen.abandon=false;
   bmRender();return;}
  if(!bmOpen.winnerKey)return;
  if(action==="score"||action==="wo"){
   bracketApplyScore(r,bmOpen.winnerKey,
    btn.getAttribute("data-score"),action==="wo",false);return;}
  if(action==="valider-abandon"){
   if(!bmOpen.abandonSel||bmOpen.abandonSel.w==null||
      bmOpen.abandonSel.l==null){
    toast("Touchez le score au moment de l'abandon, "+
     "vainqueur à gauche.");return;}
   bracketApplyScore(r,bmOpen.winnerKey,
    bmOpen.abandonSel.w+"-"+bmOpen.abandonSel.l,false,true);
   return;}
  if(action==="valider-autre"){
   var sets=[],gw=0,gl=0;
   for(var i=1;i<=3;i++){
    var iw=document.getElementById("bm-autre-w"+i),
        il=document.getElementById("bm-autre-l"+i);
    if(!iw||!il||iw.value===""||il.value==="")continue;
    var w=+iw.value,l=+il.value;
    if(isNaN(w)||isNaN(l)||w===l){
     toast("Score incomplet : chaque set joué doit avoir un "+
      "gagnant. Vérifiez les jeux entrés.");return;}
    sets.push(w+"-"+l);if(w>l)gw++;else gl++;}
   var requis=["D1","D2","E","F"].indexOf(
    matchFormatEffectif(r.st.format,r.def))>=0?1:2;
   if(!sets.length||gw<requis||gl>=gw){
    toast("Ce score ne donne pas la victoire à l'équipe "+
     "choisie. Touchez d'abord la bonne équipe gagnante, ou "+
     "corrigez les jeux.");return;}
   bracketApplyScore(r,bmOpen.winnerKey,sets.join(" "),false,false);
   return;}});
document.getElementById("screen-tirage")
 .addEventListener("change",function(e){
  var sel=e.target.closest("[data-bm-format]");
  if(sel&&bmOpen)bmOpen.format=sel.value;});
document.addEventListener("keydown",function(e){
 var ov=document.getElementById("bmOverlay");
 if(e.key==="Escape"&&ov&&!ov.hidden)bmClose();});
renderBracket();


/* ================= Tirage au sort, façon film =================
   Exemple de Yann : poules terminées, 1er de chaque poule
   qualifié, 4 têtes de série, quarts de finale.
   Règles appliquées automatiquement :
   TS2 en haut du tableau (quart n°1), TS1 en bas (quart n°4),
   TS3 et TS4 tirées au sort dans les moitiés opposées
   (quarts n°2 et n°3), les 1ers de poule A à D tirés au sort
   en face des têtes de série. Une seule équipe par poule
   entre dans le tableau : deux équipes d'une même poule ne
   peuvent donc pas se rencontrer avant la finale.
   TS5/TS6, quand il y en a, ne sont jamais dans la même
   moitié : même principe, moitiés opposées.
   Le tirage n'est figé qu'après « Valider le tirage » :
   sauvegarde immédiate, Annuler en haut peut le défaire. */
function tirageMelange(liste,rng){
 var a=liste.slice();
 for(var i=a.length-1;i>0;i--){
  var j=Math.floor(rng()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}
 return a;}
function tirageCalculer(rng){
 rng=rng||Math.random;
 var ts34=tirageMelange([3,4],rng);
 var premiers=tirageMelange([5,6,7,8],rng);
 return [[2,premiers[0]],[ts34[0],premiers[1]],
  [ts34[1],premiers[2]],[1,premiers[3]]];}
function tiragePairesValides(t){
 if(!t||!Array.isArray(t.paires)||t.paires.length!==4)return null;
 var p=t.paires;
 for(var i=0;i<4;i++)
  if(!Array.isArray(p[i])||p[i].length!==2||
     p[i].some(function(x){return typeof x!=="number";}))
   return null;
 if(p[0][0]!==2||p[3][0]!==1)return null;
 var ts34=[p[1][0],p[2][0]].sort().join(",");
 if(ts34!=="3,4")return null;
 var premiers=p.map(function(x){return x[1];})
  .sort(function(a,b){return a-b;}).join(",");
 if(premiers!=="5,6,7,8")return null;
 return p;}
function tirageOrigine(seed){
 if(seed<=4)return "Tête de série n°"+seed;
 var f=typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE
  ?bracketFormatNormalise(BRACKET_STATE.format):null;
 if(f&&f.direct)return "Équipe n°"+seed;
 var badge=bracketEntrant(8,seed).badge||"";
 var m=badge.match(/^(\d+)(er|e)\s+([A-H])$/);
 if(m)return m[1]+m[2]+" de la poule "+m[3];
 return "Qualifiée des poules";}
/* Tirage filmé des quarts, réel : tableau final de 8
   équipes, ou poules avec 4 têtes de série exemptées et
   4 qualifiés. TS1 en bas et TS2 en haut placées d'office,
   TS3 et TS4 tirées au sort dans les moitiés opposées,
   puis les équipes 5 à 8 tirées comme adversaires. */
function tirageQuartsPossible(){
 if(typeof BRACKET_STATE==="undefined"||!BRACKET_STATE||
    !BRACKET_STATE.format||!TEAMS.length)return false;
 var f=bracketFormatNormalise(BRACKET_STATE.format);
 if(bracketTailleDepuisFormat(f)!==8)return false;
 if(f.direct)return f.equipes===8;
 return f.tetes===4&&f.grandeFormule!=="poules-poules";}
function tirageDirect(){
 var f=typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE
  ?bracketFormatNormalise(BRACKET_STATE.format):null;
 return !!(f&&f.direct);}
function tirageTextes(){
 var direct=tirageDirect();
 return{
  sous:direct
   ?"Quarts de finale — tableau final, 8 équipes"
   :"Quarts de finale — 4 têtes de série, qualifiés des poules",
  adversaires:direct?"les équipes n°5 à 8":"les qualifiés des poules",
  etape:function(seed){
   return seed<=4?"tête de série"
    :direct?"équipe n°"+seed:"qualifié des poules";}};}
var dfState=null;
function dfEl(id){return document.getElementById(id);}
/* Animation choisie par Yann, sauvegardée avec le tableau :
   « vase » ou « sphere ». Sans choix enregistré, Le vase,
   par défaut. */
function tirageAnimationChoisie(){
 return typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE&&
  BRACKET_STATE.tirageAnimation==="sphere"?"sphere":"vase";}
/* Boules soufflées dans la sphère : position dans la sphère
   en %, taille en % du diamètre, sens et rythme du tourbillon. */
var DF_MINIS=[
 [20,32,17,0,3.1],[40,20,16,1,3.8],[63,24,18,0,3.4],
 [79,42,16,1,2.9],[67,60,18,0,3.6],[43,50,17,1,3.2],
 [25,60,16,0,3.9],[53,76,18,1,3.3],[77,76,15,0,3.7],
 [35,82,16,1,3.0],[58,38,15,0,2.8],[85,63,14,1,3.5]];
function dfMinisHTML(){
 var html="";
 DF_MINIS.forEach(function(m,i){
  html+="<span class='df-mini' data-df-mini='"+i+"' style='"+
   "left:"+m[0]+"%;top:"+m[1]+"%;width:"+m[2]+"%;"+
   "height:"+m[2]+"%;animation-duration:"+m[3+1]+"s;"+
   "animation-delay:-"+(i*0.37).toFixed(2)+"s"+
   (m[3]?" ;animation-direction:reverse":"")+"'></span>";});
 return html;}
function dfBuild(){
 if(dfEl("drawFilm"))return;
 var d=document.createElement("div");
 d.className="drawfilm anim-sphere";d.id="drawFilm";d.hidden=true;
 d.setAttribute("role","dialog");
 d.setAttribute("aria-modal","true");
 d.setAttribute("aria-label","Tirage au sort des quarts de finale");
 d.innerHTML=
  "<img class='df-bg df-bg-vase' src='"+IMG_12+"' alt=''>"+
  "<img class='df-bg df-bg-sphere' src='"+IMG_13+"' alt=''>"+
  "<div class='df-veil'></div>"+
  "<div class='df-rays' aria-hidden='true'></div>"+
  "<div class='df-particles' aria-hidden='true'>"+
  Array.from({length:42},function(_,i){return "<i style='left:"+((i*37)%100)+"%;top:"+((i*53)%100)+"%;--d:"+(5+(i%7))+"s;--s:"+(2+(i%4))+"px;animation-delay:-"+(i*.31).toFixed(2)+"s'></i>";}).join("")+"</div>"+
  "<div class='df-vase' id='dfVase' aria-hidden='true'>"+
  "<svg viewBox='0 0 420 560' preserveAspectRatio='xMidYMid meet'>"+
  "<defs><linearGradient id='dfGlass' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#9fd8e8' stop-opacity='.28'/><stop offset='.28' stop-color='#ffffff' stop-opacity='.08'/><stop offset='.55' stop-color='#7df0d6' stop-opacity='.12'/><stop offset='1' stop-color='#9fd8e8' stop-opacity='.30'/></linearGradient>"+
  "<radialGradient id='dfBallG' cx='.35' cy='.3' r='.85'><stop offset='0' stop-color='#f4ffb8'/><stop offset='.55' stop-color='#cdea45'/><stop offset='1' stop-color='#7fae12'/></radialGradient></defs>"+
  "<ellipse cx='210' cy='532' rx='150' ry='18' fill='rgba(0,0,0,.45)'/>"+
  "<path d='M118 92 C118 150 74 196 66 286 C58 386 112 486 210 486 C308 486 362 386 354 286 C346 196 302 150 302 92 Z' fill='url(#dfGlass)' stroke='rgba(220,255,246,.75)' stroke-width='3'/>"+
  "<ellipse cx='210' cy='92' rx='92' ry='20' fill='rgba(10,37,64,.35)' stroke='rgba(220,255,246,.9)' stroke-width='3'/>"+
  "<ellipse cx='210' cy='92' rx='72' ry='13' fill='rgba(4,18,31,.55)'/>"+
  [150,210,270,120,180,245,305,155,225,285].map(function(x,i){var y=390-(i%3)*62-(i>6?42:0);return "<g><circle cx='"+x+"' cy='"+y+"' r='34' fill='url(#dfBallG)'/><path d='M"+(x-30)+" "+(y-16)+" Q "+x+" "+y+" "+(x-30)+" "+(y+18)+" M"+(x+30)+" "+(y-16)+" Q "+x+" "+y+" "+(x+30)+" "+(y+18)+"' fill='none' stroke='rgba(255,255,255,.85)' stroke-width='3'/></g>";}).join("")+
  "<path d='M104 150 C86 240 92 360 132 440' fill='none' stroke='rgba(255,255,255,.55)' stroke-width='10' stroke-linecap='round'/>"+
  "<rect x='138' y='486' width='144' height='18' rx='9' fill='rgba(20,216,180,.55)'/>"+
  "</svg></div>"+
  "<div class='df-burst' id='dfBurst' aria-hidden='true'></div>"+
  "<div class='df-sphere' id='dfSphere' aria-hidden='true'>"+
  [38,44,50,56,62].map(function(x,i){
   return "<span class='df-jet' style='left:"+x+"%;--jr:"+
    ((x-50)*1.1)+"deg;animation-delay:-"+(i*0.17)+"s'></span>";})
   .join("")+
  dfMinisHTML()+"<span class='df-shine'></span></div>"+
  "<div class='df-tube' id='dfTube' aria-hidden='true'>"+
  "<i></i><i></i><i></i></div>"+
  "<svg class='df-ramp' id='dfRamp' aria-hidden='true'>"+
  "<path id='dfRampGlass' fill='none' stroke='rgba(220,255,246,.34)' "+
  "stroke-width='11' stroke-linecap='round'/>"+
  "<path id='dfRampLine' fill='none' stroke='rgba(20,216,180,.75)' "+
  "stroke-width='2.5' stroke-linecap='round'/></svg>"+
  "<div class='df-head'><div>"+
  "<p class='df-kicker'>Padel+ · Tableau final</p>"+
  "<h2 class='df-title'>Tirage au sort</h2>"+
  "<p class='df-sub' id='dfSub'>Quarts de finale</p></div>"+
  "<p class='df-step' id='dfStep'>Le tirage commence</p></div>"+
  "<div class='df-tree' id='dfTree' aria-live='polite'></div>"+
  "<div class='df-stage' id='dfStage'>"+
  "<div class='df-actor' id='dfActor' style='position:absolute;"+
  "left:-59px;top:-241px;width:118px;height:300px;opacity:0'>"+
  "<svg class='df-pince' viewBox='0 0 118 230' aria-hidden='true'>"+
  "<defs><linearGradient id='dfSteel' x1='0' y1='0' x2='1' y2='0'>"+
  "<stop offset='0' stop-color='#5d7d95'/><stop offset='.45' "+
  "stop-color='#e8f1f7'/><stop offset='1' stop-color='#44637c'/>"+
  "</linearGradient></defs>"+
  "<rect x='53' y='0' width='12' height='126' rx='6' fill='url(#dfSteel)'/>"+
  "<circle cx='59' cy='134' r='15' fill='url(#dfSteel)'/>"+
  "<circle cx='59' cy='134' r='6' fill='#0a2540'/>"+
  "<path d='M52 140 C26 162 18 196 32 224' fill='none' "+
  "stroke='url(#dfSteel)' stroke-width='10' stroke-linecap='round'/>"+
  "<path d='M66 140 C92 162 100 196 86 224' fill='none' "+
  "stroke='url(#dfSteel)' stroke-width='10' stroke-linecap='round'/>"+
  "</svg>"+
  "<div class='df-ball' id='dfBall' style='left:50%;top:auto;"+
  "bottom:0;transform:translateX(-50%)'>"+
  "<div class='df-glow' id='dfGlow'></div>"+
  "<div class='df-paper' id='dfPaper' aria-live='polite'></div>"+
  "<div class='df-half haut' id='dfHalfHaut'></div>"+
  "<div class='df-half bas' id='dfHalfBas'></div>"+
  "<div class='df-seam' id='dfSeam'></div></div></div>"+
  "<div class='df-ball' id='dfFly' style='opacity:0'></div></div>"+
  "<div class='df-opening' id='dfOpening' hidden><p>"+
  "Le tirage commence<small>Quarts de finale</small></p></div>"+
  "<div class='df-foot'>"+
  "<p class='df-warn' id='dfWarn' hidden></p>"+
  "<p class='df-rules' id='dfRules'><b>TS2 en haut, TS1 en bas</b> "+
  "— placées d'office. <b>TS3 et TS4</b> tirées au sort dans les "+
  "moitiés opposées, puis les <b>1ers de poule</b> en face des "+
  "têtes de série.</p>"+
  "<button type='button' class='df-btn' id='dfPasser'>"+
  "Passer l'animation</button>"+
  "<button type='button' class='df-btn' id='dfRevoir' hidden>"+
  "Revoir</button>"+
  "<button type='button' class='df-btn' id='dfFermer' hidden>"+
  "Fermer sans valider</button>"+
  "<button type='button' class='df-btn primaire' id='dfValider' hidden>"+
  "Valider le tirage</button></div>";
 document.body.appendChild(d);
 dfEl("dfPasser").addEventListener("click",function(){
  if(dfState)dfFin(dfState.token);});
 dfEl("dfRevoir").addEventListener("click",function(){
  if(dfState)dfJouer(dfState.paires);});
 dfEl("dfFermer").addEventListener("click",dfFermer);
 dfEl("dfValider").addEventListener("click",dfValider);}
function dfSlotHTML(seed,office){
 var e=bracketEntrant(8,seed);
 return "<div class='df-slot plein' data-df-seed='"+seed+"'>"+
  "<span class='df-badge"+(seed>4?" poule":"")+"'>"+e.badge+"</span>"+
  "<span class='df-names'>"+e.lignes.map(function(l){
   return "<span>"+l+"</span>";}).join("")+"</span>"+
  (office?"<span class='df-office'>Placée d'office</span>":"")+
  "</div>";}
function dfTreeHTML(paires,remplis){
 var html="<h3>Quarts de finale</h3>";
 paires.forEach(function(paire,i){
  html+="<section class='df-quart' data-df-quart='"+i+"'>"+
   "<div class='df-qlab'><span>Quart de finale n°"+(i+1)+"</span>"+
   "<span class='df-demi'>→ Demi-finale n°"+(i<2?1:2)+"</span></div>";
  paire.forEach(function(seed,cote){
   var office=seed===1||seed===2;
   html+=(office||remplis[seed])
    ?dfSlotHTML(seed,office)
    :"<div class='df-slot vide' data-df-vide='"+seed+"'>"+
     "<span class='df-badge' style='background:transparent;"+
     "border:1.5px dashed rgba(159,192,214,.6);color:#8fb0c7'>?</span>"+
     "<span>En attente du tirage</span></div>";});
  html+="</section>";});
 return html;}
function dfWait(ms,token){
 return new Promise(function(resolve){
  var debut=Date.now();
  (function boucle(){
   if(!dfState||dfState.token!==token||Date.now()-debut>=ms)
    resolve();
   else setTimeout(boucle,40);})();});}
function dfAnim(el,frames,ms,easing){
 var a=el.animate(frames,{duration:ms,
  easing:easing||"cubic-bezier(.3,.7,.3,1)",fill:"forwards"});
 if(dfState)dfState.anims.push(a);
 /* Sécurité : même si le navigateur met l'animation en pause,
    le film continue, aucune étape ne reste bloquée. */
 return Promise.race([a.finished.catch(function(){}),
  new Promise(function(r){setTimeout(r,ms+300);})]);}
function dfSceneGeom(){
 var W=window.innerWidth,H=window.innerHeight,mobile=W<=820;
 var cx=mobile?W/2:W*0.27,cy=mobile?H*0.36:H*0.55;
 var vaseH=mobile?Math.min(H*0.42,W*0.78):Math.min(H*0.64,W*0.52);
 var vaseW=vaseH*0.75;
 var sphereD=mobile?Math.min(H*0.38,W*0.72):Math.min(H*0.52,W*0.40);
 return{W:W,H:H,mobile:mobile,cx:cx,cy:cy,vaseW:vaseW,vaseH:vaseH,
  vaseTop:cy-vaseH/2,mouthY:cy-vaseH/2+vaseH*0.165,
  sphereD:sphereD,scale:Math.min(1.25,Math.max(.62,vaseH/560))};}
function dfPlaceScene(){
 var g=dfSceneGeom(),v=dfEl("dfVase");
 if(v){v.style.left=(g.cx-g.vaseW/2)+"px";v.style.top=g.vaseTop+"px";
  v.style.width=g.vaseW+"px";v.style.height=g.vaseH+"px";}
 return g;}
function dfMouth(){var g=dfPlaceScene();
 return{x:g.cx,y:g.mouthY,scale:g.scale};}
function dfCentre(){var g=dfSceneGeom();
 return{x:g.cx,y:g.mobile?g.cy:g.cy-10};}
function dfSphereGeom(){
 var g=dfSceneGeom(),r=g.sphereD/2;
 return{cx:g.cx,cy:g.cy,r:r,
  sc:Math.min(1.2,Math.max(.62,g.sphereD/520)),
  centre:{x:g.cx,y:g.cy-6},tubeX:g.cx,
  tubeTop:Math.max(205,g.cy-r-Math.min(86,g.H*0.10)),tubeBase:g.cy-r+18,
  tubeW:Math.max(54,r*0.34),s:g.scale};}
function dfSpherePlace(){
 var g=dfSphereGeom(),scene=dfEl("dfSphere"),
  tube=dfEl("dfTube"),ramp=dfEl("dfRamp");
 if(!scene)return g;
 scene.style.left=(g.cx-g.r)+"px";
 scene.style.top=(g.cy-g.r)+"px";
 scene.style.width=(g.r*2)+"px";
 scene.style.height=(g.r*2)+"px";
 tube.style.left=(g.tubeX-g.tubeW/2)+"px";
 tube.style.top=Math.max(0,g.tubeTop-40*g.s)+"px";
 tube.style.width=g.tubeW+"px";
 tube.style.height=Math.max(60,g.tubeBase-g.tubeTop+40*g.s)+"px";
 var W=window.innerWidth,H=window.innerHeight;
 ramp.setAttribute("width",W);ramp.setAttribute("height",H);
 ramp.setAttribute("viewBox","0 0 "+W+" "+H);
 var departY=g.tubeTop+64*g.sc;
 var arriveeY=g.centre.y+74*g.sc;
 var d="M "+g.tubeX+" "+departY+
  " C "+(g.tubeX+190*g.s)+" "+(departY+26)+
  ", "+(g.centre.x-190*g.s)+" "+(arriveeY-84)+
  ", "+g.centre.x+" "+arriveeY;
 dfEl("dfRampGlass").setAttribute("d",d);
 dfEl("dfRampLine").setAttribute("d",d);
 return g;}
function dfResetActeur(garderMinis){
 var actor=dfEl("dfActor");
 dfState.anims.forEach(function(a){try{a.cancel();}catch(e){}});
 dfState.anims=[];
 actor.style.opacity="0";
 var scene=dfEl("dfSphere");
 if(scene){
  scene.classList.remove("souffle");
  if(!garderMinis)scene.querySelectorAll(".df-mini")
   .forEach(function(m){m.style.visibility="visible";});}
 var ramp=dfEl("dfRamp");
 if(ramp&&!garderMinis)ramp.classList.remove("on");
 ["dfHalfHaut","dfHalfBas"].forEach(function(id){
  var h=dfEl(id);h.style.transform="";h.style.opacity="1";});
 dfEl("dfFly").style.opacity="0";
 ["dfPaper","dfGlow","dfSeam"].forEach(function(id){
  var x=dfEl(id);if(x){x.style.transform="";x.style.opacity="0";}});
 var opening=dfEl("dfOpening");
 if(opening)opening.hidden=true;}
function dfBurst(x,y,n){
 var b=dfEl("dfBurst");if(!b)return;b.innerHTML="";
 for(var i=0;i<(n||36);i++){var s=document.createElement("i");
  var a=(Math.PI*2*i)/(n||36)+Math.random()*.3,d=90+Math.random()*190;
  s.style.left=x+"px";s.style.top=y+"px";
  s.style.background=["#14d8b4","#fff3c4","#cdea45","#ffffff"][i%4];
  b.appendChild(s);
  s.animate([{transform:"translate(-50%,-50%) scale(1)",opacity:1},
   {transform:"translate("+(Math.cos(a)*d)+"px,"+(Math.sin(a)*d+70)+"px) scale(.2) rotate(540deg)",opacity:0}],
   {duration:950+Math.random()*450,easing:"cubic-bezier(.2,.7,.3,1)"});}
 setTimeout(function(){b.innerHTML="";},1600);}
async function dfJouer(paires){
 var token=++dfState.token;
 dfState.paires=paires;dfState.remplis={};
 dfResetActeur();
 dfPlaceScene();if(dfState.animation==="sphere")dfSpherePlace();
 dfEl("dfTree").innerHTML=dfTreeHTML(paires,{});
 dfEl("dfPasser").hidden=false;
 dfEl("dfRevoir").hidden=true;
 dfEl("dfFermer").hidden=true;
 dfEl("dfValider").hidden=true;
 dfEl("dfWarn").hidden=true;
 var textesFilm=tirageTextes();
 var dfSub=dfEl("dfSub");
 if(dfSub)dfSub.textContent=textesFilm.sous;
 dfEl("dfRules").innerHTML="<b>TS2 en haut, TS1 en bas</b> "+
  "— placées d'office. <b>TS3 et TS4</b> tirées au sort dans les "+
  "moitiés opposées, puis <b>"+textesFilm.adversaires+
  "</b> tirées comme adversaires.";
 dfEl("dfStep").textContent="Le tirage commence";
 /* Annonce en très grand dès la première image : on voit
    immédiatement que le film a démarré. */
 var opening=dfEl("dfOpening");
 opening.hidden=false;
 var op=opening.querySelector("p");
 op.style.animation="none";void op.offsetWidth;
 op.style.animation="";
 var reduit=window.matchMedia&&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 if(reduit){opening.hidden=true;dfFin(token);return;}
 await dfWait(850,token);
 opening.hidden=true;
 if(!dfState||dfState.token!==token)return;
 dfEl("dfStep").textContent="TS2 en haut · TS1 en bas";
 await dfWait(350,token);
 if(!dfState||dfState.token!==token)return;
 var etapes=[];
 paires.forEach(function(paire,i){
  if(paire[0]>2)etapes.push({seed:paire[0],quart:i});});
 etapes=tirageMelange(etapes,Math.random);
 var premiers=[];
 paires.forEach(function(paire,i){
  premiers.push({seed:paire[1],quart:i});});
 etapes=etapes.concat(tirageMelange(premiers,Math.random));
 for(var n=0;n<etapes.length;n++){
  var etape=etapes[n],seed=etape.seed;
  var e=bracketEntrant(8,seed);
  dfEl("dfStep").textContent="Boule "+(n+1)+" sur 6 — "+
   textesFilm.etape(seed);
  var actor=dfEl("dfActor"),mouth=dfMouth(),centre=dfCentre();
  var sc=mouth.scale;
  var haut=dfEl("dfHalfHaut"),bas=dfEl("dfHalfBas"),
   paper=dfEl("dfPaper"),glow=dfEl("dfGlow"),seam=dfEl("dfSeam");
  /* Le papier est déjà plié dans la boule, noms cachés. */
  paper.innerHTML="<span class='df-pbadge"+(seed>4?" poule":"")+
   "'>"+e.badge+" · "+tirageOrigine(seed)+"</span>"+
   "<p class='df-pnames'>"+e.lignes.map(function(l){
    return "<span>"+l+"</span>";}).join("")+"</p>"+
   "<p class='df-pdest'>→ Quart de finale n°"+(etape.quart+1)+"</p>";
  if(dfState.animation==="sphere"){
   /* Animation 2, La sphère : souffle, tourbillon, aspiration
      dans le tube, petit blocage de suspense, montée, puis
      la boule roule sur la rampe en verre jusqu'au centre. */
   var g=dfSpherePlace();sc=g.sc;centre=g.centre;
   var scene=dfEl("dfSphere");
   dfEl("dfStep").textContent="Boule "+(n+1)+" sur 6 — "+
    "la sphère tourne…";
   scene.classList.add("souffle");
   await dfWait(850,token);
   if(!dfState||dfState.token!==token)return;
   /* La boule tirée est une de celles qui tourbillonnent :
      elle prend le relais exactement à sa place. */
   var mini=scene.querySelector("[data-df-mini='"+n+"']");
   var depart={x:g.cx,y:g.cy};
   if(mini){
    var mr=mini.getBoundingClientRect();
    depart={x:mr.left+mr.width/2,y:mr.top+mr.height/2};
    mini.style.visibility="hidden";}
   actor.style.opacity="1";
   var sens=n%2?1:-1;
   await dfAnim(actor,[
    {transform:"translate("+depart.x+"px,"+depart.y+
     "px) scale("+(sc*.92)+") rotate(0deg)",opacity:1},
    {transform:"translate("+(g.cx+sens*g.r*.48)+"px,"+
     (g.cy-g.r*.34)+"px) scale("+(sc*.98)+
     ") rotate("+(sens*170)+"deg)",opacity:1,offset:.38},
    {transform:"translate("+(g.cx-sens*g.r*.42)+"px,"+
     (g.cy+g.r*.20)+"px) scale("+(sc*.94)+
     ") rotate("+(sens*320)+"deg)",opacity:1,offset:.72},
    {transform:"translate("+(g.cx+sens*g.r*.18)+"px,"+
     (g.cy-g.r*.52)+"px) scale("+sc+
     ") rotate("+(sens*470)+"deg)",opacity:1}],
    920,"cubic-bezier(.3,.6,.3,1)");
   if(!dfState||dfState.token!==token)return;
   /* Aspirée vers la bouche du tube… */
   dfEl("dfStep").textContent="Boule "+(n+1)+" sur 6 — "+
    "elle est aspirée.";
   await dfAnim(actor,[
    {transform:"translate("+(g.cx+sens*g.r*.18)+"px,"+
     (g.cy-g.r*.52)+"px) scale("+sc+
     ") rotate("+(sens*470)+"deg)"},
    {transform:"translate("+g.tubeX+"px,"+
     (g.tubeBase+g.r*.16)+"px) scale("+(sc*.9)+
     ") rotate("+(sens*560)+"deg)"}],
    460,"cubic-bezier(.55,.05,.7,.4)");
   if(!dfState||dfState.token!==token)return;
   /* …elle hésite une seconde à l'entrée du tube. Suspense. */
   await dfAnim(actor,[
    {transform:"translate("+g.tubeX+"px,"+
     (g.tubeBase+g.r*.16)+"px) scale("+(sc*.9)+
     ") rotate("+(sens*560)+"deg)"},
    {transform:"translate("+(g.tubeX-5)+"px,"+
     (g.tubeBase+g.r*.10)+"px) scale("+(sc*.88)+
     ", "+(sc*.94)+") rotate("+(sens*566)+"deg)",offset:.35},
    {transform:"translate("+(g.tubeX+5)+"px,"+
     (g.tubeBase+g.r*.13)+"px) scale("+(sc*.92)+
     ", "+(sc*.88)+") rotate("+(sens*554)+"deg)",offset:.68},
    {transform:"translate("+g.tubeX+"px,"+
     (g.tubeBase+g.r*.08)+"px) scale("+(sc*.9)+
     ") rotate("+(sens*560)+"deg)"}],
    420,"ease-in-out");
   if(!dfState||dfState.token!==token)return;
   /* Elle monte dans le tube et ressort en haut, hop ! */
   dfEl("dfRamp").classList.add("on");
   await dfAnim(actor,[
    {transform:"translate("+g.tubeX+"px,"+
     (g.tubeBase+g.r*.08)+"px) scale("+(sc*.9)+
     ") rotate("+(sens*560)+"deg)"},
    {transform:"translate("+(g.tubeX-3)+"px,"+
     ((g.tubeBase+g.tubeTop)/2)+"px) scale("+(sc*.9)+
     ") rotate("+(sens*640)+"deg)",offset:.55},
    {transform:"translate("+g.tubeX+"px,"+
     (g.tubeTop+6)+"px) scale("+(sc*1.02)+
     ") rotate("+(sens*720)+"deg)"}],
    640,"cubic-bezier(.45,.05,.35,1)");
   if(!dfState||dfState.token!==token)return;
   scene.classList.remove("souffle");
   /* Elle roule sur la rampe, tourne sur elle-même,
      et s'arrête en balançant un peu devant nous. */
   await dfAnim(actor,[
    {transform:"translate("+g.tubeX+"px,"+(g.tubeTop+6)+
     "px) scale("+(sc*1.02)+") rotate("+(sens*720)+"deg)"},
    {transform:"translate("+((g.tubeX+centre.x)/2)+"px,"+
     (Math.min(g.tubeTop,centre.y)+26)+"px) scale("+
     (sc*1.14)+") rotate("+(sens*900)+"deg)",offset:.52},
    {transform:"translate("+centre.x+"px,"+(centre.y-16)+
     "px) scale("+(sc*1.24)+") rotate("+(sens*1020)+
     "deg)",offset:.84},
    {transform:"translate("+centre.x+"px,"+centre.y+
     "px) scale("+(sc*1.24)+") rotate("+(sens*1080)+"deg)"}],
    800,"cubic-bezier(.3,.65,.3,1)");
   if(!dfState||dfState.token!==token)return;
   dfAnim(seam,[{opacity:0},{opacity:.55,offset:.6},
    {opacity:.3}],240,"ease-in-out");
   await dfWait(200,token);
   if(!dfState||dfState.token!==token)return;
  }else{
  actor.style.opacity="1";
  /* 1. La boule sort lentement du vase, en balançant un peu. */
  await dfAnim(actor,[
   {transform:"translate("+mouth.x+"px,"+(mouth.y-330*sc)+
    "px) scale("+sc+") rotate(0deg)",opacity:0},
   {transform:"translate("+mouth.x+"px,"+(mouth.y-120*sc)+
    "px) scale("+sc+") rotate(-2.5deg)",opacity:1,offset:.45},
   {transform:"translate("+mouth.x+"px,"+mouth.y+
    "px) scale("+sc+") rotate(1.5deg)",opacity:1}],
   560,"cubic-bezier(.22,.75,.28,1)");
  if(!dfState||dfState.token!==token)return;
  /* 2. Pause suspense : la couture commence à luire. */
  dfAnim(seam,[{opacity:0},{opacity:.55,offset:.6},{opacity:.3}],
   240,"ease-in-out");
  await dfWait(240,token);
  if(!dfState||dfState.token!==token)return;
  /* 3. Elle vient au centre, plus grosse, et s'arrête. */
  await dfAnim(actor,[
   {transform:"translate("+mouth.x+"px,"+mouth.y+"px) scale("+sc+
    ") rotate(1.5deg)"},
   {transform:"translate("+centre.x+"px,"+(centre.y-30)+
    "px) scale("+(sc*1.2)+") rotate(-3deg)",offset:.68},
   {transform:"translate("+centre.x+"px,"+centre.y+
    "px) scale("+(sc*1.24)+") rotate(0deg)"}],
   540,"cubic-bezier(.3,.7,.25,1)");
  if(!dfState||dfState.token!==token)return;
  }
  /* 4. Suspense : silence, la couture brille de plus en plus,
        la boule frémit à peine. */
  dfEl("dfStep").textContent="Boule "+(n+1)+" sur 6 — qui est dedans ?";
  dfAnim(seam,[{opacity:.3},{opacity:.95,offset:.7},{opacity:1}],
   300,"ease-in");
  await dfAnim(actor,[
   {transform:"translate("+centre.x+"px,"+centre.y+"px) scale("+
    (sc*1.24)+") rotate(0deg)"},
   {transform:"translate("+centre.x+"px,"+(centre.y-3)+
    "px) scale("+(sc*1.26)+") rotate(.7deg)",offset:.45},
   {transform:"translate("+centre.x+"px,"+centre.y+"px) scale("+
    (sc*1.25)+") rotate(-.5deg)",offset:.75},
   {transform:"translate("+centre.x+"px,"+centre.y+"px) scale("+
    (sc*1.26)+") rotate(0deg)"}],300,"ease-in-out");
  if(!dfState||dfState.token!==token)return;
  /* 5. Elle s'ouvre doucement en deux : d'abord une fente,
        la lumière sort, puis les deux moitiés s'écartent
        pendant que le papier se déplie avec les noms. */
  dfEl("dfStep").textContent="Boule "+(n+1)+" sur 6 — ouverture";
  dfAnim(seam,[{opacity:1},{opacity:0}],420,"ease-out");
  dfAnim(glow,[
   {opacity:0,transform:"translate(-50%,-50%) scale(.3)"},
   {opacity:.95,transform:"translate(-50%,-50%) scale(.85)",offset:.45},
   {opacity:.55,transform:"translate(-50%,-50%) scale(1.12)"}],
   780,"ease-out");
  dfAnim(haut,[
   {transform:"translateY(0) rotate(0deg)",opacity:1},
   {transform:"translateY(-9px) rotate(-4deg)",opacity:1,offset:.32},
   {transform:"translateY(-86px) rotate(-24deg)",opacity:.96}],
   780,"cubic-bezier(.45,.05,.25,1)");
  dfAnim(bas,[
   {transform:"translateY(0) rotate(0deg)",opacity:1},
   {transform:"translateY(9px) rotate(3deg)",opacity:1,offset:.32},
   {transform:"translateY(86px) rotate(20deg)",opacity:.96}],
   780,"cubic-bezier(.45,.05,.25,1)");
  await dfAnim(paper,[
   {opacity:0,transform:"translate(-50%,-50%) perspective(700px) "+
    "rotateX(72deg) scale(.22)"},
   {opacity:0,transform:"translate(-50%,-50%) perspective(700px) "+
    "rotateX(64deg) scale(.3)",offset:.3},
   {opacity:1,transform:"translate(-50%,-50%) perspective(700px) "+
    "rotateX(26deg) scale(.78)",offset:.68},
   {opacity:1,transform:"translate(-50%,-50%) perspective(700px) "+
    "rotateX(0deg) scale(1)"}],
   780,"cubic-bezier(.3,.7,.25,1)");
  if(!dfState||dfState.token!==token)return;
  dfBurst(centre.x,centre.y,42);
  /* 6. On lit les noms, lumière douce derrière le papier. */
  await dfWait(560,token);
  if(!dfState||dfState.token!==token)return;
  /* 7. Le papier se replie, la boule se referme. */
  dfAnim(glow,[{opacity:.55},{opacity:0}],360,"ease-in");
  dfAnim(paper,[
   {opacity:1,transform:"translate(-50%,-50%) perspective(700px) "+
    "rotateX(0deg) scale(1)"},
   {opacity:0,transform:"translate(-50%,-50%) perspective(700px) "+
    "rotateX(66deg) scale(.26)"}],360,"cubic-bezier(.5,.05,.6,.4)");
  dfAnim(haut,[
   {transform:"translateY(-86px) rotate(-24deg)",opacity:.96},
   {transform:"translateY(0) rotate(0deg)",opacity:1}],
   360,"cubic-bezier(.5,.05,.6,.4)");
  await dfAnim(bas,[
   {transform:"translateY(86px) rotate(20deg)",opacity:.96},
   {transform:"translateY(0) rotate(0deg)",opacity:1}],
   360,"cubic-bezier(.5,.05,.6,.4)");
  if(!dfState||dfState.token!==token)return;
  actor.style.opacity="0";
  /* 8. La boule vole jusqu'à son emplacement dans le tableau. */
  var vide=dfEl("dfTree").querySelector(
   "[data-df-vide='"+seed+"']");
  var fly=dfEl("dfFly");
  if(vide){
   var r=vide.getBoundingClientRect();
   var cible={x:r.left+34,y:r.top+r.height/2};
   fly.style.opacity="1";
   await dfAnim(fly,[
    {transform:"translate("+centre.x+"px,"+centre.y+
     "px) scale("+(sc*1.26)+") rotate(0deg)",opacity:1},
    {transform:"translate("+((centre.x+cible.x)/2)+"px,"+
     (Math.min(centre.y,cible.y)-90)+"px) scale(.62) rotate(300deg)",
     opacity:1,offset:.55},
    {transform:"translate("+cible.x+"px,"+cible.y+
     "px) scale(.30) rotate(560deg)",opacity:1}],560);
   fly.style.opacity="0";}
  if(!dfState||dfState.token!==token)return;
  dfState.remplis[seed]=true;
  dfEl("dfTree").innerHTML=dfTreeHTML(paires,dfState.remplis);
  var carte=dfEl("dfTree").querySelector(
   "[data-df-quart='"+etape.quart+"']");
  if(carte){
   carte.classList.add("flash");
   var slot=carte.querySelector("[data-df-seed='"+seed+"']");
   if(slot)slot.classList.add("pop");
   setTimeout(function(){carte.classList.remove("flash");},900);}
  ["dfHalfHaut","dfHalfBas"].forEach(function(id){
   var h=dfEl(id);h.style.transform="";h.style.opacity="1";});
  ["dfPaper","dfGlow","dfSeam"].forEach(function(id){
   var x=dfEl(id);x.style.transform="";x.style.opacity="0";});
  await dfWait(140,token);
  if(!dfState||dfState.token!==token)return;}
 dfFin(token);}
function dfFin(token){
 if(!dfState||dfState.token!==token)return;
 dfState.token++;
 var paires=dfState.paires;
 paires.forEach(function(paire){
  paire.forEach(function(seed){dfState.remplis[seed]=true;});});
 /* Les boules déjà sorties de la sphère n'y reviennent pas. */
 dfResetActeur(true);
 dfEl("dfTree").innerHTML=dfTreeHTML(paires,dfState.remplis);
 var relecture=dfState.mode==="revoir";
 dfEl("dfStep").textContent=relecture
  ?"Tirage validé — relecture":"Tirage terminé";
 dfEl("dfRules").innerHTML=relecture
  ?"<b>C'est le tirage déjà validé.</b> Vous le revoyez en "+
   "film : rien n'a changé dans le tableau."
  :"<b>Les 4 quarts sont tirés.</b> "+
   "TS2 en haut, TS1 en bas, TS3 et TS4 dans les moitiés "+
   "opposées, "+tirageTextes().adversaires+
   " en face des têtes de série. "+
   "Rien n'est figé avant votre validation.";
 var par=BRACKET_STATE.parTaille[8]||{};
 var commence=!relecture&&Object.keys(par).some(function(id){
  return par[id]&&(par[id].etat==="encours"||
   par[id].etat==="termine");});
 var warn=dfEl("dfWarn");
 warn.hidden=!commence;
 if(commence)warn.textContent="Attention : des matchs du tableau "+
  "sont déjà lancés ou terminés. Valider ce tirage les remet "+
  "tous à zéro. Annuler, en haut, pourra défaire.";
 dfEl("dfPasser").hidden=true;
 dfEl("dfRevoir").hidden=false;
 dfEl("dfFermer").hidden=false;
 dfEl("dfFermer").textContent=relecture
  ?"Fermer":"Fermer sans valider";
 /* En relecture, pas de Valider : le tirage est déjà figé,
    le revoir ne doit rien remettre à zéro. */
 dfEl("dfValider").hidden=relecture;
 (relecture?dfEl("dfFermer"):dfEl("dfValider")).focus();}
function dfFermer(){
 if(dfState)dfState.token++;
 dfResetActeur();
 var film=dfEl("drawFilm");
 film.hidden=true;film.classList.remove("on");
 document.body.style.overflow="";}
function dfValider(){
 /* Jamais en relecture : revoir ne change rien. Le tirage
    n'existe qu'ici, après le film vu et ce clic. */
 if(!dfState||dfState.mode==="revoir"){dfFermer();return;}
 var paires=dfState.paires;
 BRACKET_STATE.tirage={paires:paires,valideA:Date.now()};
 BRACKET_STATE.parTaille[8]={};
 if(BRACKET_STATE.placements)
  delete BRACKET_STATE.placements[8];
 BRACKET_STATE.vue="principal";
 dfFermer();
 if(typeof bmClose==="function")bmClose();
 renderBracket();
 if(typeof refreshPool==="function")refreshPool();
 saveState();
 show("tirage");
 toast("Tirage validé et sauvegardé à l'instant : les quarts de "+
  "finale sont dans le tableau. Annuler, en haut, peut défaire "+
  "le tirage.",5600);}
function dfOuvrir(paires,mode){
 dfBuild();
 var animation=tirageAnimationChoisie();
 dfState={token:0,paires:paires,remplis:{},anims:[],mode:mode,
  animation:animation};
 var film=dfEl("drawFilm");
 film.classList.toggle("anim-sphere",animation==="sphere");
 film.classList.toggle("anim-vase",animation!=="sphere");
 film.hidden=false;film.classList.add("on");
 dfPlaceScene();if(animation==="sphere")dfSpherePlace();
 document.body.style.overflow="hidden";
 /* Première image peinte tout de suite, avant toute attente :
    annonce en très grand, arbre, étape. */
 dfJouer(dfState.paires);
 film.setAttribute("tabindex","-1");
 film.focus({preventScroll:true});}
function lancerTirageFilm(){
 dfOuvrir(tirageCalculer(),"nouveau");}
function revoirTirageFilm(){
 var paires=tiragePairesValides(BRACKET_STATE.tirage);
 if(!paires){lancerTirageFilm();return;}
 dfOuvrir(paires.map(function(p){return p.slice();}),"revoir");}
document.addEventListener("click",function(e){
 if(e.target.closest("[data-tirage-launch]"))lancerTirageFilm();});
document.addEventListener("keydown",function(e){
 var film=dfEl("drawFilm");
 if(e.key==="Escape"&&film&&!film.hidden)dfFermer();});
/* Film construit d'avance, photos chargées : au clic, il est
   déjà là, plein écran, sans délai. */
dfBuild();
window.addEventListener("resize",function(){
 var film=dfEl("drawFilm");
 if(film&&!film.hidden&&dfState){dfPlaceScene();
  if(dfState.animation==="sphere")dfSpherePlace();}});

/* ---------- Réinitialiser un match lancé, partout ----------
   Poules, Tableau final, Planning : même geste, même
   confirmation courte. Le match s'arrête, score, chrono,
   piste et balles repartent à zéro, il redevient « à
   lancer », l'ordre se recalcule tout seul. Sauvegarde
   immédiate, Annuler en haut peut défaire la réinitialisation. */
var resetMatchFn=null;

/* ---------- Lancement : jamais en silence si un joueur n'est
   pas pointé présent (pas de point vert). Alerte claire qui
   nomme les absents ; « Marquer présents et lancer » les pointe
   présents (point vert partout) puis lance, « Annuler » ne
   lance rien. Même règle Poules, Tableau final et Planning. */
var presenceLancementFn=null;
function joueursSansPointVert(teamIds){
 var out=[];
 (teamIds||[]).filter(Boolean).forEach(function(id){
  [0,1].forEach(function(idx){
   var cle=id+"-"+idx;
   if(typeof convEtat!=="function"||convEtat(cle)!=="vert")
    out.push({cle:cle,nom:fmtNom(idx?T(id).p2:T(id).p1)});});});
 return out;}
function demanderPresenceAvantLancement(teamIds,label,fn){
 var absents=joueursSansPointVert(teamIds);
 if(!absents.length){fn();return;}
 var ov=document.getElementById("presenceOverlay");
 if(!ov){
  ov=document.createElement("div");
  ov.className="reset-overlay presence-overlay";
  ov.id="presenceOverlay";ov.hidden=true;
  ov.innerHTML="<section class='reset-panel presence-panel' "+
   "role='alertdialog' aria-modal='true' "+
   "aria-labelledby='presenceTitle'>"+
   "<h3 id='presenceTitle'></h3><p id='presenceTexte'></p>"+
   "<ul class='presence-list' id='presenceListe'></ul>"+
   "<p>Ils seront pointés présents (point vert) et le match "+
   "partira. Sinon, annulez : rien ne sera lancé.</p>"+
   "<div class='reset-btns'>"+
   "<button type='button' class='reset-garder' "+
   "id='presenceAnnuler'>Annuler</button>"+
   "<button type='button' class='presence-lancer' "+
   "id='presenceLancer'>Marquer présents et lancer</button>"+
   "</div></section>";
  document.body.appendChild(ov);
  function fermerPresence(){
   ov.hidden=true;presenceLancementFn=null;}
  ov.addEventListener("click",function(e){
   if(e.target===ov)fermerPresence();});
  ov.addEventListener("keydown",function(e){
   if(e.key==="Escape")fermerPresence();});
  document.getElementById("presenceAnnuler")
   .addEventListener("click",fermerPresence);
  document.getElementById("presenceLancer")
   .addEventListener("click",function(){
    var f=presenceLancementFn;
    var cles=ov.getAttribute("data-cles").split(" ");
    ov.hidden=true;presenceLancementFn=null;
    if(typeof CONV_STATE!=="undefined"&&CONV_STATE){
     if(!CONV_STATE.presences)CONV_STATE.presences={};
     if(!CONV_STATE.confirmations)CONV_STATE.confirmations={};
     cles.forEach(function(cle){
      if(!CONV_STATE.confirmations[cle])
       CONV_STATE.confirmations[cle]=Date.now();
      CONV_STATE.presences[cle]=Date.now();});}
    if(typeof renderTeams==="function"){
     var rech=document.getElementById("teamSearch");
     renderTeams(rech?rech.value:"");}
    if(typeof renderConvocation==="function")renderConvocation();
    if(f)f();});}
 ov.setAttribute("data-cles",
  absents.map(function(a){return a.cle;}).join(" "));
 document.getElementById("presenceTitle").textContent=
  absents.length>1?"Joueurs pas encore présents"
  :"Joueur pas encore présent";
 document.getElementById("presenceTexte").textContent=label+
  (absents.length>1
   ?" : ces joueurs n'ont pas leur point vert « présent » :"
   :" : ce joueur n'a pas son point vert « présent » :");
 document.getElementById("presenceListe").innerHTML=
  absents.map(function(a){
   return "<li><span class='presence-dot' aria-hidden='true'>"+
    "</span>"+a.nom+"</li>";}).join("");
 presenceLancementFn=fn;
 ov.hidden=false;
 document.getElementById("presenceAnnuler").focus();}
function demanderResetMatch(label,fn){
 var ov=document.getElementById("resetOverlay");
 if(!ov){
  ov=document.createElement("div");
  ov.className="reset-overlay";ov.id="resetOverlay";ov.hidden=true;
  ov.innerHTML="<section class='reset-panel' role='dialog' "+
   "aria-modal='true' aria-labelledby='resetTitle'>"+
   "<h3 id='resetTitle'>Réinitialiser ce match ?</h3>"+
   "<p id='resetTexte'></p>"+
   "<div class='reset-btns'>"+
   "<button type='button' class='reset-garder' id='resetGarder'>"+
   "Garder le match</button>"+
   "<button type='button' class='reset-oui' id='resetOui'>"+
   "Oui, réinitialiser</button></div></section>";
  document.body.appendChild(ov);
  ov.addEventListener("click",function(e){
   if(e.target===ov){ov.hidden=true;resetMatchFn=null;}});
  document.getElementById("resetGarder").addEventListener("click",
   function(){ov.hidden=true;resetMatchFn=null;});
  document.getElementById("resetOui").addEventListener("click",
   function(){
    ov.hidden=true;
    var f=resetMatchFn;resetMatchFn=null;
    if(f)f();});}
 document.getElementById("resetTexte").textContent=label+
  " s'arrête : score, chronomètre, piste et balles repartent "+
  "à zéro, et le match redevient « à lancer ». Les matchs "+
  "qui dépendent de ce résultat (tour suivant, matchs de "+
  "classement) sont aussi remis à lancer. L'ordre se "+
  "recalcule tout seul. Annuler, en haut, pourra défaire "+
  "cette réinitialisation.";
 resetMatchFn=fn;
 ov.hidden=false;
 document.getElementById("resetGarder").focus();}
function bracketEffacerMatch(id){
 bracketSetMatch(id,{etat:null,score:null,winner:null,wo:false,
  abandon:false,balles:false,piste:null,lanceA:null,duree:null,
  format:null,finiA:null});}
function bracketAvalIds(idsDepart){
 /* Tous les matchs qui dépendent, directement ou non, d'un
    résultat effacé : vainqueur/perdant vers tour suivant ou
    matchs de classement. */
 var defs=bracketDefs(BRACKET_STATE.taille).tous;
 var vus={},file=idsDepart.slice(),aval=[];
 idsDepart.forEach(function(id){vus[id]=true;});
 while(file.length){
  var cur=file.shift();
  defs.forEach(function(d){
   if(vus[d.id])return;
   var depend=[d.a,d.b].some(function(src){
    return src&&(src.type==="winner"||src.type==="loser")&&
     src.match===cur;});
   if(depend){vus[d.id]=true;aval.push(d.id);file.push(d.id);}});}
 return aval;}
function bracketResetAval(idsDepart){
 var n=0;
 bracketAvalIds(idsDepart).forEach(function(id){
  var st=bracketStateMatch(BRACKET_STATE.taille,id);
  if(st.etat==="encours"||st.etat==="termine"){
   bracketEffacerMatch(id);n++;}});
 return n;}
function reinitialiserMatchPoule(letter,id,phase){
 var ctx=poolCtx(phase||1);
 var s=resolvePool(letter,ctx.pools,ctx.state).filter(function(x){
  return x.id===id;})[0];
 if(!s)return;
 if(s.etat!=="encours"&&s.etat!=="termine"){
  toast("Rien à supprimer : ce match n'a pas encore de score.");
  return;}
 ctx.state[letter].m[id]={etat:"attente",score:null,wo:false,
  abandon:false,winner:null,balles:false,lanceA:null,duree:null,
  piste:null,a:null,b:null,format:null,finiA:null};
 if(poolScoreOpen===letter+"-"+id)poolScoreOpen=null;
 if(poolLancerOpen===letter+"-"+id)poolLancerOpen=null;
 if(poolPisteOpen===letter+"-"+id)poolPisteOpen=null;
 if(poolSelWinner&&poolSelWinner.letter===letter&&
    poolSelWinner.matchId===id)poolSelWinner=null;
 /* Conséquences aval : le classement de poule change, donc
    les qualifiés peuvent changer. Tout match du tableau ou
    du barrage déjà lancé/terminé avec un qualifié de poule
    repart à lancer, ainsi que sa suite. En poules-poules,
    la 2e phase lancée/terminée repart aussi à lancer. */
 var aval=0;
 if(ctx.phase===1&&typeof poulesPuisPoules==="function"&&
    poulesPuisPoules()&&typeof POOL2_STATE!=="undefined"){
  Object.keys(POOL2_STATE||{}).forEach(function(l2){
   var mm=POOL2_STATE[l2]&&POOL2_STATE[l2].m||{};
   Object.keys(mm).forEach(function(mid){
    if(mm[mid].etat==="encours"||mm[mid].etat==="termine"){
     mm[mid]={etat:"attente",score:null,wo:false,abandon:false,
      winner:null,balles:false,lanceA:null,duree:null,piste:null,
      a:null,b:null,format:null,finiA:null};aval++;}});});}
 var f=BRACKET_STATE.format;
 if(f&&!f.direct){
  var departs=[];
  bracketDefs(BRACKET_STATE.taille).tous.forEach(function(d){
   var dependPoule=[d.a,d.b].some(function(src){
    return src&&(src.type==="second"||
     (src.type==="entrant"&&src.seed>(f.tetes||0)));});
   if(dependPoule)departs.push(d.id);});
  departs.forEach(function(mid){
   var st=bracketStateMatch(BRACKET_STATE.taille,mid);
   if(st.etat==="encours"||st.etat==="termine"){
    bracketEffacerMatch(mid);aval++;}});
  aval+=bracketResetAval(departs);}
 refreshPool();
 if(typeof renderBracket==="function")renderBracket();
 if(typeof renderPlanning==="function")renderPlanning();
 saveState();
 toast("Poule "+letter+(ctx.phase===2?" (2e phase)":"")+" · M"+s.num+" réinitialisé : score, "+
  "chronomètre, piste et balles à zéro, prêt à relancer"+
  (aval?" ; "+aval+" match"+(aval>1?"s":"")+" en aval remis à lancer":"")+
  ". Sauvegardé à l'instant, Annuler peut défaire.",5600);}
function reinitialiserMatchTableau(id){
 var r=bmResolved(id).r;
 if(!r||(r.etat!=="encours"&&r.etat!=="termine"))return;
 bracketEffacerMatch(id);
 var aval=bracketResetAval([id]);
 if(bmOpen&&bmOpen.id===id)bmClose();
 renderBracket();
 if(typeof refreshPool==="function")refreshPool();
 if(typeof renderPlanning==="function")renderPlanning();
 saveState();
 toast(r.def.label+" réinitialisé : score, "+
  "chronomètre, piste et balles à zéro, prêt à relancer"+
  (aval?" ; "+aval+" match"+(aval>1?"s":"")+" en aval remis à lancer":"")+
  ". Sauvegardé à l'instant, Annuler peut défaire.",5600);}



/* ================= Paramètres du tournoi sélectionné =================
   Bouton discret dans la barre du tournoi sélectionné, présent sur
   Équipes, Poules, Tableau final et Planning. Chaque changement
   est sauvegardé à l'instant et recalcule Poules, Tableau et
   Planning. Les matchs déjà lancés ou terminés ne sont jamais
   effacés : un avertissement clair le dit dans le panneau. */
function tournoiParamsStockes(key){
 var d=tournoiDetails.byId[key];
 return d&&d.params?d.params:null;}
function appliquerParamsStockes(){
 /* Les corrections d'identité vivent dans params, sous la clé
    stable : rebuildTournois les réapplique sur des copies, la
    base Moja n'est jamais réécrite. Annuler en haut restaure
    donc exactement l'état d'avant. */
 rebuildTournois();}
function tpMatchsCommences(){
 var n=0;
 poolLettres().forEach(function(l){
  var m=POOL_STATE[l]&&POOL_STATE[l].m||{};
  Object.keys(m).forEach(function(id){
   if(m[id].etat==="encours"||m[id].etat==="termine")n++;});});
 var par=BRACKET_STATE.parTaille[BRACKET_STATE.taille]||{};
 Object.keys(par).forEach(function(id){
  if(par[id]&&(par[id].etat==="encours"||
     par[id].etat==="termine"))n++;});
 return n;}
function tpSegHTML(champ,options,valeur){
 return "<div class='tp-seg' data-tp-seg='"+champ+"'>"+
  options.map(function(o){
   var v=Array.isArray(o)?o[0]:o,lab=Array.isArray(o)?o[1]:o;
   return "<button type='button' data-tp-val='"+v+"'"+
    " aria-pressed='"+(v===valeur)+"'"+
    (v===valeur?" class='on'":"")+">"+lab+"</button>";}).join("")+
  "</div>";}
function tpSelectHTML(champ,options,valeur,label){
 return "<select data-tp-field='"+champ+"' aria-label='"+label+"'>"+
  options.map(function(o){
   var v=Array.isArray(o)?o[0]:o,lab=Array.isArray(o)?o[1]:o;
   return "<option value='"+v+"'"+
    (v===valeur?" selected":"")+">"+lab+"</option>";}).join("")+
  "</select>";}
function ouvrirParamsTournoi(){
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 if(!t){toast("Ouvrez d'abord un tournoi dans Calendrier, vue Liste.");return;}
 var ov=document.getElementById("tpOverlay");
 if(!ov){
  ov=document.createElement("div");
  ov.className="tp-overlay";ov.id="tpOverlay";ov.hidden=true;
  document.body.appendChild(ov);
  ov.addEventListener("click",function(e){
   if(e.target===ov)ov.hidden=true;
   var re=e.target.closest("[data-tp-reimport]");
   if(re){reimporterMoja(re);return;}
   var b=e.target.closest("[data-tp-seg] button");
   if(b)tpAppliquer(b.closest("[data-tp-seg]")
    .getAttribute("data-tp-seg"),b.getAttribute("data-tp-val"));});
  ov.addEventListener("change",function(e){
   var f=e.target.closest("[data-tp-field]");
   if(f)tpAppliquer(f.getAttribute("data-tp-field"),f.value);});}
 var genre=t.genre==="Hommes"?"Messieurs":t.genre||"Messieurs";
 var pistes=String(pistesTournoi(t)||poolNbPistes());
 var formatDef=document.getElementById("defFormat");
 var formatVal=t.formatMatch||
  (formatDef?matchFormatCode(formatDef.value):"D2");
 var commences=tpMatchsCommences();
 var grandeTp=bracketFormatNormalise(
  bracketFormatTournoi(t)).grandeFormule;
 var avecPoulesTp=grandeTp==="poules-tableau";
 function row(lab,inner){
  return "<div class='tp-row'><span class='tp-lab'>"+lab+
   "</span><div>"+inner+"</div></div>";}
 ov.innerHTML="<section class='tp-panel' role='dialog' "+
  "aria-modal='true' aria-labelledby='tpTitle'>"+
  "<h3 id='tpTitle'>Paramètres du tournoi</h3>"+
  "<p class='tp-sub'>"+tournoiNom(t)+" — chaque changement est "+
  "sauvegardé à l'instant, Poules, Tableau final et Planning "+
  "se recalculent tout seuls.</p>"+
  "<p class='tp-warn' id='tpWarn'"+(commences?"":" hidden")+">"+
  (commences?commences+" match"+(commences>1?"s":"")+
   " déjà lancé"+(commences>1?"s":"")+" ou terminé"+
   (commences>1?"s":"")+" : ils ne sont jamais effacés. "+
   "Vos changements s'appliquent aux matchs à venir ; "+
   "vérifiez le Planning après un changement de pistes, "+
   "de qualifiés ou de classement des poules.":"")+"</p>"+
  row("Nombre de pistes",tpSegHTML("pistes",
   OPT_TERRAINS.map(function(o){return[o[0],o[2]];}),pistes))+
  row("Heure de début",
   "<input type='time' data-tp-field='heureDebut' value='"+
   (t.heureDebut||"09:30")+"' aria-label='Heure de début du tournoi'>")+
  row("Catégorie",tpSegHTML("cat",OPT_CAT,t.cat))+
  row("Genre",tpSegHTML("genre",OPT_SEXE,genre))+
  row("Club",tpSelectHTML("club",
   ["Carré Padel","Aldea Padel","Coquelicot Padel",
    ["Tennis & Padel Ozoir","Tennis Padel Ozoir"],
    "USC Lésigny"],t.club==="Tennis Padel Ozoir"
    ?"Tennis & Padel Ozoir":t.club,"Club du tournoi"))+
  row("Date","<input type='date' data-tp-field='date' value='"+
   t.date+"' aria-label='Jour du tournoi'>")+
  (avecPoulesTp?row("Qualifiés par poule",tpSegHTML("qualifies",
   [["1","1er seulement"],["2","1er et 2e"]],
   String(t.qualifies||segValue("segQualifies")||"1"))):"")+
  (avecPoulesTp?row("Meilleurs seconds qualifiés",tpSegHTML("meilleursSeconds",
   [0,1,2,4].filter(function(v){
     return v<=Math.max(nbPoules(
      bracketFormatTournoi(t).poules),1);})
    .map(function(v){return[String(v),v===0?"Aucun":String(v)];}),
   String(t.meilleursSeconds!=null&&t.meilleursSeconds!==""
    ?t.meilleursSeconds:segValue("segMeilleurs")||"0"))):"")+
  ((+t.meilleursSeconds||+segValue("segMeilleurs")||0)>0
   ?row("Départage des meilleurs seconds",
     tpSegHTML("meilleursMode",[["goal","Au goal-average"],
      ["match","Match entre les deuxièmes"],
      ["tirage","Tirage au sort"]],
      t.meilleursMode||segValue("segDepartage")||"goal"))+
    ((t.meilleursMode||segValue("segDepartage"))==="match"
     ?row("Format du match de barrage",
       tpSegHTML("meilleursFormat",[["stb","Super tie-break"],
        ["set4","Set de 4 jeux"],["set6","Set de 6 jeux"],
        ["set9","Set de 9 jeux"]],
        t.meilleursFormat||segValue("segDepartageFormat")||"stb"))
     :"")
   :"")+
  (avecPoulesTp?row("Matchs de classement des poules",
   tpSegHTML("matchsClassement",
    [["oui","Oui"],["non","Non"]],
    t.matchsClassement==="oui"?"oui":"non")):"")+
  row("Format de match par défaut",tpSelectHTML("formatMatch",
   OPT_MATCH,formatVal,"Format de match par défaut"))+
  row("Joueurs Moja","<button type='button' class='match-reset' "+
   "data-tp-reimport aria-label='Réimporter les joueurs "+
   "depuis Moja'>Réimporter</button>")+
  "<p class='tp-note' id='tpNote'></p>"+
  "<button type='button' class='tp-close' id='tpClose'>Fermer</button>"+
  "</section>";
 ov.hidden=false;
 document.getElementById("tpClose").addEventListener("click",
  function(){ov.hidden=true;});
 document.getElementById("tpClose").focus();}
function tpAppliquer(champ,valeur){
 tpAppliquerInterne(champ,valeur);}
function tpAppliquerInterne(champ,valeur){
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 if(!t)return;
 var ancienneCle=openTournoiKey;
 if(champ==="genre"&&valeur==="Messieurs")valeur="Hommes";
 if(champ==="club"&&valeur==="Tennis Padel Ozoir")
  valeur="Tennis & Padel Ozoir";
 t[champ]=valeur;
 if(champ==="heureDebut")t.moment="";
 if(champ==="pistes")t.terrains=valeur;








 if(champ==="heureDebut"){
  var hd=document.getElementById("heureDebut");
  if(hd)hd.value=valeur;}
 if(champ==="date"){
  var dt=document.getElementById("dateT");
  if(dt)dt.value=valeur;}
 if(champ==="club"){
  var lieu=document.getElementById("lieu");
  if(lieu)Array.prototype.forEach.call(lieu.options,function(o){
   if(o.value.indexOf(valeur)===0)lieu.value=o.value;});}
 
 /* Clé stable : elle ne change jamais quand Yann corrige
    club, catégorie, genre, date ou période. Compartiment,
    équipes, scores, paiements et indemnités restent attachés
    au même tournoi, sans migration ni perte. */
 var detail=tournoiDetailFor(openTournoiKey);
 if(!detail.params)detail.params={};
 if(!detail.params._base)detail.params._base=openTournoiKey;
 ["cat","genre","club","date","moment","heureDebut","pistes",
  "terrains","qualifies","matchsClassement","formatMatch",
   "meilleursSeconds","meilleursMode","meilleursFormat"]
  .forEach(function(k){if(t[k]!=null)detail.params[k]=t[k];});
 var creeTp=CREATED_TOURNOIS.filter(function(x){
  return calTournoiKey(x)===openTournoiKey;})[0];
 if(creeTp)["cat","genre","club","date","moment","heureDebut"]
  .forEach(function(k){if(t[k]!=null)creeTp[k]=t[k];});
 rebuildTournois();
 t=calTournoiByKey(openTournoiKey)||t;
 if(typeof bracketSyncFormat==="function")
  bracketSyncFormat(bracketFormatTournoi(t));
 renderOpenTournoi();
 if(typeof renderMesTournois==="function")renderMesTournois();
 if(typeof renderCalendar==="function")renderCalendar();
 indAllocCache=null;
 if(typeof renderIndemnites==="function")renderIndemnites();
 if(typeof renderMesClubs==="function")renderMesClubs();
 if(typeof renderTV==="function")renderTV();
 if(typeof renderConvocation==="function")renderConvocation();
 refreshPool();
 renderBracket();
 if(typeof renderClassementFinal==="function")
  renderClassementFinal();
 updateCreation();
 var ov=document.getElementById("tpOverlay");
 if(ov&&!ov.hidden){
  ouvrirParamsTournoi();
  var note2=document.getElementById("tpNote");
  if(note2)note2.textContent="Sauvegardé à l'instant · partout à jour, "+
   "Poules, Tableau final et Planning recalculés.";}
 saveState();}
document.addEventListener("click",function(e){
 if(e.target.closest("[data-tp-open]"))ouvrirParamsTournoi();});
document.addEventListener("keydown",function(e){
 var ov=document.getElementById("tpOverlay");
 if(e.key==="Escape"&&ov&&!ov.hidden)ov.hidden=true;});

function renderClassementFinal(){
 /* La Vue TV suit l'état réel, jamais de faux matchs. */
 if(typeof renderTV==="function")renderTV();
 if(typeof renderVueJoueur==="function")renderVueJoueur();
 if(typeof renderStats==="function")renderStats();
 var zone=document.getElementById("finalRankZone");
 var boutonsCf=document.querySelectorAll(
  "[data-cf-export],[data-cf-copy]");
 if(!TEAMS.length){
  boutonsCf.forEach(function(b){b.disabled=true;});
  if(zone)zone.innerHTML="<p class='eq-vide'>Aucune équipe "+
   "constituée dans ce tournoi pour le moment.</p>";
  return;}
 if(!zone)return;
 var data=classementFinalData();
 if(!data){zone.innerHTML="";return;}
 boutonsCf.forEach(function(b){b.disabled=data.connues===0;});
 var tranche=data.N<=8?"4 à 8":data.N<=12?"9 à 12":
  data.N<=16?"13 à 16":data.N<=20?"17 à 20":
  data.N<=24?"21 à 24":data.N<=28?"25 à 28":"29 à 32 et +";
 zone.innerHTML=
  "<div class='cf-summary'><b>"+data.connues+" place"+
  (data.connues>1?"s":"")+" connue"+(data.connues>1?"s":"")+
  " sur "+data.N+"</b>"+
  "<span>Barème "+data.cat+(data.cat==="P500"?" "+data.genre:
   " · "+tranche+" paires")+
  " · points par joueur, guide FFT 2027</span>"+
  (data.partage?"<span>Places "+data.partage+" : pas de "+
   "classement des poules (Non), rang partagé au rang le "+
   "moins favorable, mêmes points pour toutes.</span>":"")+
  "</div><div class='cf-list'>"+
  data.rows.map(function(r){
   var podium=r.etat==="connu"&&r.place<=3;
   return "<div class='cf-row "+r.etat+(podium?" podium":"")+"'>"+
    "<span class='cf-place"+(r.placeLabel?" partage":"")+"'>"+
    (r.placeLabel||r.place)+"</span>"+
    "<div class='cf-names'>"+(r.team
     ?r.team.lignes.map(function(l,i){
       return "<b"+(r.team.teamId
        ?nomClicAttrs(r.team.teamId,i,l):"")+">"+l+"</b>";}).join("")
     :"<span class='cf-attente'>Pas encore connu</span>")+
    "<p class='cf-detail'>"+r.detail+"</p></div>"+
    "<div class='cf-points'><b>"+
    (r.points==null?"—":r.points+" pts")+"</b>"+
    "<span>par joueur</span></div></div>";}).join("")+
  "</div>";}
/* Points gagnés, barème officiel du guide FFT 2027 déjà dans
   le Règlement : catégorie, nombre de paires, rang final. */
function cfPoints(cat,genre,N,place){
 if(typeof REG_BAREMES==="undefined")return null;
 if(cat==="P500"){
  var t=REG_BAREME_P500[genre==="Dames"?"Dames":"Messieurs"];
  return t[Math.min(place,32)-1];}
 var bareme=REG_BAREMES[cat]||REG_BAREMES.P250;
 var tranche=N<=8?0:N<=12?1:N<=16?2:N<=20?3:N<=24?4:N<=28?5:6;
 var v=bareme[Math.min(place,32)-1][tranche];
 return v==null?0:v;}
/* Classement final vivant : lu dans l'état réel des poules et
   du tableau, jamais un état séparé. Une place se remplit dès
   que le match qui la décide est terminé. */
function classementFinalData(){
 if(typeof BRACKET_STATE==="undefined"||!BRACKET_STATE||
    !BRACKET_STATE.format)return null;
 var f=BRACKET_STATE.format,N=f.equipes||20,B=BRACKET_STATE.taille;
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 var cat=(t&&t.cat)||f.cat||"P250";
 var genre=t?(t.genre==="Hommes"?"Messieurs":
  t.genre||"Messieurs"):"Messieurs";
 var rows=[];
 for(var p=1;p<=N;p++)rows.push({place:p,placeLabel:null,
  team:null,etat:"avenir",detail:"À venir",
  points:cfPoints(cat,genre,N,p)});
 function poser(place,team,etat,detail,placeLabel,pointsPlace){
  if(place<1||place>N)return;
  var r=rows[place-1];
  r.team=team;r.etat=etat;r.detail=detail;
  if(placeLabel)r.placeLabel=placeLabel;
  if(pointsPlace)r.points=cfPoints(cat,genre,N,pointsPlace);}
 function poserMatch(r,x,y){
  if(!r)return;
  var score=r.st&&r.st.wo?" par WO":
   r.st&&r.st.score?" "+r.st.score:"";
  if(r.etat==="termine"&&r.winner){
   poser(x,r.winner,"connu",r.def.label+" : gagné"+score);
   poser(y,r.loser,"connu",r.def.label+" : perdu"+score);}
  else if(r.a&&r.b){
   var detail=(r.etat==="encours"?"Match en cours : ":"À jouer : ")+
    r.a.plain+" contre "+r.b.plain;
   poser(x,null,"encours",detail);
   poser(y,null,"encours",detail);}
  else{
   poser(x,null,"avenir","À venir : "+r.def.label);
   poser(y,null,"avenir","À venir : "+r.def.label);}}
 if(f.grandeFormule==="poules-poules"){
  if(POOL2_FAITE){
   var lignes2=[];
   poolLettres(POOLS2).forEach(function(l){
    var sl2=resolvePool(l,POOLS2,POOL2_STATE);
    var finie2=sl2.length>0&&sl2.every(function(x){
     return x.etat==="termine";});
    poolStandings(l,POOLS2,POOL2_STATE).forEach(function(st,i){
     lignes2.push({id:st.id,lettre:l,rang:i+1,pts:st.pts,
      sets:st.sets,jeux:st.jeux,finie:finie2});});});
   lignes2.sort(function(a,b){
    return a.rang-b.rang||b.pts-a.pts||b.sets-a.sets||
     b.jeux-a.jeux||a.lettre.localeCompare(b.lettre);});
   var toutesFinies=lignes2.length>0&&
    lignes2.every(function(x){return x.finie;});
   lignes2.slice(0,N).forEach(function(e,i){
    var team2=T(e.id);
    poser(i+1,{teamId:e.id,lignes:[fmtNom(team2.p1),fmtNom(team2.p2)],
      plain:teamPlain(e.id)},
     toutesFinies?"connu":"encours",
     (toutesFinies?"":"Provisoire : ")+"2e phase, poule "+
      e.lettre+", "+e.rang+(e.rang===1?"er":"e")+
      " — "+e.pts+" pts, sets "+(e.sets>0?"+":"")+e.sets+
      ", jeux "+(e.jeux>0?"+":"")+e.jeux);
    if(!toutesFinies)rows[i].points=null;});}
  var connues2=rows.filter(function(r){
   return r.etat==="connu";}).length;
  return{rows:rows,N:N,cat:cat,genre:genre,connues:connues2,
   partage:null,
   titre:t?tournoiNom(t)+" — "+tdDateComplete(t):cat};}
 var data=bracketResolve(B);
 poserMatch(data.resolu.f1,1,2);
 data.defs.classement.concat(data.defs.grille).forEach(function(d){
  var m=d.label.match(/Places (\d+) et (\d+)/);
  if(m)poserMatch(data.resolu[d.id],+m[1],+m[2]);});
 var partage=null;
 var fCf=BRACKET_STATE.format||{};
 if(classementPoulesActif()&&!fCf.direct&&(N-B)%2===1&&
    poolLettres().length&&phase1Terminee()){
  var elim1=[];
  poolLettres().forEach(function(l){
   poolStandings(l).slice(fCf.qualifies||1).forEach(function(st,i){
    if(meilleursSecondsQualifies(fCf).map(function(c){
      return c.id;}).indexOf(st.id)<0)
     elim1.push({id:st.id,lettre:l,rang:(fCf.qualifies||1)+i+1});});});
  elim1.sort(function(a,b){
   return a.rang-b.rang||a.lettre.localeCompare(b.lettre);});
  if(elim1.length===N-B){
   var dernier1=elim1[elim1.length-1];
   var team1=T(dernier1.id);
   poser(N,{teamId:dernier1.id,lignes:[fmtNom(team1.p1),fmtNom(team1.p2)],
    plain:teamPlain(dernier1.id)},"connu",
    "Poule "+dernier1.lettre+", "+dernier1.rang+"e — "+
    (N-B===1?"seule équipe de classement des poules"
     :"dernière équipe de classement des poules, exemptée (nombre impair)"));}}
 /* Équipes de poule sans classement des poules (Non par
    défaut) : aucun match, rang partagé au rang le moins
    favorable. Elles apparaissent quand même, poule par poule,
    au fur et à mesure du classement de leur poule. */
 if(!fCf.direct&&!classementPoulesActif()&&N>B&&
    poolLettres().length){
  partage=(B+1)+" à "+N;
  var nbQ=fCf.qualifies||poolNbQualifies(),eliminees=[];
  var idsMeilleursCf=fCf.meilleurs
   ?meilleursSecondsQualifies(fCf)
     .map(function(c){return c.id;}):[];
  poolLettres().forEach(function(l){
   var slotsCf=resolvePool(l);
   var terminee=slotsCf.length>0&&slotsCf.every(function(s){
    return s.etat==="termine";});
   poolStandings(l).slice(nbQ).forEach(function(s,i){
    if(idsMeilleursCf.indexOf(s.id)>=0)return;
    eliminees.push({id:s.id,poule:l,rang:nbQ+i+1,
     terminee:terminee});});});
  eliminees.sort(function(a,b){
   return a.rang-b.rang||a.poule.localeCompare(b.poule);});
  eliminees.slice(0,N-B).forEach(function(e,i){
   var team=T(e.id);
   /* Poule pas terminée : provisoire seulement, ni place ni
      points définitifs — elle peut encore se qualifier. */
   poser(B+1+i,
    {teamId:e.id,lignes:[fmtNom(team.p1),fmtNom(team.p2)],
     plain:teamPlain(e.id)},
    e.terminee?"partage":"encours",
    e.terminee
     ?"Poule "+e.poule+", "+e.rang+(e.rang===1?"er":"e")+
      " — pas de classement des poules, rang partagé"
     :"Provisoire : poule "+e.poule+" pas terminée, "+
      "actuellement "+e.rang+(e.rang===1?"er":"e")+
      " — place pas encore acquise",
    (B+1)+"–"+N,e.terminee?N:null);
   if(!e.terminee)rows[B+i].points=null;});}
 var connues=rows.filter(function(r){
  return r.etat==="connu"||r.etat==="partage";}).length;
 return{rows:rows,N:N,cat:cat,genre:genre,connues:connues,
  partage:partage,
  titre:t?tournoiNom(t)+" — "+tdDateComplete(t):cat};}
function classementFinalTexte(data){
 var lignes=["Classement final — "+data.titre,
  "Barème "+data.cat+" · points par joueur",""];
 data.rows.forEach(function(r){
  lignes.push((r.placeLabel||r.place)+". "+
   (r.team?r.team.plain:"Pas encore connu")+" — "+
   (r.points==null?"—":r.points+" pts")+
   " ("+r.detail+")");});
 return lignes.join("\n");}
document.addEventListener("click",function(e){
 var exp=e.target.closest("[data-cf-export]");
 var cop=e.target.closest("[data-cf-copy]");
 if(!exp&&!cop)return;
 var data=classementFinalData();
 if(!data||!TEAMS.length||data.connues===0){
  toast("Rien à exporter pour le moment : aucune place connue.");
  return;}
 if(exp){
  var csv="Place;Joueur 1;Joueur 2;Points par joueur;Détail\n"+
   data.rows.map(function(r){
    return [(r.placeLabel||r.place),
     r.team?r.team.lignes[0]:"Pas encore connu",
     r.team?r.team.lignes[1]:"",
     r.points==null?"":r.points,r.detail]
     .map(function(v){
      return "\""+String(v).replace(/"/g,"\"\"")+"\"";})
     .join(";");}).join("\n");
  var blob=new Blob(["\ufeff"+csv],
   {type:"text/csv;charset=utf-8"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="classement-final-"+data.cat.toLowerCase()+".csv";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
  toast("Classement exporté en fichier sur cet appareil. "+
   "Rien n'a été envoyé.",5200);return;}
 var texte=classementFinalTexte(data);
 function fait(){
  toast("Classement copié : collez-le où vous voulez le "+
   "partager. Rien n'a été envoyé.",5200);}
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(texte).then(fait,function(){
   toast("Copie impossible sur cet appareil.");});
 else{
  var ta=document.createElement("textarea");
  ta.value=texte;document.body.appendChild(ta);
  ta.select();
  try{document.execCommand("copy");fait();}
  catch(err){toast("Copie impossible sur cet appareil.");}
  ta.remove();}});

/* Convocation du tournoi sélectionné uniquement :
   Convoquer / Relancer / Résultats / Message libre en haut.
   Chaque groupe tient en une ligne compacte pliée par défaut
   (titre, nombre de joueurs, heure, Envoyer) ; Destinataires
   se déplie pour cocher/décocher un par un (Prénom NOM en
   entier), ajouter un joueur et voir l'aperçu en copie cachée.
   Après l'envoi, annotation verte « Envoyé » avec le jour et
   l'heure à la seconde, et Renvoyer reste possible. Aucun
   envoi sans le clic de Yann ; maquette, rien ne part.
   Ses choix sont sauvegardés à l'instant, comme tout le reste. */
/* État de convocation de chaque joueur, sauvegardé :
   envois[joueur] = jour et heure d'envoi, à la seconde ;
   confirmations[joueur] = jour et heure de confirmation.
   Exemple de départ : les poules sont convoquées, 3 joueurs
   sont en attente, les têtes de série pas encore convoquées. */
function convSeedEnvois(){return {};}
function convSeedConfirmations(){return {};}
var CONV_STATE=convNormalise(null);
function convNormalise(x){
 var d={mode:"convoquer",heures:{},decoches:{},ajoutes:{},jetons:{},
  prepares:{},envois:convSeedEnvois(),confirmations:null,
  presences:{},
  libreObjet:"",libreTexte:"",libreCible:"tous",
  resultatJoueur:"1-0"};
 d.confirmations=convSeedConfirmations(d.envois);
 if(!x||typeof x!=="object")return d;
 if(["convoquer","relancer","resultats","libre"]
  .indexOf(x.mode)>=0)d.mode=x.mode;
 ["heures","decoches","ajoutes","jetons","prepares","envois",
  "confirmations","presences"].forEach(function(k){
  if(x[k]&&typeof x[k]==="object")
   d[k]=JSON.parse(JSON.stringify(x[k]));});
 ["libreObjet","libreTexte","libreCible","resultatJoueur"]
  .forEach(function(k){
   if(typeof x[k]==="string")d[k]=x[k];});
 return d;}
function convTournoi(){
 return openTournoiKey?calTournoiByKey(openTournoiKey):null;}
function convGenre(t){
 return t?(t.genre==="Hommes"?"Messieurs":t.genre||""):"";}
function convTitreTournoi(t){
 return t?t.cat+(convGenre(t)?" "+convGenre(t):"")+
  " — "+t.club:"Tournoi à choisir";}
function convDe(){
 var el=document.getElementById("defMail");
 return (el&&el.value.trim())||"yann.padel@icloud.com";}
function convHeureDefaut(t,bloc){
 if(bloc==="TS"||bloc==="TS1"||bloc==="TS2")return "13:00";
 return (t&&(t.convocation||t.heureDebut))||"09:00";}
function convHeure(t,bloc){
 if(CONV_STATE.heures[bloc])return CONV_STATE.heures[bloc];
 /* 2 groupes de TS : sans heure propre, celle des TS. */
 if((bloc==="TS1"||bloc==="TS2")&&CONV_STATE.heures.TS)
  return CONV_STATE.heures.TS;
 if(bloc==="TS"&&CONV_STATE.heures.TS1)
  return CONV_STATE.heures.TS1;
 /* Tableau final, même heure : l'heure déjà choisie dans
    l'ancien panneau (champ Têtes de série) est reprise,
    sinon celle du premier tour échelonné. */
 if(bloc==="TOUS"){
  if(CONV_STATE.heures.V1)return CONV_STATE.heures.V1;
  if(CONV_STATE.heures.T1)return CONV_STATE.heures.T1;
  if(CONV_STATE.heures.TS)return CONV_STATE.heures.TS;}
 /* Tour échelonné sans créneau propre : l'heure commune. */
 if(/^T[0-9]+$/.test(bloc)&&CONV_STATE.heures.TOUS)
  return CONV_STATE.heures.TOUS;
 return convHeureDefaut(t,bloc);}
function convHeureFr(h){
 return String(h||"").replace(":"," h ").replace(/^0/,"");}
function convJoueur(cle){
 var p=String(cle).split("-"),t=T(+p[0]);
 if(!t)return null;
 return getPlayer(t,+p[1]);}
function convClesEquipes(ids){
 var out=[];
 ids.forEach(function(id){out.push(id+"-0");out.push(id+"-1");});
 return out;}
/* Les blocs : les têtes de série, puis une poule par bloc.
   Personne n'est oublié : 8 + 4 × 8 = les 40 joueurs. */
function convBlocs(){
 /* Les mêmes groupes réels que le panneau Heures de
    convocation : direct = un seul groupe ou un par tour,
    poules = TS exemptées s'il y en a + vraies poules. */
 return convGroupesReels().groupes.map(function(g){
  return{id:g.id,titre:g.titre,couleur:g.couleur,
   cles:convClesEquipes(g.ids.filter(function(id){
    return TEAMS.some(function(eq){return eq.id===id;});}))};})
  .filter(function(b){return b.cles.length;});}
function convClesBloc(bloc){
 var ajoutes=(CONV_STATE.ajoutes[bloc.id]||[])
  .filter(function(c){return bloc.cles.indexOf(c)<0&&
   convJoueur(c);});
 return bloc.cles.concat(ajoutes);}
function convCoche(blocId,cle){
 return !CONV_STATE.decoches[blocId+":"+cle];}
/* Règle de Yann, présence en 4 temps (18/12/2026) :
   point gris = rien fait ;
   enveloppe rouge = convocation envoyée, en attente ;
   enveloppe bleue = le joueur a confirmé ;
   point vert = présent, le jour J. */
function convEtat(cle){
 if(typeof CONV_STATE==="undefined"||!CONV_STATE)return "gris";
 if(CONV_STATE.presences&&CONV_STATE.presences[cle])
  return "vert";
 if(CONV_STATE.confirmations&&CONV_STATE.confirmations[cle])
  return "bleu";
 if(CONV_STATE.envois&&CONV_STATE.envois[cle])
  return "rouge";
 return "gris";}
function convEtatLabel(cle){
 var e=convEtat(cle);
 if(e==="vert")return "Présent";
 if(e==="bleu")return "Confirmé";
 if(e==="rouge")return "Convocation envoyée";
 return "Rien fait";}
function convEnveloppeSVG(){
 return "<svg viewBox='0 0 24 24' fill='none' "+
  "stroke='currentColor' stroke-width='2.2' "+
  "stroke-linecap='round' stroke-linejoin='round' "+
  "aria-hidden='true'><rect x='2' y='5' width='20' "+
  "height='14' rx='2'/><path d='m3 7 9 6 9-6'/></svg>";}
function convPointHTML(cle,cliquable,compact){
 var e=convEtat(cle),p=convJoueur(cle);
 var nom=p?fmtNom(p.nom):"";
 var inner=(e==="rouge"||e==="bleu")?convEnveloppeSVG()
  :"<span class='convpoint "+e+"' aria-hidden='true'></span>";
 if(!cliquable)return "<span class='convicon "+e+"' title='"+
  convEtatLabel(cle)+"'>"+inner+"</span>";
 /* Cycle de Yann, le même partout (Équipes, Poules, Tableau
    final, Planning, Convocation) : toucher fait tourner
    gris rien fait -> enveloppe rouge envoyée ->
    enveloppe bleue confirmé -> vert présent -> gris. Un span role=button, pas un button : le point vit
    aussi dans des cartes déjà cliquables (match de poule,
    destinataire), un button dans un button casserait tout. */
 var suite=e==="gris"?"convocation envoyée, enveloppe rouge"
  :e==="rouge"?"confirmé, enveloppe bleue"
  :e==="bleu"?"présent, point vert":"rien fait, point gris";
 var etatTxt=convEtatLabel(cle);
 return "<span class='convicon "+e+(compact?" compact":"")+
  "' role='button' tabindex='0' data-conv-cycle='"+cle+
  "' aria-label='"+nom+" : "+etatTxt.toLowerCase()+
  ", touchez pour passer à "+suite+"' title='"+etatTxt+
  " — touchez : "+suite+"'>"+inner+"</span>";}
function convDateHeure(ts,secondes){
 var d=new Date(ts);
 if(isNaN(d))return "";
 var jour=d.toLocaleDateString("fr-FR",
  {weekday:"long",day:"numeric",month:"long",year:"numeric"});
 var h=d.getHours()+" h "+("0"+d.getMinutes()).slice(-2);
 if(secondes)h+=" min "+("0"+d.getSeconds()).slice(-2)+" s";
 return jour+" à "+h;}
/* Dans les Poules, même point touchable que partout, en
   compact, juste devant le prénom : gris, rouge, bleu ou vert,
   toujours réservé au même endroit, noms alignés. */
function convPointPresentHTML(cle){
 return convPointHTML(cle,true,true);}
function convBlocIdPourEquipe(id){
 var groupes=convGroupesReels().groupes;
 var groupe=groupes.filter(function(g){
  return g.ids.indexOf(id)>=0;})[0];
 return groupe?groupe.id:(groupes[0]?groupes[0].id:"TOUS");}
function convSansReponse(){
 var out=[];
 TEAMS.forEach(function(eq){
  [0,1].forEach(function(idx){
   var cle=eq.id+"-"+idx;
   if(CONV_STATE.envois[cle]&&
    !CONV_STATE.confirmations[cle]&&
    !CONV_STATE.presences[cle])out.push(cle);});});
 return out;}
/* Bloc convocation de la fiche joueur : heure, envoi à la
   seconde, confirmation ou attente, bouton discret pour
   simuler la confirmation dans la maquette. */
function pfConvHTML(t,idx){
 var cle=t.id+"-"+idx,etat=convEtat(cle);
 var blocId=convBlocIdPourEquipe(t.id);
 var heure=convHeureFr(convHeure(convTournoi(),blocId));
 var envoi=CONV_STATE.envois[cle],
  confirmation=CONV_STATE.confirmations[cle];
 return "<div class='pf-row'><span class='pf-rlab'>Convocation</span>"+
  "<b class='pf-conv-heure'>"+horlogeConvSVG()+heure+"</b><span>"+pfEsc(orgPlace(t.id))+"</span></div>"+
  "<div class='pf-row'><span class='pf-rlab'>État</span>"+
  "<span class='pf-conv-etat'>"+convPointHTML(cle,false)+
  convEtatLabel(cle)+"</span></div>"+
  "<div class='pf-row'><span class='pf-rlab'>Présence</span>"+
  (CONV_STATE.presences[cle]
   ?"<span>Présent le <b>"+
    convDateHeure(CONV_STATE.presences[cle],true)+"</b></span>"
     :etat==="bleu"
    ?"<span>Pas encore pointé présent — touchez l'enveloppe bleue "+
     "dans Équipes le jour J</span>"
    :"<span>Pas encore pointé présent</span>")+"</div>"+
  "<div class='pf-row'><span class='pf-rlab'>Envoi</span>"+
  (envoi?"<span>Convocation envoyée le <b>"+
    convDateHeure(envoi,true)+"</b></span>"
   :"<span>Convocation pas encore envoyée</span>")+"</div>"+
  "<div class='pf-row'><span class='pf-rlab'>Confirmation</span>"+
  (confirmation?"<span>Confirmé le <b>"+
    convDateHeure(confirmation,true)+"</b></span>"
   :etat!=="gris"?"<span>En attente de confirmation</span>"
   :"<span>En attente de l'envoi</span>")+
  (confirmation
    ?"<button type='button' class='pf-simuler' "+
     "data-pf-remettre-attente>Remettre en attente</button>"
    :"<button type='button' class='pf-simuler' "+
     "data-pf-simuler-confirmation>Marquer confirmé</button>")+
  "</div>";}
function convNbCoches(bloc){
 return convClesBloc(bloc).filter(function(c){
  return convCoche(bloc.id,c);}).length;}
/* Destinataires repliés par défaut, groupe par groupe.
   État d'affichage seulement : cocher/décocher, lui, est
   sauvegardé comme avant. */
var CONV_OUVERTS={};
/* Jour et heure d'envoi du groupe, à la seconde : celui du
   dernier clic sur Envoyer, sinon celui déjà enregistré pour
   chaque joueur du groupe (poules déjà convoquées). */
function convEnvoiGroupe(bloc){
 var p=CONV_STATE.prepares[bloc.id];
 if(typeof p==="number")return p;
 var ts=bloc.cles.map(function(cle){
  return CONV_STATE.envois[cle];});
 if(ts.length&&ts.every(function(x){return !!x;}))
  return Math.max.apply(null,ts);
 return (typeof p==="string"&&p)?p:null;}
function convBadgeHTML(envoi,libelle,reserve){
 if(!envoi)return reserve
  ?"<div class='convenvoye convenvoye-vide' role='status'>"+
   "Pas encore envoyé</div>":"";
 var quand=typeof envoi==="number"
  ?"le "+convDateHeure(envoi,true):"à "+envoi;
 return "<div class='convenvoye' role='status'>✓ "+
  (libelle||"Envoyé")+" "+quand+"</div>";}
function convOuvrirHTML(id,ouvert){
 return "<button type='button' class='convouvrir' "+
  "data-conv-ouvrir='"+id+"' aria-expanded='"+ouvert+"' "+
  "aria-controls='convBody-"+id+"'>Destinataires "+
  "<span class='convchev' aria-hidden='true'>›</span></button>";}
function convDestHTML(blocId,cle){
 var p=convJoueur(cle);if(!p)return "";
 var on=convCoche(blocId,cle);
 var blocDest=convBlocs().filter(function(b){
  return b.id===blocId;})[0]||{id:blocId,titre:blocId};
 var corpsPerso=convCorpsTexte(cle,blocDest,blocId==="relance");
 return "<div class='convdestwrap'><button type='button' class='convdest"+
  (on?"":" off")+"' data-conv-dest='"+blocId+"' data-conv-cle='"+cle+
  "' aria-pressed='"+on+"' aria-label='"+(on?"Décocher ":"Cocher ")+
  fmtNom(p.nom)+", "+convEtatLabel(cle).toLowerCase()+
  "'><span class='convbox' aria-hidden='true'>✓</span>"+
  convPointHTML(cle,true)+
  "<span class='convnom'><span"+
  nomClicAttrs(cle.split("-")[0],cle.split("-")[1],p.nom)+
  ">"+fmtNom(p.nom)+"</span></span></button>"+
  "<span class='convbtns'>"+
  "<button type='button' class='convmini' data-conv-copier-lien='"+
  cle+"' data-conv-bloc-lien='"+blocId+
  "' aria-label='Copier le lien de confirmation de "+fmtNom(p.nom)+
  "'>Lien confirmer</button>"+
  (p.email?"<button type='button' class='convmini' "+
   "data-conv-perso='"+cle+"' data-conv-bloc-perso='"+blocId+
   "' aria-label='E-mail personnel à "+fmtNom(p.nom)+"'>E-mail</button>"
   :"<button type='button' class='convmini' disabled "+
   "title='Pas d&#39;e-mail connu'>E-mail</button>")+
  (p.tel?"<a class='convmini' target='_blank' rel='noopener' "+
   "href='https://wa.me/"+pfWaNum(p.tel)+"?text="+
   encodeURIComponent(corpsPerso)+
   "' data-conv-wa='"+cle+"' aria-label='WhatsApp personnel à "+fmtNom(p.nom)+"'>WhatsApp</a>"
   :"<button type='button' class='convmini' disabled "+
   "title='Pas de téléphone connu'>WhatsApp</button>")+
  "</span></div>";}
/* Libellé du groupe convoqué, toujours selon la formule
   réelle du tournoi — jamais « poule » quand c'est un
   tableau final, jamais « tableau » quand ce sont des
   poules. Poules puis poules : la convocation part avant
   la 1re phase, le libellé le dit. */
function convBlocInfo(bloc){
 var f=convFormatReel();
 var titre=bloc?bloc.titre:"Toutes les équipes";
 if(f.direct)
  return{label:"Tableau final",
   valeur:bloc&&bloc.id!=="TOUS"?titre:"Toutes les équipes",
   compoTitre:"COMPOSITION DU TABLEAU FINAL",
   note:"La composition du tableau final peut être "+
    "modifiée à tout moment par le juge-arbitre."};
 if(bloc&&/^TS/.test(bloc.id))
  return{label:"Têtes de série",valeur:titre,
   compoTitre:"COMPOSITION — "+titre.toUpperCase(),
   note:"La composition peut être modifiée à tout "+
    "moment par le juge-arbitre."};
 if(bloc&&/^[A-H]$/.test(bloc.id)){
  var pp=f.grandeFormule==="poules-poules";
  return{label:"Votre poule",
   valeur:pp?"1re phase · "+titre:titre,
   compoTitre:"COMPOSITION DE LA "+
    (pp?"1RE PHASE · ":"")+titre.toUpperCase(),
   note:"La composition de la poule peut être modifiée "+
    "à tout moment par le juge-arbitre."};}
 return{label:"Votre groupe",valeur:titre,
  compoTitre:"COMPOSITION — "+titre.toUpperCase(),
  note:"La composition peut être modifiée à tout "+
   "moment par le juge-arbitre."};}
function convNoteFormule(){
 var f=typeof convFormatReel==="function"?convFormatReel():null;
 return f&&f.direct
  ?"Le tableau peut être modifié par le juge-arbitre."
  :"Les poules peuvent être modifiées par le juge-arbitre.";}
/* « Je confirme mon inscription » réel : jeton personnel par
   joueur, lien vers cette même page hébergée, enregistrement
   Supabase insert-only (table padel_plus_confirmations, voir
   supabase-preparation/02-confirmations.sql). Tant que la
   table n'est pas créée, la page propose la réponse par
   e-mail, honnêtement. L'enveloppe se pose toute seule dans
   l'application à la réception (Vérifier les confirmations,
   et à l'ouverture de Convocation). */
function convJeton(cle){
 if(!CONV_STATE.jetons)CONV_STATE.jetons={};
 if(!CONV_STATE.jetons[cle]){
  var a=new Uint8Array(16);
  if(window.crypto&&crypto.getRandomValues)
   crypto.getRandomValues(a);
  else for(var i=0;i<16;i++)a[i]=Math.floor(Math.random()*256);
  CONV_STATE.jetons[cle]=Array.from(a).map(function(x){
   return ("0"+x.toString(16)).slice(-2);}).join("");
  saveState(true);}
 return CONV_STATE.jetons[cle];}
function convLienConfirmation(cle,bloc){
 var t=convTournoi(),p=cle?convJoueur(cle):null;
 var base=location.origin+location.pathname;
 var q=new URLSearchParams();
 q.set("confirmer",cle?convJeton(cle):"groupe");
 q.set("tournoi",openTournoiKey||"");
 if(cle)q.set("cle",cle);
 if(p)q.set("nom",fmtNom(p.nom));
 if(t){q.set("titre",convTitreTournoi(t));
  q.set("club",t.club);q.set("date",tdDateComplete(t));}
 q.set("heure",convHeureFr(convHeure(t,bloc?bloc.id:"TOUS")));
 var infoLien=convBlocInfo(bloc);
 q.set("poule",infoLien.valeur);
 q.set("groupe_label",infoLien.label);
 q.set("groupe",infoLien.valeur);
 q.set("compo_titre",infoLien.compoTitre);
 q.set("groupe_note",infoLien.note);
 q.set("formule",convFormuleLabel());
 q.set("matchs",convMatchsLabel());
 var cpLien=t?clubPublic(t.club):null;
 if(cpLien)q.set("lieu",cpLien.adresse);
 var compoLien=convComposition(bloc);
 if(compoLien.length)q.set("compo",compoLien.join("\n"));
 if(!cle){var clesLien=bloc?convClesBloc(bloc).filter(
   function(c){return convCoche(bloc.id,c);}):
   convClesEquipes(TEAMS.map(function(eq){return eq.id;}));
  var joueursLien=clesLien.map(function(c){
   var pj=convJoueur(c);
   return pj?c+"|"+fmtNom(pj.nom):"";}).filter(Boolean);
  if(joueursLien.length)q.set("joueurs",joueursLien.join("\n"));}
 return base+"?"+q.toString();}
function convTexteConfirmation(cle,bloc){
 return "\n\nJe confirme mon inscription :\n"+
  convLienConfirmation(cle,bloc)+
  "\n(Touchez le lien, puis le bouton « Je confirme mon "+
  "inscription ». Si le lien ne marche pas, répondez "+
  "simplement à cet e-mail.)";}
var convVerifEnCours=false,convVerifDernier=0;
function verifierConfirmations(manuel){
 if(convVerifEnCours||!openTournoiKey)return;
 if(!manuel&&Date.now()-convVerifDernier<60000)return;
 if(!window.PadelPlusSupabase||
    !PadelPlusSupabase.lireConfirmations)return;
 convVerifEnCours=true;convVerifDernier=Date.now();
 PadelPlusSupabase.lireConfirmations(openTournoiKey)
  .then(function(lignes){
   convVerifEnCours=false;
   var parJeton={};
   Object.keys(CONV_STATE.jetons||{}).forEach(function(cle){
    parJeton[CONV_STATE.jetons[cle]]=cle;});
   var nouvelles=0,accordsRecus=0;
   (lignes||[]).forEach(function(l){
    var cle=parJeton[l.jeton]||l.joueur_cle||"";
    if(!cle||!convJoueur(cle)){
     var cible=null;
     TEAMS.forEach(function(eq){[0,1].forEach(function(idx){
      var j=getPlayer(eq,idx);
      if((l.email&&j.email&&
          j.email.toLowerCase()===String(l.email).toLowerCase())||
         (l.nom&&tjNorm(j.nom)===tjNorm(l.nom)))
       cible=eq.id+"-"+idx;});});
     cle=cible||"";}
    if(cle&&convJoueur(cle)&&
       !CONV_STATE.confirmations[cle]){
     CONV_STATE.confirmations[cle]=
      Date.parse(l.confirme_le)||Date.now();
     nouvelles++;}
    if(l.accord_infos){
     var pj=cle&&convJoueur(cle)?convJoueur(cle):null;
     var jAcc=joueurAccordParIdentite(
      l.email||(pj?pj.email:""),l.nom||(pj?pj.nom:""),
      pj?pj.licence:"")||
      ((l.nom||pj)?{id:"nom:"+tjNorm(l.nom||pj.nom),
       aliasNom:"nom:"+tjNorm(l.nom||pj.nom),
       nom:l.nom||pj.nom}:null);
     if(jAcc&&!tjAccord(jAcc)){
      tjPoser(JOUEURS_STATE.accords,jAcc,true);
      accordsRecus++;}}});
   if(nouvelles||accordsRecus){
    saveState();renderConvocation();
    if(accordsRecus&&typeof renderTousJoueurs==="function")
     renderTousJoueurs();
    if(typeof renderTeams==="function")
     renderTeams(document.getElementById("teamSearch").value);
    toast((nouvelles?nouvelles+" confirmation"+
      (nouvelles>1?"s":"")+" reçue"+(nouvelles>1?"s":"")+
      " : enveloppe bleue posée automatiquement.":"")+
     (accordsRecus?(nouvelles?" ":"")+accordsRecus+
      " accord"+(accordsRecus>1?"s":"")+
      " informations coché"+(accordsRecus>1?"s":"")+
      " dans Tous les joueurs.":""),7000);}
   else if(manuel)
    toast("Confirmations vérifiées : rien de nouveau.",5000);})
  .catch(function(){
   convVerifEnCours=false;
   if(manuel)toast("Confirmations pas encore branchées : "+
    "créez la table Supabase (guide fourni), en attendant "+
    "les joueurs répondent par e-mail et l'enveloppe bleue se "+
    "pose à la main dans Équipes.",8000);});}
function afficherPageConfirmation(){
 var q=new URLSearchParams(location.search);
 if(!q.get("confirmer"))return false;
 var club=q.get("club")||"",accent=carteClub(club).accent,
  coul=carteClub(club).kicker;
 /* Libellé du groupe : explicite dans les nouveaux liens,
    déduit de la formule pour les anciens liens déjà
    envoyés — tableau final ne dit jamais « poule ». */
 var groupeLabel=q.get("groupe_label")||"",
  groupeValeur=q.get("groupe")||q.get("poule")||"",
  compoTitre=q.get("compo_titre")||"",
  groupeNote=q.get("groupe_note")||"";
 if(!groupeLabel){
  var formuleLien=q.get("formule")||"";
  if(/^Tableau final/.test(formuleLien)||
     groupeValeur==="Toutes les équipes"||
     /^Tour [0-9]/.test(groupeValeur)){
   groupeLabel="Tableau final";
   compoTitre=compoTitre||"COMPOSITION DU TABLEAU FINAL";
   groupeNote=groupeNote||"La composition du tableau "+
    "final peut être modifiée à tout moment par le "+
    "juge-arbitre.";}
  else if(/^Poule [A-H]$/.test(groupeValeur)){
   groupeLabel="Votre poule";
   if(/^Poules puis poules/.test(formuleLien))
    groupeValeur="1re phase · "+groupeValeur;
   compoTitre=compoTitre||"COMPOSITION DE LA "+
    groupeValeur.toUpperCase();
   groupeNote=groupeNote||"La composition de la poule "+
    "peut être modifiée à tout moment par le "+
    "juge-arbitre.";}
  else if(/^[Tt]êtes de série/.test(groupeValeur)){
   groupeLabel="Têtes de série";
   compoTitre=compoTitre||"COMPOSITION — "+
    groupeValeur.toUpperCase();
   groupeNote=groupeNote||"La composition peut être "+
    "modifiée à tout moment par le juge-arbitre.";}
  else{
   groupeLabel="Votre groupe";
   compoTitre=compoTitre||"COMPOSITION — "+
    groupeValeur.toUpperCase();
   groupeNote=groupeNote||"La composition peut être "+
    "modifiée à tout moment par le juge-arbitre.";}}
 var nom=q.get("nom")||"";
 var zone=document.createElement("div");
 zone.id="pageConfirmation";
 zone.setAttribute("style","position:fixed;inset:0;z-index:9999;"+
  "overflow:auto;background:#eef4f8;font-family:Arial,sans-serif");
 zone.innerHTML=
  "<div style='max-width:560px;margin:24px auto;background:#fff;"+
  "border-radius:22px;overflow:hidden;box-shadow:0 18px 50px "+
  "rgba(10,37,64,.25)'>"+
  "<div style='position:relative;height:230px;background:#0a2540'>"+
  "<img src='"+clubPhoto(club)+"' alt='"+pfEsc(club)+"' style='width:100%;height:100%;"+
  "object-fit:cover;opacity:.92'>"+
  "<div style='position:absolute;left:20px;top:16px;background:"+
  "rgba(7,24,46,.8);border-radius:12px;padding:8px 14px'>"+
  "<img src='"+IMG_11+"' alt='Padel+' style='height:38px;display:block'></div>"+
  (club&&CLUB_LOGOS[club]
   ?"<div style='position:absolute;right:20px;top:16px;background:#fff;"+
    "border-radius:12px;padding:6px 10px'><img src='"+
    CLUB_LOGOS[club][0]+"' alt='"+pfEsc(club)+
    "' style='height:44px;display:block'></div>":"")+
  "<div style='position:absolute;left:0;right:0;bottom:0;height:150px;"+
  "background:linear-gradient(transparent,rgba(7,24,46,.88))'></div>"+
  "<div style='position:absolute;left:24px;bottom:18px;color:#fff'>"+
  "<div style='letter-spacing:3px;font-weight:800;font-size:13px;"+
  "color:"+coul+"'>● CONVOCATION</div>"+
  "<div style='font-size:32px;font-weight:900'>"+
  pfEsc(q.get("titre")||"Tournoi de padel")+"</div>"+
  "<div style='font-size:17px'>"+pfEsc(q.get("date")||"")+
  (club?" · "+pfEsc(club):"")+"</div></div></div>"+
  "<div style='height:8px;background:"+accent+"'></div>"+
  "<div style='padding:24px'>"+
  (nom?"<p style='font-size:19px;color:#0a2540'>Bonjour <b>"+
   pfEsc(nom.split(" ")[0])+"</b>,</p>":"<p style='font-size:19px;color:#0a2540'>Bonjour,</p>")+
  "<div style='display:flex;gap:14px;margin:18px 0'>"+
  "<div style='flex:1;background:#eef6fb;border-radius:14px;"+
  "padding:16px;text-align:center'><div style='font-size:12px;"+
  "font-weight:900;letter-spacing:2px;color:#5b7a93'>VOTRE "+
  "CONVOCATION</div><div style='font-size:34px;font-weight:900;"+
  "color:#0a2540'>"+pfEsc(q.get("heure")||"")+"</div></div>"+
  "<div style='flex:1;background:#eef6fb;border-radius:14px;"+
  "padding:16px;text-align:center'><div style='font-size:12px;"+
  "font-weight:900;letter-spacing:2px;color:#5b7a93'>"+
  pfEsc(groupeLabel.toUpperCase())+
  "</div><div style='font-size:24px;font-weight:900;"+
  "color:#0a2540;padding-top:6px'>"+pfEsc(groupeValeur)+
  "</div></div></div>"+
  (q.get("confirmer")==="groupe"
   ?(function(){
     var liste=(q.get("joueurs")||"").split("\n").filter(Boolean)
      .map(function(l){var i=l.indexOf("|");
       return i>0?{cle:l.slice(0,i),nom:l.slice(i+1)}
        :{cle:"",nom:l};});
     if(!liste.length)liste=(q.get("compo")||"").split("\n")
      .filter(Boolean).reduce(function(acc,l){
       l.split(" / ").forEach(function(n){
        if(n.trim())acc.push({cle:"",nom:n.trim()});});
       return acc;},[]);
     return "<div style='margin:22px 0 8px;padding:18px 16px;"+
      "background:#fff3b0;border:3px solid #f2c200;"+
      "border-radius:14px;color:#0a2540;text-align:center;"+
      "font-size:30px;line-height:1.25;font-weight:900'>"+
      "Touchez votre nom pour valider votre inscription</div>"+
      "<div id='confNoms' role='radiogroup' "+
      "aria-label='Touchez votre nom pour valider votre "+
      "inscription' style='display:grid;"+
      "grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 4px'>"+
      liste.map(function(j){
       return "<button type='button' role='radio' "+
        "aria-checked='false' data-conf-nom='"+pfEsc(j.nom)+"' "+
        "data-conf-cle='"+pfEsc(j.cle)+"' style='padding:15px 14px;"+
        "border:2px solid #c9d8e4;border-radius:12px;background:#fff;"+
        "color:#0a2540;font-size:17px;font-weight:800;"+
        "text-align:left;cursor:pointer'>"+pfEsc(j.nom)+"</button>";
       }).join("")+"</div>";})():"")+
  (function(){
   function ligne(lab,val,sous){
    if(!val)return "";
    return "<div style='display:flex;justify-content:space-between;"+
     "gap:18px;padding:11px 2px;border-bottom:1px solid #e3ebf2'>"+
     "<span style='color:#5a7186'>"+lab+"</span>"+
     "<span style='text-align:right;font-weight:800;color:#0a2540'>"+
     pfEsc(val)+(sous?"<br><span style='font-weight:600;"+
     "color:#5a7186;font-size:13px'>"+pfEsc(sous)+"</span>":"")+
     "</span></div>";}
   var compo=(q.get("compo")||"").split("\n").filter(Boolean);
   return ligne("Tournoi",q.get("titre")||"")+
    ligne("Lieu",club,q.get("lieu")||"")+
    ligne("Formule",q.get("formule")||"")+
    ligne("Matchs",q.get("matchs")||"")+
    (compo.length
     ?"<div style='background:#eef0fa;border-radius:12px;"+
      "padding:14px 16px;margin-top:16px'>"+
      "<div style='letter-spacing:2px;font-weight:900;font-size:12px;"+
      "color:#5b7a93'>● "+pfEsc(compoTitre)+"</div>"+
      compo.map(function(l){
       return "<div style='font-weight:900;color:#0a2540;"+
        "padding:9px 0;border-bottom:1px solid #dde2f2'>"+
        pfEsc(l)+"</div>";}).join("")+"</div>"+
      "<p style='color:#5a7186;font-size:14px'>"+
      pfEsc(groupeNote)+"</p>":"");})()+
  (function(){try{if(localStorage.getItem("padel-accord-infos-donne")==="1")return "";}catch(e){}return "<label for='confAccord' style='display:flex;gap:14px;"+
  "align-items:flex-start;margin-top:22px;padding:18px;"+
  "border:3px solid #159947;border-radius:14px;"+
  "background:#eafaf0;cursor:pointer'>"+
  "<input id='confAccord' type='checkbox' style='width:30px;"+
  "height:30px;flex:none;margin-top:2px;accent-color:#159947'>"+
  "<span style='font-size:18px;line-height:1.45;color:#0a2540'>"+
  "<b>Je souhaite recevoir les informations sur les futurs "+
  "tournois organisés par le juge-arbitre Yann HERVÉ, par "+
  "e-mail ou WhatsApp.</b><br><span style='font-size:14px;"+
  "color:#33506b'>Facultatif. Désinscription sur simple "+
  "demande auprès de Yann HERVÉ.</span></span></label>";})()+
  "<button id='confBouton' type='button' style='width:100%;"+
  "margin-top:20px;padding:18px;border:0;border-radius:14px;"+
  "background:#159947;color:#fff;font-size:20px;"+
  "font-weight:900;cursor:pointer'>✅ Cliquez pour confirmer "+
  "votre inscription</button>"+
  "<p style='color:#5a7186'>En cas d'empêchement, réponds à "+
  "ce mail.</p>"+
  "<div style='background:#07182e;border-radius:14px;padding:18px;"+
  "color:#fff;margin-top:16px'>"+
  "<div style='letter-spacing:2px;font-weight:900;color:"+coul+"'>"+
  "PADEL+ JOUEUR</div><p style='line-height:1.55'>"+
  pfEsc(PADEL_JOUEUR_TEXTE)+"</p>"+
  "<a target='_blank' rel='noopener' href='"+PADEL_JOUEUR_VIDEO+
  "' style='display:inline-block;background:"+coul+";color:#07182e;"+
  "font-weight:900;text-decoration:none;padding:12px 16px;"+
  "border-radius:10px'>▶ Vidéo : envoyer ton score (28 s)</a></div>"+
  "<p id='confStatut' role='status' style='color:#33506b;"+
  "font-size:16px;min-height:24px'></p>"+
  "<p style='color:#5a7186;font-size:13px'>"+
  rgpdTexte().replace(/^\n\n—\n/,"")+"</p>"+
  "<p style='color:#0a2540'>Sportivement,<br>"+
  "<b>Yann HERVÉ</b><br>06 10 21 11 15</p>"+
  "</div></div>";
 document.body.appendChild(zone);
 var confChoisi={nom:nom,cle:q.get("cle")||""};
 zone.querySelectorAll("[data-conf-nom]").forEach(function(b){
  b.addEventListener("click",function(){
   confChoisi={nom:b.getAttribute("data-conf-nom"),
    cle:b.getAttribute("data-conf-cle")||""};
   zone.querySelectorAll("[data-conf-nom]").forEach(function(x){
    var on=x===b;
    x.setAttribute("aria-checked",on?"true":"false");
    x.style.borderColor=on?"#159947":"#c9d8e4";
    x.style.background=on?"#eafaf0":"#fff";
    x.textContent=(on?"✓ ":"")+x.getAttribute("data-conf-nom");});
   document.getElementById("confStatut").textContent="";});});
 document.getElementById("confBouton")
  .addEventListener("click",function(){
   var btn=this,st=document.getElementById("confStatut");
   var nomSaisi=confChoisi.nom||"";
   var emailSaisi="";
   if(q.get("confirmer")==="groupe"&&!nomSaisi.trim()){
    st.textContent="Touchez votre nom pour valider votre inscription, puis le bouton vert.";
    return;}
   btn.disabled=true;btn.textContent="Envoi de la confirmation…";
   var accordCoche=!!(document.getElementById("confAccord")&&
    document.getElementById("confAccord").checked);
   if(accordCoche){try{localStorage.setItem(
    "padel-accord-infos-donne","1");}catch(e){}
    var labAcc=document.querySelector("label[for='confAccord']");
    if(labAcc)labAcc.style.display="none";}
   var ligne={jeton:q.get("confirmer"),
    tournoi_key:q.get("tournoi")||"",
    joueur_cle:confChoisi.cle||q.get("cle")||"",
    nom:nomSaisi.trim(),email:emailSaisi.trim(),
    accord_infos:accordCoche};
   function repli(){
    btn.disabled=false;
    btn.textContent="Je confirme mon inscription";
    st.innerHTML="La confirmation automatique n'est pas "+
     "encore branchée. <a href='mailto:herveyann77@yahoo.com"+
     "?subject="+encodeURIComponent("Je confirme mon inscription — "+
      (q.get("titre")||"tournoi"))+
     "&body="+encodeURIComponent("Bonjour Yann, je confirme "+
      "mon inscription. "+(nomSaisi||"")+
      (accordCoche?" Je souhaite recevoir les informations "+
       "sur les futurs tournois organisés par le juge-arbitre "+
       "Yann HERVÉ, par e-mail ou WhatsApp.":""))+
     "'>Touchez ici pour confirmer par e-mail</a> : "+
     "votre réponse suffit.";
   }
   if(!window.PadelPlusSupabase||
      !PadelPlusSupabase.confirmerInscription){repli();return;}
   PadelPlusSupabase.confirmerInscription(ligne)
    .then(function(res){
     btn.textContent="✓ Inscription confirmée";
     st.textContent="Merci ! Votre confirmation est bien "+
      "enregistrée, le juge-arbitre la voit automatiquement."+
      (accordCoche?(res&&res.accordEnregistre===false
       ?" Votre accord informations sera noté par le "+
        "juge-arbitre à la réception."
       :" Votre accord pour les futurs tournois est aussi "+
        "enregistré."):"");})
    .catch(repli);});
 return true;}
function convFormuleLabel(){
 var f=convFormatReel(),t=convTournoi();
 var nbEq=f.equipes||TEAMS.length;
 if(f.direct)
  return "Tableau final — "+nbEq+" équipes";
 var tailles=taillesPoules(f.poules);
 var detail=tailles.length+" poule"+(tailles.length>1?"s":"")+
  " ("+tailles.map(function(x){return x+" équipes";}).join(", ")+
  "), "+nbEq+" équipes"+
  (f.tetes?", "+f.tetes+" têtes de série exemptées":"");
 if(f.grandeFormule==="poules-poules"||
    (t&&t.grandeFormule==="poules-poules"))
  return "Poules puis poules — "+detail;
 return "Poules puis tableau final — "+detail;}
function convMatchsLabel(){
 var t=convTournoi();
 var el=document.getElementById("formatMatch");
 var code=(t&&t.formatMatch)?matchFormatCode(t.formatMatch)
  :(el?matchFormatCode(el.value):"D2");
 var simples={A1:"3 sets à 6 jeux, avec avantage",
  A2:"3 sets à 6 jeux, point décisif",
  B1:"2 sets à 6 jeux, super tie-break au 3e, avec avantage",
  B2:"2 sets à 6 jeux, super tie-break au 3e, point décisif",
  C1:"2 sets à 4 jeux, super tie-break au 3e, avec avantage",
  C2:"2 sets à 4 jeux, super tie-break au 3e, point décisif",
  D1:"1 set à 9 jeux, avec avantage",
  D2:"1 set à 9 jeux, point décisif",
  E:"1 super tie-break à 10 points",
  F:"1 set à 4 jeux, point décisif",
  S6:"1 set à 6 jeux"};
 return code+" · "+(simples[code]||matchFormatLabel(code));}
var PADEL_JOUEUR_TEXTE="Tous tes tournois sur ton téléphone : "+
 "ta poule, tes résultats en direct, et ton téléphone sonne "+
 "quand c'est à toi de jouer. Entre avec ta licence et choisis "+
 "un code à 4 chiffres, puis touche « Moi » 🔔 Me prévenir ».";
var PADEL_JOUEUR_VIDEO=
 "https://herveyann77-source.github.io/padel-plus/aide/envoyer-score.mp4";
function convComposition(bloc){
 var ids=bloc&&bloc.ids?bloc.ids:
  (bloc?convClesBloc(bloc).map(function(c){
   return +c.split("-")[0];}):[]);
 var vus={},lignes=[];
 ids.forEach(function(id){
  if(vus[id])return;vus[id]=true;
  var eq=TEAMS.filter(function(x){return x.id===id;})[0];
  if(eq)lignes.push(fmtNom(eq.p1)+" / "+fmtNom(eq.p2));});
 return lignes;}
function convCorpsTexte(cle,bloc,relance){
 var t=convTournoi(),p=cle?convJoueur(cle):null;
 var heure=convHeureFr(convHeure(t,bloc?bloc.id:"TOUS"));
 var cp=t?clubPublic(t.club):null;
 var compo=convComposition(bloc);
 var lignes=[
  "CONVOCATION",
  convTitreTournoi(t),
  "",
  "Bonjour"+(p?" "+fmtPrenom(p.nom):"")+",",
  "",
  "TON HEURE DE CONVOCATION : "+heure,
  t?tdDateComplete(t):"",
  "",
  "Tournoi : "+convTitreTournoi(t),
  "Lieu : "+(t?t.club:"")+(cp?" — "+cp.adresse:""),
  "Formule : "+convFormuleLabel(),
  "Matchs : "+convMatchsLabel()];
 if(compo.length){
  lignes.push("",convBlocInfo(bloc).compoTitre);
  compo.forEach(function(l){lignes.push(l);});
  lignes.push("",convBlocInfo(bloc).note);}
 if(relance)lignes.push("",
  "Nous n'avons pas encore reçu votre confirmation.");
 lignes.push("",
  "✅ Cliquez pour confirmer votre inscription :",
  convLienConfirmation(cle,bloc),
  "",
  "En cas d'empêchement, réponds à ce mail.",
  "",
  "PADEL+ JOUEUR",
  PADEL_JOUEUR_TEXTE,
  "",
  "Le jour du tournoi, pour envoyer ton score depuis ta piste "+
  "(vidéo de 28 s) :",
  PADEL_JOUEUR_VIDEO,
  "",
  "Sportivement,",
  "Yann HERVÉ",
  "06 10 21 11 15");
 return lignes.join("\n")+rgpdTexte();}
function convApercuClasse(t,bloc,relance){
 var coul=carteClub(t?t.club:"").kicker;
 var heure=convHeureFr(convHeure(t,bloc?bloc.id:"TOUS"));
 var cp=t?clubPublic(t.club):null;
 var compo=convComposition(bloc);
 function ligne(lab,val,sous){
  return "<div style='display:flex;justify-content:space-between;"+
   "gap:18px;padding:11px 2px;border-bottom:1px solid #e3ebf2'>"+
   "<span style='color:#5a7186'>"+lab+"</span>"+
   "<span style='text-align:right;font-weight:800;color:#0a2540'>"+
   pfEsc(val)+(sous?"<br><span style='font-weight:600;"+
   "color:#5a7186;font-size:13px'>"+pfEsc(sous)+"</span>":"")+
   "</span></div>";}
 return "<div style='border:1px solid #d7e3ee;border-radius:16px;"+
  "overflow:hidden;background:#fff'>"+
  "<div style='background:#0a2540;color:#fff;padding:16px 20px'>"+
  "<div style='letter-spacing:3px;font-weight:900;font-size:12px;"+
  "color:"+coul+"'>● "+(relance?"RELANCE":"CONVOCATION")+"</div>"+
  "<div style='font-size:23px;font-weight:900;margin-top:4px'>"+
  pfEsc(convTitreTournoi(t))+"</div></div>"+
  "<div style='padding:18px 20px'>"+
  "<p style='font-size:18px;font-weight:800;color:#0a2540;"+
  "margin:0 0 14px'>Bonjour"+
  (cle&&convJoueur(cle)?" "+pfEsc(fmtPrenom(convJoueur(cle).nom)):"")+
  ",</p>"+
  "<div style='background:#0a2540;border-radius:14px;"+
  "text-align:center;padding:20px'>"+
  "<div style='letter-spacing:3px;font-weight:900;font-size:12px;"+
  "color:"+coul+"'>TON HEURE DE CONVOCATION</div>"+
  "<div style='color:#fff;font-size:52px;font-weight:900;"+
  "line-height:1.1'>"+pfEsc(heure)+"</div>"+
  "<div style='color:#cfe3f2;font-weight:700'>"+
  pfEsc(t?tdDateComplete(t):"")+"</div></div>"+
  ligne("Tournoi",convTitreTournoi(t))+
  ligne("Lieu",t?t.club:"",cp?cp.adresse:"")+
  ligne("Formule",convFormuleLabel())+
  ligne("Matchs",convMatchsLabel())+
  (compo.length
   ?"<div style='background:#eef0fa;border-radius:12px;"+
    "padding:14px 16px;margin-top:16px'>"+
    "<div style='letter-spacing:2px;font-weight:900;font-size:12px;"+
    "color:#5b7a93'>● "+pfEsc(convBlocInfo(bloc).compoTitre)+
    "</div>"+
    compo.map(function(l){
     return "<div style='font-weight:900;color:#0a2540;"+
      "padding:9px 0;border-bottom:1px solid #dde2f2'>"+
      pfEsc(l)+"</div>";}).join("")+"</div>"+
    "<p class='mut small'>"+pfEsc(convBlocInfo(bloc).note)+
    "</p>":"")+
  (relance?"<p>Nous n'avons pas encore reçu votre confirmation.</p>":"")+
  "<a style='display:block;text-align:center;background:#159947;"+
  "color:#fff;text-decoration:none;padding:17px;border-radius:12px;"+
  "font-weight:900;font-size:18px;margin-top:16px' target='_blank' "+
  "rel='noopener' href='"+convLienConfirmation(null,bloc)+"'>"+
  "✅ Cliquez pour confirmer votre inscription</a>"+
  "<p class='mut small'>En cas d'empêchement, réponds à ce mail.</p>"+
  "<div style='background:#07182e;border-radius:14px;padding:18px;"+
  "color:#fff;margin-top:16px'>"+
  "<div style='letter-spacing:2px;font-weight:900;color:"+coul+"'>"+
  "PADEL+ JOUEUR</div><p style='line-height:1.55'>"+
  pfEsc(PADEL_JOUEUR_TEXTE)+"</p>"+
  "<a target='_blank' rel='noopener' href='"+PADEL_JOUEUR_VIDEO+
  "' style='display:inline-block;background:"+coul+";color:#07182e;"+
  "font-weight:900;text-decoration:none;padding:12px 16px;"+
  "border-radius:10px'>▶ Vidéo : envoyer ton score (28 s)</a></div>"+
  "<p style='margin-top:18px'>Sportivement,<br>"+
  "<b>Yann HERVÉ</b><br>06 10 21 11 15</p>"+
  rgpdHTML()+
  "</div></div>";}

/* E-mail de convocation mis en forme, comme les captures de
   Yann : bandeau bleu nuit, grande heure, tableau tournoi /
   lieu / formule / matchs (dynamiques, selon le tournoi
   sélectionné), composition en tableau, gros bouton vert
   « Je confirme mon inscription » avec l'adresse cachée
   derrière le texte, bloc Padel+ Joueur habituel, signature
   et RGPD. Styles en ligne et tableaux : la mise en forme
   survit au collage dans Mail. Aucune longue adresse visible. */
function convEmailHTML(bloc,relance,cle){
 var t=convTournoi();
 var coul=carteClub(t?t.club:"").kicker;
 var heure=convHeureFr(convHeure(t,bloc?bloc.id:"TOUS"));
 var cp=t?clubPublic(t.club):null;
 var compo=convComposition(bloc);
 var titreCompo=convBlocInfo(bloc).compoTitre;
 var lien=convEsc(convLienConfirmation(cle||null,bloc));
 function ligne(lab,val,sous){
  return "<tr><td style='padding:11px 2px;border-bottom:1px "+
   "solid #e3ebf2;color:#5a7186;font-size:15px'>"+lab+"</td>"+
   "<td style='padding:11px 2px;border-bottom:1px solid "+
   "#e3ebf2;text-align:right;font-weight:800;color:#0a2540;"+
   "font-size:15px'>"+pfEsc(val)+
   (sous?"<br><span style='font-weight:600;color:#5a7186;"+
    "font-size:13px'>"+pfEsc(sous)+"</span>":"")+"</td></tr>";}
 return "<table role='presentation' cellpadding='0' "+
  "cellspacing='0' width='100%' style='border:0;border-collapse:"+
  "separate;max-width:640px;margin:0 auto;font-family:"+
  "-apple-system,Helvetica,Arial,sans-serif;color:#12293d'>"+
  "<tr><td style='padding:0'><img src='"+(clubPhotoURL(t?t.club:"")||clubPhoto(t?t.club:""))+
  "' alt='"+pfEsc(t?t.club:"")+"' width='640' height='220' "+
  "style='display:block;width:100%;height:220px;"+
  "object-fit:cover;border-radius:16px 16px 0 0'></td></tr>"+
  "<tr><td style='background:#0a2540;border-radius:0 "+
  "0 0;padding:20px 24px'>"+
  "<div style='letter-spacing:3px;font-weight:900;font-size:"+
  "12px;color:"+coul+"'>● "+(relance?"RELANCE":"CONVOCATION")+
  "</div><div style='font-size:24px;font-weight:900;color:"+
  "#ffffff;margin-top:5px'>"+pfEsc(convTitreTournoi(t))+
  "</div></td></tr>"+
  "<tr><td style='background:#ffffff;border:1px solid "+
  "#d7e3ee;border-top:0;border-radius:0 0 16px 16px;"+
  "padding:20px 24px'>"+
  "<p style='font-size:18px;font-weight:800;color:#0a2540;"+
  "margin:0 0 14px'>Bonjour,</p>"+
  (relance?"<p style='font-size:16px;line-height:1.55;"+
   "margin:0 0 14px'>Nous n'avons pas encore reçu votre "+
   "confirmation pour ce tournoi.</p>":"")+
  "<table role='presentation' cellpadding='0' cellspacing='0' "+
  "width='100%'><tr><td style='background:#0a2540;"+
  "border-radius:14px;text-align:center;padding:22px 16px'>"+
  "<div style='letter-spacing:3px;font-weight:900;font-size:"+
  "12px;color:"+coul+"'>TON HEURE DE CONVOCATION</div>"+
  "<div style='color:#ffffff;font-size:54px;font-weight:900;"+
  "line-height:1.1'>"+pfEsc(heure)+"</div>"+
  "<div style='color:#cfe3f2;font-weight:700;font-size:16px'>"+
  pfEsc(t?tdDateComplete(t):"")+"</div></td></tr></table>"+
  "<table role='presentation' cellpadding='0' cellspacing='0' "+
  "width='100%' style='margin-top:8px'>"+
  ligne("Tournoi",convTitreTournoi(t))+
  ligne("Lieu",t?t.club:"",cp?cp.adresse:"")+
  ligne("Formule",convFormuleLabel())+
  ligne("Matchs",convMatchsLabel())+"</table>"+
  (compo.length
   ?"<table role='presentation' cellpadding='0' "+
    "cellspacing='0' width='100%' style='margin-top:18px'>"+
    "<tr><td style='background:#eef0fa;border-radius:12px;"+
    "padding:16px 18px'>"+
    "<div style='letter-spacing:2px;font-weight:900;"+
    "font-size:12px;color:#5b7a93;margin-bottom:6px'>● "+
    pfEsc(titreCompo)+"</div>"+
    "<table role='presentation' cellpadding='0' "+
    "cellspacing='0' width='100%'>"+
    compo.map(function(l,i){
     return "<tr><td style='width:34px;padding:9px 0;"+
      "border-bottom:1px solid #dde2f2;color:#5b7a93;"+
      "font-weight:800;font-size:15px'>"+(i+1)+"</td>"+
      "<td style='padding:9px 0;border-bottom:1px solid "+
      "#dde2f2;font-weight:900;color:#0a2540;font-size:16px'>"+
      pfEsc(l)+"</td></tr>";}).join("")+
    "</table></td></tr></table>"+
    "<p style='color:#5a7186;font-size:13.5px;line-height:1.5;"+
    "margin:10px 0 0'>"+pfEsc(convBlocInfo(bloc).note)+
    "</p>":"")+
  "<table role='presentation' cellpadding='0' cellspacing='0' "+
  "width='100%' style='margin-top:20px'><tr><td "+
  "style='background:#159947;border-radius:12px;"+
  "text-align:center'><a href='"+lien+"' target='_blank' "+
  "rel='noopener' style='display:block;padding:18px 16px;"+
  "color:#ffffff;text-decoration:none;font-weight:900;"+
  "font-size:19px'>✓ Je confirme mon inscription</a>"+
  "</td></tr></table>"+
  "<p style='color:#5a7186;font-size:14px;margin:12px 0 0'>"+
  "En cas d'empêchement, réponds à ce mail.</p>"+
  "<table role='presentation' cellpadding='0' cellspacing='0' "+
  "width='100%' style='margin-top:20px'><tr><td "+
  "style='background:#07182e;border-radius:14px;padding:20px'>"+
  "<div style='letter-spacing:2px;font-weight:900;"+
  "color:"+coul+";font-size:14px'>PADEL+ JOUEUR</div>"+
  "<p style='color:#ffffff;line-height:1.55;font-size:15px;"+
  "margin:10px 0 16px'>"+pfEsc(PADEL_JOUEUR_TEXTE)+"</p>"+
  "<a href='https://herveyann77-source.github.io/padel-plus/' "+
  "target='_blank' rel='noopener' style='display:inline-block;"+
  "background:"+coul+";color:#07182e;font-weight:900;"+
  "text-decoration:none;padding:13px 18px;border-radius:10px;"+
  "font-size:15px'>Ouvrir mon appli Padel+</a> "+
  "<a href='"+PADEL_JOUEUR_VIDEO+"' target='_blank' "+
  "rel='noopener' style='display:inline-block;color:#ffffff;"+
  "font-weight:800;text-decoration:none;padding:13px 6px;"+
  "font-size:15px'>▶ Vidéo : envoyer ton score (28 s)</a>"+
  "</td></tr></table>"+
  "<p style='margin:20px 0 0;font-size:16px;line-height:1.55'>"+
  "Sportivement,<br><b>Yann HERVÉ</b><br>06 10 21 11 15</p>"+
  "<p style='color:#5a7186;font-size:12.5px;line-height:1.55;"+
  "margin:18px 0 0;border-top:1px solid #e3ebf2;"+
  "padding-top:12px'>"+
  rgpdTexte().replace(/^\n\n—\n/,"")+"</p>"+
  "</td></tr></table>";}
/* Copie riche : HTML mis en forme + texte court de secours,
   sans longue adresse. Repli par sélection si le presse-
   papiers moderne est refusé (iPad). */
function convCopierRiche(bloc,relance,apres,cle){
 var html=convEmailHTML(bloc,relance,cle);
 var lien=convLienConfirmation(cle||null,bloc);
 var texte=convCorpsTexte(cle||null,bloc,relance)
  .split(lien).join("(touchez le bouton vert « Je confirme "+
   "mon inscription » dans la version mise en forme, ou "+
   "répondez à ce mail)");
 function secours(){
  var d=document.createElement("div");
  d.setAttribute("contenteditable","true");
  d.style.cssText="position:fixed;left:-9999px;top:0;"+
   "width:640px;background:#ffffff";
  d.innerHTML=html;document.body.appendChild(d);
  var sel=window.getSelection(),r=document.createRange();
  r.selectNodeContents(d);sel.removeAllRanges();
  sel.addRange(r);
  var ok=false;
  try{ok=document.execCommand("copy");}catch(err){ok=false;}
  sel.removeAllRanges();d.remove();
  apres(ok);}
 if(navigator.clipboard&&navigator.clipboard.write&&
    typeof ClipboardItem!=="undefined"){
  var item=new ClipboardItem({
   "text/html":new Blob([html],{type:"text/html"}),
   "text/plain":new Blob([texte],{type:"text/plain"})});
  navigator.clipboard.write([item]).then(function(){
   apres(true);},secours);
 }else secours();}
function convConsigneHTML(id){
 return "<div class='convconsigne'><span><b>2 gestes :</b> "+
  "1. Touchez <b>Envoyer</b> — la convocation mise en forme "+
  "est copiée et Mail s'ouvre en copie cachée. "+
  "2. Dans Mail, touchez le message vide, <b>Coller</b>, "+
  "puis Envoyer.</span>"+
  "<button type='button' class='btn ghost convcopierbtn' "+
  "data-conv-copier='"+id+"'>Copier la convocation mise "+
  "en forme</button>"+
  "<button type='button' class='btn ghost convcopierbtn' "+
  "data-conv-copier-adresses='"+id+"'>Copier les adresses "+
  "Cci</button></div>";}

function convApercuHTML(t,bloc,nb){
 var heure=convHeureFr(convHeure(t,bloc.id));
 var date=t?tdDateComplete(t).toLowerCase():"date à choisir";
 var objet="Convocation — "+convTitreTournoi(t)+", "+
  bloc.titre.toLowerCase()+", "+date+" à "+heure;
 return "<details class='convapercu'><summary>"+
  "Aperçu du message — "+bloc.titre+"</summary>"+
  "<p class='convde'><b>De :</b> "+convDe()+"<br>"+
  "<b>Cci (copie cachée) :</b> "+nb+" joueur"+(nb>1?"s":"")+
  " — personne ne voit les adresses des autres<br>"+
  "<b>Objet :</b> "+objet+"</p>"+
  convEmailHTML(bloc,false)+
  "</details>";}
function convBlocHTML(t,bloc){
 var cles=convClesBloc(bloc),nb=convNbCoches(bloc);
 var envoi=convEnvoiGroupe(bloc),ouvert=!!CONV_OUVERTS[bloc.id];
 var autres=[];
 TEAMS.forEach(function(eq){
  [0,1].forEach(function(idx){
   var cle=eq.id+"-"+idx;
   if(cles.indexOf(cle)<0)autres.push(cle);});});
 return "<section class='convbloc' aria-label='Convocation "+
  bloc.titre+"'>"+
  "<div class='convbloc-head convhead-cols'>"+
  "<span class='convdot' style='background:"+bloc.couleur+
  "' aria-hidden='true'></span>"+
  "<h3>"+bloc.titre+"</h3>"+
  "<span class='convcount' id='convCount-"+bloc.id+"'>"+
  (nb===cles.length?nb+" joueurs"
   :nb+" sur "+cles.length+" joueurs")+"</span>"+
  "<label class='convheure'>"+horlogeConvSVG()+
  "<input type='time' id='convHeure-"+bloc.id+
  "' data-conv-heure='"+bloc.id+"' value='"+
  convHeure(t,bloc.id)+"' aria-label='Heure de convocation "+
  bloc.titre+"'></label>"+
  "<button type='button' class='btn ghost convcartebtn' "+
  "data-carte='conv:"+bloc.id+"' aria-label='Partager la carte "+
  "image de convocation — "+bloc.titre+"'>Carte</button>"+
  convOuvrirHTML(bloc.id,ouvert)+
  "<button type='button' class='btn convenvoyerbtn' "+
  "data-conv-envoyer='"+bloc.id+"'"+(nb?"":" disabled")+
  " aria-label='"+(envoi?"Renvoyer":"Envoyer")+
  " la convocation — "+bloc.titre+", "+nb+" joueur"+
  (nb>1?"s":"")+" coché"+(nb>1?"s":"")+"'>"+
  (envoi?"Renvoyer":"Envoyer")+"</button></div>"+
  convBadgeHTML(envoi,null,true)+convConsigneHTML(bloc.id)+
  "<div class='convbody' id='convBody-"+bloc.id+"'"+
  (ouvert?"":" hidden")+">"+
  "<div class='convgrid'>"+cles.map(function(cle){
   return convDestHTML(bloc.id,cle);
  }).join("")+"</div>"+
  "<div class='convadd'><label for='convAjout-"+bloc.id+
  "'>+ Ajouter un joueur</label>"+
  "<select id='convAjout-"+bloc.id+"'>"+
  "<option value=''>Choisir…</option>"+
  autres.map(function(cle){
   var p=convJoueur(cle);
   return "<option value='"+cle+"'>"+fmtNom(p.nom)+" — "+
    orgPlace(p.team.id)+"</option>";}).join("")+
  "</select><button type='button' class='btn ghost' "+
  "data-conv-ajouter='"+bloc.id+"'>Ajouter</button></div>"+
  convApercuHTML(t,bloc,nb)+
  "</div></section>";}
function convIcone(nom){
 var p={
  convoquer:"<rect x='3' y='6' width='26' height='20' rx='3'/><path d='M4 8l12 9L28 8'/>",
  relancer:"<path d='M16 4a8 8 0 0 1 8 8c0 6 2 8 3 9H5c1-1 3-3 3-9a8 8 0 0 1 8-8z'/><path d='M13 26a3 3 0 0 0 6 0'/>",
  resultats:"<path d='M10 4h12v6a6 6 0 0 1-12 0z'/><path d='M10 6H5a5 5 0 0 0 5 5M22 6h5a5 5 0 0 1-5 5'/><path d='M16 16v5M10 28h12M13 21h6l1 7H12z'/>",
  libre:"<path d='M22 5l5 5L13 24l-6 2 2-6z'/><path d='M19 8l5 5'/>"}[nom];
 return "<svg viewBox='0 0 32 32' fill='none' stroke='#0aa887' "+
  "stroke-width='2.2' stroke-linecap='round' "+
  "stroke-linejoin='round' aria-hidden='true'>"+p+"</svg>";}

function convModesHTML(){
 var modes=[
  ["convoquer","Convoquer",""],
  ["relancer","Relancer",convSansReponse().length+" à relancer"],
  ["resultats","Résultats",""],
  ["libre","Message libre",""]];
 return "<div class='convmodes' role='group' "+
  "aria-label='Messages de ce tournoi'>"+
  modes.map(function(m){
   var on=CONV_STATE.mode===m[0];
   return "<button type='button' class='convmode"+(on?" on":"")+
    "' data-conv-mode='"+m[0]+"' aria-pressed='"+on+"'>"+
    convIcone(m[0])+"<b>"+m[1]+"</b>"+
    (m[2]?"<span>"+m[2]+"</span>":"")+
    "</button>";}).join("")+"</div>";}
function convConvoquerHTML(t){
 var blocs=convBlocs();
 var envois=blocs.map(convEnvoiGroupe);
 var tout=envois.every(function(x){return !!x;});
 var dernier=Math.max.apply(null,envois.filter(function(x){
  return typeof x==="number";}));
 return (tout?"<div class='convtoutenvoye' role='status'>"+
   "✓ Convocations envoyées à l'ensemble des joueurs"+
   (isFinite(dernier)?" — dernier envoi le "+
    convDateHeure(dernier,true):"")+"</div>":"")+
  blocs.map(function(bloc){
   return convBlocHTML(t,bloc);}).join("");}
function convRelancerHTML(t){
 var sans=convSansReponse();
 var bloc={id:"relance",titre:"Relance",cles:sans};
 var nb=convNbCoches(bloc);
 var envoi=CONV_STATE.prepares.relance;
 var ouvert=!!CONV_OUVERTS.relance;
 return "<section class='convbloc'><div class='convbloc-head'>"+
  "<span class='convdot' style='background:#14d8b4' "+
  "aria-hidden='true'></span><h3>Joueurs sans réponse</h3>"+
  "<span class='convcount'>"+(nb===sans.length
   ?nb+" joueurs":nb+" sur "+sans.length+" joueurs")+"</span>"+
  "<button type='button' class='btn ghost convcartebtn' "+
  "data-carte='relance' aria-label='Partager la carte image "+
  "de relance'>Carte</button>"+
  convOuvrirHTML("relance",ouvert)+
  "<button type='button' class='btn convenvoyerbtn' "+
  "data-conv-envoyer='relance'"+(nb?"":" disabled")+
  " aria-label='"+(envoi?"Renvoyer":"Envoyer")+
  " la relance, "+nb+" joueur"+(nb>1?"s":"")+" coché"+
  (nb>1?"s":"")+"'>"+(envoi?"Renvoyer":"Envoyer")+
  "</button></div>"+
  convBadgeHTML(envoi)+convConsigneHTML("relance")+
  "<div class='convbody' id='convBody-relance'"+
  (ouvert?"":" hidden")+">"+
  (sans.length?"<div class='convgrid'>"+sans.map(function(cle){
   return convDestHTML("relance",cle);
  }).join("")+"</div>"
  :"<p class='convnote' style='font-size:16px'>"+
   (Object.keys(CONV_STATE.envois||{}).length
    ?"Tout le monde a confirmé. Rien à relancer."
    :"Aucune convocation envoyée pour le moment : "+
     "envoyez d'abord les convocations, la relance viendra ensuite.")+
   "</p>")+
  "<details class='convapercu'><summary>Aperçu de la relance"+
  "</summary><div class='convmail'>"+
  "<p class='convde'><b>De :</b> "+convDe()+"<br>"+
  "<b>Cci (copie cachée) :</b> "+nb+" joueur"+(nb>1?"s":"")+
  "<br><b>Objet :</b> Votre confirmation — "+
  convTitreTournoi(t)+"</p>"+
  convEmailHTML(bloc,true)+
  "</div></details>"+
  "</div></section>";}
function convResultatsHTML(t){
 var nbJoueurs=TEAMS.length*2;
 var p=convJoueur(CONV_STATE.resultatJoueur)||convJoueur("1-0");
 var envoi=CONV_STATE.prepares.resultats;
 return "<section class='convbloc'><div class='convbloc-head'>"+
  "<span class='convdot' style='background:#14d8b4' "+
  "aria-hidden='true'></span><h3>Résultats et statistiques</h3>"+
  "<span class='convcount'>"+nbJoueurs+" joueurs, en copie cachée</span>"+
  "</div>"+convBadgeHTML(envoi,"Envoyés")+
  "<div class='convbody'>"+
  "<p class='convnote' style='font-size:16px'>Tous les joueurs "+
  "reçoivent le même message, en copie cachée, avec le "+
  "classement final du tournoi. Choisissez un joueur pour "+
  "voir l'aperçu.</p>"+
  "<div class='convadd'><label for='convResultatJoueur'>"+
  "Aperçu pour</label><select id='convResultatJoueur' "+
  "data-conv-resultat-joueur>"+
  TEAMS.map(function(eq){
   return [0,1].map(function(idx){
    var cle=eq.id+"-"+idx,joueur=convJoueur(cle);
    return "<option value='"+cle+"'"+
     (cle===CONV_STATE.resultatJoueur?" selected":"")+">"+
     fmtNom(joueur.nom)+" — "+orgPlace(eq.id)+"</option>";
   }).join("");}).join("")+"</select></div>"+
  "<div class='convapercu' style='margin-top:16px'>"+
  "<div class='convmail'>"+
  "<p class='convde'><b>De :</b> "+convDe()+"<br>"+
  "<b>Cci (copie cachée) :</b> les "+nbJoueurs+" joueurs<br>"+
  "<b>Objet :</b> Vos résultats — "+convTitreTournoi(t)+"</p>"+
  "<p>Bonjour "+fmtPrenom(p.nom)+",</p>"+
  "<p>Merci pour votre participation au "+convTitreTournoi(t)+
  ". Le classement final du tournoi est joint à ce message.</p>"+
  rgpdHTML()+
  "</div></div>"+
  "<div class='convenvoyer'>"+
  "<button type='button' class='btn ghost' data-carte='resultats'>"+
  "Partager la carte image</button>"+
  "<button type='button' class='btn' "+
  "data-conv-envoyer='resultats'>"+(envoi?"Renvoyer":"Envoyer")+
  " les résultats aux "+nbJoueurs+" joueurs</button>"+
  "</div></div></section>";}
function convLibreHTML(t){
 var envoi=CONV_STATE.prepares.libre;
 var cibles=[["tous","Tous les joueurs ("+(TEAMS.length*2)+")"]]
  .concat(convBlocs().map(function(bl){
   return [bl.id,bl.titre+" ("+convClesBloc(bl).length+")"];}));
 return "<section class='convbloc'><div class='convbloc-head'>"+
  "<span class='convdot' style='background:#14d8b4' "+
  "aria-hidden='true'></span><h3>Message libre</h3>"+
  "<span class='convcount'>En copie cachée</span>"+
  "</div>"+convBadgeHTML(envoi)+
  "<div class='convbody convlibre'>"+
  "<label class='f' for='convLibreCible'>Destinataires</label>"+
  "<select id='convLibreCible' data-conv-libre='libreCible'>"+
  cibles.map(function(c){
   return "<option value='"+c[0]+"'"+
    (CONV_STATE.libreCible===c[0]?" selected":"")+">"+c[1]+
    "</option>";}).join("")+"</select>"+
  "<label class='f' for='convLibreObjet'>Objet</label>"+
  "<input type='text' id='convLibreObjet' "+
  "data-conv-libre='libreObjet' value='"+
  convEsc(CONV_STATE.libreObjet)+
  "' placeholder='Ex. : changement d&#39;heure dimanche'>"+
  "<label class='f' for='convLibreTexte'>Message</label>"+
  "<textarea id='convLibreTexte' rows='5' "+
  "data-conv-libre='libreTexte' "+
  "placeholder='Écrivez votre message…'>"+
  convEsc(CONV_STATE.libreTexte)+"</textarea>"+
  "<div class='convenvoyer'>"+
  "<button type='button' class='btn ghost' data-carte='libre'>"+
  "Partager la carte image</button>"+
  "<button type='button' class='btn' "+
  "data-conv-envoyer='libre'>"+(envoi?"Renvoyer":"Envoyer")+
  " le message</button>"+
  "</div></div></section>";}
function convEsc(s){
 return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;")
  .replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function convTestHTML(){
 return "<div class='convtestbar'>"+
  "<button type='button' class='btn ghost convtestbtn' "+
  "data-conv-test aria-label='M&#39;envoyer un test de convocation, à moi seul, en copie cachée'>"+
  "M'envoyer un test</button>"+
  "<span>À vous seul ("+convDe()+"), en copie cachée. "+
  "Le test copie la mise en forme et ouvre Mail : collez "+
  "dans le message vide, puis Envoyer. Aucun joueur n'est "+
  "marqué convoqué.</span>"+
  "<button type='button' class='btn ghost convtestbtn' "+
  "data-conv-verifier>Vérifier les confirmations reçues</button></div>";}
function renderConvocation(){
 var zone=document.getElementById("convZone");
 if(!zone)return;
 if(!TEAMS.length){
  zone.innerHTML=convTestHTML()+
   "<p class='eq-vide'>Aucune équipe constituée "+
   "dans ce tournoi pour le moment.<br>Les convocations "+
   "apparaîtront dès que les équipes seront rangées. "+
   "Le test ci-dessus marche déjà.</p>";
  return;}
 var t=convTournoi();
 if(t&&tournoiAnnule(t)&&CONV_STATE.mode!=="libre"){
  zone.innerHTML="<p class='td-annule-banner'>Tournoi annulé : "+
   "aucune convocation à envoyer. Le message libre reste "+
   "possible pour prévenir les joueurs.</p>"+convModesHTML()+
   (CONV_STATE.mode==="libre"?convLibreHTML(t):"");
  return;}
 var corps=CONV_STATE.mode==="relancer"?convRelancerHTML(t)
  :CONV_STATE.mode==="resultats"?convResultatsHTML(t)
  :CONV_STATE.mode==="libre"?convLibreHTML(t)
  :convConvoquerHTML(t);
 zone.innerHTML=convTestHTML()+convModesHTML()+corps;
 verifierConfirmations(false);}
document.getElementById("screen-convocations")
 .addEventListener("click",function(e){
  var mode=e.target.closest("[data-conv-mode]");
  if(mode){
   CONV_STATE.mode=mode.getAttribute("data-conv-mode");
   renderConvocation();saveState();return;}
  var ouvrir=e.target.closest("[data-conv-ouvrir]");
  if(ouvrir){
   var oid=ouvrir.getAttribute("data-conv-ouvrir");
   CONV_OUVERTS[oid]=!CONV_OUVERTS[oid];
   renderConvocation();
   var btn=document.querySelector(
    "[data-conv-ouvrir='"+oid+"']");
   if(btn)btn.focus();
   return;}
  var dest=e.target.closest("[data-conv-dest]");
  if(dest){
   var blocId=dest.getAttribute("data-conv-dest"),
    cle=dest.getAttribute("data-conv-cle"),
    k=blocId+":"+cle;
   if(CONV_STATE.decoches[k])delete CONV_STATE.decoches[k];
   else CONV_STATE.decoches[k]=true;
   renderConvocation();saveState();return;}
  var ajout=e.target.closest("[data-conv-ajouter]");
  if(ajout){
   var b=ajout.getAttribute("data-conv-ajouter"),
    sel=document.getElementById("convAjout-"+b);
   if(!sel||!sel.value){
    toast("Choisissez d'abord un joueur dans la liste.");return;}
   if(!CONV_STATE.ajoutes[b])CONV_STATE.ajoutes[b]=[];
   if(CONV_STATE.ajoutes[b].indexOf(sel.value)<0)
    CONV_STATE.ajoutes[b].push(sel.value);
   delete CONV_STATE.decoches[b+":"+sel.value];
   var joueur=convJoueur(sel.value);
   renderConvocation();saveState();
   toast(fmtNom(joueur.nom)+" ajouté aux destinataires, "+
    "coché. Sauvegardé à l'instant.");return;}
  var waConv=e.target.closest("[data-conv-wa]");
  if(waConv){
   CONV_STATE.envois[waConv.getAttribute("data-conv-wa")]=Date.now();
   saveState();
   setTimeout(function(){renderConvocation();
    if(typeof renderTeams==="function")
     renderTeams(document.getElementById("teamSearch").value);},50);}
  var persoConv=e.target.closest("[data-conv-perso]");
  if(persoConv){
   var pcle=persoConv.getAttribute("data-conv-perso");
   var pbid=persoConv.getAttribute("data-conv-bloc-perso");
   var pbloc=pbid==="relance"
    ?{id:"relance",titre:"Relance",cles:convSansReponse()}
    :convBlocs().filter(function(b){return b.id===pbid;})[0]
     ||{id:pbid,titre:pbid};
   var pj=convJoueur(pcle);
   CONV_STATE.envois[pcle]=Date.now();
   renderConvocation();
   if(typeof renderTeams==="function")
    renderTeams(document.getElementById("teamSearch").value);
   saveState();
   convCopierRiche(pbloc,pbid==="relance",function(ok){
    window.location.href="mailto:"+
     encodeURIComponent(pj.email)+"?subject="+
     encodeURIComponent("Convocation — "+
      convTitreTournoi(convTournoi()));
    toast(ok?"Convocation personnelle copiée mise en forme : "+
     "dans Mail, touchez le message vide, Coller, puis Envoyer."
     :"Mail ouvert, mais la copie mise en forme a été "+
     "refusée par l’appareil.",8000);},pcle);
   return;}
  var copierAdr=e.target.closest(
   "[data-conv-copier-adresses]");
  if(copierAdr){
   var aid=copierAdr.getAttribute(
    "data-conv-copier-adresses");
   var abloc=aid==="relance"
    ?{id:"relance",cles:convSansReponse()}
    :convBlocs().filter(function(b){
      return b.id===aid;})[0];
   if(abloc){
    var acles=convClesBloc(abloc).filter(function(cle){
     return convCoche(aid,cle);});
    var adresses=adressesPropres(acles.map(function(cle){
     var j=convJoueur(cle);return j?j.email:"";}));
    var texteAdr=adresses.join(", ");
    var finiAdr=function(ok){
     toast(ok?adresses.length+" adresses copiées : dans "+
      "Mail, touchez Cc/Cci, collez dans Cci, vérifiez "+
      "les noms, puis revenez copier la convocation "+
      "mise en forme et collez-la dans le message."
      :"Copie refusée par l’appareil.",9000);};
    if(navigator.clipboard&&navigator.clipboard.writeText)
     navigator.clipboard.writeText(texteAdr)
      .then(function(){finiAdr(true);},
       function(){finiAdr(false);});
    else finiAdr(false);}
   return;}
  var copierConv=e.target.closest("[data-conv-copier]");
  if(copierConv){
   var cid=copierConv.getAttribute("data-conv-copier");
   var cbloc=cid==="relance"
    ?{id:"relance",titre:"Relance",cles:convSansReponse()}
    :convBlocs().filter(function(b){return b.id===cid;})[0];
   if(cbloc)convCopierRiche(cbloc,cid==="relance",
    function(ok){
     toast(ok?"Convocation mise en forme copiée : collez-la "+
      "dans Mail, dans le message vide."
      :"Copie refusée par l'appareil : touchez Envoyer, "+
      "Mail s'ouvrira en copie cachée.",6000);});
   return;}
  var testConv=e.target.closest("[data-conv-test]");
  if(testConv){
   var tTest=convTournoi();
   if(tTest&&tournoiAnnule(tTest)){
    toast("Tournoi annulé : aucune convocation à tester.");return;}
   var blocsTest=TEAMS.length?convBlocs():[];
   var blocTest=blocsTest[0]||
    convGroupesReels().groupes[0]||
    {id:"TOUS",titre:"Toutes les équipes"};
   var heureTest=convHeureFr(convHeure(tTest,blocTest.id));
   var objetTest="[TEST] Convocation — "+
    convTitreTournoi(tTest)+", "+
    blocTest.titre.toLowerCase()+", "+
    (tTest?tdDateComplete(tTest).toLowerCase():"")+
    " à "+heureTest;
   convCopierRiche(blocTest,false,function(ok){
    window.location.href=mailtoGroupe([convDe()],objetTest);
    toast(ok?"Test copié mis en forme, Mail ouvert en copie "+
     "cachée à vous seul ("+convDe()+") : touchez le message "+
     "vide, Coller, puis Envoyer. Aucun joueur marqué "+
     "convoqué."
     :"Mail ouvert en copie cachée à vous seul ("+convDe()+
     "), mais la copie mise en forme a été refusée par "+
     "l’appareil.",8000);});
   return;}
  var copieLien=e.target.closest("[data-conv-copier-lien]");
  if(copieLien){
   var cleLien=copieLien.getAttribute("data-conv-copier-lien");
   var blocLien=convBlocs().filter(function(b){
    return b.id===copieLien.getAttribute("data-conv-bloc-lien");
   })[0]||{id:"TOUS",titre:"Toutes les équipes"};
   tjCopier(convLienConfirmation(cleLien,blocLien),
    "Le lien personnel Je confirme");
   return;}
  if(e.target.closest("[data-conv-verifier]")){
   verifierConfirmations(true);return;}
  var envoyer=e.target.closest("[data-conv-envoyer]");
  if(envoyer&&!envoyer.disabled){
   var id=envoyer.getAttribute("data-conv-envoyer");
   var tEnv=convTournoi();
   if(tEnv&&tournoiAnnule(tEnv)&&id!=="libre"){
    toast("Tournoi annulé : aucune convocation à envoyer. "+
     "Le message libre reste possible pour prévenir les joueurs.");
    return;}
   var cles=[],objet="",corps="";
   var rgpd=rgpdTexte();
   if(id==="relance"){
    cles=convSansReponse().filter(function(cle){
     return convCoche("relance",cle);});
    objet="Votre confirmation — "+convTitreTournoi(tEnv);
    corps=convCorpsTexte(null,
     {id:"relance",titre:"Relance"},true);}
   else if(id==="resultats"){
    cles=convClesEquipes(TEAMS.map(function(eq){return eq.id;}));
    objet="Vos résultats — "+convTitreTournoi(tEnv);
    var cfData=(typeof classementFinalData==="function")
     ?classementFinalData():null;
    corps="Bonjour,\n\nMerci pour votre participation au "+
     convTitreTournoi(tEnv)+".\n\n"+
     (cfData&&cfData.connues
      ?classementFinalTexte(cfData)
      :"Le classement final vous sera communiqué dès la fin "+
       "du tournoi.")+rgpd;}
   else if(id==="libre"){
    if(!CONV_STATE.libreObjet.trim()||
       !CONV_STATE.libreTexte.trim()){
     toast("Écrivez d'abord l'objet et le message.");
     return;}
    if(CONV_STATE.libreCible==="tous")
     cles=convClesEquipes(TEAMS.map(function(eq){
      return eq.id;}));
    else{
     var blocLibre=convBlocs().filter(function(b){
      return b.id===CONV_STATE.libreCible;})[0];
     cles=blocLibre?convClesBloc(blocLibre):[];}
    objet=CONV_STATE.libreObjet.trim();
    corps=CONV_STATE.libreTexte.trim()+rgpd;}
   else{
    var blocEnvoye=convBlocs().filter(function(b){
     return b.id===id;})[0];
    if(!blocEnvoye)return;
    cles=convClesBloc(blocEnvoye).filter(function(cle){
     return convCoche(id,cle);});
    var heureEnv=convHeureFr(convHeure(tEnv,id));
    objet="Convocation — "+convTitreTournoi(tEnv)+", "+
     blocEnvoye.titre.toLowerCase()+", "+
     (tEnv?tdDateComplete(tEnv).toLowerCase():"")+
     " à "+heureEnv;
    corps=convCorpsTexte(null,blocEnvoye,false);}
   if(!cles.length){
    toast("Aucun destinataire coché : rien à envoyer.");
    return;}
   var sansMail=cles.filter(function(cle){
    var j=convJoueur(cle);return !j||!j.email;});
   if(sansMail.length){
    var noms=sansMail.slice(0,3).map(function(cle){
     var j=convJoueur(cle);
     return j?fmtNom(j.nom):cle;}).join(", ");
    toast("Envoi refusé : "+sansMail.length+" joueur"+
     (sansMail.length>1?"s":"")+" sans e-mail en fiche ("+
     noms+(sansMail.length>3?", …":"")+
     "). Renseignez l'e-mail ou décochez, puis réessayez. "+
     "Rien n'a été marqué envoyé.",7000);
    return;}
   var mails=cles.map(function(cle){
    return convJoueur(cle).email;});
   /* Convocation et relance : la mise en forme est copiée,
      Mail s'ouvre en copie cachée avec un message vide,
      Yann colle puis envoie. Aucune longue adresse visible.
      Résultats et message libre gardent leur texte. Rien ne
      part sans son clic sur Envoyer dans Mail. */
   var ouvrirMail=function(){
    window.location.href=mailtoGroupe(mails,objet,
     id==="resultats"||id==="libre"?corps:"");};
   if(id==="resultats"||id==="libre")ouvrirMail();
   else{
    var blocCopie=id==="relance"
     ?{id:"relance",titre:"Relance",cles:cles}
     :blocEnvoye;
    convCopierRiche(blocCopie,id==="relance",function(ok){
     ouvrirMail();
     if(!ok)toast("Copie mise en forme refusée par "+
      "l'appareil : revenez dans Padel+ et touchez "+
      "« Copier la convocation mise en forme ».",8000);});}
   var maintenant=new Date();
   CONV_STATE.prepares[id]=maintenant.getTime();
   if(id!=="resultats"&&id!=="libre")
    cles.forEach(function(cle){
     CONV_STATE.envois[cle]=maintenant.getTime();});
   renderConvocation();
   if(typeof renderTeams==="function")
    renderTeams(document.getElementById("teamSearch").value);
   if(typeof refreshPool==="function")refreshPool();
   if(typeof renderBracket==="function")renderBracket();
   if(typeof renderPlanning==="function")renderPlanning();
   saveState();
   toast("Mail ouvert en copie cachée pour "+mails.length+
    " joueur"+(mails.length>1?"s":"")+
    (id==="resultats"||id==="libre"
     ?" : rien ne part sans votre clic sur Envoyer dans Mail."
     :" : touchez le message vide, Coller, puis Envoyer "+
      "dans Mail.")+" Annoté le "+
    convDateHeure(maintenant.getTime(),true)+".",7000);
   return;}});
document.getElementById("screen-convocations")
 .addEventListener("change",function(e){
  var heure=e.target.closest("[data-conv-heure]");
  if(heure&&heure.value){
   CONV_STATE.heures[heure.getAttribute("data-conv-heure")]=
    heure.value;
   renderConvocation();
   if(typeof renderTeams==="function")
    renderTeams(document.getElementById("teamSearch").value);
   saveState();
   toast("Heure de convocation modifiée et sauvegardée "+
    "à l'instant.");return;}
  var res=e.target.closest("[data-conv-resultat-joueur]");
  if(res){
   CONV_STATE.resultatJoueur=res.value;
   renderConvocation();saveState();return;}
  var libre=e.target.closest("[data-conv-libre]");
  if(libre){
   CONV_STATE[libre.getAttribute("data-conv-libre")]=libre.value;
   saveState();}});
document.getElementById("screen-convocations")
 .addEventListener("input",function(e){
  var libre=e.target.closest("[data-conv-libre]");
  if(libre){
   CONV_STATE[libre.getAttribute("data-conv-libre")]=libre.value;
   saveState(true);}});
renderConvocation();
afficherPageConfirmation();
if(typeof afficherPagePouleJoueur==="function")afficherPagePouleJoueur();

/* Messages généraux : choix des destinataires parmi les
   joueurs des tournois (e-mail et téléphone déjà en fiche
   joueur, corrections comprises). Recherche par nom, cases à
   cocher un par un, groupes en un clic : tous les joueurs, le
   tournoi sélectionné, les têtes de série, une poule.
   E-mail toujours en copie cachée (Cci), avec mention RGPD ;
   le brouillon s'ouvre dans l'application de Yann, rien ne
   part sans son clic sur Envoyer. Sélection sauvegardée à
   l'instant, Annuler peut défaire. */
var COMM_STATE=commNormalise(null);
var COMM_RECHERCHE="";
function commNormalise(x){
 var d={coches:{},prepare:null};
 if(!x||typeof x!=="object")return d;
 if(x.coches&&typeof x.coches==="object")
  Object.keys(x.coches).forEach(function(k){
   if(x.coches[k]&&convJoueur(k))d.coches[k]=true;});
 if(x.prepare&&typeof x.prepare==="object"&&
  typeof x.prepare.at==="number")
  d.prepare={canal:String(x.prepare.canal||"E-mail"),
   at:x.prepare.at,nb:+x.prepare.nb||0};
 return d;}
function commJoueurs(){
 var out=[];
 TEAMS.forEach(function(eq){
  [0,1].forEach(function(idx){
   var p=getPlayer(eq,idx);
   out.push({cle:eq.id+"-"+idx,nom:p.nom,email:p.email||"",
    tel:p.tel||"",groupe:orgPlace(eq.id)});});});
 return out;}
function commClesGroupe(g){
 if(g==="tous")
  return commJoueurs().map(function(j){return j.cle;});
 var bloc=convBlocs().filter(function(b){return b.id===g;})[0];
 return bloc?convClesBloc(bloc):[];}
function commSelection(){
 return commJoueurs().filter(function(j){
  return COMM_STATE.coches[j.cle];});}
function commCompteHTML(){
 var sel=commSelection();
 var sansMail=sel.filter(function(j){return !j.email;}).length;
 var sansTel=sel.filter(function(j){return !j.tel;}).length;
 return "<b>"+sel.length+" destinataire"+(sel.length>1?"s":"")+
  " coché"+(sel.length>1?"s":"")+"</b>"+
  (sansMail?" · "+sansMail+" sans e-mail":"")+
  (sansTel?" · "+sansTel+" sans téléphone":"");}
function renderComm(){
 var zone=document.getElementById("commDestZone");
 if(!zone)return;
 var t=convTournoi();
 var joueursComm=commJoueurs();
 document.querySelectorAll("[data-comm-channel]").forEach(
  function(b){b.disabled=!joueursComm.length;});
 if(!joueursComm.length){
  zone.innerHTML="<p class='eq-vide'>Aucun joueur pour le "+
   "moment.<br>Ouvrez un tournoi avec des équipes constituées "+
   "dans Calendrier, vue Liste : ses joueurs apparaîtront ici.</p>";
  return;}
 var groupes=[["tous","Tous les joueurs"]]
  .concat(convBlocs().map(function(bl){
   return [bl.id,bl.titre];}))
  .concat([["aucun","Tout décocher"]]);
 var q=pfSansAccents(COMM_RECHERCHE.trim());
 zone.innerHTML=
  "<div class='comm-groupes'>"+groupes.map(function(g){
   var nb=g[0]==="aucun"?0:commClesGroupe(g[0]).length;
   var off=g[0]==="aucun"&&!commSelection().length;
   return "<button type='button' class='comm-groupe"+
    (g[0]==="aucun"?" comm-raz":"")+"' data-comm-groupe='"+
    g[0]+"'"+(off?" disabled":"")+">"+pfEsc(g[1])+
    (nb?" <span>"+nb+"</span>":"")+"</button>";}).join("")+
  "</div>"+
  "<input type='search' id='commRecherche' "+
  "placeholder='Rechercher un joueur par prénom ou par nom' "+
  "aria-label='Rechercher un joueur par prénom ou par nom' "+
  "value='"+pfEsc(COMM_RECHERCHE)+"'>"+
  "<p class='comm-compte' id='commCompte'>"+commCompteHTML()+
  "</p>"+
  "<div class='comm-liste'>"+commJoueurs().map(function(j){
   var visible=!q||pfSansAccents(j.nom).indexOf(q)>=0;
   return "<label class='comm-joueur"+
    (COMM_STATE.coches[j.cle]?" coche":"")+"'"+
    (visible?"":" hidden")+">"+
    "<input type='checkbox' data-comm-dest='"+j.cle+"'"+
    (COMM_STATE.coches[j.cle]?" checked":"")+">"+
    "<span class='comm-nom'"+
    nomClicAttrs(j.cle.split("-")[0],j.cle.split("-")[1],j.nom)+
    ">"+pfEsc(fmtNom(j.nom))+"</span>"+
    "<span class='comm-groupe-lab'>"+pfEsc(j.groupe)+"</span>"+
    "<span class='comm-contact'>"+
    pfEsc(j.email||"sans e-mail")+" · "+
    pfEsc(j.tel||"sans téléphone")+"</span></label>";
  }).join("")+"</div>";
 var ap=document.getElementById("commApercu");
 if(ap&&COMM_STATE.prepare&&!ap.innerHTML)
  ap.innerHTML="<p class='comm-prepare'>✓ Brouillon "+
   pfEsc(COMM_STATE.prepare.canal)+" préparé le "+
   convDateHeure(COMM_STATE.prepare.at,true)+" pour "+
   COMM_STATE.prepare.nb+" destinataire"+
   (COMM_STATE.prepare.nb>1?"s":"")+
   " — rien ne part sans votre clic sur Envoyer dans "+
   "votre application.</p>";}
function commTelIntl(tel){
 var d=String(tel||"").replace(/[^0-9+]/g,"");
 if(d.indexOf("+33")===0)return d;
 if(d.charAt(0)==="0")return "+33"+d.slice(1);
 return d;}
function commPreparer(canal){
 var selBrut=commSelection();
 var sel=selBrut.filter(function(j){
  return accordParIdentite(j.email,j.nom,"");});
 var sansAccordComm=selBrut.length-sel.length;
 var objet=(document.getElementById("commObjet")||{}).value||"";
 var texte=(document.getElementById("commTexte")||{}).value||"";
 if(!selBrut.length){
  toast("Cochez d'abord au moins un destinataire.");return;}
 if(!sel.length){
  document.getElementById("commApercu").innerHTML=
   "<p class='tj-avert'><b>Envoi bloqué :</b> aucun "+
   "destinataire coché n'a l'Accord coché dans Tous les "+
   "joueurs. Hors tournoi, seuls les joueurs qui ont donné "+
   "leur accord reçoivent. "+ACCORD_TEXTE+"</p>";
  return;}
 if(!texte.trim()){
  toast("Écrivez d'abord votre message.");return;}
 if(canal!=="E-mail"&&!objet.trim())objet="";
 var ap=document.getElementById("commApercu");
 var lien="",libelle="";
 if(canal==="E-mail"){
  var mails=sel.filter(function(j){return j.email;})
   .map(function(j){return j.email;});
  if(!mails.length){
   toast("Aucun destinataire coché n'a d'e-mail en fiche.");
   return;}
  var corps=texte+"\n\nVous recevez ce message en copie "+
   "cachée (Cci) : aucun destinataire ne voit les autres."+
   rgpdTexte();
  lien=mailtoGroupe(mails,objet,corps);
  libelle="Ouvrir le brouillon e-mail (Cci, "+mails.length+
   " destinataire"+(mails.length>1?"s":"")+")";}
 else if(canal==="SMS"){
  var nums=sel.filter(function(j){return j.tel;})
   .map(function(j){return commTelIntl(j.tel);});
  if(!nums.length){
   toast("Aucun destinataire coché n'a de téléphone en fiche.");
   return;}
  lien="sms:"+nums.join(",")+"?&body="+
   encodeURIComponent((objet?objet+"\n":"")+texte);
  libelle="Ouvrir le brouillon SMS ("+nums.length+
   " destinataire"+(nums.length>1?"s":"")+")";}
 else{
  var wa=sel.filter(function(j){return j.tel;});
  if(!wa.length){
   toast("Aucun destinataire coché n'a de téléphone en fiche.");
   return;}
  if(wa.length>1){
   window.__commCopie={
    numeros:wa.map(function(j){return j.tel;}).join("\n"),
    message:(objet?objet+"\n":"")+texte};
   ap.innerHTML="<p class='tj-avert'><b>WhatsApp :</b> copiez "+
    "les numéros pour votre <b>liste de diffusion</b> "+
    "(chacun reçoit en privé), jamais un groupe où les "+
    "numéros sont visibles par tous.</p>"+
    "<p class='comm-apercu'><b>WhatsApp groupé :</b> "+
    wa.length+" destinataires avec accord<br>"+
    pfEsc((objet?objet+"\n":"")+texte).replace(/\n/g,"<br>")+
    "</p><button type='button' class='actbtn' "+
    "data-comm-copier='numeros'>Copier les numéros</button> "+
    "<button type='button' class='actbtn' "+
    "data-comm-copier='message'>Copier le message</button>";
   COMM_STATE.prepare={canal:canal,at:Date.now(),nb:wa.length};
   saveState();return;}
  lien="https://wa.me/"+commTelIntl(wa[0].tel).replace("+","")+
   "?text="+encodeURIComponent((objet?objet+"\n":"")+texte);
  libelle="Ouvrir WhatsApp pour "+fmtNom(wa[0].nom);}
 COMM_STATE.prepare={canal:canal,at:Date.now(),nb:sel.length};
 var avertComm=(sansAccordComm
  ?"<p class='tj-avert'><b>Attention :</b> "+sansAccordComm+
   " destinataire"+(sansAccordComm>1?"s":"")+" sans accord "+
   (sansAccordComm>1?"sont retirés":"est retiré")+
   " de cet envoi.</p>":"")+
  (canal==="SMS"&&sel.length>1
  ?"<p class='tj-avert'><b>Attention SMS groupé :</b> les "+
   "numéros et les réponses peuvent être visibles par tous. "+
   "Préférez l'e-mail en copie cachée.</p>":"");
 ap.innerHTML=avertComm+"<p class='comm-apercu'>"+
  (canal==="E-mail"
   ?"<b>Cci (copie cachée) :</b> "+sel.length+" joueur"+
    (sel.length>1?"s":"")+"<br>":"")+
  (objet?"<b>Objet :</b> "+pfEsc(objet)+"<br>":"")+
  pfEsc(texte).replace(/\n/g,"<br>")+"</p>"+
  "<a class='actbtn comm-envoyer' href='"+pfEsc(lien)+"'"+
  (canal==="WhatsApp"?" target='_blank' rel='noopener'":"")+
  ">"+pfEsc(libelle)+"</a>"+
  "<p class='comm-prepare'>✓ Brouillon préparé le "+
  convDateHeure(COMM_STATE.prepare.at,true)+
  " — rien ne part sans votre clic sur Envoyer dans "+
  "votre application.</p>";
 saveState();}
document.addEventListener("click",function(e){
 var g=e.target.closest("[data-comm-groupe]");
 if(g&&!g.disabled){
  var id=g.getAttribute("data-comm-groupe");
  if(id==="aucun")COMM_STATE.coches={};
  else commClesGroupe(id).forEach(function(cle){
   COMM_STATE.coches[cle]=true;});
  renderComm();saveState();return;}
 var copieComm=e.target.closest("[data-comm-copier]");
 if(copieComm){
  var texteComm=window.__commCopie&&
   window.__commCopie[copieComm.getAttribute("data-comm-copier")];
  if(texteComm)tjCopier(texteComm,
   copieComm.getAttribute("data-comm-copier")==="numeros"
   ?"Les numéros":"Le message");
  return;}
 var ch=e.target.closest("[data-comm-channel]");
 if(ch){commPreparer(ch.getAttribute("data-comm-channel"));
  return;}
 if(e.target.closest("[data-nav='communication']"))
  setTimeout(renderComm,0);});
document.addEventListener("change",function(e){
 var c=e.target.closest("[data-comm-dest]");
 if(!c)return;
 var cle=c.getAttribute("data-comm-dest");
 if(c.checked)COMM_STATE.coches[cle]=true;
 else delete COMM_STATE.coches[cle];
 var lab=c.closest(".comm-joueur");
 if(lab)lab.classList.toggle("coche",c.checked);
 var compte=document.getElementById("commCompte");
 if(compte)compte.innerHTML=commCompteHTML();
 saveState();});
document.addEventListener("input",function(e){
 if(e.target.id!=="commRecherche")return;
 COMM_RECHERCHE=e.target.value;
 var q=pfSansAccents(COMM_RECHERCHE.trim());
 document.querySelectorAll(".comm-joueur").forEach(function(lab){
  var nom=lab.querySelector(".comm-nom").textContent;
  lab.hidden=!!q&&pfSansAccents(nom).indexOf(q)<0;});});
renderComm();
/* ===== Tous les joueurs (Yann, 18/12) =====
   La liste complète de tous les joueurs inscrits aux tournois
   de Yann, sans ressaisie : elle se construit toute seule
   depuis le compartiment de CHAQUE tournoi (équipes
   constituées ET équipes en attente, corrections de fiche
   comprises). Refonte ultra simple : recherche, catégories
   P25 / P50 / P100 / P250 / P500, Hommes / Femmes / Mixte
   avec pastilles coloriées, une ligne par joueur, colonne
   Accord, envoi groupé. Le genre est déduit, jamais inventé :
   fiche du joueur, tournoi Hommes ou Dames, même licence
   d'un tournoi à l'autre, partenaire de mixte connu donc
   genre opposé. Clic sur un nom : sa fiche individuelle.
   Envois : brouillon e-mail en copie cachée, SMS groupé,
   WhatsApp (numéros + message copiés pour la liste de
   diffusion). Rien ne part sans le clic de Yann dans son
   application. Un tournoi supprimé définitivement sort de la
   liste ; un tournoi annulé y reste, marqué annulé. */
var JOUEURS_STATE=joueursNormalise(null);
/* Refonte ultra simple (Yann, 18/12) : recherche, catégories
   P25 à P500, Hommes / Femmes / Mixte. Rien d'autre. */
var TJ_FILTRES={q:"",genre:"tous",cat:"toutes"};
function joueursNormalise(x){
 var d={coches:{},accords:{},objet:"",texte:"",prepare:null};
 if(!x||typeof x!=="object")return d;
 if(x.coches&&typeof x.coches==="object")
  Object.keys(x.coches).forEach(function(k){
   if(x.coches[k])d.coches[k]=true;});
 if(x.accords&&typeof x.accords==="object")
  Object.keys(x.accords).forEach(function(k){
   if(x.accords[k])d.accords[k]=true;});
 if(typeof x.objet==="string")d.objet=x.objet;
 if(typeof x.texte==="string")d.texte=x.texte;
 if(x.prepare&&typeof x.prepare==="object"&&
  typeof x.prepare.at==="number")
  d.prepare={canal:String(x.prepare.canal||"E-mail"),
   at:x.prepare.at,nb:+x.prepare.nb||0};
 return d;}
function tjNorm(s){return pfSansAccents(String(s||"").trim())
 .replace(/\s+/g," ");}
function tjLicence(s){return String(s||"").replace(/^licence\s*/i,"")
 .replace(/[^0-9a-z]/gi,"").toUpperCase();}
function tjTelCle(s){
 var d=String(s||"").replace(/[^0-9+]/g,"");
 if(d.indexOf("+33")===0)d="0"+d.slice(3);
 else if(d.indexOf("0033")===0)d="0"+d.slice(4);
 return d.replace(/[^0-9]/g,"");}
function tjGenreBrut(g){
 var s=tjNorm(g);
 if(["dames","femmes","femme","f","madame","mme"].indexOf(s)>=0)
  return "Femmes";
 if(["hommes","homme","messieurs","h","m","monsieur"].indexOf(s)>=0)
  return "Hommes";
 return "";}
function tjGenreTournoi(tournoiGenre){
 if(tournoiGenre==="Hommes"||tournoiGenre==="Messieurs")
  return "Hommes";
 if(tournoiGenre==="Dames")return "Femmes";
 return "";}
function tjEnregistrements(){
 if(typeof synchroniserBucket==="function")synchroniserBucket();
 var recs=[];
 (CAL_TOURNOIS||[]).forEach(function(t){
  var key=calTournoiKey(t);
  var b=(typeof TOURNOIS_DATA!=="undefined"&&TOURNOIS_DATA[key])||{};
  var edits=b.playerEdits||{};
  function ajoute(eq,idx,attente,extraIdx){
   var nom=idx?eq.p2:eq.p1;
   if(!nom||!String(nom).trim())return;
   var e=(!attente&&eq.id!=null&&edits[eq.id+"-"+idx])||{};
   function champ(nomChamp,base){
    return e[nomChamp]!=null&&e[nomChamp]!==""?e[nomChamp]:base;}
   recs.push({
    teamId:attente?null:(eq.id!=null?eq.id:null),idx:idx,
    extraIdx:attente?extraIdx:null,
    nom:String(champ("nom",nom)).trim(),
    rank:+champ("rank",idx?eq.r2:eq.r1)||0,
    licence:tjLicence(champ("licence",idx?eq.lic2:eq.lic1)),
    email:String(champ("email",idx?eq.email2:eq.email1)||"").trim(),
    tel:String(champ("tel",idx?(eq.tel2||""):eq.tel)||"").trim(),
    club:String(champ("club",idx?eq.club2:eq.club1)||"").trim(),
    naissance:String(champ("naissance",
     idx?eq.naissance2:eq.naissance1)||"").trim(),
    genre:tjGenreBrut(champ("genre",idx?eq.genre2:eq.genre1)),
    partenaire:{nom:String((idx?eq.p1:eq.p2)||"").trim(),
     licence:tjLicence(idx?eq.lic1:eq.lic2),
     genre:tjGenreBrut(idx?eq.genre1:eq.genre2)},
    tournoi:{key:key,date:t.date,cat:t.cat,genre:t.genre||"",
     club:t.club,annule:typeof tournoiAnnule==="function"
      ?tournoiAnnule(t):false,attente:!!attente}});}
  (Array.isArray(b.teams)?b.teams:[]).forEach(function(eq){
   ajoute(eq,0,false);ajoute(eq,1,false);});
  var extra=b.eq&&Array.isArray(b.eq.extra)?b.eq.extra:[];
  extra.forEach(function(eq,i){
   ajoute(eq,0,true,i);ajoute(eq,1,true,i);});
 });
 return recs;}
function tousJoueursData(){
 var recs=tjEnregistrements();
 var parent=recs.map(function(_,i){return i;});
 function racine(i){while(parent[i]!==i){parent[i]=parent[parent[i]];
  i=parent[i];}return i;}
 function unir(a,b){a=racine(a);b=racine(b);if(a!==b)parent[b]=a;}
 /* Dédoublonnage par index (rapide même avec des milliers
    d'inscriptions) : même licence, même nom sans conflit de
    licence/naissance, ou même e-mail/téléphone + naissance. */
 var indexLic={},indexNom={},indexMail={},indexTel={};
 recs.forEach(function(r,i){
  if(r.licence){
   if(indexLic[r.licence]!=null)unir(i,indexLic[r.licence]);
   else indexLic[r.licence]=i;}
  if(r.email&&r.naissance){
   var km=r.email.toLowerCase()+"|"+r.naissance;
   if(indexMail[km]!=null)unir(i,indexMail[km]);
   else indexMail[km]=i;}
  var telCle=tjTelCle(r.tel);
  if(telCle&&r.naissance){
   var kt=telCle+"|"+r.naissance;
   if(indexTel[kt]!=null)unir(i,indexTel[kt]);
   else indexTel[kt]=i;}
  var kn=tjNorm(r.nom);
  if(indexNom[kn]==null)indexNom[kn]=i;
  else{
   var premier=recs[indexNom[kn]];
   var conflit=(r.licence&&premier.licence&&
     r.licence!==premier.licence)||
    (r.naissance&&premier.naissance&&
     r.naissance!==premier.naissance);
   if(!conflit)unir(i,indexNom[kn]);}});
 var groupes={};
 recs.forEach(function(r,i){
  var k=racine(i);
  if(!groupes[k])groupes[k]=[];
  groupes[k].push(r);});
 /* Genre déduit, jamais inventé : d'abord la fiche du joueur,
    puis un tournoi Hommes ou Dames, la même licence retrouvant
    le joueur d'un tournoi à l'autre ; enfin le tournoi mixte :
    si le partenaire est connu (fiche, autre tournoi, même
    licence), l'autre est du genre opposé. Si rien ne le dit,
    le genre reste vide : le joueur est dans « Tous » et dans
    « Mixte » s'il a joué en mixte, sans pastille. */
 var genreDeduit={},parLicence={},parNom={};
 Object.keys(groupes).forEach(function(k){
  groupes[k].forEach(function(r){
   if(r.licence)parLicence[r.licence]=k;
   var kn=tjNorm(r.nom);
   if(parNom[kn]==null)parNom[kn]=k;
   else if(parNom[kn]!==k)parNom[kn]="";});
  var explicite=groupes[k].filter(function(r){return r.genre;})[0];
  var parTournoi=groupes[k].map(function(r){
   return tjGenreTournoi(r.tournoi.genre);})
   .filter(Boolean)[0];
  genreDeduit[k]=explicite?explicite.genre:(parTournoi||"");});
 for(var passe=0;passe<3;passe++){
  var bouge=false;
  Object.keys(groupes).forEach(function(k){
   if(genreDeduit[k])return;
   groupes[k].forEach(function(r){
    if(genreDeduit[k]||r.tournoi.genre!=="Mixte")return;
    var gPart=r.partenaire.genre;
    if(!gPart){
     var kp=(r.partenaire.licence&&
       parLicence[r.partenaire.licence])||
      parNom[tjNorm(r.partenaire.nom)];
     if(kp&&kp!==k)gPart=genreDeduit[kp];}
    if(gPart){
     genreDeduit[k]=gPart==="Hommes"?"Femmes":"Hommes";
     bouge=true;}});});
  if(!bouge)break;}
 return Object.keys(groupes).map(function(k){
  var liste=groupes[k].slice().sort(function(a,b){
   return a.tournoi.date<b.tournoi.date?-1:
    a.tournoi.date>b.tournoi.date?1:0;});
  var dernier=liste[liste.length-1];
  function dernierChamp(champ){
   for(var i=liste.length-1;i>=0;i--)
    if(liste[i][champ])return liste[i][champ];
   return "";}
  var parts={},participations=[];
  liste.forEach(function(r){
   var pk=r.tournoi.key;
   if(parts[pk]){if(!r.tournoi.attente)
    parts[pk].attente=false;return;}
   var part={key:pk,date:r.tournoi.date,cat:r.tournoi.cat,
    genre:r.tournoi.genre,club:r.tournoi.club,
    annule:r.tournoi.annule,attente:r.tournoi.attente};
   parts[pk]=part;participations.push(part);});
  participations.sort(function(a,b){
   return a.date<b.date?1:a.date>b.date?-1:0;});
  var cats={};
  participations.forEach(function(part){
   if(part.cat)cats[part.cat]=(cats[part.cat]||0)+1;
   if(part.genre==="Mixte")cats.Mixte=(cats.Mixte||0)+1;});
  var licence=dernierChamp("licence"),
   email=dernierChamp("email"),tel=dernierChamp("tel");
  var id=licence?"lic:"+licence
   :email?"mail:"+email.toLowerCase()
   :tjTelCle(tel)?"tel:"+tjTelCle(tel)
   :"nom:"+tjNorm(dernier.nom);
  return{id:id,aliasNom:"nom:"+tjNorm(dernier.nom),
   occurrences:liste.map(function(r){
    return{tournoiKey:r.tournoi.key,teamId:r.teamId,
     idx:r.idx,attente:r.tournoi.attente};}),
   partenaire:dernier.partenaire?dernier.partenaire.nom:"",
   nom:dernier.nom,genre:genreDeduit[k]||"",
   licence:licence,email:email,tel:tel,
   club:dernierChamp("club"),rank:dernier.rank||0,
   naissance:dernierChamp("naissance"),
   participations:participations,cats:cats,
   nbTournois:participations.length,
   dernierTournoi:participations[0]||null};});}
function tjCoche(j){
 return !!(JOUEURS_STATE.coches[j.id]||
  JOUEURS_STATE.coches[j.aliasNom]);}
function tjAccord(j){
 return !!(JOUEURS_STATE.accords[j.id]||
  JOUEURS_STATE.accords[j.aliasNom]);}
var ACCORD_TEXTE="Si vous souhaitez recevoir des "+
 "informations concernant les futurs tournois organisés "+
 "par le juge-arbitre Yann HERVÉ, cochez cette case. Vous "+
 "pourrez recevoir des e-mails ou des messages WhatsApp. "+
 "Désinscription sur simple demande auprès de Yann HERVÉ "+
 "(06 10 21 11 15 / herveyann77@yahoo.com).";
function joueurAccordParIdentite(email,nom,licence){
 if(typeof tousJoueursData!=="function")return null;
 var liste=tousJoueursData();
 var lic=licence?tjLicence(licence):"";
 var mail=String(email||"").trim().toLowerCase();
 var kn=tjNorm(nom||"");
 return liste.filter(function(x){
  return (lic&&x.licence===lic)||
   (mail&&x.email&&x.email.toLowerCase()===mail)||
   (kn&&tjNorm(x.nom)===kn);})[0]||null;}
function accordParIdentite(email,nom,licence){
 var j=joueurAccordParIdentite(email,nom,licence);
 return j?tjAccord(j):false;}
function tjPoser(store,j,valeur){
 if(valeur){store[j.id]=true;store[j.aliasNom]=true;}
 else{delete store[j.id];delete store[j.aliasNom];}}
var TJ_CATS=["P25","P50","P100","P250","P500","Mixte"];
function tjCategoriesPresentes(joueurs){
 var vues={};
 joueurs.forEach(function(j){
  Object.keys(j.cats).forEach(function(c){vues[c]=true;});});
 return TJ_CATS.filter(function(c){return vues[c];})
  .concat(Object.keys(vues).filter(function(c){
   return TJ_CATS.indexOf(c)<0;}).sort());}
function tjFiltre(j){
 var f=TJ_FILTRES;
 if(f.genre==="hommes"&&j.genre!=="Hommes")return false;
 if(f.genre==="femmes"&&j.genre!=="Femmes")return false;
 if(f.genre==="mixte"&&!j.cats.Mixte)return false;
 if(f.cat!=="toutes"&&!j.cats[f.cat])return false;
 var q=tjNorm(f.q);
 if(q){
  var foin=tjNorm(j.nom+" "+j.email+" "+j.tel+" "+j.club+" "+
   j.licence+" "+j.participations.map(function(part){
    return part.cat+" "+part.club;}).join(" "));
  if(foin.indexOf(q)<0)return false;}
 return true;}
function tjTri(a,b){
 function cleNom(j){
  var p=String(j.nom).trim().split(/\s+/);
  return tjNorm(p.slice(1).join(" ")+" "+p[0]);}
 return cleNom(a).localeCompare(cleNom(b),"fr");}
function tjDateFr(iso){
 var p=String(iso||"").split("-");
 if(p.length!==3)return iso||"";
 var d=new Date(+p[0],+p[1]-1,+p[2],12);
 var jour=CAL_JOURS[(d.getDay()+6)%7];
 return jour+" "+(+p[2])+" "+CAL_MOIS[+p[1]-1]+" "+p[0];}
function tjLigneHTML(j,catSection){
 var coche=tjCoche(j),accord=tjAccord(j);
 var nbCat=catSection?j.cats[catSection]||0:j.nbTournois;
 var contact=[j.email,j.tel].filter(Boolean).join(" · ");
 var detail="";
 return "<div class='tj-row"+(coche?" coche":"")+"'>"+
  "<input type='checkbox' data-tj-dest='"+pfEsc(j.id)+"'"+
  (coche?" checked":"")+" aria-label='Cocher "+
  pfEsc(fmtNom(j.nom))+" pour l'envoi groupé'>"+
  "<span class='tj-genrecell'>"+(j.genre
   ?genreBadge({cat:"P250",
     genre:j.genre==="Hommes"?"Messieurs":j.genre}):"")+"</span>"+
  "<div class='tj-nomcell'><button type='button' class='tj-nom'"+
  " data-tj-fiche='"+pfEsc(j.id)+"'"+
  " aria-label='Ouvrir la fiche de "+pfEsc(fmtNom(j.nom))+"'>"+
  pfEsc(fmtNom(j.nom))+"</button>"+
  (contact?"<span class='tj-contact'>"+pfEsc(contact)+"</span>"
   :"<span class='tj-contact tj-sans'>sans e-mail ni téléphone</span>")+
  "</div>"+
  "<span class='tj-accordcell'><input type='checkbox'"+
  " data-tj-accord='"+pfEsc(j.id)+"'"+(accord?" checked":"")+
  " aria-label='Accord de "+pfEsc(fmtNom(j.nom))+
  " pour recevoir les informations'></span>"+
  "<span class='tj-nb' title='"+j.nbTournois+
  " tournoi"+(j.nbTournois>1?"s":"")+" au total'>"+nbCat+"</span>"+
  "<span class='tj-club'>"+(j.club?pfEsc(j.club):"—")+"</span>"+
  detail+"</div>";}
function tjEnteteHTML(){
 return "<div class='tj-head' aria-hidden='true'><span></span>"+
  "<span></span><span>Nom Prénom</span>"+
  "<span class='tj-c'>Accord</span>"+
  "<span class='tj-c'>Tournois</span><span>Club</span></div>";}
function tjChip(groupe,valeur,libelle,compteur,brut){
 var actif=TJ_FILTRES[groupe]===valeur;
 return "<button type='button' class='tj-chip"+(actif?" on":"")+
  "' data-tj-filtre='"+groupe+"' data-tj-valeur='"+pfEsc(valeur)+
  "' aria-pressed='"+actif+"'"+
  (compteur===0&&!actif?" disabled":"")+">"+
  (brut?libelle:pfEsc(libelle))+
  (compteur!=null?" <b>"+compteur+"</b>":"")+"</button>";}
function tjChipGenre(valeur,libelle,genrePastille,compteur){
 return tjChip("genre",valeur,
  "<span class='genre-choix'>"+genreBadge({cat:"P250",
   genre:genrePastille})+"</span><span>"+libelle+"</span>",
  compteur,true);}
function renderTousJoueurs(){
 var zone=document.getElementById("tjZone");if(!zone)return;
 var joueurs=tousJoueursData();
 var nbH=joueurs.filter(function(j){return j.genre==="Hommes";}).length;
 var nbF=joueurs.filter(function(j){return j.genre==="Femmes";}).length;
 var nbMixte=joueurs.filter(function(j){return j.cats.Mixte;}).length;
 if(["toutes","P25","P50","P100","P250","P500"]
  .indexOf(TJ_FILTRES.cat)<0)TJ_FILTRES.cat="toutes";
 if(["tous","hommes","femmes","mixte"]
  .indexOf(TJ_FILTRES.genre)<0)TJ_FILTRES.genre="tous";
 var filtres=joueurs.filter(tjFiltre).sort(tjTri);
 var selection=joueurs.filter(tjCoche);
 var selMail=selection.filter(function(j){return j.email;}).length;
 var selTel=selection.filter(function(j){return j.tel;}).length;
 var selAccord=selection.filter(tjAccord).length;
 var html="";
 html+="<div class='card tj-card'>"+
  "<input type='search' id='tjRecherche' class='tj-recherche'"+
  " placeholder='Rechercher un joueur, un club, un e-mail…'"+
  " aria-label='Rechercher un joueur' value='"+
  pfEsc(TJ_FILTRES.q)+"'>"+
  "<div class='tj-groupe tj-cats' role='group'"+
  " aria-label='Catégories participées'>"+
  tjChip("cat","toutes","Toutes",joueurs.length)+
  ["P25","P50","P100","P250","P500"].map(function(c){
   return tjChip("cat",c,c,joueurs.filter(function(j){
    return j.cats[c];}).length);}).join("")+"</div>"+
  "<div class='tj-groupe tj-genres' role='group'"+
  " aria-label='Genre'>"+
  tjChip("genre","tous","Tous",joueurs.length)+
  tjChipGenre("hommes","Hommes","Messieurs",nbH)+
  tjChipGenre("femmes","Femmes","Dames",nbF)+
  tjChipGenre("mixte","Mixte","Mixte",nbMixte)+"</div>";
 html+="<div class='tj-actions'>"+
  "<p class='tj-compte'><b>"+filtres.length+"</b> joueur"+
  (filtres.length>1?"s":"")+" affiché"+
  (filtres.length>1?"s":"")+" · <b>"+selection.length+
  "</b> coché"+(selection.length>1?"s":"")+
  " pour l'envoi ("+selMail+" e-mail, "+selTel+
  " téléphone, "+selAccord+" avec accord)</p>"+
  "<div class='tj-groupe'>"+
  "<button type='button' class='tj-chip' data-tj-cocher='affiches'"+
  (filtres.length?"":" disabled")+">Cocher les affichés</button>"+
  "<button type='button' class='tj-chip' data-tj-cocher='accords'"+
  (filtres.some(tjAccord)?"":" disabled")+
  ">Cocher les accords</button>"+
  "<button type='button' class='tj-chip tj-raz'"+
  " data-tj-cocher='aucun'"+(selection.length?"":" disabled")+
  ">Tout décocher</button></div></div>";
 if(!joueurs.length){
  html+="<p class='eq-vide'>Aucun joueur pour le moment.<br>"+
   "Dès que des équipes sont importées de Moja ou ajoutées "+
   "dans un tournoi, liste d'attente comprise, chaque joueur "+
   "entre ici tout seul, sans ressaisie.</p>";
 }else if(!filtres.length){
  html+="<p class='eq-vide'>Aucun joueur avec ce choix.</p>";
 }else{
  html+="<section class='tj-section'>"+tjEnteteHTML()+
   filtres.map(function(j){return tjLigneHTML(j,null);}).join("")+
   "</section>";}
 html+="</div>";
 html+="<div class='card tj-card tj-envoi'>"+
  "<h3>Envoi groupé aux joueurs cochés</h3>"+
  "<label class='f' for='tjObjet'>Objet</label>"+
  "<input type='text' id='tjObjet'"+
  " placeholder='Ex. : prochains tournois à Carré Padel' value='"+
  pfEsc(JOUEURS_STATE.objet)+"'>"+
  "<label class='f' for='tjTexte' style='margin-top:14px'>"+
  "Message</label>"+
  "<textarea id='tjTexte' rows='5'"+
  " placeholder='Écrivez votre message…'>"+
  pfEsc(JOUEURS_STATE.texte)+"</textarea>"+
  "<div class='chanrow' style='margin-top:16px'>"+
  "<button class='actbtn' type='button' data-tj-canal='E-mail'>"+
  "E-mail groupé (copie cachée)</button>"+
  "<button class='actbtn' type='button' data-tj-canal='WhatsApp'>"+
  "WhatsApp groupé</button>"+
  "<button class='actbtn' type='button' data-tj-canal='SMS'>"+
  "SMS groupé</button></div>"+
  "<div id='tjApercu'></div>"+
  "<p class='mut small' style='margin-top:12px'><b>Accord : "+
  "</b>"+ACCORD_TEXTE+"<br><b>Hors tournoi, seuls les "+
  "joueurs avec Accord coché reçoivent</b> ; les autres sont "+
  "retirés, avec avertissement. E-mail toujours en copie "+
  "cachée (Cci). WhatsApp : liste de diffusion, jamais un "+
  "groupe où les numéros sont visibles. SMS groupé : "+
  "numéros parfois visibles, préférez l'e-mail en Cci. "+
  "Rien ne part sans votre clic.</p></div>";
 zone.innerHTML=html;
 var ap=document.getElementById("tjApercu");
 if(ap&&JOUEURS_STATE.prepare)
  ap.innerHTML="<p class='comm-prepare'>✓ Brouillon "+
   pfEsc(JOUEURS_STATE.prepare.canal)+" préparé le "+
   convDateHeure(JOUEURS_STATE.prepare.at,true)+" pour "+
   JOUEURS_STATE.prepare.nb+" destinataire"+
   (JOUEURS_STATE.prepare.nb>1?"s":"")+
   " — rien ne part sans votre clic sur Envoyer dans "+
   "votre application.</p>";
}
function tjSelection(){
 return tousJoueursData().filter(tjCoche);}
function tjCopier(texte,libelle){
 function fait(){toast(libelle+" : copié. Collez-le dans "+
  "votre application ; rien n'a été envoyé.",6200);}
 function secours(){
  var ta=document.createElement("textarea");
  ta.value=texte;ta.style.position="fixed";ta.style.opacity="0";
  document.body.appendChild(ta);ta.select();
  try{document.execCommand("copy");fait();}
  catch(e){toast("Copie impossible ici : sélectionnez le "+
   "texte dans l'aperçu et copiez-le à la main.",6200);}
  ta.remove();}
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(texte).then(fait,secours);
 else secours();}
function tjPreparer(canal){
 var sel=tjSelection();
 var objet=(document.getElementById("tjObjet")||{}).value||"";
 var texte=(document.getElementById("tjTexte")||{}).value||"";
 JOUEURS_STATE.objet=objet;JOUEURS_STATE.texte=texte;
 if(!sel.length){
  toast("Cochez d'abord au moins un joueur.");return;}
 if(!texte.trim()){
  toast("Écrivez d'abord votre message.");return;}
 var ap=document.getElementById("tjApercu");
 var sansAccord=sel.filter(function(j){
  return !tjAccord(j);}).length;
 sel=sel.filter(tjAccord);
 if(!sel.length){
  ap.innerHTML="<p class='tj-avert'><b>Envoi bloqué :</b> "+
   "aucun joueur coché n'a l'Accord coché. Hors tournoi "+
   "(calendrier, publicité), seuls les joueurs qui ont "+
   "donné leur accord reçoivent. "+ACCORD_TEXTE+"</p>";
  return;}
 var avert=sansAccord?"<p class='tj-avert'><b>Attention :</b> "+
  sansAccord+" joueur"+(sansAccord>1?"s":"")+" coché"+
  (sansAccord>1?"s":"")+" sans accord "+
  (sansAccord>1?"sont retirés":"est retiré")+" de cet envoi. "+
  "Seuls les joueurs avec Accord coché reçoivent.</p>":"";
 if(canal==="E-mail"){
  var mails=[],vus={};
  sel.forEach(function(j){
   if(j.email&&!vus[j.email.toLowerCase()]){
    vus[j.email.toLowerCase()]=true;mails.push(j.email);}});
  if(!mails.length){
   toast("Aucun joueur coché n'a d'e-mail en fiche.");return;}
  var corps=texte+"\n\nVous recevez ce message en copie "+
   "cachée (Cci) : aucun destinataire ne voit les autres."+
   rgpdTexte();
  var lien=mailtoGroupe(mails,objet,corps);
  JOUEURS_STATE.prepare={canal:canal,at:Date.now(),nb:mails.length};
  ap.innerHTML=avert+"<p class='comm-apercu'><b>Cci (copie "+
   "cachée) :</b> "+mails.length+" joueur"+
   (mails.length>1?"s":"")+"<br>"+
   (objet?"<b>Objet :</b> "+pfEsc(objet)+"<br>":"")+
   pfEsc(texte).replace(/\n/g,"<br>")+"</p>"+
   "<a class='actbtn comm-envoyer' href='"+pfEsc(lien)+"'>"+
   "Ouvrir le brouillon e-mail (Cci, "+mails.length+
   " destinataire"+(mails.length>1?"s":"")+")</a> "+
   "<button type='button' class='actbtn' data-tj-copier='emails'>"+
   "Copier les e-mails</button>"+
   "<p class='comm-prepare'>✓ Brouillon préparé le "+
   convDateHeure(JOUEURS_STATE.prepare.at,true)+
   " — rien ne part sans votre clic sur Envoyer dans "+
   "votre messagerie.</p>";
  window.__tjCopie={emails:mails.join(", ")};
 }else if(canal==="SMS"){
  var nums=[],vusN={};
  sel.forEach(function(j){
   var n=j.tel?commTelIntl(j.tel):"";
   if(n&&!vusN[n]){vusN[n]=true;nums.push(n);}});
  if(!nums.length){
   toast("Aucun joueur coché n'a de téléphone en fiche.");return;}
  var lienSms="sms:"+nums.join(",")+"?&body="+
   encodeURIComponent((objet?objet+"\n":"")+texte);
  JOUEURS_STATE.prepare={canal:canal,at:Date.now(),nb:nums.length};
  window.__tjCopie={numeros:nums.join("\n"),
   message:(objet?objet+"\n":"")+texte};
  ap.innerHTML=avert+"<p class='tj-avert'><b>Attention SMS "+
   "groupé :</b> selon le téléphone, les numéros et les "+
   "réponses peuvent être visibles par tous. Le plus sûr : "+
   "e-mail en copie cachée, ou copiez les numéros et "+
   "envoyez un par un.</p>"+
   "<p class='comm-apercu'><b>SMS groupé :</b> "+
   nums.length+" joueur"+(nums.length>1?"s":"")+"<br>"+
   pfEsc((objet?objet+"\n":"")+texte).replace(/\n/g,"<br>")+"</p>"+
   "<a class='actbtn comm-envoyer' href='"+pfEsc(lienSms)+"'>"+
   "Ouvrir le brouillon SMS ("+nums.length+" destinataire"+
   (nums.length>1?"s":"")+")</a> "+
   "<button type='button' class='actbtn' data-tj-copier='numeros'>"+
   "Copier les numéros</button>"+
   "<p class='comm-prepare'>✓ Brouillon préparé le "+
   convDateHeure(JOUEURS_STATE.prepare.at,true)+
   " — rien ne part sans votre clic sur Envoyer.</p>";
 }else{
  var wa=[],vusW={};
  sel.forEach(function(j){
   var n=j.tel?tjTelCle(j.tel):"";
   if(n&&!vusW[n]){vusW[n]=true;
    wa.push({nom:j.nom,tel:j.tel,intl:commTelIntl(j.tel)});}});
  if(!wa.length){
   toast("Aucun joueur coché n'a de téléphone en fiche.");return;}
  var message=(objet?objet+"\n":"")+texte;
  JOUEURS_STATE.prepare={canal:canal,at:Date.now(),nb:wa.length};
  window.__tjCopie={
   numeros:wa.map(function(x){return x.tel;}).join("\n"),
   message:message};
  ap.innerHTML=avert+"<p class='comm-apercu'><b>WhatsApp "+
   "groupé :</b> "+wa.length+" joueur"+(wa.length>1?"s":"")+
   ". Copiez les numéros pour votre <b>liste de diffusion</b> "+
   "WhatsApp (chacun reçoit en privé), jamais un groupe où "+
   "les numéros sont visibles par tous. Puis copiez le "+
   "message.<br><br>"+
   pfEsc(message).replace(/\n/g,"<br>")+"</p>"+
   "<button type='button' class='actbtn' data-tj-copier='numeros'>"+
   "Copier les "+wa.length+" numéros</button> "+
   "<button type='button' class='actbtn' data-tj-copier='message'>"+
   "Copier le message</button>"+
   (wa.length===1?" <a class='actbtn comm-envoyer' target='_blank'"+
    " rel='noopener' href='https://wa.me/"+
    wa[0].intl.replace("+","")+"?text="+
    encodeURIComponent(message)+"'>Ouvrir WhatsApp pour "+
    pfEsc(fmtNom(wa[0].nom))+"</a>":"")+
   "<p class='comm-prepare'>✓ Préparé le "+
   convDateHeure(JOUEURS_STATE.prepare.at,true)+
   " — rien n'a été envoyé.</p>";
 }
 saveState();}
document.addEventListener("click",function(e){
 var filtre=e.target.closest("[data-tj-filtre]");
 if(filtre){
  TJ_FILTRES[filtre.getAttribute("data-tj-filtre")]=
   filtre.getAttribute("data-tj-valeur");
  renderTousJoueurs();return;}
 if(e.target.closest("[data-tj-accord-seul]")){
  TJ_FILTRES.accordSeul=!TJ_FILTRES.accordSeul;
  TJ_FILTRES.filtresOuverts=true;
  renderTousJoueurs();return;}
 var cocher=e.target.closest("[data-tj-cocher]");
 if(cocher&&!cocher.disabled){
  var mode=cocher.getAttribute("data-tj-cocher");
  var joueurs=tousJoueursData();
  if(mode==="aucun")JOUEURS_STATE.coches={};
  else joueurs.filter(tjFiltre).forEach(function(j){
   if(mode==="affiches"||tjAccord(j))
    tjPoser(JOUEURS_STATE.coches,j,true);});
  renderTousJoueurs();saveState();return;}
 var canal=e.target.closest("[data-tj-canal]");
 if(canal){tjPreparer(canal.getAttribute("data-tj-canal"));return;}
 var copie=e.target.closest("[data-tj-copier]");
 if(copie){
  var quoi=copie.getAttribute("data-tj-copier");
  var texteCopie=window.__tjCopie&&window.__tjCopie[quoi];
  if(texteCopie)tjCopier(texteCopie,
   quoi==="emails"?"Les e-mails":
   quoi==="numeros"?"Les numéros WhatsApp":"Le message");
  return;}
 if(e.target.closest("[data-nav='tousjoueurs']"))
  setTimeout(renderTousJoueurs,0);});
document.addEventListener("change",function(e){
 var dest=e.target.closest("[data-tj-dest]");
 if(dest){
  var id=dest.getAttribute("data-tj-dest");
  var j=tousJoueursData().filter(function(x){
   return x.id===id;})[0];
  if(j)tjPoser(JOUEURS_STATE.coches,j,dest.checked);
  renderTousJoueurs();saveState();return;}
 var acc=e.target.closest("[data-tj-accord]");
 if(acc){
  var idA=acc.getAttribute("data-tj-accord");
  var jA=tousJoueursData().filter(function(x){
   return x.id===idA;})[0];
  if(jA)tjPoser(JOUEURS_STATE.accords,jA,acc.checked);
  renderTousJoueurs();saveState();
  if(jA)toast(fmtNom(jA.nom)+" : accord "+
   (acc.checked?"coché":"décoché")+
   ", sauvegardé à l'instant.");return;}});
document.addEventListener("input",function(e){
 if(e.target.id==="tjRecherche"){
  TJ_FILTRES.q=e.target.value;
  var pos=e.target.selectionStart;
  clearTimeout(window.__tjRechercheTimer);
  window.__tjRechercheTimer=setTimeout(function(){
   renderTousJoueurs();
   var champ=document.getElementById("tjRecherche");
   if(champ){champ.focus();
    try{champ.setSelectionRange(pos,pos);}catch(err){}}},140);
  return;}
 if(e.target.id==="tjObjet"||e.target.id==="tjTexte"){
  JOUEURS_STATE[e.target.id==="tjObjet"?"objet":"texte"]=
   e.target.value;
  saveState(true);}});
renderTousJoueurs();
document.addEventListener("change",function(e){
 var c=e.target.closest("[data-pf-accord],[data-pf-accord-fiche]");
 if(!c)return;
 var email,nom,licence;
 if(c.hasAttribute("data-pf-accord-fiche")){
  email=c.getAttribute("data-accord-email");
  nom=c.getAttribute("data-accord-nom");
  licence=c.getAttribute("data-accord-licence");}
 else{
  if(!pfCurrent)return;
  var tAcc=T(pfCurrent.teamId);
  var pAcc=getPlayer(tAcc,pfCurrent.idx);
  email=pAcc.email;nom=pAcc.nom;licence=pAcc.licence;}
 var jAcc=joueurAccordParIdentite(email,nom,licence)||
  {id:"nom:"+tjNorm(nom),aliasNom:"nom:"+tjNorm(nom),nom:nom};
 tjPoser(JOUEURS_STATE.accords,jAcc,c.checked);
 saveState();renderTousJoueurs();
 toast(fmtNom(nom)+" : accord "+(c.checked?"coché":"décoché")+
  ", sauvegardé à l'instant.");});

renderTeams(document.getElementById("teamSearch").value);
/* Présence, cycle de Yann, le même partout (Équipes,
   Poules, Tableau final, Planning, Convocation) : toucher
   le point fait tourner gris rien fait -> enveloppe rouge
   convocation envoyée -> enveloppe bleue confirmé ->
   vert présent -> gris rien fait. Fausse manipulation
   rattrapée en continuant de toucher. Sauvegardé à
   l'instant, Annuler défait. */
function convCyclePresence(cle){
 var joueur=convJoueur(cle);
 if(!joueur)return;
 var etat=convEtat(cle);
 var parts=cle.split("-");
 if(etat==="gris"){
  CONV_STATE.envois[cle]=Date.now();}
 else if(etat==="rouge"){
  CONV_STATE.confirmations[cle]=Date.now();
  setPlayerEdit(T(+parts[0]),+parts[1],"statut","Confirmé");}
 else if(etat==="bleu"){
  if(!CONV_STATE.envois[cle])CONV_STATE.envois[cle]=Date.now();
  if(!CONV_STATE.confirmations[cle])
   CONV_STATE.confirmations[cle]=Date.now();
  CONV_STATE.presences[cle]=Date.now();}
 else{
  delete CONV_STATE.presences[cle];
  delete CONV_STATE.confirmations[cle];
  delete CONV_STATE.envois[cle];
  setPlayerEdit(T(+parts[0]),+parts[1],"statut","En attente");}
 renderTeams(document.getElementById("teamSearch").value);
 if(typeof refreshPool==="function")refreshPool();
 if(typeof renderBracket==="function")renderBracket();
 if(typeof renderPlanning==="function")renderPlanning();
 if(typeof renderConvocation==="function")renderConvocation();
 if(typeof pfCurrent!=="undefined"&&pfCurrent&&
    pfCurrent.teamId+"-"+pfCurrent.idx===cle){
  var zone=document.getElementById("pfConvZone");
  if(zone)zone.innerHTML=pfConvHTML(T(pfCurrent.teamId),
   pfCurrent.idx);}
 saveState();
 toast(fmtNom(joueur.nom)+" : "+
  (etat==="gris"?"convocation envoyée, enveloppe rouge. Touchez encore : confirmé, enveloppe bleue."
   :etat==="rouge"?"confirmé, enveloppe bleue. Touchez encore : présent, point vert."
   :etat==="bleu"?"présent, point vert partout. Touchez encore : retour au point gris."
   :"rien fait, point gris de nouveau.")+
  " Sauvegardé à l'instant ; Annuler peut défaire.",5200);}
document.addEventListener("click",function(e){
 var b=e.target.closest("[data-conv-cycle]");
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 convCyclePresence(b.getAttribute("data-conv-cycle"));},true);
document.addEventListener("keydown",function(e){
 if(e.key!=="Enter"&&e.key!==" ")return;
 var b=e.target.closest&&e.target.closest("[data-conv-cycle]");
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 convCyclePresence(b.getAttribute("data-conv-cycle"));},true);


/* Planning : lancement et déplacement manuels, voir le bloc
   Planning plus haut. Aucun lancement automatique. */

/* Anciennes sauvegardes Jour J : variables gardées pour la
   compatibilité, les fonctions vivent dans Poules et Planning. */
var launched=0,currentScoreCourt=1;
/* Vue TV : diaporama automatique, navigation discrète.
   Pause au survol/focus, flèches du clavier, espace = pause. */
function tvPauseMaj(){
 var b=document.getElementById("btnTvPause");
 if(!b)return;
 var ic=document.getElementById("tvPauseIcone");
 var lab=document.getElementById("tvPauseLab");
 if(ic)ic.textContent=TV_PAUSED?"▶":"❚❚";
 if(lab)lab.textContent=TV_PAUSED?"Reprendre":"Pause";
 if(typeof tvRotationMaj==="function")tvRotationMaj();
 b.setAttribute("aria-pressed",TV_PAUSED);
 b.setAttribute("aria-label",TV_PAUSED
  ?"Reprendre le diaporama":"Mettre le diaporama en pause");}
(function(){
 var prev=document.getElementById("btnTvPrev");
 var next=document.getElementById("btnTvNext");
 var pause=document.getElementById("btnTvPause");
 var menuBtn=document.getElementById("btnTvMenu");
 var full=document.getElementById("btnTvFull");
 var close=document.getElementById("btnTvClose");
 var stage=document.getElementById("tvStage");
 if(prev)prev.addEventListener("click",function(){
  tvShowPage(TV_IDX-1);});
 if(next)next.addEventListener("click",function(){
  tvShowPage(TV_IDX+1);});
 if(pause)pause.addEventListener("click",function(){
  TV_PAUSED=!TV_PAUSED;TV_ELAPSED=0;tvPauseMaj();
  toast(TV_PAUSED?"Diaporama TV en pause."
   :"Diaporama TV repris.");});
 if(full)full.addEventListener("click",function(){
  var el=document.getElementById("tvFull");
  if(document.fullscreenElement){
   if(document.exitFullscreen)document.exitFullscreen();return;}
  if(el&&el.requestFullscreen){
   var p=el.requestFullscreen();
   if(p&&p.catch)p.catch(function(){
    toast("Plein écran refusé ici : l'écran TV reste affiché en plein cadre.");});
  }else toast("Plein écran non disponible ici : l'écran TV reste affiché en plein cadre.");});
 if(close)close.addEventListener("click",function(){
  if(document.fullscreenElement&&document.exitFullscreen)
   document.exitFullscreen();
  show("calendrier");});
 if(menuBtn)menuBtn.addEventListener("click",function(){
  var menu=document.getElementById("tvPagesMenu");
  if(!menu)return;
  tvMenuMaj();
  menu.hidden=!menu.hidden;
  menuBtn.setAttribute("aria-expanded",String(!menu.hidden));});
 document.addEventListener("click",function(e){
  if(!e.target.closest)return;
  var menu=document.getElementById("tvPagesMenu");
  var pg=e.target.closest("[data-tv-page]");
  if(pg){if(menu)menu.hidden=true;
   if(menuBtn)menuBtn.setAttribute("aria-expanded","false");
   tvShowPage(+pg.getAttribute("data-tv-page"));return;}
  if(e.target.closest("[data-tv-menu-close]")){
   if(menu)menu.hidden=true;
   if(menuBtn)menuBtn.setAttribute("aria-expanded","false");return;}
  if(e.target.closest("[data-tv-changer]")){
   if(menu)menu.hidden=true;
   TV_CHOIX_FORCE=true;renderTV();return;}
  var choix=e.target.closest("[data-tv-choisir]");
  if(choix){
   TV_CHOIX_FORCE=false;
   openTournoi(choix.getAttribute("data-tv-choisir"));
   TV_IDX=0;TV_PAUSED=false;tvPauseMaj();renderTV();
   toast("Vue TV : tournoi affiché.");return;}
  if(e.target.closest("[data-tv-equipes]")){
   TV_CHOIX_FORCE=false;show("equipes");return;}});
 document.addEventListener("keydown",function(e){
  var scr=document.getElementById("screen-tv");
  if(!scr||!scr.classList.contains("on"))return;
  if(e.key==="ArrowRight"){tvShowPage(TV_IDX+1);}
  else if(e.key==="ArrowLeft"){tvShowPage(TV_IDX-1);}
  else if(e.key===" "&&!/INPUT|TEXTAREA|SELECT/.test(
   document.activeElement&&document.activeElement.tagName||"")){
   e.preventDefault();TV_PAUSED=!TV_PAUSED;
   TV_ELAPSED=0;tvPauseMaj();}});
 tvPauseMaj();
})();
setInterval(function(){
 var scr=document.getElementById("screen-tv");
 if(!scr||!scr.classList.contains("on"))return;
 tvHeureMaj();
 if(TV_PAUSED||TV_PAGES.length<2){tvRotationMaj();return;}
 TV_ELAPSED++;
 if(TV_ELAPSED>=tvDureePage())tvShowPage(TV_IDX+1);
 else tvRotationMaj();
},1000);


/* ================= Sauvegarde immédiate à la seconde =================
   Chaque action écrit l'état complet dans le stockage local du navigateur,
   sans bouton Enregistrer. La sauvegarde précédente est conservée en copie
   de secours. Au rechargement, tout est restauré automatiquement. */
var SAVE_KEY="padelplus-maquette-sauvegarde-v1";
var BACKUP_KEY="padelplus-maquette-sauvegarde-secours-v1";
var HISTORY_KEY="padelplus-maquette-historique-v1";
var AVANT_KEY="padelplus-maquette-avant-restauration-v1";
var UNDO_KEY="padelplus-maquette-annuler-v1";
/* Empreinte de contrôle : détecte une sauvegarde abîmée. */
function empreinteEtat(texte){
 var h1=0xdeadbeef,h2=0x41c6ce57;
 for(var i=0;i<texte.length;i++){var c=texte.charCodeAt(i);
  h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
 h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
 h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
 return (h2>>>0).toString(16)+"-"+(h1>>>0).toString(16)+"-"+texte.length;}
/* Miroir IndexedDB : deuxième copie sur l'appareil, dans un
   stockage séparé du localStorage. Si l'un est effacé ou abîmé,
   l'autre permet de repartir. Écriture différée de 2 s. */
var idbMiroirTimer=null,idbMiroirEnAttente=null;
function idbOuvrir(){
 return new Promise(function(res,rej){
  if(!window.indexedDB){rej(new Error("absent"));return;}
  var rq=indexedDB.open("padelplus-sauvegarde-v1",1);
  rq.onupgradeneeded=function(){rq.result.createObjectStore("copies");};
  rq.onsuccess=function(){res(rq.result);};
  rq.onerror=function(){rej(rq.error);};});}
function idbEcrire(cle,valeur){
 return idbOuvrir().then(function(db){
  return new Promise(function(res,rej){
   var tx=db.transaction("copies","readwrite");
   tx.objectStore("copies").put(valeur,cle);
   tx.oncomplete=function(){db.close();res(true);};
   tx.onerror=function(){db.close();rej(tx.error);};});});}
function idbLire(cle){
 return idbOuvrir().then(function(db){
  return new Promise(function(res,rej){
   var rq=db.transaction("copies","readonly").objectStore("copies").get(cle);
   rq.onsuccess=function(){db.close();res(rq.result||null);};
   rq.onerror=function(){db.close();rej(rq.error);};});});}
function miroirIndexedDB(payload){
 idbMiroirEnAttente=payload;
 if(idbMiroirTimer)return;
 idbMiroirTimer=setTimeout(function(){
  idbMiroirTimer=null;
  var p=idbMiroirEnAttente;idbMiroirEnAttente=null;
  if(p)idbEcrire("dernier",p).catch(function(){});},2000);}
window.addEventListener("pagehide",function(){
 if(idbMiroirEnAttente)idbEcrire("dernier",idbMiroirEnAttente).catch(function(){});});
/* Demander au navigateur de ne pas effacer le stockage. */
if(navigator.storage&&navigator.storage.persist)
 navigator.storage.persist().catch(function(){});
/* Historique local : copies récentes serrées, anciennes espacées,
   pour couvrir des heures et des jours, pas 4 minutes. */
function elaguerHistoriqueLocal(hist){
 var trie=hist.slice().sort(function(a,b){return a.at-b.at;});
 var gardes=[],dernierGarde=null,maintenant=Date.now();
 for(var i=trie.length-1;i>=0;i--){
  var age=maintenant-trie[i].at;
  var espacement=age<10*60000?20000:age<2*3600000?5*60000:
   age<48*3600000?3600000:86400000;
  if(!dernierGarde||dernierGarde-trie[i].at>=espacement){
   gardes.unshift(trie[i]);dernierGarde=trie[i].at;}}
 while(gardes.length>40)gardes.shift();
 while(gardes.length>6&&JSON.stringify(gardes).length>1400000)gardes.shift();
 return gardes;}
/* Pile Annuler persistée : survit à la fermeture (10 actions). */
function sauverPileAnnuler(){
 try{
  var pile=undoStack.slice(-10);
  while(pile.length>1&&JSON.stringify(pile).length>700000)pile.shift();
  localStorage.setItem(UNDO_KEY,JSON.stringify(pile));
 }catch(e){}}
var lastSavedAt=null,lastStateStr=null,saveFailed=false;
var TEXT_IDS=["importState",
 "confCount","waitCount","playerConfirmState",
 "clotureState","pendingList"];
var BTN_IDS=["btnPlayerConfirm","btnCloture","btnArchive"];
var SEG_IDS=["segCat","segSexe","segEquipes","segTetes","segGrandeFormule","segPoules","segQualifies","segMeilleurs","segDepartage","segDepartageFormat","segClassement","segTerrains","poolTabs"];
function fieldEls(){
 return Array.prototype.filter.call(
  document.querySelectorAll("#screens input,#screens select,#screens textarea"),
  function(el){return !(el.id&&(el.id.indexOf("pm-")===0||
   el.id.indexOf("bm-")===0||
   /* Heures de convocation et formulaires Actions :
      l'état vit dans CONV_STATE / EQ_STATE, pas dans le champ,
      sinon un même changement crée deux actions à annuler. */
   el.id.indexOf("convHeure-")===0||
   el.id==="commRecherche"||el.hasAttribute("data-comm-dest")||
   el.id.indexOf("tj")===0||el.hasAttribute("data-tj-dest")||
   el.hasAttribute("data-tj-accord")||
   el.id.indexOf("lim-")===0||
   el.classList.contains("settingToggle")||
   el.id==="supaEmail"||el.id==="supaPassword"||el.type==="password"||
   el.id.indexOf("eqAdd")===0||
   el.id.indexOf("eqBase")===0||
   /* Import Moja : le fichier choisi et le texte collé ne sont
      pas des données du tournoi, ils ne doivent ni être
      sauvegardés ni polluer Annuler. */
   el.id==="mojaFichier"||el.id==="mojaColle"||
   el.id==="eqManuel"||
   el.type==="file"))&&
   !el.hasAttribute("data-tj-dest")&&
   !el.hasAttribute("data-tj-accord")&&
   !el.hasAttribute("data-eq-heure")&&
   !el.hasAttribute("data-pm-format")&&
   !el.hasAttribute("data-bm-format")&&
   !el.hasAttribute("data-plan-format")&&
   !el.hasAttribute("data-ind-montant")&&
   !el.hasAttribute("data-versement-field")&&
   !el.hasAttribute("data-versement-form")&&
   !el.hasAttribute("data-club-field")&&
   !el.hasAttribute("data-fiche-field")&&
   !el.hasAttribute("data-frais-field")&&
   !el.hasAttribute("data-moja-eq")&&
   !el.hasAttribute("data-moja-map")&&
   el.name!=="mojaMode";});}
function collectState(){
 var st={screen:SCREENS[current].id,
  menuHidden:document.querySelector(".app").classList.contains("menu-hidden"),
  launched:launched,scoreCourt:currentScoreCourt,
  scoreOpen:false,
  fields:{},segs:{},texts:{},buttons:{},launch:[],timers:[]};
 fieldEls().forEach(function(el,i){
  if(el.id==="calPreview")return;
  st.fields[el.id||("champ-"+i)]={v:el.value,c:!!el.checked};});
 SEG_IDS.forEach(function(id){st.segs[id]=segValue(id);});
 TEXT_IDS.forEach(function(id){var el=document.getElementById(id);if(el)st.texts[id]=el.innerHTML;});
 BTN_IDS.forEach(function(id){var b=document.getElementById(id);
  if(b)st.buttons[id]={t:b.textContent,d:b.disabled};});
 document.querySelectorAll("[data-launch]").forEach(function(b){
  st.launch.push({t:b.textContent,d:b.disabled});});
 document.querySelectorAll(".timer").forEach(function(el){
  st.timers.push(el.getAttribute("data-mins"));});
 /* Les défauts D puis D2 (1 set à 9 jeux, point décisif)
    ont été proposés une fois chacun : ensuite, le format
    choisi par Yann est respecté tel quel. */
 st.formatDefautD=true;
 st.formatDefautD2=true;
 st.classementDefautNon=true;
 st.classementPoulesNonV2=true;
 st.indemnites=JSON.parse(JSON.stringify(indemnitesState));
 st.clubsIndem=JSON.parse(JSON.stringify(clubsIndemState));
 st.bureauTab=currentBureauTab();
 st.cal={y:calYear,m:calMonth};
 st.calView=calView;
 st.calAlt=calAlt;
 st.tournoiDetails=JSON.parse(JSON.stringify(tournoiDetails));
 st.createdTournois=JSON.parse(JSON.stringify(CREATED_TOURNOIS));
 st.creationAuto=(typeof creationAuto!=="undefined"&&creationAuto)
  ?{key:creationAuto.key||null,
    confirme:creationAuto.confirme||""}
  :{key:null,confirme:""};
 st.openTournoi=openTournoiKey;
 synchroniserBucket();
 st.socleReel=true;
 st.tournoisData=JSON.parse(JSON.stringify(TOURNOIS_DATA));
 st.mojaDone=Object.keys(mojaDone).filter(function(id){return mojaDone[id];});
 st.playerEdits=JSON.parse(JSON.stringify(PLAYER_EDITS));
 st.equipesActions=JSON.parse(JSON.stringify(EQ_STATE));
 st.planning={places:JSON.parse(JSON.stringify(PLAN_STATE.places))};
 st.poolMatches=JSON.parse(JSON.stringify(POOL_STATE));
 st.teamNotes=JSON.parse(JSON.stringify(TEAM_NOTES));
 st.bracket=JSON.parse(JSON.stringify(BRACKET_STATE));
 st.convocation=JSON.parse(JSON.stringify(CONV_STATE));
 st.messagesGeneraux=JSON.parse(JSON.stringify(COMM_STATE));
 st.tousJoueurs=JSON.parse(JSON.stringify(JOUEURS_STATE));
 st.navOpen={};
 document.querySelectorAll("[data-navsec]").forEach(function(el){
  st.navOpen[el.getAttribute("data-navsec")]=el.classList.contains("open");});
 st.nav=navStack.slice(-50);
 st.undone=!!suppressUndo;
 return st;
}
function fmtTime(d){return d.getHours()+" h "+("0"+d.getMinutes()).slice(-2)+
 " min "+("0"+d.getSeconds()).slice(-2)+" s";}
/* Mini-pastille de sauvegarde, en haut à côté d'Annuler : point vert
   et « Sauvegardé 13 h 51 », rien de plus. Le texte seul est mis à jour
   ici (toutes les secondes, sans réafficher la pastille) ; c'est
   showSavePill, appelé à chaque sauvegarde réelle, qui la montre
   2 secondes avant le fondu. En cas d'échec, point rouge et pastille
   maintenue visible jusqu'au rétablissement. */
function updateSaveIndicator(){
 var pill=document.getElementById("savePill");
 var pillText=document.getElementById("savePillText");
 if(saveFailed){
  pill.classList.add("error");
  pillText.textContent="Sauvegarde impossible";
  return;
 }
 pill.classList.remove("error");
 if(!lastSavedAt)return;
 var mm=("0"+lastSavedAt.getMinutes()).slice(-2);
 pillText.innerHTML="Sauvegardé <span class='savetime'>"+
  lastSavedAt.getHours()+" h "+mm+"</span>";
 var ls=document.getElementById("lastSaveSettings");
 if(ls)ls.textContent=lastSavedAt.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})
  +" à "+fmtTime(lastSavedAt)+" — copie de secours conservée.";
}
var savePillTimer=null;
function showSavePill(){
 var pill=document.getElementById("savePill");
 if(!pill)return;
 pill.classList.add("show");
 clearTimeout(savePillTimer);
 if(saveFailed)return;
 savePillTimer=setTimeout(function(){pill.classList.remove("show");},2000);
}
/* « Annuler » : on compare l'état d'avant et l'état d'après pour savoir
   quelle action vient d'être faite. La simple navigation, le menu, les
   minuteurs et la recherche ne sont pas des actions à annuler. */
function comparableState(st){
 var c=JSON.parse(JSON.stringify(st));
 delete c.screen;delete c.menuHidden;delete c.bureauTab;delete c.navOpen;delete c.timers;delete c.cal;delete c.calAlt;delete c.calView;
 delete c.teamDetail;delete c.nav;delete c.undone;delete c.scoreCourt;delete c.scoreOpen;delete c.openTournoi;
 delete c.launched;delete c.launch;delete c.timers;
 /* Le brouillon Nouveau tournoi seul n'est pas une action
    à annuler : la création et les modifications comptent
    par le tournoi lui-même, dans createdTournois. */
 delete c.creationAuto;
 /* Socle réel : les données par tournoi font foi. Les anciens
    champs globaux (copie du tournoi ouvert) sont ignorés pour
    ne pas créer de fausse action quand on change de tournoi.
    Un compartiment encore vide ne compte pas : ouvrir un
    tournoi n'est pas une action à annuler. */
 if(!c.tournoisData||typeof c.tournoisData!=="object")
  c.tournoisData={};
 Object.keys(c.tournoisData).forEach(function(k){
  var b=c.tournoisData[k]||{};
  var vide=!(b.teams&&b.teams.length)&&
   !(b.eq&&b.eq.extra&&b.eq.extra.length)&&
   !(b.playerEdits&&Object.keys(b.playerEdits).length);
  if(vide)delete c.tournoisData[k];});
 delete c.playerEdits;delete c.equipesActions;
 delete c.poolMatches;delete c.bracket;delete c.convocation;
 delete c.planning;delete c.teamNotes;delete c.messagesGeneraux;
 if(c.tousJoueurs)c.tousJoueurs={coches:c.tousJoueurs.coches||{},
  accords:c.tousJoueurs.accords||{}};
 delete c.socleReel;
 if(c.texts){["scoreTitle","scoreTeam0","scoreTeam1","scoreState",
  "scoreHistory","launchState","score-0-1","score-0-2","score-0-3",
  "score-1-1","score-1-2","score-1-3","court-1-0","court-1-1",
  "court-2-0","court-2-1","court-3-0","court-3-1","court-4-0",
  "court-4-1"].forEach(function(k){delete c.texts[k];});}
 if(!c.planning||!c.planning.places||
    c.planning.launched!==undefined)
  c.planning=JSON.parse(PLAN_DEFAULT_JSON);
 /* Ancienne sauvegarde, avant les matchs de poule M1 à M6 :
    l'état de départ de la démonstration, pour ne pas créer une
    fausse action à annuler à la première sauvegarde. */
 if(!c.equipesActions)
  c.equipesActions={extra:[],effacees:false};
 if(!c.poolMatches)c.poolMatches=JSON.parse(POOL_DEFAULT_JSON);
 if(!c.teamNotes||typeof c.teamNotes!=="object")c.teamNotes={};
 if(!c.bracket)c.bracket=JSON.parse(BRACKET_DEFAULT_JSON);
 if(c.bracket){delete c.bracket.vue;delete c.bracket.taille;
  if(c.bracket.tirage===undefined)c.bracket.tirage=null;
  if(c.bracket.placements===undefined)c.bracket.placements={};
  /* Le format du tournoi suit les réglages de Nouveau tournoi
     ou le tournoi sélectionné : ce n'est pas une action en plus. */
  delete c.bracket.format;
  if(c.bracket.parTaille)
   Object.keys(c.bracket.parTaille).forEach(function(B){
    var par=c.bracket.parTaille[B]||{};
    Object.keys(par).forEach(function(id){
     if(par[id]&&par[id].format===undefined)
      par[id].format=null;
     if(par[id]&&par[id].finiA===undefined)
      par[id].finiA=null;});});}
 /* Ancienne sauvegarde, avant le choix du premier match :
    l'appariement par défaut, pas une fausse action à annuler. */
 ["A","B","C","D","E","F","G","H"].forEach(function(l){
  if(!c.poolMatches[l])return;
  if(!poolPairesOk(c.poolMatches[l].paires))
   c.poolMatches[l].paires=poolPairesCopie(POOL_PAIRES[0]);
  if(c.poolMatches[l].m)Object.keys(c.poolMatches[l].m)
   .forEach(function(k){
    if(c.poolMatches[l].m[k].piste===undefined)
     c.poolMatches[l].m[k].piste=null;
    if(c.poolMatches[l].m[k].abandon===undefined)
     c.poolMatches[l].m[k].abandon=false;
    if(c.poolMatches[l].m[k].a===undefined)
     c.poolMatches[l].m[k].a=null;
    if(c.poolMatches[l].m[k].b===undefined)
     c.poolMatches[l].m[k].b=null;
    if(c.poolMatches[l].m[k].format===undefined)
     c.poolMatches[l].m[k].format=null;
    if(c.poolMatches[l].m[k].finiA===undefined)
     c.poolMatches[l].m[k].finiA=null;
    if(!c.formatDefautD&&c.poolMatches[l].m[k].etat==="termine"&&
       !c.poolMatches[l].m[k].wo&&!c.poolMatches[l].m[k].abandon)
     c.poolMatches[l].m[k].score=
      poolScoreExemple9(c.poolMatches[l].m[k].score);});});
 /* Nouveau défaut : pas de classement des poules. L'ancien
    Oui par défaut devient Non une seule fois, sans créer de
    fausse action à annuler ; ensuite le choix de Yann reste. */
 if(!c.classementDefautNon){
  c.classementDefautNon=true;
  if(c.segs)c.segs.segClassement="non";}
 /* Classement des poules : Non par défaut, aussi dans le
    tournoi exemple. Un ancien Oui ne compte pas : aucun match
    de classement des poules tant que Oui n'est pas touché
    dans Paramètres du tournoi, en haut de la page. */
 if(!c.classementPoulesNonV2){
  c.classementPoulesNonV2=true;
  if(c.segs)c.segs.segClassement="non";
  if(c.bracket&&c.bracket.format)
   c.bracket.format.classementPoules=false;
  if(c.tournoiDetails&&c.tournoiDetails.byId)
   Object.keys(c.tournoiDetails.byId).forEach(function(k){
    var d=c.tournoiDetails.byId[k];
    if(d&&d.params)d.params.matchsClassement="non";});
  if(Array.isArray(c.createdTournois))
   c.createdTournois.forEach(function(t){
    if(t)t.matchsClassement="non";});}
 if(c.texts)delete c.texts.drawState;
 if(!c.indemnites||!c.indemnites.byKey)c.indemnites={byKey:{}};
 if(!Array.isArray(c.indemnites.versements))
  c.indemnites.versements=[];
 if(!c.clubsIndem||!c.clubsIndem.clubs||!c.clubsIndem.fiche)
  c.clubsIndem={clubs:{},frais:{},fiche:{club:"Carré Padel",cat:"P250",
   tournoiKey:"",joueurs:null,prixInscription:25,tubes:null}};
 if(c.fields){delete c.fields.teamSearch;delete c.fields.regSearch;
  delete c.fields.eqManuel;
  Object.keys(c.fields).forEach(function(k){
   if(k.indexOf("convHeure-")===0||k.indexOf("eqAdd")===0||
      k.indexOf("eqBase")===0)delete c.fields[k];});}
 if(c.segs){delete c.segs.poolTabs;}
 /* Ancien format des matchs (cases, avant les codes FFT 2027) :
    ramené à son code pour que la migration seule ne crée pas
    une fausse action à annuler. */
 if(c.fields){
  if(!c.fields.formatMatch)
   c.fields.formatMatch={v:matchFormatCode(c.segs&&c.segs.segMatchFormat),c:false};
  else c.fields.formatMatch={v:matchFormatCode(c.fields.formatMatch.v),c:false};
  if(c.fields.defFormat)
   c.fields.defFormat={v:matchFormatCode(c.fields.defFormat.v),c:false};}
 if(c.fields){
  delete c.fields.heureT;
  if(!c.fields.heureDebut)c.fields.heureDebut={v:"09:00",c:false};}
 if(c.segs){
  delete c.segs.segMoment;
  var nEq=+c.segs.segEquipes||16;
  if(!c.segs.segTetes)c.segs.segTetes=String(tetesPour(nEq)[1]);
  if(c.segs.segFormat==="Tableau direct")c.segs.segPoules="direct";
  if(!c.segs.segPoules)c.segs.segPoules=
   poulesPour(nEq-(+c.segs.segTetes||0))[0][0];
  if(!c.segs.segQualifies)c.segs.segQualifies="1";
  if(c.segs.segMeilleurs==null)c.segs.segMeilleurs="0";
  if(!c.segs.segClassement)c.segs.segClassement="non";
  delete c.segs.segFormat;
  delete c.segs.segMatchFormat;}
 if(c.texts){delete c.texts.creationDetail;delete c.texts.creationResume;
  /* L'état de l'import simulé ne crée pas d'action à annuler, et
     l'ancien texte (32 joueurs) ne doit pas revenir après la
     mise à jour de l'écran Équipes (20 équipes, 40 joueurs). */
  delete c.texts.importState;}
 /* Ancienne sauvegarde, avant le défaut D : l'ancien défaut
    B1 devient D1 une seule fois, sans créer de fausse action
    à annuler. Un autre format choisi est gardé. */
 if(!c.formatDefautD){
  c.formatDefautD=true;
  if(c.fields){
   if(c.fields.formatMatch&&c.fields.formatMatch.v==="B1")
    c.fields.formatMatch={v:"D1",c:false};
   if(c.fields.defFormat&&c.fields.defFormat.v==="B1")
    c.fields.defFormat={v:"D1",c:false};}}
 /* Nouveau défaut D2, une seule fois : l'ancien défaut D1
    devient D2, point décisif à égalité. Un autre format
    choisi ensuite est gardé tel quel. */
 if(!c.formatDefautD2){
  c.formatDefautD2=true;
  if(c.fields){
   if(c.fields.formatMatch&&c.fields.formatMatch.v==="D1")
    c.fields.formatMatch={v:"D2",c:false};
   if(c.fields.defFormat&&c.fields.defFormat.v==="D1")
    c.fields.defFormat={v:"D2",c:false};}}
 /* Comparaison à clés triées : l'ordre des clés ne doit pas
    créer une fausse action quand un réglage nouveau apparaît. */
 function tri(o){
  if(Array.isArray(o))return o.map(tri);
  if(o&&typeof o==="object"){
   var r={};Object.keys(o).sort().forEach(function(k){r[k]=tri(o[k]);});
   return r;}
  return o;}
 return JSON.stringify(tri(c));
}
function meaningfulChange(prev,next){
 return comparableState(prev)!==comparableState(next);
}
function fieldLabel(key){
 var names={lieu:"le club du tournoi",dateT:"la date du tournoi",
  selCat:"la catégorie",
  selSexe:"le choix Messieurs / Dames / Mixte",selFormat:"la formule du tournoi",
  nbEquipes:"le nombre d'équipes",nbTerrains:"le nombre de pistes",heureDebut:"l'heure de début du tournoi",
  formatMatch:"le format du match",
  defFormat:"le format de match par défaut",defMail:"l'adresse d'envoi des convocations"};
 if(names[key])return names[key];
 var el=document.getElementById(key);
 if(!el&&key.indexOf("champ-")===0)el=fieldEls()[+key.slice(6)];
 if(el){
  if(el.getAttribute("data-name"))return "le réglage « "+el.getAttribute("data-name")+" »";
  var lab=document.querySelector("label[for='"+key+"']");
  if(lab)return "« "+lab.textContent.trim().toLowerCase()+" »";
  if(el.getAttribute("aria-label"))return "« "+el.getAttribute("aria-label").toLowerCase()+" »";}
 return "un réglage";
}
function actionLabel(prev,next){
 /* Socle réel : quel compartiment de tournoi a changé, et quoi */
 var tdP=prev.tournoisData||{},tdN=next.tournoisData||{};
 var cles={};Object.keys(tdP).concat(Object.keys(tdN))
  .forEach(function(k){cles[k]=true;});
 var bucketChange=null;
 Object.keys(cles).forEach(function(k){
  if(JSON.stringify(tdP[k]||null)!==JSON.stringify(tdN[k]||null))
   bucketChange=k;});
 if(bucketChange){
  var bp=tdP[bucketChange]||{},bn=tdN[bucketChange]||{};
  if(JSON.stringify(bp.teams||[])!==JSON.stringify(bn.teams||[]))
   return (bn.teams&&bn.teams.length)
    ?"la constitution des équipes du tournoi"
    :"l'effacement des équipes du tournoi";
  if(JSON.stringify(bp.eq||null)!==JSON.stringify(bn.eq||null))
   return "les équipes en attente du tournoi";
  if(JSON.stringify(bp.playerEdits||{})!==
     JSON.stringify(bn.playerEdits||{}))
   return "le paiement ou la fiche d'un joueur";
  if(JSON.stringify(bp.pool||null)!==JSON.stringify(bn.pool||null))
   return "le match de poule (lancement, score ou balles)";
  if(JSON.stringify(bp.bracket||null)!==
     JSON.stringify(bn.bracket||null))
   return "le tableau final";
  if(JSON.stringify(bp.conv||null)!==JSON.stringify(bn.conv||null))
   return "la convocation du tournoi";
  if(JSON.stringify(bp.plan||null)!==JSON.stringify(bn.plan||null))
   return "le déplacement d'un match dans le Planning";
  if(JSON.stringify(bp.notes||{})!==JSON.stringify(bn.notes||{}))
   return "la note d'équipe";
  return "le tournoi";}
 if(JSON.stringify((prev.tousJoueurs||{}).accords||{})!==
    JSON.stringify((next.tousJoueurs||{}).accords||{}))
  return "l'accord d'un joueur";
 if(JSON.stringify((prev.tousJoueurs||{}).coches||{})!==
    JSON.stringify((next.tousJoueurs||{}).coches||{}))
  return "la sélection des joueurs";
 function txtChanged(id){
  return (prev.texts&&prev.texts[id])!==(next.texts&&next.texts[id]);}
 function btnChanged(id){
  return JSON.stringify(prev.buttons&&prev.buttons[id])!==JSON.stringify(next.buttons&&next.buttons[id]);}
 if(txtChanged("scoreHistory"))
  return (next.texts.scoreHistory||"").length>(prev.texts.scoreHistory||"").length
   ?"la validation du score":"la correction du score";
 if(txtChanged("scoreState")||txtChanged("score-0-1")||txtChanged("score-0-2")||
    txtChanged("score-0-3")||txtChanged("score-1-1")||txtChanged("score-1-2")||txtChanged("score-1-3"))
  return "la saisie du score";
 if(btnChanged("btnCloture")||txtChanged("clotureState"))return "la clôture du tournoi";
 if(btnChanged("btnArchive"))return "l'archivage du tournoi";
 if(btnChanged("btnConfirmMail")||txtChanged("confCount")||txtChanged("waitCount")||
    btnChanged("btnPlayerConfirm")||txtChanged("playerConfirmState"))
  return "la confirmation d'inscription";
 if(btnChanged("btnRelance")||txtChanged("pendingList"))
  return "la relance des joueurs sans réponse";
 if(prev.launched!==next.launched||
    JSON.stringify(prev.launch)!==JSON.stringify(next.launch)||txtChanged("launchState"))
  return "le lancement du match";
 if(JSON.stringify(prev.mojaDone||[])!==JSON.stringify(next.mojaDone||[]))
  return "le classement rentré sur Moja";
 if(JSON.stringify(prev.equipesActions||null)!==
    JSON.stringify(next.equipesActions||null)){
  var eqPrev=prev.equipesActions||{extra:[],effacees:false};
  var eqNext=next.equipesActions||{extra:[],effacees:false};
  if(eqNext.effacees&&!eqPrev.effacees)
   return "l'effacement de toutes les équipes";
  if((eqNext.extra||[]).length>(eqPrev.extra||[]).length)
   return "l'ajout d'une équipe en attente";
  return "la constitution des équipes depuis Moja";}
 if(JSON.stringify(prev.teamNotes||{})!==JSON.stringify(next.teamNotes||{}))
  return "la note d'équipe";
 if(JSON.stringify(prev.playerEdits||{})!==JSON.stringify(next.playerEdits||{})){
  /* Paiement rapide : seuls les champs de paiement bougent. */
  var payKeys={paye:1,mode:1,montant:1,prix:1,payScope:1,payPar:1};
  var quePaiement=true;
  [prev.playerEdits||{},next.playerEdits||{}].forEach(
   function(edits){
    Object.keys(edits).forEach(function(k){
     Object.keys(edits[k]||{}).forEach(function(champ){
      var autre=(edits===(prev.playerEdits||{})
       ?(next.playerEdits||{}):(prev.playerEdits||{}))[k]||{};
      if(JSON.stringify(edits[k][champ])!==
         JSON.stringify(autre[champ])&&!payKeys[champ])
       quePaiement=false;});});});
  return quePaiement?"le paiement d'un joueur"
   :"la correction dans la fiche du joueur";}
 if(JSON.stringify((prev.bracket||{}).tirage||null)!==
    JSON.stringify((next.bracket||{}).tirage||null))
  return "le tirage au sort du tableau final";
 if((prev.bracket||{}).tirageAnimation!==
    (next.bracket||{}).tirageAnimation)
  return "le choix de l'animation du tirage";
 if(JSON.stringify((prev.bracket||{}).placements||{})!==
    JSON.stringify((next.bracket||{}).placements||{}))
  return "l'échange d'équipes dans le tableau final";
 if(JSON.stringify(prev.convocation||null)!==
    JSON.stringify(next.convocation||null)){
  if(JSON.stringify((prev.convocation||{}).heures||{})!==
     JSON.stringify((next.convocation||{}).heures||{}))
   return "l'heure de convocation";
  return "la convocation du tournoi";}
 if(JSON.stringify(prev.poolMatches||{})!==
    JSON.stringify(next.poolMatches||{})){
  function compte(st,etat){
   var n=0;["A","B","C","D","E","F","G","H"].forEach(function(l){
    var p=st&&st.poolMatches&&st.poolMatches[l];
    if(p&&p.m)Object.keys(p.m).forEach(function(k){
     if(p.m[k].etat===etat)n++;});});
   return n;}
  function balles(st){
   var n=0;["A","B","C","D","E","F","G","H"].forEach(function(l){
    var p=st&&st.poolMatches&&st.poolMatches[l];
    if(p&&p.m)Object.keys(p.m).forEach(function(k){
     if(p.m[k].balles)n++;});});
   return n;}
  if(compte(next,"termine")>compte(prev,"termine"))
   return "la saisie du score dans la poule";
  if(compte(next,"termine")<compte(prev,"termine"))
   return "la correction du score, ou la poule recommencée à zéro";
  var scorePouleChange=["A","B","C","D","E","F","G","H"].some(function(l){
   var avant=(prev.poolMatches[l]||{}).m||{},
       apres=(next.poolMatches[l]||{}).m||{};
   return Object.keys(apres).some(function(k){
    var a=avant[k]||{},b=apres[k]||{};
    return a.etat==="termine"&&b.etat==="termine"&&
     (a.score!==b.score||a.winner!==b.winner||
      !!a.wo!==!!b.wo||!!a.abandon!==!!b.abandon);});});
  if(scorePouleChange)
   return "la correction du score dans la poule";
  if(compte(next,"encours")>compte(prev,"encours"))
   return "le lancement du match de poule";
  if(compte(next,"encours")<compte(prev,"encours"))
   return "la réinitialisation du match de poule";
  if(balles(next)!==balles(prev))
   return "les balles neuves du match de poule";
  return "le nouvel ordre des matchs de la poule";}
 if(JSON.stringify(((prev.bracket||
     JSON.parse(BRACKET_DEFAULT_JSON)).parTaille)||{})!==
    JSON.stringify(((next.bracket||
     JSON.parse(BRACKET_DEFAULT_JSON)).parTaille)||{})){
  function compteB(st,etat){
   var n=0,par=(st&&st.bracket&&st.bracket.parTaille)||{};
   Object.keys(par).forEach(function(B){
    Object.keys(par[B]||{}).forEach(function(k){
     if(par[B][k].etat===etat)n++;});});
   return n;}
  if(compteB(next,"termine")>compteB(prev,"termine"))
   return "la saisie du score dans le tableau final";
  if(compteB(next,"termine")<compteB(prev,"termine"))
   return "la correction du score, ou le tableau recommencé à zéro";
  var scoreTableauChange=Object.keys(
   (next.bracket||{}).parTaille||{}).some(function(B){
   var avant=((prev.bracket||{}).parTaille||{})[B]||{},
       apres=((next.bracket||{}).parTaille||{})[B]||{};
   return Object.keys(apres).some(function(k){
    var a=avant[k]||{},b=apres[k]||{};
    return a.etat==="termine"&&b.etat==="termine"&&
     (a.score!==b.score||a.winner!==b.winner||
      !!a.wo!==!!b.wo||!!a.abandon!==!!b.abandon);});});
  if(scoreTableauChange)
   return "la correction du score dans le tableau final";
  if(compteB(next,"encours")>compteB(prev,"encours"))
   return "le lancement du match du tableau final";
  if(compteB(next,"encours")<compteB(prev,"encours"))
   return "la réinitialisation du match du tableau final";
  return "le tableau final";}
 if(JSON.stringify(prev.planning||{})!==JSON.stringify(next.planning||{}))
  return "le déplacement d'un match dans le Planning";
 if(JSON.stringify(prev.tournoiDetails||{})!==JSON.stringify(next.tournoiDetails||{})){
  var pp=(prev.tournoiDetails||{}).phone||"",np=(next.tournoiDetails||{}).phone||"";
  if(pp!==np)return "le numéro du juge-arbitre";
  var byP=(prev.tournoiDetails||{}).byId||{},
      byN=(next.tournoiDetails||{}).byId||{},annuleChange=null;
  var exceptionChange=null;
  Object.keys(byP).concat(Object.keys(byN)).forEach(function(k){
   var a=!!(byP[k]&&byP[k].annule),b=!!(byN[k]&&byN[k].annule);
   if(a!==b)annuleChange=b;
   var a2=!!(byP[k]&&byP[k].indemniteException),
       b2=!!(byN[k]&&byN[k].indemniteException);
   if(a2!==b2)exceptionChange=b2;});
  var supP=(prev.tournoiDetails||{}).supprimes||{},
      supN=(next.tournoiDetails||{}).supprimes||{};
  if(JSON.stringify(supP)!==JSON.stringify(supN))
   return Object.keys(supN).length>Object.keys(supP).length
    ?"la suppression définitive du tournoi"
    :"le retour du tournoi supprimé";
  if(annuleChange!==null)
   return annuleChange?"l'annulation du tournoi"
    :"le rétablissement du tournoi";
  if(exceptionChange!==null)
   return exceptionChange
    ?"l'exception d'indemnité pour ce tournoi de Lésigny"
    :"le retour dans le salaire de ce tournoi de Lésigny";
  var paramsChange=Object.keys(byP).concat(Object.keys(byN))
   .some(function(k){
    return JSON.stringify((byP[k]||{}).params||null)!==
     JSON.stringify((byN[k]||{}).params||null);});
  if(paramsChange)return "la modification du tournoi";
  return "les paramètres du tournoi";}
 if(JSON.stringify(prev.indemnites||{})!==JSON.stringify(next.indemnites||{})){
  if(JSON.stringify((prev.indemnites||{}).versements||[])!==
     JSON.stringify((next.indemnites||{}).versements||[]))
   return "le versement d'un club";
  return "les indemnités";}
 if(JSON.stringify(prev.clubsIndem||{})!==JSON.stringify(next.clubsIndem||{})){
  var cfPrev=(prev.clubsIndem||{}).fiche||{},cfNext=(next.clubsIndem||{}).fiche||{};
  if(JSON.stringify(cfPrev)!==JSON.stringify(cfNext))
   return "le calcul de la fiche d'indemnisation";
  return "la fiche du club (indemnisation)";}
 if(JSON.stringify(prev.createdTournois||[])!==JSON.stringify(next.createdTournois||[])){
  var nbAvant=(prev.createdTournois||[]).length,
      nbApres=(next.createdTournois||[]).length;
  if(nbApres<nbAvant)return "la suppression du tournoi du calendrier";
  if(nbApres===nbAvant)return "la modification du tournoi du calendrier";
  var ajoute=(next.createdTournois||[])[nbApres-1];
  return ajoute&&ajoute.manuel
   ?"l'ajout du tournoi au calendrier"
   :"la création du tournoi, ajouté au Calendrier";}
 if(txtChanged("importState"))return "le contrôle des joueurs importés de Moja";
 var segNames={segCat:"Catégorie",segSexe:"Messieurs / Dames / Mixte",
  segEquipes:"Nombre d'équipes",
  segTetes:"Nombre de têtes de série",segPoules:"Formules proposées",
  segQualifies:"Qualifiés par poule",
  segMeilleurs:"Meilleurs seconds qualifiés",
  segDepartage:"Départage des meilleurs seconds",
  segDepartageFormat:"Format du match de barrage",
  segClassement:"Matchs de classement des poules",
  segTerrains:"Nombre de pistes"};
 for(var sid in segNames){
  if(prev.segs&&next.segs&&prev.segs[sid]&&next.segs[sid]&&
     prev.segs[sid]!==next.segs[sid])
   return "le réglage « "+segNames[sid]+" : "+
    (sid==="segPoules"
     ?pouleLabel((+next.segs.segEquipes||20)-
      (+next.segs.segTetes||0),next.segs[sid])
     :sid==="segDepartage"
     ?({goal:"au goal-average",match:"match entre les deuxièmes",
        tirage:"tirage au sort"}[next.segs[sid]]||next.segs[sid])
     :sid==="segDepartageFormat"
     ?({stb:"super tie-break",set4:"set de 4 jeux",
        set6:"set de 6 jeux",set9:"set de 9 jeux"}[next.segs[sid]]||
       next.segs[sid])
     :next.segs[sid])+" »";}
 var pf=prev.fields||{},nf=next.fields||{};
 for(var key in nf){
  if(JSON.stringify(pf[key])!==JSON.stringify(nf[key])&&key!=="teamSearch"){
   if(key==="formatMatch")
    return "le format du match choisi : "+matchFormatLabel(nf[key].v);
   if(key==="defFormat")
    return "le format de match par défaut : "+matchFormatLabel(nf[key].v);
   return "la modification : "+fieldLabel(key);}}
 return "la dernière action";
}
function saveState(fromInput){
 try{
  var st=collectState(),stateStr=JSON.stringify(st),now=new Date();
  var prev=null;try{prev=localStorage.getItem(SAVE_KEY);}catch(e){}
  if(prev){
   /* La copie de secours ne doit jamais bloquer la sauvegarde
      principale : son échec est ignoré ici. */
   try{
    var prevObjB=null;
    try{prevObjB=JSON.parse(prev).state;}catch(e){}
    if(prevObjB&&meaningfulChange(prevObjB,st))
     localStorage.setItem(BACKUP_KEY,prev);
   }catch(e){}
  }
  var payload=JSON.stringify({v:1,savedAt:now.toISOString(),state:st,
   empreinte:empreinteEtat(stateStr)});
  try{
   localStorage.setItem(SAVE_KEY,payload);
  }catch(eQuota){
   /* Stockage plein : on libère l'historique, puis on réessaie
      la sauvegarde principale, qui passe avant tout. */
   try{localStorage.removeItem(HISTORY_KEY);}catch(e){}
   localStorage.setItem(SAVE_KEY,payload);
  }
  if(localStorage.getItem(SAVE_KEY)!==payload)throw new Error("lecture de contrôle");
  /* Action réelle : on garde l'état d'avant pour « Annuler » */
  if(lastStateStr&&lastStateStr!==stateStr&&!suppressUndo){
   var prevObj=null;
   try{prevObj=JSON.parse(lastStateStr);}catch(e){}
   if(prevObj&&meaningfulChange(prevObj,st)){
    var label=actionLabel(prevObj,st),top=undoStack[undoStack.length-1];
    if(fromInput&&top&&top.label===label&&Date.now()-top.at<2500){
     top.at=Date.now();
    }else{
     undoStack.push({label:label,state:lastStateStr,at:Date.now()});
     if(undoStack.length>30)undoStack.shift();
    }
   }
  }
  try{
   var hist=[];try{hist=JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]");}catch(e2){}
   var dernier=hist[hist.length-1];
   if(!dernier||(dernier.stateStr!==stateStr&&now.getTime()-dernier.at>20000)){
    hist.push({at:now.getTime(),stateStr:stateStr});
    hist=elaguerHistoriqueLocal(hist);
    localStorage.setItem(HISTORY_KEY,JSON.stringify(hist));}
  }catch(e3){}
  lastSavedAt=now;lastStateStr=stateStr;
  sauverPileAnnuler();
  miroirIndexedDB(payload);
  updateWorkTools();
  var wasFailed=saveFailed;saveFailed=false;
  updateSaveIndicator();
  showSavePill();
  if(window.PadelPlusSupabase)
   PadelPlusSupabase.apresSauvegardeLocale(JSON.parse(payload),stateStr);
  if(wasFailed)toast("Sauvegarde rétablie : tout est de nouveau protégé.");
 }catch(e){
  if(!saveFailed)toast("Sauvegarde impossible sur cet appareil. Vérifiez l’espace disponible ou la navigation privée.");
  saveFailed=true;
  updateSaveIndicator();
  showSavePill();
 }
}
function applyState(st){
 if(!st)return;
 /* Classement des poules : retour à Non une seule fois, aussi
    dans le tournoi exemple. Ensuite, seul un Oui touché dans
    Paramètres du tournoi (en haut) les fait apparaître. */
 if(!st.classementPoulesNonV2){
  st.classementPoulesNonV2=true;
  if(st.segs)st.segs.segClassement="non";
  if(st.bracket&&st.bracket.format)
   st.bracket.format.classementPoules=false;
  if(st.tournoiDetails&&st.tournoiDetails.byId)
   Object.keys(st.tournoiDetails.byId).forEach(function(k){
    var d=st.tournoiDetails.byId[k];
    if(d&&d.params)d.params.matchsClassement="non";});
  if(Array.isArray(st.createdTournois))
   st.createdTournois.forEach(function(t){
    if(t)t.matchsClassement="non";});}
 document.querySelector(".app").classList.toggle("menu-hidden",!!st.menuHidden);
 if(st.navOpen)document.querySelectorAll("[data-navsec]").forEach(function(el){
  var g=el.getAttribute("data-navsec");
  if(g in st.navOpen)setNavOpen(el,!!st.navOpen[g]);});
 launched=st.launched||0;
 if(st.bureauTab)setBureauTab(st.bureauTab);
 if(st.cal&&typeof st.cal.y==="number"&&typeof st.cal.m==="number"){
  calYear=st.cal.y;calMonth=st.cal.m;renderCalendar();}
 setCalView(st.calView||(st.calAlt?"sombre":"clair"));
 tournoiDetails={phone:"",email:"",byId:{},supprimes:{}};
 if(st.tournoiDetails){
  if(typeof st.tournoiDetails.phone==="string")
   tournoiDetails.phone=st.tournoiDetails.phone;
  if(typeof st.tournoiDetails.email==="string")
   tournoiDetails.email=st.tournoiDetails.email;
  if(st.tournoiDetails.byId&&typeof st.tournoiDetails.byId==="object")
   tournoiDetails.byId=JSON.parse(JSON.stringify(st.tournoiDetails.byId));
  if(st.tournoiDetails.supprimes&&
     typeof st.tournoiDetails.supprimes==="object")
   tournoiDetails.supprimes=
    JSON.parse(JSON.stringify(st.tournoiDetails.supprimes));}
 if(st.indemnites&&st.indemnites.byKey&&typeof st.indemnites.byKey==="object")
  indemnitesState={byKey:JSON.parse(JSON.stringify(st.indemnites.byKey)),
   versements:Array.isArray(st.indemnites.versements)
    ?JSON.parse(JSON.stringify(st.indemnites.versements)):[]};
 clubsIndemState={clubs:{},frais:{},
  fiche:{club:"Carré Padel",cat:"P250",tournoiKey:"",
   onglet:"fiche",fraisPadelMatch:81.26,fraisPaiement:0,
   formePaiement:"Virement",signature:"",recuLe:"",apercu:"",
   moi:{nom:"HERVE",prenom:"Yann",
    adresse:"6 allée des chaumes 77150 LÉSIGNY",titre:"JAP2",
    email:"yann.padel@icloud.com",tel:"06 10 21 11 15"}}};
 if(st.clubsIndem&&typeof st.clubsIndem==="object"){
  if(st.clubsIndem.clubs&&typeof st.clubsIndem.clubs==="object")
   clubsIndemState.clubs=JSON.parse(JSON.stringify(st.clubsIndem.clubs));
  if(st.clubsIndem.frais&&typeof st.clubsIndem.frais==="object")
   clubsIndemState.frais=JSON.parse(JSON.stringify(st.clubsIndem.frais));
  if(st.clubsIndem.fiche&&typeof st.clubsIndem.fiche==="object")
   Object.keys(clubsIndemState.fiche).forEach(function(k){
    if(st.clubsIndem.fiche[k]!==undefined)
     clubsIndemState.fiche[k]=st.clubsIndem.fiche[k];});}
 migrerClesTournoisAnciennes(st);
 if(typeof renderIndemnites==="function")renderIndemnites();
 CREATED_TOURNOIS=Array.isArray(st.createdTournois)
  ?JSON.parse(JSON.stringify(st.createdTournois)).filter(function(t){
    return t&&t.id&&t.date&&t.club;})
  :[];
 rebuildTournois();
 appliquerParamsStockes();
 /* Brouillon Nouveau tournoi restauré tel quel : après
    rechargement ou Annuler, les changements continuent
    sur le même tournoi, sans doublon. Clé disparue ou
    tournoi supprimé : brouillon neuf. */
 if(typeof creationAuto!=="undefined"){
  var caRestaure=st.creationAuto||{};
  var cleRestaure=caRestaure.key&&
   CREATED_TOURNOIS.some(function(t){
    return calTournoiKey(t)===caRestaure.key;})&&
   !tournoiSupprimeKey(caRestaure.key)
   ?caRestaure.key:null;
  creationAuto={key:cleRestaure,
   confirme:cleRestaure?(caRestaure.confirme||""):""};}
 /* Au rechargement, un tournoi ne reste sélectionné que si on rouvre
    directement dans un de ses écrans (Équipes, Poules, Tableau final,
    Planning). Sinon, aucun tournoi sélectionné : sous
    Tournois, seuls Nouveau tournoi et Mes tournois apparaissent. */
 openTournoiKey=st.openTournoi&&calTournoiByKey(st.openTournoi)
  ?st.openTournoi:null;
 renderCalendar();
 renderMesTournois();
 renderOpenTournoi();
 if(tdOpenKey)renderTournoiDetail();
 mojaDone={};(st.mojaDone||[]).forEach(function(id){mojaDone[id]=true;});
 refreshMoja();
 TEAM_NOTES={};
 if(st.teamNotes&&typeof st.teamNotes==="object")
  Object.keys(st.teamNotes).forEach(function(k){
   if(typeof st.teamNotes[k]==="string"&&st.teamNotes[k].trim())
    TEAM_NOTES[k]=st.teamNotes[k].trim().slice(0,120);});
 PLAYER_EDITS=(st.playerEdits&&typeof st.playerEdits==="object")
  ?JSON.parse(JSON.stringify(st.playerEdits)):{};
 applyPlayerEdits();
 EQ_STATE=(st.equipesActions&&
  Array.isArray(st.equipesActions.extra))
  ?{extra:JSON.parse(JSON.stringify(st.equipesActions.extra)),
    effacees:!!st.equipesActions.effacees}
  :{extra:[],effacees:false};
 /* Planning : déplacements manuels restaurés tels quels.
    Ancien format de sauvegarde : ignoré, l'ordre automatique
    repart de l'état réel des poules et du tableau. */
 PLAN_STATE={places:{}};
 if(st.planning&&st.planning.places&&
    st.planning.launched===undefined){
  Object.keys(st.planning.places).forEach(function(k){
   var pl=st.planning.places[k];
   if(Array.isArray(pl)&&typeof pl[0]==="number"&&pl[0]>=0&&
      typeof pl[1]==="number"&&pl[1]>=1&&pl[1]<=12)
    PLAN_STATE.places[k]=[pl[0],pl[1]];});}
 planMoveKey=null;planDragKey=null;planFermerLancement();
 renderPlanning();
 /* Matchs de poule M1 à M6 : ordre, scores, balles, chronomètres
    restaurés tels quels. Ancienne sauvegarde sans ces matchs :
    l'état de départ de la démonstration. */
 (function(){
  var defaut=poolDefaultState(),restaure={};
  ["A","B","C","D"].forEach(function(l){
   var p=st.poolMatches&&st.poolMatches[l];
   var ordreOk=p&&Array.isArray(p.ordre)&&p.ordre.length===6&&
    POOL_SLOTS.every(function(s){return p.ordre.indexOf(s.id)>=0;});
   if(!ordreOk||!p.m){restaure[l]=defaut[l];return;}
   var m={};
   POOL_SLOTS.forEach(function(s){
    var x=p.m[s.id]||{};
    m[s.id]={
     etat:["attente","encours","termine"].indexOf(x.etat)>=0
      ?x.etat:"attente",
     score:typeof x.score==="string"?x.score:null,
     wo:!!x.wo,abandon:!!x.abandon,
     winner:typeof x.winner==="number"?x.winner:null,
     balles:!!x.balles,
     lanceA:typeof x.lanceA==="number"?x.lanceA:null,
     duree:typeof x.duree==="number"?x.duree:null,
     piste:typeof x.piste==="number"&&x.piste>=1?x.piste:null,
     a:typeof x.a==="number"?x.a:null,
     b:typeof x.b==="number"?x.b:null,
     format:matchFormatValide(x.format)?x.format:null,
     finiA:typeof x.finiA==="number"?x.finiA:null};});
   restaure[l]={ordre:p.ordre.slice(),
    paires:poolPairesOk(p.paires)?poolPairesCopie(p.paires)
     :poolPairesCopie(POOL_PAIRES[0]),m:m};});
  POOL_STATE=restaure;
  if(!st.formatDefautD){
   ["A","B","C","D"].forEach(function(l){
    Object.keys(POOL_STATE[l].m).forEach(function(k){
     var mm=POOL_STATE[l].m[k];
     if(mm.etat==="termine"&&!mm.wo&&!mm.abandon)
      mm.score=poolScoreExemple9(mm.score);});});}
  poolSelWinner=null;poolAutreOpen=null;poolChangerOpen=null;poolPisteOpen=null;poolScoreOpen=null;poolAbandonOpen=null;poolLancerOpen=null;
   poolScoreOpen=null;poolAbandonOpen=null;poolLancerOpen=null;
 })();
 fieldEls().forEach(function(el,i){
  if(el.id==="calPreview")return;
  var f=st.fields&&st.fields[el.id||("champ-"+i)];
  if(f){el.value=f.v;el.checked=!!f.c;}});
 /* Format des matchs : ancien choix en cases ou ancien libellé des
    Réglages ramenés au code FFT 2027 le plus proche. */
 var fmEl=document.getElementById("formatMatch");
 if(fmEl)fmEl.value=matchFormatCode(
  (st.fields&&st.fields.formatMatch&&st.fields.formatMatch.v)||
  (st.segs&&st.segs.segMatchFormat)||fmEl.value);
 var defEl=document.getElementById("defFormat");
 if(defEl)defEl.value=matchFormatCode(
  (st.fields&&st.fields.defFormat&&st.fields.defFormat.v)||defEl.value);
 /* Proposition du défaut D, une seule fois : si la sauvegarde
    d'avant était restée sur l'ancien défaut B1, on passe en
    D1 (1 set à 9 jeux) pour que Yann juge les scores en 9.
    Tout autre format choisi est gardé, et après cette fois
    son choix, B1 compris, ne sera plus jamais touché. */
 if(!st.formatDefautD){
  if(fmEl&&fmEl.value==="B1")fmEl.value="D1";
  if(defEl&&defEl.value==="B1")defEl.value="D1";}
 /* Nouveau défaut D2, une seule fois : D1 devient D2, point
    décisif à égalité, partout sauf demi-finales et finale
    d'un P500 en B2. Ensuite le choix de Yann est gardé. */
 if(!st.formatDefautD2){
  if(fmEl&&fmEl.value==="D1")fmEl.value="D2";
  if(defEl&&defEl.value==="D1")defEl.value="D2";}
 if(st.segs&&st.segs.segEquipes)setSeg("segEquipes",st.segs.segEquipes);
 if(st.segs&&st.segs.segQualifies)setSeg("segQualifies",st.segs.segQualifies);
 /* Ancien choix « Tableau final » : il devient une des formules
    proposées, au même endroit que les formules de poules. */
 var formuleChoisie=st.segs&&st.segs.segFormat==="Tableau direct"
  ?"direct":st.segs&&st.segs.segPoules;
 renderChoixEquipes(st.segs&&st.segs.segEquipes,
  st.segs&&st.segs.segTetes,formuleChoisie,
  st.segs&&st.segs.segMeilleurs);
 /* Nouveau défaut, une seule fois : pas de matchs de
    classement des poules. Ensuite le choix de Yann reste. */
 if(!st.classementDefautNon&&st.segs)
  st.segs.segClassement="non";
 SEG_IDS.forEach(function(id){
  var zone=document.getElementById(id);
  var valeur=id==="segPoules"?formuleChoisie:st.segs&&st.segs[id];
  if(!zone||valeur==null)return;
  zone.querySelectorAll("button").forEach(function(b){
   var on=b.getAttribute("data-v")===valeur;
   b.classList.toggle("on",on);
   b.setAttribute("aria-pressed",on?"true":"false");});});
 setBureauVersion(st.segs&&st.segs.segBureauVersion);
 renderPools(st.segs&&st.segs.poolTabs?st.segs.poolTabs:currentPool);
 refreshPool();
 /* Tableau final en arbre : format du tournoi, onglet et
    matchs restaurés. La taille est recalculée du format ;
    une ancienne taille choisie à la main dans le tableau
    est ignorée, ce choix n'existe plus. */
 (function(){
  var b=st.bracket;
  if(b&&typeof b==="object"){
   var format=b.format?bracketFormatNormalise(b.format)
    :bracketFormatTournoi(
      openTournoiKey?calTournoiByKey(openTournoiKey):null);
   BRACKET_STATE={
    taille:bracketTailleDepuisFormat(format),
    vue:b.vue==="classement"?"classement":"principal",
    tirageAnimation:b.tirageAnimation==="sphere"?"sphere":"vase",
    format:format,parTaille:{},placements:{},
    barrage:(b.barrage&&typeof b.barrage==="object")
     ?JSON.parse(JSON.stringify(b.barrage)):undefined,
    meilleursTirage:Array.isArray(b.meilleursTirage)
     ?b.meilleursTirage.slice():undefined,
    tirage:tiragePairesValides(b.tirage)
     ?{paires:b.tirage.paires,
       valideA:typeof b.tirage.valideA==="number"
        ?b.tirage.valideA:null}:null};
   if(b.parTaille&&typeof b.parTaille==="object")
    Object.keys(b.parTaille).forEach(function(B){
     var par=b.parTaille[B];
     BRACKET_STATE.parTaille[B]={};
     if(par&&typeof par==="object")
      Object.keys(par).forEach(function(id){
       var x=par[id]||{};
       BRACKET_STATE.parTaille[B][id]={
        etat:["encours","termine"].indexOf(x.etat)>=0?x.etat:null,
        score:typeof x.score==="string"?x.score:null,
        winner:typeof x.winner==="string"?x.winner:null,
        wo:!!x.wo,abandon:!!x.abandon,balles:!!x.balles,
        piste:typeof x.piste==="number"&&x.piste>=1?x.piste:null,
        lanceA:typeof x.lanceA==="number"?x.lanceA:null,
        duree:typeof x.duree==="number"?x.duree:null,
        format:(matchFormatValide(x.format)||x.format==="S6")
         ?x.format:null,
        finiA:typeof x.finiA==="number"?x.finiA:null};});});
   /* Placement manuel des équipes, restauré tel quel ;
      bracketDefs ne l'applique que si c'est le même ensemble
      d'équipes qualifiées, juste échangées de place. */
   if(b.placements&&typeof b.placements==="object")
    Object.keys(b.placements).forEach(function(B){
     var liste=b.placements[B];
     if(Array.isArray(liste)&&liste.every(function(g){
       return typeof g==="number";}))
      BRACKET_STATE.placements[B]=liste.slice();});
  }else BRACKET_STATE=bracketDefaultState();
  bmClose();
  renderBracket();
 })();
 /* Convocation : mode, heures par poule, destinataires
    décochés, joueurs ajoutés et messages préparés restaurés. */
 CONV_STATE=convNormalise(st.convocation);
 renderConvocation();
 COMM_STATE=commNormalise(st.messagesGeneraux);
 renderComm();
 JOUEURS_STATE=joueursNormalise(st.tousJoueurs);
 if(typeof renderTousJoueurs==="function")renderTousJoueurs();
 renderTeams(document.getElementById("teamSearch").value);
 if(typeof renderEqActions==="function")renderEqActions();
 reconcileCreation();
 updateCreation();renderTeams(document.getElementById("teamSearch").value);renderIndemnites();
 TEXT_IDS.forEach(function(id){var el=document.getElementById(id);
  if(el&&st.texts&&typeof st.texts[id]==="string")el.innerHTML=st.texts[id];});
 /* Ancien écran Équipes : son texte d'import (32 joueurs) et son
    ancienne fiche ne reviennent pas après la mise à jour. */
 /* Ancienne fiche équipe tout en bas de la page : elle ne revient
    pas, les coordonnées s'ouvrent en fenêtre au milieu de l'écran. */
 BTN_IDS.forEach(function(id){var b=document.getElementById(id),s=st.buttons&&st.buttons[id];
  if(b&&s){b.textContent=s.t;b.disabled=!!s.d;}});
 document.querySelectorAll("[data-launch]").forEach(function(b,i){
  var s=st.launch&&st.launch[i];if(s){b.textContent=s.t;b.disabled=!!s.d;}});
 document.querySelectorAll(".timer").forEach(function(el,i){
  var m=st.timers&&st.timers[i];if(m){el.setAttribute("data-mins",m);el.textContent=m+" min";}});
 currentScoreCourt=st.scoreCourt||1;
 /* Socle réel : restaurer les compartiments par tournoi.
    Ancienne sauvegarde sans tournoisData = démonstration :
    on ne la verse dans aucun tournoi réel, chaque tournoi
    repart vide (calendrier, clubs, indemnités et réglages
    généraux ci-dessus sont conservés). */
 var bucketsAvant=TOURNOIS_DATA||{};
 TOURNOIS_DATA=(st.tournoisData&&
  typeof st.tournoisData==="object"&&!Array.isArray(st.tournoisData))
  ?JSON.parse(JSON.stringify(st.tournoisData)):{};
 /* Garde-fou sauvegarde : un compartiment de tournoi qui contient
    des équipes ne disparaît jamais parce qu'un état restauré ou
    importé ne le contient pas. Un compartiment présent mais vide
    (effacement volontaire, Annuler) est respecté tel quel. */
 Object.keys(bucketsAvant).forEach(function(k){
  var b=bucketsAvant[k];
  if(b&&Array.isArray(b.teams)&&b.teams.length&&
     !TOURNOIS_DATA[k])
   TOURNOIS_DATA[k]=JSON.parse(JSON.stringify(b));});
 bucketActuelKey=null;
 chargerBucket(openTournoiKey);
 if(typeof renderMesClubs==="function")renderMesClubs();
 if(typeof renderTV==="function")renderTV();
 if(typeof renderVueJoueur==="function")renderVueJoueur();
 if(typeof renderStats==="function")renderStats();
}
function readSave(key){
 try{var raw=localStorage.getItem(key);if(!raw)return null;
  var data=JSON.parse(raw);
  if(!data||!data.state||typeof data.state!=="object")return null;
  if(data.empreinte&&
   data.empreinte!==empreinteEtat(JSON.stringify(data.state)))return null;
  return data;}catch(e){return null;}
}
/* Restauration automatique au chargement.
   Le navigateur ne doit pas restaurer l'ancienne position de
   défilement au rechargement : la page repart en haut, titre
   entièrement visible sous la barre Retour/Annuler. */
if("scrollRestoration" in history)history.scrollRestoration="manual";
var restored=readSave(SAVE_KEY),restoredFromBackup=false;
if(!restored){restored=readSave(BACKUP_KEY);restoredFromBackup=!!restored;}
if(!restored){restored=readSave(AVANT_KEY);restoredFromBackup=!!restored;}
if(!restored){
 /* Derniers recours locaux : la copie datée la plus récente. */
 try{
  var histSecours=JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]");
  var derniereCopie=histSecours[histSecours.length-1];
  if(derniereCopie&&derniereCopie.stateStr){
   restored={v:1,savedAt:new Date(derniereCopie.at).toISOString(),
    state:JSON.parse(derniereCopie.stateStr)};
   restoredFromBackup=true;}
 }catch(e){}}
if(restored){
 applyState(restored.state);
 if(!restored.state.screen||restored.state.screen==="afaire")setBureauTab("clubs");
 lastSavedAt=new Date(restored.savedAt);
 lastStateStr=JSON.stringify(restored.state);
 show(restored.state.screen||"afaire");
 if(Array.isArray(restored.state.nav))navStack=restored.state.nav.slice(-50);
 /* La copie de secours garde l'état d'avant la dernière action :
    « Annuler » reste possible même après un rechargement. */
 try{
  var pileRestauree=JSON.parse(localStorage.getItem(UNDO_KEY)||"[]");
  if(Array.isArray(pileRestauree))
   pileRestauree.forEach(function(en){
    if(en&&en.state&&en.label)undoStack.push(en);});
 }catch(e){}
 if(!undoStack.length&&!restoredFromBackup&&!restored.state.undone){
  var backup=readSave(BACKUP_KEY);
  if(backup&&meaningfulChange(backup.state,restored.state)){
   undoStack.push({label:actionLabel(backup.state,restored.state),
    state:JSON.stringify(backup.state),at:Date.now()});
  }
 }
 navReady=true;
 updateSaveIndicator();
 showSavePill();
 updateWorkTools();
 if(restoredFromBackup){
  /* Réparer la sauvegarde principale abîmée tout de suite. */
  suppressUndo=true;saveState();suppressUndo=false;
  toast("Copie de secours restaurée : rien n’a été perdu.");}
}else{
 show("afaire");
 navReady=true;
 updateWorkTools();
 idbLire("dernier").then(function(brut){
  var data=null;
  try{data=typeof brut==="string"?JSON.parse(brut):brut;}catch(e){}
  if(data&&data.state&&(!data.empreinte||
   data.empreinte===empreinteEtat(JSON.stringify(data.state)))&&
   !lastStateStr){
   applyState(data.state);
   lastSavedAt=new Date(data.savedAt||Date.now());
   show(data.state.screen||"afaire");
   saveState();
   toast("Sauvegarde retrouvée sur cet appareil : rien n’a été perdu.",6200);
  }else if(!lastStateStr)saveState();
 }).catch(function(){if(!lastStateStr)saveState();});
}
/* ================= Menu flottant du bas =================
   Pilule blanche à bordure turquoise centrée en bas de l'écran,
   pour le tournoi ouvert : Équipes, Poules, Tableau, Planning, Vue TV,
   l'écran actif en turquoise. Elle apparaît quand la souris approche
   du bas de l'écran, ou au toucher près du bas ; sinon elle
   disparaît, elle ne recouvre jamais le contenu durablement.
   Après un clic dedans, elle se referme et ne revient que lorsque
   la souris est ressortie de la zone du bas puis y retourne.
   En plein écran (menu masqué ou vrai plein écran), elle se montre
   un instant pour signaler qu'elle est là, puis s'efface.
   Sans tournoi sélectionné, elle n'existe pas. */
var floatMenuEl=document.getElementById("floatMenu");
var floatTimer=null,floatSuppressed=false;
function floatEl(){return floatMenuEl||document.getElementById("floatMenu");}
function updateFloatMenu(){
 var el=floatEl();if(!el)return;
 var ecran=document.querySelector(".screen.on");
 var id=ecran?ecran.id.replace("screen-",""):"";
 /* Vue TV : sa barre du bas a déjà Précédent / Suivant /
    Fermer ; le menu flottant la recouvrait et volait le
    survol et le clic de Précédent (Yann 18/12). */
 var dispo=!!openTournoiKey&&id!=="tv";
 el.classList.toggle("available",dispo);
 if(!dispo)el.classList.remove("show");
 var tFloat=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 el.querySelectorAll("[data-nav]").forEach(function(b){
  var navId=b.getAttribute("data-nav");
  b.hidden=(navId==="poules"&&!poulesReellesTournoi(tFloat))||
   (navId==="tirage"&&typeof poulesPuisPoules==="function"&&
    poulesPuisPoules());
  if(navId==="tirage")
   b.textContent=libelleTableauTournoi(tFloat);
  var on=navId===id;
  b.classList.toggle("on",on);
  if(on)b.setAttribute("aria-current","page");
  else b.removeAttribute("aria-current");});
}
function hideFloatMenu(){
 var el=floatEl();if(!el)return;
 clearTimeout(floatTimer);
 el.classList.remove("show");
}
function panneauOuvertFloat(){
 var ids=["eqActionsPanel","tdOverlay","caOverlay","teamOverlay",
  "confirmOverlay","lpOverlay","noteOverlay","presenceOverlay",
  "resetOverlay","tpOverlay","bmOverlay","planOverlay"];
 for(var i=0;i<ids.length;i++){
  var el=document.getElementById(ids[i]);
  if(el&&!el.hidden&&el.checkVisibility&&el.checkVisibility())
   return true;}
 return false;}
function showFloatMenu(duree){
 var el=floatEl();if(!el||!openTournoiKey)return;
 var ecran=document.querySelector(".screen.on");
 if(ecran&&ecran.id==="screen-tv"){hideFloatMenu();return;}
 /* Un panneau ouvert (Actions des Équipes, fiche, fenêtre) garde
    ses boutons : le menu flottant ne vient jamais voler le clic
    destiné au bouton du bas du panneau. */
 if(panneauOuvertFloat()){hideFloatMenu();return;}
 el.classList.add("show");
 clearTimeout(floatTimer);
 if(duree)floatTimer=setTimeout(hideFloatMenu,duree);
}
function flashFloatMenu(){floatSuppressed=false;showFloatMenu(2600);}
/* Souris : approche du bas = apparition, éloignement = disparition */
document.addEventListener("pointermove",function(e){
 if(e.pointerType&&e.pointerType!=="mouse"&&e.pointerType!=="pen")return;
 if(!openTournoiKey)return;
 var bas=window.innerHeight-e.clientY;
 if(bas>170){floatSuppressed=false;hideFloatMenu();return;}
 if(floatSuppressed)return;
 if(bas<=88)showFloatMenu(0);
 else if(bas>150)hideFloatMenu();
});
document.addEventListener("mouseleave",function(){
 floatSuppressed=false;hideFloatMenu();});
window.addEventListener("blur",hideFloatMenu);
/* Tactile : toucher près du bas la montre quelques secondes,
   toucher ailleurs la referme. Le toucher qui la fait apparaître
   reste pour le contenu dessous : elle ne le vole pas. */
document.addEventListener("touchstart",function(e){
 if(!openTournoiKey)return;
 var t=e.touches&&e.touches[0];if(!t)return;
 var el=floatEl();if(el&&el.contains(e.target))return;
 if(window.innerHeight-t.clientY<=76){
  floatSuppressed=false;showFloatMenu(3500);}
 else hideFloatMenu();
},{passive:true});
/* Clic dedans : navigation par le gestionnaire [data-nav] habituel,
   puis la pilule se referme jusqu'à la prochaine approche du bas. */
if(floatMenuEl){
 floatMenuEl.addEventListener("click",function(e){
  if(e.target.closest("[data-nav]")){
   floatSuppressed=true;hideFloatMenu();}});
 floatMenuEl.addEventListener("focusin",function(){showFloatMenu(0);});
 floatMenuEl.addEventListener("focusout",function(e){
  if(!floatMenuEl.contains(e.relatedTarget))hideFloatMenu();});
}
document.addEventListener("keydown",function(e){
 if(e.key==="Escape"){floatSuppressed=true;hideFloatMenu();}});
/* ================= Plein écran =================
   Bouton discret en haut, à côté de Retour et Annuler, sur toutes
   les pages. Vrai plein écran du navigateur, sur toute la page :
   le menu flottant du bas reste dedans et utilisable (approche du
   bas à la souris, toucher près du bas au doigt). En plein écran,
   le bouton devient « Quitter le plein écran » ; la sortie par
   Échap ou par le navigateur remet aussi le libellé à jour. */
function pleinEcranActif(){
 return !!(document.fullscreenElement||document.webkitFullscreenElement);}
function majBoutonPleinEcran(){
 var b=document.getElementById("btnPleinEcran");
 var lab=document.getElementById("pleinEcranLabel");
 var icone=document.getElementById("pleinEcranIcone");
 if(!b||!lab)return;
 var actif=pleinEcranActif();
 lab.textContent=actif?"Quitter le plein écran":"Plein écran";
 b.classList.toggle("on",actif);
 b.setAttribute("aria-pressed",actif?"true":"false");
 b.setAttribute("aria-label",actif?"Quitter le plein écran":"Passer en plein écran");
 if(icone)icone.setAttribute("d",actif
  ?"M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
  :"M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5");}
document.getElementById("btnPleinEcran").addEventListener("click",function(e){
 e.stopPropagation();
 if(pleinEcranActif()){
  var sortir=document.exitFullscreen||document.webkitExitFullscreen;
  if(sortir){
   try{
    var q=sortir.call(document);
    if(q&&q.catch)q.catch(function(){majBoutonPleinEcran();});
   }catch(err){majBoutonPleinEcran();}
  }
  return;}
 var racine=document.documentElement;
 var demander=racine.requestFullscreen||racine.webkitRequestFullscreen;
 if(!demander){
  toast("Plein écran non disponible dans ce navigateur.");
  return;}
 try{
  var p=demander.call(racine);
  if(p&&p.catch)p.catch(function(){
   toast("Plein écran refusé par le navigateur ici.");});
 }catch(err){
  toast("Plein écran refusé par le navigateur ici.");}});
function surChangementPleinEcran(){
 majBoutonPleinEcran();
 /* Entrée en plein écran : le menu flottant du bas se montre un
    instant pour signaler qu'il est là et utilisable, puis s'efface. */
 if(pleinEcranActif())flashFloatMenu();}
document.addEventListener("fullscreenchange",surChangementPleinEcran);
document.addEventListener("webkitfullscreenchange",surChangementPleinEcran);
majBoutonPleinEcran();
updateFloatMenu();
/* « Retour » : la page précédente visitée, sans perdre le travail en cours */
document.getElementById("btnRetour").addEventListener("click",function(e){
 e.stopPropagation();
 var entry=navStack.pop();
 if(!entry){updateWorkTools();return;}
 goingBack=true;
 if(SCREENS[current].id!==entry.id)show(entry.id);
 if(entry.id==="afaire"&&entry.tab)setBureauTab(entry.tab);
 goingBack=false;
 saveState();
 updateWorkTools();
 toast("Retour à « "+retourLabel(entry)+" ».");
});
/* « Annuler » : on restaure l'état juste avant la dernière action,
   puis on sauvegarde aussitôt cet état restauré. */
document.getElementById("btnAnnuler").addEventListener("click",function(e){
 e.stopPropagation();
 var entry=undoStack.pop();
 if(!entry){updateWorkTools();return;}
 var st=null;
 try{st=JSON.parse(entry.state);}catch(err){}
 if(!st){updateWorkTools();return;}
 var menuWasHidden=document.querySelector(".app").classList.contains("menu-hidden");
 var navOpenNow={};
 document.querySelectorAll("[data-navsec]").forEach(function(el){
  navOpenNow[el.getAttribute("data-navsec")]=el.classList.contains("open");});
 var bureauVersionNow=segValue("segBureauVersion");
 var calViewNow=calView;
 sauverPileAnnuler();
 suppressUndo=true;
 applyState(st);
 setBureauVersion(bureauVersionNow);
 setCalView(calViewNow);
 document.querySelector(".app").classList.toggle("menu-hidden",menuWasHidden);
 document.querySelectorAll("[data-navsec]").forEach(function(el){
  setNavOpen(el,!!navOpenNow[el.getAttribute("data-navsec")]);});
 if(st.screen&&SCREENS[current].id!==st.screen)show(st.screen);
 saveState();
 suppressUndo=false;
 updateWorkTools();
 toast("Annulé : "+entry.label+". Tout est revenu comme avant, et c'est sauvegardé.",5200);
});
/* Chaque geste sauvegarde, à la seconde */
document.addEventListener("click",function(){saveState();});
document.addEventListener("input",function(){saveState(true);});
document.addEventListener("change",function(){saveState();});
function saveIfChanged(){
 try{if(JSON.stringify(collectState())!==lastStateStr)saveState();}catch(e){}
}
window.addEventListener("pagehide",saveIfChanged);
document.addEventListener("visibilitychange",function(){
 if(document.visibilityState==="hidden")saveIfChanged();});
setInterval(updateSaveIndicator,1000);

/* Copie Supabase : statut, alerte de retard, conflit éventuel */
if(window.PadelPlusSupabase)PadelPlusSupabase.configurer({onStatus:majSupaStatut});
