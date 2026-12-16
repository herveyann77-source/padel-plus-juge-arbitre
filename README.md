# Padel+ nouveau — étape 1 : socle et sauvegarde

Construit à côté du Padel+ actuel, sans y toucher. Aucun accès GitHub ni Supabase, aucune donnée réelle.

## Ce qui marche
- Application web installable sur l’écran d’accueil de l’iPad (icône Padel+ d’origine).
- Chaque saisie sauvegardée immédiatement sur l’appareil : IndexedDB + copie localStorage.
- Pastille « Sauvegardé HH:MM:SS » en haut.
- Hors-ligne complet après première ouverture (service worker).
- Export dans un fichier JSON, import d’un fichier (copie datée automatique avant import).
- Copies datées manuelles et restauration (copie de l’état actuel avant restauration).
- Alerte si ouvert dans Safari au lieu de l’icône.
- Demande de protection prioritaire de la mémoire à l’appareil, résultat affiché.

## Vérifié le 16 décembre 2026
`node test.mjs` dans Chromium : saisie → sauvegarde immédiate → rechargement retrouvé → copie datée → coupure réseau → rechargement hors-ligne retrouvé → alerte Safari visible. Tous les tests passent.

## Pas encore fait (étapes suivantes, après accord de Yann)
- Mise en ligne GitHub Pages (nouveau dépôt, à côté de l’actuel) pour installer l’icône sur l’iPad.
- Copie automatique Supabase.
- Les écrans tournoi de la maquette.
