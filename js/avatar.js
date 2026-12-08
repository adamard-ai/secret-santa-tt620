/*
 * Kahoot-style avatars: a character drawn from 7 picks, as an SVG.
 *
 * An avatar is an array of 7 small numbers:
 *   [species, color, eyes, mouth, hat, accessory, background]
 * Each one is stored in the link as 4 bits, so every list here can hold at most 16 items.
 * Only ever ADD new items at the END of a list; old links keep their positions.
 */
'use strict';

window.SS_AVATAR = (function () {
  var INK = '#2B2118';

  var SPECIES = ['Գնդիկ', 'Կատու', 'Արջ', 'Նապաստակ', 'Աղվես', 'Մուկ', 'Հրեշ', 'Այլմոլորակային'];
  var COLORS = [
    ['Անանուխի', '#7FD8BE'],
    ['Երկնագույն', '#8FD3F4'],
    ['Յասամանագույն', '#B9A3F5'],
    ['Վարդագույն', '#F7A1C4'],
    ['Դեղձագույն', '#FFB38A'],
    ['Արևադեղին', '#FFD45C'],
    ['Լայմ', '#B6E36B'],
    ['Մարջանագույն', '#FF7F6E'],
    ['Ձյունաճերմակ', '#F4F1EA'],
    ['Շոկոլադե', '#9C6B4E']
  ];
  var EYES = ['Կետեր', 'Փայլուն', 'Ուրախ', 'Աչքով անող', 'Քնկոտ', 'Աստղեր', 'Սրտիկներ', 'Լուրջ'];
  var MOUTHS = ['Ժպիտ', 'Լայն ժպիտ', 'Կատվի բերան', 'Զարմացած', 'Լեզուն դուրս', 'Քմծիծաղ'];
  var HATS = ['Չկա', 'Ձմեռ պապի գլխարկ', 'Գործած գլխարկ', 'Թագ', 'Ցիլինդր', 'Եղջերուի եղջյուրներ', 'Ականջակալներ', 'Տոնական գլխարկ', 'Էլֆի գլխարկ'];
  var ACCS = ['Չկա', 'Շարֆ', 'Ակնոց', 'Արևային ակնոց', 'Թիթեռնիկ փողկապ', 'Բեղեր'];
  var BGS = [
    ['Կանաչ', '#2E7D55'],
    ['Կարմիր', '#D8342B'],
    ['Կապույտ', '#2F6FD6'],
    ['Մանուշակագույն', '#7B4FC9'],
    ['Դեղին', '#F2C230'],
    ['Վարդագույն', '#E06AA8'],
    ['Գիշեր', '#1E2B57'],
    ['Փիրուզագույն', '#12A594']
  ];
  var SIZES = [SPECIES.length, COLORS.length, EYES.length, MOUTHS.length, HATS.length, ACCS.length, BGS.length];

  /* ---------- colour helpers ---------- */
  function mix(hex, rgb, t) {
    var n = parseInt(hex.slice(1), 16);
    var c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v, i) { return Math.round(v + (rgb[i] - v) * t); });
    return '#' + ((1 << 24) | (c[0] << 16) | (c[1] << 8) | c[2]).toString(16).slice(1);
  }
  function shade(hex, t) { return mix(hex, [43, 33, 24], t); }
  function tint(hex, t) { return mix(hex, [255, 255, 255], t); }

  /* ---------- tiny SVG writers ---------- */
  function n(v) { return Math.round(v * 10) / 10; }
  function path(d, fill, extra) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (extra || '') + '/>'; }
  function circle(cx, cy, r, fill, extra) { return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(r) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function ellipse(cx, cy, rx, ry, fill, extra) { return '<ellipse cx="' + n(cx) + '" cy="' + n(cy) + '" rx="' + n(rx) + '" ry="' + n(ry) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  var NOSTROKE = ' stroke="none"';
  function sw(w) { return ' stroke-width="' + w + '"'; }
  // A thick line with an ink outline: draw it twice, wide ink first.
  function outlined(d, color, w) {
    return path(d, 'none', sw(w + 3)) + path(d, 'none', ' stroke="' + color + '"' + sw(w));
  }
  // Mirror a path's x coordinates around x = 50 (only for absolute commands).
  function mirror(d) {
    return d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, function (m, x, y) { return n(100 - Number(x)) + ' ' + y; });
  }
  function both(d, fill, extra) { return path(d, fill, extra) + path(mirror(d), fill, extra); }

  var BODY = 'M14 104 C14 89 29 81 50 81 C71 81 86 89 86 104 Z';

  /* ---------- species: shape + where the face goes ---------- */
  // top: y of the head top (hats sit there), ey: eye line, my: mouth line, dx: half the eye spacing.
  function species(i, c) {
    var dark = shade(c, 0.24);
    switch (i) {
      case 0: // blob, a gumdrop with a sprout
        return {
          top: 30, ey: 56, my: 67, dx: 10.5, noBody: true,
          back: path('M50 31 C49 26 50 22 52.5 19.5', 'none', sw(2.4)) +
            path('M52 20 C54.5 14.5 61 13.5 64.5 16.5 C61.5 21 56.5 22.5 52 20 Z', '#6CC070', sw(2)),
          head: path('M15 104 L15 67 C15 44 31 30 50 30 C69 30 85 44 85 67 L85 104 Z', c),
          front: ellipse(29, 47, 5.5, 3.2, '#FFFFFF', NOSTROKE + ' opacity=".55" transform="rotate(-35 29 47)"')
        };
      case 1: // cat
        return {
          top: 34, ey: 55, my: 68, dx: 10.5,
          back: both('M26 50 L28 21 L46 36 Z', c) + both('M30.5 41 L31.5 28 L40.5 35.5 Z', dark, NOSTROKE),
          head: ellipse(50, 58, 27, 24, c),
          over: path('M47 62 L53 62 L50 65.5 Z', '#E8607F', sw(1.6)) +
            path('M31 63 L19 61 M31 67 L19 68 M69 63 L81 61 M69 67 L81 68', 'none', sw(1.8))
        };
      case 2: // bear
        return {
          top: 32, ey: 53, my: 70, dx: 10.5,
          back: circle(29, 36, 10, c) + circle(71, 36, 10, c) + circle(29, 36, 5, dark, NOSTROKE) + circle(71, 36, 5, dark, NOSTROKE),
          head: circle(50, 58, 26, c),
          front: ellipse(50, 66.5, 12.5, 9.5, tint(c, 0.55), sw(2.2)),
          over: ellipse(50, 62, 4.6, 3.3, INK, NOSTROKE)
        };
      case 3: // bunny: soft hats get holes for the ears
        return {
          top: 35, ey: 57, my: 69, dx: 10, earsOver: [1, 2, 8],
          back: both('M40 39 C33 27 31 9 38 6 C45 4 48 22 46 38 Z', c) + both('M41 33 C37.5 24 36.5 13 39 11 C41.5 10 43.5 21 43.5 32 Z', dark, NOSTROKE),
          head: circle(50, 60, 25, c),
          over: ellipse(50, 63.5, 3.2, 2.3, '#E8607F', sw(1.4))
        };
      case 4: // fox
        return {
          top: 31, ey: 53, my: 71, dx: 11,
          back: both('M23 50 L24 17 L46 34 Z', c) + both('M28 43 L28.5 26 L40 35 Z', INK, NOSTROKE),
          head: path('M20 52 C20 38 33 31 50 31 C67 31 80 38 80 52 C80 58 77 62 72 64 C67 74 59 82 50 82 C41 82 33 74 28 64 C23 62 20 58 20 52 Z', c),
          front: path('M28 64 C36 64 44 68 50 75 C56 68 64 64 72 64 C67 74 59 82 50 82 C41 82 33 74 28 64 Z', '#FFF7EC', sw(2.2)),
          over: ellipse(50, 65.5, 3.8, 2.8, INK, NOSTROKE)
        };
      case 5: // mouse
        return {
          top: 37, ey: 57, my: 70, dx: 10,
          back: circle(25, 37, 14, c) + circle(75, 37, 14, c) + circle(25, 37, 8.5, dark, NOSTROKE) + circle(75, 37, 8.5, dark, NOSTROKE),
          head: ellipse(50, 60, 25, 23, c),
          over: circle(50, 64.5, 3, '#E8607F', sw(1.4)) +
            path('M33 65 L22 63 M33 69 L22 70 M67 65 L78 63 M67 69 L78 70', 'none', sw(1.8))
        };
      case 6: // monster
        return {
          top: 32, ey: 54, my: 68, dx: 10.5,
          back: both('M33 40 C27 32 26 22 30 14 C34 22 40 28 43 34 Z', '#FFF1D6'),
          head: path('M23 54 C23 39 34 32 50 32 C66 32 77 39 77 54 L77 73 C77 79 73 82 67 82 L33 82 C27 82 23 79 23 73 Z', c),
          front: circle(30.5, 66, 3.2, dark, NOSTROKE) + circle(70, 45, 3.6, dark, NOSTROKE) + circle(70.5, 71, 2.4, dark, NOSTROKE) + circle(27, 46, 2, dark, NOSTROKE)
        };
      default: // alien
        return {
          top: 30, ey: 56, my: 70, dx: 11,
          back: outlined('M41 34 L35 17 M59 34 L65 17', c, 2.2) + circle(35, 15, 4.2, '#FFD45C') + circle(65, 15, 4.2, '#FFD45C'),
          head: path('M50 30 C69 30 80 42 78 56 C76 72 64 82 50 82 C36 82 24 72 22 56 C20 42 31 30 50 30 Z', c),
          front: ellipse(33, 44, 4.5, 2.6, '#FFFFFF', NOSTROKE + ' opacity=".45" transform="rotate(-30 33 44)"')
        };
    }
  }

  /* ---------- eyes ---------- */
  function star(x, y, r) {
    var pts = [];
    for (var k = 0; k < 10; k++) {
      var a = -Math.PI / 2 + k * Math.PI / 5;
      var rr = k % 2 ? r * 0.45 : r;
      pts.push(n(x + rr * Math.cos(a)) + ' ' + n(y + rr * Math.sin(a)));
    }
    return path('M' + pts.join(' L') + ' Z', '#FFD45C', sw(1.5));
  }
  function heart(x, y) {
    return path('M' + n(x) + ' ' + n(y + 4.5) + ' C' + n(x - 7.5) + ' ' + n(y - 0.5) + ' ' + n(x - 5.5) + ' ' + n(y - 7) + ' ' + n(x) + ' ' + n(y - 2.8) +
      ' C' + n(x + 5.5) + ' ' + n(y - 7) + ' ' + n(x + 7.5) + ' ' + n(y - 0.5) + ' ' + n(x) + ' ' + n(y + 4.5) + ' Z', '#E8435A', sw(1.5));
  }
  function arcUp(x, y) { return path('M' + n(x - 5) + ' ' + n(y + 1.5) + ' Q' + n(x) + ' ' + n(y - 5) + ' ' + n(x + 5) + ' ' + n(y + 1.5), 'none', sw(2.8)); }
  function eye(kind, x, y, side) {
    switch (kind) {
      case 0: return circle(x, y, 3.7, INK, NOSTROKE);
      case 1: return circle(x, y, 5.8, INK, NOSTROKE) + circle(x - 1.9, y - 2.1, 2.1, '#FFFFFF', NOSTROKE) + circle(x + 1.8, y + 1.9, 1, '#FFFFFF', NOSTROKE);
      case 2: return arcUp(x, y);
      case 3: return side < 0 ? circle(x, y, 3.7, INK, NOSTROKE) : arcUp(x, y);
      case 4: return path('M' + n(x - 5) + ' ' + n(y) + ' A5 5 0 0 0 ' + n(x + 5) + ' ' + n(y) + ' Z', INK, NOSTROKE) + path('M' + n(x - 6.5) + ' ' + n(y) + ' H' + n(x + 6.5), 'none', sw(2.6));
      case 5: return star(x, y, 6.3);
      case 6: return heart(x, y);
      default:
        return circle(x, y + 0.5, 3.4, INK, NOSTROKE) +
          path(side < 0 ? 'M' + n(x - 6) + ' ' + n(y - 7.5) + ' L' + n(x + 4) + ' ' + n(y - 4.5) : 'M' + n(x - 4) + ' ' + n(y - 4.5) + ' L' + n(x + 6) + ' ' + n(y - 7.5), 'none', sw(2.8));
    }
  }

  /* ---------- mouths ---------- */
  function mouth(kind, y) {
    function q(a) { return n(y + a); }
    switch (kind) {
      case 0: return path('M43 ' + q(-1) + ' Q50 ' + q(5.5) + ' 57 ' + q(-1), 'none', sw(2.8));
      case 1: return path('M41.5 ' + q(-2) + ' Q50 ' + q(12) + ' 58.5 ' + q(-2) + ' Z', '#7A2230', sw(2.4)) + ellipse(50, y + 3.1, 3.8, 1.8, '#F27B95', NOSTROKE);
      case 2: return path('M44 ' + q(-1.5) + ' Q47 ' + q(3.5) + ' 50 ' + q(0) + ' Q53 ' + q(3.5) + ' 56 ' + q(-1.5), 'none', sw(2.6));
      case 3: return ellipse(50, y + 1, 3.6, 4.6, '#7A2230', sw(2.4));
      case 4: return path('M50.5 ' + q(1.5) + ' C50.5 ' + q(8.5) + ' 57.5 ' + q(8.5) + ' 57 ' + q(0.5) + ' Z', '#F27B95', sw(2.2)) + path('M43 ' + q(-1) + ' Q50 ' + q(5) + ' 57 ' + q(-1), 'none', sw(2.8));
      default: return path('M44 ' + q(1.5) + ' Q51 ' + q(3.5) + ' 57 ' + q(-2.5), 'none', sw(2.8));
    }
  }

  /* ---------- hats: [drawn behind the head, drawn in front] ---------- */
  function hat(kind, T) {
    function y(a) { return n(T + a); }
    switch (kind) {
      case 1: // Santa
        return ['',
          path('M27 ' + y(1) + ' C28 ' + y(-18) + ' 42 ' + y(-26) + ' 58 ' + y(-25) + ' C69 ' + y(-24) + ' 79 ' + y(-16) + ' 82 ' + y(-6) + ' L74 ' + y(1) + ' Z', '#D8342B') +
          circle(82, T - 6, 5.5, '#FFFFFF') +
          '<rect x="23" y="' + y(-5) + '" width="54" height="11" rx="5.5" fill="#FFFFFF"/>'];
      case 2: // knitted beanie
        return ['',
          path('M25 ' + y(5) + ' C25 ' + y(-19) + ' 75 ' + y(-19) + ' 75 ' + y(5) + ' Z', '#3E6FD8') +
          path('M27.5 ' + y(-5.5) + ' C36 ' + y(-10) + ' 64 ' + y(-10) + ' 72.5 ' + y(-5.5), 'none', ' stroke="#FFFFFF"' + sw(3)) +
          '<rect x="23" y="' + y(-1) + '" width="54" height="10" rx="4" fill="#6C93E6"/>' +
          path('M29 ' + y(0.5) + ' V' + y(7.5) + ' M35 ' + y(0.5) + ' V' + y(7.5) + ' M41 ' + y(0.5) + ' V' + y(7.5) + ' M47 ' + y(0.5) + ' V' + y(7.5) + ' M53 ' + y(0.5) + ' V' + y(7.5) + ' M59 ' + y(0.5) + ' V' + y(7.5) + ' M65 ' + y(0.5) + ' V' + y(7.5) + ' M71 ' + y(0.5) + ' V' + y(7.5), 'none', ' stroke="#3E6FD8"' + sw(1.4)) +
          circle(50, T - 17, 6, '#FFFFFF')];
      case 3: // crown
        return ['',
          path('M28 ' + y(4) + ' L26 ' + y(-14) + ' L37.5 ' + y(-5) + ' L50 ' + y(-18) + ' L62.5 ' + y(-5) + ' L74 ' + y(-14) + ' L72 ' + y(4) + ' Z', '#FFC93C') +
          circle(26, T - 14, 2.3, '#FFC93C', sw(1.6)) + circle(50, T - 18, 2.3, '#FFC93C', sw(1.6)) + circle(74, T - 14, 2.3, '#FFC93C', sw(1.6)) +
          circle(50, T - 1, 2.7, '#E8435A', sw(1.4)) + circle(38.5, T + 0.5, 2, '#2F6FD6', sw(1.4)) + circle(61.5, T + 0.5, 2, '#2F6FD6', sw(1.4))];
      case 4: // top hat
        return ['',
          ellipse(50, T + 2, 27, 5, '#2E2A33') +
          path('M34 ' + y(1.5) + ' L35 ' + y(-24) + ' L65 ' + y(-24) + ' L66 ' + y(1.5) + ' Z', '#2E2A33') +
          path('M34.3 ' + y(-6) + ' L65.7 ' + y(-6) + ' L65.9 ' + y(-0.5) + ' L34.1 ' + y(-0.5) + ' Z', '#D8342B', sw(2)) +
          path('M39.5 ' + y(-20) + ' V' + y(-10), 'none', ' stroke="#5E5768"' + sw(2))];
      case 5: // antlers grow from behind the head
        var left = 'M41 ' + y(4) + ' C39 ' + y(-5) + ' 34 ' + y(-12) + ' 28 ' + y(-19) + ' M34 ' + y(-11) + ' L24 ' + y(-8) + ' M30.5 ' + y(-16) + ' L32.5 ' + y(-24);
        return [outlined(left, '#A9764F', 4) + outlined(mirror(left), '#A9764F', 4), ''];
      case 6: // headphones
        return ['',
          outlined('M21 ' + y(17) + ' C21 ' + y(-12) + ' 79 ' + y(-12) + ' 79 ' + y(17), '#3B3F4A', 4.4) +
          '<rect x="14" y="' + y(10) + '" width="12" height="20" rx="5.5" fill="#FF6B6B"/>' +
          '<rect x="74" y="' + y(10) + '" width="12" height="20" rx="5.5" fill="#FF6B6B"/>'];
      case 7: // party hat
        return ['',
          '<g transform="rotate(-10 50 ' + y(0) + ')">' +
          path('M38.5 ' + y(3) + ' L50 ' + y(-25) + ' L61.5 ' + y(3) + ' Z', '#7B4FC9') +
          path('M41.5 ' + y(-4) + ' L58.5 ' + y(-4) + ' M44.6 ' + y(-12) + ' L55.4 ' + y(-12), 'none', ' stroke="#FFD45C"' + sw(2.4)) +
          circle(50, T - 26, 3.8, '#FFD45C') + '</g>'];
      case 8: // elf hat with a bell
        return ['',
          path('M28 ' + y(1) + ' C34 ' + y(-10) + ' 46 ' + y(-23) + ' 64 ' + y(-26) + ' C60 ' + y(-17) + ' 64 ' + y(-6) + ' 72 ' + y(1) + ' Z', '#2F8F5B') +
          circle(64, T - 26, 3.8, '#FFC93C') +
          path('M24 ' + y(-5) + ' H76 V' + y(2) + ' L72 ' + y(6) + ' L68 ' + y(2) + ' L64 ' + y(6) + ' L60 ' + y(2) + ' L56 ' + y(6) + ' L52 ' + y(2) + ' L48 ' + y(6) + ' L44 ' + y(2) + ' L40 ' + y(6) + ' L36 ' + y(2) + ' L32 ' + y(6) + ' L28 ' + y(2) + ' L24 ' + y(5) + ' Z', '#D8342B')];
      default:
        return ['', ''];
    }
  }

  /* ---------- accessories ---------- */
  function accessory(kind, s) {
    var lx = 50 - s.dx, rx = 50 + s.dx, y = s.ey;
    switch (kind) {
      case 1: // scarf
        return path('M60 90 L58 106 L71 106 L70 88 Z', '#D8342B') +
          path('M21 79 C33 87 67 87 79 79 L81 88 C67 96 33 96 19 88 Z', '#D8342B') +
          path('M32 86.5 L30.5 93 M44 88.5 L43.5 95 M56 88.5 L56.5 95 M68 86.5 L69.5 93', 'none', ' stroke="#FFFFFF"' + sw(2.2));
      case 2: // glasses
        return circle(lx, y, 8, 'rgba(255,255,255,0.3)', sw(2.6)) + circle(rx, y, 8, 'rgba(255,255,255,0.3)', sw(2.6)) +
          path('M' + n(lx + 8) + ' ' + n(y - 1) + ' Q50 ' + n(y - 4.5) + ' ' + n(rx - 8) + ' ' + n(y - 1) + ' M' + n(lx - 8) + ' ' + n(y - 1.5) + ' L' + n(lx - 13) + ' ' + n(y - 3.5) + ' M' + n(rx + 8) + ' ' + n(y - 1.5) + ' L' + n(rx + 13) + ' ' + n(y - 3.5), 'none', sw(2.6));
      case 3: // sunglasses
        var lens = function (x) {
          return path('M' + n(x - 9) + ' ' + n(y - 5) + ' H' + n(x + 9) + ' C' + n(x + 9) + ' ' + n(y + 3) + ' ' + n(x + 6) + ' ' + n(y + 7) + ' ' + n(x) + ' ' + n(y + 7) +
            ' C' + n(x - 6) + ' ' + n(y + 7) + ' ' + n(x - 9) + ' ' + n(y + 3) + ' ' + n(x - 9) + ' ' + n(y - 5) + ' Z', '#1E1A17', sw(2.4)) +
            path('M' + n(x - 5) + ' ' + n(y - 1) + ' L' + n(x - 1.5) + ' ' + n(y - 3.4), 'none', ' stroke="#FFFFFF" opacity=".75"' + sw(1.8));
        };
        return lens(lx) + lens(rx) + path('M' + n(lx + 9) + ' ' + n(y - 3.5) + ' H' + n(rx - 9), 'none', sw(2.6));
      case 4: // bow tie
        return path('M50 84 L38.5 77.5 L38.5 90.5 Z', '#E23B3B', sw(2.2)) + path('M50 84 L61.5 77.5 L61.5 90.5 Z', '#E23B3B', sw(2.2)) +
          '<rect x="46" y="80" width="8" height="8" rx="2.5" fill="#B82525" stroke-width="2.2"/>';
      case 5: // mustache
        var m = s.my - 4;
        var q = function (a) { return n(m + a); };
        return path('M50 ' + q(0) + ' C46 ' + q(-4) + ' 40 ' + q(-3) + ' 37 ' + q(1) + ' C35 ' + q(3) + ' 32 ' + q(2) + ' 31 ' + q(0) +
          ' C32.5 ' + q(5) + ' 40 ' + q(6.5) + ' 44 ' + q(3.5) + ' C47 ' + q(1.5) + ' 49 ' + q(1.5) + ' 50 ' + q(1.5) +
          ' C51 ' + q(1.5) + ' 53 ' + q(1.5) + ' 56 ' + q(3.5) + ' C60 ' + q(6.5) + ' 67.5 ' + q(5) + ' 69 ' + q(0) +
          ' C68 ' + q(2) + ' 65 ' + q(3) + ' 63 ' + q(1) + ' C60 ' + q(-3) + ' 54 ' + q(-4) + ' 50 ' + q(0) + ' Z', '#3B2A1A', sw(1.6));
      default:
        return '';
    }
  }

  /* ---------- public ---------- */
  var uid = 0;

  function valid(a) {
    if (!Array.isArray(a) || a.length !== 7) return null;
    for (var i = 0; i < 7; i++) {
      if (!Number.isInteger(a[i]) || a[i] < 0 || a[i] >= SIZES[i]) return null;
    }
    return a.slice();
  }

  function random() {
    return SIZES.map(function (size, i) {
      // Bare heads and faces are fine, just less likely when shuffling.
      if ((i === 4 || i === 5) && Math.random() < 0.25) return 0;
      return Math.floor(Math.random() * size);
    });
  }

  // Old links have no avatar: give them a steady one made from their text.
  function fromSeed(text) {
    var h = 2166136261;
    var s = String(text || '');
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return SIZES.map(function (size) {
      h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
      return h % size;
    });
  }

  // The drawing inside a 100×100 box, clipped to a circle.
  function inner(a) {
    a = valid(a) || [0, 0, 0, 0, 0, 0, 0];
    var id = 'avc' + (++uid);
    var c = COLORS[a[1]][1];
    var s = species(a[0], c);
    var h = hat(a[4], s.top);
    var face = eye(a[2], 50 - s.dx, s.ey, -1) + eye(a[2], 50 + s.dx, s.ey, 1) + mouth(a[3], s.my);
    var earsOver = !!s.earsOver && s.earsOver.indexOf(a[4]) !== -1;
    return '<defs><clipPath id="' + id + '"><circle cx="50" cy="50" r="50"/></clipPath></defs>' +
      '<g clip-path="url(#' + id + ')">' +
      '<rect width="100" height="100" fill="' + BGS[a[6]][1] + '"/>' +
      '<g stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
      h[0] + (earsOver ? '' : s.back || '') + (s.noBody ? '' : path(BODY, c)) + s.head + (s.front || '') + face + (s.over || '') +
      accessory(a[5], s) + h[1] + (earsOver ? s.back : '') +
      '</g></g>';
  }

  function svg(a, cls) {
    return '<svg class="' + (cls || 'avatar-svg') + '" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + inner(a) + '</svg>';
  }

  return {
    PARTS: [
      { key: 'species', label: 'Կերպար', items: SPECIES },
      { key: 'color', label: 'Գույն', items: COLORS.map(function (x) { return x[0]; }) },
      { key: 'eyes', label: 'Աչքեր', items: EYES },
      { key: 'mouth', label: 'Բերան', items: MOUTHS },
      { key: 'hat', label: 'Գլխարկ', items: HATS },
      { key: 'acc', label: 'Աքսեսուար', items: ACCS },
      { key: 'bg', label: 'Ֆոն', items: BGS.map(function (x) { return x[0]; }) }
    ],
    SIZES: SIZES,
    valid: valid,
    random: random,
    fromSeed: fromSeed,
    inner: inner,
    svg: svg
  };
})();
