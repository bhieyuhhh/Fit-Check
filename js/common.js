// Shared by every Fit Check page
const $ = id => document.getElementById(id);

const FITCHECK_SUPABASE_URL = 'https://qzbzwqmwdtwubzxnmgyo.supabase.co';
const FITCHECK_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw';

window.getFitCheckSupabaseClient = () => {
  if (window.fcSupabase) return Promise.resolve(window.fcSupabase);
  if (window.fcSupabasePromise) return window.fcSupabasePromise;

  window.fcSupabasePromise = new Promise((resolve, reject) => {
    const initializeClient = () => {
      if (!window.supabase) {
        reject(new Error('Supabase SDK did not load.'));
        return;
      }

      window.fcSupabase = window.supabase.createClient(
        FITCHECK_SUPABASE_URL,
        FITCHECK_SUPABASE_PUBLISHABLE_KEY
      );
      resolve(window.fcSupabase);
    };

    if (window.supabase) {
      initializeClient();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
    script.onload = initializeClient;
    script.onerror = () => reject(new Error('Could not load the Supabase SDK.'));
    document.head.appendChild(script);
  }).catch(error => {
    window.fcSupabasePromise = null;
    throw error;
  });

  return window.fcSupabasePromise;
};

if (window.supabase) {
  window.fcSupabase = window.supabase.createClient(
    FITCHECK_SUPABASE_URL,
    FITCHECK_SUPABASE_PUBLISHABLE_KEY
  );
}

const sample = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400"><rect width="800" height="400" fill="#e9eaee"/><path d="M320 80l40-14 40 22 40-22 40 14 130 150-34 30-70-60v150H294V200l-70 60-34-30z" fill="#e1cdb0" stroke="#cdb892" stroke-width="3"/><path d="M400 88v270" stroke="#cdb892" stroke-width="2"/></svg>');

// Passing data between pages (sessionStorage, with an in-memory fallback)
window.__fcMem = window.__fcMem || {};
const fcSave = (k, v) => { try { sessionStorage.setItem(k, v); } catch { window.__fcMem[k] = v; } };
const fcLoad = k => { try { return sessionStorage.getItem(k); } catch { return window.__fcMem[k] || null; } };

// Shrinks the photo so it fits in storage between pages
const fcShrink = (src, max = 900) => new Promise(res => {
  const i = new Image();
  i.onload = () => {
    const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas');
    c.width = Math.round(i.width * s); c.height = Math.round(i.height * s);
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    res(c.toDataURL('image/jpeg', .85));
  };
  i.onerror = () => res(src);
  i.src = src;
});

const toast = msg => { const t = $('toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); };

// Replace with your real model call. Return e.g. { type: 'Polo', gender: 'Male' }
window.classifyImage = window.classifyImage || (src => new Promise(res => setTimeout(() => res({ type: '—', gender: '—' }), 1500)));

// Logo fallback if images/logo.png is missing
if ($('logo')) {
  $('logo').addEventListener('error', function () {
    this.src = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#0b3a5b"/><path d="M9 6h6l2 3-2 1v8H9v-8L7 9z" fill="#7dd3fc"/></svg>');
  }, { once: true });
}

// User name: call setUserName('Juan Delacruz') once Supabase gives you the name
window.setUserName = name => {
  if ($('userName')) $('userName').textContent = name || '';
  document.querySelectorAll('[data-user]').forEach(e => { e.textContent = name || ''; });
};

window.setUserAvatar = url => {
  const avatar = $('avatarBtn');
  if (!avatar) return;

  const icon = avatar.querySelector('svg');
  const previousImage = avatar.querySelector('img');
  if (previousImage) previousImage.remove();
  if (icon) icon.hidden = false;
  if (!url) return;

  let safeUrl;
  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== 'https:') return;
    safeUrl = parsedUrl.href;
  } catch {
    return;
  }

  const image = document.createElement('img');
  image.alt = '';
  image.referrerPolicy = 'no-referrer';
  image.onload = () => {
    if (avatar.contains(image) && icon) icon.hidden = true;
  };
  image.onerror = () => {
    const isCurrentImage = avatar.contains(image);
    image.remove();
    if (isCurrentImage && icon) icon.hidden = false;
  };
  avatar.appendChild(image);
  image.src = safeUrl;
};

  if ($('avatarBtn')) {
    window.getFitCheckSupabaseClient()
      .then(client => {
        client.auth.onAuthStateChange((_event, session) => {
          const metadata = session?.user?.user_metadata || {};
          window.setUserAvatar(
            metadata.avatar_url ||
            metadata.picture ||
            metadata.photo_url ||
            metadata.profile_image
          );
        });
      })
      .catch(error => console.error('Could not load the signed-in user profile:', error));
  }
// Account menu (only on pages that have one; the admin avatar is a plain link to the admin profile)
if ($('menu') && $('avatarBtn')) {
  $('avatarBtn').addEventListener('click', e => { e.stopPropagation(); $('menu').hidden = !$('menu').hidden; });
  document.addEventListener('click', () => { $('menu').hidden = true; });
  $('menu').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (/log\s*out/i.test(b.textContent) && window.openLogout) openLogout({ role: document.body.classList.contains('admin-page') ? 'admin' : 'user' });
    else toast(b.textContent + ' clicked');
  });
}
if ($('logoutBtn')) {
  $('logoutBtn').addEventListener('click', () => {
    if (window.openLogout) openLogout({ role: document.body.classList.contains('admin-page') ? 'admin' : 'user' });
  });
}