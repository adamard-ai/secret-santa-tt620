/*
 * Packs a wish tag into a short, URL-safe string (and back).
 *
 * Layout (version 2):
 *   [0] version  [1] checksum of everything after it
 *   [2..5] time in minutes since 1970 (uint32, big-endian)
 *   [6] color index (255 = none)
 *   interests bitmask, gifts bitmask   (varint length + bytes, bit i = item i)
 *   name, wish, avoid, note            (varint length + UTF-8 bytes)
 *   avatar                             (4 bytes: 7 parts, 4 bits each; version 2+)
 *   own words per group: interests, then gifts (varint count, then group key + text, each varint length + UTF-8; version 4)
 *   (version 3 had one "other interest" and one "other gift" string here)
 * Version 1 links (no avatar) still open; their avatar comes back as null.
 * Trailing bytes are ignored, so an extra character added by a chat app does no harm.
 */
'use strict';

window.SS_CODEC = (function () {
  var VERSION = 4;
  var utf8enc = new TextEncoder();
  var utf8dec = new TextDecoder('utf-8');

  function pushVarint(out, n) {
    while (n >= 0x80) {
      out.push((n & 0x7f) | 0x80);
      n = n >>> 7;
    }
    out.push(n);
  }

  function readVarint(buf, pos) {
    var n = 0;
    var shift = 0;
    var b;
    do {
      if (pos.i >= buf.length || shift > 21) throw new Error('varint');
      b = buf[pos.i++];
      n |= (b & 0x7f) << shift;
      shift += 7;
    } while (b & 0x80);
    return n;
  }

  function bitsFrom(ids) {
    if (!ids.length) return [];
    var max = Math.max.apply(null, ids);
    var bytes = new Array((max >> 3) + 1).fill(0);
    ids.forEach(function (id) { bytes[id >> 3] |= 1 << (id & 7); });
    return bytes;
  }

  function idsFrom(bytes) {
    var ids = [];
    for (var i = 0; i < bytes.length; i++) {
      for (var k = 0; k < 8; k++) if (bytes[i] & (1 << k)) ids.push(i * 8 + k);
    }
    return ids;
  }

  function toBase64url(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64url(str) {
    str = String(str).replace(/[^A-Za-z0-9_-]/g, '').replace(/-/g, '+').replace(/_/g, '/');
    var rem = str.length % 4;
    if (rem === 1) str = str.slice(0, -1);
    else if (rem) str += '===='.slice(rem);
    var bin = atob(str);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function encode(tag) {
    var body = [];
    var minutes = Math.floor((tag.time || Date.now()) / 60000) >>> 0;
    body.push((minutes >>> 24) & 255, (minutes >>> 16) & 255, (minutes >>> 8) & 255, minutes & 255);
    body.push(tag.color >= 0 ? tag.color : 255);
    [tag.interests || [], tag.gifts || []].forEach(function (ids) {
      var bits = bitsFrom(ids);
      pushVarint(body, bits.length);
      bits.forEach(function (b) { body.push(b); });
    });
    [tag.name, tag.wish, tag.avoid, tag.note].forEach(function (s) {
      var b = utf8enc.encode(s || '');
      pushVarint(body, b.length);
      for (var i = 0; i < b.length; i++) body.push(b[i]);
    });
    var av = (tag.avatar || []).concat([0, 0, 0, 0, 0, 0, 0, 0]).slice(0, 8).map(function (v) { return (v >>> 0) & 15; });
    for (var k = 0; k < 8; k += 2) body.push((av[k] << 4) | av[k + 1]);
    function pushStr(str) {
      var b = utf8enc.encode(str || '');
      pushVarint(body, b.length);
      for (var i = 0; i < b.length; i++) body.push(b[i]);
    }
    var others = tag.others || {};
    [others.interests || [], others.gifts || []].forEach(function (list) {
      pushVarint(body, list.length);
      list.forEach(function (pair) { pushStr(pair[0]); pushStr(pair[1]); });
    });
    var sum = 0;
    body.forEach(function (b) { sum = (sum + b) & 255; });
    var out = toBase64url([VERSION, sum].concat(body));
    // Some chat apps cut "-" or "_" off the end of a link; end on a letter instead.
    if (!/[A-Za-z0-9]$/.test(out)) out += 'A';
    return out;
  }

  function decode(str) {
    var buf = fromBase64url(str);
    var version = buf[0];
    if (buf.length < 13 || (version < 1 || version > 4)) throw new Error('version');
    var minutes = ((buf[2] << 24) | (buf[3] << 16) | (buf[4] << 8) | buf[5]) >>> 0;
    var pos = { i: 6 };
    var color = buf[pos.i++];
    var lists = [];
    var strs = [];
    var k, n;
    for (k = 0; k < 2; k++) {
      n = readVarint(buf, pos);
      if (pos.i + n > buf.length) throw new Error('short');
      lists.push(idsFrom(buf.subarray(pos.i, pos.i + n)));
      pos.i += n;
    }
    for (k = 0; k < 4; k++) {
      n = readVarint(buf, pos);
      if (pos.i + n > buf.length) throw new Error('short');
      strs.push(utf8dec.decode(buf.subarray(pos.i, pos.i + n)));
      pos.i += n;
    }
    var avatar = null;
    if (version >= 2) {
      if (pos.i + 4 > buf.length) throw new Error('short');
      avatar = [];
      for (k = 0; k < 4; k++) {
        avatar.push(buf[pos.i] >> 4, buf[pos.i] & 15);
        pos.i++;
      }
      avatar.length = 7;
    }
    function readStr() {
      var len = readVarint(buf, pos);
      if (pos.i + len > buf.length) throw new Error('short');
      var str = utf8dec.decode(buf.subarray(pos.i, pos.i + len));
      pos.i += len;
      return str;
    }
    var others = { interests: [], gifts: [] };
    if (version === 3) {
      var oi = readStr();
      var og = readStr();
      if (oi) others.interests.push(['', oi]);
      if (og) others.gifts.push(['', og]);
    } else if (version >= 4) {
      ['interests', 'gifts'].forEach(function (kind) {
        var count = readVarint(buf, pos);
        if (count > 64) throw new Error('others');
        for (var j = 0; j < count; j++) others[kind].push([readStr(), readStr()]);
      });
    }
    var sum = 0;
    for (var i = 2; i < pos.i; i++) sum = (sum + buf[i]) & 255;
    if (sum !== buf[1]) throw new Error('checksum');
    return {
      time: minutes * 60000,
      color: color === 255 ? -1 : color,
      interests: lists[0],
      gifts: lists[1],
      name: strs[0],
      wish: strs[1],
      avoid: strs[2],
      note: strs[3],
      avatar: avatar,
      others: others
    };
  }

  return { encode: encode, decode: decode };
})();
