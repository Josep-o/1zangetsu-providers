// PornoLargo — https://www.pornolargo.com/ (KVS)
// v1.0.0 — catálogo + desofuscación function/0/ de flashvars

var SOURCE_ID = (typeof __SOURCE_ID !== 'undefined' && __SOURCE_ID)
  ? String(__SOURCE_ID) : 'pornolargo';

var SITE = 'https://www.pornolargo.com';
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
  + '(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

var HOME_ROWS = [
  { id: 'home',     title: 'Populares hoy',   path: '/' },
  { id: 'nuevos',   title: 'Nuevos',          path: '/nuevos/' },
  { id: 'top',      title: 'Mejor valorados', path: '/top-rated/' },
  { id: 'popular',  title: 'Más populares',   path: '/most-popular/' },
  { id: 'milf',     title: 'MILF',            path: '/categories/milf/' },
  { id: 'anal',     title: 'Anal',            path: '/categories/anal/' },
  { id: 'incesto',  title: 'Incesto',         path: '/categories/incesto/' },
  { id: 'hermanas', title: 'Hermanas',        path: '/categories/hermanas/' },
  { id: 'madre',    title: 'Madre e hijo',    path: '/categories/madre-e-hijo/' },
  { id: 'amateur',  title: 'Amateur',         path: '/categories/amateur/' }
];

function getInfo() {
  return {
    name: 'PornoLargo',
    lang: 'es',
    baseUrl: SITE,
    logo: SITE + '/static/images/logo.png',
    type: 'movie',
    version: '1.0.0'
  };
}

function _get(url, ref) {
  url = _withSlash(url);
  return fetch(url, {
    headers: {
      'User-Agent': UA,
      'Referer': ref || SITE + '/',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
    }
  }).then(function (r) { return r.body || ''; })
    .catch(function () { return ''; });
}

