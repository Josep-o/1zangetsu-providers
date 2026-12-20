// Subporno.net — provider NSFW para Zangetsu
// Videos porno subtitulados en español

var SOURCE_ID = (typeof __SOURCE_ID !== 'undefined' && __SOURCE_ID)
  ? String(__SOURCE_ID) : 'subporno';

var SITE = 'https://subporno.net';
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/124.0 Safari/537.36';

function getInfo() {
  return {
    name: 'Subporno',
    lang: 'es',
    baseUrl: SITE,
    logo: SITE + '/static/logoweb.png',
    type: 'movie',   // videos sueltos → movie
    version: '1.0.0'
  };
}

function _get(url) {
  return fetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': SITE + '/',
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

// Extrae tarjetas del catálogo
function _cards(html) {
  var out = [], seen = {};
  // enlaces a /videos/ o /vip/
  var re = /href="(\/(?:videos|vip)\/[^"]+)"[^>]*>[\s\S]*?(?:src|data-src)="([^"]+)"[\s\S]*?(?:title|alt)="([^"]*)"/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var path = m[1];
    if (seen[path]) continue;
    seen[path] = 1;
    var id = path.replace(/^\/(?:videos|vip)\//, '').replace(/\/$/, '');
    var title = _text(m[3]) || id.replace(/-/g, ' ');
    out.push({
      id: id,
      url: path,
      title: title,
      cover: m[2].indexOf('http') === 0 ? m[2] : SITE + m[2],
      type: 'movie',
      sourceId: SOURCE_ID
    });
  }

  // fallback más robusto si el regex anterior falla
  if (out.length === 0) {
    var blocks = html.split(/class="[^"]*catalog-cover[^"]*"/i);
    for (var i = 1; i < blocks.length; i++) {
      var b = blocks[i];
      var href = (b.match(/href="(\/(?:videos|vip)\/[^"]+)"/i) || [])[1];
      if (!href || seen[href]) continue;
      seen[href] = 1;
      var img = (b.match(/(?:src|data-src)="([^"]+)"/i) || [])[1];
      var title2 = (b.match(/>([^<]{3,120})</) || [])[1];
      var id2 = href.replace(/^\/(?:videos|vip)\//, '');
      out.push({
        id: id2,
        url: href,
        title: _text(title2) || id2.replace(/-/g, ' '),
        cover: img ? (img.indexOf('http') === 0 ? img : SITE + img) : null,
        type: 'movie',
        sourceId: SOURCE_ID
      });
    }
  }
  return out;
}

function search(query, page) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var p = page && page > 1 ? page : 1;
  var url = SITE + '/search?q=' + encodeURIComponent(q) + (p > 1 ? '&page=' + p : '');
  return _get(url).then(_cards).catch(function () { return []; });
}

function getHome(opts) {
  return _get(SITE + '/?sort=recent').then(function (html) {
    var items = _cards(html);
    return items.length ? [{ title: 'Recientes', items: items }] : [];
  }).catch(function () { return []; });
}

// Para paginación del catálogo (opcional, si la app lo llama)
function getCatalog(page, opts) {
  var p = page && page > 1 ? page : 1;
  var url = SITE + '/?sort=recent' + (p > 1 ? '&page=' + p : '');
  return _get(url).then(_cards).catch(function () { return []; });
}

function getDetail(url) {
  var path = String(url || '');
  if (path.indexOf('http') === 0) {
    // ya es absoluta
  } else if (path.charAt(0) !== '/') {
    path = '/videos/' + path;
  }
  var full = path.indexOf('http') === 0 ? path : SITE + path;

  return _get(full).then(function (html) {
    var title = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]
      || (html.match(/"name"\s*:\s*"([^"]+)"/) || [])[1]
      || path.split('/').pop().replace(/-/g, ' ');
    title = _text(title);

    var cover = (html.match(/"thumbnailUrl"\s*:\s*"([^"]+)"/) || [])[1]
      || (html.match(/og:image["']\s+content=["']([^"']+)/i) || [])[1]
      || null;

    var desc = (html.match(/Sin descripción\.|description["']\s+content=["']([^"']*)/i) || [])[1] || '';
    if (/Sin descripción/i.test(desc)) desc = '';

    // Un solo "episodio" = el propio video
    var id = path.replace(/^.*\/(?:videos|vip)\//, '').replace(/\/$/, '');
    return {
      id: id,
      url: path,
      title: title,
      cover: cover,
      description: _text(desc),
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

function getVideoSources(episodeUrl) {
  // episodeUrl = subporno://slug  o  /videos/slug
  var slug = String(episodeUrl || '')
    .replace(/^subporno:\/\//, '')
    .replace(/^.*\/(?:videos|vip)\//, '')
    .replace(/\/$/, '');

  if (!slug) return Promise.reject(new Error('Subporno: slug inválido'));

  var pageUrl = SITE + '/videos/' + slug;
  // intentar también /vip/ por si acaso
  return _get(pageUrl).then(function (html) {
    if (!html || html.length < 500) {
      return _get(SITE + '/vip/' + slug);
    }
    return html;
  }).then(function (html) {
    var sources = [];
    // data-embed-url en los botones de fuente
    var re = /data-embed-url="(https?:\/\/[^"]+)"[^>]*data-provider-label="([^"]*)"/gi;
    var m;
    while ((m = re.exec(html)) !== null) {
      sources.push({
        url: m[1],
        label: 'Subporno ' + (m[2] || 'Embed'),
        quality: 'auto',
        container: 'embed',   // o 'hls' si luego se extrae
        headers: { Referer: SITE + '/' }
      });
    }

    // fallback: schema.org embedUrl
    if (sources.length === 0) {
      var emb = (html.match(/"embedUrl"\s*:\s*"(https?:\/\/[^"]+)"/) || [])[1];
      if (emb) {
        sources.push({
          url: emb,
          label: 'Subporno Embed',
          quality: 'auto',
          container: 'embed',
          headers: { Referer: SITE + '/' }
        });
      }
    }

    if (sources.length === 0) {
      throw new Error('Subporno: no se encontraron fuentes');
    }
    return sources;
  });
}
