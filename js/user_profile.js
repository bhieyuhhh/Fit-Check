
(function () {
    'use strict';

    var $ = function (id) {
        return document.getElementById(id);
    };

    /* ---------- SUPABASE CONNECTION ---------- */

    var SUPABASE_URL = "https://qzbzwqmwdtwubzxnmgyo.supabase.co";

    var SUPABASE_PUBLISHABLE_KEY =
        "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw";

    if (!window.supabase) {
        console.error("Supabase library was not loaded.");
        return;
    }

    var supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    );

    var user = null;

    /* ---------- HELPERS ---------- */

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

    function getPictureKey() {
        return user ? 'fitcheck_profile_picture_' + user.id : null;
    }

    /* ---------- USER INFORMATION ---------- */

    function renderUser() {
        if (!user) return;

        var fullName =
            user.user_metadata.full_name ||
            user.user_metadata.name ||
            'User';

        var email = user.email || '';

        if ($('heroName')) {
            $('heroName').textContent = fullName;
        }

        if ($('accName')) {
            $('accName').textContent = fullName;
        }

        if ($('accEmail')) {
            $('accEmail').textContent = email;
        }

        if ($('userName')) {
            $('userName').textContent = fullName;
        }

        if (window.setUserName) {
            window.setUserName(fullName);
        }
    }

    /* ---------- GET LOGGED-IN USER ---------- */

    async function loadUser() {
        var { data, error } = await supabaseClient.auth.getUser();

        if (error || !data.user) {
            console.error("Unable to retrieve user:", error);

            window.location.href = "login.html";

            return false;
        }

        user = data.user;

        renderUser();

        return true;
    }

    /* ---------- ACTIVITY STATISTICS ---------- */

    async function renderStats() {
        if (!user) return;

        var totalEl = $('sTotal');
        var femaleEl = $('sFemale');
        var maleEl = $('sMale');
        var unisexEl = $('sUnisex');

        // Show loading values
        if (totalEl) totalEl.textContent = '...';
        if (femaleEl) femaleEl.textContent = '...';
        if (maleEl) maleEl.textContent = '...';
        if (unisexEl) unisexEl.textContent = '...';

        var { data, error } = await supabaseClient
            .from('scans')
            .select('gender')
            .eq('user_id', user.id);

        if (error) {
            console.error("Unable to load scan statistics:", error);

            toast("Unable to load Fit Check activity.");

            if (totalEl) totalEl.textContent = '—';
            if (femaleEl) femaleEl.textContent = '—';
            if (maleEl) maleEl.textContent = '—';
            if (unisexEl) unisexEl.textContent = '—';

            return;
        }

        var stats = {
            total: data.length,
            Female: 0,
            Male: 0,
            Unisex: 0
        };

        data.forEach(function (scan) {
            var gender = String(scan.gender || '').trim().toLowerCase();

            if (gender === 'female') {
                stats.Female++;
            } else if (gender === 'male') {
                stats.Male++;
            } else if (gender === 'unisex') {
                stats.Unisex++;
            }
        });

        if (totalEl) totalEl.textContent = stats.total;
        if (femaleEl) femaleEl.textContent = stats.Female;
        if (maleEl) maleEl.textContent = stats.Male;
        if (unisexEl) unisexEl.textContent = stats.Unisex;
    }

    /* ---------- DIALOG HELPERS ---------- */

    function openDlg(dlg) {
        if (dlg && dlg.showModal) {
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

    /* ---------- EDIT PROFILE INFORMATION ---------- */

    var nameDlg = $('nameDlg');
    var editInfoBtn = $('editInfoBtn');
    var nameForm = $('nameForm');

    function openName() {
        if (!user) return;

        $('nameInput').value =
            user.user_metadata.full_name ||
            user.user_metadata.name ||
            '';

        $('nameErr').textContent = '';

        openDlg(nameDlg);
    }

    if (editInfoBtn) {
        editInfoBtn.addEventListener('click', openName);
    }

    if (nameForm) {
        nameForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            var v = $('nameInput').value.trim();

            if (v.length < 2) {
                $('nameErr').textContent =
                    'Please enter your full name (at least 2 characters).';

                return;
            }

            if (!user) return;

            var submitButton = nameForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {
                submitButton.disabled = true;
            }

            var { data, error } =
                await supabaseClient.auth.updateUser({
                    data: {
                        full_name: v
                    }
                });

            if (submitButton) {
                submitButton.disabled = false;
            }

            if (error) {
                console.error("Profile update error:", error);

                $('nameErr').textContent =
                    'Unable to update your profile. Please try again.';

                return;
            }

            user = data.user;

            renderUser();

            nameDlg.close();

            toast('Profile updated successfully');
        });
    }

    /* ---------- PROFILE PICTURE ---------- */

    var changePictureBtn = $('changePictureBtn');
    var profilePictureInput = $('profilePictureInput');
    var profilePicture = $('profilePicture');
    var defaultProfileIcon = $('defaultProfileIcon');

    function showProfilePicture(src) {
        if (!profilePicture || !src) return;

        profilePicture.onerror = function () {
            profilePicture.hidden = true;

            if (defaultProfileIcon) {
                defaultProfileIcon.hidden = false;
            }
        };

        profilePicture.onload = function () {
            profilePicture.hidden = false;

            if (defaultProfileIcon) {
                defaultProfileIcon.hidden = true;
            }
        };

        profilePicture.src = src;
    }

    function loadProfilePicture() {
        if (!user) return;

        // First check for a picture uploaded through Fit Check
        var pictureKey = getPictureKey();
        var savedPicture = localStorage.getItem(pictureKey);

        if (savedPicture) {
            showProfilePicture(savedPicture);
            return;
        }

        // Otherwise, use the Google/Supabase account picture
        var metadata = user.user_metadata || {};

        var googlePicture =
            metadata.picture ||
            metadata.avatar_url ||
            metadata.profile_picture ||
            '';

        if (googlePicture) {
            showProfilePicture(googlePicture);
        } else {
            if (profilePicture) {
                profilePicture.hidden = true;
                profilePicture.removeAttribute('src');
            }

            if (defaultProfileIcon) {
                defaultProfileIcon.hidden = false;
            }
        }
    }

    if (changePictureBtn && profilePictureInput) {

        changePictureBtn.addEventListener('click', function () {
            profilePictureInput.click();
        });

        profilePictureInput.addEventListener('change', function () {
            var file = this.files[0];

            if (!file) return;

            if (!file.type.startsWith('image/')) {
                alert('Please select a valid image.');
                this.value = '';
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                alert('Please select an image smaller than 5 MB.');
                this.value = '';
                return;
            }

            var reader = new FileReader();

            reader.onload = function (event) {
                var pictureKey = getPictureKey();

                try {
                    localStorage.setItem(
                        pictureKey,
                        event.target.result
                    );

                    showProfilePicture(event.target.result);

                  // Update the small header avatar too
                  if (window.setUserAvatar) {
                  window.setUserAvatar(event.target.result);
                  }

toast('Profile picture updated');
                } catch (error) {
                    console.error("Picture storage error:", error);

                    toast('Image is too large to save in this browser.');
                }
            };

            reader.onerror = function () {
                alert('Unable to read the selected image.');
            };

            reader.readAsDataURL(file);
        });
    }

    /* ---------- ACCOUNT DROPDOWN ---------- */

    var avatarBtn = $('avatarBtn');
    var menuArrow = $('menuArrow');
    var accountMenu = $('menu');

    function setMenu(open) {
        if (!accountMenu) return;

        accountMenu.hidden = !open;

        if (avatarBtn) {
            avatarBtn.setAttribute(
                'aria-expanded',
                String(open)
            );
        }

        if (menuArrow) {
            menuArrow.setAttribute(
                'aria-expanded',
                String(open)
            );
        }
    }

    function toggleMenu() {
        if (!accountMenu) return;

        setMenu(accountMenu.hidden);
    }

    if (avatarBtn) {
        avatarBtn.addEventListener('click', toggleMenu);
    }

    if (menuArrow) {
        menuArrow.addEventListener('click', toggleMenu);
    }

    document.addEventListener('click', function (e) {
        if (!e.target.closest('.user')) {
            setMenu(false);
        }
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            setMenu(false);
        }
    });

    /* ---------- INITIALIZE PROFILE ---------- */

    async function initializeProfile() {
        var loggedIn = await loadUser();

        if (!loggedIn) return;

        loadProfilePicture();

        await renderStats();
    }

    initializeProfile();

})();