/* Padel+ JA — améliorations validées par Yann (19/12/2026), version 86 locale.
   Module ajouté APRÈS app.js : il ne réécrit aucun écran validé, il se
   branche sur les fonctions existantes (sauvegarde, Planning, Convocation,
   Réglages, suppression) et ajoute, en pliable discret :
   2. Historique du tournoi en bas du Planning (fermé par défaut), sauvé
      dans le compartiment du tournoi (localStorage + copie Supabase).
   3. Corbeille 30 jours (tournoi, équipe, équipes effacées) dans Réglages.
   4. Contrôle avant lancement : absent, déjà en match, format absent —
      signalé en toutes lettres, piste occupée toujours grisée.
   5. Santé du logiciel dans Réglages, en mots simples.
   7. Relance des non-confirmés seuls, visible depuis Convoquer.
   8. Page joueurs lecture seule (lien + QR) : ordre des matchs, jamais
      d'heure ni de piste promises. Lien « photo » honnête : aucune table
      publique Supabase n'existe pour les résultats en direct, le lien
      contient l'état au moment du partage, daté à la minute.
   9. Recherche globale discrète en haut du menu.
   Aucun envoi réel : les boutons préparent, Yann clique dans Mail. */
(function(){
"use strict";
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;")
 .replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function clone(x){return JSON.parse(JSON.stringify(x==null?null:x));}
function heureFr(ts){var d=new Date(ts);
 return d.getHours()+" h "+("0"+d.getMinutes()).slice(-2);}
function dateHeureFr(ts){var d=new Date(ts);
 return d.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",
  month:"long",year:"numeric"})+" à "+heureFr(ts);}
function sansAcc(s){return String(s||"").toLowerCase()
 .normalize("NFD").replace(/[\u0300-\u036f]/g,"");}

/* ================= 2. Historique du tournoi =================
   Une ligne par événement réel, détectée en comparant l'état des
   matchs et des convocations à chaque sauvegarde : score, correction
   (9-2 → 9-4), lancement, réinitialisation, présence, confirmation,
   envoi confirmé. Sauvé dans le compartiment du tournoi, donc dans
   la sauvegarde iPad et dans la copie Supabase, comme les scores. */
var HISTO=[];            /* lignes du tournoi ouvert */
var HISTO_CLE=null;      /* tournoi propriétaire de HISTO */
var HISTO_BASE=null;     /* photo de référence pour comparer */
var histoOuvert=false,publicOuvert=false;

function photoMatchs(){
 if(!openTournoiKey||!TEAMS.length||typeof planBuild!=="function")
  return null;
 var data;
 try{data=planBuild();}catch(e){return null;}
 var matchs={};
 data.matchs.forEach(function(m){
  matchs[m.key]={label:m.label,
   a:m.a?m.a.plain:(m.aLab||""),b:m.b?m.b.plain:(m.bLab||""),
   etat:m.etat||"",score:typeof scoreAffiche==="function"
    ?scoreAffiche(m):(m.score||""),wo:!!m.wo,
   egalite:!!m.egalite,
   abandon:!!m.abandon,disqualifie:!!m.disqualifie,
   piste:m.pisteReelle||null,
   format:m.format||""};});
 return{cle:openTournoiKey,matchs:matchs,
  envois:clone(CONV_STATE.envois||{}),
  confirmations:clone(CONV_STATE.confirmations||{}),
  presences:clone(CONV_STATE.presences||{})};}
function scoreTxt(m){
 if(m.egalite)return "ÉGAL";
 if(m.wo)return "WO";
 return (typeof scoreAffiche==="function"
  ?scoreAffiche(m):(m.score||""))+(m.disqualifie
  ?" (disqualification)":m.abandon?" (abandon)":"");}
function ajouterLignes(lignes){
 var maintenant=Date.now();
 lignes.forEach(function(texte){
  var derniere=HISTO[HISTO.length-1];
  if(derniere&&derniere.texte===texte&&
     maintenant-derniere.at<3000)return;
  HISTO.push({at:maintenant,texte:texte});});
 if(HISTO.length>600)HISTO=HISTO.slice(-600);}
function comparerHistorique(){
 var photo=photoMatchs();
 if(!photo){HISTO_BASE=null;return;}
 if(!HISTO_BASE||HISTO_BASE.cle!==photo.cle){
  HISTO_BASE=photo;return;}
 var avant=HISTO_BASE,lignes=[];
 Object.keys(photo.matchs).forEach(function(k){
  var m=photo.matchs[k],a=avant.matchs[k];
  if(!a)return;
  var qui=m.a+" contre "+m.b;
  if(a.etat!=="encours"&&m.etat==="encours")
   lignes.push("Lancement · "+m.label+" · "+qui+
    (m.piste?" · piste "+m.piste:"")+
    (m.format?" · format "+m.format:""));
  else if(a.etat!=="termine"&&m.etat==="termine")
   lignes.push(m.label+" · "+qui+" · "+scoreTxt(m));
  else if(a.etat==="termine"&&m.etat==="termine"&&
          (a.score!==m.score||a.wo!==m.wo||
           a.egalite!==m.egalite||
           a.abandon!==m.abandon||
           a.disqualifie!==m.disqualifie))
   lignes.push("Correction · "+m.label+" · "+qui+" · "+
    scoreTxt(a)+" → "+scoreTxt(m));
  else if((a.etat==="termine"||a.etat==="encours")&&
          m.etat!=="termine"&&m.etat!=="encours")
   lignes.push("Réinitialisation · "+m.label+" · "+qui);});
 function nouveautes(champ){
  return Object.keys(photo[champ]).filter(function(cle){
   return photo[champ][cle]&&!avant[champ][cle];});}
 function nomCle(cle){
  var p=String(cle).split("-"),t=T(+p[0]);
  return t?fmtNom(+p[1]?t.p2:t.p1):cle;}
 var envois=nouveautes("envois");
 if(envois.length>3)
  lignes.push("Convocations envoyées · "+envois.length+" joueurs");
 else envois.forEach(function(cle){
  lignes.push("Convocation envoyée · "+nomCle(cle));});
 nouveautes("confirmations").forEach(function(cle){
  lignes.push("Confirmation reçue · "+nomCle(cle)+
   " · enveloppe bleue");});
 nouveautes("presences").forEach(function(cle){
  lignes.push("Présence · "+nomCle(cle)+" · point vert");});
 if(lignes.length)ajouterLignes(lignes);
 HISTO_BASE=photo;}
function historiqueHTML(){
 var lignes=HISTO.slice().reverse().map(function(l){
  return "<div class='v86-histo-ligne'><span class='v86-histo-heure'>"+
   heureFr(l.at)+"</span><span>"+esc(l.texte)+"</span></div>";}).join("");
 return "<details class='fold v86-fold' id='v86HistoFold'"+
  (histoOuvert?" open":"")+"><summary>Historique du tournoi"+
  (HISTO.length?" ("+HISTO.length+")":"")+"</summary>"+
  "<div class='foldbody'>"+
  (lignes||"<p class='mut'>Rien pour le moment : les scores, "+
   "corrections, lancements, présences et envois confirmés "+
   "s'écriront ici, avec l'heure.</p>")+
  "</div></details>";}
