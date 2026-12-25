// PornoSubtitula2 — https://pornosubtitula2.com/
// Videos porno subtitulados al español. Fuentes: Voe + Vidara (espejos).
// v1.0.1 — más tarjetas en home, Vidara más fiable

var SOURCE_ID = (typeof __SOURCE_ID !== 'undefined' && __SOURCE_ID)
  ? String(__SOURCE_ID) : 'pornosubtitula2';

var SITE = 'https://pornosubtitula2.com';
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/124.0 Safari/537.36';

var HOME_ROWS = [
  { id: 'recent',     title: 'Recientes',    path: '/' },
  { id: 'madrastras', title: 'Madrastras',   path: '/tag/madrastras-3/' },
  { id: 'hijastras',  title: 'Hijastras',    path: '/tag/hijastras-3/' },
  { id: 'milf',       title: 'MILF',         path: '/tag/milf-6/' },
  { id: 'tetonas',    title: 'Tetonas',      path: '/tag/tetonas-35/' },
  { id: 'rubias',     title: 'Rubias',       path: '/tag/rubias-9/' },
  { id: 'anal',       title: 'Anal',         path: '/tag/anal-3/' },
  { id: 'creampie',   title: 'Creampie',     path: '/tag/creampie-13/' },
  { id: 'facial',     title: 'Facial',       path: '/tag/facial-27/' },
  { id: 'trios',      title: 'Tríos',        path: '/tag/trios-2/' }
];

function getInfo() {
  return {
    name: 'PornoSubtitula2',
    lang: 'es',
    baseUrl: SITE,
    logo: SITE + '/wp-content/uploads/2023/05/cropped-Logo-192x192.avif',
    type: 'movie',
    version: '1.0.1'
  };
}

function _get(url, ref) {
  return fetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': ref || SITE + '/',
      'Accept-Language': 'es-ES,es;q=0.9',
      'Accept': 'text/html,application/json,*/*;q=0.8'
    }
  }).then(function (r) { return r.body || ''; })
    .catch(function () { return ''; });
}

function _postJson(url, body, origin, ref) {
  var opts = {
    method: 'POST',
    headers: {
      'User-Agent': UA,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'Origin': origin || SITE,
      'Referer': ref || (origin ? origin + '/' : SITE + '/')
    },
    body: typeof body === 'string' ? body : JSON.stringify(body || {})
  };
  return fetch(url, opts)
    .then(function (r) { return r.body || ''; })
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
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, function (_, n) {
      var c = parseInt(n, 10);
      return (c > 0 && c < 128) ? String.fromCharCode(c) : '';
    })
    .replace(/^\s+|\s+$/g, '')
    .replace(/\s+/g, ' ');
}

function _cleanTitle(t) {
  t = _text(t);
  t = t.replace(/\s*[-|]\s*Subtitula2.*$/i, '');
  t = t.replace(/\s*\([^)]*\)\s*$/, '');
  return t.replace(/^\s+|\s+$/g, '');
}

