(function () {
  'use strict';

  var PER_PAGE = 5;

  var SAMPLE = [
    {id:28, gender:'Female', category:'Tops',      conf:96, name:'Shirt',  date:'2025-10-24T14:15', img:'images/shirt.png'},
    {id:27, gender:'Male',   category:'Bottoms',   conf:94, name:'Pants',  date:'2025-10-22T11:40', img:'images/pants.png'},
    {id:26, gender:'Female', category:'Tops',      conf:97, name:'Blouse', date:'2025-10-20T16:05', img:'images/blouse.png'},
    {id:25, gender:'Female', category:'Bottoms',   conf:98, name:'Skirt',  date:'2025-10-18T09:12', img:'images/skirt.png'},
    {id:24, gender:'Male',   category:'Outerwear', conf:93, name:'Jacket', date:'2025-10-15T13:30', img:'images/jacket.png'}
  ];

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem('fitcheck_history') || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch (e) {}
    return SAMPLE;
  }

  var all = load().slice().sort(function (a, b) { return b.id - a.id; });
  var state = { filter: 'all', date: '', page: 1 };

  /* ---------- Helpers ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var listEl  = $('list');
  var pagesEl = $('pages');
  var countEl = $('count');

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function pad(n) { return ('000' + n).slice(-3); }

  function fmt(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    var time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return date + ' \u2022 ' + time;
  }

  function sameDay(iso, ymd) { return iso.slice(0, 10) === ymd; }

  function filtered() {
    return all.filter(function (x) {
      return (state.filter === 'all' || x.gender === state.filter) &&
             (!state.date || sameDay(x.date, state.date));
    });
  }

  /* ---------- Icons ---------- */
  var CHECK = '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/></svg>';
  var CLOCK = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  var ARROW = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';

  /* ---------- Render ---------- */
  function renderCounts() {
    $('cAll').textContent    = all.length;
    $('cFemale').textContent = all.filter(function (x) { return x.gender === 'Female'; }).length;
    $('cMale').textContent   = all.filter(function (x) { return x.gender === 'Male'; }).length;
  }

  function renderList(rows) {
    if (!rows.length) {
      listEl.innerHTML =
        '<div class="empty">No scans match these filters. Clear the filters or ' +
        '<a href="upload.html">upload a new clothing image</a>.</div>';
      return;
    }
    listEl.innerHTML = rows.map(function (x) {
      return '<a class="item" href="result.html?id=' + encodeURIComponent(x.id) + '">' +
        '<div class="thumb">' +
          '<img src="' + esc(x.img) + '" alt="' + esc(x.name) + '" loading="lazy">' +
          '<span class="no">#' + pad(x.id) + '</span>' +
        '</div>' +
        '<div class="info">' +
          '<span class="tag gender">' + esc(x.gender) + '</span>' +
          '<span class="tag cat">' + esc(x.category) + '</span>' +
          '<span class="tag conf">' + CHECK + x.conf + '% Conf</span>' +
          '<h3>' + esc(x.name) + '</h3>' +
          '<span class="when">' + CLOCK + fmt(x.date) + '</span>' +
        '</div>' +
        '<span class="go" aria-hidden="true">' + ARROW + '</span>' +
      '</a>';
    }).join('');
  }

  function renderPager(total, pages) {
    var from = total ? (state.page - 1) * PER_PAGE + 1 : 0;
    var to   = Math.min(state.page * PER_PAGE, total);
    countEl.textContent = 'Showing ' + from + ' - ' + to + ' of ' + total + ' indexed clothes scans';

    var h = '<button class="pg" data-p="' + (state.page - 1) + '"' +
            (state.page <= 1 ? ' disabled' : '') + '>\u2039 Previous</button>';
    for (var i = 1; i <= pages; i++) {
      h += '<button class="pg' + (i === state.page ? ' active' : '') + '" data-p="' + i + '"' +
           (i === state.page ? ' aria-current="page"' : '') + '>' + i + '</button>';
    }
    h += '<button class="pg" data-p="' + (state.page + 1) + '"' +
         (state.page >= pages ? ' disabled' : '') + '>Next \u203a</button>';
    pagesEl.innerHTML = h;
  }

  function render() {
    var rows  = filtered();
    var pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
    if (state.page > pages) state.page = pages;
    renderList(rows.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE));
    renderPager(rows.length, pages);
  }

  /* ---------- Gender filter chips ---------- */
  $('chips').addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    document.querySelectorAll('.chip').forEach(function (c) {
      var on = c === b;
      c.classList.toggle('active', on);
      c.setAttribute('aria-selected', on);
    });
    state.filter = b.dataset.filter;
    state.page = 1;
    render();
  });

  /* ---------- Pagination ---------- */
  pagesEl.addEventListener('click', function (e) {
    var b = e.target.closest('.pg');
    if (!b || b.disabled) return;
    state.page = +b.dataset.p;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------- Date filter ---------- */
  var dateBtn = $('dateBtn');
  var datePop = $('datePop');

  dateBtn.addEventListener('click', function () {
    datePop.hidden = !datePop.hidden;
    dateBtn.setAttribute('aria-expanded', String(!datePop.hidden));
  });

  $('dateInput').addEventListener('change', function (e) {
    state.date = e.target.value;
    state.page = 1;
    render();
  });

  $('dateClear').addEventListener('click', function () {
    $('dateInput').value = '';
    state.date = '';
    state.page = 1;
    render();
  });

  document.addEventListener('click', function (e) {
    if (!datePop.hidden && !e.target.closest('.date-wrap')) {
      datePop.hidden = true;
      dateBtn.setAttribute('aria-expanded', 'false');
    }
  });

  /* ---------- Hide a thumbnail if its image file is missing ---------- */
  listEl.addEventListener('error', function (e) {
    if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden';
  }, true);

  /* ---------- Init ---------- */
  renderCounts();
  render();
})();