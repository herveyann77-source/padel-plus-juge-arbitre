# Padel+ nouveau — étape 2 : un tournoi de bout en bout

Construit à côté du Padel+ actuel, sans y toucher. Aucune donnée réelle.

## Ce qui marche
- Création d'un tournoi : catégorie P25 à P500, genre en pastille, club parmi les 5 (logos d'origine), date, période, pistes — tout en un clic, aucun menu déroulant.
- Équipes : ajout Prénom NOM + classement, TS automatiques, point vert de présence, € rouge/vert accolé au nom.
- Poules automatiques (serpentin), classement pts 3/0 puis sets, jeux, confrontation directe, « ✓ Qualifié ».
- Scores : format au choix (D2 9 jeux par défaut, B2 en demi/finale P500, C, A, E, WO), vainqueur puis score, set par set, correction possible.
- Tableau final automatique (2 qualifiés par poule), vainqueur qui avance tout seul.
- Classement final.
- Sauvegarde immédiate à chaque action sur l'appareil (localStorage + IndexedDB), pastille « Sauvegardé HH:MM:SS », Annuler, hors-ligne complet, export/import fichier, copies datées.
- Alerte si ouvert dans Safari au lieu de l'icône.

## Vérifié le 16 décembre 2026
`node test.mjs` dans Chromium : création P250 mixte, 8 équipes, présence, paiement, poules, scores D2 et B2, tableau, classement, rechargement retrouvé, coupure réseau retrouvée. Tous les tests passent.

## Pas encore fait (étapes suivantes, après accord de Yann)
- Import Moja, planning par piste, convocation, Vue TV (étape 3).
- Copie automatique Supabase.
- Tirage au sort filmé, matchs de classement, indemnités, calendrier.
