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

    /* ---------- LOCAL STORAGE ---------- */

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

    /* ---------- USER INFORMATION ---------- */

    function renderUser() {
        if (!user) return;

        var fullName =
            user.user_metadata.full_name || 'User';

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

        if (error) {
            console.error("Unable to retrieve user:", error);
            toast("Unable to load your account information.");
            return false;
        }

        if (!data.user) {
            window.location.href = "login.html";
            return false;
        }

        user = data.user;

        renderUser();

        return true;
    }

    /* ---------- ACTIVITY STATISTICS ---------- */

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

        if ($('sTotal')) $('sTotal').textContent = s.total;
        if ($('sFemale')) $('sFemale').textContent = s.Female;
        if ($('sMale')) $('sMale').textContent = s.Male;
        if ($('sUnisex')) $('sUnisex').textContent = s.Unisex;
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
            user.user_metadata.full_name || '';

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

    /* ---------- CHANGE PROFILE PICTURE ---------- */

    var changePictureBtn = $('changePictureBtn');
    var profilePictureInput = $('profilePictureInput');
    var profilePicture = $('profilePicture');
    var defaultProfileIcon = $('defaultProfileIcon');

    var pictureKey = null;

    function showProfilePicture(src) {
        if (profilePicture) {
            profilePicture.src = src;
            profilePicture.hidden = false;
        }

        if (defaultProfileIcon) {
            defaultProfileIcon.hidden = true;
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

            var reader = new FileReader();

            reader.onload = function (event) {
                showProfilePicture(event.target.result);

                if (pictureKey) {
                    localStorage.setItem(
                        pictureKey,
                        event.target.result
                    );
                }

                toast('Profile picture updated');
            };

            reader.onerror = function () {
                alert('Unable to read the selected image.');
            };

            reader.readAsDataURL(file);
        });
    }

    /* ---------- LOAD ACCOUNT PROFILE PICTURE ---------- */

    function loadProfilePicture() {
        if (!user) return;

        pictureKey =
            'fitcheck_profile_picture_' + user.id;

        var savedPicture = localStorage.getItem(pictureKey);

        if (savedPicture) {
            showProfilePicture(savedPicture);
        }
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
        renderStats();
    }

    initializeProfile();

})();