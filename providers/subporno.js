// Subporno.net — provider NSFW para Zangetsu v1.2.0
// Más secciones, paginación (Ver todo) y géneros desde tags

var SOURCE_ID = (typeof __SOURCE_ID !== 'undefined' && __SOURCE_ID)
  ? String(__SOURCE_ID) : 'subporno';

var SITE = 'https://subporno.net';
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// Filas de la home: id estable + URL de listado
var HOME_ROWS = [
  { id: 'recent',   title: 'Recientes',    path: '/?sort=recent' },
  { id: 'views',    title: 'Más vistos',   path: '/?sort=views' },
  { id: 'milf',     title: 'MILF',         path: '/search?tags=MILF' },
  { id: 'hermanastra', title: 'Hermanastra', path: '/search?tags=Hermanastra' },
  { id: 'madrastra', title: 'Madrastra',   path: '/search?tags=Madrastra' },
  { id: 'joven',    title: 'Joven',        path: '/search?tags=Joven' },
  { id: 'rubia',    title: 'Rubia',        path: '/search?tags=Rubia' },
  { id: 'tetas',    title: 'Tetas Grandes', path: '/search?tags=Tetas%20Grandes' },
  { id: 'anal',     title: 'Anal',         path: '/search?tags=Anal' },
  { id: 'interracial', title: 'Interracial', path: '/search?tags=Interracial' }
];

function getInfo() {
  return {
    name: 'Subporno',
    lang: 'es',
    baseUrl: SITE,
    logo: SITE + '/static/logoweb.png',
    type: 'movie',
    version: '1.2.2'
  };
}

function _get(url, ref) {
  return fetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': ref || SITE + '/',
      'Accept-Language': 'es-ES,es;q=0.9'
    }
  }).then(function (r) { return r.body || ''; })
    .catch(function () { return ''; });
}

function _text(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/^\s+|\s+$/g, '');
}

