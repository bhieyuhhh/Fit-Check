
(function () {
  'use strict';

  var $ = function (id) {
    return document.getElementById(id);
  };

  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null');
    } catch (e) {
      return null;
    }
  }

  function toast(msg) {
    var t = $('toast');

    t.textContent = msg;
    t.classList.add('show');

    clearTimeout(toast.timer);

    toast.timer = setTimeout(function () {
      t.classList.remove('show');
    }, 2200);
  }

  /* ---------- Admin name ---------- */

  var admin = read('fitcheck_admin') || {
    name: 'Administrator'
  };

  $('adminName').textContent = admin.name;

  /* ---------- Load admin profile picture ---------- */

  function showAvatar(imageUrl) {
    var imageElements = [
      {
        image: $('headerAdminAvatar'),
        fallback: $('headerAvatarFallback')
      },
      {
        image: $('heroAdminAvatar'),
        fallback: $('heroAvatarFallback')
      }
    ];

    imageElements.forEach(function (item) {
      if (!item.image || !item.fallback) return;

      if (imageUrl) {
        item.image.onload = function () {
          item.image.hidden = false;
          item.fallback.hidden = true;
        };

        item.image.onerror = function () {
          item.image.hidden = true;
          item.fallback.hidden = false;
        };

        item.image.src = imageUrl;
      } else {
        item.image.removeAttribute('src');
        item.image.hidden = true;
        item.fallback.hidden = false;
      }
    });
  }

  async function loadAdminAvatar() {
    try {
      if (!window.getFitCheckSupabaseClient) {
        throw new Error('Supabase client helper is unavailable.');
      }

      var supabaseClient =
        await window.getFitCheckSupabaseClient();

      var result = await supabaseClient.auth.getUser();

      if (result.error) throw result.error;

      var user = result.data.user;

      if (!user) {
        showAvatar(null);
        return;
      }

      var metadata = user.user_metadata || {};
      var picturePath = metadata.profile_picture_path;
      var avatarUrl = null;

      if (
        picturePath &&
        picturePath.indexOf(user.id + '/') === 0
      ) {
        var signedResult = await supabaseClient.storage
          .from('profile-pictures')
          .createSignedUrl(picturePath, 3600);

        if (!signedResult.error && signedResult.data) {
          avatarUrl = signedResult.data.signedUrl;
        }
      }

      if (!avatarUrl) {
        avatarUrl =
          metadata.avatar_url ||
          metadata.picture ||
          null;
      }

      showAvatar(avatarUrl);

    } catch (error) {
      console.error(
        'Unable to load admin profile picture:',
        error
      );

      showAvatar(null);
    }
  }

  loadAdminAvatar();

  /* ---------- Load gender scan counts ---------- */

  async function loadGenderCounts() {
    var femaleElement = $('femaleScanCount');
    var maleElement = $('maleScanCount');
    var unisexElement = $('unisexScanCount');

    try {
      var supabaseClient =
        await window.getFitCheckSupabaseClient();

      var result = await supabaseClient.functions.invoke(
        'admin-users',
        {
          body: {
            action: 'gender_counts'
          }
        }
      );

      if (result.error) {
        throw result.error;
      }

      var counts = result.data && result.data.genderCounts;

      if (!counts) {
        throw new Error('Gender counts were not returned.');
      }

      femaleElement.textContent =
        Number(counts.female) || 0;

      maleElement.textContent =
        Number(counts.male) || 0;

      unisexElement.textContent =
        Number(counts.unisex) || 0;

    } catch (error) {
      console.error(
        'Unable to load gender scan counts:',
        error
      );

      femaleElement.textContent = '—';
      maleElement.textContent = '—';
      unisexElement.textContent = '—';
    }
  }

  loadGenderCounts();

  /* ---------- Classifier taxonomy ---------- */

  var tax = read('fitcheck_taxonomy') || {
    girl: true,
    boy: true,
    unisex: true
  };

  var chips = document.querySelectorAll('.tchip');

  function renderTax() {
    var n = 0;

    chips.forEach(function (c) {
      var on = !!tax[c.dataset.key];

      c.setAttribute('aria-pressed', on);

      if (on) {
        n++;
      }
    });

    $('taxCount').textContent = n + ' ENABLED';
  }

  $('taxChips').addEventListener('click', function (e) {
    var c = e.target.closest('.tchip');

    if (!c) return;

    var key = c.dataset.key;

    var enabled = Object.keys(tax).filter(function (k) {
      return tax[k];
    }).length;

    if (tax[key] && enabled === 1) {
      toast('At least one classifier set must stay enabled');
      return;
    }

    tax[key] = !tax[key];

    localStorage.setItem(
      'fitcheck_taxonomy',
      JSON.stringify(tax)
    );

    renderTax();
  });

  /* ---------- Edit profile dialog ---------- */

  var dlg = $('nameDlg');

  dlg.addEventListener('click', function (e) {
    if (e.target === dlg) {
      dlg.close();
    }
  });

  dlg.querySelectorAll('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () {
      dlg.close();
    });
  });

  $('editBtn').addEventListener('click', function () {
    $('nameInput').value = admin.name;
    $('nameErr').textContent = '';

    if (dlg.showModal) {
      dlg.showModal();
    }
  });

  $('nameForm').addEventListener('submit', function (e) {
    e.preventDefault();

    var v = $('nameInput').value.trim();

    if (v.length < 2) {
      $('nameErr').textContent =
        'Please enter a name (at least 2 characters).';

      return;
    }

    admin.name = v;

    localStorage.setItem(
      'fitcheck_admin',
      JSON.stringify(admin)
    );

    $('adminName').textContent = v;

    dlg.close();

    toast('Profile updated');
  });

  renderTax();

})();