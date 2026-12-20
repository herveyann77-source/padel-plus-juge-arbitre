/* Padel+ JA — version 112 locale : verrouillage joueur.
   Défaut prouvé en tournoi réel le 20/12/2026 : les pages
   joueur n'étaient qu'un voile posé sur l'application complète
   du juge-arbitre, initialisée et sauvegardée sur le téléphone
   du joueur. Si le voile ne se posait pas (lien abîmé, erreur),
   le joueur tombait dans le logiciel et pouvait créer un
   tournoi. Ici, après le rendu de la fiche joueur, tout le
   reste du document est retiré : menu, écrans, réglages et
   boutons de création n'existent plus dans la page. Lien
   joueur invalide : fiche d'erreur verrouillée, jamais
   l'application. */
(function(){
"use strict";
if(!window.PADEL_JOUEUR)return;
var IDS=["pageConfirmation","pagePouleJoueur",
 "pagePubliqueJoueurs"];
function fiche(){for(var i=0;i<IDS.length;i++){
 var el=document.getElementById(IDS[i]);if(el)return el;}
 return null;}
function ficheErreur(){
 var zone=document.createElement("div");
 zone.id="pageJoueurVerrouillee";
 zone.setAttribute("style","position:fixed;inset:0;"+
  "overflow:auto;background:#eef4f8;"+
  "font-family:Arial,sans-serif;color:#0a2540");
 zone.innerHTML="<div style='max-width:560px;margin:24px auto;"+
  "background:#fff;border-radius:22px;padding:28px;"+
  "box-shadow:0 18px 50px rgba(10,37,64,.25)'>"+
  "<p style='letter-spacing:3px;font-weight:800;font-size:13px;"+
  "color:#0a7a5c;margin:0'>● PAGE JOUEURS</p>"+
  "<h1 style='font-size:28px;margin:10px 0'>Ce lien ne "+
  "fonctionne plus</h1>"+
  "<p style='font-size:17px;line-height:1.55'>Le lien reçu "+
  "est incomplet ou a été arrêté par le juge-arbitre. "+
  "Demandez-lui le lien à jour, ou répondez simplement à "+
  "son e-mail.</p>"+
  "<p style='font-weight:800'>Yann HERVÉ · Juge-arbitre</p>"+
  "</div>";
 return zone;}
function verrouiller(){
 var garde=fiche();
 if(!garde){
  garde=ficheErreur();
  document.body.appendChild(garde);}
 /* Retirer tout le reste : application, menu flottant,
    fenêtres. Les scripts déjà chargés restent en mémoire
    pour la fiche (confirmation, score proposé), mais aucun
    écran du juge-arbitre n'est plus dans le document. */
 Array.prototype.slice.call(document.body.children)
  .forEach(function(el){
   if(el!==garde&&el.tagName!=="SCRIPT"&&
      el.tagName!=="SVG")el.remove();});
 document.title="Padel+ — Page joueurs";
 return garde;}
var garde=verrouiller();
/* Page joueurs photo compressée : la fiche arrive après
   décompression. Si elle n'arrive pas, la fiche d'erreur
   reste ; si elle arrive, elle remplace l'erreur et le
   verrou se repose. */
if(garde.id==="pageJoueurVerrouillee"&&
   window.MutationObserver){
 var obs=new MutationObserver(function(){
  if(fiche()){obs.disconnect();verrouiller();}});
 obs.observe(document.body,{childList:true});
 setTimeout(function(){obs.disconnect();},15000);}
window.PadelV112={verrouiller:verrouiller};
})();
