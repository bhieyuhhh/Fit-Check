
"use strict";

// ==========================================
// FIT CHECK - SHARED PAGE UTILITIES
// ==========================================

const $ = id => document.getElementById(id);

window.getFitCheckSupabaseClient = function () {
  if (window.supabaseClient) return Promise.resolve(window.supabaseClient);

  if (!window.supabase) {
    return Promise.reject(new Error('Supabase SDK did not load.'));
  }

  window.supabaseClient = window.supabase.createClient(
    window.SUPABASE_URL || 'https://qzbzwqmwdtwubzxnmgyo.supabase.co',
    window.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw'
  );
  return Promise.resolve(window.supabaseClient);
};

const sample = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400"><rect width="800" height="400" fill="#e9eaee"/><path d="M320 80l40-14 40 22 40-22 40 14 130 150-34 30-70-60v150H294V200l-70 60-34-30z" fill="#e1cdb0" stroke="#cdb892" stroke-width="3"/><path d="M400 88v270" stroke="#cdb892" stroke-width="2"/></svg>'
);

// Passing data between pages
window.__fcMem = window.__fcMem || {};

const fcSave = (k, v) => {
  try {
    sessionStorage.setItem(k, v);
  } catch {
    window.__fcMem[k] = v;
  }
};

const fcLoad = k => {
  try {
    return sessionStorage.getItem(k);
  } catch {
    return window.__fcMem[k] || null;
  }
};

// Shrink uploaded photos
const fcShrink = (src, max = 900) => new Promise(res => {
  const i = new Image();

  i.onload = () => {
    const s = Math.min(1, max / Math.max(i.width, i.height));
    const c = document.createElement('canvas');

    c.width = Math.round(i.width * s);
    c.height = Math.round(i.height * s);

    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);

    res(c.toDataURL('image/jpeg', .85));
  };

  i.onerror = () => res(src);
  i.src = src;
});

// Toast notification
const toast = msg => {
  const t = $('toast');
  if (!t) return;

  t.textContent = msg;
  t.classList.add('show');

  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2200);
};


// ==========================================
// FIT CHECK - BROWSER-BASED AI CLASSIFICATION
// ==========================================

let fitCheckModel = null;
let fitCheckClasses = null;
let fitCheckModelPromise = null;

// Load model and clothing labels once
async function loadFitCheckModel() {
  if (fitCheckModel && fitCheckClasses) return;

  if (fitCheckModelPromise) return fitCheckModelPromise;

  fitCheckModelPromise = (async () => {
    try {
      if (!window.tf) {
        throw new Error("TensorFlow.js is not loaded.");
      }

      console.log("Loading FIT CHECK AI model...");

      const [model, response] = await Promise.all([
        tf.loadGraphModel("./models/fitcheck_tfjs/model.json"),
        fetch("./models/clothing_classes.json")
      ]);

      if (!response.ok) {
        throw new Error("Unable to load clothing labels.");
      }

      const classes = await response.json();

      if (
        !Array.isArray(classes) ||
        classes.length !== 8 ||
        classes.some(label => typeof label !== "string" || !label.trim()) ||
        new Set(classes).size !== classes.length
      ) {
        throw new Error("Invalid clothing class labels.");
      }

      fitCheckModel = model;
      fitCheckClasses = classes;

      console.log("FIT CHECK AI model loaded!");
      console.log("Clothing classes:", fitCheckClasses);

    } catch (error) {
      fitCheckModelPromise = null;
      console.error("FIT CHECK Model Loading Error:", error);
      throw error;
    }
  })();

  return fitCheckModelPromise;
}

// Classify an uploaded image
window.classifyImage = async function (src) {
  let inputTensor = null;
  let outputTensor = null;

  try {
    await loadFitCheckModel();

    const image = new Image();

    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(
        new Error("Unable to read the selected image.")
      );
      image.src = src;
    });

    // Model already includes its Rescaling layer
    inputTensor = tf.tidy(() => {
      return tf.browser.fromPixels(image)
        .resizeBilinear([224, 224])
        .toFloat()
        .expandDims(0);
    });

    outputTensor = fitCheckModel.predict(inputTensor);

    const scores = await outputTensor.data();

    if (
      scores.length !== fitCheckClasses.length ||
      Array.from(scores).some(score => !Number.isFinite(score) || score < 0 || score > 1)
    ) {
      throw new Error("The classification model returned invalid prediction scores.");
    }

    const scoreTotal = Array.from(scores).reduce((total, score) => total + score, 0);
    if (Math.abs(scoreTotal - 1) > 0.01) {
      throw new Error("The classification model returned invalid prediction probabilities.");
    }

    const topPredictions = Array.from(scores)
      .map((confidence, index) => ({
        category: fitCheckClasses[index],
        confidence: confidence * 100
      }))
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 3);

    const bestPrediction = topPredictions[0];

    console.log("FIT CHECK Prediction:", topPredictions);

    return {
      type: bestPrediction.category,
      gender: "Unclassified",
      confidence: bestPrediction.confidence,
      topPredictions
    };

  } catch (error) {
    console.error("FIT CHECK AI Error:", error);
    throw error;

  } finally {
    if (inputTensor) inputTensor.dispose();
    if (outputTensor) outputTensor.dispose();
  }
};


