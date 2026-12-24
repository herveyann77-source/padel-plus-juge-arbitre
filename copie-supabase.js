/* Padel+ juge-arbitre — copie automatique Supabase
   Principe : la sauvegarde locale reste la première, instantanée, hors-ligne.
   Après chaque sauvegarde locale, l'état complet part en copie Supabase.
   Sans réseau, la copie attend dans une file persistante sur l'appareil et
   repart toute seule au retour du réseau. Aucune bibliothèque externe :
   fetch direct vers l'API REST et l'API d'authentification de Supabase.
   La clé publique (publishable) peut vivre dans le code : seule, elle ne
   donne accès à aucune ligne. Le mot de passe n'est jamais conservé :
   seule la session (jeton renouvelable) reste sur l'appareil. */
(function (global) {
  "use strict";

  var TABLE = "padel_plus_juge_arbitre_sauvegardes";
  var FILE_KEY = "padelplus-supabase-file-v1";
  var META_KEY = "padelplus-supabase-meta-v1";
  var SESSION_KEY = "padelplus-supabase-session-v1";
  var RETARD_MS = 60 * 1000;            /* alerte visible dès 1 min sans envoi */
  var HISTORIQUE_MS = 5 * 60 * 1000;    /* copie datée au plus toutes les 5 min */
  var HISTORIQUE_MAX = 50;              /* copies datées conservées côté Supabase */
  var ATTENTE_MAX_MS = 5000;            /* envoi forcé après 5 s d'actions en rafale */

  var config = {
    url: "https://ceqvwchvmmmshhguekkl.supabase.co",
    clePublique: "sb_publishable_jr30cCyA_q0W78ukQMLjVQ_zsGt9OiF",
    delaiMs: 1200,           /* regroupement des actions en rafale */
    lectureSeule: !!(typeof window!=="undefined"&&
      (window.PADEL_TV_TELE||window.PADEL_JOUEUR)),
    /* télé et joueur : lire seulement, jamais écrire l'état */
    onStatus: null           /* fonction(statut) pour l'écran Mes sauvegardes */
  };

  var envoiEnCours = false;
  var minuteur = null;
  var minuteurRetard = null;
  var echecs = 0;
  var pauseConflit = false;
  var conflitInfo = null;

  function stockage() {
    try { return global.localStorage; } catch (e) { return null; }
  }
  function lireJSON(cle, defaut) {
    var s = stockage(); if (!s) return defaut;
    try {
      var brut = s.getItem(cle);
      return brut ? JSON.parse(brut) : defaut;
    } catch (e) { return defaut; }
  }
  function ecrireJSON(cle, valeur) {
    var s = stockage(); if (!s) return false;
    try {
      if (valeur === null) s.removeItem(cle);
      else s.setItem(cle, JSON.stringify(valeur));
      return true;
    } catch (e) { return false; }
  }
  /* File gardée en mémoire si l'écriture locale échoue
     (quota) : l'envoi peut quand même partir, et le statut
     ne dit jamais « à jour » à tort. */
  var fileMemoire = null;
  function lireFile() {
    return lireJSON(FILE_KEY, null) || fileMemoire;
  }

  function meta() {
    var m = lireJSON(META_KEY, null);
    if (!m || typeof m !== "object") m = {};
    if (!m.appareil) {
      m.appareil = "appareil-" + Math.random().toString(36).slice(2, 10) +
        "-" + Date.now().toString(36);
    }
    if (typeof m.revision !== "number") m.revision = 0;
    return m;
  }
  function sauverMeta(m) { ecrireJSON(META_KEY, m); }

  /* Empreinte de contrôle (détection de changement, pas de la sécurité). */
  function empreinte(texte) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < texte.length; i++) {
      var c = texte.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
      Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
      Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16) + "-" + (h1 >>> 0).toString(16) +
      "-" + texte.length;
  }

  function branche() {
    return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || "") &&
      /^(sb_publishable_|eyJ)/.test(config.clePublique || "");
  }
  function session() { return lireJSON(SESSION_KEY, null); }

  function statut() {
    var m = meta();
    var file = lireFile();
    var enAttente = !!file;
    /* v116 : le retard se compte depuis le début de l'attente
       de CETTE copie, jamais depuis le dernier envoi réussi
       (après une pause, la première action criait à tort). */
    var reference = (file && file.depuis) || null;
    var retard = !!(enAttente && reference &&
      Date.now() - reference > RETARD_MS);
    /* Déconnecté avec une copie en attente : alerte tout de
       suite, jamais découverte par hasard en plein tournoi. */
    var tailleCopie = file && file.payload
      ? JSON.stringify(file.payload).length
      : (m.tailleCopie || 0);
    var alerteTaille = tailleCopie > 1600000;
    var alerte = !!(retard || pauseConflit || alerteTaille ||
      (enAttente && !session()));
    return {
      branche: branche(),
      connecte: !!session(),
      email: (session() && session().email) || null,
      enAttente: enAttente,
      depuis: file ? file.depuis : null,
      dernierEnvoiOk: m.dernierEnvoiOk || null,
      derniereErreur: m.derniereErreur || null,
      retard: retard,
      alerte: alerte,
      conflit: pauseConflit ? conflitInfo : null,
      tailleCopie: tailleCopie,
      alerteTaille: alerteTaille,
      messageTaille: alerteTaille
        ? "La copie devient lourde (" +
          Math.round(tailleCopie / 104857.6) / 10 +
          " Mo) : archivez les tournois clôturés et payés " +
          "dans Réglages, Place et archives, avant le plafond."
        : null
    };
  }
  function signaler() {
    if (typeof config.onStatus === "function") {
      try { config.onStatus(statut()); } catch (e) {}
    }
  }

  function fetchDelai(url, options) {
    var controleur = typeof AbortController !== "undefined"
      ? new AbortController() : null;
    var minuteurLocal = null;
    if (controleur) {
      options = options || {};
      options.signal = controleur.signal;
      minuteurLocal = setTimeout(function () { controleur.abort(); }, 15000);
    }
    if (options && options.body && String(options.body).length < 60000)
      options.keepalive = true;
    return global.fetch(url, options).then(function (r) {
      if (minuteurLocal) clearTimeout(minuteurLocal);
      return r;
    }, function (e) {
      if (minuteurLocal) clearTimeout(minuteurLocal);
      throw new Error("pas de réseau, ou projet Supabase en pause " +
        "(réactivation en un clic sur supabase.com)");
    });
  }

  function erreurLisible(reponse, corps) {
    var message = "";
    try {
      var j = JSON.parse(corps || "{}");
      message = j.message || j.msg || j.error_description || j.error || "";
    } catch (e) {}
    if (/invalid login credentials/i.test(message))
      return "e-mail ou mot de passe refusé";
    if (/permission denied|42501/i.test(message + " " + corps))
      return "droits Supabase manquants sur une table " +
        "(permission denied) : coller le texte 06 dans Supabase";
    if (reponse.status === 401 || reponse.status === 403)
      return "connexion Supabase refusée ou expirée";
    if (reponse.status === 404)
      return "table Supabase introuvable (projet en pause ou table absente)";
    if (reponse.status >= 500)
      return "pas de réseau, ou Supabase ne répond pas pour le moment";
    return message || ("erreur Supabase " + reponse.status);
  }

  function erreurHttp(reponse, corps) {
    var e = new Error(erreurLisible(reponse, corps));
    e.statut = reponse.status;
    try { e.code = JSON.parse(corps || "{}").code || null; }
    catch (x) {}
    e.droitsManquants = e.code === "42501" ||
      /permission denied/i.test(corps || "");
    e.sessionRefusee = (reponse.status === 401 ||
      reponse.status === 403) && !e.droitsManquants;
    e.refreshRefuse = /invalid_grant|invalid refresh|refresh token/i
      .test(String(corps || ""));
    return e;
  }
  function sauverSession(donnees, email) {
    if (!donnees || !donnees.access_token) return null;
    var s = {
      accessToken: donnees.access_token,
      refreshToken: donnees.refresh_token || null,
      expireA: donnees.expires_at
        ? donnees.expires_at * 1000
        : Date.now() + (donnees.expires_in || 3600) * 1000,
      email: email || (donnees.user && donnees.user.email) || null,
      userId: donnees.user && donnees.user.id ? donnees.user.id : null
    };
    ecrireJSON(SESSION_KEY, s);
    return s;
  }

  function appelAuth(chemin, corps) {
    return fetchDelai(config.url + "/auth/v1/" + chemin, {
      method: "POST",
      headers: {
        "apikey": config.clePublique,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(corps)
    }).then(function (r) {
      return r.text().then(function (texte) {
        if (!r.ok) throw erreurHttp(r, texte);
        return texte ? JSON.parse(texte) : {};
      });
    });
  }

  /* Connexion une fois, depuis l'icône de l'écran d'accueil.
     Le mot de passe sert à cet appel puis est oublié. */
  function connecter(email, motDePasse) {
    if (!branche()) return Promise.reject(new Error("copie Supabase non branchée"));
    return appelAuth("token?grant_type=password", {
      email: String(email || "").trim(),
      password: String(motDePasse || "")
    }).then(function (donnees) {
      var s = sauverSession(donnees, String(email || "").trim());
      signaler();
      if (config.lectureSeule) return s;
      return verifierConflit().then(function () {
        planifier(0);
        return s;
      });
    });
  }

  function deconnecter() {
    ecrireJSON(SESSION_KEY, null);
    signaler();
  }

  var refreshEnCours = null;
  function sessionValide(forcer) {
    var s = session();
    if (!s) return Promise.reject(new Error("non connecté à Supabase"));
    if (!forcer && s.expireA - Date.now() > 60000)
      return Promise.resolve(s);
    if (!s.refreshToken) {
      ecrireJSON(SESSION_KEY, null);
      signaler();
      return Promise.reject(new Error("session Supabase expirée, reconnectez-vous"));
    }
    /* Un seul renouvellement à la fois : les appels parallèles
       (copie, publication, propositions) partagent la même
       promesse, sinon le second réutilise un jeton consommé
       et déconnecte Yann en plein tournoi. */
    if (!refreshEnCours) {
      refreshEnCours = appelAuth("token?grant_type=refresh_token", {
        refresh_token: s.refreshToken
      }).then(function (donnees) {
        refreshEnCours = null;
        var nouvelle = sauverSession(donnees, s.email);
        signaler();
        return nouvelle;
      }, function (e) {
        refreshEnCours = null;
        /* Réseau coupé, Supabase en pause ou erreur 5xx :
           la session est gardée, la copie repartira seule.
           On ne déconnecte que si le jeton de renouvellement
           est définitivement refusé par Supabase. */
        if (e && (e.refreshRefuse ||
            ((e.statut === 400 || e.statut === 401 ||
              e.statut === 403) && e.sessionRefusee))) {
          ecrireJSON(SESSION_KEY, null);
        }
        signaler();
        throw e;
      });
    }
    return refreshEnCours;
  }

  function appelTable(chemin, options, dejaReessaye) {
    return sessionValide().then(function (s) {
      options = options || {};
      options.headers = Object.assign({}, options.headers || {});
      options.headers["apikey"] = config.clePublique;
      options.headers["Authorization"] = "Bearer " + s.accessToken;
      if (options.body) options.headers["Content-Type"] = "application/json";
      return fetchDelai(config.url + "/rest/v1/" + chemin, options);
    }).then(function (r) {
      return r.text().then(function (texte) {
        if (!r.ok) throw erreurHttp(r, texte);
        return texte ? JSON.parse(texte) : null;
      });
    }).catch(function (e) {
      /* Jeton d'accès refusé alors qu'on le croyait valide :
         renouvellement forcé, puis le même appel repart une
         fois, sans geste de Yann. Les droits manquants (42501)
         ne sont pas une session expirée : pas de boucle. */
      if (!dejaReessaye && e && e.sessionRefusee &&
          !e.droitsManquants && session() &&
          session().refreshToken) {
        return sessionValide(true).then(function () {
          return appelTable(chemin, options, true);
        });
      }
      throw e;
    });
  }

  function ligneDepuisFile(file, emplacement) {
    return {
      emplacement: emplacement,
      payload: file.payload,
      revision: file.revision,
      empreinte: file.empreinte,
      appareil: meta().appareil,
      client_saved_at: file.payload.savedAt
    };
  }

  function envoyerHistorique(file) {
    var m = meta();
    var maintenant = Date.now();
    if (m.dernierHistorique &&
        maintenant - m.dernierHistorique < HISTORIQUE_MS) {
      return Promise.resolve(false);
    }
    var emplacement = "copie-" +
      new Date(file.payload.savedAt).toISOString().replace(/[:.]/g, "-") +
      "-r" + file.revision;
    return appelTable(TABLE, {
      method: "POST",
      headers: { "Prefer": "return=minimal" },
      body: JSON.stringify(ligneDepuisFile(file, emplacement))
    }).then(function () {
      m = meta();
      m.dernierHistorique = maintenant;
      sauverMeta(m);
      return elaguerHistorique();
    }).then(function () { return true; });
  }

  function elaguerHistorique() {
    return appelTable(TABLE +
      "?select=emplacement&emplacement=like.copie-*&order=created_at.desc" +
      "&offset=" + HISTORIQUE_MAX + "&limit=100", { method: "GET" })
      .then(function (lignes) {
        if (!lignes || !lignes.length) return null;
        var liste = lignes.map(function (l) {
          return '"' + String(l.emplacement).replace(/"/g, "") + '"';
        }).join(",");
        return appelTable(TABLE + "?emplacement=in.(" +
          encodeURIComponent(liste) + ")", {
          method: "DELETE",
          headers: { "Prefer": "return=minimal" }
        });
      }).catch(function () { return null; });
  }

  function planifier(delai) {
    if (config.lectureSeule) return;
    if (minuteur) clearTimeout(minuteur);
    minuteur = setTimeout(function () {
      minuteur = null;
      synchroniser();
    }, Math.max(0, delai || 0));
  }

  /* Appelé par saveState() après chaque sauvegarde locale réussie.
     payload = {v:1, savedAt, state} exactement comme le fichier exporté. */
  function apresSauvegardeLocale(payload, stateStr) {
    if (config.lectureSeule) return;
    if (!branche() || !payload || !payload.state) return;
    var texte = stateStr || JSON.stringify(payload.state);
    var emp = empreinte(texte);
    var m = meta();
    m.tailleCopie = texte.length; sauverMeta(m);
    var file = lireFile();
    if (!file && m.derniereEmpreinteOk === emp) return;
    if (file && file.empreinte === emp) return;
    m.revision += 1;
    var nouvelleFile = {
      payload: payload,
      empreinte: emp,
      revision: m.revision,
      depuis: file ? file.depuis : Date.now()
    };
    if (ecrireJSON(FILE_KEY, nouvelleFile)) {
      fileMemoire = null;
    } else {
      fileMemoire = nouvelleFile;
      m.derniereErreur = "Place insuffisante sur l'appareil : " +
        "copie Supabase gardée en mémoire, envoi tenté quand même";
    }
    sauverMeta(m);
    signaler();
    var attente = Date.now() - (file ? file.depuis : Date.now());
    planifier(attente > ATTENTE_MAX_MS ? 0 : config.delaiMs);
  }

  function synchroniser() {
    if (config.lectureSeule) return Promise.resolve(false);
    if (!branche() || envoiEnCours || pauseConflit) return Promise.resolve(false);
    var file = lireFile();
    if (!file) { signaler(); return Promise.resolve(false); }
    if (!session()) { signaler(); return Promise.resolve(false); }
    if (global.navigator && global.navigator.onLine === false) {
      signaler();
      return Promise.resolve(false);
    }
    envoiEnCours = true;
    var revisionEnvoyee = file.revision;
    return verifierConflit().then(function () {
      if (pauseConflit) {
        envoiEnCours = false;
        signaler();
        return false;
      }
      return appelTable(TABLE + "?on_conflict=user_id,emplacement", {
      method: "POST",
      headers: { "Prefer": "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(ligneDepuisFile(file, "dernier"))
    }).then(function () {
      return envoyerHistorique(file).catch(function () { return false; });
    }).then(function () {
      var m = meta();
      m.dernierEnvoiOk = Date.now();
      m.derniereEmpreinteOk = file.empreinte;
      m.derniereErreur = null;
      sauverMeta(m);
      echecs = 0;
      var fileActuelle = lireFile();
      if (fileActuelle && fileActuelle.revision === revisionEnvoyee) {
        ecrireJSON(FILE_KEY, null);
        fileMemoire = null;
      }
      envoiEnCours = false;
      signaler();
      if (lireFile()) planifier(0);
      return true;
      });
    }).catch(function (e) {
      envoiEnCours = false;
      echecs += 1;
      var m = meta();
      m.derniereErreur = String(e && e.message || e);
      sauverMeta(m);
      signaler();
      var delais = [5000, 15000, 30000, 60000, 60000];
      planifier(delais[Math.min(echecs - 1, delais.length - 1)]);
      return false;
    });
  }

  function recupererDernier() {
    return appelTable(TABLE +
      "?select=payload,revision,empreinte,appareil,client_saved_at,updated_at" +
      "&emplacement=eq.dernier&limit=1", { method: "GET" })
      .then(function (lignes) {
        return lignes && lignes.length ? lignes[0] : null;
      });
  }

  function listerCopies() {
    return appelTable(TABLE +
      "?select=emplacement,revision,empreinte,appareil,client_saved_at,created_at" +
      "&emplacement=like.copie-*&order=created_at.desc&limit=20",
      { method: "GET" });
  }

  function recupererCopie(emplacement) {
    return appelTable(TABLE +
      "?select=payload,revision,empreinte,appareil,client_saved_at,updated_at" +
      "&emplacement=eq." + encodeURIComponent(emplacement) + "&limit=1",
      { method: "GET" })
      .then(function (lignes) {
        return lignes && lignes.length ? lignes[0] : null;
      });
  }

  /* À la connexion et au démarrage : si la copie Supabase vient d'un autre
     appareil et diffère de l'état local en attente, on met l'envoi en pause
     et on laisse Yann choisir. Rien n'est écrasé tout seul. */
  function verifierConflit() {
    if (config.lectureSeule) return Promise.resolve(null);
    if (!branche() || !session()) return Promise.resolve(null);
    return appelTable(TABLE +
      "?select=revision,empreinte,appareil,client_saved_at,updated_at" +
      "&emplacement=eq.dernier&limit=1", { method: "GET" })
      .then(function (lignes) {
        var distant = lignes && lignes.length ? lignes[0] : null;
        if (!distant) return null;
        var m = meta();
        var file = lireFile();
        if (distant.appareil !== m.appareil &&
            distant.empreinte !== m.conflitIgnoreEmpreinte &&
            distant.empreinte !== m.derniereEmpreinteOk &&
            (!file || file.empreinte !== distant.empreinte)) {
          pauseConflit = true;
          conflitInfo = distant;
          signaler();
          return distant;
        }
        if (distant.empreinte === m.derniereEmpreinteOk) {
          m.dernierEnvoiOk = m.dernierEnvoiOk || Date.now();
          sauverMeta(m);
        }
        return null;
      }).catch(function () { return null; });
  }

  function resoudreConflit(choix) {
    if (config.lectureSeule) return Promise.resolve(null);
    if (choix === "local") {
      var m = meta();
      if (conflitInfo) m.conflitIgnoreEmpreinte = conflitInfo.empreinte;
      sauverMeta(m);
      pauseConflit = false;
      conflitInfo = null;
      signaler();
      return synchroniser();
    }
    if (choix === "supabase") {
      return recupererDernier().then(function (ligne) {
        pauseConflit = false;
        conflitInfo = null;
        if (ligne) {
          var m = meta();
          m.derniereEmpreinteOk = ligne.empreinte;
          m.revision = Math.max(m.revision, ligne.revision || 0);
          sauverMeta(m);
          ecrireJSON(FILE_KEY, null);
        }
        signaler();
        return ligne;
      });
    }
    return Promise.resolve(null);
  }

  /* Avant une restauration ou un import : garder l'état actuel
     en copie datée Supabase, en plus de la copie locale. */
  function forcerCopieDatee(payload, stateStr) {
    if (config.lectureSeule) return Promise.resolve(false);
    var m = meta();
    m.dernierHistorique = 0;
    sauverMeta(m);
    /* v118 : vraiment forcée, même si tout est déjà
       synchronisé et qu'aucune copie n'attend. */
    if (payload && payload.state && session()) {
      var texte = stateStr || JSON.stringify(payload.state);
      var file = { payload: payload, empreinte: empreinte(texte),
        revision: m.revision || 0, depuis: Date.now() };
      return envoyerHistorique(file).catch(function () {
        return false; });
    }
    return synchroniser();
  }

  function configurer(options) {
    options = options || {};
    if (typeof options.url === "string")
      config.url = options.url.replace(/\/+$/, "");
    if (typeof options.clePublique === "string")
      config.clePublique = options.clePublique.trim();
    if (typeof options.delaiMs === "number") config.delaiMs = options.delaiMs;
    if (typeof options.lectureSeule === "boolean")
      config.lectureSeule = options.lectureSeule;
    if (typeof options.onStatus === "function")
      config.onStatus = options.onStatus;
    signaler();
    if (!config.lectureSeule && branche() && session()) {
      verifierConflit().then(function () { planifier(0); });
    }
    signaler();
    if (minuteurRetard) clearInterval(minuteurRetard);
    minuteurRetard = setInterval(signaler, 30000);
    return statut();
  }

  /* Veille permanente, hors fenêtre télé : toutes les
     30 secondes, si une copie attend, nouvel essai et
     statut réémis pour que l'alerte apparaisse dès le
     retard, sans attendre une action de Yann. */
  if (typeof global.setInterval === "function") {
    global.setInterval(function () {
      if (config.lectureSeule) return;
      if (lireFile()) {
        signaler();
        if (session() && !pauseConflit) planifier(0);
      }
    }, 30000);
  }
  if (typeof global.addEventListener === "function") {
    global.addEventListener("online", function () {
      signaler(); planifier(0);
    });
    global.addEventListener("offline", function () { signaler(); });
    global.addEventListener("focus", function () { planifier(0); });
    if (global.document && global.document.addEventListener) {
      global.document.addEventListener("visibilitychange", function () {
        if (!global.document.hidden) planifier(0);
        else synchroniser();
      });
      global.addEventListener("pagehide", function () { synchroniser(); });
    }
  }

  /* Confirmations « Je confirme mon inscription » :
     le joueur insère sans compte (table insert-only côté
     Supabase, aucun accès en lecture pour le public) ;
     Yann connecté lit les confirmations de son tournoi. */
  var TABLE_CONFIRMATIONS = "padel_plus_confirmations";
  function confirmerInscription(ligne) {
    if (!branche()) return Promise.reject(new Error("non branché"));
    return insererConfirmation(ligne).then(function () {
      return { accordEnregistre: true };
    }).catch(function (e) {
      /* Table créée avant la colonne accord_infos : la
         confirmation part quand même, sans perdre le clic
         du joueur ; l'accord est signalé non enregistré. */
      /* Seulement si la colonne accord manque vraiment :
         un hoquet réseau ne doit pas faire perdre l'accord
         coché par le joueur. */
      if (!ligne || !ligne.accord_infos ||
          !/accord_infos|PGRST204|column/i.test(
            String(e && e.message || e))) throw e;
      var sansAccord = Object.assign({}, ligne);
      delete sansAccord.accord_infos;
      return insererConfirmation(sansAccord).then(function () {
        return { accordEnregistre: false };
      });
    });
  }
  function insererConfirmation(ligne) {
    return fetchDelai(config.url + "/rest/v1/" + TABLE_CONFIRMATIONS, {
      method: "POST",
      headers: {
        "apikey": config.clePublique,
        "Authorization": "Bearer " + config.clePublique,
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(ligne)
    }).then(function (r) {
      return r.text().then(function (texte) {
        if (!r.ok) throw erreurHttp(r, texte);
        return true;
      });
    });
  }
  function lireConfirmations(tournoiKey) {
    var base = TABLE_CONFIRMATIONS +
      "?select=jeton,joueur_cle,nom,email,confirme_le";
    var fin = "&tournoi_key=eq." + encodeURIComponent(tournoiKey) +
      "&order=confirme_le.asc";
    return appelTable(base + ",accord_infos" + fin,
      { method: "GET" }).catch(function () {
      /* Table ancienne sans la colonne accord_infos. */
      return appelTable(base + fin, { method: "GET" });
    });
  }

  /* Page joueurs en direct (v87) : Yann connecté publie l'état
     public du tournoi (ordre des matchs, poules, résultats —
     jamais de coordonnées), les joueurs le lisent sans compte
     avec le jeton du lien. Table à créer une fois, voir
     supabase-preparation/03-page-joueurs.sql. Tant qu'elle
     n'existe pas, l'erreur est remontée telle quelle et le
     lien « photo datée » reste le repli honnête. */
  var TABLE_PAGE_JOUEURS = "padel_plus_page_joueurs";
  function publierPageJoueurs(jeton, tournoiKey, donnees) {
    if (config.lectureSeule)
      return Promise.reject(new Error("fenêtre télé en lecture seule"));
    return appelTable(TABLE_PAGE_JOUEURS, {
      method: "POST",
      headers: {
        "Prefer": "return=minimal,resolution=merge-duplicates"
      },
      body: JSON.stringify({
        jeton: jeton,
        tournoi_key: tournoiKey,
        donnees: donnees,
        maj: new Date().toISOString()
      })
    }).then(function () { return true; });
  }
  function arreterPageJoueurs(jeton) {
    if (config.lectureSeule)
      return Promise.reject(new Error("fenêtre télé en lecture seule"));
    return appelTable(TABLE_PAGE_JOUEURS +
      "?jeton=eq." + encodeURIComponent(jeton), {
      method: "DELETE",
      headers: { "Prefer": "return=minimal" }
    }).then(function () { return true; });
  }
  function appelRpcPublique(nom, corps) {
    return fetchDelai(config.url + "/rest/v1/rpc/" + nom, {
      method: "POST",
      headers: {
        "apikey": config.clePublique,
        "Authorization": "Bearer " + config.clePublique,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(corps)
    }).then(function (r) {
      return r.text().then(function (texte) {
        if (!r.ok) {
          var e = erreurHttp(r, texte);
          e.rpcAbsente = r.status === 404 ||
            /PGRST202|function.*does not exist/i.test(texte || "");
          throw e;
        }
        return texte ? JSON.parse(texte) : null;
      });
    });
  }
  function lirePageJoueurs(jeton) {
    if (!branche()) return Promise.reject(new Error("non branché"));
    /* v89 : lecture par fonction contrôlée (jeton exact).
       Repli table directe seulement si le durcissement
       (05-durcissement) n'est pas encore collé. */
    return appelRpcPublique("padel_lire_page_joueurs",
      { p_jeton: jeton }).catch(function (e) {
      if (!e.rpcAbsente) throw e;
      return fetchDelai(config.url + "/rest/v1/" +
        TABLE_PAGE_JOUEURS +
        "?select=donnees,maj&jeton=eq." +
        encodeURIComponent(jeton) + "&limit=1", {
        method: "GET",
        headers: {
          "apikey": config.clePublique,
          "Authorization": "Bearer " + config.clePublique
        }
      }).then(function (r) {
        return r.text().then(function (texte) {
          if (!r.ok) throw erreurHttp(r, texte);
          var lignes = texte ? JSON.parse(texte) : [];
          return lignes && lignes.length ? lignes[0] : null;
        });
      });
    });
  }

  /* Scores proposés par les joueurs (v88) : le joueur insère
     sans compte depuis la page en direct, Yann connecté lit,
     valide ou refuse dans le Planning. Rien ne compte avant
     son geste. Table à créer une fois, voir
     supabase-preparation/04-scores-proposes.sql. */
  var TABLE_SCORES_PROPOSES = "padel_plus_scores_proposes";
  function proposerScore(ligne) {
    if (!branche()) return Promise.reject(new Error("non branché"));
    /* v89 : proposition par fonction contrôlée (jeton exact
       + tournoi). Repli insertion directe si durcissement
       pas encore collé. */
    return appelRpcPublique("padel_proposer_score", {
      p_jeton: ligne.jeton,
      p_tournoi_key: ligne.tournoi_key,
      p_match_key: ligne.match_key,
      p_label: ligne.label || "",
      p_equipes: ligne.equipes || "",
      p_vainqueur_ref: ligne.vainqueur_ref,
      p_score: ligne.score
    }).then(function () { return true; })
    .catch(function (e) {
      if (!e.rpcAbsente) throw e;
      return proposerScoreDirect(ligne);
    });
  }
  function proposerScoreDirect(ligne) {
    return fetchDelai(config.url + "/rest/v1/" +
      TABLE_SCORES_PROPOSES, {
      method: "POST",
      headers: {
        "apikey": config.clePublique,
        "Authorization": "Bearer " + config.clePublique,
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(ligne)
    }).then(function (r) {
      return r.text().then(function (texte) {
        if (!r.ok) throw erreurHttp(r, texte);
        return true;
      });
    });
  }
  function lireScoresProposes(tournoiKey) {
    return appelTable(TABLE_SCORES_PROPOSES +
      "?select=id,match_key,label,equipes,vainqueur_ref,score,propose_le" +
      "&tournoi_key=eq." + encodeURIComponent(tournoiKey) +
      "&order=propose_le.desc&limit=50", { method: "GET" });
  }
  function supprimerScorePropose(id) {
    if (config.lectureSeule)
      return Promise.reject(new Error("fenêtre télé en lecture seule"));
    return appelTable(TABLE_SCORES_PROPOSES +
      "?id=eq." + encodeURIComponent(id), {
      method: "DELETE",
      headers: { "Prefer": "return=minimal" }
    }).then(function () { return true; });
  }

  var api = {
    configurer: configurer,
    connecter: connecter,
    deconnecter: deconnecter,
    apresSauvegardeLocale: apresSauvegardeLocale,
    synchroniser: synchroniser,
    statut: statut,
    recupererDernier: recupererDernier,
    listerCopies: listerCopies,
    recupererCopie: recupererCopie,
    verifierConflit: verifierConflit,
    resoudreConflit: resoudreConflit,
    forcerCopieDatee: forcerCopieDatee,
    confirmerInscription: confirmerInscription,
    lireConfirmations: lireConfirmations,
    publierPageJoueurs: publierPageJoueurs,
    arreterPageJoueurs: arreterPageJoueurs,
    lirePageJoueurs: lirePageJoueurs,
    proposerScore: proposerScore,
    lireScoresProposes: lireScoresProposes,
    supprimerScorePropose: supprimerScorePropose,
    estLectureSeule: function () { return !!config.lectureSeule; },
    _empreinte: empreinte
  };

  global.PadelPlusSupabase = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
