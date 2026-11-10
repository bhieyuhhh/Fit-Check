
(function () {
  'use strict';

  var $ = function (id) {
    return document.getElementById(id);
  };

  // Remove any previously selected dark theme on this page.
  document.documentElement.removeAttribute('data-theme');

  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null');
    } catch (e) {
      return null;
    }
  }

  function toast(msg) {
    var t = $('toast');
    if (!t) return;

    t.textContent = msg;
    t.classList.add('show');

    clearTimeout(toast.timer);

    toast.timer = setTimeout(function () {
      t.classList.remove('show');
    }, 2200);
  }

  /* ---------- User Information ---------- */

  var user = read('fitcheck_user') || {
    name: 'Juan Delacruz',
    email: 'juandelacruz@example.com'
  };

  function renderUser() {
    $('heroName').textContent = user.name;
    $('accName').textContent = user.name;
    $('accEmail').textContent = user.email;

    var un = $('userName');

    if (un) {
      un.textContent = user.name;
    }
  }

  /* ---------- Activity Statistics ---------- */

  function renderStats() {
    var list = read('fitcheck_history');

    var s = {
      total: 23,
      Female: 7,
      Male: 5,
      Unisex: 11
    };

    if (Array.isArray(list) && list.length) {
      s = {
        total: list.length,
        Female: 0,
        Male: 0,
        Unisex: 0
      };

      list.forEach(function (x) {
        if (s[x.gender] !== undefined) {
          s[x.gender]++;
        }
      });
    }

    $('sTotal').textContent = s.total;
    $('sFemale').textContent = s.Female;
    $('sMale').textContent = s.Male;
    $('sUnisex').textContent = s.Unisex;
  }

  /* ---------- Profile Picture ---------- */

  var pictureInput = $('profilePictureInput');
  var pictureBtn = $('changePictureBtn');
  var picture = $('profilePicture');
  var defaultIcon = $('defaultProfileIcon');

  function displayPicture(src) {
    if (src) {
      picture.src = src;
      picture.hidden = false;
      defaultIcon.hidden = true;
    } else {
      picture.removeAttribute('src');
      picture.hidden = true;
      defaultIcon.hidden = false;
    }
  }

  // Load previously saved profile picture.
  var savedPicture = localStorage.getItem('fitcheck_profile_picture');

  if (savedPicture) {
    displayPicture(savedPicture);
  }

  // Open the image selector.
  pictureBtn.addEventListener('click', function () {
    pictureInput.click();
  });

  // Resize the selected image before saving it.
  function resizePicture(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();

      reader.onload = function () {
        var image = new Image();

        image.onload = function () {
          var canvas = document.createElement('canvas');
          var size = 256;

          canvas.width = size;
          canvas.height = size;

          var ctx = canvas.getContext('2d');

          var scale = Math.max(
            size / image.width,
            size / image.height
          );

          var width = image.width * scale;
          var height = image.height * scale;

          var x = (size - width) / 2;
          var y = (size - height) / 2;

          ctx.drawImage(image, x, y, width, height);

          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };

        image.onerror = function () {
          reject(new Error('Unable to process this image.'));
        };

        image.src = reader.result;
      };

      reader.onerror = function () {
        reject(new Error('Unable to read this image.'));
      };

      reader.readAsDataURL(file);
    });
  }

  pictureInput.addEventListener('change', async function () {
    var file = pictureInput.files[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast('Please select a valid image.');
      pictureInput.value = '';
      return;
    }

    try {
      var resizedImage = await resizePicture(file);

      // Save the resized picture in this browser.
      localStorage.setItem(
        'fitcheck_profile_picture',
        resizedImage
      );

      displayPicture(resizedImage);

      toast('Profile picture updated.');
    } catch (error) {
      console.error(error);
      toast('Unable to update profile picture.');
    }

    pictureInput.value = '';
  });

  /* ---------- Dialog Helpers ---------- */

  function openDlg(dlg) {
    if (dlg.showModal) {
      dlg.showModal();
    }
  }

  document.querySelectorAll('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) {
      if (e.target === d) {
        d.close();
      }
    });

    d.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () {
        d.close();
      });
    });
  });

  /* ---------- Edit Name ---------- */

  var nameDlg = $('nameDlg');

  function openName() {
    $('nameInput').value = user.name;
    $('nameErr').textContent = '';

    openDlg(nameDlg);
  }

  $('editInfoBtn').addEventListener('click', openName);

  $('nameForm').addEventListener('submit', function (e) {
    e.preventDefault();

    var v = $('nameInput').value.trim();

    if (v.length < 2) {
      $('nameErr').textContent =
        'Please enter your full name (at least 2 characters).';
      return;
    }

    user.name = v;

    localStorage.setItem(
      'fitcheck_user',
      JSON.stringify(user)
    );

    renderUser();

    nameDlg.close();

    toast('Profile updated.');
  });

  /* ---------- Initialize ---------- */

  renderUser();
  renderStats();

})();
