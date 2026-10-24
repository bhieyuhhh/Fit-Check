(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------- Admin name ("fitcheck_admin") ---------- */
  var admin = read('fitcheck_admin') || { name: 'Administrator' };
  $('adminName').textContent = admin.name;

  /* ---------- Classifier taxonomy ("fitcheck_taxonomy") ---------- */
  var tax = read('fitcheck_taxonomy') || { girl: true, boy: true, unisex: true };
  var chips = document.querySelectorAll('.tchip');

  function renderTax() {
    var n = 0;
    chips.forEach(function (c) {
      var on = !!tax[c.dataset.key];
      c.setAttribute('aria-pressed', on);
      if (on) n++;
    });
    $('taxCount').textContent = n + ' ENABLED';
  }

  $('taxChips').addEventListener('click', function (e) {
    var c = e.target.closest('.tchip');
    if (!c) return;
    var key = c.dataset.key;
    var enabled = Object.keys(tax).filter(function (k) { return tax[k]; }).length;
    if (tax[key] && enabled === 1) {
      toast('At least one classifier set must stay enabled');
      return;
    }
    tax[key] = !tax[key];
    localStorage.setItem('fitcheck_taxonomy', JSON.stringify(tax));
    renderTax();
  });

  /* ---------- Edit profile dialog ---------- */
  var dlg = $('nameDlg');
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.querySelectorAll('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { dlg.close(); });
  });

  $('editBtn').addEventListener('click', function () {
    $('nameInput').value = admin.name;
    $('nameErr').textContent = '';
    if (dlg.showModal) dlg.showModal();
  });

  $('nameForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('nameInput').value.trim();
    if (v.length < 2) { $('nameErr').textContent = 'Please enter a name (at least 2 characters).'; return; }
    admin.name = v;
    localStorage.setItem('fitcheck_admin', JSON.stringify(admin));
    $('adminName').textContent = v;
    dlg.close();
    toast('Profile updated');
  });

  /* ---------- Log out ---------- */
  $('logoutBtn').addEventListener('click', function () {
    sessionStorage.clear();
    localStorage.removeItem('fitcheck_session');
    location.href = 'login.html';
  });

  renderTax();
})();