function _b64decode(str) {
  try {
    if (typeof base64ToBytes === 'function') {
      var bytes = base64ToBytes(str);
      var out = '';
      for (var i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
      return out;
    }
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    str = String(str).replace(/[^A-Za-z0-9+/=]/g, '');
    var output = '';
    var i = 0;
    while (i < str.length) {
      var enc1 = chars.indexOf(str.charAt(i++));
      var enc2 = chars.indexOf(str.charAt(i++));
      var enc3 = chars.indexOf(str.charAt(i++));
      var enc4 = chars.indexOf(str.charAt(i++));
      var chr1 = (enc1 << 2) | (enc2 >> 4);
      var chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
      var chr3 = ((enc3 & 3) << 6) | enc4;
      output += String.fromCharCode(chr1);
      if (enc3 !== 64) output += String.fromCharCode(chr2);
      if (enc4 !== 64) output += String.fromCharCode(chr3);
    }
    return output;
  } catch (e) { return ''; }
}

function _pageUrl(path, page) {
  var p = page && page > 1 ? page : 1;
  if (p <= 1) return SITE + path;
  if (path.indexOf('?') >= 0) return SITE + path + '&page=' + p;
  return SITE + path + (path.slice(-1) === '/' ? '' : '') + '?page=' + p;
}

// Extrae tarjetas + tags visibles en cada card
function _cards(html) {
  var out = [], seen = {};
  var blocks = String(html || '').split(/class="[^"]*catalog-cover[^"]*"/i);
  for (var i = 1; i < blocks.length; i++) {
    var b = blocks[i];
    var href = (b.match(/href="(\/(?:videos|vip)\/[^"]+)"/i) || [])[1];
    if (!href || seen[href]) continue;
    seen[href] = 1;

    var img = (b.match(/(?:src|data-src)="([^"]+)"/i) || [])[1];
    var title = (b.match(/>([^<]{3,140})</) || [])[1];
    var id = href.replace(/^\/(?:videos|vip)\//, '').replace(/\/$/, '');

    // tags en la card (enlaces a /search?tags=...)
    var genres = [], gm, gre = /\/search\?tags=([^"&]+)/gi;
    while ((gm = gre.exec(b)) !== null) {
      var t = decodeURIComponent(gm[1].replace(/\+/g, ' '));
      if (t && genres.indexOf(t) < 0) genres.push(t);
    }

    out.push({
      id: id,
      url: href,
      title: _text(title) || id.replace(/-/g, ' '),
      cover: img ? (img.indexOf('http') === 0 ? img : SITE + img) : null,
      type: 'movie',
      sourceId: SOURCE_ID,
      genres: genres
    });
  }
  return out;
}

function search(query, page) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var p = page && page > 1 ? page : 1;
  // si parece un tag conocido, priorizar búsqueda por tag
  var url = SITE + '/search?q=' + encodeURIComponent(q) + (p > 1 ? '&page=' + p : '');
  return _get(url).then(_cards).catch(function () { return []; });
}

function getHome() {
  return Promise.all(HOME_ROWS.map(function (row) {
    return _get(_pageUrl(row.path, 1)).then(function (html) {
      return { title: row.title, id: row.id, items: _cards(html) };
    }).catch(function () {
      return { title: row.title, id: row.id, items: [] };
    });
  })).then(function (rows) {
    return rows.filter(function (r) { return r.items && r.items.length; });
  }).catch(function () { return []; });
}

// "Ver todo" / scroll infinito de una fila
function getHomePage(rowId, page) {
  var row = null;
  for (var i = 0; i < HOME_ROWS.length; i++) {
    if (HOME_ROWS[i].id === rowId) { row = HOME_ROWS[i]; break; }
  }
  if (!row) return Promise.resolve([]);
  var p = page && page > 1 ? page : 1;
  return _get(_pageUrl(row.path, p)).then(_cards).catch(function () { return []; });
}

function getCatalog(page) {
  return getHomePage('recent', page);
}

function getDetail(url) {
  var path = String(url || '');
  if (path.indexOf('http') !== 0 && path.charAt(0) !== '/') path = '/videos/' + path;
  var full = path.indexOf('http') === 0 ? path : SITE + path;

  return _get(full).then(function (html) {
    if (!html || html.length < 400) {
      return _get(SITE + '/vip/' + path.replace(/^.*\//, '')).then(function (h2) {
        return h2 || html;
      });
    }
    return html;
  }).then(function (html) {
    var title = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]
      || (html.match(/"name"\s*:\s*"([^"]+)"/) || [])[1]
      || path.split('/').pop().replace(/-/g, ' ');
    title = _text(title);

    var cover = (html.match(/"thumbnailUrl"\s*:\s*"([^"]+)"/) || [])[1]
      || (html.match(/og:image["']\s+content=["']([^"']+)/i) || [])[1]
      || null;

    // géneros = tags del detalle
    var genres = [], gm, gre = /\/search\?tags=([^"&]+)/gi;
    while ((gm = gre.exec(html)) !== null) {
      var t = decodeURIComponent(gm[1].replace(/\+/g, ' '));
      if (t && genres.indexOf(t) < 0) genres.push(t);
    }
    // también modelos como "studios"/info extra si quieres
    var models = [], mm, mre = /href="\/models\/([^"]+)"[^>]*>([^<]+)</gi;
    while ((mm = mre.exec(html)) !== null) {
      var name = _text(mm[2]);
      if (name && models.indexOf(name) < 0) models.push(name);
    }

    var id = path.replace(/^.*\/(?:videos|vip)\//, '').replace(/\/$/, '');
    return {
      id: id,
      url: path,
      title: title,
      cover: cover,
      description: models.length ? ('Modelos: ' + models.join(', ')) : '',
      genres: genres,
      type: 'movie',
      sourceId: SOURCE_ID,
      episodes: [{
        id: id,
        number: 1,
        title: title,
        url: 'subporno://' + id
      }]
    };
  });
}

function getEpisodes(url) {
  return getDetail(url).then(function (d) { return d.episodes || []; });
}

// ── Extractores Voe / Streamtape (igual que v1.1) ─────────
function _rot13(s) {
  return String(s).replace(/[A-Za-z]/g, function (c) {
    var base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

function _voeDecrypt(encoded) {
  try {
    var v = _rot13(encoded);
    var patterns = ['@$', '^^', '~@', '%?', '*~', '!!', '#&'];
    for (var i = 0; i < patterns.length; i++) v = v.split(patterns[i]).join('_');
    v = v.replace(/_/g, '');
    v = _b64decode(v);
    var shifted = '';
    for (var j = 0; j < v.length; j++) shifted += String.fromCharCode(v.charCodeAt(j) - 3);
    v = shifted.split('').reverse().join('');
    v = _b64decode(v);
    return JSON.parse(v);
  } catch (e) { return null; }
}

function _extractVoe(embedUrl) {
  return _get(embedUrl, embedUrl).then(function (html) {
    var redir = (html.match(/window\.location\.href\s*=\s*['"]([^'"]+)['"]/) || [])[1];
    var p = redir ? _get(redir, embedUrl) : Promise.resolve(html);
    return p.then(function (page) {
      var m = page.match(/<script[^>]*type=["']application\/json["'][^>]*>\s*\[\s*"([^"]+)"\s*\]\s*<\/script>/i)
        || page.match(/\[\s*"([A-Za-z0-9+\/_=@$~%?*!#&^.-]{80,})"\s*\]/);
      if (!m) {
        var plain = (page.match(/https?:\/\/[^"'\s]+\.m3u8[^"'\s]*/i) || [])[0];
        if (plain) {
          return [{ url: plain, label: 'Voe HLS', quality: 'auto', container: 'hls',
            headers: { Referer: 'https://voe.sx/', Origin: 'https://voe.sx' } }];
        }
        return [];
      }
      var data = _voeDecrypt(m[1]);
      if (!data) return [];
      var out = [];
      if (data.source) {
        out.push({ url: data.source, label: 'Voe HLS', quality: 'auto', container: 'hls',
          headers: { Referer: 'https://voe.sx/', Origin: 'https://voe.sx' } });
      }
      if (data.direct_access_url) {
        out.push({ url: data.direct_access_url, label: 'Voe MP4', quality: 'auto', container: 'mp4',
          headers: { Referer: embedUrl } });
      }
      return out;
    });
  }).catch(function () { return []; });
}

function _extractStreamtape(embedUrl) {
  return _get(embedUrl, embedUrl).then(function (html) {
    var line = null;
    var scripts = html.split(/<script[^>]*>/i);
    for (var i = 0; i < scripts.length; i++) {
      if (/botlink|ideoolink/i.test(scripts[i]) && /innerHTML/i.test(scripts[i])) {
        line = scripts[i]; break;
      }
    }
    if (!line) {
      var g = (html.match(/(\/\/streamtape[^"'\s]*get_video[^"'\s]*)/i) || [])[1];
      if (g) {
        var u = (g.indexOf('http') === 0 ? g : 'https:' + g);
        if (u.indexOf('stream=1') < 0) u += (u.indexOf('?') >= 0 ? '&' : '?') + 'stream=1';
        return [{ url: u, label: 'Streamtape', quality: 'auto', container: 'mp4',
          headers: { Referer: embedUrl } }];
      }
      return [];
    }
    var m = line.match(/innerHTML\s*=\s*(.+?);/);
    if (!m) return [];
    var expr = m[1];
    var parts = expr.match(/['"]([^'"]+)['"]/g) || [];
    var path = '';
    for (var j = 0; j < parts.length; j++) path += parts[j].replace(/^['"]|['"]$/g, '');
    var sub = expr.match(/\.substring\((\d+)\)/g) || [];
    for (var k = 0; k < sub.length; k++) {
      var n = parseInt((sub[k].match(/\d+/) || ['0'])[0], 10);
      path = path.substring(n);
    }
    if (!path) return [];
    if (path.indexOf('//') === 0) path = 'https:' + path;
    if (path.indexOf('http') !== 0) path = 'https://streamtape.com' + path;
    if (path.indexOf('stream=1') < 0) path += (path.indexOf('?') >= 0 ? '&' : '?') + 'stream=1';
    return [{ url: path, label: 'Streamtape', quality: 'auto', container: 'mp4',
      headers: { Referer: embedUrl } }];
  }).catch(function () { return []; });
}

// ── Firestream ──────────────────────────────────────────────────────────────
// No hay documentación pública, así que se prueban varias vías en orden:
//   1) un m3u8/mp4 suelto en el HTML del embed
//   2) rutas /api/ que aparezcan en el propio HTML
//   3) rutas habituales: /api/videos/{slug}[/cold-restore|/stream|/playlist|/sources]
// Si todo falla, se devuelve el embed con el motivo en la etiqueta.
function _fsOrigin(u) {
  return (String(u || '').match(/^(https?:\/\/[^\/]+)/i) || [])[1] || 'https://firestream.to';
}

function _fsFindMedia(text) {
  var t = String(text || '').replace(/\\\//g, '/').replace(/\\u0026/g, '&').replace(/&amp;/g, '&');
  var m = t.match(/https?:\/\/[^\s"'<>\\]+\.(?:m3u8|mp4)(?:\?[^\s"'<>\\]*)?/i);
  return m ? m[0] : null;
}

// Recorre un JSON buscando cualquier valor que sea un .m3u8/.mp4 (absoluto o relativo).
function _fsWalk(o, depth) {
  if (o === null || o === undefined || depth > 6) return null;
  if (typeof o === 'string') {
    return /\.(?:m3u8|mp4)(?:\?|$)/i.test(o) && /^(?:https?:)?\/\/|^\//.test(o) ? o : null;
  }
  if (typeof o !== 'object') return null;
  var keys = Object.keys(o), r;
  for (var i = 0; i < keys.length; i++) {
    r = _fsWalk(o[keys[i]], depth + 1);
    if (r) return r;
  }
  return null;
}

function _fsAbs(u, origin) {
  u = String(u || '').replace(/\\\//g, '/');
  if (u.indexOf('//') === 0) return 'https:' + u;
  if (u.charAt(0) === '/') return origin + u;
  return u;
}

function _extractFirestream(embedUrl) {
  var origin = _fsOrigin(embedUrl);
  var trace = [];

  function embedFallback() {
    var why = trace.join('; ');
    if (why.length > 110) why = why.substring(0, 110);
    return [{ url: embedUrl, label: 'Firestream Embed' + (why ? ' [' + why + ']' : ''),
      quality: 'auto', container: 'embed', headers: { Referer: SITE + '/' } }];
  }
  function stream(u) {
    u = _fsAbs(u, origin);
    var hls = /\.m3u8(\?|$)/i.test(u);
    return [{ url: u, label: hls ? 'Firestream HLS' : 'Firestream', quality: 'auto',
      container: hls ? 'hls' : 'mp4',
      headers: { 'User-Agent': UA, 'Referer': origin + '/', 'Origin': origin } }];
  }

  return _get(embedUrl, SITE + '/').then(function (html) {
    trace.push('página ' + html.length);
    var direct = _fsFindMedia(html);
    if (direct) return stream(direct);

    var slug = ((html.match(/"slug"\s*:\s*"([^"]+)"/) || [])[1]
      || (embedUrl.match(/\/(?:e|embed|v|d)\/([A-Za-z0-9_\-]+)/) || [])[1]
      || (embedUrl.match(/\/([A-Za-z0-9_\-]+)\/?(?:\?.*)?$/) || [])[1] || '').trim();
    if (!slug) { trace.push('sin slug'); return embedFallback(); }

    // Candidatos: primero lo que el propio HTML menciona, luego los habituales.
    var cands = [], seen = {};
    function add(p) { if (p && !seen[p]) { seen[p] = 1; cands.push(p); } }
    var re = /["'`](\/api\/[A-Za-z0-9_\-\/\.]+)["'`]/g, m;
    while ((m = re.exec(html)) !== null) {
      var p = m[1].replace(/\/$/, '');
      add(/\/$/.test(m[1]) || /\/(videos?|files?|sources?)$/.test(p) ? p + '/' + slug : p);
    }
    var base = '/api/videos/' + encodeURIComponent(slug);
    add(base); add(base + '/cold-restore'); add(base + '/stream');
    add(base + '/playlist'); add(base + '/sources');
    cands = cands.slice(0, 9);

    function tryPost(path) {
      return fetch(origin + path, {
        method: 'POST',
        headers: { 'User-Agent': UA, 'Referer': embedUrl, 'Accept': 'application/json' }
      }).then(function (r) { return r.body || ''; }).catch(function () { return ''; });
    }

    function next(i) {
      if (i >= cands.length) return Promise.resolve(embedFallback());
      var path = cands[i];
      return _get(origin + path, embedUrl).then(function (body) {
        var st = null;
        try { st = JSON.parse(body || 'null'); } catch (e) { /* no era JSON */ }
        var found = _fsWalk(st, 0) || _fsFindMedia(body);
        if (found) return stream(found);
        trace.push(path.replace('/api/videos/', '…/').substring(0, 28) + ' ' +
          (String(body || '').replace(/\s+/g, ' ').substring(0, 22) || 'vacío'));
        // Algunos endpoints solo encolan con POST.
        if (/cold-restore|restore|queue/.test(path)) {
          return tryPost(path).then(function (b2) {
            var st2 = null;
            try { st2 = JSON.parse(b2 || 'null'); } catch (e) { /* ignorar */ }
            var f2 = _fsWalk(st2, 0) || _fsFindMedia(b2);
            if (f2) return stream(f2);
            trace.push('POST ' + (String(b2 || '').replace(/\s+/g, ' ').substring(0, 22) || 'vacío'));
            return next(i + 1);
          });
        }
        return next(i + 1);
      }).catch(function () { return next(i + 1); });
    }
    return next(0);
  }).catch(function () { trace.push('error'); return embedFallback(); });
}

function getVideoSources(episodeUrl) {
  var slug = String(episodeUrl || '')
    .replace(/^subporno:\/\//, '')
    .replace(/^.*\/(?:videos|vip)\//, '')
    .replace(/\/$/, '');
  if (!slug) return Promise.reject(new Error('Subporno: slug inválido'));

  return _get(SITE + '/videos/' + slug).then(function (html) {
    if (!html || html.length < 400) return _get(SITE + '/vip/' + slug);
    return html;
  }).then(function (html) {
    var embeds = [], seen = {};
    // data-embed-url y data-provider-label pueden ir en cualquier orden.
    var re = /<[^>]+data-embed-url="(https?:\/\/[^"]+)"[^>]*>/gi;
    var m;
    while ((m = re.exec(html)) !== null) {
      var tag = m[0], url = m[1];
      if (seen[url]) continue;
      seen[url] = 1;
      var label = ((tag.match(/data-provider-label="([^"]*)"/i) || [])[1] || '').trim();
      embeds.push({ url: url, label: label });
    }
    if (!embeds.length) {
      var emb = (html.match(/"embedUrl"\s*:\s*"(https?:\/\/[^"]+)"/) || [])[1];
      if (emb) embeds.push({ url: emb, label: '' });
    }
    if (!embeds.length) throw new Error('Subporno: no se encontraron embeds');

    return Promise.all(embeds.map(function (e) {
      var u = e.url.toLowerCase();
      if (/voe\.sx|donaldlineelse|charlestoughrace|tubeless|yip\.su/i.test(u)) return _extractVoe(e.url);
      if (/streamtape|strtape|streamta\./i.test(u)) return _extractStreamtape(e.url);
      if (/firestream\.to/i.test(u)) return _extractFirestream(e.url);
      var name = e.label ? e.label : 'Embed';
      return Promise.resolve([{
        url: e.url, label: 'Subporno ' + name, quality: 'auto',
        container: 'embed', headers: { Referer: SITE + '/' }
      }]);
    })).then(function (lists) {
      var all = [];
      for (var i = 0; i < lists.length; i++)
        for (var j = 0; j < lists[i].length; j++) all.push(lists[i][j]);
      if (!all.length) throw new Error('Subporno: extractores sin streams');
      return all;
    });
  });
}