function majHistoriqueUI(){
 var fold=document.getElementById("v86HistoFold");
 if(!fold)return;
 var ouvert=fold.open;
 var tmp=document.createElement("div");
 tmp.innerHTML=historiqueHTML();
 var nouveau=tmp.firstChild;
 nouveau.open=ouvert;
 fold.replaceWith(nouveau);
 brancherPlis();}

/* ================= 3. Corbeille 30 jours =================
   Tournoi supprimé, équipe supprimée, équipes effacées : gardés
   30 jours dans la sauvegarde (donc aussi dans la copie Supabase),
   restaurables, suppression définitive possible. Rien n'est
   restauré en silence dans les scores : une équipe restaurée
   revient « en attente », à replacer par Yann. */
var CORBEILLE=[];
var TRENTE_JOURS=30*24*3600*1000;
function effacerTournoiDefinitivement(e){
 /* Purge réelle : compartiment, fiche, indemnité et création
    quittent la sauvegarde (et donc la copie Supabase), pas
    seulement l'entrée de corbeille. Seulement si le tournoi
    est toujours marqué supprimé. */
 if(!e||e.type!=="tournoi")return;
 if(!(tournoiDetails.supprimes&&
      tournoiDetails.supprimes[e.cle]))return;
 /* v133 : suppression définitive = liens télé et joueurs
    coupés aussi, comme à l'archivage. */
 if(window.PadelV87&&PadelV87.arreterDirect)
  PadelV87.arreterDirect(e.cle);
 if(window.PadelV99&&PadelV99.arreterTele)
  PadelV99.arreterTele(e.cle);
 delete TOURNOIS_DATA[e.cle];
 if(tournoiDetails.byId)delete tournoiDetails.byId[e.cle];
 if(indemnitesState.byKey)
  delete indemnitesState.byKey[e.cle];
 CREATED_TOURNOIS=CREATED_TOURNOIS.filter(function(t){
  return calTournoiKey(t)!==e.cle;});
 indAllocCache=null;}
function purgerCorbeille(){
 var avant=CORBEILLE.length,limite=Date.now()-TRENTE_JOURS;
 CORBEILLE.filter(function(e){return e.at<=limite;})
  .forEach(effacerTournoiDefinitivement);
 CORBEILLE=CORBEILLE.filter(function(e){return e.at>limite;});
 return CORBEILLE.length!==avant;}
function mettreCorbeille(entree){
 entree.id="c"+Date.now()+"-"+Math.random().toString(36).slice(2,7);
 entree.at=Date.now();
 CORBEILLE.push(entree);purgerCorbeille();}
function corbeilleHTML(){
 purgerCorbeille();
 var lignes=CORBEILLE.slice().reverse().map(function(e){
  var reste=Math.max(0,Math.ceil(
   (e.at+TRENTE_JOURS-Date.now())/86400000));
  return "<div class='v86-corbeille-ligne'><div>"+
   "<b>"+esc(e.libelle)+"</b>"+
   "<p class='mut small'>Supprimé le "+dateHeureFr(e.at)+
   " · récupérable encore "+reste+" jour"+(reste>1?"s":"")+
   "</p></div><div class='v86-corbeille-btns'>"+
   "<button type='button' class='actbtn' data-v86-restaurer='"+
   e.id+"'>Restaurer</button>"+
   "<button type='button' class='actbtn v86-danger' "+
   "data-v86-jeter='"+e.id+"'>Supprimer définitivement</button>"+
   "</div></div>";}).join("");
 return "<details class='fold v86-fold' id='v86CorbeilleFold'>"+
  "<summary>Corbeille — récupérable 30 jours"+
  (CORBEILLE.length?" ("+CORBEILLE.length+")":"")+"</summary>"+
  "<div class='foldbody'>"+
  (lignes||"<p class='mut'>La corbeille est vide. Un tournoi ou "+
   "une équipe supprimé y restera 30 jours, le temps de le "+
   "récupérer.</p>")+"</div></details>";}
function restaurerCorbeille(id){
 var e=CORBEILLE.filter(function(x){return x.id===id;})[0];
 if(!e)return false;
 if(e.type==="tournoi"){
  if(tournoiDetails.supprimes)
   delete tournoiDetails.supprimes[e.cle];
  if(e.bucket)TOURNOIS_DATA[e.cle]=clone(e.bucket);
  if(e.detail)tournoiDetails.byId[e.cle]=clone(e.detail);
  if(e.indemnite)indemnitesState.byKey[e.cle]=clone(e.indemnite);
  if(e.cree&&!CREATED_TOURNOIS.some(function(t){
      return calTournoiKey(t)===e.cle;}))
   CREATED_TOURNOIS.push(clone(e.cree));
  rebuildTournois();
  indAllocCache=null;
  renderCalendar();renderMesTournois();renderOpenTournoi();
  if(typeof renderIndemnites==="function")renderIndemnites();
  if(typeof renderMesClubs==="function")renderMesClubs();
 }else if(e.type==="equipe"||e.type==="equipes"){
  var equipes=e.type==="equipe"?[e.equipe]:e.equipes;
  var cible=null;
  if(openTournoiKey===e.cleTournoi)cible=EQ_STATE;
  else{
   if(!TOURNOIS_DATA[e.cleTournoi])
    TOURNOIS_DATA[e.cleTournoi]=tournoiDataVide(
     calTournoiByKey(e.cleTournoi));
   cible=TOURNOIS_DATA[e.cleTournoi].eq;}
  if(!Array.isArray(cible.extra))cible.extra=[];
  equipes.forEach(function(eq){cible.extra.push(clone(eq));});
  if(openTournoiKey===e.cleTournoi&&
     typeof eqApresChangement==="function")eqApresChangement();
 }
 CORBEILLE=CORBEILLE.filter(function(x){return x.id!==id;});
 saveState();
 renderSauvegardes();
 toast("Restauré depuis la corbeille : "+e.libelle+
  (e.type==="tournoi"?". Il est revenu dans le Calendrier.":
   ". Équipe revenue « en attente » dans son tournoi, à replacer."),
  6400);
 return true;}
function jeterCorbeille(id){
 var e=CORBEILLE.filter(function(x){return x.id===id;})[0];
 if(!e)return;
 confirmerAction({
  titre:"Supprimer définitivement ?",
  texte:e.libelle+" quittera la corbeille pour de bon. "+
   "Après cela, plus aucune récupération possible.",
  oui:"Oui, supprimer définitivement",non:"Non, garder",
  onOui:function(){
   effacerTournoiDefinitivement(e);
   CORBEILLE=CORBEILLE.filter(function(x){return x.id!==id;});
   saveState();renderSauvegardes();
   toast("Supprimé définitivement : "+e.libelle);}});}

