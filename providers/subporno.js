// Subporno.net — provider NSFW para Zangetsu
// Videos porno subtitulados en español + extractores Voe / Streamtape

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
    type: 'movie',
    version: '1.1.0'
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
    // fallback atob-like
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

// ── Catálogo ──────────────────────────────────────────────
function _cards(html) {
  var out = [], seen = {};
  var blocks = String(html || '').split(/class="[^"]*catalog-cover[^"]*"/i);
  for (var i = 1; i < blocks.length; i++) {
    var b = blocks[i];
    var href = (b.match(/href="(\/(?:videos|vip)\/[^"]+)"/i) || [])[1];
    if (!href || seen[href]) continue;
    seen[href] = 1;
    var img = (b.match(/(?:src|data-src)="([^"]+)"/i) || [])[1];
    var title = (b.match(/>([^<]{3,120})</) || [])[1];
    var id = href.replace(/^\/(?:videos|vip)\//, '').replace(/\/$/, '');
    out.push({
      id: id,
      url: href,
      title: _text(title) || id.replace(/-/g, ' '),
      cover: img ? (img.indexOf('http') === 0 ? img : SITE + img) : null,
      type: 'movie',
      sourceId: SOURCE_ID
    });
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

function getHome() {
  return _get(SITE + '/?sort=recent').then(function (html) {
    var items = _cards(html);
    return items.length ? [{ title: 'Recientes', items: items }] : [];
  }).catch(function () { return []; });
}

function getCatalog(page) {
  var p = page && page > 1 ? page : 1;
  var url = SITE + '/?sort=recent' + (p > 1 ? '&page=' + p : '');
  return _get(url).then(_cards).catch(function () { return []; });
}

function getDetail(url) {
  var path = String(url || '');
  if (path.indexOf('http') !== 0 && path.charAt(0) !== '/') path = '/videos/' + path;
  var full = path.indexOf('http') === 0 ? path : SITE + path;

  return _get(full).then(function (html) {
    var title = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]
      || (html.match(/"name"\s*:\s*"([^"]+)"/) || [])[1]
      || path.split('/').pop().replace(/-/g, ' ');
    title = _text(title);

    var cover = (html.match(/"thumbnailUrl"\s*:\s*"([^"]+)"/) || [])[1]
      || (html.match(/og:image["']\s+content=["']([^"']+)/i) || [])[1]
      || null;

    var id = path.replace(/^.*\/(?:videos|vip)\//, '').replace(/\/$/, '');
    return {
      id: id,
      url: path,
      title: title,
      cover: cover,
      description: '',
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

// ── Extractor Voe (método CloudStream / decryptF7) ────────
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
    for (var i = 0; i < patterns.length; i++) {
      v = v.split(patterns[i]).join('_');
    }
    v = v.replace(/_/g, '');
    v = _b64decode(v);
    // char shift -3
    var shifted = '';
    for (var j = 0; j < v.length; j++) shifted += String.fromCharCode(v.charCodeAt(j) - 3);
    v = shifted.split('').reverse().join('');
    v = _b64decode(v);
    return JSON.parse(v);
  } catch (e) {
    return null;
  }
}

function _extractVoe(embedUrl) {
  return _get(embedUrl, embedUrl).then(function (html) {
    // posible redirect
    var redir = (html.match(/window\.location\.href\s*=\s*['"]([^'"]+)['"]/) || [])[1];
    var p = redir
      ? _get(redir, embedUrl)
      : Promise.resolve(html);

    return p.then(function (page) {
      // script type=application/json con ["..."]
      var m = page.match(/<script[^>]*type=["']application\/json["'][^>]*>\s*\[\s*"([^"]+)"\s*\]\s*<\/script>/i)
        || page.match(/\[\s*"([A-Za-z0-9+\/_=@$~%?*!#&^.-]{80,})"\s*\]/);
      if (!m) {
        // fallback: buscar m3u8 plano
        var plain = (page.match(/https?:\/\/[^"'\s]+\.m3u8[^"'\s]*/i) || [])[0];
        if (plain) {
          return [{
            url: plain,
            label: 'Voe HLS',
            quality: 'auto',
            container: 'hls',
            headers: { Referer: 'https://voe.sx/', Origin: 'https://voe.sx' }
          }];
        }
        return [];
      }

      var data = _voeDecrypt(m[1]);
      if (!data) return [];

      var out = [];
      if (data.source) {
        out.push({
          url: data.source,
          label: 'Voe HLS',
          quality: 'auto',
          container: 'hls',
          headers: { Referer: 'https://voe.sx/', Origin: 'https://voe.sx' }
        });
      }
      if (data.direct_access_url) {
        out.push({
          url: data.direct_access_url,
          label: 'Voe MP4',
          quality: 'auto',
          container: 'mp4',
          headers: { Referer: embedUrl }
        });
      }
      return out;
    });
  }).catch(function () { return []; });
}

// ── Extractor Streamtape ──────────────────────────────────
function _extractStreamtape(embedUrl) {
  return _get(embedUrl, embedUrl).then(function (html) {
    // botlink / ideoolink pattern
    var line = null;
    var scripts = html.split(/<script[^>]*>/i);
    for (var i = 0; i < scripts.length; i++) {
      if (/botlink|ideoolink/i.test(scripts[i]) && /innerHTML/i.test(scripts[i])) {
        line = scripts[i];
        break;
      }
    }
    if (!line) {
      // fallback get_video
      var g = (html.match(/(\/\/streamtape[^"'\s]*get_video[^"'\s]*)/i) || [])[1];
      if (g) {
        var u = (g.indexOf('http') === 0 ? g : 'https:' + g) + (g.indexOf('stream=1') >= 0 ? '' : '&stream=1');
        return [{
          url: u,
          label: 'Streamtape',
          quality: 'auto',
          container: 'mp4',
          headers: { Referer: embedUrl }
        }];
      }
      return [];
    }

    // intentar reconstruir: partes concatenadas con substring
    var m = line.match(/innerHTML\s*=\s*(.+?);/);
    if (!m) return [];

    var expr = m[1];
    // casos típicos: '//' + ('...').substring(1).substring(2)  o similar
    var parts = expr.match(/['"]([^'"]+)['"]/g) || [];
    var path = '';
    for (var j = 0; j < parts.length; j++) {
      path += parts[j].replace(/^['"]|['"]$/g, '');
    }
    // a veces hay .substring(N)
    var sub = expr.match(/\.substring\((\d+)\)/g) || [];
    if (sub.length && path) {
      // aplicar substrings de forma simple (los más comunes quitan 1 y luego 2)
      for (var k = 0; k < sub.length; k++) {
        var n = parseInt((sub[k].match(/\d+/) || ['0'])[0], 10);
        path = path.substring(n);
      }
    }

    if (!path) return [];
    if (path.indexOf('//') === 0) path = 'https:' + path;
    if (path.indexOf('http') !== 0) path = 'https://streamtape.com' + path;
    if (path.indexOf('stream=1') < 0) path += (path.indexOf('?') >= 0 ? '&' : '?') + 'stream=1';

    return [{
      url: path,
      label: 'Streamtape',
      quality: 'auto',
      container: 'mp4',
      headers: { Referer: embedUrl }
    }];
  }).catch(function () { return []; });
}

// ── getVideoSources ───────────────────────────────────────
function getVideoSources(episodeUrl) {
  var slug = String(episodeUrl || '')
    .replace(/^subporno:\/\//, '')
    .replace(/^.*\/(?:videos|vip)\//, '')
    .replace(/\/$/, '');

  if (!slug) return Promise.reject(new Error('Subporno: slug inválido'));

  function loadPage() {
    return _get(SITE + '/videos/' + slug).then(function (html) {
      if (!html || html.length < 400) return _get(SITE + '/vip/' + slug);
      return html;
    });
  }

  return loadPage().then(function (html) {
    var embeds = [];
    var re = /data-embed-url="(https?:\/\/[^"]+)"[^>]*(?:data-provider-label="([^"]*)")?/gi;
    var m;
    while ((m = re.exec(html)) !== null) {
      embeds.push({ url: m[1], label: m[2] || '' });
    }
    if (embeds.length === 0) {
      var emb = (html.match(/"embedUrl"\s*:\s*"(https?:\/\/[^"]+)"/) || [])[1];
      if (emb) embeds.push({ url: emb, label: '' });
    }
    if (embeds.length === 0) {
      throw new Error('Subporno: no se encontraron embeds');
    }

    return Promise.all(embeds.map(function (e) {
      var u = e.url.toLowerCase();
      if (/voe\.sx|voe-?|donaldlineelse|charlestoughrace|tubeless|yip\.su/i.test(u)) {
        return _extractVoe(e.url);
      }
      if (/streamtape|strtape|streamta\./i.test(u)) {
        return _extractStreamtape(e.url);
      }
      // host desconocido → devolver embed por si la app lo maneja
      return Promise.resolve([{
        url: e.url,
        label: 'Subporno ' + (e.label || 'Embed'),
        quality: 'auto',
        container: 'embed',
        headers: { Referer: SITE + '/' }
      }]);
    })).then(function (lists) {
      var all = [];
      for (var i = 0; i < lists.length; i++) {
        for (var j = 0; j < lists[i].length; j++) all.push(lists[i][j]);
      }
      if (all.length === 0) throw new Error('Subporno: extractores no devolvieron streams');
      return all;
    });
  });
}
