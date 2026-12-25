# Padel+ JA — logiciel juge-arbitre de Yann

Version en ligne : 149 (26 décembre 2026, 0 h 24), à l'adresse unique
https://herveyann77-source.github.io/padel-plus-juge-arbitre/
Premier tournoi réel couru dessus le dimanche 20 décembre 2026 (Ozoir).
Rien ne part en ligne sans le clic de Yann ; à chaque mise en ligne,
numero +1 dans `version.js` avec date/heure, et même numéro dans
`sw.js` (CACHE vN).

## Tests automatiques (avant chaque livraison)

`node tests-tout.mjs` lance les suites dans Chromium
(profil jetable, Supabase simulé, aucune donnée de Yann) :
`test.mjs` (parcours complet), `tests-v86.mjs`, `tests-v116.mjs`,
`tests-v118.mjs`, `tests-v129.mjs`, `tests-v130.mjs`, `tests-v132.mjs`, `tests-v133.mjs` (harnais commun `tests-harnais.mjs`). Le 21 décembre 2026, après le ménage du code
(25 fonctions mortes retirées d'`app.js`, 3 653 déclarations CSS
jamais gagnantes retirées de `style.css`, écrans vérifiés identiques
avant/après), les suites passent.
Ce ménage est en ligne depuis la version 123 (21 décembre 2026, 11 h 20), au clic de Yann.

## Historique (décembre 2026, construction)

### Étape 2 : un tournoi de bout en bout

Construit à côté du Padel+ actuel, sans y toucher. Aucune donnée réelle.

## Ce qui marche
- Création d'un tournoi : catégorie P25 à P1000 (rien au-dessus, guide FFT décembre 2026), genre en pastille, club parmi les 5 (logos d'origine), date, période, pistes — tout en un clic, aucun menu déroulant.
- Équipes : ajout Prénom NOM + classement, TS automatiques, point vert de présence, € rouge/vert accolé au nom.
- Poules automatiques (serpentin jamais affiché), points officiels FFT : victoire 2, défaite jouée 1, disqualification −1, WO −2, puis sets et jeux ; « ✓ Qualifié » seulement quand c'est certain.
- Scores : format au choix (D2 9 jeux par défaut, B2 en demi/finale P500, C, A, E, WO), vainqueur puis score, set par set, correction possible.
- Tableau final automatique (2 qualifiés par poule), vainqueur qui avance tout seul.
- Classement final.
- Sauvegarde immédiate à chaque action sur l'appareil (localStorage + IndexedDB), pastille « Sauvegardé HH:MM:SS », Annuler, hors-ligne complet, export/import fichier, copies datées.
- Alerte si ouvert dans Safari au lieu de l'icône.

## Vérifié le 16 décembre 2026
`node test.mjs` dans Chromium : création P250 mixte, 8 équipes, présence, paiement, poules, scores D2 et B2, tableau, classement, rechargement retrouvé, coupure réseau retrouvée. Tous les tests passent.