function _preferCover(url) {
  if (!url) return null;
  url = String(url).replace(/-193x109\./, '-256x144.');
  if (/\.avif/i.test(url)) {
    return 'https://i0.wp.com/' + url.replace(/^https?:\/\//, '');
  }
  return url;
}

function _pageUrl(path, page) {
  var p = page && page > 1 ? page : 1;
  path = path || '/';
  if (p <= 1) return SITE + path;
  if (path === '/') return SITE + '/page/' + p + '/';
  return SITE + path.replace(/\/$/, '') + '/page/' + p + '/';
}

function _host(url) {
  var m = String(url || '').match(/^https?:\/\/([^\/]+)/i);
  return m ? m[1].toLowerCase() : '';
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

// ── Cards (split por class="thumb" — más fiable) ────────────────────────────

function _cards(html) {
  var out = [], seen = {};
  var parts = String(html || '').split(/class="thumb"/i);
  for (var i = 1; i < parts.length; i++) {
    var chunk = parts[i].slice(0, 2500);
    var href = (chunk.match(/href="(https:\/\/pornosubtitula2\.com\/[^"]+)"/i) || [])[1];
    if (!href) continue;
    if (href.charAt(href.length - 1) !== '/') href += '/';
    if (seen[href]) continue;

    var slug = (href.match(/pornosubtitula2\.com\/([a-z0-9-]+)\//i) || [])[1] || '';
    if (!slug || /^(page|vip|tags|tag|categoria|m|wp-json|feed|comments)/i.test(slug)) continue;
    seen[href] = 1;

    var cover = (chunk.match(/(?:src|data-src)="(https:\/\/pornosubtitula2\.com\/wp-content\/uploads\/[^"]+)"/i) || [])[1];
    var srcset = (chunk.match(/srcset="([^"]+)"/i) || [])[1];
    if (srcset) {
      var best = null, sm;
      var sre = /(https:\/\/[^\s]+)\s+(\d+)w/g;
      while ((sm = sre.exec(srcset)) !== null) {
        var nw = parseInt(sm[2], 10) || 0;
        if (!best || nw > best.w) best = { u: sm[1], w: nw };
      }
      if (best && /wp-content\/uploads/i.test(best.u)) cover = best.u;
    }

    var title = _cleanTitle((chunk.match(/alt="([^"]+)"/i) || [])[1] || '');
    if (!title) {
      title = slug.replace(/-/g, ' ');
      title = title.charAt(0).toUpperCase() + title.slice(1);
    }

    out.push({
      id: slug,
      url: href,
      title: title,
      cover: _preferCover(cover),
      type: 'movie',
      sourceId: SOURCE_ID
    });
  }
  return out;
}

// ── Browse ──────────────────────────────────────────────────────────────────

function search(query, page) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  if (page && page > 1) return Promise.resolve([]);
  var url = SITE + '/?s=' + encodeURIComponent(q);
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

function getHomePage(rowId, page) {
  var row = null;
  for (var i = 0; i < HOME_ROWS.length; i++) {
    if (HOME_ROWS[i].id === rowId) { row = HOME_ROWS[i]; break; }
  }
  if (!row) return Promise.resolve([]);
  return _get(_pageUrl(row.path, page || 1)).then(_cards).catch(function () { return []; });
}

function getCatalog(page) {
  return getHomePage('recent', page);
}

// ── Detail ──────────────────────────────────────────────────────────────────

function getDetail(url) {
  var path = String(url || '');
  var full = path.indexOf('http') === 0 ? path : SITE + (path.charAt(0) === '/' ? path : '/' + path);
  full = full.replace(/#.*$/, '');

  return _get(full).then(function (html) {
    if (!html || html.length < 300) {
      return {
        id: full.split('/').filter(Boolean).pop() || 'item',
        url: full,
        title: 'Sin título',
        cover: null,
        description: '',
        type: 'movie',
        sourceId: SOURCE_ID,
        episodes: [{ id: '1', number: 1, title: 'Ver', url: 'ps2://' + encodeURIComponent(full) }]
      };
    }

    var title = _cleanTitle(
      (html.match(/property="og:title"\s+content="([^"]+)"/i) || [])[1]
      || (html.match(/<title>([^<]+)<\/title>/i) || [])[1]
      || ''
    );
    if (!title) {
      var slug = (full.match(/pornosubtitula2\.com\/([a-z0-9-]+)/i) || [])[1] || 'video';
      title = slug.replace(/-/g, ' ');
    }

    var cover = _preferCover(
      (html.match(/property="og:image"\s+content="([^"]+)"/i) || [])[1]
    );

    var desc = _text(
      (html.match(/property="og:description"\s+content="([^"]+)"/i) || [])[1]
      || (html.match(/name="description"\s+content="([^"]+)"/i) || [])[1]
      || ''
    );
    if (desc.length > 1200) desc = desc.slice(0, 1200) + '…';
    if (/Men[uú] de navegaci|Elementor|wp-content\/themes/i.test(desc)) desc = '';

    var id = (full.match(/pornosubtitula2\.com\/([a-z0-9-]+)/i) || [])[1] || title;
    return {
      id: id,
      url: full,
      title: title,
      cover: cover,
      description: desc,
      type: 'movie',
      sourceId: SOURCE_ID,
      episodes: [{
        id: id,
        number: 1,
        title: title,
        url: 'ps2://' + encodeURIComponent(full)
      }]
    };
  });
}

function getEpisodes(url) {
  return getDetail(url).then(function (d) { return d.episodes || []; });
}

// ── Extractores ─────────────────────────────────────────────────────────────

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

function _extractVidara(embedUrl) {
  var code = (String(embedUrl).match(/\/e\/([A-Za-z0-9]+)/) || [])[1];
  if (!code) return Promise.resolve([]);

  var embedHost = _host(embedUrl);
  var origins = [];
  function push(o) {
    if (!o) return;
    o = String(o).replace(/\/+$/, '');
    if (o.indexOf('http') !== 0) o = 'https://' + o;
    for (var i = 0; i < origins.length; i++) if (origins[i] === o) return;
    origins.push(o);
  }
  if (embedHost) push('https://' + embedHost);
  push('https://ogbnequ.store');
  push('https://vidara.to');
  push('https://vidara.so');
  push('https://vabiou.com');

  var payload = JSON.stringify({
    filecode: code,
    device: 'pc',
    codecs: ['avc1.42E01E', 'avc1.4D401F', 'avc1.640028', 'mp4a.40.2', 'hev1', 'hvc1']
  });

  function tryOne(idx) {
    if (idx >= origins.length) return Promise.resolve([]);
    var origin = origins[idx];
    return _postJson(origin + '/api/stream', payload, origin, origin + '/e/' + code)
      .then(function (body) {
        if (!body || body.length < 20) return tryOne(idx + 1);
        var stream = null;
        try {
          var data = JSON.parse(body);
          stream = data.streaming_url || data.stream_url || data.url || null;
        } catch (e) {
          stream = (body.match(/"streaming_url"\s*:\s*"([^"]+)"/) || [])[1] || null;
        }
        if (stream) {
          stream = String(stream).replace(/\\\//g, '/');
          if (/^https?:\/\//i.test(stream)) {
            return [{
              url: stream,
              label: 'Vidara HLS',
              quality: 'auto',
              container: 'hls',
              headers: { Referer: origin + '/', Origin: origin }
            }];
          }
        }
        return tryOne(idx + 1);
      })
      .catch(function () { return tryOne(idx + 1); });
  }

  return tryOne(0);
}

function _parsePlayerData(html) {
  var out = [], seen = {};
  function add(url, name) {
    if (!url || typeof url !== 'string') return;
    url = String(url).replace(/\\\//g, '/');
    if (!/^https?:\/\//i.test(url)) return;
    var h = _host(url);
    if (/peeplayer|peestream/i.test(h) || name === 'peestream') return;
    if (/pornosubtitula2|subtitula2/i.test(h) && name !== 'voe') return;
    if (seen[url]) return;
    seen[url] = 1;
    out.push({ url: url, name: name || h });
  }

  var re = /playerData\['([%\w_-]+)'\]\s*=\s*"([\s\S]*?)";/g;
  var m;
  while ((m = re.exec(html)) !== null) {
    var name = m[1];
    var blob = m[2] || '';
    var src = (blob.match(/SRC=\\?"(https:[^"\\]+(?:\\\/[^"\\]+)*)\\?"/i) || [])[1]
      || (blob.match(/src=\\?'(https:[^'\\]+(?:\\\/[^'\\]+)*)\\?'/i) || [])[1]
      || (blob.match(/SRC="(https:\/\/[^"]+)"/i) || [])[1]
      || (blob.match(/src='(https:\/\/[^']+)'/i) || [])[1];
    if (src) {
      src = src.replace(/\\\//g, '/');
      add(src, name);
    }
  }

  var voeRe = /https:\\\/\\\/voe\.sx\\\/e\\\/([a-z0-9]+)|https:\/\/voe\.sx\/e\/([a-z0-9]+)/gi;
  while ((m = voeRe.exec(html)) !== null) {
    add('https://voe.sx/e/' + (m[1] || m[2]), 'voe');
  }

  var vidRe = /https:\\\/\\\/([\w.\-]+)\\\/e\\\/([A-Za-z0-9]+)|https:\/\/([\w.\-]+)\/e\/([A-Za-z0-9]+)/gi;
  while ((m = vidRe.exec(html)) !== null) {
    var host = (m[1] || m[3] || '').replace(/\\/g, '');
    var code = m[2] || m[4];
    var low = host.toLowerCase();
    if (/vidara|vabiou|ogbnequ/i.test(low)) {
      add('https://' + host + '/e/' + code, 'vidara');
    }
  }

  var embRe = /"embedUrl"\s*:\s*"(https:\/\/[^"]+)"/gi;
  while ((m = embRe.exec(html)) !== null) {
    var u = m[1];
    var h = _host(u);
    if (/voe/i.test(h)) add(u, 'voe');
    else if (/vidara|vabiou|ogbnequ/i.test(h)) add(u, 'vidara');
  }

  return out;
}

function getVideoSources(episodeUrl) {
  var raw = String(episodeUrl || '');
  var pageUrl = raw;
  if (raw.indexOf('ps2://') === 0) {
    try { pageUrl = decodeURIComponent(raw.slice(6)); } catch (e) { pageUrl = raw.slice(6); }
  }
  if (pageUrl.indexOf('http') !== 0) {
    pageUrl = SITE + (pageUrl.charAt(0) === '/' ? pageUrl : '/' + pageUrl);
  }
  pageUrl = pageUrl.replace(/#.*$/, '');

  return _get(pageUrl).then(function (html) {
    if (!html) return [];
    var servers = _parsePlayerData(html);
    if (!servers.length) return [];

    var jobs = [];
    for (var i = 0; i < servers.length; i++) {
      var s = servers[i];
      var h = _host(s.url);
      if (s.name === 'voe' || /voe/i.test(h)) {
        jobs.push(_extractVoe(s.url));
      } else if (s.name === 'vidara' || /vidara|vabiou|ogbnequ/i.test(h)) {
        jobs.push(_extractVidara(s.url));
      }
    }

    if (!jobs.length) return [];

    return Promise.all(jobs).then(function (lists) {
      var out = [], seen = {};
      for (var j = 0; j < lists.length; j++) {
        var list = lists[j] || [];
        for (var k = 0; k < list.length; k++) {
          var item = list[k];
          if (!item || !item.url || seen[item.url]) continue;
          if (item.container !== 'hls' && item.container !== 'mp4') continue;
          seen[item.url] = 1;
          out.push(item);
        }
      }
      out.sort(function (a, b) {
        function sc(x) {
          var l = String(x.label || '').toLowerCase();
          if (l.indexOf('vidara') >= 0) return 3;
          if (l.indexOf('voe') >= 0) return 2;
          return 1;
        }
        return sc(b) - sc(a);
      });
      return out;
    });
  }).catch(function () { return []; });
}
