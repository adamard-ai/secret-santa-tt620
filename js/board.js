/*
 * The class list behind the snowman, kept in a Google Sheet.
 *
 * Making a tag sends one row to a Google Form: "ss1 <tag> <device key> <signature>".
 * The form writes it into a Google Sheet that is published as CSV, and the snowman reads that.
 * Each device has its own secret key (kept in this browser). The first device to use a name
 * owns it: later rows with the same name are only accepted if they are signed by that device.
 * The organizer can remove any row by deleting it in the sheet.
 */
'use strict';

window.SS_BOARD = (function () {
  var CONFIG = {
    formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSchYJWru4vHotA-VuoSanw1ZOJHGhY0B7E8X566y7KBBMKFCQ/formResponse',
    entry: '2142875552',
    csvUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vRLexEoPcgWPvuIIbg2go6sSX8bd4TiGBukeBIgAwMB_0Jxz_hl-DzNoIfyd1SHBaiY3NMf1_ddr4Eh/pub?output=csv'
  };
  var STORE_KEY = 'ss-key-v1';
  var EC = { name: 'ECDSA', namedCurve: 'P-256' };
  var SIGN = { name: 'ECDSA', hash: { name: 'SHA-256' } };
  var ROW_RE = /ss1 ([A-Za-z0-9_-]+) ([A-Za-z0-9_-]+) ([A-Za-z0-9_-]+)/;
  var subtle = window.crypto && window.crypto.subtle;
  var utf8 = new TextEncoder();

  function b64(buf) {
    var bytes = new Uint8Array(buf);
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    var bin = atob(str);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function message(payload) { return utf8.encode('ss1|' + payload); }

  /* ---------- this device's key ---------- */
  function stored() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { return null; }
  }
  var keyPromise = null;
  function myKey() {
    if (!keyPromise) {
      var s = stored();
      if (s && s.priv && s.pub) {
        keyPromise = subtle.importKey('jwk', s.priv, EC, false, ['sign']).then(function (priv) {
          return { priv: priv, pub: s.pub };
        });
      } else {
        keyPromise = subtle.generateKey(EC, true, ['sign', 'verify']).then(function (pair) {
          return Promise.all([subtle.exportKey('jwk', pair.privateKey), subtle.exportKey('raw', pair.publicKey)]).then(function (x) {
            var pub = b64(x[1]);
            try { localStorage.setItem(STORE_KEY, JSON.stringify({ priv: x[0], pub: pub })); } catch (e) { /* private mode */ }
            return { priv: pair.privateKey, pub: pub };
          });
        });
      }
      keyPromise.catch(function () { keyPromise = null; });
    }
    return keyPromise;
  }
  // The public half of this device's key, without making one.
  function myPub() {
    var s = stored();
    return s && s.pub ? s.pub : null;
  }

  /* ---------- reading the sheet ---------- */
  function parseCsv(text) {
    var rows = [];
    var row = [];
    var cell = '';
    var quoted = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (quoted) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cell += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  var verified = {};
  function verify(r) {
    var id = r.payload + ' ' + r.pub + ' ' + r.sig;
    if (!(id in verified)) {
      verified[id] = subtle.importKey('raw', unb64(r.pub), EC, false, ['verify']).then(function (key) {
        return subtle.verify(SIGN, key, unb64(r.sig), message(r.payload));
      }).catch(function () { return false; });
    }
    return verified[id];
  }

  function signedIn(text) {
    var found = [];
    parseCsv(text).forEach(function (cells) {
      cells.forEach(function (c) {
        var m = ROW_RE.exec(c);
        if (m) found.push({ payload: m[1], pub: m[2], sig: m[3] });
      });
    });
    return found;
  }

  // Signed rows in the order they were sent. Google serves the published sheet from
  // several caches that lag behind each other, so ask three times and keep the fullest copy.
  function rows() {
    var sep = CONFIG.csvUrl.indexOf('?') === -1 ? '?' : '&';
    var tries = [0, 1, 2].map(function (i) {
      return fetch(CONFIG.csvUrl + sep + 't=' + Date.now() + i, { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(signedIn, function () { return null; });
    });
    return Promise.all(tries).then(function (copies) {
      var ok = copies.filter(Boolean);
      if (!ok.length) throw new Error('sheet');
      var found = ok.reduce(function (a, b) { return b.length > a.length ? b : a; });
      return Promise.all(found.map(verify)).then(function (good) {
        return found.filter(function (r, i) { return good[i]; });
      });
    });
  }

  /*
   * decode(payload) → { key: normalized name, ... } or null.
   * Returns { entries: [{ payload, pub, info }], owner: { name key → device key } }.
   * The newest tag of each device wins; a name belongs to the first device that used it.
   */
  function resolve(list, decode) {
    var byPub = {};
    var order = [];
    var owner = {};
    list.forEach(function (r) {
      var info = decode(r.payload);
      if (!info) return;
      if (owner[info.key] && owner[info.key] !== r.pub) return;
      owner[info.key] = r.pub;
      if (!byPub[r.pub]) order.push(r.pub);
      byPub[r.pub] = { payload: r.payload, pub: r.pub, info: info };
    });
    return { entries: order.map(function (p) { return byPub[p]; }), owner: owner };
  }

  // Everyone on the snowman. This device's latest tag is added at once,
  // because the published sheet can take a few minutes to catch up.
  // mineHidden: this device's tag lost its name to another device.
  function list(decode, myPayload) {
    return rows().then(function (found) {
      var pub = myPub();
      if (pub && myPayload) found = found.concat([{ payload: myPayload, pub: pub }]);
      var res = resolve(found, decode);
      res.mineHidden = !!(pub && myPayload && decode(myPayload)) && !res.entries.some(function (e) { return e.pub === pub; });
      return res;
    });
  }

  // True if another device already owns this name. A failed check never blocks anyone.
  function taken(key, decode) {
    return rows().then(function (found) {
      var owner = resolve(found, decode).owner[key];
      return !!owner && owner !== myPub();
    }, function () { return false; });
  }

  function send(payload) {
    return myKey().then(function (k) {
      return subtle.sign(SIGN, k.priv, message(payload)).then(function (sig) {
        var body = new URLSearchParams();
        body.append('entry.' + CONFIG.entry, 'ss1 ' + payload + ' ' + k.pub + ' ' + b64(sig));
        // The form answers without CORS headers; "no-cors" still delivers the row.
        return fetch(CONFIG.formUrl, { method: 'POST', mode: 'no-cors', body: body });
      });
    });
  }

  return { list: list, taken: taken, send: send, ready: !!subtle };
})();
