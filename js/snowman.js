/*
 * The class snowman: three snowballs packed with everyone's avatar.
 * Faces fill the bottom ball first, then the middle, then the head.
 */
'use strict';

window.SS_SNOWMAN = (function () {
  var A = window.SS_AVATAR;
  var NS = 'http://www.w3.org/2000/svg';
  var XLINK = 'http://www.w3.org/1999/xlink';
  var INK = '#2B2118';

  var BALLS = [
    { cx: 180, cy: 450, r: 108 }, // bottom
    { cx: 180, cy: 264, r: 84 },  // middle
    { cx: 180, cy: 124, r: 62 }   // head
  ];
  // Hat brim, scarf and its tail are drawn over the balls: no face goes under them.
  var COVERS = [
    { x: 128, y: 50, w: 104, h: 22 },
    { x: 130, y: 176, w: 100, h: 26 },
    { x: 197, y: 190, w: 24, h: 46 }
  ];
  var MIN_SLOTS = 24;

  function hitsCover(x, y, r) {
    return COVERS.some(function (c) {
      var nx = Math.max(c.x, Math.min(x, c.x + c.w));
      var ny = Math.max(c.y, Math.min(y, c.y + c.h));
      return (x - nx) * (x - nx) + (y - ny) * (y - ny) < r * r;
    });
  }

  // Concentric rings of faces inside one ball, outermost ring first.
  function packBall(b, r) {
    var step = 2 * r + 2.5;
    var outer = b.r - r - 3;
    var radii = [];
    for (var rho = outer; rho >= step / 2; rho -= step) radii.push(rho);
    var pts = [];
    radii.forEach(function (rho) {
      var n = Math.floor(Math.PI / Math.asin(Math.min(1, step / 2 / rho)));
      if (n < 2) n = 1;
      var best = [];
      // A face straight below the centre, or two faces either side of it: keep whichever loses fewer to the hat and scarf.
      [Math.PI / 2, Math.PI / 2 + Math.PI / n].forEach(function (start) {
        var ring = [];
        for (var k = 0; k < n; k++) {
          var a = start + k * 2 * Math.PI / n;
          var x = b.cx + rho * Math.cos(a);
          var y = b.cy + rho * Math.sin(a);
          if (!hitsCover(x, y, r)) ring.push({ x: x, y: y });
        }
        if (ring.length > best.length) best = ring;
      });
      pts = pts.concat(best);
    });
    var last = radii.length ? radii[radii.length - 1] : 0;
    if ((!radii.length && outer >= 0) || last >= step) {
      if (!hitsCover(b.cx, b.cy, r)) pts.push({ x: b.cx, y: b.cy });
    }
    return pts;
  }

  // Largest face size that still leaves a seat for everyone (and never fewer than 24 seats).
  function layout(count) {
    var need = Math.max(count, MIN_SLOTS);
    var r = 40;
    var balls;
    for (; r > 6; r -= 0.5) {
      balls = BALLS.map(function (b) { return packBall(b, r); });
      if (balls[0].length + balls[1].length + balls[2].length >= need) break;
    }
    var slots = [];
    balls.forEach(function (pts, bi) {
      var b = BALLS[bi];
      pts.sort(function (p, q) { return (q.y - p.y) || (Math.abs(p.x - b.cx) - Math.abs(q.x - b.cx)) || (p.x - q.x); });
      pts.forEach(function (p) { slots.push({ x: p.x, y: p.y, ball: bi }); });
    });
    return { r: r, slots: slots };
  }

  function make(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function frag(markup, parent) {
    // Markup here is built only from numbers and fixed strings, never from user text.
    var wrap = new DOMParser().parseFromString('<svg xmlns="' + NS + '">' + markup + '</svg>', 'image/svg+xml').documentElement;
    Array.prototype.slice.call(wrap.childNodes).forEach(function (node) {
      parent.appendChild(document.importNode(node, true));
    });
  }

  var ARM = 'M112 254 C92 240 66 224 34 198 M60 219 C56 210 52 202 50 190 M70 227 C60 228 50 232 40 238';

  function scenery() {
    var m = '';
    // Arms first, so they come out from behind the middle ball.
    m += '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="' + ARM + '" stroke="' + INK + '" stroke-width="9"/><path d="' + ARM + '" stroke="#7A5136" stroke-width="5"/>' +
      '<g transform="translate(360 0) scale(-1 1) rotate(-8 112 254)"><path d="' + ARM + '" stroke="' + INK + '" stroke-width="9"/><path d="' + ARM + '" stroke="#7A5136" stroke-width="5"/></g>' +
      '</g>';
    BALLS.forEach(function (b) {
      m += '<circle cx="' + b.cx + '" cy="' + b.cy + '" r="' + b.r + '" fill="#DCE7EF"/>' +
        '<circle cx="' + (b.cx - b.r * 0.06) + '" cy="' + (b.cy - b.r * 0.07) + '" r="' + (b.r * 0.94) + '" fill="#FFFFFF"/>';
    });
    return m;
  }

  function face() {
    return '<g class="sm-face">' +
      '<circle cx="160" cy="114" r="6.5" fill="' + INK + '"/><circle cx="200" cy="114" r="6.5" fill="' + INK + '"/>' +
      '<circle cx="158" cy="112" r="2" fill="#FFFFFF"/><circle cx="198" cy="112" r="2" fill="#FFFFFF"/>' +
      '<path d="M181 126 L229 137 L181 141 Z" fill="#F28C28" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      [[158, 147], [168, 154], [180, 157], [192, 154], [202, 147]].map(function (p) {
        return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.6" fill="' + INK + '"/>';
      }).join('') +
      '</g>';
  }

  function hatAndScarf() {
    return '<g stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' +
      // scarf: tail, band, stripes
      '<path d="M201 190 L196 236 L214 239 L222 192 Z" fill="#D8342B"/>' +
      '<path d="M197 236 L195 245 M203 237 L202 246 M209 238 L209 247" fill="none"/>' +
      '<path d="M128 178 C150 192 210 192 232 178 L234 192 C210 208 150 208 126 192 Z" fill="#D8342B"/>' +
      '<path d="M145 188 L143 200 M163 192 L162 204 M181 193 L181 205 M199 192 L200 204 M217 188 L219 199" fill="none" stroke="#FFFFFF" stroke-width="3"/>' +
      // top hat
      '<g transform="rotate(-7 180 64)">' +
      '<path d="M148 64 L150 16 L210 16 L212 64 Z" fill="#2E2A33"/>' +
      '<path d="M149.3 50 L210.7 50 L211.3 61 L148.7 61 Z" fill="#D8342B" stroke-width="2.2"/>' +
      '<ellipse cx="180" cy="64" rx="48" ry="8.5" fill="#2E2A33"/>' +
      '<path d="M158 24 V42" fill="none" stroke="#5E5768" stroke-width="3"/>' +
      '<path d="M200 52 C196 42 206 38 208 46 C210 38 219 44 212 52" fill="#2F8F5B" stroke-width="2"/>' +
      '<circle cx="204" cy="55" r="3" fill="#D8342B" stroke-width="1.6"/><circle cx="210" cy="56" r="3" fill="#D8342B" stroke-width="1.6"/>' +
      '</g></g>';
  }

  /*
   * people: [{ href, name, avatar }] in the order they should sit (first = bottom).
   * Returns nothing; draws into the given <svg>.
   */
  function render(svg, people, opts) {
    opts = opts || {};
    var lay = layout(people.length);
    var r = lay.r;
    svg.textContent = '';
    svg.setAttribute('viewBox', '0 0 360 572');

    frag(scenery(), svg);

    var headUsed = people.length > lay.slots.filter(function (s) { return s.ball < 2; }).length;
    var empties = make('g', { 'class': 'sm-empty' }, svg);
    lay.slots.forEach(function (s, i) {
      if (i < people.length) return;
      if (s.ball === 2 && !headUsed) return;
      make('circle', { cx: s.x.toFixed(1), cy: s.y.toFixed(1), r: (r - 1.5).toFixed(1) }, empties);
    });
    if (!headUsed) frag(face(), svg);

    var layer = make('g', { 'class': 'sm-people' }, svg);
    people.forEach(function (p, i) {
      var s = lay.slots[i];
      var a = make('a', { 'class': 'sm-person', href: p.href, 'aria-label': p.name }, layer);
      a.setAttributeNS(XLINK, 'xlink:href', p.href);
      make('title', null, a).textContent = p.name;
      var pop = make('g', { 'class': 'sm-pop' }, a);
      var g = make('g', { 'class': 'sm-drop' }, pop);
      if (opts.animate) g.style.animationDelay = (150 + i * 55) + 'ms';
      make('circle', { 'class': 'sm-ring', cx: s.x.toFixed(1), cy: s.y.toFixed(1), r: (r + 2.5).toFixed(1) }, g);
      var box = make('svg', {
        x: (s.x - r).toFixed(1), y: (s.y - r).toFixed(1), width: (2 * r).toFixed(1), height: (2 * r).toFixed(1),
        viewBox: '0 0 100 100', 'aria-hidden': 'true'
      }, g);
      frag(A.inner(p.avatar), box);
    });

    frag(hatAndScarf(), svg);
  }

  return { layout: layout, render: render };
})();
