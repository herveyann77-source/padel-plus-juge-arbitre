/* Padel+ JA — version 116 locale, points validés par Yann
   le 20 décembre 2026 après analyse v115.
   Point 7 : archive légère des tournois clôturés, fermés,
   payés — essentiel seulement, jamais automatique : Yann
   confirme chaque archivage. Jauge de place dans Réglages. */
(function(){
"use strict";
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;")
 .replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function clone(x){return JSON.parse(JSON.stringify(x==null?null:x));}
var ARCHIVES=[]; /* [{cle,date,club,cat,genre,equipes,classement,indemnite,signature,signatureClub,archiveLe}] */

var _collect=collectState;
collectState=function(){
 var st=_collect();
 st.archivesV116=clone(ARCHIVES);
 return st;};
var _apply=applyState;
applyState=function(st){
 _apply(st);
 ARCHIVES=Array.isArray(st&&st.archivesV116)?clone(st.archivesV116):[];
 injecterArchive();};

function tailleSauvegarde(){
 /* v118 : tout le stockage local du logiciel, pas seulement
    la sauvegarde principale (secours, historique, Annuler,
    file Supabase multipliant la place réelle). */
 try{
  var total=0;
  for(var i=0;i<localStorage.length;i++){
   var k=localStorage.key(i);
   if(!k||k.indexOf("padelplus")!==0)continue;
   total+=new Blob([k+(localStorage.getItem(k)||"")]).size;}
  return total;
 }catch(e){return 0;}}
function fmtTaille(octets){
 if(octets<1024)return octets+" o";
 if(octets<1048576)return Math.round(octets/1024)+" Ko";
 return (octets/1048576).toFixed(1).replace(".",",")+" Mo";}
function estArchive(cle){
 return ARCHIVES.some(function(a){return a.cle===cle;});}
function classementArchive(t){
 var cle=calTournoiKey(t);
 var precedent=openTournoiKey,bucketPrecedent=bucketActuelKey;
 try{
  openTournoiKey=cle;chargerBucket(cle);
  var data=typeof classementFinalData==="function"
   ?classementFinalData():null;
  if(!data||!data.rows.length)return null;
  if(data.rows.some(function(r){return !r.team||
     r.etat!=="connu";}))return null;
  return data.rows.map(function(r){
   return r.place+". "+(r.team.plain||r.team)+
    (r.points!=null?" — "+r.points+" pts":"");});
 }catch(e){return null;}
 finally{
  openTournoiKey=precedent;
  if(bucketPrecedent)chargerBucket(bucketPrecedent);
  else chargerBucket(null);}}
function tournoisArchivables(){
 if(typeof CAL_TOURNOIS==="undefined")return[];
 if(typeof indAllocCache!=="undefined")indAllocCache=null;
 return CAL_TOURNOIS.filter(function(t){
  var cle=calTournoiKey(t);
  if(estArchive(cle)||cle===openTournoiKey)return false;
  if(t.date>=CAL_TODAY||tournoiAnnule(t))return false;
  var bucket=TOURNOIS_DATA[cle];
  if(!bucket||!(bucket.teams||[]).length)return false;
  if(typeof tournoiCloture!=="function"||!tournoiCloture(t))
   return false;
  var alloc=typeof allocPour==="function"?allocPour(t):null;
  /* Certain seulement : clôturé, classement final complet,
     indemnité reçue, rien à payer, ou Lésigny dans le salaire. */
  var paye=alloc&&(alloc.statut==="recu"&&alloc.reste<=0||
   alloc.statut==="rien"||alloc.salaire);
  return paye&&!!classementArchive(t);
 });}
function essentielTournoi(t){
 var cle=calTournoiKey(t);
 var bucket=TOURNOIS_DATA[cle]||{};
 var equipes=(bucket.teams||[]).map(function(eq){
  return fmtNom(eq.p1)+" / "+fmtNom(eq.p2);});
 var classement=classementArchive(t)||[];
 var alloc=typeof allocPour==="function"?allocPour(t):null;
 var fiche=typeof clubsIndemState!=="undefined"
  ?clubsIndemState.fiche:{};
 return{cle:cle,date:t.date,club:t.club,cat:t.cat,
  genre:t.genre||"",equipes:equipes,classement:classement,
  indemnite:alloc?alloc.montant:null,
  signature:typeof signatureFiche==="function"
   ?signatureFiche():((fiche.signatures||{})[cle]||""),
  signatureClub:(fiche.signaturesClub||{})[cle]||"",
  archiveLe:new Date().toISOString().slice(0,10)};}
function archiverTournoi(cle){
 var t=calTournoiByKey(cle);
 if(!t||estArchive(cle))return false;
 if(tournoisArchivables().indexOf(t)<0)return false;
 var avant=tailleSauvegarde();
 var essentiel=essentielTournoi(t);
 /* v133 : archiver coupe les anciens liens télé et joueurs
    de ce tournoi. Jetons locaux supprimés tout de suite,
    pages distantes supprimées si le réseau répond ; sinon
    Yann est prévenu, l'archive reste faite. */
 var coupures=[];
 if(window.PadelV87&&PadelV87.arreterDirect)
  coupures.push(PadelV87.arreterDirect(cle));
 if(window.PadelV99&&PadelV99.arreterTele)
  coupures.push(PadelV99.arreterTele(cle));
 if(coupures.length)Promise.all(coupures).then(function(res){
  if(res.indexOf(false)>=0&&typeof toast==="function")
   toast("Archive faite et liens coupés sur cet iPad, mais "+
    "une ancienne page télé ou joueurs n'a pas pu être "+
    "supprimée à distance (réseau) : elle restera figée "+
    "sur sa dernière version.",9000);});
 ARCHIVES.push(essentiel);
 /* Indemnité préservée dans Mes indemnités. La
    signature du club part dans l'archive ; celle du
    juge-arbitre est permanente, elle reste en place
    pour toutes les fiches suivantes. */
 if(essentiel.indemnite!=null&&essentiel.indemnite>0)
  indemnitesState.byKey[cle]={montant:essentiel.indemnite,
   statut:"recu"};
 else if(essentiel.indemnite===0)
  indemnitesState.byKey[cle]={montant:0,statut:"rien"};
 if(clubsIndemState.fiche.signaturesClub)
  delete clubsIndemState.fiche.signaturesClub[cle];
 if(typeof indAllocCache!=="undefined")indAllocCache=null;
 /* Réduction conséquente : le compartiment lourd part,
    l'essentiel vit dans l'archive consultable. */
 TOURNOIS_DATA[cle]={archive:true,teams:[]};
 saveState();
 var apres=tailleSauvegarde();
 if(typeof toast==="function")
  toast("Tournoi archivé en léger : sauvegarde "+
   fmtTaille(avant)+" → "+fmtTaille(apres)+
   ". L'essentiel reste consultable dans Réglages.",7000);
 injecterArchive();
 return true;}
function archiveHTML(){
 var taille=tailleSauvegarde();
 var pct=Math.min(100,Math.round(taille/5242880*100));
 var archivables=tournoisArchivables();
 var h="<div class='card v116-archive' id='v116Archive'>"+
  "<h3>Place et archives</h3>"+
  "<p class='mut small'>Place totale du logiciel sur cet iPad : <b>"+
  fmtTaille(taille)+"</b> (barre : repère de 5 Mo, "+
  "pas un quota promis par le navigateur)</p>"+
  "<div class='v116-jauge"+(pct>=90?" rouge":pct>=70?" orange":"")+
  "' role='img' aria-label='Place occupée "+
  fmtTaille(taille)+"'><span style='width:"+Math.max(2,pct)+"%'></span></div>"+
  (taille>=3670016?"<p class='mut small'><b>Place importante ("+
   fmtTaille(taille)+") :</b> pensez à archiver en léger les "+
   "tournois clôturés et payés, ou à exporter une sauvegarde.</p>":"")+
  "<p class='mut small'>Les tournois clôturés, fermés et payés "+
  "peuvent être réduits en archive légère : date, club, "+
  "catégorie, équipes, classement final, indemnité et "+
  "signatures. Rien n'est archivé tout seul : vous confirmez "+
  "chaque tournoi.</p>";
 if(archivables.length){
  h+="<p><b>Prêts à archiver ("+archivables.length+")</b></p>"+
   archivables.map(function(t){
    var cle=calTournoiKey(t);
    return "<div class='v116-archivable'><span>"+
     esc(t.cat+" "+(t.genre||"")+" — "+t.club+" — "+
      tdDateComplete(t))+"</span>"+
     "<button type='button' class='btn' data-v116-archiver='"+
     esc(cle)+"'>Archiver en léger</button></div>";}).join("");
 }else{
  h+="<p class='mut small'>Aucun tournoi prêt à archiver pour "+
   "le moment (clôturé, classement final complet et "+
   "indemnité reçue, rien à payer ou dans le salaire).</p>";}
 if(ARCHIVES.length){
  h+="<p style='margin-top:14px'><b>Archives ("+
   ARCHIVES.length+")</b></p>"+
   ARCHIVES.slice().reverse().map(function(a){
    return "<details class='fold v116-archive-item'><summary>"+
     esc(a.cat+" "+a.genre+" — "+a.club+" — "+a.date)+
     (a.indemnite!=null?" · "+fmtEuros(a.indemnite):"")+
     "</summary><div class='foldbody'>"+
     "<p class='mut small'>Archivé le "+esc(a.archiveLe)+
     " · "+a.equipes.length+" équipes</p>"+
     "<ol class='v116-classement'>"+
     a.classement.map(function(l){
      return "<li>"+esc(l.replace(/^\d+\.\s*/,""))+"</li>";
     }).join("")+"</ol>"+
     (a.signature?"<p class='mut small'>Signature du "+
      "juge-arbitre :</p><img alt='Signature du juge-arbitre' "+
      "style='max-width:260px;background:#fff;border:1px solid #d7e5ef;"+
      "border-radius:10px' src='"+esc(a.signature)+"'>":"")+
     (a.signatureClub?"<p class='mut small'>Signature du "+
      "club :</p><img alt='Signature du club' "+
      "style='max-width:260px;background:#fff;border:1px solid #d7e5ef;"+
      "border-radius:10px' src='"+esc(a.signatureClub)+"'>":"")+
     "</div></details>";}).join("");
 }
 return h+"</div>";}
function injecterArchive(){
 if(window.PADEL_JOUEUR||window.PADEL_TV_TELE)return;
 var zone=document.getElementById("sauvegardesZone");
 if(!zone||!zone.parentNode)return;
 var ancien=document.getElementById("v116Archive");
 if(ancien)ancien.remove();
 var tmp=document.createElement("div");
 tmp.innerHTML=archiveHTML();
 zone.parentNode.insertBefore(tmp.firstChild,zone.nextSibling);}
document.addEventListener("click",function(e){
 var btn=e.target.closest&&e.target.closest("[data-v116-archiver]");
 if(!btn)return;
 var cle=btn.getAttribute("data-v116-archiver");
 var t=calTournoiByKey(cle);
 if(!t)return;
 confirmerAction({
  titre:"Archiver ce tournoi en léger ?",
  texte:t.cat+" "+(t.genre||"")+" — "+t.club+" — "+
   tdDateComplete(t)+". Il est clôturé et payé. "+
   "L'essentiel sera gardé dans les archives de Réglages ; "+
   "le détail lourd (matchs, convocations, notes) partira "+
   "pour libérer de la place, et les anciens liens télé et "+
   "joueurs de ce tournoi seront coupés, et ses joueurs "+
   "sortiront de « Tous les joueurs » s'ils ne jouent pas "+
   "un autre tournoi gardé. Annuler en haut pourra défaire "+
   "l'archive, pas les liens coupés.",
  oui:"Oui, archiver en léger",non:"Non, garder le détail",
  danger:false,
  onOui:function(){archiverTournoi(cle);}});});
var _renderSauvegardes116=renderSauvegardes;
renderSauvegardes=function(){
 _renderSauvegardes116();
 injecterArchive();};
try{
 var brut=localStorage.getItem(SAVE_KEY);
 if(brut){
  var etat=JSON.parse(brut).state||{};
  if(Array.isArray(etat.archivesV116))ARCHIVES=etat.archivesV116;}
}catch(e){}
window.PadelV116={archives:function(){return ARCHIVES;},
 archivables:tournoisArchivables,archiver:archiverTournoi,
 tailleSauvegarde:tailleSauvegarde};
})();
