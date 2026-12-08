'use strict';

(function () {
  var D = window.SS_DATA;
  var C = window.SS_CODEC;
  var A = window.SS_AVATAR;
  var S = window.SS_SNOWMAN;
  var B = window.SS_BOARD;
  var STORE_DRAFT = 'ss-draft-v1';
  var STORE_LAST = 'ss-last-v1';
  var MONTHS = ['հունվարի', 'փետրվարի', 'մարտի', 'ապրիլի', 'մայիսի', 'հունիսի', 'հուլիսի', 'օգոստոսի', 'սեպտեմբերի', 'հոկտեմբերի', 'նոյեմբերի', 'դեկտեմբերի'];
  var TICK = '<svg class="tick" viewBox="0 0 28 26" aria-hidden="true"><path d="M3 14 C6 16 8 19 10 21 C14 13 19 7 26 2"></path></svg>';
  var CHEVRON = '<svg class="person-go" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"></path></svg>';

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- storage ---------- */
  function load(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: fine */ }
  }

  /* ---------- cleaning ---------- */
  function clean(s, max, multiline) {
    s = String(s == null ? '' : s);
    if (multiline) {
      s = s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/\n{3,}/g, '\n\n');
    } else {
      s = s.replace(/[\u0000-\u001F\u007F]/g, ' ');
    }
    s = s.replace(/[‪-‮⁦-⁩‎‏]/g, '');
    return Array.from(s).slice(0, max).join('');
  }
  function validIds(list, count, max) {
    var seen = {};
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (x) {
      if (Number.isInteger(x) && x >= 0 && x < count && !seen[x] && out.length < max) { seen[x] = 1; out.push(x); }
    });
    return out;
  }
  // Accepts { key: text } (drafts) or [[key, text]] (links); keys '' come from older links.
  function cleanOthers(o, kind) {
    var out = {};
    var src = o && o[kind];
    if (!src) return out;
    var pairs = Array.isArray(src) ? src : Object.keys(src).map(function (k) { return [k, src[k]]; });
    pairs.forEach(function (pair) {
      if (!Array.isArray(pair) || typeof pair[0] !== 'string') return;
      var text = clean(pair[1], D.MAX_OTHER);
      if (text) out[pair[0].slice(0, 20)] = text;
    });
    return out;
  }
  function cleanFlags(o, kind) {
    var out = {};
    var src = o && o[kind];
    if (src && typeof src === 'object') Object.keys(src).forEach(function (k) { if (src[k] === true) out[k] = true; });
    return out;
  }
  // The own words that count: ticked and not empty, in the order of the groups.
  function chosenOthers(kind) {
    var on = draft.othersOn[kind];
    var texts = draft.others[kind];
    return pickers[kind].groups.map(function (g) { return g[0]; }).filter(function (k) {
      return on[k] && texts[k] && texts[k].trim();
    }).map(function (k) { return [k, texts[k].trim()]; });
  }
  function otherTexts(tag, kind) {
    var o = tag.others[kind];
    return Object.keys(o).map(function (k) { return o[k]; });
  }

  function sanitize(t) {
    t = t || {};
    return {
      time: Number(t.time) || 0,
      name: clean(t.name, D.MAX_NAME),
      wish: clean(t.wish, D.MAX_WISH),
      avoid: clean(t.avoid, D.MAX_AVOID),
      note: clean(t.note, D.MAX_NOTE, true),
      interests: validIds(t.interests, D.INTERESTS.length, D.INTERESTS.length),
      gifts: validIds(t.gifts, D.GIFTS.length, D.GIFTS.length),
      // Own words written under a group: { interests: { groupKey: text }, gifts: { ... } }
      others: { interests: cleanOthers(t.others, 'interests'), gifts: cleanOthers(t.others, 'gifts') },
      othersOn: { interests: cleanFlags(t.othersOn, 'interests'), gifts: cleanFlags(t.othersOn, 'gifts') },
      color: Number.isInteger(t.color) && t.color >= 0 && t.color < D.COLORS.length ? t.color : -1,
      avatar: A.valid(t.avatar)
    };
  }

  var draft = sanitize(load(STORE_DRAFT));
  // A new visitor starts with a surprise character; it is saved once they open step 1.
  var draftIsNew = !draft.avatar;
  if (draftIsNew) draft.avatar = A.random();
  function persist() { save(STORE_DRAFT, draft); }

  // Links made before avatars existed get a steady character made from the link itself.
  function avatarFor(tag, payload) { return tag.avatar || A.fromSeed(payload); }

  // Set by "Create the tag" when it sends someone back to fix an earlier step.
  var pending = null;

  /* ---------- text helpers ---------- */
  function norm(s) {
    return String(s || '').toLocaleLowerCase('hy').replace(/և/g, 'եվ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  function lowerFirst(label) {
    return /^[Ա-Ֆ]/.test(label) ? label.charAt(0).toLocaleLowerCase('hy') + label.slice(1) : label;
  }
  function joinAnd(parts) {
    if (parts.length < 2) return parts.join('');
    return parts.slice(0, -1).join(', ') + ' և ' + parts[parts.length - 1];
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function formatTime(ms) {
    var d = new Date(ms);
    if (!ms || isNaN(d.getTime())) return '';
    return 'Լրացվել է ' + MONTHS[d.getMonth()] + ' ' + d.getDate() + '-ին, ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  // Armenian definite article: "Աննա" → "Աննան", "Դավիթ" → "Դավիթը".
  function withArticle(name) {
    var n = name.trim();
    if (!/[ա-ևԱ-Ֆ]$/.test(n)) return null;
    return /(?:[աեէըիոօ]|ու)$/i.test(n.toLocaleLowerCase('hy')) ? n + 'ն' : n + 'ը';
  }

  var URL_RE = /(?:https?:\/\/|www\.)[^\s<>"'«»]+|(?:[a-z0-9-]+\.)+(?:am|com|ru|net|org|io|shop|store|me|app|co|info|ge|eu|de|uk|fr|it|es)(?:\/[^\s<>"'«»]*)?/gi;
  function linkify(parent, text) {
    parent.textContent = '';
    var last = 0;
    var m;
    URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(text))) {
      var raw = m[0].replace(/[.,!?;:։՝)\]»…]+$/, '');
      var start = m.index;
      var end = start + raw.length;
      var href = /^https?:\/\//i.test(raw) ? raw : 'https://' + raw;
      var ok = false;
      try { var u = new URL(href); ok = (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.indexOf('.') > 0; } catch (e) { ok = false; }
      if (!ok || !raw) continue;
      if (start > last) parent.appendChild(document.createTextNode(text.slice(last, start)));
      var a = el('a', null, raw.replace(/^https?:\/\//i, ''));
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer nofollow ugc';
      parent.appendChild(a);
      last = end;
      URL_RE.lastIndex = end;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  // Shrinks a handwritten name until its longest word fits on the tag; breaks it only as a last resort.
  function fitName(node, max, min) {
    function fit() {
      var size = max;
      node.style.fontSize = '';
      node.style.overflowWrap = '';
      while (size > min && node.scrollWidth > node.clientWidth + 1) {
        size -= 2;
        node.style.fontSize = size + 'px';
      }
      if (node.scrollWidth > node.clientWidth + 1) node.style.overflowWrap = 'anywhere';
    }
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }

  /* ---------- pickers (interests, gifts) ---------- */
  var pickers = {
    interests: {
      items: D.INTERESTS, groups: D.INTEREST_GROUPS, visibleGroups: D.INTEREST_GROUPS.length,
      list: 'list-interests', empty: 'empty-interests', query: 'q-interests', error: 'err-interests',
      expanded: {}
    },
    gifts: {
      items: D.GIFTS, groups: D.GIFT_GROUPS, visibleGroups: D.GIFT_GROUPS_VISIBLE,
      list: 'list-gifts', empty: 'empty-gifts', query: 'q-gifts', error: 'err-gifts',
      expanded: {}
    }
  };

  function groupIds(p, key) {
    var ids = [];
    p.items.forEach(function (it, id) { if (it[0] === key) ids.push(id); });
    return ids;
  }

  function renderPicker(kind) {
    var p = pickers[kind];
    var chosen = draft[kind];
    var q = norm($(p.query).value);
    var root = $(p.list);
    var shown = 0;
    root.textContent = '';

    p.groups.forEach(function (g, gi) {
      var key = g[0];
      var ids = groupIds(p, key);
      var visible;
      if (q) {
        visible = ids.filter(function (id) { return norm(p.items[id][1]).indexOf(q) !== -1; });
      } else {
        var hasChosen = ids.some(function (id) { return chosen.indexOf(id) !== -1; }) ||
          !!(draft.othersOn[kind][key] && draft.others[kind][key]);
        if (gi >= p.visibleGroups && !hasChosen) return;
        if (p.expanded[key]) {
          visible = ids;
        } else {
          visible = ids.slice(0, D.SHOW_PER_GROUP).concat(ids.slice(D.SHOW_PER_GROUP).filter(function (id) { return chosen.indexOf(id) !== -1; }));
        }
      }
      if (!visible.length) return;
      shown += visible.length;

      var sec = el('section', 'group');
      sec.dataset.key = key;
      var head = el('div', 'group-head');
      head.appendChild(el('h2', 'group-title', g[1]));
      var countEl = el('span', 'group-count');
      head.appendChild(countEl);
      sec.appendChild(head);

      var grid = el('div', 'checks');
      visible.forEach(function (id) { grid.appendChild(checkButton(kind, id, chosen.indexOf(id) !== -1)); });
      sec.appendChild(grid);
      if (!q) sec.appendChild(otherBlock(kind, key));

      var hiddenCount = ids.length - visible.length;
      if (!q && ids.length > D.SHOW_PER_GROUP && (hiddenCount > 0 || p.expanded[key])) {
        var more = el('button', 'more', p.expanded[key] ? 'Ավելի քիչ' : 'Ավելին (+' + hiddenCount + ')');
        more.type = 'button';
        more.setAttribute('aria-expanded', p.expanded[key] ? 'true' : 'false');
        more.addEventListener('click', function () {
          p.expanded[key] = !p.expanded[key];
          renderPicker(kind);
          var again = root.querySelector('[data-key="' + key + '"] .more');
          if (again) again.focus();
        });
        sec.appendChild(more);
      }
      root.appendChild(sec);
    });

    $(p.empty).hidden = shown > 0;
    if (kind === 'gifts') $('more-gifts').hidden = !!q || p.visibleGroups >= p.groups.length;
    updateCounts(kind);
  }

  // "Other" under every group: a tick that opens a field to write your own.
  function otherCount(kind) { return chosenOthers(kind).length; }
  function otherBlock(kind, key) {
    var p = pickers[kind];
    var on = !!draft.othersOn[kind][key];
    var wrap = el('div', 'other');
    var b = el('button', 'check check--wide');
    b.type = 'button';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    var box = el('span', 'box');
    box.innerHTML = TICK;
    b.appendChild(box);
    b.appendChild(el('span', 'label', 'Այլ՝ գրիր ինքդ'));
    wrap.appendChild(b);
    var input = el('input', 'pen-input pen-input--sm other-input');
    input.type = 'text';
    input.maxLength = D.MAX_OTHER;
    input.placeholder = 'Գրիր, թե ինչ';
    input.setAttribute('aria-label', 'Այլ՝ գրիր ինքդ');
    input.value = draft.others[kind][key] || '';
    input.hidden = !on;
    input.addEventListener('input', function () {
      draft.others[kind][key] = clean(input.value, D.MAX_OTHER);
      $(p.error).hidden = true;
      persist();
      updateCounts(kind);
    });
    b.addEventListener('click', function () {
      var now = !draft.othersOn[kind][key];
      if (now) draft.othersOn[kind][key] = true;
      else delete draft.othersOn[kind][key];
      b.setAttribute('aria-pressed', now ? 'true' : 'false');
      input.hidden = !now;
      if (now) input.focus();
      persist();
      updateCounts(kind);
    });
    wrap.appendChild(input);
    return wrap;
  }

  // A single word this long can't fit half a phone screen, so the item gets the full row.
  function isLong(label, limit) {
    return label.split(/\s+/).some(function (w) { return Array.from(w).length > (limit || 12); });
  }

  function checkButton(kind, id, on) {
    var label = pickers[kind].items[id][1];
    var b = el('button', isLong(label) ? 'check check--wide' : 'check');
    b.type = 'button';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    var box = el('span', 'box');
    box.innerHTML = TICK;
    b.appendChild(box);
    b.appendChild(el('span', 'label', label));
    b.addEventListener('click', function () { toggle(kind, id, b); });
    return b;
  }

  function toggle(kind, id, btn) {
    var p = pickers[kind];
    var list = draft[kind];
    var i = list.indexOf(id);
    if (i !== -1) list.splice(i, 1);
    else list.push(id);
    btn.setAttribute('aria-pressed', i === -1 ? 'true' : 'false');
    $(p.error).hidden = true;
    persist();
    updateCounts(kind);
  }

  function updateCounts(kind) {
    var p = pickers[kind];
    var chosen = draft[kind];
    var own = {};
    chosenOthers(kind).forEach(function (pair) { own[pair[0]] = 1; });
    Array.prototype.forEach.call($(p.list).querySelectorAll('.group'), function (sec) {
      var n = groupIds(p, sec.dataset.key).filter(function (id) { return chosen.indexOf(id) !== -1; }).length + (own[sec.dataset.key] || 0);
      sec.querySelector('.group-count').textContent = n ? 'Նշված է ' + n + ' հատ' : '';
    });
    if (kind === 'interests') {
      $('count-interests').textContent = chosen.length + otherCount('interests');
    } else {
      updateSummary();
    }
  }

  function updateSummary() {
    $('summary').textContent = 'Նշված է ' + (draft.gifts.length + otherCount('gifts')) + ' նվեր և ' + (draft.interests.length + otherCount('interests')) + ' հետաքրքրություն';
  }

  /* ---------- step 1: character ---------- */
  var partTab = 0;

  function renderMe() {
    $('me-avatar').innerHTML = A.svg(draft.avatar);
  }

  function renderParts() {
    Array.prototype.forEach.call($('parts').children, function (b, i) {
      var on = i === partTab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    var root = $('options');
    root.textContent = '';
    root.setAttribute('aria-labelledby', 'part-' + partTab);
    A.PARTS[partTab].items.forEach(function (label, i) {
      var look = draft.avatar.slice();
      look[partTab] = i;
      var b = el('button', 'option');
      b.type = 'button';
      b.setAttribute('aria-pressed', draft.avatar[partTab] === i ? 'true' : 'false');
      b.innerHTML = A.svg(look) + TICK;
      b.appendChild(el('span', 'option-label', label));
      b.addEventListener('click', function () { choosePart(i); });
      root.appendChild(b);
    });
  }

  function choosePart(i) {
    draft.avatar[partTab] = i;
    persist();
    renderMe();
    Array.prototype.forEach.call($('options').children, function (b, k) {
      b.setAttribute('aria-pressed', k === i ? 'true' : 'false');
    });
  }

  function selectTab(i) {
    partTab = i;
    renderParts();
    var tab = $('part-' + i);
    var row = $('parts');
    row.scrollLeft = Math.max(0, tab.offsetLeft - row.offsetLeft - row.clientWidth / 2 + tab.offsetWidth / 2);
  }

  function showNameError(id) {
    $(id || 'err-name').hidden = false;
    $('f-name').focus();
  }

  function setupStep1() {
    var tabs = $('parts');
    A.PARTS.forEach(function (part, i) {
      var b = el('button', 'part', part.label);
      b.type = 'button';
      b.id = 'part-' + i;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', 'options');
      b.addEventListener('click', function () { selectTab(i); });
      tabs.appendChild(b);
    });
    // The fade on the right says "there is more"; drop it once the row is scrolled to the end.
    tabs.addEventListener('scroll', function () {
      tabs.classList.toggle('at-end', tabs.scrollLeft + tabs.clientWidth >= tabs.scrollWidth - 4);
    }, { passive: true });
    tabs.addEventListener('keydown', function (e) {
      var n = A.PARTS.length;
      var i = partTab;
      if (e.key === 'ArrowRight') i = (i + 1) % n;
      else if (e.key === 'ArrowLeft') i = (i - 1 + n) % n;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = n - 1;
      else return;
      e.preventDefault();
      selectTab(i);
      tabs.children[i].focus();
    });

    var name = $('f-name');
    name.addEventListener('input', function () {
      draft.name = clean(name.value, D.MAX_NAME);
      $('err-name').hidden = true;
      $('err-taken').hidden = true;
      persist();
    });

    $('shuffle').addEventListener('click', function () {
      draft.avatar = A.random();
      persist();
      renderMe();
      renderParts();
      var me = $('me-avatar');
      me.classList.remove('pop');
      void me.offsetWidth;
      me.classList.add('pop');
    });

    $('next-1').addEventListener('click', function () {
      if (!draft.name.trim()) return showNameError();
      location.hash = '#make/2';
    });
  }

  function enterStep1() {
    if (draftIsNew) {
      draftIsNew = false;
      persist();
    }
    $('f-name').value = draft.name;
    $('err-name').hidden = true;
    $('err-taken').hidden = true;
    renderMe();
    renderParts();
    if (pending === 'name' || pending === 'taken') {
      showNameError(pending === 'taken' ? 'err-taken' : 'err-name');
      pending = null;
    }
  }

  /* ---------- step 2: interests ---------- */
  function setupStep2() {
    $('q-interests').addEventListener('input', function () { renderPicker('interests'); });
    $('next-2').addEventListener('click', function () {
      if (!draft.interests.length && !otherCount('interests')) {
        $('err-interests').hidden = false;
        return;
      }
      location.hash = '#make/3';
    });
  }
  function enterStep2() {
    $('err-interests').hidden = pending !== 'interests';
    pending = null;
    renderPicker('interests');
  }

  /* ---------- step 3: gifts and own words ---------- */
  function bindText(id, field, max, countId, multiline) {
    var input = $(id);
    input.addEventListener('input', function () {
      draft[field] = clean(input.value, max, multiline);
      $(countId).textContent = Array.from(input.value).length + '/' + max;
      persist();
    });
  }
  function renderSwatches() {
    var root = $('swatches');
    root.textContent = '';
    D.COLORS.forEach(function (c, i) {
      var b = el('button', 'swatch');
      b.type = 'button';
      b.setAttribute('aria-label', c[0]);
      b.setAttribute('aria-pressed', draft.color === i ? 'true' : 'false');
      var rib = el('span', 'swatch-ribbon');
      rib.style.background = c[1];
      b.appendChild(rib);
      b.appendChild(el('span', 'swatch-bar'));
      b.addEventListener('click', function () {
        draft.color = draft.color === i ? -1 : i;
        persist();
        renderSwatches();
        root.children[i].focus();
      });
      root.appendChild(b);
    });
    $('color-name').textContent = draft.color >= 0 ? D.COLORS[draft.color][0].toLocaleLowerCase('hy') : 'ընտրված չէ';
  }
  function setupStep3() {
    bindText('f-wish', 'wish', D.MAX_WISH, 'c-wish');
    bindText('f-avoid', 'avoid', D.MAX_AVOID, 'c-avoid');
    bindText('f-note', 'note', D.MAX_NOTE, 'c-note', true);
    $('q-gifts').addEventListener('input', function () { renderPicker('gifts'); });
    $('more-gifts').addEventListener('click', function () {
      pickers.gifts.visibleGroups = pickers.gifts.groups.length;
      renderPicker('gifts');
      var first = $('list-gifts').querySelectorAll('.group')[D.GIFT_GROUPS_VISIBLE];
      if (first) { var btn = first.querySelector('.check'); if (btn) btn.focus(); }
    });
    $('make-tag').addEventListener('click', function () {
      if (!draft.name.trim()) {
        pending = 'name';
        location.hash = '#make/1';
        return;
      }
      if (!draft.interests.length && !otherCount('interests')) {
        pending = 'interests';
        location.hash = '#make/2';
        return;
      }
      if (!draft.gifts.length && !otherCount('gifts')) {
        $('err-gifts').hidden = false;
        $('err-gifts').scrollIntoView({ block: 'center' });
        return;
      }
      var tag = {
        time: Date.now(),
        name: draft.name.trim(),
        interests: draft.interests.slice(),
        gifts: draft.gifts.slice(),
        wish: draft.wish.trim(),
        avoid: draft.avoid.trim(),
        note: draft.note.trim(),
        color: draft.color,
        avatar: draft.avatar.slice(),
        others: { interests: chosenOthers('interests'), gifts: chosenOthers('gifts') }
      };
      var payload = C.encode(tag);
      var btn = $('make-tag');
      btn.disabled = true;
      btn.textContent = 'Ուղարկվում է…';
      $('err-send').hidden = true;
      B.taken(norm(tag.name), decodeEntry).then(function (isTaken) {
        if (isTaken) {
          pending = 'taken';
          location.hash = '#make/1';
          return;
        }
        return B.send(payload).then(function () {
          save(STORE_LAST, payload);
          location.hash = '#ready';
        });
      }).catch(function () {
        $('err-send').hidden = false;
      }).then(function () {
        btn.disabled = false;
        btn.textContent = 'Ստեղծել պիտակը';
      });
    });
  }
  function enterStep3() {
    $('f-wish').value = draft.wish;
    $('f-avoid').value = draft.avoid;
    $('f-note').value = draft.note;
    $('c-wish').textContent = Array.from(draft.wish).length + '/' + D.MAX_WISH;
    $('c-avoid').textContent = Array.from(draft.avoid).length + '/' + D.MAX_AVOID;
    $('c-note').textContent = Array.from(draft.note).length + '/' + D.MAX_NOTE;
    $('err-gifts').hidden = true;
    $('err-send').hidden = true;
    renderSwatches();
    renderPicker('gifts');
  }

  /* ---------- ready ---------- */
  function tagSummary(t) {
    var parts = [(t.interests.length + otherTexts(t, 'interests').length) + ' հետաքրքրություն', (t.gifts.length + otherTexts(t, 'gifts').length) + ' նվեր'];
    if (t.note || t.wish || t.avoid) parts.push('գրառում');
    return parts.join(', ');
  }
  function enterReady() {
    var payload = load(STORE_LAST);
    var tag = null;
    if (typeof payload === 'string') {
      try { tag = sanitize(C.decode(payload)); } catch (e) { tag = null; }
    }
    $('ready-ok').hidden = !tag;
    $('ready-none').hidden = !!tag;
    document.querySelector('#view-ready .tag-wrap').hidden = !tag;
    if (!tag) return;
    $('ready-avatar').innerHTML = A.svg(avatarFor(tag, payload));
    $('ready-name').textContent = tag.name;
    fitName($('ready-name'), 34, 22);
    $('ready-summary').textContent = tagSummary(tag);
    $('preview-link').href = '#t=' + payload;
  }

  /* ---------- the tag your Santa sees ---------- */
  function showBlock(id, on) { $(id).hidden = !on; }
  function enterTag(payload) {
    var tag;
    try { tag = sanitize(C.decode(payload)); } catch (e) { tag = null; }
    if (!tag || !tag.name.trim()) return show('broken');
    show('tag');

    $('t-avatar').innerHTML = A.svg(avatarFor(tag, payload));
    $('t-name').textContent = tag.name;
    fitName($('t-name'), 46, 24);
    $('t-time').textContent = formatTime(tag.time);

    var interests = tag.interests.map(function (id, i) {
      var label = D.INTERESTS[id][1];
      return i === 0 ? label : lowerFirst(label);
    });
    interests = interests.concat(otherTexts(tag, 'interests'));
    $('t-interests').textContent = joinAnd(interests);
    showBlock('t-interests-block', interests.length > 0);

    var ul = $('t-gifts');
    ul.textContent = '';
    tag.gifts.forEach(function (id) {
      var li = el('li', isLong(D.GIFTS[id][1], 10) ? 'wide' : null);
      var box = el('span', 'box');
      box.innerHTML = TICK;
      li.appendChild(box);
      li.appendChild(document.createTextNode(D.GIFTS[id][1]));
      ul.appendChild(li);
    });
    var ownGifts = otherTexts(tag, 'gifts');
    ownGifts.forEach(function (text) {
      var own = el('li', 'wide');
      own.innerHTML = '<span class="box">' + TICK + '</span>';
      own.appendChild(el('span', 'pen pen--sm', text));
      ul.appendChild(own);
    });
    showBlock('t-gifts-block', tag.gifts.length > 0 || ownGifts.length > 0);

    $('t-wish').textContent = tag.wish;
    showBlock('t-wish-block', !!tag.wish.trim());
    $('t-avoid').textContent = tag.avoid;
    showBlock('t-avoid-block', !!tag.avoid.trim());
    linkify($('t-note'), tag.note);
    showBlock('t-note-block', !!tag.note.trim());

    if (tag.color >= 0) {
      $('t-color-chip').style.background = D.COLORS[tag.color][1];
      $('t-color').textContent = D.COLORS[tag.color][0].toLocaleLowerCase('hy');
    }
    showBlock('t-color-row', tag.color >= 0);

    var who = withArticle(tag.name);
    $('t-foot').textContent = (who ? 'Այս պիտակը կարող է փոխել միայն ' + who + '։' : 'Այս պիտակը կարող է փոխել միայն իր հեղինակը։') +
      ' Եթե նա նոր հղում ուղարկի, առաջնորդվիր վերջինով։';

    var mine = load(STORE_LAST) === payload;
    $('t-edit').hidden = !mine;
  }

  /* ---------- the class list (a Google Sheet, see board.js) ---------- */
  function decodeEntry(payload) {
    var tag;
    try { tag = sanitize(C.decode(payload)); } catch (e) { return null; }
    if (!tag.name.trim()) return null;
    return { tag: tag, key: norm(tag.name) };
  }
  function fetchPeople() {
    var mine = load(STORE_LAST);
    return B.list(decodeEntry, typeof mine === 'string' ? mine : null).then(function (res) {
      $('sm-taken').hidden = !res.mineHidden;
      return res.entries.map(function (e) {
        return { payload: e.payload, tag: e.info.tag, avatar: avatarFor(e.info.tag, e.payload) };
      });
    });
  }
  function sameList(a, b) {
    return !!a && !!b && a.length === b.length && a.every(function (e, i) { return e.payload === b[i].payload; });
  }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ---------- the snowman ---------- */
  var crowd = null;
  var built = false;
  var snowVisit = 0;

  function drawCrowd(list) {
    var people = list.slice().sort(function (a, b) { return a.tag.time - b.tag.time; });
    var svg = $('sm-svg');
    var animate = !built && people.length > 0 && !reducedMotion();
    if (people.length) built = true;
    svg.classList.toggle('is-building', animate);
    S.render(svg, people.map(function (p) {
      return { href: '#t=' + p.payload, name: p.tag.name, avatar: p.avatar };
    }), { animate: animate });

    $('sm-count').textContent = people.length ? 'Ձնեմարդու մեջ արդեն ' + people.length + ' հոգի կա' : '';
    $('sm-hint').hidden = !people.length;
    $('sm-error').hidden = true;
    $('sm-empty').hidden = people.length > 0;
    $('sm-people').hidden = !people.length;

    var ul = $('sm-list');
    ul.textContent = '';
    people.slice().sort(function (a, b) { return a.tag.name.localeCompare(b.tag.name, 'hy'); }).forEach(function (p) {
      var li = el('li');
      var a = el('a', 'person');
      a.href = '#t=' + p.payload;
      a.innerHTML = A.svg(p.avatar);
      var text = el('span', 'person-text');
      text.appendChild(el('span', 'person-name', p.tag.name));
      text.appendChild(el('span', 'person-meta', formatTime(p.tag.time)));
      a.appendChild(text);
      a.insertAdjacentHTML('beforeend', CHEVRON);
      li.appendChild(a);
      ul.appendChild(li);
    });
  }

  function enterSnowman() {
    var visit = ++snowVisit;
    if (crowd) {
      drawCrowd(crowd);
    } else {
      S.render($('sm-svg'), []);
      $('sm-count').textContent = 'Բեռնվում է…';
      $('sm-hint').hidden = true;
      ['sm-error', 'sm-empty', 'sm-people'].forEach(function (id) { $(id).hidden = true; });
    }
    fetchPeople().then(function (list) {
      if (visit !== snowVisit || location.hash !== '#snowman') return;
      if (!sameList(list, crowd)) {
        crowd = list;
        drawCrowd(list);
      }
    }, function () {
      if (visit !== snowVisit || crowd) return;
      $('sm-count').textContent = '';
      $('sm-error').hidden = false;
    });
  }

  function setupSnowman() {
    $('sm-retry').addEventListener('click', enterSnowman);
  }

  /* ---------- router ---------- */
  var VIEWS = ['home', 'step1', 'step2', 'step3', 'ready', 'tag', 'snowman', 'broken'];
  function show(name) {
    VIEWS.forEach(function (v) { $('view-' + v).hidden = v !== name; });
    window.scrollTo(0, 0);
    var h1 = $('view-' + name).querySelector('h1');
    if (h1 && document.activeElement && document.activeElement !== document.body) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  }
  function route() {
    var h = location.hash;
    if (h.indexOf('#t=') === 0) return enterTag(h.slice(3));
    if (h === '#make/1') { show('step1'); return enterStep1(); }
    if (h === '#make/2') { show('step2'); return enterStep2(); }
    if (h === '#make/3') { show('step3'); return enterStep3(); }
    if (h === '#ready') { show('ready'); return enterReady(); }
    if (h === '#snowman') { show('snowman'); return enterSnowman(); }
    show('home');
  }

  /* ---------- snow ---------- */
  function makeSnow() {
    var root = $('snow');
    var n = Math.round(Math.min(60, Math.max(24, window.innerWidth / 9)));
    for (var i = 0; i < n; i++) {
      var f = el('span', 'flake');
      var size = 2 + Math.random() * 4;
      var dur = 9 + Math.random() * 11;
      f.style.left = (Math.random() * 100).toFixed(2) + '%';
      f.style.width = f.style.height = size.toFixed(1) + 'px';
      f.style.opacity = (0.45 + Math.random() * 0.5).toFixed(2);
      f.style.animationDuration = dur.toFixed(1) + 's';
      f.style.animationDelay = (-Math.random() * dur).toFixed(1) + 's';
      root.appendChild(f);
    }
  }

  /* ---------- start ---------- */
  setupStep1();
  setupStep2();
  setupStep3();
  setupSnowman();
  makeSnow();
  window.addEventListener('hashchange', route);
  route();
})();