/* Captures avant suppression, sans changer les confirmations
   existantes : on photographie, la suppression suit son cours,
   puis l'entrée part en corbeille et tout est sauvegardé. */
var suppressionEquipeEnCours=null;
var _confirmerAction=confirmerAction;
confirmerAction=function(o){
 if(suppressionEquipeEnCours&&o&&typeof o.onOui==="function"){
  var entree=suppressionEquipeEnCours;
  suppressionEquipeEnCours=null;
  var onOui=o.onOui;
  o=Object.assign({},o,{onOui:function(){
   onOui();
   mettreCorbeille(entree);
   saveState();
   toast("Gardé 30 jours dans la corbeille (Réglages) : "+
    entree.libelle,5600);}});
 }
 return _confirmerAction(o);};
var _supprimerTournoiTotal=supprimerTournoiTotal;
supprimerTournoiTotal=function(key){
 var t=calTournoiByKey(key);
 var entree=t?{type:"tournoi",cle:key,
  libelle:"Tournoi "+tournoiNom(t)+", "+
   tdDateComplete(t).toLowerCase(),
  bucket:clone(TOURNOIS_DATA[key]||null),
  detail:clone(tournoiDetails.byId[key]||null),
  indemnite:clone(indemnitesState.byKey[key]||null),
  cree:clone(CREATED_TOURNOIS.filter(function(x){
   return calTournoiKey(x)===key;})[0]||null)}:null;
 var fait=_supprimerTournoiTotal(key);
 if(fait&&entree){mettreCorbeille(entree);saveState();
  toast("Gardé 30 jours dans la corbeille (Réglages) : "+
   entree.libelle,5600);}
 return fait;};
var _supprimerEquipeLP=supprimerEquipeLP;
supprimerEquipeLP=function(id){
 var t=T(id);
 if(t&&t.p1)suppressionEquipeEnCours={type:"equipe",
  cleTournoi:openTournoiKey,
  libelle:"Équipe "+teamPlain(id),
  equipe:{p1:t.p1,p2:t.p2,r1:t.r1,r2:t.r2,
   lic1:t.lic1||"",lic2:t.lic2||"",tel:t.tel||"",
   tel2:t.tel2||"",email1:t.email1||"",email2:t.email2||"",
   club1:t.club1||"",club2:t.club2||""}};
 return _supprimerEquipeLP(id);};
var _supprimerEquipeAttenteLP=supprimerEquipeAttenteLP;
supprimerEquipeAttenteLP=function(i){
 var x=EQ_STATE.extra[i];
 if(x)suppressionEquipeEnCours={type:"equipe",
  cleTournoi:openTournoiKey,
  libelle:"Équipe en attente "+fmtNom(x.p1)+" / "+fmtNom(x.p2),
  equipe:clone(x)};
 return _supprimerEquipeAttenteLP(i);};
document.addEventListener("click",function(e){
 if(!e.target.closest||!e.target.closest("[data-eq-effacer]"))return;
 if(!TEAMS.length&&!EQ_STATE.extra.length)return;
 var entree={type:"equipes",cleTournoi:openTournoiKey,
  libelle:"Toutes les équipes effacées ("+
   (TEAMS.length+EQ_STATE.extra.length)+" équipes)",
  equipes:TEAMS.map(function(t){
   return{p1:t.p1,p2:t.p2,r1:t.r1,r2:t.r2,
    lic1:t.lic1||"",lic2:t.lic2||"",tel:t.tel||"",
    tel2:t.tel2||"",email1:t.email1||"",email2:t.email2||"",
    club1:t.club1||"",club2:t.club2||""};})
   .concat(clone(EQ_STATE.extra))};
 setTimeout(function(){
  if(!TEAMS.length){mettreCorbeille(entree);saveState();
   toast("Gardé 30 jours dans la corbeille (Réglages) : "+
    entree.libelle,5600);}},60);
},true);

/* ================= 4. Contrôle avant lancement =================
   Aucun avertissement de présence (demande Yann 20/12) :
   ni « ils sont tous là », ni « pas encore pointé présent ».
   Les ronds verts suffisent, c'est lui qui décide. Seuls les
   blocages réels sont signalés : équipe déjà en match sur une
   autre piste, format absent. La piste occupée reste grisée
   et impossible à choisir, comme avant. Sans blocage réel,
   aucun message du tout. */
function controleLancement(teamIds,idents,excludeKey,format){
 var alertes=[];
 var deja=(idents&&idents.length&&
   typeof planJoueDeja==="function")
  ?planJoueDeja(idents,excludeKey):null;
 if(deja)alertes.push({niveau:"bloquant",
  texte:deja.equipe.plain+" joue déjà « "+deja.match.label+
   " » sur une autre piste : ce match ne peut pas partir "+
   "avant la fin de l'autre."});
 if(format!=null&&format!==""&&
    !(typeof matchFormatValide==="function"&&
      matchFormatValide(format))&&format!=="S6")
  alertes.push({niveau:"attention",
   texte:"Aucun format de match choisi : choisissez-en un "+
    "ci-dessous avant de lancer."});
 return alertes;}
var controlesFermes={};
function controleSignature(cle,alertes){
 return cle+"|"+alertes.map(function(a){return a.texte;}).join("|");}
function controleHTML(alertes){
 if(!alertes.length)return "";
 return "<div class='v86-controle' role='alert'>"+
  "<button type='button' class='v86-controle-fermer'"+
  " data-v86-controle-fermer aria-label='Fermer cette alerte'>×</button>"+
  "<b>Avant de lancer, vérifiez :</b><ul>"+
  alertes.map(function(a){
   return "<li>"+esc(a.texte)+"</li>";}).join("")+
  "</ul></div>";}
function injecterControle(conteneur,alertes,cle){
 if(!conteneur)return;
 var ancien=conteneur.querySelector(".v86-controle");
 if(ancien)ancien.remove();
 var signature=controleSignature(cle||"",alertes);
 if(alertes.length&&controlesFermes[signature])return;
 if(!alertes.length)return;
 var tmp=document.createElement("div");
 tmp.innerHTML=controleHTML(alertes);
 var noeud=tmp.firstChild;
 if(noeud&&alertes.length)noeud.setAttribute(
  "data-v86-controle-signature",signature);
 conteneur.insertBefore(noeud,conteneur.children[1]||null);}
document.addEventListener("click",function(e){
 var btn=e.target.closest&&
  e.target.closest("[data-v86-controle-fermer]");
 if(!btn)return;
 var alerte=btn.closest(".v86-controle");
 if(!alerte)return;
 /* Croix : ferme seulement l'alerte jaune. Le panneau
    Format/Piste reste ouvert, rien n'est lancé ni changé. */
 var signature=alerte.getAttribute("data-v86-controle-signature");
 if(signature)controlesFermes[signature]=true;
 alerte.remove();});

