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

  /* ---------- Name (temporary sample until accounts work) ---------- */
  var user = read('fitcheck_user') || { name: 'Juan Delacruz' };
  $('heroName').textContent = user.name;

  /* ---------- Show / hide password ---------- */
  document.querySelectorAll('.eye').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = $(btn.dataset.target);
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-pressed', show);
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });

  /* ---------- Strength checklist ---------- */
  var RULES = {
    len: function (v) { return v.length >= 8; },
    num: function (v) { return /[0-9]/.test(v) || /[^A-Za-z0-9]/.test(v); },
    up:  function (v) { return /[A-Z]/.test(v); }
  };
  var LEVELS = ['Enter password', 'Weak', 'Moderate', 'Strong'];

  function checkRules(v) {
    var met = 0;
    document.querySelectorAll('.rules li').forEach(function (li) {
      var ok = RULES[li.dataset.rule](v);
      li.classList.toggle('met', ok);
      if (ok) met++;
    });
    return met;
  }

  function renderStrength() {
    var v = $('newPw').value;
    var met = v ? checkRules(v) : (checkRules(''), 0);
    $('strength').setAttribute('data-level', met);
    $('level').textContent = LEVELS[met];
    return met;
  }

  /* ---------- Field error helpers ---------- */
  function setErr(inputId, errId, msg) {
    $(errId).textContent = msg || '';
    $(inputId).closest('.field').classList.toggle('bad', !!msg);
  }

  $('newPw').addEventListener('input', function () {
    renderStrength();
    setErr('newPw', 'newErr', '');
    if ($('conPw').value) checkMatch();
  });
  $('curPw').addEventListener('input', function () { setErr('curPw', 'curErr', ''); });
  $('conPw').addEventListener('input', checkMatch);

  function checkMatch() {
    var ok = $('conPw').value === $('newPw').value;
    setErr('conPw', 'conErr', ok ? '' : 'Passwords do not match.');
    return ok;
  }

  /* ---------- Submit ---------- */
  $('pwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var cur = $('curPw').value, nw = $('newPw').value, con = $('conPw').value;
    var firstBad = null, bad = false;

    if (!cur) { setErr('curPw', 'curErr', 'Please enter your current password.'); firstBad = firstBad || 'curPw'; bad = true; }

    if (!nw) { setErr('newPw', 'newErr', 'Please enter a new password.'); firstBad = firstBad || 'newPw'; bad = true; }
    else if (renderStrength() < 3) { setErr('newPw', 'newErr', 'Your new password must meet every item in the checklist.'); firstBad = firstBad || 'newPw'; bad = true; }
    else if (cur && nw === cur) { setErr('newPw', 'newErr', 'New password must be different from the current one.'); firstBad = firstBad || 'newPw'; bad = true; }

    if (!con) { setErr('conPw', 'conErr', 'Please re-enter your new password.'); firstBad = firstBad || 'conPw'; bad = true; }
    else if (!checkMatch()) { firstBad = firstBad || 'conPw'; bad = true; }

    if (bad) { $(firstBad).focus(); return; }

    var btn = $('updateBtn');
    btn.disabled = true;
    sessionStorage.setItem('fitcheck_pw_changed', Date.now());
    location.href = 'password-success.html';
  });

  renderStrength();
})();