## Fait depuis (décembre 2026)
- Import Moja par export Excel déposé tel quel, planning par piste, convocation, Vue TV séparée sur la télé, copie Supabase, tirage au sort, matchs de classement, indemnités, calendrier, tous les documents sortants en vrai PDF.
- Planning : le premier match de chaque équipe commence au plus tôt un quart d'heure après l'heure de convocation de son groupe (convocation 9 h 45, début des matchs 10 h), sur l'iPad comme sur la Vue TV.
- Planning, rotations régulières (règle de Yann, 25 décembre 2026) : match estimé 45 minutes, puis 5 minutes d'échauffement, puis la rotation suivante (M1 10 h → 10 h 45, M2 10 h 50 → 11 h 35, M3 11 h 40), partout, Aide formule comprise. En ligne en version 137 au clic de Yann (25 décembre 2026, 19 h 44).
- Convocation, formule légère (règle de Yann, 25 décembre 2026) : « 4 poules de 4 équipes », jamais « 4 poules (4 équipes, 4 équipes, 4 équipes, 4 équipes) », dans le mail mis en forme, le texte simple, la relance, le lien de confirmation et l'affichage des anciens liens. Poules inégales regroupées : « 1 poule de 5 équipes et 2 poules de 4 équipes ». En ligne en version 137 au clic de Yann (25 décembre 2026, 19 h 44).
- Convocation, un seul geste (règle de Yann, 25 décembre 2026) : Envoyer copie le message mis en forme tout seul et ouvre Mail, adresses en copie cachée, prêt à coller ; aucun bouton Copier, aucun bouton PDF, aucune consigne. Le secours discret (Copier le message / Copier les adresses cachées) n'apparaît que si l'appareil refuse la copie automatique, et alors Mail ne s'ouvre pas à vide et rien n'est marqué. En ligne en version 139 au clic de Yann (25 décembre 2026, 19 h 55) ; preuve sur son iPad Safari en cours.
- Convocation, test de Yann (25 décembre 2026) : son nom n'est pas dans le tournoi, le test a son propre lien à son nom (« Yann HERVÉ (test) », poule A) et sa propre enveloppe dans Convocation : point gris rien fait, enveloppe rouge test envoyé, enveloppe bleue confirmé depuis son mail, point vert présent au toucher, effacer revient au gris. Aucun joueur du tournoi n'est marqué par le test, aucun accord créé. En ligne en version 139 au clic de Yann (25 décembre 2026, 19 h 55) ; test gris, rouge, bleu fait sur son iPad, bleu automatique en version 142.
- Reste à prouver sur l'iPad Safari de Yann et un vrai téléphone de joueur avant de dire 10/10.

