
// Log out confirmation. Call openLogout({ role: 'user' | 'admin', name, email })
(() => {
  'use strict';

  const LOGIN_PAGE = 'login.html';

  const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

  const IC = {
    out: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>'),
    x: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
    person: svg('<circle cx="12" cy="8" r="3.2"/><path d="M5.5 19c.8-3.2 3.4-4.8 6.5-4.8s5.7 1.6 6.5 4.8"/>'),
    check: svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'),
    lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')
  };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

  const safeAvatarUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? url.href : '';
    } catch {
      return '';
    }
  };

  const avatarMarkup = (url, dark) => `
    <span class="lo-av${dark ? ' dark' : ''}">
      ${IC.person}
      ${url ? `<img class="lo-avatar-img" src="${esc(url)}" alt="" referrerpolicy="no-referrer">` : ''}
      <i class="d"></i>
    </span>`;

  let root, opener, role;

  function close() {
    if (!root) return;

    root.hidden = true;
    document.removeEventListener('keydown', onKey);

    if (opener && opener.focus) opener.focus();
  }

  function onKey(e) {
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;

    const f = [...root.querySelectorAll('button')].filter(b => !b.disabled);

    if (!f.length) return;

    const first = f[0];
    const last = f[f.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  async function doLogout() {
    const btn = root.querySelector('.lo-out');
    const label = btn.querySelector('span');

    btn.disabled = true;
    label.textContent = 'Logging out…';

    try {
      if (window.onLogout) await window.onLogout(role);

      const client = await window.getFitCheckSupabaseClient();
      const { error } = await client.auth.signOut();

      if (error) throw error;
    } catch (error) {
      console.error('Logout failed:', error);
      btn.disabled = false;
      label.textContent = 'Log Out';

      if (window.toast) window.toast('Could not log out. Try again.');
      return;
    }

    try {
      sessionStorage.clear();
      localStorage.removeItem('fitcheck_session');
    } catch (error) {
      console.error('Could not clear local session data:', error);
      btn.disabled = false;
      label.textContent = 'Log Out';

      if (window.toast) window.toast('Could not log out. Try again.');
      return;
    }

    window.__fcMem = {};

    close();

    (window.afterLogout || (() => {
      window.location.href = LOGIN_PAGE;
    }))(role);
  }

  window.openLogout = async (o = {}) => {
    role = o.role === 'admin' ? 'admin' : 'user';
    opener = document.activeElement;

    let authUser = null;

    try {
      const client = await window.getFitCheckSupabaseClient();
      const { data, error } = await client.auth.getUser();

      if (error) throw error;

      authUser = data.user || null;

    } catch (error) {
      console.error('Could not load the active session profile:', error);
    }

    const metadata = authUser?.user_metadata || {};
    const head = document.getElementById('userName');
    const cu = window.currentUser || {};

    const metadataName = metadata.full_name || metadata.name;

    const name =
      o.name ??
      cu.name ??
      metadataName ??
      (head && head.textContent.trim()) ??
      authUser?.email?.split('@')[0] ??
      '';

    const email = o.email ?? cu.email ?? authUser?.email ?? '';

    // ==========================================
    // LOAD PROFILE PICTURE FROM SUPABASE
    // ==========================================

    let avatar = '';

    // First: load the uploaded picture from private Supabase Storage.
    if (authUser) {
      const picturePath = metadata.profile_picture_path;

      if (
        typeof picturePath === 'string' &&
        picturePath.startsWith(authUser.id + '/')
      ) {
        try {
          const client = await window.getFitCheckSupabaseClient();

          const { data: signedData, error: signedError } =
            await client.storage
              .from('profile-pictures')
              .createSignedUrl(picturePath, 3600);

          if (
            !signedError &&
            signedData &&
            signedData.signedUrl
          ) {
            avatar = signedData.signedUrl;
          } else if (signedError) {
            console.warn(
              'Could not load the Supabase profile picture:',
              signedError.message
            );
          }

        } catch (error) {
          console.error(
            'Error generating profile picture URL:',
            error
          );
        }
      }
    }

    // Second: use the older browser-local picture as a fallback.
    if (!avatar && authUser) {
      try {
        const savedPicture = localStorage.getItem(
          'fitcheck_profile_picture_' + authUser.id
        );

        if (
          savedPicture &&
          savedPicture.startsWith('data:image/')
        ) {
          avatar = savedPicture;
        }

      } catch (error) {
        console.error(
          'Could not load saved profile picture:',
          error
        );
      }
    }

    // Third: use the original Google/provider picture.
    if (!avatar) {
      avatar = safeAvatarUrl(
        metadata.avatar_url ||
        metadata.picture ||
        metadata.photo_url ||
        metadata.profile_image ||
        metadata.profile_picture
      );
    }

    const who = role === 'admin'
      ? `<div class="lo-who">${avatarMarkup(avatar, true)}<div class="lo-name">${esc(name || 'Admin')}${IC.check}</div></div>`
      : `<div class="lo-who">${avatarMarkup(avatar, false)}<div style="min-width:0"><div class="lo-name">${esc(name || 'Your account')}${IC.check}</div>${email ? `<div class="lo-email">${esc(email)}</div>` : ''}</div></div>`;

    if (!root) {
      root = document.createElement('div');
      root.className = 'lo';
      root.hidden = true;

      root.addEventListener('click', e => {
        if (e.target === root) close();
      });

      document.body.appendChild(root);
    }

    root.innerHTML = `
      <div class="lo-box ${role === 'admin' ? 'lo-admin' : ''}" role="dialog" aria-modal="true" aria-labelledby="loTitle">
        <button class="lo-x" aria-label="Close">${IC.x}</button>
        <div class="lo-ico">${IC.out}</div>
        <div class="lo-tag">SESSION TERMINATION</div>
        <h2 class="lo-title" id="loTitle">Log Out of Portal</h2>
        <p class="lo-text">Are you sure you want to log out? You will need to sign in again to access Fit Check.</p>
        <div class="lo-sess">
          <div class="lo-top"><span class="lo-lab">ACTIVE SESSION PROFILE</span><span class="lo-ok"><i></i>Session Verified</span></div>
          ${who}
        </div>
        <button class="lo-btn lo-out">${IC.out}<span>Log Out</span></button>
        <button class="lo-btn lo-cancel">Cancel</button>
        <div class="lo-foot">${IC.lock}END TO END ENCRYPTION</div>
      </div>`;

    root.querySelector('.lo-x').onclick = close;
    root.querySelector('.lo-cancel').onclick = close;
    root.querySelector('.lo-out').onclick = doLogout;

    root.querySelectorAll('.lo-avatar-img').forEach(image => {

      image.addEventListener('load', () => {
        image.previousElementSibling.hidden = true;
        image.hidden = false;
      }, { once: true });

      image.addEventListener('error', () => {
        image.remove();
      }, { once: true });

      image.hidden = true;

    });

    root.hidden = false;

    document.addEventListener('keydown', onKey);

    root.querySelector('.lo-cancel').focus();
  };

})();