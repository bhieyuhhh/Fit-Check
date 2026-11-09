(function () {
  'use strict';

  /* ---------- "Password changed ..." text ----------
     change_password.js saves the time under "fitcheck_pw_changed".
     Without it (opening this page directly), it shows "just now". */
  var stamp = parseInt(sessionStorage.getItem('fitcheck_pw_changed'), 10);
  var el = document.getElementById('whenText');

  if (stamp && el) {
    var mins = Math.floor((Date.now() - stamp) / 60000);
    if (mins < 1)       el.textContent = 'Password changed just now';
    else if (mins === 1) el.textContent = 'Password changed 1 minute ago';
    else if (mins < 60)  el.textContent = 'Password changed ' + mins + ' minutes ago';
    else                 el.textContent = 'Password changed earlier today';
  }

  /* ---------- Both buttons end the session ----------
     The card says other sessions are invalidated, so the user signs in again. */
  document.querySelectorAll('[data-logout]').forEach(function (a) {
    a.addEventListener('click', function () {
      sessionStorage.clear();
      localStorage.removeItem('fitcheck_session');
      // the link then continues to its href (login.html / index.html)
    });
  });
})();