/* Planning : dans la fenêtre de lancement existante. */
var _planRenderLancement=planRenderLancement;
planRenderLancement=function(){
 _planRenderLancement();
 var ov=document.getElementById("planOverlay");
 if(!ov||ov.hidden||!planLaunchKey)return;
 var m=planBuild().byKey[planLaunchKey];
 if(!m)return;
 injecterControle(ov.querySelector(".bm-panel"),
  controleLancement(
   [m.a&&m.a.teamId,m.b&&m.b.teamId],
   [m.a,m.b].filter(Boolean).map(function(e){return e.ident;}),
   m.key,planLaunchFormat||m.format),"planning-"+m.key);};
/* Tableau final : dans la fenêtre piste existante. */
var _bmRender=bmRender;
bmRender=function(){
 _bmRender();
 if(!bmOpen||bmOpen.mode!=="piste")return;
 var r=bmResolved(bmOpen.id).r;
 var body=document.getElementById("bmBody");
 if(!r||!body||r.etat!=="pret")return;
 injecterControle(body,
  controleLancement(
   [r.a&&r.a.teamId,r.b&&r.b.teamId],
   [r.a,r.b].filter(Boolean).map(function(eq){
    return eq.teamId?"t"+eq.teamId:eq.key;}),
   "tab-"+bmOpen.id,bmOpen.format),"tableau-"+bmOpen.id);};
/* Poules : dans le panneau de lancement déplié de la carte. */
function controlePoulesUI(){
 if(!poolLancerOpen)return;
 var zone=document.querySelector(
  "[data-pm-format][data-match]");
 if(!zone)return;
 var panneau=zone.closest(".pm-changezone");
 if(!panneau||panneau.querySelector(".v86-controle"))return;
 var lettre=poolLancerOpen.split("-")[0];
 var id=poolLancerOpen.slice(lettre.length+1);
 var ctx=poolCtx();
 var s=resolvePool(lettre,ctx.pools,ctx.state).filter(
  function(x){return x.id===id;})[0];
 if(!s)return;
 injecterControle(panneau,
  controleLancement([s.a,s.b],["t"+s.a,"t"+s.b],
   (poolPhaseVue===2?"poule2-":"poule-")+lettre+"-"+id,
   typeof poolLancerFormat!=="undefined"
    ?poolLancerFormat:null),
  "poules-"+poolLancerOpen);}

/* ================= 7. Relance des non-confirmés seuls =================
   Uniquement les joueurs convoqués sans enveloppe bleue (ni
   confirmés, ni présents) : convSansReponse existant. Le bouton
   est visible dès Convoquer, il ouvre la relance existante :
   même présentation, Cci, badge honnête « Brouillon ouvert »
   puis confirmation de Yann. Aucun envoi réel ici. */
function relanceCles(){
 return typeof convSansReponse==="function"
  ?convSansReponse():[];}
function injecterRelance(){
 var zone=document.getElementById("convZone");
 if(!zone||typeof CONV_STATE==="undefined")return;
 if(CONV_STATE.mode!=="convoquer"||!TEAMS.length)return;
 if(zone.querySelector("#v86RelanceBar"))return;
 var n=relanceCles().length;
 var bar=document.createElement("div");
 bar.id="v86RelanceBar";bar.className="v86-relancebar";
 bar.innerHTML=n
  ?"<span><b>"+n+" joueur"+(n>1?"s":"")+"</b> convoqué"+
   (n>1?"s":"")+" sans enveloppe bleue (pas encore confirmé"+
   (n>1?"s":"")+").</span>"+
   "<button type='button' class='btn' data-v86-relance>"+
   "Relancer les non-confirmés ("+n+")</button>"
  :"<span>Aucun non-confirmé à relancer : soit tout le monde "+
   "a confirmé (enveloppe bleue), soit les convocations ne "+
   "sont pas encore envoyées.</span>";
 var modes=zone.querySelector(".convmodes");
 if(modes)modes.after(bar);else zone.prepend(bar);}
var _renderConvocation=renderConvocation;
renderConvocation=function(){
 _renderConvocation();injecterRelance();};

/* ================= 8. Page joueurs lecture seule =================
   Ordre des matchs, poules et résultats. Jamais d'heure de match,
   jamais de piste promise. Le lien est une photo datée de l'état
   au moment du partage (aucune table publique Supabase pour les
   résultats) : Yann régénère le lien ou le QR quand il veut une
   version plus récente. Aucune coordonnée, aucun paiement. */
function donneesPubliques(){
 var t=openTournoiKey?calTournoiByKey(openTournoiKey):null;
 if(!t||!TEAMS.length)return null;
 var data=planBuild();
 var ordre=data.matchs
  .filter(function(m){return m.etat!=="termine";})
  .sort(function(x,y){return (x.rot-y.rot)||(x.piste-y.piste);})
  .map(function(m){
   return[m.label,m.a?m.a.plain:(m.aLab||"Équipe pas encore connue"),
    m.b?m.b.plain:(m.bLab||"Équipe pas encore connue"),
    m.etat==="encours"?"En cours":"Pas encore lancé"];});
 var resultats=data.matchs
  .filter(function(m){return m.etat==="termine";})
  .map(function(m){
   return[m.label,m.a?m.a.plain:"",m.b?m.b.plain:"",
    scoreTxt(m)];});
 var poules=[];
 if(!(BRACKET_STATE.format&&BRACKET_STATE.format.direct)){
  /* v116 : page joueurs basculée en phase finale dès qu'elle
     est constituée, comme la télé. */
  var phase2=typeof poulesPuisPoules==="function"&&
   poulesPuisPoules()&&typeof POOL2_FAITE!=="undefined"&&POOL2_FAITE;
  var poolsPub=phase2?POOLS2:POOLS;
  var statePub=phase2?POOL2_STATE:POOL_STATE;
  poolLettres(poolsPub).forEach(function(l){
   var lignesPub=poolStandings(l,poolsPub,statePub);
   poules.push([(phase2?"Phase finale · ":"")+l,
    lignesPub.map(function(s,i){
     return[i+1,teamPlain(s.id),s.pts,
      typeof libelleDestination==="function"
       ?libelleDestination(l,phase2?2:1,i,lignesPub):""];})]);});}
 return{titre:t.cat+(genreLabel(t)?" "+genreLabel(t):"")+
   " — "+t.club,club:t.club,date:tdDateComplete(t),
  maj:heureFr(Date.now()),ordre:ordre,resultats:resultats,
  poules:poules};}
function donneesSnapshot(){
 var d=donneesPubliques();
 if(!d)return null;
 /* Photo seulement : jamais la clé du tournoi ni les matchs
    proposables (internes du direct), lien plus court. */
 delete d.tournoiKey;delete d.proposables;
 return d;}
