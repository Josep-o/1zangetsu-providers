// PnitoSub — provider NSFW para Zangetsu (pnitosub.com)
// Videos para adultos subtitulados en español. Port del plugin Lua v1.1.0.
// Servidores soportados: Streamtape y DoodStream (playmogo, dsvplay, etc.).
//
// Estructura del sitio (WordPress + Elementor):
//   /                         -> listado (paginación ?pnitosub_page=N o /page/N/)
//   /?s=<texto>               -> búsqueda
//   /<slug>/                  -> ficha del vídeo (los servidores van incrustados)
//   /<categoria>/             -> listado por categoría o actriz

var SOURCE_ID = (typeof __SOURCE_ID !== 'undefined' && __SOURCE_ID)
  ? String(__SOURCE_ID) : 'pnitosub';

var SITE = 'https://pnitosub.com';
var MAX_PAGE = 35;
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/124.0 Safari/537.36';

function getInfo() {
  return {
    name: 'PnitoSub',
    lang: 'es',
    baseUrl: SITE,
    logo: SITE + '/favicon.ico',
    type: 'movie',
    version: '1.0.4'
  };
}

// ── Utilidades ──────────────────────────────────────────────────────────────
function _get(url, ref, timeoutMs) {
  return fetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': ref || SITE + '/',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'es-ES,es;q=0.9'
    },
    timeoutMs: timeoutMs || 20000
  }).then(function (r) { return r.body || ''; })
    .catch(function () { return ''; });
}

// Una página real trae mucho más de 500 bytes; los errores del sitio no.
function _page(url, ref) {
  return _get(url, ref).then(function (html) {
    if (!html || html.length < 500) return '';
    if (html.indexOf('Not Acceptable') >= 0) return '';
    if (html.indexOf('Página no encontrada') >= 0 || html.indexOf('Page not found') >= 0) return '';
    return html;
  });
}

