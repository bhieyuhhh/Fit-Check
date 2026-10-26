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

  /* ---------- User info ----------
     Stored under "fitcheck_user" as {name, email}. Falls back to sample data. */
  var user = read('fitcheck_user') || { name: 'Juan Delacruz', email: 'juandelacruz@example.com' };

  function renderUser() {
    $('heroName').textContent = user.name;
    $('accName').textContent  = user.name;
    $('accEmail').textContent = user.email;
    var un = $('userName');
    if (un) un.textContent = user.name;
  }

  /* ---------- Activity stats (from the History data) ---------- */
  function renderStats() {
    var list = read('fitcheck_history');
    var s = { total: 23, Female: 7, Male: 5, Unisex: 11 }; // sample numbers
    if (Array.isArray(list) && list.length) {
      s = { total: list.length, Female: 0, Male: 0, Unisex: 0 };
      list.forEach(function (x) { if (s[x.gender] !== undefined) s[x.gender]++; });
    }
    $('sTotal').textContent  = s.total;
    $('sFemale').textContent = s.Female;
    $('sMale').textContent   = s.Male;
    $('sUnisex').textContent = s.Unisex;
  }

  /* ---------- Theme ---------- */
  var theme = localStorage.getItem('fitcheck_theme') || 'light';
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', theme);
    $('themeLabel').textContent = theme === 'dark' ? 'Dark Mode' : 'Light Mode';
  }
  $('themeBtn').addEventListener('click', function () {
    theme = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('fitcheck_theme', theme);
    applyTheme();
  });

  /* ---------- Dialog helpers ---------- */
  function openDlg(dlg) { if (dlg.showModal) dlg.showModal(); }
  document.querySelectorAll('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { d.close(); });
    });
  });

  /* ---------- Edit name ---------- */
  var nameDlg = $('nameDlg');
  function openName() {
    $('nameInput').value = user.name;
    $('nameErr').textContent = '';
    openDlg(nameDlg);
  }
  $('editProfileBtn').addEventListener('click', openName);
  $('editInfoBtn').addEventListener('click', openName);

  $('nameForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = $('nameInput').value.trim();
    if (v.length < 2) { $('nameErr').textContent = 'Please enter your full name (at least 2 characters).'; return; }
    user.name = v;
    localStorage.setItem('fitcheck_user', JSON.stringify(user));
    renderUser();
    nameDlg.close();
    toast('Profile updated');
  });

  /* Change Password is now a link in profile.html (href="change-password.html"),
     so no JavaScript is needed for it here. */

  /* ---------- Log out ---------- */
  $('logoutBtn').addEventListener('click', function () {
    sessionStorage.clear();
    localStorage.removeItem('fitcheck_session');
    location.href = 'login.html';
  });

  renderUser();
  renderStats();
  applyTheme();
})();