## Menu et écrans de la maquette (16 décembre 2026, soir)
Menu gauche complet : Mes clubs, Tournois (Calendrier, Mes tournois À venir/Terminés, Nouveau tournoi),
tournoi sélectionné (logo club, catégorie + pastille, date) puis Équipes, Poules, Tableau final, Planning,
Classement final, Convocation, Communication, Mes indemnités, Plus (Statistiques, Moja, Règlement FFT,
Aide formule, Inscriptions en ligne, Gestion du club), Vue TV, Paramètres (Mes sauvegardes).
Tous branchés sur les vraies données et la sauvegarde immédiate : calendrier cliquable, planning par piste
(lancer, alerte présence, réinitialiser, balles neuves), convocation par poule (heure, destinataires,
envoyé daté, e-mail en copie cachée), indemnités par mois (fiche/bilan automatiques, statuts, versements
partiels, reste dû par club, bilan du mois), tirage au sort Le vase / La sphère, fiche joueur, ⚡ Actions.
Vérifié par `node test.mjs` : tournoi complet + les 15 écrans + saisie, fermeture de l'application,
réouverture retrouvée à l'identique + hors-ligne. Tous les tests passent.
Reste honnêtement : import Moja automatique, copie Supabase, texte complet des 255 questions (recherche
sur les situations fréquentes), film du tirage en vraie vidéo (animation), envoi d'e-mails intégré
(ouverture du brouillon en copie cachée pour l'instant).

## Version affichée et icône (17 décembre 2026)
- Bas du menu : « Version N » + date et heure de mise à jour, depuis `version.js`.
  À chaque mise en ligne : numero +1 dans `version.js`, date/heure du jour,
  et même numéro dans `sw.js` (CACHE vN). Ne jamais désynchroniser les deux.
- Icône écran d'accueil : logo exact de Yann + « JA » turquoise + « JUGE-ARBITRE »,
  nom sous l'icône « Padel+ JA » (titre, apple-mobile-web-app-title, manifest).
  L'icône déjà sur l'écran d'accueil ne change pas toute seule : Yann doit la
  supprimer puis refaire « Sur l'écran d'accueil » depuis Safari après mise en ligne.
  Attention : sur iOS, nouvelle icône = stockage séparé possible ; la copie
  Supabase permet de restaurer, ou garder l'ancienne icône pour les données et
  n'ajouter la nouvelle qu'après restauration vérifiée.
- Équipes en attente et tournoi d’essai (Yann, 25 décembre 2026) : bouton « Constituer les équipes présentes » dans Équipes, les équipes entrent dans le tournoi sans attendre le nombre complet, les suivantes se rangent automatiquement ; fiche joueur en attente et fiche constituée, téléphone, e-mail, licence, club et naissance modifiables au toucher, sauvegarde immédiate ; bouton « Créer un tournoi d’essai prêt » en haut de Nouveau tournoi, 8 équipes fabriquées constituées, faux joueurs sans e-mail et décochés, place de Yann à renseigner (licence, e-mail), enveloppe grise, rouge, bleue. En ligne en version 142 au clic de Yann (25 décembre 2026, 20 h 09) ; test un geste à la fois sur Safari iPad.
- Confirmation automatique sans bouton « Vérifier » (Yann, 25 décembre 2026) : enveloppe bleue toute seule, contrôle toutes les 5 secondes tournoi ouvert et immédiat au retour dans l’application (Mail, Safari, réseau revenu), bouton retiré de Convocation, phrase « Confirmations récupérées automatiquement toutes les 5 secondes, tournoi ouvert. Aucun bouton à toucher. » En ligne en version 142 au clic de Yann (25 décembre 2026, 20 h 09) ; refaire le test un geste à la fois sur Safari iPad.
- Enveloppes fines, même taille partout (Yann, 25 décembre 2026, capture Convocation version 139 : « l'enveloppe rouge elle m'a l'air vraiment très grosse ») : la zone tactile 44 px dessinait le cadre rouge/bleu en 44x44 en Équipes et Convocation (destinataires, test de Yann), 24x24 en légende et fiche joueur, 20x20 en Poules, Planning et Tableau final. Partout maintenant : cadre 20x20, enveloppe dessinée 14x14, point gris/vert 10x10 centré dans le même cadre, les quatre états occupent exactement la même place, zone touchable grande en pseudo-élément invisible. En ligne en version 142 au clic de Yann (25 décembre 2026, 20 h 09) ; test sur Safari iPad.
- Test de Yann reconnu, jamais à vérifier (capture Convocation version 142, 25 décembre 2026 : enveloppe de test bleue mais « Confirmations à vérifier (1) Yann HERVÉ (test) — joueur non reconnu ») : cause, après effacer puis renvoyer le test le jeton tourne et l'ancienne confirmation de test reste dans la liste lue, traitée comme un joueur inconnu. Une ligne de test se reconnaît maintenant à sa clé « test » ou à son nom exact : jeton exact du test en cours = enveloppe bleue, ancienne ligne de test ignorée en silence, ancienne ligne déjà rangée dans « à vérifier » purgée au chargement du tournoi et à chaque contrôle automatique, jamais affichée. Une vraie confirmation inconnue va toujours dans « Confirmations à vérifier ». En ligne en version 144 au clic de Yann (25 décembre 2026, 21 h 33) ; test sur Safari iPad.
- Confirmation en un seul toucher (Yann, 25 décembre 2026) : dans le mail groupé en copie cachée, le nom de chaque joueur est un bouton avec son lien personnel, « Pour confirmer, touchez votre nom : un seul toucher, c'est confirmé » ; la page dit tout de suite « ✓ Inscription confirmée », sans second bouton. Pareil pour le test de Yann, l'e-mail personnel et WhatsApp personnel ; ancien lien groupé : toucher son nom sur la page. La confirmation ne part jamais par la simple ouverture du lien par un logiciel de mail : page visible devant le joueur. En ligne en version 144 au clic de Yann (25 décembre 2026, 21 h 33) ; test sur Safari iPad.
- Tous les noms en gros, cliquer son nom (Yann, 25 décembre 2026, version 144 : « j'ai appuyé que sur un seul bouton pour confirmer mais il y avait pas mon nom, il y avait juste je confirme » ; dessin avec tous les noms en gros, cliquer son nom, ancienne version, marché en un seul clic) : cause, le mail groupé avait les noms en 16 px sur deux colonnes, mais le mail de test et le mail personnel gardaient le bouton générique « Je confirme mon inscription » sans nom. Maintenant : mail groupé, tous les noms en 24 px, un par ligne pleine largeur ; mail de test, mail personnel et WhatsApp, le nom en 26 px pleine largeur, « Bonjour Yann, » pour le test ; texte simple, lien à côté du nom ; page de confirmation, nom en gros en cours, en secours et confirmé ; ancien lien groupé, noms en 24 px un par ligne ; document PDF séparé, « Touchez votre nom dans le message ». Aucun bouton générique sans nom. Préparation locale version 145, rien poussé sans le clic de Yann ; test sur Safari iPad après mise en ligne.
- Heure automatique des têtes de série (Yann, 25 décembre 2026) : quand il y a des poules et des têtes de série exemptées, leur heure de convocation par défaut suit l'heure des poules, le temps que les poules se jouent : 4 poules sur 4 pistes, 3 h 30 après l'heure des poules (poules à 9 h 45, têtes de série à 13 h 15) ; 2 poules sur 4 pistes, 2 h après (poules à 9 h 45, têtes de série à 11 h 45). Même calcul partout : 30 minutes + 30 minutes par rotation de poules (matchs de poules répartis sur les pistes). L'heure suit l'heure des poules tant que Yann n'a pas réglé l'heure des têtes de série à la main ; son heure à la main reste ensuite, y compris en deux groupes TS1–TS2 / TS3–TS4. Vaut en Équipes (en-tête de colonne et panneau Heures de convocation, règle écrite), Convocation, mail des têtes de série, Planning (premier match au plus tôt convocation + 15 minutes) et Vue TV. Sans heure de poule réglée, l'heure de début du tournoi sert de base. Préparation locale version 146 (avec la 145 locale), rien poussé sans le clic de Yann ; test sur Safari iPad après mise en ligne.
- Onglet « Envoyer le classement final aux joueurs » (Yann, 25 décembre 2026 : l'ancien onglet « Résultats » ne disait pas à quoi il sert) : même nom partout pour le même envoi, onglet de Convocation, titre du bloc, bouton « Envoyer le classement final en PDF aux … joueurs », objet « Classement final — … », document PDF, messages et pli de partage depuis Classement final. Quatre onglets côte à côte comme avant, le long libellé passe à la ligne sans déborder ni être coupé, à 1366 comme à 1180 px. En ligne en version 149 au clic de Yann (26 décembre 2026, 0 h 24) ; test sur Safari iPad.
- Phrase et boutons noms visibles tous les deux (Yann, 26 décembre 2026, mail test version 146 : « Pour confirmer, touchez votre nom » pas assez visible, cadre blanc bord vert « pas très visible pour les gens », inverse demandé) : phrase en bandeau bleu nuit écrit blanc en gros, boutons noms fond vert écrit blanc, partout : mail groupé, mail test ou personnel à un nom, page de confirmation de l'ancien lien groupé. En ligne en version 149 au clic de Yann (26 décembre 2026, 0 h 24) ; test sur Safari iPad.
- Case Padel+ Joueur moins visible (Yann, 26 décembre 2026) : la confirmation domine dans le mail de convocation, phrase « Pour confirmer, touchez votre nom » en bandeau bleu nuit écrit blanc et boutons noms fond vert écrit blanc en gros ; la case Padel+ Joueur passe en petit encadré clair, titre, texte et lien vidéo petits en gris-bleu, sans fond bleu nuit ni bouton coloré, contenu inchangé. Même case discrète dans le mail groupé, le mail de test ou personnel, la relance et sur la page de confirmation. En ligne en version 149 au clic de Yann (26 décembre 2026, 0 h 24) ; test sur Safari iPad.