function _text(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#038;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#8211;/g, '-')
    .replace(/&#8217;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^\s+|\s+$/g, '');
}

function _withSlash(url) {
  if (!url) return url;
  var m = String(url).match(/^([^?#]*)(.*)$/);
  if (!m) return url;
  var base = m[1], rest = m[2] || '';
  if (base.slice(-1) !== '/' && !/\.\w+$/.test(base)) base += '/';
  return base + rest;
}

function _abs(href) {
  if (!href) return '';
  href = String(href);
  if (href.indexOf('//') === 0) return 'https:' + href;
  if (/^https?:\/\//i.test(href)) return href;
  if (href.charAt(0) === '/') return SITE + href;
  return SITE + '/' + href;
}

function _pageUrl(path, page) {
  var p = page && page > 1 ? page : 1;
  path = path || '/';
  if (path === '/') {
    return p <= 1 ? SITE + '/' : SITE + '/nuevos/' + p + '/';
  }
  if (path.slice(-1) !== '/') path += '/';
  return p <= 1 ? SITE + path : SITE + path + p + '/';
}

function _isLogo(u) {
  if (!u) return true;
  var l = u.toLowerCase();
  return /logo|avatar|favicon|data:image/.test(l);
}

function _isPreview(u) {
  if (!u) return true;
  var l = u.toLowerCase();
  return /_preview|preview\.mp4|\/previews\//.test(l);
}

// ── Cards ───────────────────────────────────────────────────────────────────

function _cards(html) {
  var out = [], seen = {};
  var re = /href="(https?:\/\/[^"]+\/video\/\d+\/[^"]+\/)"[^>]*title="([^"]+)"/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var href = _abs(m[1]);
    var title = _text(m[2]);
    if (!href || !title || seen[href]) continue;
    seen[href] = 1;

    var start = Math.max(0, m.index - 30);
    var win = html.slice(start, m.index + 1600);
    var cover = (win.match(/data-webp="(https?:\/\/[^"]+videos_screenshots[^"]+)"/i)
      || win.match(/data-original="(https?:\/\/[^"]+videos_screenshots[^"]+)"/i)
      || win.match(/src="(https?:\/\/[^"]+videos_screenshots[^"]+)"/i)
      || [])[1];
    if (cover && _isLogo(cover)) cover = null;

    var id = (href.match(/\/video\/(\d+)\//) || [])[1] || href;
    out.push({
      id: id,
      url: href,
      title: title,
      cover: cover ? _abs(cover) : null,
      type: 'movie',
      sourceId: SOURCE_ID
    });
  }

  // variante: title antes de href
  if (out.length < 5) {
    re = /title="([^"]+)"[^>]*href="(https?:\/\/[^"]+\/video\/\d+\/[^"]+\/)"/gi;
    while ((m = re.exec(html)) !== null) {
      var href2 = _abs(m[2]);
      var title2 = _text(m[1]);
      if (!href2 || !title2 || seen[href2]) continue;
      seen[href2] = 1;
      var id2 = (href2.match(/\/video\/(\d+)\//) || [])[1] || href2;
      out.push({
        id: id2,
        url: href2,
        title: title2,
        cover: null,
        type: 'movie',
        sourceId: SOURCE_ID
      });
    }
  }
  return out;
}

// ── Browse ──────────────────────────────────────────────────────────────────

function search(query, page) {
  var q = _text(query || '');
  if (!q) return Promise.resolve([]);
  var p = page && page > 1 ? page : 1;
  var slug = encodeURIComponent(q).replace(/%20/g, '-').replace(/\+/g, '-');
  var base = SITE + '/search/' + slug + '/';
  var url = p > 1 ? base + '?from_videos=' + p : base;
  return _get(url).then(function (html) {
    var items = _cards(html);
    if (!items.length && p > 1) {
      return _get(base + p + '/').then(_cards);
    }
    return items;
  }).catch(function () { return []; });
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
  return getHomePage('home', page);
}

// ── Detail ──────────────────────────────────────────────────────────────────

function getDetail(url) {
  var full = String(url || '');
  if (full.indexOf('http') !== 0) full = SITE + (full.charAt(0) === '/' ? full : '/' + full);
  full = _withSlash(full.replace(/#.*$/, ''));

  return _get(full, full).then(function (html) {
    var title = _text(
      (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]
      || (html.match(/property="og:title"\s+content="([^"]+)"/i) || [])[1]
      || (html.match(/<title>([^<]+)<\/title>/i) || [])[1]
      || ''
    );
    title = title
      .replace(/\s*[|\-]\s*pornolargo\.com.*$/i, '')
      .replace(/\s*[|\-]\s*Porno\s*Largo.*$/i, '')
      .replace(/^\s+|\s+$/g, '');
    if (!title) {
      var slug = (full.match(/\/video\/\d+\/([^/]+)/) || [])[1] || 'video';
      title = slug.replace(/-/g, ' ');
    }

    var cover = (html.match(/property="og:image"\s+content="([^"]+)"/i) || [])[1]
      || (html.match(/preview_url\s*:\s*'([^']+)'/) || [])[1]
      || null;
    if (cover) cover = _abs(cover);
    if (_isLogo(cover)) cover = null;

    if (!cover) {
      var vid = (full.match(/\/video\/(\d+)\//) || [])[1];
      if (vid) {
        var folder = String(Math.floor(parseInt(vid, 10) / 1000) * 1000);
        cover = SITE + '/contents/videos_screenshots/' + folder + '/' + vid + '/preview.jpg';
      }
    }

    var desc = _text(
      (html.match(/name="description"\s+content="([^"]+)"/i) || [])[1] || ''
    );
    if (desc.length > 900) desc = desc.slice(0, 900) + '…';

    var genres = [], seenG = {};
    var h1 = html.indexOf('<h1');
    var scope = h1 >= 0 ? html.slice(h1, h1 + 9000) : html;
    var gm, gre = /href="[^"]*\/categories\/([^"/]+)\/"[^>]*>([^<]+)</gi;
    while ((gm = gre.exec(scope)) !== null && genres.length < 8) {
      var g = _text(gm[2]) || gm[1].replace(/-/g, ' ');
      if (g && g.length < 40 && !seenG[g.toLowerCase()]) {
        seenG[g.toLowerCase()] = 1;
        genres.push(g);
      }
    }

    var id = (full.match(/\/video\/(\d+)\//) || [])[1] || title;
    return {
      id: id,
      url: full,
      title: title,
      cover: cover,
      description: desc,
      genres: genres,
      type: 'movie',
      sourceId: SOURCE_ID,
      episodes: [{
        id: id,
        number: 1,
        title: title,
        url: 'pl://' + encodeURIComponent(full)
      }]
    };
  });
}

function getEpisodes(url) {
  return getDetail(url).then(function (d) { return d.episodes || []; });
}

// ── KVS deobfuscation ───────────────────────────────────────────────────────

function _kvsToken(license) {
  if (typeof license !== 'string') return null;
  var code = license.replace(/\$/g, '');
  if (!code || /\D/.test(code)) return null;

  var values = [];
  for (var i = 0; i < code.length; i++) values.push(parseInt(code.charAt(i), 10));

  var mod = code.replace(/0/g, '1');
  var center = Math.floor(mod.length / 2);
  var front = parseInt(mod.slice(0, center + 1), 10);
  var back = parseInt(mod.slice(center), 10);
  if (isNaN(front) || isNaN(back)) return null;

  var prod = String(4 * Math.abs(front - back)).replace(/\D/g, '').slice(0, center + 1);
  if (!prod) return null;

  var token = [];
  for (var index = 0; index < prod.length; index++) {
    var cur = parseInt(prod.charAt(index), 10);
    for (var offset = 0; offset < 4; offset++) {
      var v = values[index + offset];
      if (v == null) return null;
      token.push((v + cur) % 10);
    }
  }
  return token;
}

function _kvsRealUrl(videoUrl, license) {
  if (typeof videoUrl !== 'string') return null;
  if (videoUrl.indexOf('function/0/') !== 0) return videoUrl;

  var token = _kvsToken(license);
  if (!token) return null;

  var rest = videoUrl.slice('function/0/'.length);
  var qi = rest.indexOf('?');
  var path = qi >= 0 ? rest.slice(0, qi) : rest;
  var query = qi >= 0 ? rest.slice(qi + 1) : '';

  var parts = path.split('/');
  // 0 'https:', 1 '', 2 host, 3 'get_file', 4 N, 5 HASH ...
  var hashPart = parts[5];
  if (!hashPart || hashPart.length < 32) return null;

  var magic = hashPart.slice(0, 32);
  for (var o = magic.length - 1; o >= 0; o--) {
    var sum = 0;
    for (var k = o + 1; k < token.length; k++) sum += token[k];
    var l = (o + sum) % 32;
    var arr = magic.split('');
    var tmp = arr[o];
    arr[o] = arr[l];
    arr[l] = tmp;
    magic = arr.join('');
  }
  parts[5] = magic + hashPart.slice(32);

  var out = parts.join('/');
  if (query) out += '?' + query;
  return out;
}

function _parseFlashvars(html) {
  var vars = {};
  var m, re = /([%\w_]+)\s*:\s*'([^']*)'/g;
  while ((m = re.exec(html)) !== null) {
    if (vars[m[1]] == null) vars[m[1]] = m[2];
  }
  re = /([%\w_]+)\s*:\s*"([^"]*)"/g;
  while ((m = re.exec(html)) !== null) {
    if (vars[m[1]] == null) vars[m[1]] = m[2];
  }

  var list = [];
  var keys = ['video_url', 'video_alt_url'];
  for (var n = 2; n <= 6; n++) keys.push('video_alt_url' + n);
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var raw = vars[key];
    if (raw && (raw.indexOf('http') >= 0 || raw.indexOf('function/0/') === 0)) {
      list.push({ key: key, raw: raw, label: vars[key + '_text'] || null });
    }
  }
  return { list: list, license: vars.license_code || null };
}

function _qualityNum(q) {
  q = String(q || '').toLowerCase();
  if (q.indexOf('4k') >= 0) return 2160;
  if (q.indexOf('2k') >= 0) return 1440;
  var n = q.match(/(\d+)/);
  return n ? parseInt(n[1], 10) : 0;
}

function getVideoSources(episodeUrl) {
  var raw = String(episodeUrl || '');
  var pageUrl = raw;
  if (raw.indexOf('pl://') === 0) {
    try { pageUrl = decodeURIComponent(raw.slice(5)); } catch (e) { pageUrl = raw.slice(5); }
  }
  if (pageUrl.indexOf('http') !== 0) {
    pageUrl = SITE + (pageUrl.charAt(0) === '/' ? pageUrl : '/' + pageUrl);
  }
  pageUrl = _withSlash(pageUrl.replace(/#.*$/, ''));

  return _get(pageUrl, pageUrl).then(function (html) {
    if (!html) return [];

    var fv = _parseFlashvars(html);
    var out = [], seen = {};

    function add(url, quality) {
      if (!url) return;
      url = String(url).replace(/\\\//g, '/');
      if (url.indexOf('//') === 0) url = 'https:' + url;
      if (!/^https?:\/\//i.test(url) || _isPreview(url) || seen[url]) return;
      seen[url] = 1;
      quality = quality || (url.match(/_(\d+p)/i) || [])[1] || 'mp4';
      out.push({
        url: url,
        label: 'PornoLargo ' + quality,
        quality: quality,
        container: 'mp4',
        headers: {
          Referer: pageUrl,
          'User-Agent': UA
        }
      });
    }

    for (var i = 0; i < fv.list.length; i++) {
      var v = fv.list[i];
      var real = _kvsRealUrl(v.raw, fv.license);
      if (real) add(real, v.label);
    }

    // respaldo: get_file en claro
    if (!out.length) {
      var gre = /(https?:\/\/[\w./_:%\-]+\/get_file\/[\w./_\-]+\.mp4[^"'\s]*)/gi;
      var gm;
      while ((gm = gre.exec(html)) !== null) add(gm[1], null);
    }

    out.sort(function (a, b) {
      return _qualityNum(b.quality) - _qualityNum(a.quality);
    });
    return out;
  }).catch(function () { return []; });
}
