
(function () {
    'use strict';

    var $ = function (id) {
        return document.getElementById(id);
    };

    /* ---------- SUPABASE CONNECTION ---------- */

    var supabaseClient = null;
    var currentUser = null;

    /* ---------- TOAST MESSAGE ---------- */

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

    /* ---------- LOAD PROFILE PICTURE ---------- */

    async function loadProfilePicture(user) {
        var avatar = $('profileAvatar');
        var defaultIcon = $('defaultProfileIcon');

        if (!avatar || !defaultIcon || !user) return;

        var metadata = user.user_metadata || {};
        var picture = '';

        // STEP 1: LOAD UPLOADED PICTURE FROM SUPABASE STORAGE
        var picturePath = metadata.profile_picture_path;

        if (
            typeof picturePath === 'string' &&
            picturePath.startsWith(user.id + '/')
        ) {
            try {
                var { data, error } = await supabaseClient
                    .storage
                    .from('profile-pictures')
                    .createSignedUrl(picturePath, 3600);

                if (!error && data && data.signedUrl) {
                    picture = data.signedUrl;
                } else if (error) {
                    console.warn(
                        'Could not load Supabase profile picture:',
                        error.message
                    );
                }

            } catch (error) {
                console.error(
                    'Error generating profile picture URL:',
                    error
                );
            }
        }

        // STEP 2: USE OLDER LOCALSTORAGE PICTURE AS FALLBACK
        if (!picture) {
            try {
                var savedPicture = localStorage.getItem(
                    'fitcheck_profile_picture_' + user.id
                );

                if (
                    savedPicture &&
                    savedPicture.startsWith('data:image/')
                ) {
                    picture = savedPicture;
                }

            } catch (error) {
                console.error(
                    'Could not load saved profile picture:',
                    error
                );
            }
        }

        // STEP 3: USE GOOGLE / PROVIDER PICTURE AS FALLBACK
        if (!picture) {
            var providerPicture =
                metadata.avatar_url ||
                metadata.picture ||
                metadata.photo_url ||
                metadata.profile_image ||
                metadata.profile_picture ||
                '';

            try {
                if (providerPicture) {
                    var url = new URL(providerPicture);

                    if (url.protocol === 'https:') {
                        picture = url.href;
                    }
                }
            } catch (error) {
                console.error(
                    'Invalid provider profile picture URL:',
                    error
                );
            }
        }

        // STEP 4: DISPLAY THE PICTURE
        if (!picture) {
            avatar.style.display = 'none';
            defaultIcon.style.display = '';
            return;
        }

        avatar.onload = function () {
            avatar.style.display = 'block';
            defaultIcon.style.display = 'none';
        };

        avatar.onerror = function () {
            avatar.style.display = 'none';
            defaultIcon.style.display = '';
        };

        avatar.style.display = 'none';
        defaultIcon.style.display = '';
        avatar.src = picture;
    }

    /* ---------- LOAD LOGGED-IN USER ---------- */

    async function loadUser() {
        try {
            if (!window.getFitCheckSupabaseClient) {
                throw new Error('Shared Supabase client is unavailable.');
            }

            supabaseClient = await window.getFitCheckSupabaseClient();

            var { data, error } = await supabaseClient.auth.getUser();

            if (error || !data.user) {
                window.location.href = 'login.html';
                return false;
            }

            currentUser = data.user;

            var metadata = currentUser.user_metadata || {};

            var fullName =
                metadata.full_name ||
                metadata.name ||
                currentUser.email ||
                'User';

            $('heroName').textContent = fullName;

            // Wait for the latest profile picture to load.
            await loadProfilePicture(currentUser);

            return true;

        } catch (error) {
            console.error('Could not load user:', error);
            toast('Unable to load your account. Please try again.');
            return false;
        }
    }

    /* ---------- SHOW / HIDE PASSWORD ---------- */

    document.querySelectorAll('.eye').forEach(function (btn) {

        btn.addEventListener('click', function () {

            var input = $(btn.dataset.target);

            if (!input) return;

            var show = input.type === 'password';

            input.type = show ? 'text' : 'password';

            btn.setAttribute('aria-pressed', String(show));

            btn.setAttribute(
                'aria-label',
                show ? 'Hide password' : 'Show password'
            );
        });
    });

    /* ---------- PASSWORD STRENGTH CHECKLIST ---------- */

    var RULES = {
        len: function (v) {
            return v.length >= 8;
        },

        num: function (v) {
            return /[0-9]/.test(v) || /[^A-Za-z0-9]/.test(v);
        },

        up: function (v) {
            return /[A-Z]/.test(v);
        }
    };

    var LEVELS = [
        'Enter password',
        'Weak',
        'Moderate',
        'Strong'
    ];

    function checkRules(v) {
        var met = 0;

        document.querySelectorAll('.rules li').forEach(function (li) {

            var rule = RULES[li.dataset.rule];

            if (!rule) return;

            var ok = rule(v);

            li.classList.toggle('met', ok);

            if (ok) {
                met++;
            }
        });

        return met;
    }

    function renderStrength() {
        var v = $('newPw').value;

        var met = checkRules(v);

        $('strength').setAttribute('data-level', met);

        $('level').textContent = LEVELS[met];

        return met;
    }

    /* ---------- FIELD ERROR HELPERS ---------- */

    function setErr(inputId, errId, msg) {
        $(errId).textContent = msg || '';

        $(inputId).closest('.field').classList.toggle(
            'bad',
            !!msg
        );
    }

    function checkMatch() {
        var ok = $('conPw').value === $('newPw').value;

        setErr(
            'conPw',
            'conErr',
            ok ? '' : 'Passwords do not match.'
        );

        return ok;
    }

    $('newPw').addEventListener('input', function () {

        renderStrength();

        setErr('newPw', 'newErr', '');

        if ($('conPw').value) {
            checkMatch();
        }
    });

    $('curPw').addEventListener('input', function () {
        setErr('curPw', 'curErr', '');
    });

    $('conPw').addEventListener('input', checkMatch);

    /* ---------- CHANGE PASSWORD ---------- */

    $('pwForm').addEventListener('submit', async function (e) {

        e.preventDefault();

        var cur = $('curPw').value;
        var nw = $('newPw').value;
        var con = $('conPw').value;

        var firstBad = null;
        var bad = false;

        // Validate current password
        if (!cur) {
            setErr(
                'curPw',
                'curErr',
                'Please enter your current password.'
            );

            firstBad = firstBad || 'curPw';
            bad = true;
        }

        // Validate new password
        if (!nw) {

            setErr(
                'newPw',
                'newErr',
                'Please enter a new password.'
            );

            firstBad = firstBad || 'newPw';
            bad = true;

        } else if (renderStrength() < 3) {

            setErr(
                'newPw',
                'newErr',
                'Your new password must meet every item in the checklist.'
            );

            firstBad = firstBad || 'newPw';
            bad = true;

        } else if (cur && nw === cur) {

            setErr(
                'newPw',
                'newErr',
                'New password must be different from the current one.'
            );

            firstBad = firstBad || 'newPw';
            bad = true;
        }

        // Validate confirmation
        if (!con) {

            setErr(
                'conPw',
                'conErr',
                'Please re-enter your new password.'
            );

            firstBad = firstBad || 'conPw';
            bad = true;

        } else if (!checkMatch()) {

            firstBad = firstBad || 'conPw';
            bad = true;
        }

        if (bad) {
            $(firstBad).focus();
            return;
        }

        var btn = $('updateBtn');

        btn.disabled = true;
        btn.textContent = 'Updating Password...';

        try {

            if (!currentUser) {
                throw new Error(
                    'Your session has expired. Please log in again.'
                );
            }

            // STEP 1: VERIFY CURRENT PASSWORD
            var { error: loginError } =
                await supabaseClient.auth.signInWithPassword({

                    email: currentUser.email,

                    password: cur

                });

            if (loginError) {

                setErr(
                    'curPw',
                    'curErr',
                    'Your current password is incorrect.'
                );

                $('curPw').focus();

                return;
            }

            // STEP 2: UPDATE PASSWORD IN SUPABASE
            var { error: updateError } =
                await supabaseClient.auth.updateUser({

                    password: nw

                });

            if (updateError) {
                throw updateError;
            }

            // STEP 3: SAVE SUCCESS TIMESTAMP
            sessionStorage.setItem(
                'fitcheck_pw_changed',
                Date.now()
            );

            // STEP 4: REDIRECT TO SUCCESS PAGE
            window.location.href = 'password-success.html';

        } catch (error) {

            console.error('Password update error:', error);

            toast(
                error.message ||
                'Unable to update your password. Please try again.'
            );

        } finally {

            btn.disabled = false;

            btn.innerHTML = `
                <svg viewBox="0 0 24 24" width="14" height="14"
                    fill="none" stroke="currentColor" stroke-width="2.6"
                    stroke-linecap="round" stroke-linejoin="round"
                    aria-hidden="true">
                    <path d="m5 12.5 4.5 4.5L19 7.5"/>
                </svg>
                Update Password
            `;
        }
    });

    /* ---------- INITIALIZE PAGE ---------- */

    async function initializePage() {

        var loggedIn = await loadUser();

        if (!loggedIn) return;

        renderStrength();
    }

    initializePage();

})();