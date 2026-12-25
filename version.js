/* Numéro de version de Padel+ JA, affiché en bas du menu.
   À CHAQUE mise en ligne : augmenter « numero » de 1, mettre la
   date et l'heure de la mise en ligne, et mettre le même numéro
   dans sw.js (CACHE = 'padel-plus-juge-arbitre-v<numero>').
   Yann voit ainsi d'un coup d'œil que la mise à jour est arrivée. */
window.PADEL_VERSION = { numero: 137, date: "25 décembre 2026", heure: "19 h 44" };
(function () {
  var el = document.getElementById("appVersion");
  if (!el) return;
  var v = window.PADEL_VERSION;
  el.innerHTML = "Version <b>" + v.numero + "</b><span>" +
    v.date + " · " + v.heure + "</span>";
})();