function lienPublic(){
 var d=donneesSnapshot();
 if(!d)return "";
 var brut=JSON.stringify(d);
 var b64=btoa(unescape(encodeURIComponent(brut)))
  .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
 return location.origin+location.pathname+"?public=1&d=p"+b64;}
/* Lien compressé : assez court pour un QR lisible, noms en entier.
   Repli honnête sur le lien simple si l'appareil ne compresse pas. */
function lienPublicAsync(){
 var d=donneesSnapshot();
 if(!d)return Promise.resolve("");
 if(typeof CompressionStream==="undefined")
  return Promise.resolve(lienPublic());
 var flux=new Blob([JSON.stringify(d)]).stream()
  .pipeThrough(new CompressionStream("gzip"));
 return new Response(flux).arrayBuffer().then(function(buf){
  var octets=new Uint8Array(buf),bin="";
  for(var i=0;i<octets.length;i+=8192)
   bin+=String.fromCharCode.apply(null,
    octets.subarray(i,i+8192));
  return location.origin+location.pathname+"?public=1&d=g"+
   btoa(bin).replace(/\+/g,"-").replace(/\//g,"_")
    .replace(/=+$/,"");
 }).catch(function(){return lienPublic();});}
function publicHTML(){
 return "<details class='fold v86-fold' id='v86PublicFold'"+
  (publicOuvert?" open":"")+"><summary>Page joueurs — lien "+
  "et QR (lecture seule)</summary><div class='foldbody'>"+
  "<p class='mut'>Les joueurs voient l'ordre des matchs, les "+
  "poules et les résultats. <b>Jamais d'heure de match, jamais "+
  "de piste promise.</b> Le lien est une photo datée du tournoi "+
  "au moment du partage : régénérez-le pour une version plus "+
  "récente. Aucune coordonnée, aucun paiement sur cette page.</p>"+
  "<div class='v86-btnrow'>"+
  "<button type='button' class='btn' data-v86-public-copier>"+
  "Copier le lien joueurs</button>"+
  "<button type='button' class='btn ghost' data-v86-public-qr>"+
  "Afficher le QR</button>"+
  "<button type='button' class='btn ghost' "+
  "data-v86-public-apercu>Ouvrir l'aperçu</button></div>"+
  "<div id='v86PublicZone'></div></div></details>";}
function afficherPagePublique(){
 var q=new URLSearchParams(location.search);
 if(q.get("public")!=="1"||!q.get("d"))return false;
 var brut=q.get("d"),d=null;
 try{
  var b64=brut.slice(1).replace(/-/g,"+").replace(/_/g,"/");
  if(brut.charAt(0)==="g"){
   if(typeof DecompressionStream==="undefined")return false;
   var bin=atob(b64),octets=new Uint8Array(bin.length);
   for(var i=0;i<bin.length;i++)octets[i]=bin.charCodeAt(i);
   new Response(new Blob([octets]).stream()
    .pipeThrough(new DecompressionStream("gzip"))).text()
    .then(function(texte){
     try{afficherDonneesPubliques(JSON.parse(texte));}
     catch(e){}});
   return true;}
  d=JSON.parse(decodeURIComponent(escape(atob(
   brut.charAt(0)==="p"?b64:brut.replace(/-/g,"+")
    .replace(/_/g,"/")))));
 }catch(e){return false;}
 return afficherDonneesPubliques(d);}
function afficherDonneesPubliques(d){
 if(!d||typeof d!=="object")return false;
 ["ordre","resultats","poules"].forEach(function(k){
  if(!Array.isArray(d[k]))d[k]=[];});
 d.ordre=d.ordre.filter(Array.isArray);
 d.resultats=d.resultats.filter(Array.isArray);
 d.poules=d.poules.filter(function(p){
  return Array.isArray(p)&&Array.isArray(p[1]);});
 function ligneMatch(m,i,avecScore){
  return "<div class='v86-public-match'>"+
   (i!=null?"<span class='v86-public-num'>"+(i+1)+"</span>":"")+
   "<div><b>"+esc(m[0])+"</b>"+
   (avecScore?" · <b>"+esc(m[3])+"</b>":
    " · "+esc(m[3]))+
   "<p>"+esc(m[1])+" contre "+esc(m[2])+"</p></div></div>";}
 var zone=document.createElement("div");
 zone.id="pagePubliqueJoueurs";
 zone.setAttribute("style","position:fixed;inset:0;z-index:9999;"+
  "overflow:auto;background:#dfe9f2;font-family:Barlow,Arial,"+
  "sans-serif;color:#0a2238");
 zone.innerHTML=
  "<div style='max-width:640px;margin:20px auto;padding:0 14px 40px'>"+
  "<div style='background:#0a2540;color:#fff;border-radius:18px;"+
  "padding:22px'><p style='letter-spacing:3px;font-weight:800;"+
  "font-size:12px;color:#7ef0d4;margin:0'>● PAGE JOUEURS — "+
  "LECTURE SEULE</p><h1 style='margin:8px 0 4px;font-size:30px;color:#fff'>"+
  esc(d.titre)+"</h1><p style='margin:0'>"+esc(d.date)+
  " · photo du tournoi à "+esc(d.maj)+"</p></div>"+
  "<div class='v86-public-card'><h2>Ordre des matchs</h2>"+
  "<p class='v86-public-note'>L'ordre des matchs peut changer "+
  "pour respecter la priorité de qualification : un match qui "+
  "qualifie passe avant les autres (par exemple le match 5 "+
  "avant le match 6). Aucune heure ni piste n'est promise : "+
  "restez à proximité et écoutez les appels du juge-arbitre.</p>"+
  (d.ordre.length?d.ordre.map(function(m,i){
    return ligneMatch(m,i,false);}).join("")
   :"<p>Tous les matchs sont terminés.</p>")+"</div>"+
  (d.poules.length?"<div class='v86-public-card'><h2>Poules</h2>"+
   d.poules.map(function(p){
    return "<h3>Poule "+esc(p[0])+"</h3>"+
     p[1].map(function(s){
      return "<div class='v86-public-ligne'><span>"+esc(s[0])+
       ". "+esc(s[1])+(s[3]?"<br><small>"+esc(s[3])+"</small>":"")+
       "</span><b>"+esc(s[2])+" pts</b></div>";
     }).join("");}).join("")+"</div>":"")+
  "<div class='v86-public-card'><h2>Résultats</h2>"+
  (d.resultats.length?d.resultats.map(function(m){
    return ligneMatch(m,null,true);}).join("")
   :"<p>Aucun match terminé pour le moment.</p>")+"</div>"+
  "<p style='color:#44637c;font-size:14px'>Page en lecture "+
  "seule, partagée par le juge-arbitre. Pour une version plus "+
  "récente, rouvrez le dernier lien ou QR partagé.</p></div>";
 document.body.appendChild(zone);
 return true;}

/* ================= 5. Santé du logiciel =================
   En mots simples, en haut des Réglages : version, sauvegarde
   iPad, copie Supabase, place restante, hors-ligne, confirmations
   en attente, et le contrôle de départ du prochain tournoi. */
function confirmationsEnAttente(){
 var total=0;
 Object.keys(TOURNOIS_DATA).forEach(function(k){
  var conv=TOURNOIS_DATA[k]&&TOURNOIS_DATA[k].conv;
  if(!conv)return;
  Object.keys(conv.envois||{}).forEach(function(cle){
   if(conv.envois[cle]&&
      !(typeof convConfirmationAffichee==="function"&&
        convConfirmationAffichee(cle,conv))&&
      !(conv.presences||{})[cle])total++;});});
 return total;}
function controleDepart(){
 var prochains=CAL_TOURNOIS.filter(function(t){
  return t.date>=CAL_TODAY&&!tournoiAnnule(t);})
  .sort(function(a,b){return a.date<b.date?-1:1;});
 var t=prochains[0];
 if(!t)return null;
 var bucket=TOURNOIS_DATA[calTournoiKey(t)]||{};
 var equipes=Array.isArray(bucket.teams)?bucket.teams.length:0;
 var joueurs=equipes*2;
 var conv=bucket.conv||{};
 var envois=Object.keys(conv.envois||{}).filter(
  function(c){return conv.envois[c];}).length;
 var conf=Object.keys(conv.confirmations||{}).filter(
  function(c){return typeof convConfirmationAffichee===
   "function"&&convConfirmationAffichee(c,conv);}).length;
 var points=[
  {ok:equipes>0,texte:equipes>0
   ?equipes+" équipes constituées"
   :"Équipes pas encore constituées"},
  {ok:joueurs>0&&envois>=joueurs,texte:joueurs
   ?"Convocations envoyées : "+envois+" / "+joueurs
   :"Convocations : en attente des équipes"},
  {ok:joueurs>0&&conf>=joueurs,texte:joueurs
   ?"Confirmations reçues : "+conf+" / "+joueurs
   :"Confirmations : en attente des convocations"},
  {ok:true,texte:pistesTournoi(t)+" piste"+
   (pistesTournoi(t)>1?"s":"")+" prévues à "+t.club}];
 return{tournoi:t,points:points,
  pret:points.slice(0,2).every(function(p){return p.ok;})};}
function santeHTML(){
 var v=window.PADEL_VERSION||{};
 var sauvegardeIpad=null;
 try{
  var brut=localStorage.getItem(SAVE_KEY);
  if(brut)sauvegardeIpad=JSON.parse(brut).savedAt;
 }catch(e){}
 var st=window.PadelPlusSupabase
  ?PadelPlusSupabase.statut():null;
 var supaTxt=!st||!st.branche?"Non branchée"
  :st.conflit?"Copie d'un autre appareil : choix à faire ci-dessous"
  :!st.connecte?"Pas encore connectée : la copie ne part pas"
  :st.retard?"En retard, elle repartira toute seule"
  :st.enAttente?"Copie en attente d'envoi…"
  :st.dernierEnvoiOk?"À jour, dernière copie le "+
    dateHeureFr(st.dernierEnvoiOk)
  :"Connectée, la copie partira à la prochaine action";
 var horsLigne=!!(navigator.serviceWorker&&
  navigator.serviceWorker.controller);
 var attente=confirmationsEnAttente();
 var depart=controleDepart();
 function ligne(ok,titre,texte){
  return "<div class='v86-sante-ligne'><span class='v86-pastille "+
   (ok?"ok":"attention")+"' aria-hidden='true'>"+
   (ok?"✓":"!")+"</span><div><b>"+titre+"</b>"+
   "<p class='mut small'>"+texte+"</p></div></div>";}
 return "<div class='card v86-sante' id='v86Sante'>"+
  "<h3>Santé du logiciel</h3>"+
  ligne(true,"Version "+(v.numero||"?"),
   (v.date||"")+(v.heure?" · "+v.heure:""))+
  ligne(!!sauvegardeIpad&&!saveFailed,
   "Sauvegarde sur cet iPad",
   saveFailed?"Impossible pour le moment : vérifiez la place "+
    "disponible ou la navigation privée."
   :sauvegardeIpad?"Dernière sauvegarde le "+
     dateHeureFr(sauvegardeIpad)+
     ". Chaque action est sauvegardée à la seconde."
   :"Aucune sauvegarde lue pour le moment.")+
  ligne(!!(st&&st.connecte&&!st.retard&&!st.conflit),
   "Copie Supabase",supaTxt)+
  ligne(true,"Place restante sur l'appareil",
   "<span id='v86Place'>Mesure en cours…</span>")+
  ligne(horsLigne,"Hors-ligne",
   horsLigne?"Prêt : le logiciel et les données s'ouvrent "+
    "sans réseau."
   :"Pas encore prêt : ouvrez le logiciel une fois avec du "+
    "réseau, il se préparera tout seul.")+
  ligne(attente===0,"Confirmations en attente",
   attente===0?"Aucune : tout le monde a confirmé, ou rien "+
    "n'est encore envoyé."
   :attente+" joueur"+(attente>1?"s":"")+" convoqué"+
    (attente>1?"s":"")+" sans enveloppe bleue. Relance dans "+
    "Convocation, tournoi par tournoi.")+
  (depart?"<div class='v86-depart'><b>Contrôle de départ — "+
   esc(tournoiNom(depart.tournoi))+", "+
   esc(tdDateComplete(depart.tournoi).toLowerCase())+" : "+
   (depart.pret?"<span class='v86-pret'>prêt</span>"
    :"<span class='v86-paspret'>pas encore prêt</span>")+
   "</b>"+depart.points.map(function(p){
    return ligne(p.ok,p.texte,"");}).join("")+"</div>":"")+
  "</div>";}
function injecterSante(){
 var zone=document.getElementById("sauvegardesZone");
 if(!zone)return;
 var ancien=document.getElementById("v86Sante");
 if(ancien)ancien.remove();
 var tmp=document.createElement("div");
 tmp.innerHTML=santeHTML();
 zone.parentNode.insertBefore(tmp.firstChild,zone);
 var place=document.getElementById("v86Place");
 if(place&&navigator.storage&&navigator.storage.estimate)
  navigator.storage.estimate().then(function(e){
   var libre=(e.quota||0)-(e.usage||0);
   place.textContent=libre>0
    ?"Environ "+Math.round(libre/1048576)+
     " Mo libres pour Padel+ sur cet appareil."
    :"Mesure non disponible sur cet appareil.";
  }).catch(function(){
   place.textContent="Mesure non disponible sur cet appareil.";});
 else if(place)
  place.textContent="Mesure non disponible sur cet appareil.";
 var corbeille=document.getElementById("v86CorbeilleFold");
 if(corbeille)corbeille.remove();
 var tmp2=document.createElement("div");
 tmp2.innerHTML=corbeilleHTML();
 zone.parentNode.insertBefore(tmp2.firstChild,
  zone.nextSibling);}

/* ================= 9. Recherche globale =================
   Discrète, en haut du menu : joueur, tournoi, club, règlement,
   indemnité. Résultats cliquables, noms en entier. */
function rechercher(q){
 q=sansAcc(q).trim();
 if(q.length<2)return[];
 var out=[];
 function contient(texte){return sansAcc(texte).indexOf(q)>=0;}
 CAL_TOURNOIS.forEach(function(t){
  var libelle=tournoiNom(t)+" — "+
   tdDateComplete(t).toLowerCase();
  if(contient(libelle)||contient(t.club))
   out.push({type:"Tournoi",libelle:libelle,
    action:"tournoi",cle:calTournoiKey(t)});});
 var joueursVus={};
 Object.keys(TOURNOIS_DATA).forEach(function(k){
  var bucket=TOURNOIS_DATA[k]||{};
  var t=calTournoiByKey(k);
  (bucket.teams||[]).forEach(function(eq){
   [eq.p1,eq.p2].forEach(function(nom,idx){
    if(!nom||!contient(fmtNom(nom)))return;
    var cleJoueur=sansAcc(nom)+"|"+k;
    if(joueursVus[cleJoueur])return;
    joueursVus[cleJoueur]=true;
    out.push({type:"Joueur",libelle:fmtNom(nom),
     sous:t?tournoiNom(t)+", "+
      tdDateComplete(t).toLowerCase():"",
     action:"joueur",cle:k,teamId:eq.id,idx:idx});});});});
 MES_CLUBS.forEach(function(club){
  if(contient(club))
   out.push({type:"Club",libelle:club,action:"club",cle:club});});
 REG_QA.forEach(function(x){
  if(contient(x[0]+" "+x[1])||String(x[3])===q)
   out.push({type:"Règlement",libelle:x[1],
    sous:x[0]+" · question "+x[3],action:"reglement",
    cle:x[0],question:x[1]});});
 CAL_TOURNOIS.forEach(function(t){
  if(t.date>=CAL_TODAY)return;
  var alloc=typeof allocPour==="function"?allocPour(t):null;
  if(!alloc)return;
  var libelle="Indemnité "+tournoiNom(t)+", "+
   tdDateComplete(t).toLowerCase();
  if(contient(libelle)||contient("indemnite "+t.club))
   out.push({type:"Indemnité",libelle:libelle,
    sous:alloc.salaire?"Dans le salaire"
     :alloc.connu?fmtEuros(alloc.montant):"À calculer",
    action:"indemnite",cle:calTournoiKey(t)});});
 return out.slice(0,30);}
function installerRecherche(){
 var side=document.getElementById("side");
 var nav=document.getElementById("nav");
 if(!side||!nav||document.getElementById("v86Recherche"))return;
 var bloc=document.createElement("div");
 bloc.className="v86-recherche";
 bloc.innerHTML=
  "<input type='search' id='v86Recherche' "+
  "placeholder='Rechercher…' "+
  "aria-label='Rechercher : joueur, tournoi, club' "+
  "aria-label='Rechercher un joueur, un tournoi, un club, "+
  "une règle, une indemnité' autocomplete='off'>"+
  "<div id='v86RechercheResultats' hidden></div>";
 side.insertBefore(bloc,nav);
 var champ=document.getElementById("v86Recherche");
 var zone=document.getElementById("v86RechercheResultats");
 champ.addEventListener("input",function(){
  var res=rechercher(champ.value);
  if(!champ.value.trim()){zone.hidden=true;zone.innerHTML="";
   return;}
  zone.hidden=false;
  zone.innerHTML=res.length?res.map(function(r,i){
   return "<button type='button' class='v86-resultat' "+
    "data-v86-resultat='"+i+"'><span class='v86-resultat-type'>"+
    esc(r.type)+"</span><span><b>"+esc(r.libelle)+"</b>"+
    (r.sous?"<small>"+esc(r.sous)+"</small>":"")+
    "</span></button>";}).join("")
   :"<p class='v86-resultat-vide'>Rien trouvé pour « "+
    esc(champ.value.trim())+" ».</p>";
  zone._resultats=res;});
 champ.addEventListener("keydown",function(e){
  if(e.key==="Escape"){zone.hidden=true;champ.blur();}
  if(e.key==="Enter"){
   var premier=zone.querySelector("[data-v86-resultat]");
   if(premier)premier.click();}});
 document.addEventListener("click",function(e){
  if(!bloc.contains(e.target))zone.hidden=true;});
 zone.addEventListener("click",function(e){
  var b=e.target.closest("[data-v86-resultat]");
  if(!b)return;
  var r=(zone._resultats||[])[+b.getAttribute(
   "data-v86-resultat")];
  if(!r)return;
  zone.hidden=true;champ.value="";
  document.getElementById("side").classList.remove("open");
  var overlay=document.getElementById("overlay");
  if(overlay)overlay.classList.remove("show");
  if(r.action==="tournoi")openTournoi(r.cle,"equipes");
  else if(r.action==="joueur"){
   openTournoi(r.cle,"equipes");
   setTimeout(function(){
    if(typeof ouvrirFicheJoueurLP==="function")
     ouvrirFicheJoueurLP(r.teamId,r.idx);},120);}
  else if(r.action==="club"){
   show("afaire");
   toast(r.libelle+" : touchez le club pour déplier ses "+
    "tournois.",4200);}
  else if(r.action==="reglement"){
   show("reglement");
   setTimeout(function(){
    var champReg=document.getElementById("regSearch");
    if(champReg){champReg.value=r.question;
     champReg.dispatchEvent(new Event("input",
      {bubbles:true}));}},120);}
  else if(r.action==="indemnite"){
   show("indemnites");
   setTimeout(function(){
    if(typeof indemTournoiOuvert!=="undefined"){
     indemTournoiOuvert=r.cle;renderIndemnites();}},120);}
 });}

/* ================= Branchements ================= */
function brancherPlis(){
 var h=document.getElementById("v86HistoFold");
 if(h)h.addEventListener("toggle",function(){
  histoOuvert=h.open;});
 var p=document.getElementById("v86PublicFold");
 if(p)p.addEventListener("toggle",function(){
  publicOuvert=p.open;});}
var _renderPlanning=renderPlanning;
renderPlanning=function(){
 _renderPlanning();
 var zone=document.getElementById("planZone");
 if(!zone||!TEAMS.length)return;
 if(!zone.querySelector("#v86PublicFold")){
  var tmp=document.createElement("div");
  tmp.innerHTML=publicHTML()+historiqueHTML();
  while(tmp.firstChild)zone.appendChild(tmp.firstChild);
  brancherPlis();}};
var _renderSauvegardes=renderSauvegardes;
renderSauvegardes=function(){
 _renderSauvegardes();injecterSante();};
var _refreshPool=typeof refreshPool==="function"?refreshPool:null;
if(_refreshPool)refreshPool=function(){
 _refreshPool();controlePoulesUI();};
var _renderPools=typeof renderPools==="function"?renderPools:null;
if(_renderPools)renderPools=function(){
 _renderPools.apply(null,arguments);controlePoulesUI();};

/* Persistance : historique dans le compartiment du tournoi,
   corbeille dans l'état général. Les deux partent donc dans la
   sauvegarde iPad ET dans la copie Supabase existantes. */
var _synchroniserBucket=synchroniserBucket;
synchroniserBucket=function(){
 /* La Vue TV emprunte les compartiments des autres tournois :
    une synchronisation pendant cet emprunt ne doit jamais
    écraser leur historique avec celui du tournoi ouvert. */
 var cleAvant=bucketActuelKey;
 var histoAvant=cleAvant&&TOURNOIS_DATA[cleAvant]
  ?TOURNOIS_DATA[cleAvant].historique:null;
 _synchroniserBucket();
 if(cleAvant&&TOURNOIS_DATA[cleAvant])
  TOURNOIS_DATA[cleAvant].historique=
   HISTO_CLE===cleAvant?HISTO:(histoAvant||[]);};
var _chargerBucket=chargerBucket;
chargerBucket=function(key){
 _chargerBucket(key);
 HISTO=(key&&TOURNOIS_DATA[key]&&
  Array.isArray(TOURNOIS_DATA[key].historique))
  ?TOURNOIS_DATA[key].historique:[];
 HISTO_CLE=key||null;
 HISTO_BASE=photoMatchs();};
var _collectState=collectState;
collectState=function(){
 var st=_collectState();
 st.corbeilleV86=clone(CORBEILLE);
 return st;};
var _applyState=applyState;
applyState=function(st){
 _applyState(st);
 if(st&&Array.isArray(st.corbeilleV86))
  CORBEILLE=clone(st.corbeilleV86);
 purgerCorbeille();
 HISTO=(openTournoiKey&&TOURNOIS_DATA[openTournoiKey]&&
  Array.isArray(TOURNOIS_DATA[openTournoiKey].historique))
  ?TOURNOIS_DATA[openTournoiKey].historique:[];
 HISTO_CLE=openTournoiKey||null;
 HISTO_BASE=photoMatchs();
 majHistoriqueUI();};
var _saveState=saveState;
saveState=function(fromInput){
 if(window.PADEL_TV_TELE)return false;
 try{comparerHistorique();}catch(e){}
 /* v239 : le vrai résultat remonte jusqu'à l'écran,
    pour ne jamais annoncer un score sauvegardé quand
    la sauvegarde a échoué. */
 if(_saveState(fromInput)===false)return false;
 majHistoriqueUI();return true;};

/* Clics des nouveaux boutons, un seul endroit. */
document.addEventListener("click",function(e){
 if(!e.target.closest)return;
 var relance=e.target.closest("[data-v86-relance]");
 if(relance){
  CONV_STATE.mode="relancer";
  renderConvocation();saveState();
  toast(relanceCles().length+" non-confirmé(s) seulement : "+
   "vérifiez la liste, puis Envoyer prépare le mail en copie "+
   "cachée. Rien ne part sans votre clic dans Mail.",6400);
  return;}
 var restaurer=e.target.closest("[data-v86-restaurer]");
 if(restaurer){
  restaurerCorbeille(
   restaurer.getAttribute("data-v86-restaurer"));return;}
 var jeter=e.target.closest("[data-v86-jeter]");
 if(jeter){
  jeterCorbeille(jeter.getAttribute("data-v86-jeter"));return;}
 var copier=e.target.closest("[data-v86-public-copier]");
 var qr=e.target.closest("[data-v86-public-qr]");
 var apercu=e.target.closest("[data-v86-public-apercu]");
 if(copier||qr||apercu){
  var zoneP=document.getElementById("v86PublicZone");
  lienPublicAsync().then(function(lien){
   if(!lien){toast("Ouvrez un tournoi avec des équipes "+
    "constituées pour créer la page joueurs.");return;}
   if(apercu){window.open(lien,"_blank","noopener");return;}
   if(qr&&zoneP){
    var svg=lien.length<=2200&&typeof tvQrSvg==="function"
     ?tvQrSvg(lien):"";
    zoneP.innerHTML=svg
     ?"<div class='v86-qr'>"+svg+
      "<p class='mut small'>QR de la page joueurs, photo du "+
      "tournoi à "+heureFr(Date.now())+". Régénérez-le après "+
      "les prochains résultats.</p></div>"
     :"<p class='mut'>Le lien est trop long pour un QR "+
      "lisible avec tous les noms en entier : copiez le lien "+
      "et partagez-le par message.</p>";
    return;}
   if(copier){
    var fait=function(ok){
     toast(ok?"Lien joueurs copié : collez-le dans un message "+
      "aux joueurs. Photo du tournoi à "+heureFr(Date.now())+"."
      :"Copie refusée par l'appareil.",6400);};
    if(navigator.clipboard&&navigator.clipboard.writeText)
     navigator.clipboard.writeText(lien).then(
      function(){fait(true);},function(){fait(false);});
    else fait(false);}
  });
 }
});

/* Démarrage : retrouver corbeille et historique déjà sauvegardés
   (l'état initial a été restauré par app.js avant ce module). */
(function demarrer(){
 try{
  var brut=localStorage.getItem(SAVE_KEY);
  if(brut){
   var etat=JSON.parse(brut).state||{};
   if(Array.isArray(etat.corbeilleV86))
    CORBEILLE=etat.corbeilleV86;
   if(openTournoiKey&&etat.tournoisData&&
      etat.tournoisData[openTournoiKey]&&
      Array.isArray(etat.tournoisData[openTournoiKey]
       .historique))
    HISTO=etat.tournoisData[openTournoiKey].historique;
  }
 }catch(e){}
 HISTO_CLE=openTournoiKey||null;
 if(purgerCorbeille())saveState();
 HISTO_BASE=photoMatchs();
 installerRecherche();
 if(afficherPagePublique())return;
 renderPlanning();
 renderConvocation();
 if(document.getElementById("screen-reglages")&&
    document.getElementById("screen-reglages")
     .classList.contains("on"))
  renderSauvegardes();
})();

window.PadelV86={
 historique:function(){return HISTO;},
 corbeille:function(){return CORBEILLE;},
 controleLancement:controleLancement,
 relanceCles:relanceCles,
 donneesPubliques:donneesPubliques,afficherDonneesPubliques:afficherDonneesPubliques,
 lienPublic:lienPublic,
 lienPublicAsync:lienPublicAsync,
 rechercher:rechercher,
 controleDepart:controleDepart,
 confirmationsEnAttente:confirmationsEnAttente,
 restaurerCorbeille:restaurerCorbeille,
 comparerHistorique:comparerHistorique};
})();
