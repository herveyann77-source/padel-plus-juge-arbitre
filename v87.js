/* Padel+ JA — version 87 locale, 3 points validés par Yann
   (19/12/2026, 0 h 52) :
   1. Page joueurs en direct Supabase : le joueur scanne une fois,
      sa page se met à jour toute seule (ordre des matchs, poules,
      résultats — jamais d'heure ni de piste promises, jamais de
      coordonnées). Table à créer une fois par Yann, voir
      supabase-preparation/03-page-joueurs.sql et le guide. Tant
      qu'elle n'existe pas, le lien « photo datée » de la v86 reste
      le repli honnête et le message le dit en mots simples.
   2. Écrans profonds au niveau du Planning : finitions CSS
      harmonisées (voir bloc v87 en fin de style.css).
   3. Mode tournoi plein écran : menu de gauche caché, Planning en
      plus grand, sortie en un toucher. Le menu flottant du bas
      reste caché : il n'apparaît que si la souris descend vers
      le bas de l'écran, ou au toucher près du bas. Rien n'est
      sauvegardé : à la réouverture, le menu est là, Yann ne peut
      pas rester coincé.
   Aucun envoi réel, aucune publication sans le geste de Yann
   (bouton « Activer la page en direct »). */
(function(){
"use strict";
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;")
 .replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function clone(x){return JSON.parse(JSON.stringify(x==null?null:x));}
function heureSec(ts){var d=new Date(ts);
 return d.getHours()+" h "+("0"+d.getMinutes()).slice(-2)+
  ":"+("0"+d.getSeconds()).slice(-2);}

/* ================= 1. Page joueurs en direct =================
   Un jeton secret par tournoi, gardé dans la sauvegarde (iPad +
   copie Supabase). Yann active, puis chaque sauvegarde du tournoi
   republie l'état public, regroupée (2 s) pour ne pas marteler
   Supabase pendant une rafale de scores. */
var JETONS={};           /* tournoiKey -> jeton */
var etatDirect={};       /* tournoiKey -> {ok,texte,at} */
var minuteurPublication=null;
var publicationFile=Promise.resolve();
var generationDirect={};
var publicationEnAttente=null; /* v116 : {cle,donnees,depuis} */
function reessayerPublication(){
 if(!publicationEnAttente||window.PADEL_TV_TELE)return;
 /* Ne publier que le tournoi ouvert : un état périmé d'un
    autre tournoi est abandonné, la prochaine sauvegarde du
    bon tournoi republiera. */
 if(publicationEnAttente.cle!==openTournoiKey){
  publicationEnAttente=null;return;}
 var attente=publicationEnAttente;
 publicationEnAttente=null;
 publierDirect(attente.cle,attente.donnees);}
window.addEventListener("online",reessayerPublication);
document.addEventListener("visibilitychange",function(){
 if(!document.hidden)reessayerPublication();});
setInterval(reessayerPublication,15000);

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
function lienDirect(cle){
 var jeton=JETONS[cle];
 if(!jeton)return "";
 return location.origin+location.pathname+
  "?public=1&direct="+encodeURIComponent(jeton);}
function messageErreurDirect(e){
 var m=String(e&&e.message||e||"");
 if(/introuvable|404|PGRST205|does not exist|relation/i.test(m))
  return "La table de la page en direct n'est pas encore créée "+
   "dans Supabase. Une seule fois, 2 minutes : SQL Editor, "+
   "New query, coller le texte que Muse vous donne, Run. "+
   "En attendant, le lien photo ci-dessus fonctionne.";
 if(/droits Supabase manquants|permission denied/i.test(m))
  return "Il manque les droits Supabase sur la table de la "+
   "page en direct. Une seule fois, 2 minutes : SQL Editor, "+
   "New query, coller le texte 06 que Muse vous donne, Run, "+
   "puis réactivez. Ce n'est pas le réseau.";
 if(/non connecté|expirée|refusée/i.test(m))
  return "Pas connecté à Supabase sur cet appareil : connectez-"+
   "vous dans Réglages, Mes sauvegardes, puis réactivez. "+
   "En attendant, le lien photo ci-dessus fonctionne.";
 if(/réseau|pause/i.test(m))
  return "Pas de réseau, ou projet Supabase en pause : la page "+
   "repartira toute seule au retour du réseau.";
 return "Publication refusée : "+m;}
function publierDirect(cle,donneesPreparees){
 var jeton=JETONS[cle];
 if(!jeton||!window.PadelPlusSupabase||
    !PadelPlusSupabase.publierPageJoueurs)
  return Promise.resolve(false);
 var donnees=donneesPreparees;
 if(!donnees){
  if(cle!==openTournoiKey||!window.PadelV86)
   return Promise.resolve(false);
  donnees=PadelV86.donneesPubliques();}
 if(!donnees)return Promise.resolve(false);
 donnees.direct=true;
 var generation=generationDirect[cle]||0;
 /* File sérialisée : jamais deux publications en vol, jamais
    un ancien état qui écrase le récent. Si le direct a été
    arrêté entre-temps, on ne ressuscite pas la page. */
 var tache=publicationFile.then(function(){
  if((generationDirect[cle]||0)!==generation||!JETONS[cle])
   return false;
  return PadelPlusSupabase.publierPageJoueurs(
   jeton,cle,donnees);});
 publicationFile=tache.catch(function(){});
 return tache.then(function(fait){
   if(fait===false)return false;
   if(publicationEnAttente&&publicationEnAttente.cle===cle)
    publicationEnAttente=null;
   etatDirect[cle]={ok:true,at:Date.now(),
    texte:"En direct : dernière mise à jour à "+
     heureSec(Date.now())+". Les joueurs qui ont scanné "+
     "voient les scores et l'ordre changer tout seuls."};
   majZoneDirect();
   return true;
  }).catch(function(e){
   etatDirect[cle]={ok:false,at:Date.now(),
    texte:messageErreurDirect(e)};
   /* v116 : gardé en attente, republié tout seul au retour
      du réseau, sans nouvelle action de Yann. */
   if(cle===openTournoiKey&&JETONS[cle]&&
      (generationDirect[cle]||0)===generation)
    publicationEnAttente={cle:cle,donnees:donnees,
     depuis:publicationEnAttente&&
      publicationEnAttente.cle===cle
      ?publicationEnAttente.depuis:Date.now()};
   majZoneDirect();
   return false;});}
function planifierPublication(){
 if(window.PADEL_TV_TELE)return;
 var cle=openTournoiKey;
 if(!cle||!JETONS[cle]||!window.PadelV86)return;
 /* Photo prise MAINTENANT, pour CE tournoi : même si Yann
    bascule sur un autre tournoi dans les 2 secondes, c'est
    bien ce tournoi-ci qui est republié. */
 var donnees=null;
 try{donnees=PadelV86.donneesPubliques();}catch(e){}
 if(!donnees)return;
 if(minuteurPublication)clearTimeout(minuteurPublication);
 minuteurPublication=setTimeout(function(){
  minuteurPublication=null;
  publierDirect(cle,donnees);},2000);}

function zoneDirectHTML(){
 var cle=openTournoiKey;
 if(!cle||!JETONS[cle])
  return "<div class='v87-direct' id='v87Direct'>"+
   "<p class='mut'><b>Page en direct (nouveau).</b> Le joueur "+
   "scanne une fois, sa page se met à jour toute seule à "+
   "chaque score et à chaque changement d'ordre. Même contenu "+
   "que la photo : ordre des matchs, poules, résultats. "+
   "Jamais d'heure ni de piste promises.</p>"+
   "<div class='v86-btnrow'>"+
   "<button type='button' class='btn' data-v87-direct-activer>"+
   "Activer la page en direct</button></div>"+
   "<div id='v87DirectEtat'></div></div>";
 var etat=etatDirect[cle];
 return "<div class='v87-direct' id='v87Direct'>"+
  "<p class='mut'><b>Page en direct activée</b> pour ce "+
  "tournoi.</p>"+
  (etat?"<p class='v87-direct-etat"+(etat.ok?" ok":"")+"'>"+
   esc(etat.texte)+"</p>":"")+
  "<div class='v86-btnrow'>"+
  "<button type='button' class='btn' data-v87-direct-copier>"+
  "Copier le lien direct</button>"+
  "<button type='button' class='btn ghost' data-v87-direct-qr>"+
  "Afficher le QR direct</button>"+
  "<button type='button' class='btn ghost' "+
  "data-v87-direct-apercu>Ouvrir l'aperçu</button>"+
  "<button type='button' class='btn ghost' "+
  "data-v87-direct-arreter>Arrêter le direct</button></div>"+
  "<div id='v87DirectZone'></div></div>";}
function majZoneDirect(){
 var fold=document.getElementById("v86PublicFold");
 if(!fold)return;
 var body=fold.querySelector(".foldbody");
 if(!body)return;
 var zone=document.getElementById("v87Direct");
 var tmp=document.createElement("div");
 tmp.innerHTML=zoneDirectHTML();
 if(zone)zone.replaceWith(tmp.firstChild);
 else body.appendChild(tmp.firstChild);}

/* Côté joueur : ?public=1&direct=JETON, lecture sans compte,
   rafraîchie toutes les 15 secondes, dernière version gardée
   à l'écran si le réseau coupe. */
function afficherPageDirecte(){
 var q=new URLSearchParams(location.search);
 if(q.get("public")!=="1"||!q.get("direct"))return false;
 var jeton=q.get("direct");
 var zone=document.createElement("div");
 zone.id="pagePubliqueJoueurs";
 zone.setAttribute("style","position:fixed;inset:0;z-index:9999;"+
  "overflow:auto;background:#dfe9f2;font-family:Barlow,Arial,"+
  "sans-serif;color:#0a2238");
 zone.innerHTML="<div style='max-width:640px;margin:20px auto;"+
  "padding:0 14px 40px'><div class='v86-public-card'>"+
  "<h2>Page joueurs</h2><p>Chargement du tournoi…</p>"+
  "</div></div>";
 document.body.appendChild(zone);
 var derniereMaj=null;
 function rendre(d,majIso,erreur,arrete){
  function ligneMatch(m,i,avecScore){
   return "<div class='v86-public-match'>"+
    (i!=null?"<span class='v86-public-num'>"+(i+1)+"</span>":"")+
    "<div><b>"+esc(m[0])+"</b>"+
    (avecScore?" · <b>"+esc(m[3])+"</b>":" · "+esc(m[3]))+
    "<p>"+esc(m[1])+" contre "+esc(m[2])+"</p></div></div>";}
  var majTxt=majIso?heureSec(new Date(majIso).getTime()):"";
  /* v153 : QR de poule scanné sur la télé, la page
     s'ouvre sur cette poule seulement. Sans poule dans
     l'adresse, tout le tournoi comme avant. Si la poule
     demandée n'existe plus (phase finale), tout s'affiche
     plutôt qu'une page vide. */
  var pouleDemandee=(q.get("poule")||"").toUpperCase();
  /* v177 : le QR porte la phase. Phase finale scannée,
     seuls ses matchs et résultats ; qualification scannée,
     seuls les siens. Avant, les deux phases se mélangeaient
     sur la page téléphone. */
  var phaseDemandee=q.get("phase")==="2"?2:1;
  var prefixePhase=phaseDemandee===2
   ?"Phase finale · Poule ":"Qualification · Poule ";
  function deLaPoule(m){
   return !pouleDemandee||String(m[0]||"")
    .indexOf(prefixePhase+pouleDemandee+" ·")>=0;}
  var ordreAffiche=(d.ordre||[]).filter(deLaPoule);
  var resultatsAffiches=(d.resultats||[]).filter(deLaPoule);
  var poulesAffichees=(d.poules||[]).filter(function(p){
   if(!pouleDemandee)return true;
   var lab=String(p[0]);
   return lab.slice(-1)===pouleDemandee&&
    (phaseDemandee===2
     ?lab.indexOf("Phase finale")===0
     :lab.indexOf("Phase finale")!==0);});
  if(pouleDemandee&&!poulesAffichees.length){
   ordreAffiche=d.ordre||[];resultatsAffiches=d.resultats||[];
   poulesAffichees=d.poules||[];pouleDemandee="";}
  zone.innerHTML=
   "<div style='max-width:640px;margin:20px auto;padding:0 14px 40px'>"+
   "<div style='background:#0a2540;color:#fff;border-radius:18px;"+
   "padding:22px'><p style='letter-spacing:3px;font-weight:800;"+
   "font-size:12px;color:#7ef0d4;margin:0'>● PAGE JOUEURS — "+
   (arrete?"DIRECT ARRÊTÉ":"EN DIRECT")+"</p><h1 style='margin:8px 0 4px;font-size:30px;"+
   "color:#fff'>"+esc(d.titre)+"</h1><p style='margin:0'>"+
   esc(d.date)+(pouleDemandee?" · "+
    (phaseDemandee===2?"Phase finale":"Qualification")+
    " · Poule "+esc(pouleDemandee):"")+
    " · mis à jour à "+esc(majTxt)+
   ", la page se rafraîchit toute seule</p>"+
   (arrete?"<p style='margin:8px 0 0;color:#ffd9a8'>Le direct "+
    "a été arrêté par le juge-arbitre : dernière version "+
    "reçue affichée, elle ne se mettra plus à jour.</p>":"")+
   (erreur?"<p style='margin:8px 0 0;color:#ffd9a8'>Réseau "+
    "coupé pour le moment : dernière version reçue affichée, "+
    "nouvel essai automatique.</p>":"")+"</div>"+
   "<div class='v86-public-card'><h2>Ordre des matchs</h2>"+
   "<p class='v86-public-note'>L'ordre des matchs peut changer "+
   "pour respecter la priorité de qualification : un match qui "+
   "qualifie passe avant les autres (par exemple le match 5 "+
   "avant le match 6). Aucune heure ni piste n'est promise : "+
   "restez à proximité et écoutez les appels du juge-arbitre.</p>"+
   (ordreAffiche.length?ordreAffiche.map(function(m,i){
     return ligneMatch(m,i,false);}).join("")
    :"<p>Tous les matchs sont terminés.</p>")+"</div>"+
   (poulesAffichees.length?
    "<div class='v86-public-card'><h2>Poules</h2>"+
    poulesAffichees.map(function(p){
     return "<h3>"+esc(String(p[0]).indexOf("Phase finale")===0
      ?"Phase finale · Poule "+String(p[0]).slice(-1)
      :"Poule "+p[0])+"</h3>"+
      p[1].map(function(s){
       return "<div class='v86-public-ligne'><span>"+esc(s[0])+
        ". "+esc(s[1])+(s[3]?"<small style='display:block;"+
        "color:#0a7a5c;font-weight:800;margin-top:2px'>"+
        esc(s[3])+"</small>":"")+"</span><b>"+esc(s[2])+
        " pts</b></div>";
      }).join("");}).join("")+"</div>":"")+
   "<div class='v86-public-card'><h2>Résultats</h2>"+
   (resultatsAffiches.length?resultatsAffiches.map(function(m){
     return ligneMatch(m,null,true);}).join("")
    :"<p>Aucun match terminé pour le moment.</p>")+"</div>"+
   "<p style='color:#44637c;font-size:14px'>Page en lecture "+
   "seule, partagée par le juge-arbitre. Elle se met à jour "+
   "toute seule, inutile de rescanner.</p></div>";}
 var derniereDonnees=null,enErreur=false,arrete=false;
 function charger(){
  if(!window.PadelPlusSupabase||
     !PadelPlusSupabase.lirePageJoueurs)return;
  PadelPlusSupabase.lirePageJoueurs(jeton).then(function(ligne){
   if(!ligne){
    /* v118 : arrêt du direct affiché, jamais « EN DIRECT »
       resté sur une page morte. */
    if(derniereDonnees&&!arrete){
     arrete=true;rendre(derniereDonnees,derniereMaj,false,true);}
    if(!derniereDonnees)
     zone.innerHTML="<div style='max-width:640px;margin:20px "+
      "auto;padding:0 14px 40px'><div class='v86-public-card'>"+
      "<h2>Page joueurs</h2><p>Ce lien n'est pas encore actif, "+
      "ou le direct a été arrêté par le juge-arbitre. "+
      "Demandez-lui le lien à jour.</p></div></div>";
    return;}
   /* v118 : retour du réseau = bannière retirée même si
      les données n'ont pas changé. */
   if(ligne.maj===derniereMaj&&derniereDonnees&&
      !enErreur&&!arrete)return;
   enErreur=false;arrete=false;
   derniereMaj=ligne.maj;
   derniereDonnees=ligne.donnees;
   rendre(ligne.donnees,ligne.maj,false);
  }).catch(function(){
   enErreur=true;
   if(derniereDonnees)rendre(derniereDonnees,derniereMaj,true,arrete);
   else zone.innerHTML="<div style='max-width:640px;margin:20px "+
    "auto;padding:0 14px 40px'><div class='v86-public-card'>"+
    "<h2>Page joueurs</h2><p>Impossible de joindre la page "+
    "pour le moment (réseau). Nouvel essai automatique dans "+
    "15 secondes.</p></div></div>";});}
 charger();
 setInterval(charger,15000);
 document.addEventListener("visibilitychange",function(){
  if(!document.hidden)charger();});
 return true;}

/* ================= 3. Mode tournoi plein écran =================
   Menu de gauche caché, contenu en pleine largeur, bouton de
   sortie dans le flux en haut. Le menu flottant du bas reste
   caché : souris vers le bas ou toucher près du bas seulement.
   État de session seulement : jamais sauvegardé. */
function modeTournoi(actif){
 document.body.classList.toggle("v87-tournoi",!!actif);
 /* Classe dédiée, jamais menu-hidden : menu-hidden est
    sauvegardé et restauré, le mode tournoi est de session
    seulement et ne doit ni se sauvegarder ni écraser l'état
    du menu choisi par Yann. */
 var btn=document.getElementById("v87BtnTournoi");
 if(btn){
  btn.setAttribute("aria-pressed",actif?"true":"false");
  var lab=btn.querySelector(".wtname");
  if(lab)lab.textContent=actif?"Quitter le mode tournoi"
   :"Mode tournoi";}
 /* Aucune superposition : pas de message au milieu, pas de
    bouton flottant de sortie. On ressort par le bouton du haut,
    devenu « Quitter le mode tournoi », dans le flux de la page.
    Le menu flottant est refermé à l'entrée comme à la sortie :
    il ne réapparaîtra que si la souris descend vers le bas de
    l'écran, ou au toucher près du bas. */
 if(typeof hideFloatMenu==="function")hideFloatMenu();}
function installerModeTournoi(){
 var tools=document.querySelector(".worktools");
 if(!tools||document.getElementById("v87BtnTournoi"))return;
 var btn=document.createElement("button");
 btn.className="worktool";btn.id="v87BtnTournoi";btn.type="button";
 btn.setAttribute("aria-pressed","false");
 btn.setAttribute("aria-label",
  "Mode tournoi : cacher le menu, Planning en plus grand");
 btn.innerHTML="<span class='wticon' aria-hidden='true'>▦</span>"+
  "<span><span class='wtname'>Mode tournoi</span></span>";
 var plein=document.getElementById("btnPleinEcran");
 if(plein&&plein.parentNode===tools)
  tools.insertBefore(btn,plein.nextSibling);
 else tools.appendChild(btn);
 btn.addEventListener("click",function(){
  modeTournoi(!document.body.classList
   .contains("v87-tournoi"));});
 document.addEventListener("keydown",function(e){
  if(e.key!=="Escape"||!document.body.classList
     .contains("v87-tournoi"))return;
  /* Une fenêtre ouverte se ferme d'abord, seule. */
  if(typeof panneauOuvertFloat==="function"&&
     panneauOuvertFloat())return;
  modeTournoi(false);});}

/* ================= Branchements ================= */
var _renderPlanning=renderPlanning;
renderPlanning=function(){
 _renderPlanning();
 majZoneDirect();};
var _saveState=saveState;
saveState=function(fromInput){
 if(window.PADEL_TV_TELE||window.PADEL_JOUEUR)return;
 if(_saveState(fromInput)===false)return;
 planifierPublication();};
var _collectState=collectState;
collectState=function(){
 var st=_collectState();
 st.pageJoueursV87=clone(JETONS);
 return st;};
var _applyState=applyState;
applyState=function(st){
 _applyState(st);
 JETONS=clone((st&&st.pageJoueursV87&&
  typeof st.pageJoueursV87==="object")
  ?st.pageJoueursV87:{});};

document.addEventListener("click",function(e){
 if(!e.target.closest)return;
 var activer=e.target.closest("[data-v87-direct-activer]");
 var copier=e.target.closest("[data-v87-direct-copier]");
 var qr=e.target.closest("[data-v87-direct-qr]");
 var apercu=e.target.closest("[data-v87-direct-apercu]");
 var arreter=e.target.closest("[data-v87-direct-arreter]");
 if(!activer&&!copier&&!qr&&!apercu&&!arreter)return;
 var cle=openTournoiKey;
 if(!cle){toast("Ouvrez un tournoi avec des équipes "+
  "constituées pour activer la page en direct.");return;}
 if(activer){
  if(!JETONS[cle])JETONS[cle]=nouveauJeton();
  saveState();
  majZoneDirect();
  publierDirect(cle).then(function(ok){
   if(ok)toast("Page en direct activée : copiez le lien ou "+
    "affichez le QR, les joueurs scannent une fois.",6400);});
  return;}
 var lien=lienDirect(cle);
 if(apercu){window.open(lien,"_blank","noopener");return;}
 if(qr){
  var zone=document.getElementById("v87DirectZone");
  if(zone&&typeof tvQrSvg==="function")
   zone.innerHTML="<div class='v86-qr'>"+tvQrSvg(lien)+
    "<p class='mut small'>QR direct : les joueurs scannent "+
    "une fois, leur page se met à jour toute seule.</p></div>";
  return;}
 if(copier){
  var fait=function(ok){
   toast(ok?"Lien direct copié : collez-le dans un message "+
    "aux joueurs, il restera à jour tout seul."
    :"Copie refusée par l'appareil.",6400);};
  if(navigator.clipboard&&navigator.clipboard.writeText)
   navigator.clipboard.writeText(lien).then(
    function(){fait(true);},function(){fait(false);});
  else fait(false);
  return;}
 if(arreter){
  var jeton=JETONS[cle];
  confirmerAction({
   titre:"Arrêter la page en direct ?",
   texte:"Le lien et le QR direct cesseront de fonctionner "+
    "pour les joueurs. Le lien photo reste disponible.",
   oui:"Oui, arrêter le direct",non:"Non, continuer",
   onOui:function(){
    generationDirect[cle]=(generationDirect[cle]||0)+1;
    /* v118 : rien en attente ne doit republier après l'arrêt. */
    if(publicationEnAttente&&
       publicationEnAttente.cle===cle)
     publicationEnAttente=null;
    if(minuteurPublication){
     clearTimeout(minuteurPublication);
     minuteurPublication=null;}
    var terminer=function(){
     delete JETONS[cle];
     delete etatDirect[cle];
     saveState();majZoneDirect();
     toast("Page en direct arrêtée pour ce tournoi.");};
    if(window.PadelPlusSupabase&&
       PadelPlusSupabase.arreterPageJoueurs){
     /* Suppression chaînée dans la même file : aucune
        publication ne peut passer après elle. */
     var suppression=publicationFile.then(function(){
      return PadelPlusSupabase.arreterPageJoueurs(jeton);});
     publicationFile=suppression.catch(function(){});
     suppression.then(terminer).catch(function(){
       etatDirect[cle]={ok:false,at:Date.now(),
        texte:"Arrêt impossible pour le moment : la page "+
         "est toujours en direct."};
       majZoneDirect();
       toast("Arrêt impossible pour le moment (réseau ou "+
        "Supabase) : la page est toujours en direct, "+
        "réessayez quand le réseau revient.",8000);});}
    else terminer();}});
 }
});

/* Démarrage : retrouver les jetons déjà sauvegardés. */
(function demarrer(){
 try{
  var brut=localStorage.getItem(SAVE_KEY);
  if(brut){
   var etat=JSON.parse(brut).state||{};
   if(etat.pageJoueursV87&&
      typeof etat.pageJoueursV87==="object")
    JETONS=etat.pageJoueursV87;}
 }catch(e){}
 installerModeTournoi();
 if(afficherPageDirecte())return;
 majZoneDirect();
})();

function activerDirect(cle){
 if(!cle)return Promise.resolve({ok:false,jeton:"",lien:""});
 if(!JETONS[cle])JETONS[cle]=nouveauJeton();
 saveState();
 majZoneDirect();
 return publierDirect(cle).then(function(ok){
  return{ok:!!ok,jeton:JETONS[cle]||"",lien:lienDirect(cle)};});}
function arreterDirect(cle){
 /* v133 : coupure pour l'archivage. Le jeton local part tout
    de suite, aucune publication en attente ne ressuscite la
    page, la suppression distante est tentée dans la file.
    Retourne false si la page distante n'a pas pu être
    supprimée (réseau) : le lien local, lui, est coupé. */
 var jeton=JETONS[cle];
 generationDirect[cle]=(generationDirect[cle]||0)+1;
 if(publicationEnAttente&&publicationEnAttente.cle===cle)
  publicationEnAttente=null;
 if(minuteurPublication){
  clearTimeout(minuteurPublication);
  minuteurPublication=null;}
 delete JETONS[cle];
 delete etatDirect[cle];
 if(!jeton)return Promise.resolve(true);
 if(!window.PadelPlusSupabase||
    !PadelPlusSupabase.arreterPageJoueurs)
  return Promise.resolve(false);
 var suppression=publicationFile.then(function(){
  return PadelPlusSupabase.arreterPageJoueurs(jeton);});
 publicationFile=suppression.catch(function(){});
 return suppression.then(function(){return true;})
  .catch(function(){return false;});}
window.PadelV87={
 jetons:function(){return JETONS;},
 activerDirect:activerDirect,
 arreterDirect:arreterDirect,
 lienDirect:lienDirect,
 publierDirect:publierDirect,
 modeTournoi:modeTournoi,
 messageErreurDirect:messageErreurDirect,
 publicationEnAttente:function(){return publicationEnAttente;}};
})();
