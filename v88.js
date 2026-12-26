/* Padel+ JA — version 88 locale, 3 points validés par Yann
   (19/12/2026, 1 h 06) :
   1. Score proposé par les joueurs depuis la page en direct :
      le joueur touche le vainqueur puis le score, Yann voit
      « Score proposé » dans le Planning et valide ou refuse.
      Rien ne compte avant son geste. Table Supabase à créer
      une fois (04-scores-proposes.sql + guide) ; tant qu'elle
      n'existe pas, le message le dit en mots simples.
   2. Caisse du tournoi dans Actions d'Équipes (pas un bloc de
      plus à l'écran) : attendu, reçu, reste, par moyen de
      paiement, et qui doit encore — mêmes € rouges et verts
      que les fiches équipes.
   3. Carte résultats classe à partager depuis le Classement
      final : photo du club, logo, vainqueurs en grand,
      classement dessous. Le logiciel prépare, il n'envoie
      jamais tout seul. */
(function(){
"use strict";
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;")
 .replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function euros(n){return typeof fmtEuros==="function"
 ?fmtEuros(n):(+n||0)+" €";}

/* ============ 1. Score proposé par les joueurs ============ */
/* Données publiques enrichies : matchs en cours proposables,
   avec clé et références internes nécessaires à la validation.
   Aucune coordonnée, aucun paiement. */
if(window.PadelV86&&PadelV86.donneesPubliques){
 var _donneesPubliques=PadelV86.donneesPubliques;
 PadelV86.donneesPubliques=function(){
  var d=_donneesPubliques();
  if(!d)return d;
  try{
   d.proposables=planBuild().matchs
    .filter(function(m){
     return m.etat==="encours"&&m.a&&m.b;})
    .map(function(m){
     var refs=planScoreRefs(m);
     return{key:m.key,label:m.label,a:m.a.plain,b:m.b.plain,
      refA:String(refs[0]),refB:String(refs[1]),
      format:m.format,
      scores:poolScoreProposals(m.format)};});
  }catch(e){d.proposables=[];}
  return d;};}
var propositions=[];      /* lignes lues dans Supabase */
var propositionsErreur="";
var propositionsTournoi="";
var verifEnCours=false,verifDerniere=0;

function messageErreurPropositions(e){
 var m=String(e&&e.message||e||"");
 if(/introuvable|404|PGRST205|does not exist|relation/i.test(m))
  return "La table des scores proposés n'est pas encore créée "+
   "dans Supabase. Une seule fois, 2 minutes : SQL Editor, "+
   "New query, coller le texte que Muse vous donne, Run.";
 if(/non connecté|expirée|refusée/i.test(m))
  return "Pas connecté à Supabase sur cet appareil : connectez-"+
   "vous dans Réglages, Mes sauvegardes, puis réessayez.";
 if(/réseau|pause/i.test(m))
  return "Pas de réseau, ou projet Supabase en pause : les "+
   "scores proposés arriveront au retour du réseau.";
 return "Lecture des scores proposés refusée : "+m;}
function verifierPropositions(manuel){
 if(window.PADEL_TV_TELE||window.PADEL_JOUEUR)return;
 if(verifEnCours||!openTournoiKey)return;
 if(!manuel&&Date.now()-verifDerniere<14000)return;
 if(!window.PadelPlusSupabase||
    !PadelPlusSupabase.lireScoresProposes)return;
 verifEnCours=true;verifDerniere=Date.now();
 var cle=openTournoiKey;
 PadelPlusSupabase.lireScoresProposes(cle).then(function(lignes){
  verifEnCours=false;
  propositionsTournoi=cle;
  propositions=lignes||[];
  propositionsErreur="";
  majZonePropositions();
  if(manuel)toast(propositions.length
   ?propositions.length+" score"+(propositions.length>1?"s":"")+
    " proposé"+(propositions.length>1?"s":"")+
    " à valider dans le Planning."
   :"Aucun score proposé pour le moment.",5200);
 }).catch(function(e){
  verifEnCours=false;
  propositionsTournoi=cle;
  propositionsErreur=messageErreurPropositions(e);
  majZonePropositions();
  if(manuel)toast(propositionsErreur,8000);});}
function propositionValide(p){
 /* Le match doit toujours être en cours, mêmes équipes,
    vainqueur et score dans les choix du format. */
 try{
  var m=planBuild().byKey[p.match_key];
  if(!m||m.etat!=="encours"||!m.a||!m.b)return null;
  var refs=planScoreRefs(m).map(String);
  if(refs.indexOf(String(p.vainqueur_ref))<0)return null;
  if(poolScoreProposals(m.format).indexOf(p.score)<0)
   return null;
  if(p.equipes&&p.equipes!==(m.a.plain+" contre "+m.b.plain))
   return null;
  return m;
 }catch(e){return null;}}
function heureProposition(p){
 if(!p||!p.propose_le)return "";
 var d=new Date(p.propose_le);
 if(isNaN(d))return "";
 return " · proposé à "+d.getHours()+" h "+
  ("0"+d.getMinutes()).slice(-2);}
function majSignalPropositions(){
 var sig=document.getElementById("v88Signal");
 var n=(propositionsTournoi===openTournoiKey)
  ?propositions.filter(function(p){
    return propositionValide(p);}).length:0;
 if(!n){if(sig)sig.remove();return;}
 if(!sig){
  sig=document.createElement("button");
  sig.type="button";sig.id="v88Signal";
  sig.className="v88-signal";
  sig.addEventListener("click",function(){
   if(typeof show==="function")show("planning");});
  document.body.appendChild(sig);}
 sig.textContent="Score proposé ("+n+") — à valider";
 sig.setAttribute("aria-label",n+
  " score(s) proposé(s) par les joueurs, touchez pour valider dans le Planning");}
function propositionsHTML(){
 if(!openTournoiKey||propositionsTournoi!==openTournoiKey)
  return "";
 if(!propositions.length&&!propositionsErreur)return "";
 var h="<section class='v88-propositions' "+
  "aria-label='Scores proposés par les joueurs'>";
 if(propositions.length){
  h+="<h3>Scores proposés par les joueurs — à vous de "+
   "valider</h3><p class='mut'>Rien ne compte avant votre "+
   "geste. Valider enregistre le score comme si vous "+
   "l'aviez saisi ; Refuser l'efface sans rien changer.</p>";
  /* v116 : propositions du même match côte à côte, avec
     l'heure, pour voir un désaccord d'un coup d'œil. */
  var parMatch={};
  propositions.forEach(function(p){
   (parMatch[p.match_key]=parMatch[p.match_key]||[]).push(p);});
  h+=Object.keys(parMatch).map(function(mk){
   var groupe=parMatch[mk];
   return "<div class='v88-groupe"+(groupe.length>1?" v88-contraires":"")+"'>"+
    (function(){var sigs={};groupe.forEach(function(p){
      sigs[p.vainqueur_ref+"|"+p.score]=1;});
     var contraires=Object.keys(sigs).length>1;
     return groupe.length>1?"<p class='v88-contraires-lab'>"+
      groupe.length+" propositions pour ce match"+
      (contraires?" — scores contraires, choisissez la bonne":" — même score")+
      ", rien ne compte avant votre geste.</p>":"";})()+
    groupe.map(function(p){
   var m=propositionValide(p);
   var vainqueur=m
    ?(String(planScoreRefs(m)[0])===String(p.vainqueur_ref)
      ?m.a.plain:m.b.plain):"";
   return "<div class='v88-proposition'>"+
    "<div class='v88-prop-txt'><b>"+
    esc(m?m.label:(p.label||p.match_key))+
    "</b><span>"+
    esc(m?(m.a.plain+" contre "+m.b.plain):(p.equipes||""))+
    "</span>"+
    (m?"<span>Score proposé : <b>"+esc(vainqueur)+
      " gagne "+esc(p.score)+"</b>"+esc(heureProposition(p))+"</span>"
     :"<span class='v88-prop-ko'>Ce match n'est plus en "+
      "cours, ou le score ne correspond plus : à refuser.</span>")+
    ((p.propose_par||p.nom||p.joueur)
      ?"<span>Proposé par : <b>"+
       esc(p.propose_par||p.nom||p.joueur)+"</b></span>":"")+
    "</div><div class='v88-prop-btns'>"+
    (m?"<button type='button' class='btn' "+
      "data-v88-valider='"+esc(p.id)+"'>Valider</button>":"")+
    "<button type='button' class='btn ghost' "+
    "data-v88-refuser='"+esc(p.id)+"'>Refuser</button>"+
    "</div></div>";}).join("")+"</div>";}).join("");}
 if(propositionsErreur)
  h+="<p class='v88-prop-erreur'>"+
   esc(propositionsErreur)+"</p>";
 return h+"</section>";}
function majZonePropositions(){
 majSignalPropositions();
 var zone=document.getElementById("planZone");
 if(!zone)return;
 var ancien=document.getElementById("v88Propositions");
 var html=propositionsHTML();
 if(!html){if(ancien)ancien.remove();return;}
 var tmp=document.createElement("div");
 tmp.id="v88Propositions";tmp.innerHTML=html;
 if(ancien)ancien.replaceWith(tmp);
 else zone.prepend(tmp);}
var _renderPlanning88=renderPlanning;
renderPlanning=function(){
 _renderPlanning88();
 majZonePropositions();
 verifierPropositions(false);};
setInterval(function(){
 if(openTournoiKey&&
    document.getElementById("planZone")&&
    !document.hidden)
  verifierPropositions(false);},15000);

function retirerPropositionsMatch(matchKey){
 propositions.filter(function(p){
  return p.match_key===matchKey;}).forEach(function(p){
  retirerProposition(p.id);});}
function retirerProposition(id){
 propositions=propositions.filter(function(p){
  return String(p.id)!==String(id);});
 majZonePropositions();
 if(window.PadelPlusSupabase&&
    PadelPlusSupabase.supprimerScorePropose)
  PadelPlusSupabase.supprimerScorePropose(id)
   .catch(function(){});}

/* Côté joueur : sur la page en direct, proposer le score d'un
   match en cours. Vainqueur puis score, en grandes cases. */
function installerPropositionJoueur(){
 var q=new URLSearchParams(location.search);
 if(q.get("public")!=="1"||!q.get("direct"))return;
 var jeton=q.get("direct");
 var choix={}; /* match_key -> {vainqueur_ref,score} */
 var envoyes={};
 var dernieresDonnees=null;
 function rendre(d){
  if(d)dernieresDonnees=d;
  d=dernieresDonnees;
  var zone=document.getElementById("pagePubliqueJoueurs");
  if(!zone||!d)return;
  /* Tour complet v170 : QR de poule scanné, « Match
     terminé ? » ne montre que les matchs de cette poule,
     comme l'ordre, le classement et les résultats. Sans
     poule dans l'adresse, tout le tournoi comme avant. */
  var pouleDemandee=(q.get("poule")||"").toUpperCase();
  var prefixePhase=q.get("phase")==="2"
   ?"Phase finale · Poule ":"Qualification · Poule ";
  var proposables=(d.proposables||[]).filter(function(m){
   return !pouleDemandee||String(m.label||"")
    .indexOf(prefixePhase+pouleDemandee+" ·")>=0;});
  if(!proposables.length){
   var vieux=document.getElementById("v88Proposer");
   if(vieux)vieux.remove();
   return;}
  var ancien=document.getElementById("v88Proposer");
  var html="<div class='v86-public-card' id='v88Proposer'>"+
   "<h2>Match terminé ?</h2>"+
   "<p class='v86-public-note'>Touchez l'équipe qui a gagné, "+
   "puis le score. Le juge-arbitre validera : rien ne compte "+
   "avant son geste.</p>"+
   proposables.map(function(m){
    if(envoyes[m.key])
     return "<div class='v88-joueur-match' data-v88-match='"+
      esc(m.key)+"'><b>"+
      esc(m.label)+"</b><p>Score proposé envoyé : "+
      esc(envoyes[m.key])+". Le juge-arbitre va le "+
      "valider. S'il le refuse ou si vous vous êtes trompé, "+
      "vous pouvez reproposer.</p>"+
      "<button type='button' class='v88-joueur-envoyer' "+
      "data-v88-reproposer>Proposer un autre score</button></div>";
    var c=choix[m.key]||{};
    return "<div class='v88-joueur-match' data-v88-match='"+
     esc(m.key)+"'><b>"+esc(m.label)+"</b>"+
     "<div class='v88-joueur-equipes'>"+
     [ [m.refA,m.a],[m.refB,m.b] ].map(function(e){
      return "<button type='button' class='v88-joueur-eq"+
       (c.vainqueur_ref===e[0]?" choisie":"")+
       "' data-v88-eq='"+esc(e[0])+"'>"+esc(e[1])+
       (c.vainqueur_ref===e[0]?" ✓":"")+"</button>";}).join("")+
     "</div>"+
     (c.vainqueur_ref
      ?"<p class='v88-joueur-note'>Score dans le sens du "+
       "vainqueur :</p><div class='v88-joueur-scores'>"+
       m.scores.map(function(sc){
        return "<button type='button' class='v88-joueur-score"+
         (c.score===sc?" choisie":"")+
         "' data-v88-score='"+esc(sc)+"'>"+esc(sc)+
         "</button>";}).join("")+"</div>"+
       "<button type='button' class='v88-joueur-envoyer' "+
       "data-v88-envoyer "+(c.score?"":"disabled")+">"+
       "Proposer ce score au juge-arbitre</button>"
      :"")+"</div>";}).join("")+"</div>";
  var tmp=document.createElement("div");
  tmp.innerHTML=html;
  if(ancien)ancien.replaceWith(tmp.firstChild);
  else{
   /* v116 : « Match terminé ? » en haut de la page joueurs,
      juste sous l'en-tête, jamais en bas après les résultats. */
   var cartes=zone.querySelectorAll(".v86-public-card");
   var conteneur=zone.querySelector("div");
   if(cartes.length&&cartes[0].parentNode)
    cartes[0].parentNode.insertBefore(tmp.firstChild,cartes[0]);
   else if(conteneur)conteneur.appendChild(tmp.firstChild);}}
 function charger(){
  if(!window.PadelPlusSupabase||
     !PadelPlusSupabase.lirePageJoueurs)return;
  PadelPlusSupabase.lirePageJoueurs(jeton)
   .then(function(ligne){
    if(ligne)rendre(ligne.donnees);})
   .catch(function(){});}
 charger();
 setInterval(function(){
  if(!document.hidden)charger();},15000);
 document.addEventListener("click",function(e){
  if(!e.target.closest)return;
  var bloc=e.target.closest("[data-v88-match]");
  if(!bloc)return;
  var key=bloc.getAttribute("data-v88-match");
  var eq=e.target.closest("[data-v88-eq]");
  var sc=e.target.closest("[data-v88-score]");
  var envoi=e.target.closest("[data-v88-envoyer]");
  if(e.target.closest("[data-v88-reproposer]")){
   delete envoyes[key];delete choix[key];rendre(null);return;}
  if(eq){
   choix[key]={vainqueur_ref:eq.getAttribute("data-v88-eq")};
   rendre(null);return;}
  if(sc&&choix[key]){
   choix[key].score=sc.getAttribute("data-v88-score");
   rendre(null);return;}
  if(envoi&&choix[key]&&choix[key].score){
   envoi.disabled=true;
   envoi.textContent="Envoi…";
   /* Retrouver le match dans les données publiées pour
      joindre libellé et équipes lisibles. */
   PadelPlusSupabase.lirePageJoueurs(jeton)
    .then(function(ligne){
     var d=ligne&&ligne.donnees;
     var m=d&&d.proposables?d.proposables.filter(
      function(x){return x.key===key;})[0]:null;
     if(!m)throw new Error("match introuvable");
     return PadelPlusSupabase.proposerScore({
      jeton:jeton,
      tournoi_key:d.tournoiKey||"",
      match_key:key,
      label:m.label,
      equipes:m.a+" contre "+m.b,
      vainqueur_ref:choix[key].vainqueur_ref,
      score:choix[key].score}).then(function(){
       var vainqueur=choix[key].vainqueur_ref===m.refA
        ?m.a:m.b;
       envoyes[key]=vainqueur+" gagne "+choix[key].score;
       rendre(d);});})
    .catch(function(err){
     envoi.disabled=false;
     envoi.textContent="Proposer ce score au juge-arbitre";
     var note=document.createElement("p");
     note.className="v88-joueur-erreur";
     note.textContent=/introuvable|404|PGRST205|does not exist|relation/i
       .test(String(err&&err.message||err))
      ?"Les scores proposés ne sont pas encore branchés : "+
       "donnez le score au juge-arbitre de vive voix."
      :"Envoi impossible (réseau) : réessayez, ou donnez le "+
       "score au juge-arbitre de vive voix.";
     bloc.appendChild(note);});}});}
/* La clé du tournoi voyage dans les données publiques pour
   rattacher la proposition ; ce n'est pas une coordonnée. */
if(window.PadelV86&&PadelV86.donneesPubliques){
 var _dp2=PadelV86.donneesPubliques;
 PadelV86.donneesPubliques=function(){
  var d=_dp2();
  if(d)d.tournoiKey=openTournoiKey||"";
  return d;};}

/* ============ 2. Caisse dans Actions d'Équipes ============ */
function caisseData(){
 var attendu=0,recu=0;
 var parMode={"Espèces":0,"Carte":0,"En ligne":0,"Autre":0};
 var doit=[],offerts=0;
 TEAMS.forEach(function(t){
  [0,1].forEach(function(idx){
   var p=getPlayer(t,idx);
   var special=p.prix==="offert"||p.prix==="avoir";
   /* Offert/avoir seulement une fois validé (payé) : sinon
      l'€ de la fiche est rouge, il doit encore. */
   if(special&&p.paye){offerts++;return;}
   /* Payé pour les 2 : le partenaire ne doit rien, le
      payeur porte le montant entier. */
   var partEquipe=p.payScope==="equipe"&&!(+p.montant)&&p.payPar;
   var du=partEquipe?0:(+p.prix||+p.montant||25);
   attendu+=du;
   if(p.paye){
    recu+=(+p.montant||0);
    var mode=typeof pfModeLabel==="function"
     ?pfModeLabel(p.mode):p.mode;
    if(parMode[mode]==null)mode="Autre";
    parMode[mode]+=(+p.montant||0);
    if(du>(+p.montant||0))
     doit.push({nom:fmtNom(p.nom),
      montant:du-(+p.montant||0),teamId:t.id,idx:idx});
   }else if(du>0)
    doit.push({nom:fmtNom(p.nom),montant:du,teamId:t.id,idx:idx});});});
 return{attendu:attendu,recu:recu,reste:attendu-recu,
  parMode:parMode,doit:doit,offerts:offerts};}
function caisseHTML(){
 if(!TEAMS.length)
  return eqVueHead("Caisse du tournoi")+
   "<p class='eq-note'>Aucune équipe constituée dans ce "+
   "tournoi pour le moment.</p>";
 var c=caisseData();
 function total(label,valeur,cls){
  return "<div class='v88-caisse-total "+(cls||"")+"'>"+
   "<span>"+label+"</span><b>"+euros(valeur)+"</b></div>";}
 return eqVueHead("Caisse du tournoi")+
  "<p class='eq-note'>Repris des € verts et rouges des "+
  "fiches équipes : rien à ressaisir. Touchez un nom pour "+
  "ouvrir sa fiche et encaisser.</p>"+
  "<div class='v88-caisse-totaux'>"+
  total("Attendu",c.attendu)+
  total("Reçu",c.recu,"recu")+
  total("Reste à recevoir",c.reste,c.reste>0?"reste":"recu")+
  "</div>"+
  "<div class='v88-caisse-modes'>"+
  Object.keys(c.parMode).map(function(mode){
   return "<div><span>"+mode+"</span><b>"+
    euros(c.parMode[mode])+"</b></div>";}).join("")+
  (c.offerts?"<div><span>Offerts / avoirs</span><b>"+
   c.offerts+" joueur"+(c.offerts>1?"s":"")+"</b></div>":"")+
  "</div>"+
  (c.doit.length
   ?"<h4 class='v88-caisse-titre'>Doivent encore ("+
    c.doit.length+")</h4><div class='v88-caisse-doit'>"+
    c.doit.map(function(d){
     return "<div class='v88-caisse-ligne'>"+
      "<span"+nomClicAttrs(d.teamId,d.idx,d.nom)+">"+
      esc(d.nom)+"</span>"+
      "<b class='v88-euro-rouge'>"+euros(d.montant)+
      "</b></div>";}).join("")+"</div>"
   :"<p class='v88-caisse-ok'>✓ Tout le monde a payé.</p>");}
var _renderEqActions88=renderEqActions;
renderEqActions=function(vue){
 _renderEqActions88(vue);
 var panel=document.getElementById("eqActionsPanel");
 if(!panel)return;
 if(eqView==="caisse"){panel.innerHTML=caisseHTML();return;}
 if(eqView==="menu"&&
    !panel.querySelector("[data-eq-vue='caisse']")){
  var paiement=panel.querySelector(
   "[data-eq-vue='paiement']");
  var btn=document.createElement("button");
  btn.type="button";btn.className="eq-menuitem";
  btn.setAttribute("data-eq-vue","caisse");
  btn.innerHTML="<span class='eq-menu-txt'><b>Caisse du "+
   "tournoi</b></span><span class='eq-chev' "+
   "aria-hidden='true'>›</span>";
  if(paiement)paiement.after(btn);
  else{var menu=panel.querySelector(".eq-menu");
   if(menu)menu.appendChild(btn);}}};

/* ============ 3. Classement final PDF depuis le Classement ============ */
function majCarteResultats(){
 var zone=document.getElementById("finalRankZone");
 if(!zone||!TEAMS.length)return;
 if(document.getElementById("v88CarteResultats"))return;
 var data=null;
 try{data=classementFinalData();}catch(e){}
 var pret=data&&data.rows[0]&&data.rows[0].team&&
  data.rows[0].etat==="connu";
 var bloc=document.createElement("details");
 bloc.className="fold v86-fold";
 bloc.id="v88CarteResultats";
 bloc.innerHTML="<summary>Classement final en PDF à partager"+
  "</summary><div class='foldbody'>"+
  "<p class='mut'>Photo du club, logo, vainqueurs en grand, "+
  "classement dessous. Le logiciel prépare le PDF, il "+
  "n'envoie jamais tout seul : vous le partagez vers "+
  "WhatsApp ou Mail, ou pas.</p>"+
  (pret?"<div class='v86-btnrow'>"+
   "<button type='button' class='btn' "+
   "data-v88-carte-apercu>Voir l’aperçu</button>"+
   "<button type='button' class='btn ghost' "+
   "data-carte='resultats'>Partager le classement final en PDF"+
   "</button></div><div id='v88CarteZone'></div>"
   :"<p class='mut'>Le PDF sera prêt quand les "+
    "vainqueurs seront connus.</p>")+
  "</div>";
 zone.appendChild(bloc);}
var _renderClassement88=renderClassementFinal;
renderClassementFinal=function(){
 _renderClassement88();
 majCarteResultats();};

document.addEventListener("click",function(e){
 if(!e.target.closest)return;
 var valider=e.target.closest("[data-v88-valider]");
 var refuser=e.target.closest("[data-v88-refuser]");
 var apercu=e.target.closest("[data-v88-carte-apercu]");
 var verif=e.target.closest("[data-v88-verifier]");
 if(verif){verifierPropositions(true);return;}
 if(refuser){
  var idR=refuser.getAttribute("data-v88-refuser");
  var pR=propositions.filter(function(x){
   return String(x.id)===String(idR);})[0];
  retirerProposition(pR?pR.id:idR);
  toast("Score proposé refusé : rien n'a été changé.");
  return;}
 if(valider){
  var id=valider.getAttribute("data-v88-valider");
  var p=propositions.filter(function(x){
   return String(x.id)===String(id);})[0];
  var m=p&&propositionValide(p);
  if(!m){
   toast("Ce score proposé ne correspond plus au match : "+
    "refusez-le, puis saisissez le score à la main.",5600);
   majZonePropositions();return;}
  var refs=planScoreRefs(m);
  planScoreKey=m.key;
  planScoreWinner=String(refs[0])===String(p.vainqueur_ref)
   ?refs[0]:refs[1];
  planAppliquerScore(p.score,false,false);
  var apres=planBuild().byKey[m.key];
  if(!apres||apres.etat!=="termine"){
   toast("Score non enregistré : saisissez-le à la main, "+
    "la proposition reste affichée.",6400);
   majZonePropositions();return;}
  retirerPropositionsMatch(p.match_key);
  return;}
 if(apercu){
  apercu.disabled=true;
  genererCarte(carteSpecTournoi("resultats"))
   .then(function(canvas){
    var zone=document.getElementById("v88CarteZone");
    if(zone)zone.innerHTML="<img class='v88-carte-img' "+
     "alt='Aperçu du classement final en PDF' src='"+
     canvas.toDataURL("image/png")+"'>";
    apercu.disabled=false;})
   .catch(function(){
    apercu.disabled=false;
    toast("Aperçu impossible sur cet appareil.");});
  return;}});

/* Bouton de vérification manuelle dans le pli Page joueurs. */
var _renderPlanning88b=renderPlanning;
renderPlanning=function(){
 _renderPlanning88b();
 var fold=document.getElementById("v86PublicFold");
 if(fold&&!fold.querySelector("[data-v88-verifier]")){
  var body=fold.querySelector(".foldbody");
  if(body){
   var div=document.createElement("div");
   div.className="v88-verif";
   div.innerHTML="<p class='mut'><b>Scores proposés par "+
    "les joueurs.</b> Depuis la page en direct, un joueur "+
    "peut proposer le score d'un match en cours ; il "+
    "apparaît ici, dans le Planning, à valider ou refuser. "+
    "Rien ne compte avant votre geste.</p>"+
    "<div class='v86-btnrow'><button type='button' "+
    "class='btn ghost' data-v88-verifier>"+
    "Vérifier les scores proposés</button></div>";
   body.appendChild(div);}}};

installerPropositionJoueur();
window.PadelV88={
 caisseData:caisseData,
 verifierPropositions:verifierPropositions,
 propositions:function(){return propositions;},
 messageErreurPropositions:messageErreurPropositions};
})();