function _clean(u) {
  return String(u || '')
    .replace(/&amp;/g, '&').replace(/&#038;/g, '&')
    .replace(/\\\//g, '/')
    .replace(/^\s+|\s+$/g, '');
}

function _text(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#8211;|&ndash;|&mdash;/g, '-')
    .replace(/&#8217;|&#039;|&#39;|&apos;/g, "'")
    .replace(/&#8230;/g, '...')
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, function (_, n) {
      var c = parseInt(n, 10);
      return c >= 32 ? String.fromCharCode(c) : '';
    })
    .replace(/\s+/g, ' ')
    .replace(/^\s+|\s+$/g, '');
}

function _abs(href) {
  var h = _clean(href);
  if (!h) return '';
  if (/^https?:\/\//i.test(h)) return h;
  if (h.indexOf('//') === 0) return 'https:' + h;
  if (h.charAt(0) === '/') return SITE + h;
  return SITE + '/' + h;
}

function _host(url) {
  return ((String(url || '').match(/^https?:\/\/([^\/]+)/i) || [])[1] || '').toLowerCase();
}
function _origin(url) {
  return (String(url || '').match(/^(https?:\/\/[^\/]+)/i) || [])[1] || SITE;
}

function _b64decode(str) {
  var s = String(str || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  try {
    if (typeof base64ToBytes === 'function') {
      var bytes = base64ToBytes(s), out = '';
      for (var i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
      return out;
    }
  } catch (e) { /* cae al decodificador manual */ }
  try {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
    s = s.replace(/[^A-Za-z0-9+\/=]/g, '');
    var output = '', j = 0;
    while (j < s.length) {
      var e1 = chars.indexOf(s.charAt(j++)), e2 = chars.indexOf(s.charAt(j++));
      var e3 = chars.indexOf(s.charAt(j++)), e4 = chars.indexOf(s.charAt(j++));
      output += String.fromCharCode((e1 << 2) | (e2 >> 4));
      if (e3 !== 64 && e3 !== -1) output += String.fromCharCode(((e2 & 15) << 4) | (e3 >> 2));
      if (e4 !== 64 && e4 !== -1) output += String.fromCharCode(((e3 & 3) << 6) | e4);
    }
    return output;
  } catch (e2) { return ''; }
}

// ── Qué enlaces son vídeos y cuáles son menú ────────────────────────────────
var BLOCKED = {
  'actrices': 1, 'madre-hijo': 1, 'videos-porno-madre-hijo-subtitulados-espanol': 1,
  'padres-e-hijas': 1, 'hermanos': 1, 'anal': 1, 'cornudos': 1, 'negros-bbc': 1,
  'rubias': 1, 'jovencitas-adolescentes': 1, 'latina': 1, 'sirvientas-mucamas': 1,
  'moms-bang-teens': 1, 'pervmom': 1, 'analmom': 1, 'estudios-porno': 1,
  'videos-al-azar': 1, 'sitios-recomendados': 1, 'category': 1, 'page': 1, 'tag': 1,
  'author': 1, 'feed': 1, 'comments': 1, 'contact': 1, 'about': 1, 'privacy': 1,
  'legal-copyright-2257-compliance': 1, 'wp-json': 1, 'elementor-6118': 1
};

function _slugOf(url) {
  var m = String(url || '').match(/pnitosub\.com\/([A-Za-z0-9\-]+)\/?$/i);
  return m ? m[1].toLowerCase() : null;
}

function _isVideoUrl(url) {
  var slug = _slugOf(url);
  if (!slug || slug.length < 10) return false;
  if (BLOCKED[slug]) return false;
  if (slug.indexOf('wp-') === 0) return false;
  return true;
}

// ── Catálogo ────────────────────────────────────────────────────────────────
function _imgOf(tag) {
  tag = String(tag || '');
  var attrs = ['data-src', 'data-lazy-src', 'data-original', 'src'];
  for (var i = 0; i < attrs.length; i++) {
    var m = tag.match(new RegExp('\\s' + attrs[i] + '="([^"]+)"', 'i'));
    if (m && m[1] && m[1].indexOf('data:') !== 0) return m[1];
  }
  var ss = (tag.match(/data-srcset="([^"]+)"/i) || tag.match(/srcset="([^"]+)"/i) || [])[1];
  if (ss) {
    var best = null, bestW = 0, re = /(https?:\/\/[^\s,]+)\s+(\d+)w/g, x;
    while ((x = re.exec(ss)) !== null) {
      var w = parseInt(x[2], 10);
      if (w >= bestW) { bestW = w; best = x[1]; }
    }
    if (best) return best;
  }
  return null;
}

function _cards(html) {
  var out = [], seen = {};
  html = String(html || '');

  // Portadas: <a href="URL"><img ...></a>
  var covers = {}, m;
  var reCover = /<a[^>]*?href="([^"]+)"[^>]*>\s*(<img[^>]*>)/gi;
  while ((m = reCover.exec(html)) !== null) {
    var c = _imgOf(m[2]);
    if (c && !covers[m[1]]) covers[m[1]] = c;
  }

  // Títulos: <h3><a href="URL">Título</a></h3>
  var reTitle = /<h\d[^>]*>\s*<a[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  while ((m = reTitle.exec(html)) !== null) {
    var url = _abs(m[1]);
    if (!_isVideoUrl(url) || seen[url]) continue;
    var title = _text(m[2]);
    if (!title) continue;
    seen[url] = 1;
    var cv = covers[m[1]];
    out.push({
      id: _slugOf(url),
      url: url,
      title: title,
      cover: cv ? _abs(cv) : null,
      type: 'movie',
      sourceId: SOURCE_ID
    });
  }

  // Respaldo (diseño anterior): enlaces con entry-title
  if (!out.length) {
    var reEntry = /entry-title[^>]*>\s*<a[^>]+href="([^"]+)"[^>]*>([^<]+)/gi;
    while ((m = reEntry.exec(html)) !== null) {
      var u2 = _abs(m[1]), t2 = _text(m[2]);
      if (_isVideoUrl(u2) && !seen[u2] && t2) {
        seen[u2] = 1;
        out.push({ id: _slugOf(u2), url: u2, title: t2, cover: null, type: 'movie', sourceId: SOURCE_ID });
      }
    }
  }
  return out;
}

// La paginación del sitio es ?pnitosub_page=N; /page/N/ queda de respaldo.
function _listing(base, page) {
  if (page <= 1) {
    return _page(base).then(function (html) { return _cards(html); });
  }
  var candidates = [base + '?pnitosub_page=' + page, base + 'page/' + page + '/'];
  function next(i) {
    if (i >= candidates.length) return Promise.resolve([]);
    return _page(candidates[i]).then(function (html) {
      var items = html ? _cards(html) : [];
      return items.length ? items : next(i + 1);
    });
  }
  return next(0);
}

function search(query, page) {
  var q = String(query || '').replace(/^\s+|\s+$/g, '');
  if (!q || (page && page > 1)) return Promise.resolve([]);
  return _page(SITE + '/?s=' + encodeURIComponent(q))
    .then(function (html) { return _cards(html); })
    .catch(function () { return []; });
}

function getCatalog(page) {
  var p = page && page > 1 ? page : 1;
  if (p > MAX_PAGE) return Promise.resolve([]);
  return _listing(SITE + '/', p).catch(function () { return []; });
}

// Secciones del sitio que se muestran como filas en Home.
var HOME_ROWS = [
  { title: 'Recientes', path: '' },
  { title: 'Latinas', path: 'latina/' },
  { title: 'Rubias', path: 'rubias/' },
  { title: 'Anal', path: 'anal/' }
];

function getHome() {
  return Promise.all(HOME_ROWS.map(function (row) {
    return _listing(SITE + '/' + row.path, 1)
      .then(function (items) { return { title: row.title, items: items }; })
      .catch(function () { return { title: row.title, items: [] }; });
  })).then(function (rows) {
    return rows.filter(function (r) { return r.items.length; });
  }).catch(function () { return []; });
}

// ── Ficha ───────────────────────────────────────────────────────────────────
var SKIP_HEADINGS = /videos recomendados|m[aá]s visto|pedimos perd|los [uú]ltimos/i;

function _pageTitle(html) {
  // El título del vídeo es un <h1>/<h2> (Elementor); se descartan los encabezados de sección.
  var re = /<h[12][^>]*>([\s\S]*?)<\/h[12]>/gi, m;
  while ((m = re.exec(html)) !== null) {
    var t = _text(m[1]);
    if (t && !SKIP_HEADINGS.test(t)) return t;
  }
  return null;
}

function _cover(html) {
  var og = (html.match(/property="og:image"\s+content="([^"]+)"/i)
    || html.match(/content="([^"]+)"\s+property="og:image"/i) || [])[1];
  if (og && !/logo/i.test(og)) return _abs(og);
  var re = /(https?:\/\/[^"'\s]+\/wp-content\/uploads\/[^"'\s]+)/g, m;
  while ((m = re.exec(html)) !== null) {
    var l = m[1].toLowerCase();
    if (!/logo|favicon|cropped|-150x|-300x|-32x32/.test(l)) return m[1];
  }
  return null;
}

function _description(html) {
  // 1) Preferir meta description / og:description (limpia y corta).
  var og = (html.match(/property="og:description"\s+content="([^"]+)"/i)
    || html.match(/content="([^"]+)"\s+property="og:description"/i)
    || html.match(/name="description"\s+content="([^"]+)"/i)
    || html.match(/content="([^"]+)"\s+name="description"/i) || [])[1];
  og = og ? _text(og) : '';
  if (og.length > 30 && !/^PnitoSub/i.test(og) && !/Men[uú] de navegaci/i.test(og)) {
    return og;
  }

  // 2) Quitar scripts/estilos y menús; buscar el párrafo real del post.
  var clean = String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<header[\s\S]*?<\/header>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');

  // Preferir el widget de texto del post (Elementor) si existe.
  var region = (clean.match(/elementor-widget-theme-post-content[\s\S]{0,8000}/i)
    || clean.match(/elementor-widget-text-editor[\s\S]{0,8000}/i)
    || clean.match(/entry-content[\s\S]{0,8000}/i)
    || [null, clean])[0] || clean;

  var NOISE = /Men[uú] de navegaci|Paginas Amigas|PornDude|Videos al Azar|Estudios Porno|bloqueador|Saltar al contenido|Buscar\.\.\.|header-menu|btn-video|@media|!important|innerHTML|AdProvider|BOTONES|REPRODUCTOR/i;
  var best = '', re = /<p[^>]*>([\s\S]*?)<\/p>/gi, m;
  while ((m = re.exec(region)) !== null) {
    var t = _text(m[1]);
    if (t.length < 40 || t.length > 600) continue;
    if (/^actriz\s*:/i.test(t) || NOISE.test(t)) continue;
    // Preferir texto narrativo (frases) frente a listas de categorías.
    var score = t.length;
    if (/[.!?¡¿]/.test(t)) score += 80;
    if (score > (best ? best.length + ( /[.!?¡¿]/.test(best) ? 80 : 0) : 0)) best = t;
  }
  if (best) return best;
  return og.length > 20 ? og : '';
}

var GENRE_SLUGS = {
  'madre-hijo': 1, 'videos-porno-madre-hijo-subtitulados-espanol': 1, 'padres-e-hijas': 1,
  'hermanos': 1, 'anal': 1, 'cornudos': 1, 'negros-bbc': 1, 'rubias': 1, 'latina': 1,
  'sirvientas-mucamas': 1, 'pervmom': 1, 'analmom': 1, 'moms-bang-teens': 1
};

function _genres(html) {
  var out = [], seen = {}, re = /<a[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, m;
  while ((m = re.exec(html)) !== null) {
    var slug = _slugOf(_abs(m[1]));
    if (slug && GENRE_SLUGS[slug]) {
      var t = _text(m[2]);
      if (t && !seen[t]) { seen[t] = 1; out.push(t); }
    }
  }
  return out;
}

function _fullUrl(url) {
  var u = String(url || '').replace(/^pnitosub:\/\//, '');
  if (/^https?:\/\//i.test(u)) return u;
  return SITE + '/' + u.replace(/^\/+/, '').replace(/\/?$/, '/');
}

var _detailCache = {};

function getDetail(url) {
  var full = _fullUrl(url);
  if (_detailCache[full]) return Promise.resolve(_detailCache[full]);
  return _page(full).then(function (html) {
    var slug = _slugOf(full) || 'video';
    var title = (html && (_pageTitle(html)
      || _text((html.match(/property="og:title"\s+content="([^"]+)"/i) || [])[1]).replace(/\s*\|\s*PnitoSub.*$/i, '')))
      || slug.replace(/-/g, ' ');
    var d = {
      id: slug,
      url: full,
      title: title,
      cover: html ? _cover(html) : null,
      description: html ? _description(html) : '',
      genres: html ? _genres(html) : [],
      status: 'completed',
      type: 'movie',
      sourceId: SOURCE_ID,
      episodes: [{ id: slug, number: 1, title: title, url: full }]
    };
    if (html) _detailCache[full] = d;
    return d;
  });
}

function getEpisodes(url) {
  return getDetail(url).then(function (d) { return d.episodes || []; });
}

// ── Servidores ──────────────────────────────────────────────────────────────
function _isStreamtape(h) {
  return /streamtape|strtape|stape|tapewithadblock|streamta\.pe|shavetape|adblockstrtech/.test(h);
}
function _isDood(h) {
  return /playmogo|dood|dsvplay|ds2play|d0000d|d000d/.test(h);
}
function _hoster(h) {
  if (_isStreamtape(h)) return 'Streamtape';
  if (_isDood(h)) return 'DoodStream';
  return null;
}

var NOISE = /pnitosub\.com|theporndude|google|gstatic|facebook|twitter|t\.me|telegram|wp\.com|gravatar|cloudflare|jquery|schema\.org|w3\.org|wordpress|doubleclick|exoclick|juicyads|trafficjunky|adsterra|popads|propeller|histats|youtube|protonmail|fonts/i;
var EMBED_PATHS = [
  /^\/e\/[\w\-]+/, /^\/v\/[\w\-]+/, /^\/embed\/[\w\-]+/, /^\/embed-[\w\-]+\.html/,
  /^\/d\/[\w\-]+/, /^\/f\/[\w\-]+/, /^\/play\/[\w\-]+/, /^\/player\/[\w\-]+/
];

function _looksLikeEmbed(u) {
  var path = (u.match(/^https?:\/\/[^\/]+(\/[^?#]*)/i) || [])[1];
  if (!path) return false;
  for (var i = 0; i < EMBED_PATHS.length; i++) if (EMBED_PATHS[i].test(path)) return true;
  return false;
}

// Busca embeds en CUALQUIER parte del HTML: atributos, texto, JSON escapado,
// %-codificado, base64 de la URL o de un <iframe>.
function _collectEmbeds(html) {
  var h = String(html || '').replace(/\\\//g, '/').replace(/&amp;/g, '&').replace(/&#038;/g, '&');
  var list = [], seen = {}, unknown = 0, m;

  function push(u) {
    u = _clean(u);
    if (!/^https?:\/\//i.test(u) || seen[u]) return;
    var host = _host(u), label = _hoster(host);
    if (!label) {
      if (NOISE.test(host) || !_looksLikeEmbed(u) || unknown >= 4) return;
      unknown++;
      label = host;
    }
    seen[u] = 1;
    list.push({ name: label, url: u });
  }

  var reUrl = /https?:\/\/[^\s"'<>\\]+/g;
  while ((m = reUrl.exec(h)) !== null) push(m[0]);

  var rePct = /https?%3A%2F%2F[\w%.~\-]+/gi;
  while ((m = rePct.exec(h)) !== null) {
    try { push(decodeURIComponent(m[0])); } catch (e) { /* ignorar */ }
  }

  var reB64 = /["'=](aHR0c[A-Za-z0-9+\/=_\-]+)/g;
  while ((m = reB64.exec(h)) !== null) push(_b64decode(m[1]));

  var reFrame = /["'=](PGlmcmFtZ[A-Za-z0-9+\/=_\-]+)/g;
  while ((m = reFrame.exec(h)) !== null) {
    var src = (_b64decode(m[1]).match(/src=["']([^"']+)["']/i) || [])[1];
    if (src) push(src.indexOf('//') === 0 ? 'https:' + src : src);
  }

  // Streamtape primero (el sitio lo marca como "Recomendado")
  list.sort(function (a, b) {
    return (a.name === 'Streamtape' ? 0 : 1) - (b.name === 'Streamtape' ? 0 : 1);
  });
  return list;
}

// Streamtape: innerHTML = '//streamtape.com/ge' + ('xxxget_video?…').substring(N)…
function _extractStreamtape(embedUrl) {
  return _get(embedUrl, SITE + '/', 22000).then(function (body) {
    var url = null, m;
    var re = /innerHTML\s*=\s*['"]([^'"]+)['"]\s*\+\s*\(\s*['"]([^'"]+)['"]\s*\)([^;\n]*)/g;
    while ((m = re.exec(body)) !== null) {
      var s = m[2], sub = /\.substring\((\d+)\)/g, n;
      while ((n = sub.exec(m[3] || '')) !== null) s = s.substring(parseInt(n[1], 10));
      var cand = m[1] + s;
      // Hay señuelos: nos quedamos con el último que sea un get_video.
      if (cand.indexOf('get_video') >= 0) url = cand;
    }
    if (!url) {
      var path = (body.match(/id="(?:robotlink|botlink)"[^>]*>\s*([^<]+)/) || [])[1];
      if (path) url = _clean(path);
    }
    if (!url) {
      var gv = (body.match(/(get_video\?[^"'\s<>]+)/) || [])[1];
      if (gv) url = 'https://streamtape.com/' + gv;
    }
    if (!url) return [];
    if (url.indexOf('//') === 0) url = 'https:' + url;
    else if (!/^https?:\/\//i.test(url)) url = 'https://streamtape.com/' + url.replace(/^\/+/, '');
    if (url.indexOf('stream=1') < 0) url += (url.indexOf('?') >= 0 ? '&' : '?') + 'stream=1';
    return [{
      url: _clean(url), label: 'Streamtape', quality: 'auto', container: 'mp4',
      headers: { 'User-Agent': UA, 'Referer': _origin(embedUrl) + '/' }
    }];
  }).catch(function () { return []; });
}

// Motivo del último fallo por embed (se muestra en la etiqueta del servidor).
var _diag = {};

// DoodStream / playmogo — misma lógica que extractors/doodstream.js de la app.
// La página del embed se pide SIN cabeceras propias: así la petición usa el
// cliente de la app (con su solver de Cloudflare). Con otro User-Agent la
// verificación ya resuelta no vale y Dood devuelve el reto.
function _extractDood(embedUrl) {
  var embed = embedUrl.replace('/d/', '/e/');
  return fetch(embed, { timeoutMs: 22000 }).then(function (r) {
    var body = String(r.body || '');
    var finalUrl = r.url || embed;
    var host = _origin(finalUrl);
    var m = body.match(/\/pass_md5\/[^'"]+/);
    if (!m) {
      _diag[embedUrl] = /Just a moment|cf-chl|cf_chl|challenge-platform/i.test(body)
        ? 'cloudflare' : (body ? 'sin pass_md5 (len ' + body.length + ')' : 'sin respuesta');
      return [];
    }
    var token = m[0].slice(m[0].lastIndexOf('/') + 1);
    // pass_md5 también pasa por Cloudflare: si va con un User-Agent distinto al
    // que resolvió la verificación, devuelve el reto (HTML). Se prueba primero
    // sin User-Agent propio y, solo si falla, con el del extractor de la app.
    var attempts = [
      { 'Referer': finalUrl },
      {},
      { 'Referer': finalUrl, 'User-Agent': 'Mozilla/5.0' }
    ];
    function tryPass(i, lastBody) {
      if (i >= attempts.length) {
        var b = String(lastBody || '').replace(/^\s+|\s+$/g, '');
        _diag[embedUrl] = b.charAt(0) === '<'
          ? 'pass_md5 devolvió HTML (cloudflare?)'
          : 'pass_md5: ' + (b.substring(0, 40).replace(/[\n\r]/g, ' ') || 'vacío');
        return Promise.resolve([]);
      }
      return fetch(host + m[0], { headers: attempts[i], timeoutMs: 20000 }).then(function (p) {
        var base = String(p.body || '').replace(/^\s+|\s+$/g, '');
        if (!/^https?:\/\//i.test(base)) return tryPass(i + 1, base);
        var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', rnd = '';
        for (var k = 0; k < 10; k++) rnd += chars.charAt(Math.floor(Math.random() * chars.length));
        return [{
          url: base + rnd + '?token=' + token + '&expiry=' + Date.now(),
          label: 'DoodStream', quality: 'auto', container: 'mp4',
          headers: { 'Referer': host + '/', 'User-Agent': 'Mozilla/5.0' }
        }];
      }).catch(function () { return tryPass(i + 1, lastBody); });
    }
    return tryPass(0, '');
  }).catch(function (e) {
    _diag[embedUrl] = 'error: ' + String((e && e.message) || e).substring(0, 40);
    return [];
  });
}

// Último recurso: un m3u8/mp4 suelto en la página del embed.
function _genericStreams(embed) {
  return _get(embed.url, SITE + '/', 22000).then(function (body) {
    var out = [], seen = {}, m;
    var re = /https?:\/\/[^"'\s<>]+\.(?:m3u8|mp4)[^"'\s<>]*/gi;
    while ((m = re.exec(body)) !== null) {
      var u = _clean(m[0]);
      if (seen[u] || /poster|thumb/i.test(u)) continue;
      seen[u] = 1;
      var hls = /\.m3u8/i.test(u);
      out.push({
        url: u, label: embed.name + (hls ? ' HLS' : ' MP4'), quality: 'auto',
        container: hls ? 'hls' : 'mp4',
        headers: { 'User-Agent': UA, 'Referer': _origin(embed.url) + '/' }
      });
    }
    return out;
  }).catch(function () { return []; });
}

function getVideoSources(episodeUrl) {
  var full = _fullUrl(episodeUrl);
  return _page(full).then(function (html) {
    if (!html) throw new Error('PnitoSub: no se pudo cargar la página');
    var embeds = _collectEmbeds(html);

    // Respaldo: mp4/m3u8 sueltos en la propia ficha
    if (!embeds.length) {
      return _genericStreams({ name: 'PnitoSub', url: full }).then(function (g) {
        if (!g.length) throw new Error('PnitoSub: no se encontraron servidores');
        return g;
      });
    }

    return Promise.all(embeds.map(function (e) {
      var host = _host(e.url), p;
      if (_isStreamtape(host)) p = _extractStreamtape(e.url);
      else if (_isDood(host)) p = _extractDood(e.url);
      else p = Promise.resolve([]);
      return p.then(function (list) {
        if (list.length) return list;
        return _genericStreams(e).then(function (g) {
          if (g.length) return g;
          // Sin enlace directo: se devuelve el embed por si la app sabe abrirlo.
          return [{
            url: e.url, label: e.name + ' (embed: ' + (_diag[e.url] || 'sin stream') + ')', quality: 'auto', container: 'embed',
            headers: { 'User-Agent': UA, 'Referer': full }
          }];
        });
      });
    })).then(function (lists) {
      var direct = [], embedOnly = [];
      for (var i = 0; i < lists.length; i++) {
        for (var j = 0; j < lists[i].length; j++) {
          (lists[i][j].container === 'embed' ? embedOnly : direct).push(lists[i][j]);
        }
      }
      var all = direct.concat(embedOnly);
      if (!all.length) throw new Error('PnitoSub: los extractores no devolvieron streams');
      return all;
    });
  });
}
