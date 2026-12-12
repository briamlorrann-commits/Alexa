/*
 * Stream Hub 2.0 — tela única para os streamings na TV LG (webOS 5+).
 *
 * Escrito em ES5 de propósito: o webOS 5 (TVs LG de 2020, como a 50UN7310) roda um
 * Chromium 68, que não entende sintaxe moderna como `?.`, `??` ou flex `gap`.
 */
(function () {
  "use strict";

  var CFG = window.HUB_CONFIG || {};
  var DEMO = /[?&]demo\b/.test(location.search);
  var IMG_BASE = "https://image.tmdb.org/t/p/w342";
  var STORE = { last: "hub.lastUsed", list: "hub.myList", cache: "hub.catalog.v2" };

  /*
   * match: como reconhecer o app pelo nome na lista de apps instalados da TV.
   * ids: IDs conhecidos, tentados em ordem se a TV não informar a lista de apps.
   * tmdb: código do serviço no TMDB (catálogo do Brasil).
   */
  var SERVICES = [
    { key: "netflix",   name: "Netflix",     bg: "#141414", fg: "#e50914", match: /netflix/i, ids: ["netflix"], tmdb: 8 },
    { key: "prime",     name: "Prime Video", bg: "linear-gradient(135deg,#00a8e1,#0f79af)", match: /prime video|amazon/i, ids: ["amazon", "com.amazon.amazonvideo.webos"], tmdb: 119 },
    { key: "disney",    name: "Disney+",     bg: "linear-gradient(135deg,#0b1a5a,#113ccf)", match: /disney/i, ids: ["com.disney.disneyplus-prod"], tmdb: 337 },
    { key: "max",       name: "Max",         bg: "linear-gradient(135deg,#002be7,#5b2be0)", match: /\bmax\b|hbo/i, ids: ["com.wbd.stream", "com.hbo.hbomax"], tmdb: 1899 },
    { key: "globoplay", name: "Globoplay",   bg: "linear-gradient(135deg,#ff2d55,#c2006b)", match: /globo/i, ids: ["globoplay", "com.globo.globoplay"], tmdb: 307 },
    { key: "youtube",   name: "YouTube",     bg: "#0f0f0f", fg: "#ff0033", match: /youtube(?! ?kids| ?music)/i, ids: ["youtube.leanback.v4"], tmdb: null },
    { key: "paramount", name: "Paramount+",  bg: "linear-gradient(135deg,#0064ff,#0033a0)", match: /paramount/i, ids: ["com.cbs-ent.paramountplus", "com.paramountplus.app"], tmdb: 531 },
    { key: "appletv",   name: "Apple TV",    bg: "linear-gradient(135deg,#2b2b2e,#000)", match: /apple ?tv/i, ids: ["com.apple.appletv"], tmdb: 350 },
    { key: "crunchy",   name: "Crunchyroll", bg: "linear-gradient(135deg,#f47521,#d9541e)", match: /crunchyroll/i, ids: ["crunchyroll", "com.crunchyroll.crunchyroll"], tmdb: 283 }
  ];
  var SVC_BY_KEY = {};
  SERVICES.forEach(function (s) { SVC_BY_KEY[s.key] = s; });

  var CARD_W = { svc: 300, poster: 220, app: 200 };
  var CARD_GAP = 32;
  var VISIBLE_W = 1920 - 96 * 2;

  var rows = [];          // { id, title, note, kind, items, focus, el, track }
  var rowIdx = 0;
  var launchPoints = null; // null = a TV não informou (prévia ou sem permissão)

  /* ---------------- utilidades ---------------- */
  function $(id) { return document.getElementById(id); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function getJSON(k, dflt) { try { return JSON.parse(get(k)) || dflt; } catch (e) { return dflt; } }

  var toastTimer;
  function toast(text, ms) {
    var t = $("toast");
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, ms || 2500);
  }

  /* ---------------- serviços do sistema (Luna) ---------------- */
  function luna(uri, params, cb) {
    if (typeof PalmServiceBridge === "undefined") { cb({ returnValue: false, errorText: "preview" }); return; }
    var bridge = new PalmServiceBridge();
    bridge.onservicecallback = function (msg) {
      var res;
      try { res = JSON.parse(msg); } catch (e) { res = { returnValue: false, errorText: "resposta inválida" }; }
      cb(res);
    };
    bridge.call(uri, JSON.stringify(params || {}));
  }

  function loadLaunchPoints(cb) {
    luna("luna://com.webos.applicationManager/listLaunchPoints", {}, function (res) {
      if (res.returnValue && res.launchPoints) {
        launchPoints = res.launchPoints.filter(function (lp) { return lp.id !== "com.briam.streamhub"; });
        SERVICES.forEach(function (s) {
          for (var i = 0; i < launchPoints.length; i++) {
            if (s.match.test(launchPoints[i].title || "")) { s.appId = launchPoints[i].id; break; }
          }
        });
      }
      cb();
    });
  }

  function isInstalled(svc) { return launchPoints === null || !!svc.appId; }

  function launchIds(ids, label, onFail) {
    var i = 0;
    (function next() {
      if (i >= ids.length) { onFail(); return; }
      var id = ids[i++];
      luna("luna://com.webos.applicationManager/launch", { id: id }, function (res) {
        if (res.returnValue) return;
        if (res.errorText === "preview") { toast("Prévia no navegador: na TV, isto abriria " + label + " (" + id + ").", 3500); return; }
        next();
      });
    })();
  }

  function openService(svc, extraMsg) {
    set(STORE.last, svc.key);
    var ids = svc.appId ? [svc.appId].concat(svc.ids) : svc.ids;
    toast(extraMsg || ("Abrindo " + svc.name + "…"), extraMsg ? 5000 : 2000);
    launchIds(ids, svc.name, function () {
      toast(svc.name + " não está instalado. Instale pela LG Content Store e faça login uma vez no app oficial.", 6000);
    });
  }

  /* ---------------- catálogo (TMDB) ---------------- */
  function tmdb(path, cb) {
    var url = "https://api.themoviedb.org/3" + path + (path.indexOf("?") < 0 ? "?" : "&") +
      "api_key=" + encodeURIComponent(CFG.TMDB_API_KEY) + "&language=" + (CFG.LANGUAGE || "pt-BR");
    var xhr = new XMLHttpRequest();
    xhr.open("GET", url);
    xhr.timeout = 15000;
    xhr.onload = function () {
      var data = null;
      if (xhr.status === 200) { try { data = JSON.parse(xhr.responseText); } catch (e) {} }
      cb(data, xhr.status);
    };
    xhr.onerror = xhr.ontimeout = function () { cb(null, 0); };
    xhr.send();
  }

  function toItem(r, type, svcKey) {
    var date = r.release_date || r.first_air_date || "";
    return {
      uid: type + ":" + r.id, svc: svcKey, type: type,
      title: r.title || r.name || "", year: date.slice(0, 4),
      rating: r.vote_average ? Math.round(r.vote_average * 10) / 10 : null,
      overview: (r.overview || "").slice(0, 260), poster: r.poster_path || null
    };
  }

  function fetchProvider(svc, cb) {
    var region = CFG.REGION || "BR";
    var q = "?sort_by=popularity.desc&watch_region=" + region + "&with_watch_providers=" + svc.tmdb +
      "&with_watch_monetization_types=flatrate";
    var out = { movie: [], tv: [] }, pending = 2, status = 200;
    ["movie", "tv"].forEach(function (type) {
      tmdb("/discover/" + type + q, function (data, st) {
        if (data && data.results) out[type] = data.results.map(function (r) { return toItem(r, type, svc.key); });
        else status = st;
        if (--pending === 0) {
          var merged = [], n = CFG.ITEMS_PER_ROW || 16;
          for (var i = 0; merged.length < n && (i < out.movie.length || i < out.tv.length); i++) {
            if (out.tv[i]) merged.push(out.tv[i]);
            if (out.movie[i] && merged.length < n) merged.push(out.movie[i]);
          }
          cb(merged, status);
        }
      });
    });
  }

  function loadCatalog(force, cb) {
    if (DEMO) { cb(demoCatalog()); return; }
    if (!CFG.TMDB_API_KEY) { cb(null); return; }
    var cache = getJSON(STORE.cache, null);
    var maxAge = (CFG.CACHE_HOURS || 12) * 3600 * 1000;
    if (!force && cache && Date.now() - cache.at < maxAge) { cb(cache.data); return; }

    var targets = SERVICES.filter(function (s) { return s.tmdb && isInstalled(s); });
    var data = {}, pending = targets.length, authError = false;
    if (!pending) { cb({}); return; }
    targets.forEach(function (svc) {
      fetchProvider(svc, function (items, status) {
        if (status === 401) authError = true;
        data[svc.key] = items;
        if (--pending === 0) {
          if (authError) toast("Chave do TMDB recusada. Confira TMDB_API_KEY em config.js.", 6000);
          else set(STORE.cache, JSON.stringify({ at: Date.now(), data: data }));
          cb(data);
        }
      });
    });
  }

  /* ---------------- Minha lista ---------------- */
  function myList() { return getJSON(STORE.list, []); }
  function inMyList(uid) { return myList().some(function (it) { return it.uid === uid; }); }
  function toggleMyList(item) {
    var list = myList(), was = inMyList(item.uid);
    list = list.filter(function (it) { return it.uid !== item.uid; });
    if (!was) list.unshift(item);
    set(STORE.list, JSON.stringify(list.slice(0, 60)));
    toast(was ? "Removido da Minha lista" : "Adicionado à Minha lista");
    return !was;
  }

  /* ---------------- montagem das fileiras ---------------- */
  function buildRows(catalog) {
    var last = get(STORE.last);
    var svcItems = SERVICES.slice().sort(function (a, b) {
      return (isInstalled(b) ? 1 : 0) - (isInstalled(a) ? 1 : 0);
    });
    var out = [{ id: "svc", title: "Seus streamings", kind: "svc", items: svcItems }];

    var list = myList();
    if (list.length) out.push({ id: "mylist", title: "Minha lista", kind: "poster", items: list });

    if (catalog) {
      SERVICES.forEach(function (s) {
        var items = catalog[s.key];
        if (items && items.length) out.push({ id: "c-" + s.key, title: "Em alta · " + s.name, kind: "poster", items: items });
      });
    } else {
      out.push({ id: "nocat", title: "Em alta nos seus streamings", kind: "empty",
        items: [], note: "Coloque uma chave gratuita do TMDB em config.js para ver os lançamentos de cada serviço aqui." });
    }

    if (launchPoints && launchPoints.length) {
      out.push({ id: "apps", title: "Todos os apps", note: launchPoints.length + " instalados", kind: "app", items: launchPoints });
    }

    out.forEach(function (r) { r.focus = 0; });
    out[0].items.forEach(function (s, i) { if (s.key === last && isInstalled(s)) out[0].focus = i; });
    return out;
  }

  function cardFor(row, item) {
    var el = document.createElement("div");
    el.className = "card " + row.kind;
    if (row.kind === "svc") {
      el.style.background = item.bg;
      if (item.fg) el.style.color = item.fg;
      if (!isInstalled(item)) el.classList.add("missing");
      el.innerHTML = '<div class="logo"></div><div class="hint"></div>';
      el.querySelector(".logo").textContent = item.name;
      el.querySelector(".hint").textContent = isInstalled(item) ? "Abrir" : "Não instalado";
      if (item.key === get(STORE.last)) el.insertAdjacentHTML("afterbegin", '<div class="badge">Último</div>');
    } else if (row.kind === "poster") {
      var svc = SVC_BY_KEY[item.svc] || {};
      el.style.setProperty("--bg", svc.bg || "#1c2230");
      el.style.setProperty("--fg", svc.fg || "#fff");
      el.innerHTML = '<div class="ph"></div><span class="tag"></span>';
      el.querySelector(".ph").textContent = item.title;
      el.querySelector(".tag").textContent = svc.name || "";
      if (inMyList(item.uid)) el.insertAdjacentHTML("beforeend", '<div class="star">★</div>');
    } else if (row.kind === "app") {
      el.innerHTML = '<img alt=""><div class="name"></div>';
      el.querySelector("img").setAttribute("data-src", item.icon || "");
      el.querySelector(".name").textContent = item.title;
    }
    return el;
  }

  function render() {
    var root = $("rows");
    root.innerHTML = "";
    rows.forEach(function (row) {
      var sec = document.createElement("section");
      sec.className = "row";
      var h = document.createElement("h2");
      h.textContent = row.title;
      if (row.note && row.kind !== "empty") { var sm = document.createElement("small"); sm.textContent = row.note; h.appendChild(sm); }
      sec.appendChild(h);
      if (row.kind === "empty") {
        var p = document.createElement("p"); p.className = "empty"; p.textContent = row.note; sec.appendChild(p);
      } else {
        var track = document.createElement("div");
        track.className = "track";
        row.cards = row.items.map(function (it) { var c = cardFor(row, it); track.appendChild(c); return c; });
        sec.appendChild(track);
        row.track = track;
      }
      row.el = sec;
      root.appendChild(sec);
    });
    if (rows[rowIdx] && rows[rowIdx].kind === "empty") rowIdx = 0;
    update();
  }

  /* Só baixa imagens perto do foco: poupa rede, memória e CPU da TV. */
  function loadImagesNear() {
    for (var r = Math.max(0, rowIdx - 1); r <= Math.min(rows.length - 1, rowIdx + 2); r++) {
      var row = rows[r];
      if (!row.cards) continue;
      var from = Math.max(0, row.focus - 2), to = Math.min(row.cards.length - 1, row.focus + 9);
      for (var i = from; i <= to; i++) {
        var card = row.cards[i];
        if (card.getAttribute("data-loaded")) continue;
        card.setAttribute("data-loaded", "1");
        if (row.kind === "poster" && row.items[i].poster) {
          var img = new Image();
          img.alt = "";
          img.onload = (function (c, im) { return function () { c.insertBefore(im, c.firstChild); var ph = c.querySelector(".ph"); if (ph) ph.style.display = "none"; }; })(card, img);
          img.src = IMG_BASE + row.items[i].poster;
        } else if (row.kind === "app") {
          var ic = card.querySelector("img");
          if (ic.getAttribute("data-src")) ic.src = ic.getAttribute("data-src");
          else ic.style.display = "none";
        }
      }
    }
  }

  function update() {
    rows.forEach(function (row, r) {
      if (!row.cards) return;
      row.cards.forEach(function (c, i) { c.classList.toggle("focused", r === rowIdx && i === row.focus); });
      var step = CARD_W[row.kind] + CARD_GAP;
      var perScreen = Math.floor(VISIBLE_W / step);
      var maxShift = Math.max(0, row.cards.length - perScreen);
      var shift = Math.min(maxShift, Math.max(0, row.focus - (perScreen - 2)));
      row.track.style.transform = "translateX(" + (-shift * step) + "px)";
    });
    var cur = rows[rowIdx];
    var y = rowIdx === 0 ? 0 : cur.el.offsetTop - 10;
    $("rows").style.transform = "translateY(" + (-y) + "px)";
    showDetails();
    loadImagesNear();
  }

  function showDetails() {
    var d = $("details"), row = rows[rowIdx];
    if (row.kind !== "poster") { d.classList.remove("show"); d.innerHTML = ""; return; }
    var it = row.items[row.focus];
    d.innerHTML = "<b></b> <span class='meta'></span><div class='ov'></div>";
    d.querySelector("b").textContent = it.title;
    var meta = [it.year, it.type === "tv" ? "Série" : "Filme", it.rating ? "★ " + it.rating : "",
      (SVC_BY_KEY[it.svc] || {}).name].filter(Boolean).join(" · ");
    d.querySelector(".meta").textContent = " " + meta;
    d.querySelector(".ov").textContent = it.overview || "";
    d.classList.add("show");
  }

  function move(dr, dc) {
    if (dr) {
      var r = rowIdx;
      do { r += dr; } while (rows[r] && rows[r].kind === "empty");
      if (!rows[r]) return;
      var oldRow = rows[rowIdx], newRow = rows[r];
      // mantém a coluna visualmente parecida ao trocar de fileira
      var ratio = CARD_W[oldRow.kind] / CARD_W[newRow.kind];
      newRow.focus = Math.min(newRow.items.length - 1, Math.round(oldRow.focus * ratio));
      rowIdx = r;
    } else {
      var row = rows[rowIdx], f = row.focus + dc;
      if (f < 0 || f >= row.items.length) return;
      row.focus = f;
    }
    update();
  }

  function activate() {
    var row = rows[rowIdx], it = row.items[row.focus];
    if (row.kind === "svc") openService(it);
    else if (row.kind === "app") {
      luna("luna://com.webos.applicationManager/launch", { id: it.id }, function (res) {
        if (!res.returnValue) toast("Não foi possível abrir " + it.title + ".");
      });
    } else if (row.kind === "poster") {
      var svc = SVC_BY_KEY[it.svc];
      // Os apps de streaming não aceitam abrir um título por nome vindo de fora, então o hub
      // abre o serviço certo e mostra o que procurar.
      if (svc) openService(svc, "Abrindo " + svc.name + " · procure por “" + it.title + "”");
    }
  }

  function toggleFocusedInList() {
    var row = rows[rowIdx];
    if (row.kind !== "poster") { toast("Selecione um filme ou série para usar a Minha lista."); return; }
    var it = row.items[row.focus], keepUid = it.uid, keepRow = row.id;
    toggleMyList(it);
    rows = buildRows(currentCatalog);
    rowIdx = 0;
    for (var r = 0; r < rows.length; r++) {
      if (rows[r].id !== keepRow) continue;
      rowIdx = r;
      for (var i = 0; i < rows[r].items.length; i++) if (rows[r].items[i].uid === keepUid) rows[r].focus = i;
      if (rows[r].focus >= rows[r].items.length) rows[r].focus = Math.max(0, rows[r].items.length - 1);
    }
    if (!rows[rowIdx] || !rows[rowIdx].items.length) rowIdx = 0;
    render();
  }

  var currentCatalog = null;
  function refresh(force) {
    if (force) toast("Atualizando o catálogo…");
    loadCatalog(force, function (catalog) {
      currentCatalog = catalog;
      var keepId = rows[rowIdx] && rows[rowIdx].id;
      rows = buildRows(catalog);
      rowIdx = 0;
      rows.forEach(function (r, i) { if (r.id === keepId) rowIdx = i; });
      render();
    });
  }

  /* ---------------- controle remoto ---------------- */
  document.addEventListener("keydown", function (e) {
    switch (e.keyCode) {
      case 37: move(0, -1); break;
      case 39: move(0, 1); break;
      case 38: move(-1, 0); break;
      case 40: move(1, 0); break;
      case 13: activate(); break;
      case 405: case 89: toggleFocusedInList(); break; // amarelo (ou Y no teclado)
      case 406: case 66: refresh(true); break;         // azul (ou B no teclado)
      case 461: case 8:                                // Voltar
        if (window.webOSSystem && webOSSystem.platformBack) webOSSystem.platformBack();
        else window.close();
        break;
      default: return;
    }
    e.preventDefault();
  });

  /* ---------------- relógio (pausa quando o hub não está visível) ---------------- */
  var clockTimer = null;
  function tick() {
    var d = new Date();
    $("clock").textContent = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2);
    $("date").textContent = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
  }
  function startClock() { tick(); if (!clockTimer) clockTimer = setInterval(tick, 15000); }
  function stopClock() { clearInterval(clockTimer); clockTimer = null; }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopClock();
    else { startClock(); refreshIfStale(); }
  });
  function refreshIfStale() {
    var cache = getJSON(STORE.cache, null);
    if (CFG.TMDB_API_KEY && cache && Date.now() - cache.at > (CFG.CACHE_HOURS || 12) * 3600 * 1000) refresh(false);
  }

  /* ---------------- dados de demonstração (?demo) ---------------- */
  function demoCatalog() {
    var t = {
      netflix: ["Stranger Things", "Round 6", "Wandinha", "Bridgerton", "Cidade Invisível", "La Casa de Papel", "Sintonia", "Dark"],
      prime: ["The Boys", "Reacher", "Invencível", "Fallout", "Os Anéis de Poder", "Jack Ryan", "Cangaço Novo", "Citadel"],
      disney: ["Andor", "O Urso", "Loki", "The Mandalorian", "Percy Jackson", "Xógum", "Divertida Mente 2", "Moana 2"],
      max: ["The Last of Us", "A Casa do Dragão", "The White Lotus", "Duna: Parte 2", "Pinguim", "Succession", "Euphoria", "True Detective"],
      globoplay: ["Vale Tudo", "Os Outros", "Arcanjo Renegado", "Todas as Flores", "Justiça", "Rensga Hits!", "Verdades Secretas", "Anderson Spider Silva"]
    };
    var out = {};
    Object.keys(t).forEach(function (k) {
      out[k] = t[k].map(function (title, i) {
        return { uid: "demo:" + k + i, svc: k, type: i % 3 ? "tv" : "movie", title: title, year: "202" + (i % 6),
          rating: 7 + (i % 3) / 2, overview: "Exemplo de sinopse para a prévia do Stream Hub.", poster: null };
      });
    });
    return out;
  }

  /* ---------------- início ---------------- */
  if (CFG.LITE_MODE !== false) document.body.classList.add("lite");
  startClock();
  loadLaunchPoints(function () {
    if (DEMO && !launchPoints) {
      launchPoints = [];
      SERVICES.forEach(function (s, i) { if (i < 5) { s.appId = s.ids[0]; launchPoints.push({ id: s.ids[0], title: s.name }); } });
      ["YouTube", "Spotify", "Navegador", "LG Channels", "Galeria"].forEach(function (n) { launchPoints.push({ id: n, title: n }); });
      SVC_BY_KEY.youtube.appId = "youtube.leanback.v4";
    }
    refresh(false);
  });
})();