// ==========================================
// LOGO FALLBACK
// ==========================================

if ($('logo')) {
  $('logo').addEventListener('error', function () {
    this.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#0b3a5b"/><path d="M9 6h6l2 3-2 1v8H9v-8L7 9z" fill="#7dd3fc"/></svg>'
    );
  }, { once: true });
}


// ==========================================
// USER PROFILE INFORMATION
// ==========================================

window.setUserName = name => {
  if ($('userName')) {
    $('userName').textContent = name || '';
  }

  document.querySelectorAll('[data-user]').forEach(e => {
    e.textContent = name || '';
  });
};

<<<<<<< Updated upstream
// Google profile avatar
=======

/* ---------- SHARED USER AVATAR ---------- */

>>>>>>> Stashed changes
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
    if (avatar.contains(image) && icon) {
      icon.hidden = true;
    }
  };

  image.onerror = () => {
    const isCurrentImage = avatar.contains(image);

    image.remove();

    if (isCurrentImage && icon) {
      icon.hidden = false;
    }
  };

  avatar.appendChild(image);
  image.src = safeUrl;
};

<<<<<<< Updated upstream
// Load signed-in user's Google avatar
if (
  $('avatarBtn') &&
  typeof window.getFitCheckSupabaseClient === 'function'
) {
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
    .catch(error => {
      console.error(
        'Could not load the signed-in user profile:',
        error
      );
    });
}


// ==========================================
// ACCOUNT MENU
// ==========================================

=======
/* ---------- LOAD USER AVATAR ---------- */

window.loadFitCheckAvatar = async () => {
  try {
    const client = await window.getFitCheckSupabaseClient();

    const { data, error } = await client.auth.getUser();

    if (error || !data.user) {
      window.setUserAvatar('');
      return;
    }

    const user = data.user;

    const pictureKey = 'fitcheck_profile_picture_' + user.id;

    const savedPicture = localStorage.getItem(pictureKey);

    const metadata = user.user_metadata || {};

    const googlePicture =
      metadata.avatar_url ||
      metadata.picture ||
      metadata.photo_url ||
      metadata.profile_image ||
      '';

    window.setUserAvatar(savedPicture || googlePicture);

  } catch (error) {
    console.error('Could not load user avatar:', error);
  }
};

/* ---------- AUTHENTICATION CHANGES ---------- */

window.getFitCheckSupabaseClient()
  .then(client => {

    client.auth.onAuthStateChange((_event, session) => {

      if (!session || !session.user) {
        window.setUserAvatar('');
        return;
      }

      const user = session.user;

      const pictureKey =
        'fitcheck_profile_picture_' + user.id;

      const savedPicture = localStorage.getItem(pictureKey);

      const metadata = user.user_metadata || {};

      const googlePicture =
        metadata.avatar_url ||
        metadata.picture ||
        metadata.photo_url ||
        metadata.profile_image ||
        '';

      window.setUserAvatar(savedPicture || googlePicture);

    });

    window.loadFitCheckAvatar();

  })
  .catch(error => {
    console.error('Could not load the signed-in user profile:', error);
  });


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
>>>>>>> Stashed changes
if ($('menu') && $('avatarBtn')) {
  $('avatarBtn').addEventListener('click', e => {
    e.stopPropagation();
    $('menu').hidden = !$('menu').hidden;
  });

  document.addEventListener('click', () => {
    $('menu').hidden = true;
  });

  $('menu').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;

    if (/log\s*out/i.test(b.textContent) && window.openLogout) {
      openLogout({
        role: document.body.classList.contains('admin-page')
          ? 'admin'
          : 'user'
      });
    } else {
      toast(b.textContent + ' clicked');
    }
  });
}

// Logout button
if ($('logoutBtn')) {
  $('logoutBtn').addEventListener('click', () => {
    if (window.openLogout) {
      openLogout({
        role: document.body.classList.contains('admin-page')
          ? 'admin'
          : 'user'
      });
    }
  });
}