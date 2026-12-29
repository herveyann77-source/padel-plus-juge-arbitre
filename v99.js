/* Padel+ JA — version 102 locale : Vue TV sur la télé, dans Safari.
   Depuis l'icône : Vue TV, puis « Vue TV sur la télé ». Le lien
   télé s'ouvre dans Safari, séparé de l'icône de saisie : rouvrir
   l'icône sur l'iPad n'enlève plus la Vue TV de la télé (v102).
   Aucune connexion, aucun mot de passe, aucun choix de tournoi.
   Mécanisme : même table que la page joueurs en direct, mais un
   jeton secret séparé pour la télé. Les joueurs ne reçoivent donc
   pas l'état télé. Cet état est nettoyé avant publication : noms,
   classements, âges, poules, scores et planning seulement. Jamais
   téléphone, e-mail, naissance, licence réelle, paiement ni note ;
   de la convocation, seules les heures par groupe voyagent, pour
   que les premiers matchs commencent à convocation + 15 minutes
   comme sur l'iPad. Arrêter le direct supprime aussi le jeton télé.
   La fenêtre télé est en lecture seule stricte : elle n'enregistre
   jamais l'état, ni sur l'appareil, ni sur Supabase. */
(function(){
"use strict";
function esc(s){return String(s==null?"":s)
 .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
 .replace(/"/g,"&quot;");}
function clone(x){return JSON.parse(JSON.stringify(x==null?null:x));}
function heure(ts){var d=new Date(ts);
 return d.getHours()+" h "+("0"+d.getMinutes()).slice(-2)+":"+
  ("0"+d.getSeconds()).slice(-2);}
function nombre(x){var n=+x;return isFinite(n)?n:null;}
function texte(x,max){return typeof x==="string"?x.slice(0,max||160):"";}
function listeNombres(x){
 return Array.isArray(x)?x.map(nombre).filter(function(n){
  return n!=null;}):[];}
function hashTexte(s){
 var h1=0xdeadbeef,h2=0x41c6ce57;
 s=String(s||"");
 for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);
  h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);}
 h1=Math.imul(h1^(h1>>>16),2246822507)^
  Math.imul(h2^(h2>>>13),3266489909);
 h2=Math.imul(h2^(h2>>>16),2246822507)^
  Math.imul(h1^(h1>>>13),3266489909);
 return (h2>>>0).toString(16)+(h1>>>0).toString(16);}
var selPublication="";
function cleJoueurOpaque(nom,licence){
 var lic=String(licence||"").replace(/^Licence\s+/i,"")
  .replace(/[^0-9A-Za-z]/g,"");
 var source=lic?"licence:"+lic:
  "nom:"+String(nom||"").toLowerCase().normalize("NFD")
   .replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();
 /* v133 : sel propre à chaque publication, jamais envoyé :
    l'empreinte ne permet plus d'essayer les licences. */
 return "TV"+hashTexte(selPublication+":"+source);}
function agePropre(age,naissance){
 if(age!=null&&age!==""&&isFinite(+age))return +age;
 if(typeof ageDepuisNaissance==="function"){
  var a=ageDepuisNaissance(naissance);
  return a===""||a==null?null:+a;}
 return null;}

/* ---------- État Vue TV nettoyé ---------- */
function equipePropre(eq){
 if(!eq||typeof eq!=="object")return null;
 var p1=texte(eq.p1),p2=texte(eq.p2);
 var out={id:nombre(eq.id),ts:nombre(eq.ts),
  p1:p1,p2:p2,r1:nombre(eq.r1)||0,r2:nombre(eq.r2)||0,
  poids:nombre(eq.poids)||((nombre(eq.r1)||0)+(nombre(eq.r2)||0)),
  lic1:"Licence "+cleJoueurOpaque(p1,eq.lic1),
  lic2:"Licence "+cleJoueurOpaque(p2,eq.lic2),
  tel:"",tel2:"",email1:"",email2:"",
  age1:agePropre(eq.age1,eq.naissance1),
  age2:agePropre(eq.age2,eq.naissance2),
  naissance1:"",naissance2:"",
  genre1:texte(eq.genre1,30),genre2:texte(eq.genre2,30),
  club1:texte(eq.club1,80),club2:texte(eq.club2,80)};
 if(eq.attente)out.attente=true;
 return out;}
function equipesPropres(liste){
 return Array.isArray(liste)?liste.map(equipePropre)
  .filter(Boolean):[];}
function editsPropres(edits,teams){
 var out={};
 if(!edits||typeof edits!=="object")return out;
 Object.keys(edits).forEach(function(k){
  var e=edits[k];
  if(!e||typeof e!=="object")return;
  var parts=k.split("-"),teamId=+parts[0],idx=+parts[1];
  var eq=(teams||[]).filter(function(x){return x.id===teamId;})[0];
  var nomBase=eq?(idx?eq.p2:eq.p1):"";
  var licBase=eq?(idx?eq.lic2:eq.lic1):"";
  var propre={};
  if(e.nom!=null)propre.nom=texte(e.nom);
  if(e.rank!=null)propre.rank=nombre(e.rank)||0;
  var age=agePropre(e.age,e.naissance);
  if(age!=null)propre.age=age;
  if(e.genre!=null)propre.genre=texte(e.genre,30);
  if(e.club!=null)propre.club=texte(e.club,80);
  /* Même clé opaque que dans l'équipe nettoyée : les pages
     Palmarès / Fidèles dédoublonnent sans voir la vraie licence. */
  propre.licence=cleJoueurOpaque(propre.nom||nomBase,
   e.licence||licBase);
  out[k]=propre;});
 return out;}
function matchPropre(m){
 if(!m||typeof m!=="object")return {};
 var out={};
 ["etat","score","winner","format","scoreArret"].forEach(function(k){
  if(typeof m[k]==="string"||typeof m[k]==="number")
   out[k]=m[k];});
 ["wo","egalite","abandon","disqualifie","balles",
  "pisteManuelle","projete"]
  .forEach(function(k){if(m[k])out[k]=true;});
 ["lanceA","duree","piste","a","b","finiA",
  "echauffementMinutes","chronoPauseA",
  "chronoPauseTotal"].forEach(function(k){
  var n=nombre(m[k]);if(n!=null)out[k]=n;});
 return out;}
function etatPoulesPropre(etat){
 var out={};
 if(!etat||typeof etat!=="object")return out;
 Object.keys(etat).forEach(function(lettre){
  var p=etat[lettre]||{},m={};
  if(p.m&&typeof p.m==="object")
   Object.keys(p.m).forEach(function(id){
    m[id]=matchPropre(p.m[id]);});
  out[lettre]={tirageEgalite:p.tirageEgalite?clone(p.tirageEgalite):null,
   ordre:Array.isArray(p.ordre)
    ?p.ordre.map(function(x){return texte(x,30);}):[],
   paires:Array.isArray(p.paires)?clone(p.paires):[],
   m:m};});
 return out;}
function bracketPropre(b){
 if(!b||typeof b!=="object")return null;
 var out={taille:nombre(b.taille)||8,
  vue:b.vue==="classement"?"classement":"principal",
  croiserPerdants:typeof b.croiserPerdants==="boolean"
   ?b.croiserPerdants:undefined,
  tirageAnimation:"vase",
  format:b.format?clone(b.format):null,
  placements:{},parTaille:{}};
 if(b.placements&&typeof b.placements==="object")
  Object.keys(b.placements).forEach(function(k){
   out.placements[k]=listeNombres(b.placements[k]);});
 if(b.parTaille&&typeof b.parTaille==="object")
  Object.keys(b.parTaille).forEach(function(taille){
   out.parTaille[taille]={};
   var par=b.parTaille[taille]||{};
   Object.keys(par).forEach(function(id){
    out.parTaille[taille][id]=matchPropre(par[id]);});});
 if(b.barrage&&typeof b.barrage==="object"){
  out.barrage={};
  Object.keys(b.barrage).forEach(function(k){
   var n=nombre(b.barrage[k]);if(n!=null)out.barrage[k]=n;});}
 if(Array.isArray(b.meilleursTirage))
  out.meilleursTirage=listeNombres(b.meilleursTirage);
 if(b.tirage&&Array.isArray(b.tirage.paires))
  out.tirage={paires:clone(b.tirage.paires),
   valideA:nombre(b.tirage.valideA)};
 return out;}
function bucketPropre(b){
 if(!b||typeof b!=="object")return null;
 var teams=equipesPropres(b.teams);
 return{teams:teams,
  orgTS:listeNombres(b.orgTS),
  orgPools:(function(){
   var out={};
   if(b.orgPools&&typeof b.orgPools==="object")
    Object.keys(b.orgPools).forEach(function(k){
     out[k]=listeNombres(b.orgPools[k]);});
   return out;})(),
  playerEdits:editsPropres(b.playerEdits,teams),
  eq:{extra:equipesPropres(b.eq&&b.eq.extra),
   effacees:!!(b.eq&&b.eq.effacees)},
  pool:etatPoulesPropre(b.pool),
  pool2:{pools:(function(){
    var out={};
    var pools=b.pool2&&b.pool2.pools;
    if(pools&&typeof pools==="object")
     Object.keys(pools).forEach(function(k){
      out[k]=listeNombres(pools[k]);});
    return out;})(),
   state:etatPoulesPropre(b.pool2&&b.pool2.state),
   faite:!!(b.pool2&&b.pool2.faite)},
  bracket:bracketPropre(b.bracket),
  /* De la convocation, seules les heures par groupe
     voyagent : le Planning de la télé commence comme
     celui de l'iPad (premiers matchs à convocation
     + 15 minutes). Ni envois, ni confirmations, ni
     adresses. */
  conv:{heures:(function(){
    var out={},h=b.conv&&b.conv.heures;
    if(h&&typeof h==="object")
     Object.keys(h).forEach(function(k){
      if(/^(TOUS|TS|TS1|TS2|AUTRES|[A-H]|T[0-9]+|V[0-9]+)$/
          .test(k)&&/^\d{1,2}:\d{2}$/.test(String(h[k])))
       out[k]=String(h[k]);});
    if(h&&typeof h.directEchelonne==="boolean")
     out.directEchelonne=h.directEchelonne;
    if(h&&typeof h.tsDeuxGroupes==="boolean")
     out.tsDeuxGroupes=h.tsDeuxGroupes;
    return out;})()},
  plan:{places:(function(){
    var out={},places=b.plan&&b.plan.places;
    if(places&&typeof places==="object")
     Object.keys(places).forEach(function(k){
      var p=places[k];
      if(Array.isArray(p)&&nombre(p[0])!=null&&
         nombre(p[1])!=null)out[k]=[+p[0],+p[1]];});
    return out;})()},
  notes:{},comm:{}};}
var CHAMPS_TOURNOI=["id","date","cat","genre","club","moment",
 "heureDebut","pistes","terrains","equipes","tetes","poules",
 "poulesLabel","grandeFormule","format","qualifies",
 "meilleursSeconds","meilleursMode","meilleursFormat",
 "matchsClassement","formatMatch","tempsEchauffement",
 "created"];
function tournoiPropre(t){
 var out={};
 if(!t||typeof t!=="object")return out;
 CHAMPS_TOURNOI.forEach(function(k){
  if(typeof t[k]==="string"||typeof t[k]==="number"||
     typeof t[k]==="boolean")out[k]=t[k];});
 return out;}
function detailsPropres(cleSeule){
 var byId={},supprimes={};
 var source=(typeof tournoiDetails!=="undefined"&&
  tournoiDetails)||{};
 Object.keys(source.byId||{}).forEach(function(k){
  if(cleSeule&&k!==cleSeule)return;
  var d=source.byId[k]||{},propre={link:"",courts:""};
  if(d.courts!=null)propre.courts=texte(String(d.courts),20);
  if(d.annule)propre.annule=true;
  if(d.params&&typeof d.params==="object"){
   propre.params={};
   CHAMPS_TOURNOI.concat(["_base"]).forEach(function(champ){
    var v=d.params[champ];
    if(typeof v==="string"||typeof v==="number"||
       typeof v==="boolean")propre.params[champ]=v;});}
  byId[k]=propre;});
 Object.keys(source.supprimes||{}).forEach(function(k){
  if(cleSeule&&k!==cleSeule)return;
  if(source.supprimes[k])supprimes[k]=true;});
 return{phone:"",email:"",byId:byId,supprimes:supprimes};}
function compteursTS(x){
 var out={};
 if(x&&typeof x==="object")
  Object.keys(x).forEach(function(k){
   if(/^(total|poule|[1-8])$/.test(k)&&nombre(x[k])!=null)
    out[k]=nombre(x[k]);});
 return out;}
function statsGlobalesPropres(cle){
 /* v118, précision Yann : les statistiques de l'ensemble
    de ses tournois restent sur la Vue TV, mais calculées
    ici, sur l'iPad, en chiffres seulement. La télé ne
    reçoit ni les anciens tournois, ni leurs âges, ni leurs
    données privées ; seuls les noms nécessaires aux pages
    Palmarès / Fidèles / Plus de matchs voyagent, en
    résultats déjà additionnés. */
 try{
  if(typeof tvHistorique!=="function"||
     typeof CAL_TOURNOIS==="undefined")return null;
  var tActuel=null;
  CAL_TOURNOIS.forEach(function(t){
   if(typeof calTournoiKey==="function"&&
      calTournoiKey(t)===cle)tActuel=t;});
  if(!tActuel)return null;
  var hist=tvHistorique(tActuel,
   typeof planBuild==="function"?planBuild():null);
  if(!hist)return null;
  var joueurs={},compteurJoueur=0;
  Object.keys(hist.joueurs||{}).forEach(function(k){
   var j=hist.joueurs[k]||{};
   /* v129 : clé d'ordre seulement, aucun lien avec la
      licence, jamais la vraie licence vers la télé. */
   joueurs["TV"+(++compteurJoueur)]={nom:texte(j.nom),tournois:nombre(j.tournois)||0,
    matchs:nombre(j.matchs)||0,v:nombre(j.v)||0,
    d:nombre(j.d)||0,jeuxPour:nombre(j.jeuxPour)||0,
    jeuxContre:nombre(j.jeuxContre)||0};});
  return{palmares:(hist.palmares||[]).slice(0,12).map(function(v){
    return{nom:texte(v.nom,200),date:texte(v.date,20),
     cat:texte(v.cat,20),genre:texte(v.genre,30),
     dateTxt:texte(v.dateTxt,60)};}),
   joueurs:joueurs,tournois:nombre(hist.tournois)||0,
   matchs:nombre(hist.matchs)||0,
   forfaits:nombre(hist.forfaits)||0,
   victoiresTS:compteursTS(hist.victoiresTS),
   tournoisTS:compteursTS(hist.tournoisTS),
   quarts:{ts:nombre(hist.quarts&&hist.quarts.ts)||0,
    poule:nombre(hist.quarts&&hist.quarts.poule)||0,
    total:nombre(hist.quarts&&hist.quarts.total)||0}};
 }catch(e){return null;}}
function etatVueTV(cle){
 selPublication=nouveauJeton();
 if(typeof synchroniserBucket==="function")synchroniserBucket();
 /* v118 : la télé ne reçoit que le tournoi du jour,
    jamais les anciens tournois gardés sur l'iPad. */
 var tournoisData={};
 if(TOURNOIS_DATA&&TOURNOIS_DATA[cle]){
  var bSeul=bucketPropre(TOURNOIS_DATA[cle]);
  if(bSeul)tournoisData[cle]=bSeul;}
 var bucketActuel=tournoisData[cle]||bucketPropre({
  teams:TEAMS,orgTS:ORG_TS,orgPools:ORG_POOLS,
  playerEdits:PLAYER_EDITS,eq:EQ_STATE,pool:POOL_STATE,
  pool2:{pools:POOLS2,state:POOL2_STATE,faite:POOL2_FAITE},
  bracket:BRACKET_STATE,plan:PLAN_STATE});
 if(bucketActuel)tournoisData[cle]=bucketActuel;
 var fm=document.getElementById("formatMatch");
 var def=document.getElementById("defFormat");
 return{screen:"tv",menuHidden:true,launched:0,
  scoreCourt:1,scoreOpen:false,
  fields:{
   formatMatch:{v:fm?fm.value:"D2",c:false},
   defFormat:{v:def?def.value:"D2",c:false}},
  segs:{poolTabs:typeof currentPool!=="undefined"
   ?currentPool:"A",
   segTerrains:String(typeof poolNbPistes==="function"
    ?poolNbPistes():4)},
  texts:{},buttons:{},launch:[],timers:[],
  formatDefautD:true,formatDefautD2:true,
  classementDefautNon:true,classementPoulesNonV2:true,
  tournoiDetails:detailsPropres(cle),
  createdTournois:(CREATED_TOURNOIS||[]).filter(function(t){
   return typeof calTournoiKey!=="function"||
    calTournoiKey(t)===cle;}).map(tournoiPropre),
  creationAuto:{key:null,confirme:""},
  openTournoi:cle,socleReel:true,
  tournoisData:tournoisData,mojaDone:[],
  statsGlobalesV118:statsGlobalesPropres(cle),
  playerEdits:bucketActuel?bucketActuel.playerEdits:{},
  equipesActions:bucketActuel?bucketActuel.eq:
   {extra:[],effacees:true},
  planning:bucketActuel?bucketActuel.plan:{places:{}},
  poolMatches:bucketActuel?bucketActuel.pool:{},
  teamNotes:{},
  bracket:bucketActuel?bucketActuel.bracket:null,
  convocation:{},messagesGeneraux:{},tousJoueurs:{},
  /* v153 : seul le lien public de la page joueurs du
     tournoi du jour voyage vers la télé, pour le QR de
     poule lisible. Aucune coordonnée, aucune licence. */
  pageJoueursV87:(function(){
   var jetons=window.PadelV87&&PadelV87.jetons
    ?PadelV87.jetons():{};
   var out={};if(jetons[cle])out[cle]=jetons[cle];
   return out;})(),
  navOpen:{},nav:[],undone:false};}

/* ---------- Jetons télé, sauvegardés avec le reste ---------- */
var JETONS_TELE={};
var generations={};
var publicationFile=Promise.resolve();
var minuteurPublication=null;
var teleEnAttente=null; /* v116 : {cle,donnees,depuis} */
function heureTele(ts){var d=new Date(ts);
 return d.getHours()+" h "+("0"+d.getMinutes()).slice(-2);}
function majPastilleTele(){
 var p=document.getElementById("teleRetard");
 if(!teleEnAttente||teleEnAttente.cle!==openTournoiKey){
  if(p)p.remove();return;}
 if(!p){
  p=document.createElement("span");
  p.id="teleRetard";p.className="tele-retard";
  p.setAttribute("role","status");
  var barre=document.querySelector(".worktools")||
   document.querySelector(".topbar")||document.body;
  barre.appendChild(p);}
 p.textContent="Télé en retard depuis "+heureTele(teleEnAttente.depuis);}
function reessayerTele(){
 majPastilleTele();
 if(!teleEnAttente||window.PADEL_TV_TELE)return;
 if(teleEnAttente.cle!==openTournoiKey){
  teleEnAttente=null;majPastilleTele();return;}
 var attente=teleEnAttente;
 teleEnAttente=null;
 publierTele(attente.cle,attente.donnees).catch(function(){});}
window.addEventListener("online",reessayerTele);
document.addEventListener("visibilitychange",function(){
 if(!document.hidden)reessayerTele();});
setInterval(reessayerTele,15000);
function nouveauJeton(){
 var a=new Uint8Array(18);
 if(window.crypto&&crypto.getRandomValues)
  crypto.getRandomValues(a);
 else for(var i=0;i<a.length;i++)
  a[i]=Math.floor(Math.random()*256);
 var bin="";
 a.forEach(function(o){bin+=String.fromCharCode(o);});
 return btoa(bin).replace(/\+/g,"-").replace(/\//g,"_")
  .replace(/=+$/,"");}
function lienTele(cle){
 var jeton=JETONS_TELE[cle];
 return jeton?location.origin+location.pathname+
  "?tele=1&direct="+encodeURIComponent(jeton):"";}
function donneesTele(cle){
 var t=calTournoiByKey(cle);
 return{direct:true,tele:true,
  titre:t?((t.cat||"Tournoi")+" — "+t.club):"Vue TV",
  club:t?t.club:"",date:t?tdDateComplete(t):"",
  maj:heure(Date.now()),ordre:[],resultats:[],poules:[],
  tournoiKey:cle,
  vueTV:{version:102,tournoiKey:cle,savedAt:Date.now(),
   /* Film du tirage au sort pour la télé (Yann,
      27/12/2026) : seulement le tirage du tournoi
      affiché, ses places et son ordre de sortie.
      Aucune coordonnée, aucune licence. */
   tirageTV:(tirageTV&&tirageTV.cle===cle)?tirageTV:null,
   state:etatVueTV(cle)}};}
function messageErreurTele(e){
 var m=String(e&&e.message||e||"");
 if(e&&e.droitsManquants||/droits Supabase manquants|permission denied/i.test(m))
  return "Il manque les droits Supabase sur la table de la "+
   "page en direct. Ce n'est pas le réseau. Une seule fois : "+
   "dans Supabase, SQL Editor, New query, coller le texte 06 "+
   "que Muse te donne, Run, puis retouche « Vue TV sur la télé ».";
 if(/non connecté|session Supabase expirée|connexion Supabase refusée/i.test(m))
  return "Tu n'es pas connecté à Supabase dans cette icône. "+
   "Va dans Réglages, Mes sauvegardes, connecte-toi, puis "+
   "retouche « Vue TV sur la télé ».";
 if(/introuvable|does not exist|relation/i.test(m))
  return "La table de la page en direct est absente dans "+
   "Supabase. Colle le texte 06 que Muse te donne dans "+
   "SQL Editor, New query, Run, puis retouche le bouton.";
 if(/pas de réseau|en pause|ne répond pas|Failed to fetch|Load failed/i.test(m))
  return "Pas de réseau, ou projet Supabase en pause. "+
   "Vérifie la connexion, puis retouche « Vue TV sur la télé ».";
 return "La télé n'a pas pu être préparée : "+m;}
function publierTele(cle,donneesPreparees){
 var jeton=JETONS_TELE[cle];
 if(!jeton||window.PADEL_TV_TELE||!window.PadelPlusSupabase||
    !PadelPlusSupabase.publierPageJoueurs)
  return Promise.resolve(false);
 var donnees=donneesPreparees;
 if(!donnees){
  if(cle!==openTournoiKey)return Promise.resolve(false);
  try{donnees=donneesTele(cle);}catch(e){return Promise.resolve(false);}}
 var generation=generations[cle]||0;
 var tache=publicationFile.then(function(){
  if((generations[cle]||0)!==generation||JETONS_TELE[cle]!==jeton)
   return false;
  return PadelPlusSupabase.publierPageJoueurs(
   jeton,cle,donnees);});
 publicationFile=tache.catch(function(){});
 return tache.then(function(fait){
   if(fait!==false){
    if(teleEnAttente&&teleEnAttente.cle===cle)
     teleEnAttente=null;
    majPastilleTele();}
   return fait!==false;
  }).catch(function(e){
   /* v116 : échec gardé, pastille visible, nouvel essai
      automatique au retour du réseau. */
   if(cle===openTournoiKey){
    teleEnAttente={cle:cle,donnees:donnees,
     depuis:teleEnAttente&&teleEnAttente.cle===cle
      ?teleEnAttente.depuis:Date.now()};
    majPastilleTele();}
   throw e;});}
/* Film du tirage au sort sur la télé : l'iPad signale
   le début, la fin et la fermeture ; la publication
   part tout de suite, sans attendre une sauvegarde.
   Renvoie vrai seulement si une télé est préparée
   pour ce tournoi, pour que l'iPad n'attende la
   synchronisation que dans ce cas. */
var tirageTV=null;
window.PadelTirageTVSignaler=function(ev){
 if(window.PADEL_TV_TELE||!ev)return false;
 var cle=openTournoiKey;
 if(!cle||!JETONS_TELE[cle])return false;
 if(ev.etat==="debut"){
  tirageTV={cle:cle,id:ev.id,etat:"debut",mode:ev.mode,
   animation:ev.animation,debut:ev.debut,
   taille:ev.taille,placements:ev.placements,
   steps:ev.steps};}
 else if(tirageTV&&tirageTV.id===ev.id){
  tirageTV={cle:cle,id:ev.id,etat:ev.etat,
   valide:!!ev.valide};}
 else return false;
 publierTele(cle).catch(function(){});
 return true;};
function planifierPublicationTele(){
 if(window.PADEL_TV_TELE)return;
 var cle=openTournoiKey;
 if(!cle||!JETONS_TELE[cle])return;
 var donnees=null;
 try{donnees=donneesTele(cle);}catch(e){}
 if(!donnees)return;
 if(minuteurPublication)clearTimeout(minuteurPublication);
 minuteurPublication=setTimeout(function(){
  minuteurPublication=null;
  publierTele(cle,donnees).catch(function(){});},250);}

/* Arrêter le direct coupe aussi la télé : le jeton joueurs et
   le jeton télé disparaissent ensemble. */
if(window.PadelPlusSupabase&&
   PadelPlusSupabase.arreterPageJoueurs){
 var _arreterPageJoueurs=
  PadelPlusSupabase.arreterPageJoueurs;
 PadelPlusSupabase.arreterPageJoueurs=function(jetonJoueurs){
  var jetonsJoueurs=window.PadelV87?PadelV87.jetons():{};
  var cle=Object.keys(jetonsJoueurs).filter(function(k){
   return jetonsJoueurs[k]===jetonJoueurs;})[0];
  return _arreterPageJoueurs(jetonJoueurs).then(function(res){
   if(!cle||!JETONS_TELE[cle])return res;
   var jetonTele=JETONS_TELE[cle];
   generations[cle]=(generations[cle]||0)+1;
   if(minuteurPublication){
    clearTimeout(minuteurPublication);
    minuteurPublication=null;}
   return publicationFile.then(function(){
    return _arreterPageJoueurs(jetonTele);})
    .then(function(){
     delete JETONS_TELE[cle];
     return res;});});};}

/* Sauvegarde : jetons télé gardés, publication après chaque score. */
var _collectState=collectState;
collectState=function(){
 var st=_collectState();
 st.pageTeleV99=clone(JETONS_TELE);
 return st;};
var _applyState=applyState;
applyState=function(st){
 _applyState(st);
 JETONS_TELE=clone((st&&st.pageTeleV99&&
  typeof st.pageTeleV99==="object")?st.pageTeleV99:{});};
var _saveState=saveState;
saveState=function(fromInput){
 if(window.PADEL_TV_TELE)return false;
 if(_saveState(fromInput)===false)return false;
 planifierPublicationTele();return true;};

/* ---------- Un seul bouton côté iPad, télé dans Safari ----------
   v102 : la fenêtre télé ne doit plus s'ouvrir dans la même
   application que l'icône. Sur l'iPad de Yann, rouvrir l'icône
   pour saisir enlevait la Vue TV de la télé. Le lien télé est
   donc un vrai lien externe : bouton « Ouvrir dans Safari »
   (schéma x-safari depuis l'icône installée), QR à scanner avec
   l'appareil photo de l'iPad, et « Copier le lien télé ». */
function lienSafari(url){
 try{
  var u=new URL(url);
  var ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||
   (navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  var installee=navigator.standalone===true||
   (window.matchMedia&&
    matchMedia("(display-mode: standalone)").matches);
  if(ios&&installee&&(u.protocol==="https:"||u.protocol==="http:"))
   return "x-safari-"+u.protocol+"//"+u.host+u.pathname+
    u.search+u.hash;
 }catch(e){}
 return url;}
var ETAPES_TELE="<ol class='tvtele-etapes'>"+
 "<li>Touche <b>Ouvrir dans Safari</b> ci-dessus. Si Safari "+
 "ne s’ouvre pas, scanne le QR avec l’<b>appareil photo</b> "+
 "de l’iPad, ou copie le lien et colle-le dans Safari.</li>"+
 "<li>Dans Safari, touche les <b>trois points</b> en haut "+
 "à gauche de la fenêtre.</li>"+
 "<li>Touche <b>Déplacer vers un moniteur</b>.</li>"+
 "<li>Sur la télé, touche <b>Plein écran</b> : toute la "+
 "télé est occupée.</li>"+
 "<li>Reviens à ton <b>icône Padel+</b> pour saisir les "+
 "scores : la Vue TV reste sur la télé et se met à jour "+
 "toute seule.</li></ol>";
function copierLienTele(url,retour){
 function fait(ok){
  if(retour)retour.textContent=ok
   ?"Lien copié : colle-le dans Safari."
   :"Copie impossible ici : scanne le QR avec l’appareil photo.";}
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(url).then(function(){fait(true);},
   function(){fait(false);});
  return;}
 try{
  var zone=document.createElement("textarea");
  zone.value=url;zone.setAttribute("readonly","");
  zone.style.position="fixed";zone.style.opacity="0";
  document.body.appendChild(zone);zone.select();
  var ok=document.execCommand("copy");zone.remove();fait(ok);
 }catch(e){fait(false);}}
function aideOuverture(url,message){
 var ancien=document.getElementById("tvTeleAide");
 if(ancien)ancien.remove();
 var aide=document.createElement("div");
 aide.id="tvTeleAide";aide.className="tvtele-aide";
 aide.innerHTML="<div class='tvtele-aide-carte'>"+
  "<h3>Vue TV sur la télé</h3>"+
  "<p>"+esc(message||
   "La télé s’ouvre dans Safari, séparée de ton icône. "+
   "Ton iPad reste libre pour saisir les scores.")+"</p>"+
  "<p><a class='btn tvtele-gros-bouton' id='tvTeleOuvrirSafari' "+
  "href='"+esc(lienSafari(url))+"' target='_blank' "+
  "rel='noopener external'>Ouvrir dans Safari</a></p>"+
  "<p><button type='button' class='btn tvtele-copier' "+
  "id='tvTeleCopier'>Copier le lien télé</button></p>"+
  "<p class='tvtele-copie-retour' id='tvTeleCopieRetour' "+
  "role='status'></p>"+
  (typeof tvQrSvg==="function"
   ?"<div class='tvtele-qr'>"+tvQrSvg(url)+"</div>"+
    "<p class='tvtele-qr-legende'>Ou scanne ce QR avec "+
    "l’appareil photo de l’iPad : il ouvre Safari.</p>":"")+
  ETAPES_TELE+
  "<button type='button' class='btn ghost' "+
  "id='tvTeleAideFermer'>Fermer</button></div>";
 document.body.appendChild(aide);
 document.getElementById("tvTeleAideFermer")
  .addEventListener("click",function(){aide.remove();});
 document.getElementById("tvTeleCopier")
  .addEventListener("click",function(){
   copierLienTele(url,
    document.getElementById("tvTeleCopieRetour"));});}
var btnTele=document.getElementById("btnTvTele");
if(btnTele&&!window.PADEL_TV_TELE){
 btnTele.addEventListener("click",function(){
  var cle=openTournoiKey;
  if(!cle||!TEAMS.length){
   toast("Ouvre d’abord le tournoi à afficher sur la télé.");
   return;}
  if(!JETONS_TELE[cle])JETONS_TELE[cle]=nouveauJeton();
  var url=lienTele(cle);
  /* Aucune fenêtre ouverte ici : un window.open depuis l'icône
     resterait dans la même application et serait enlevée de la
     télé dès que Yann rouvre l'icône pour saisir (v102).
     L'écran ci-dessous donne le vrai lien externe Safari,
     le QR et la copie du lien. */
  aideOuverture(url);
  var activation=window.PadelV87&&PadelV87.activerDirect
   ?PadelV87.activerDirect(cle)
   :Promise.resolve({ok:false});
  activation.then(function(){
   return publierTele(cle);})
  .then(function(ok){
   if(!ok)aideOuverture(url,messageErreurTele(
    new Error("publication refusée")));})
  .catch(function(e){
   aideOuverture(url,messageErreurTele(e));});});}

if(!window.PADEL_TV_TELE){
 try{
  var brut=localStorage.getItem(SAVE_KEY);
  if(brut){
   var etat=JSON.parse(brut).state||{};
   if(etat.pageTeleV99&&typeof etat.pageTeleV99==="object")
    JETONS_TELE=etat.pageTeleV99;}
 }catch(e){}
 function arreterTele(cle){
  /* v133 : coupure télé pour l'archivage, même règle que
     la page joueurs : jeton local supprimé tout de suite,
     suppression distante tentée, false si elle échoue. */
  var jeton=JETONS_TELE[cle];
  generations[cle]=(generations[cle]||0)+1;
  if(teleEnAttente&&teleEnAttente.cle===cle){
   teleEnAttente=null;majPastilleTele();}
  if(minuteurPublication){
   clearTimeout(minuteurPublication);
   minuteurPublication=null;}
  delete JETONS_TELE[cle];
  if(!jeton)return Promise.resolve(true);
  if(!window.PadelPlusSupabase||
     !PadelPlusSupabase.arreterPageJoueurs)
   return Promise.resolve(false);
  var suppression=publicationFile.then(function(){
   return PadelPlusSupabase.arreterPageJoueurs(jeton);});
  publicationFile=suppression.catch(function(){});
  return suppression.then(function(){return true;})
   .catch(function(){return false;});}
 window.PadelV102=window.PadelV100=window.PadelV99={tele:false,lienTele:lienTele,lienSafari:lienSafari,
  publierTele:publierTele,arreterTele:arreterTele,etatVueTV:etatVueTV,aideOuverture:aideOuverture,
  jetons:function(){return JETONS_TELE;},
  teleEnAttente:function(){return teleEnAttente;}};
 return;
}

/* ---------- Fenêtre télé : directement la Vue TV ---------- */
document.body.classList.add("tv-tele");
if(window.PadelPlusSupabase)
 PadelPlusSupabase.configurer({lectureSeule:true});
var params=new URLSearchParams(location.search);
var jetonTele=params.get("direct")||"";
var derniereMaj=null;
var dernierSavedAt=null;
var aRecu=false;
var lectureEnCours=false;
var lectureDebut=0,lectureGeneration=0;
var derniereLectureOk=0,enAlerte=false;
var arrete=false;
var tvFull=document.getElementById("tvFull");
var statutEl=document.createElement("div");
statutEl.id="tvTeleStatut";statutEl.className="tvtele-statut";
statutEl.setAttribute("role","status");
/* Pastille dans la barre du bas, jamais superposée au
   titre de la page (v101). */
var tvNav=tvFull?tvFull.querySelector(".tvnav"):null;
if(tvNav)tvNav.appendChild(statutEl);
else if(tvFull)tvFull.appendChild(statutEl);
var attenteEl=document.createElement("div");
attenteEl.id="tvTeleAttente";attenteEl.className="tvtele-attente";
attenteEl.innerHTML="<div><h3>Vue TV</h3>"+
 "<p>Connexion au tournoi…</p></div>";
if(tvFull)tvFull.appendChild(attenteEl);
if(btnTele)btnTele.hidden=true;
var btnFermer=document.getElementById("btnTvClose");
if(btnFermer)btnFermer.hidden=true;

function majStatut(texteStatut,alerte){
 enAlerte=!!alerte;
 statutEl.textContent=texteStatut;
 statutEl.classList.toggle("alerte",!!alerte);}
function pleinEcran(){
 var el=document.getElementById("tvFull");
 if(!el||document.fullscreenElement)return;
 var demander=el.requestFullscreen||el.webkitRequestFullscreen;
 if(!demander)return;
 try{
  var p=demander.call(el);
  if(p&&p.catch)p.catch(function(){});
 }catch(e){}}
var dernierTirageTV="";
function traiterTirageTV(ev,cle){
 if(!ev||ev.cle!==cle||!ev.id)return;
 var cleEtat=ev.id+":"+ev.etat;
 if(cleEtat===dernierTirageTV)return;
 dernierTirageTV=cleEtat;
 var filmOuvert=typeof dfState!=="undefined"&&dfState&&
  !document.getElementById("drawFilm").hidden;
 if(ev.etat==="debut"){
  if(filmOuvert&&dfState.idTirage===ev.id)return;
  if(typeof BRACKET_STATE!=="undefined"&&BRACKET_STATE)
   BRACKET_STATE.tirageAnimation=ev.animation;
  dfOuvrir({taille:ev.taille,placements:ev.placements,
   steps:ev.steps},ev.mode||"nouveau",
   {tele:true,debut:ev.debut,id:ev.id});
  return;}
 if(ev.etat==="fin"){
  if(filmOuvert&&dfState.idTirage===ev.id){
   dfFin(dfState.token);return;}
  /* Animation passée avant même que la télé ait reçu
     le début : elle montre directement le tableau
     tiré, jamais un film en retard. */
  return;}
 if(ev.etat==="fermer"){
  if(filmOuvert&&dfState.idTirage===ev.id)dfFermer();
  if(ev.valide){
   /* Après validation, la télé montre le tableau
      final tiré, puis la rotation reprend. */
   var i=TV_PAGES.map(function(pg){return pg.id;})
    .indexOf("arbre-tableau");
   if(i>=0){TV_PAUSED=false;tvShowPage(i);}}
  return;}}
function appliquerVueTV(donnees,majIso){
 if(!donnees||!donnees.vueTV||!donnees.vueTV.state)
  return false;
 var pageAvant=typeof TV_PAGES!=="undefined"&&TV_PAGES[TV_IDX]
  ?TV_PAGES[TV_IDX].id:null;
 var pauseAvant=!!TV_PAUSED;
 var ecouleAvant=TV_ELAPSED||0;
 applyState(clone(donnees.vueTV.state));
 TV_CHOIX_FORCE=false;
 show("tv");renderTV();
 TV_PAUSED=pauseAvant;
 if(typeof tvPauseMaj==="function")tvPauseMaj();
 var pageApres=TV_PAGES[TV_IDX]?TV_PAGES[TV_IDX].id:null;
 if(pageAvant&&pageApres===pageAvant&&!TV_PAUSED)
  TV_ELAPSED=Math.min(ecouleAvant,
   Math.max(0,tvDureePage()-1));
 if(typeof tvRotationMaj==="function")tvRotationMaj();
 traiterTirageTV(donnees.vueTV.tirageTV,
  donnees.vueTV.tournoiKey);
 aRecu=true;arrete=false;
 dernierSavedAt=donnees.vueTV.savedAt||Date.now();
 attenteEl.hidden=true;
 majStatut("Mis à jour à "+heure(dernierSavedAt),false);
 return true;}
function lireTele(){
 /* Lecture bloquée (fenêtre déplacée, arrière-plan Safari) :
    après 8 s on l’abandonne et on relance, sinon plus
    aucune mise à jour n’arrivait (v101). */
 if(lectureEnCours&&Date.now()-lectureDebut<8000)
  return Promise.resolve(false);
 if(lectureEnCours)lectureGeneration++;
 if(!jetonTele||!window.PadelPlusSupabase||
    !PadelPlusSupabase.lirePageJoueurs){
  majStatut("Lien télé incomplet : retouche « Vue TV sur "+
   "la télé » sur l’iPad.",true);
  attenteEl.querySelector("p").textContent=
   "Lien télé incomplet. Retouche « Vue TV sur la télé » "+
   "sur l’iPad.";
  return Promise.resolve(false);}
 lectureEnCours=true;lectureDebut=Date.now();
 var generation=++lectureGeneration;
 return PadelPlusSupabase.lirePageJoueurs(jetonTele)
 .then(function(ligne){
  if(generation!==lectureGeneration)return false;
  lectureEnCours=false;derniereLectureOk=Date.now();
  if(!ligne){
   arrete=true;
   if(aRecu)
    majStatut("Direct arrêté — dernière image de "+
     heure(dernierSavedAt),true);
   else{
    majStatut("Direct arrêté ou lien périmé.",true);
    attenteEl.hidden=false;
    attenteEl.querySelector("p").textContent=
     "Direct arrêté ou lien périmé. Retouche « Vue TV sur "+
     "la télé » sur l’iPad.";}
   return false;}
  if(ligne.maj===derniereMaj&&aRecu){
   if(arrete||enAlerte){arrete=false;
    majStatut("Lecture reprise · mis à jour à "+
     heure(dernierSavedAt),false);}
   return false;}
  derniereMaj=ligne.maj;
  return appliquerVueTV(ligne.donnees,ligne.maj);})
 .catch(function(e){
  if(generation!==lectureGeneration)return false;
  lectureEnCours=false;
  var m=String(e&&e.message||e||"");
  var droits=e&&e.droitsManquants||
   /droits Supabase manquants|permission denied/i.test(m);
  var reseau=/pas de réseau|en pause|ne répond pas|Failed to fetch|Load failed/i.test(m);
  if(aRecu)
   majStatut((droits?"Droits Supabase manquants":
    reseau?"Pas de réseau pour le moment — nouvel essai automatique":
    "Lecture refusée")+
    " · dernière image de "+heure(dernierSavedAt),true);
  else{
   var texte=droits?
    "Il manque les droits Supabase pour lire la Vue TV. "+
    "Ce n'est pas le réseau : sur l'iPad, colle le texte 06 "+
    "dans Supabase, puis retouche « Vue TV sur la télé ».":
    reseau?"Pas de réseau pour le moment. Nouvel essai automatique.":
    "Lecture refusée : "+m;
   majStatut(droits?"Droits Supabase manquants":
    reseau?"Pas de réseau pour le moment.":"Lecture refusée",true);
   attenteEl.querySelector("p").textContent=texte;}
  return false;});}

/* Même stockage : arrivée immédiate aussi, toujours sans écrire. */
window.addEventListener("storage",function(e){
 if(e.key!==SAVE_KEY||!e.newValue||arrete)return;
 try{
  var payload=JSON.parse(e.newValue);
  var st=payload&&payload.state;
  var jetons=st&&st.pageTeleV99;
  if(!jetons||Object.keys(jetons).some(function(k){
      return jetons[k]===jetonTele;})){
   /* Le jeton a disparu de la sauvegarde : direct arrêté. */
   if(aRecu&&jetons){
    arrete=true;
    majStatut("Direct arrêté — dernière image de "+
     heure(dernierSavedAt),true);}
   return;}
  var cle=Object.keys(jetons).filter(function(k){
   return jetons[k]===jetonTele;})[0];
  if(cle&&st.openTournoi===cle){
   /* État local complet : on ne l’applique pas tel quel ici,
      la publication nettoyée arrive par le lien secret. */
   lireTele();}
 }catch(err){}});

/* Rien d’autre que la Vue TV ne répond dans cette fenêtre. */
document.addEventListener("click",function(e){
 if(e.target.closest&&e.target.closest("#tvFull"))return;
 e.preventDefault();e.stopPropagation();},true);
document.addEventListener("input",function(e){
 e.preventDefault();e.stopPropagation();},true);

window.PadelV102=window.PadelV100=window.PadelV99={tele:true,
 etat:function(){
  return{aRecu:aRecu,arrete:arrete,
   dernierSavedAt:dernierSavedAt,
   lectureSeule:!!(window.PadelPlusSupabase&&
    PadelPlusSupabase.estLectureSeule&&
    PadelPlusSupabase.estLectureSeule()),
   derniereLectureOk:derniereLectureOk,enAlerte:enAlerte,
   statut:statutEl.textContent,
   page:TV_PAGES[TV_IDX]?TV_PAGES[TV_IDX].id:null,
   tirageEnCours:typeof dfState!=="undefined"&&!!dfState&&
    !document.getElementById("drawFilm").hidden,
   pause:!!TV_PAUSED,
   tournoi:openTournoiKey};},
 lireTele:lireTele,relancerLecture:relancerLecture,
 appliquerVueTV:appliquerVueTV};

/* Reprise visible après déplacement de fenêtre, plein
   écran, arrière-plan ou retour réseau (v101) : lecture
   bloquée abandonnée, nouvel essai immédiat, pastille
   « Reprise de la lecture… » jusqu’au retour des données. */
function relancerLecture(){
 lectureGeneration++;lectureEnCours=false;
 if(aRecu)majStatut("Reprise de la lecture…",false);
 lireTele();}
show("tv");
majStatut("Connexion au tournoi…",false);
lireTele().then(function(){pleinEcran();});
setInterval(function(){
 /* Chien de garde : aucune lecture réussie depuis 12 s,
    on le dit et on relance au lieu de rester figé. */
 if(aRecu&&derniereLectureOk&&
    Date.now()-derniereLectureOk>12000&&!enAlerte)
  majStatut("Lecture en retard — nouvel essai automatique"+
   " · dernière image de "+heure(dernierSavedAt),true);
 lireTele();},2000);
window.addEventListener("online",relancerLecture);
window.addEventListener("focus",relancerLecture);
window.addEventListener("pageshow",relancerLecture);
var relanceTimer=null;
function relancerLectureDiffere(){
 if(relanceTimer)clearTimeout(relanceTimer);
 relanceTimer=setTimeout(relancerLecture,400);}
window.addEventListener("resize",relancerLectureDiffere);
window.addEventListener("orientationchange",relancerLectureDiffere);
document.addEventListener("fullscreenchange",relancerLectureDiffere);
document.addEventListener("webkitfullscreenchange",relancerLectureDiffere);
document.addEventListener("visibilitychange",function(){
 if(!document.hidden)relancerLecture();});
})();
