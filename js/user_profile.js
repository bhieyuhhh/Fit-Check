(function () {
    'use strict';

    var $ = function (id) {
        return document.getElementById(id);
    };

    var supabaseClient = null;
    var user = null;

    /* ---------- TOAST ---------- */

    function showToast(message) {
        var t = $('toast');

        if (!t) return;

        t.textContent = message;
        t.classList.add('show');

        clearTimeout(showToast.timer);

        showToast.timer = setTimeout(function () {
            t.classList.remove('show');
        }, 2200);
    }

    /* ---------- USER INFORMATION ---------- */

    function getFullName() {
        if (!user) return 'User';

        var metadata = user.user_metadata || {};

        return metadata.full_name ||
            metadata.name ||
            'User';
    }

    function renderUser() {
        if (!user) return;

        var fullName = getFullName();

        if ($('heroName')) {
            $('heroName').textContent = fullName;
        }

        if ($('accName')) {
            $('accName').textContent = fullName;
        }

        if ($('accEmail')) {
            $('accEmail').textContent = user.email || '';
        }

        if (window.setUserName) {
            window.setUserName(fullName);
        }
    }

        /* ---------- PROFILE PICTURE ---------- */

    var profilePicture = $('profilePicture');
    var defaultProfileIcon = $('defaultProfileIcon');
    var changePictureBtn = $('changePictureBtn');
    var profilePictureInput = $('profilePictureInput');

    function getPictureKey() {
        if (!user) return null;

        return 'fitcheck_profile_picture_' + user.id;
    }

    function getGooglePicture() {
        if (!user) return '';

        var metadata = user.user_metadata || {};

        return metadata.avatar_url ||
            metadata.picture ||
            metadata.photo_url ||
            metadata.profile_image ||
            metadata.profile_picture ||
            '';
    }

    function showProfilePicture(src) {
        if (!profilePicture) return;

        if (!src) {
            profilePicture.hidden = true;
            profilePicture.removeAttribute('src');

            if (defaultProfileIcon) {
                defaultProfileIcon.hidden = false;
            }

            return;
        }

        profilePicture.onload = function () {
            profilePicture.hidden = false;

            if (defaultProfileIcon) {
                defaultProfileIcon.hidden = true;
            }
        };

        profilePicture.onerror = function () {
            profilePicture.hidden = true;
            profilePicture.removeAttribute('src');

            if (defaultProfileIcon) {
                defaultProfileIcon.hidden = false;
            }
        };

        profilePicture.src = src;
    }

    async function loadProfilePicture() {
        if (!user || !supabaseClient) return;

        var metadata = user.user_metadata || {};
        var picture = '';

        // First, try loading the picture from Supabase Storage.
        if (metadata.profile_picture_path) {
            var result = await supabaseClient.storage
                .from('profile-pictures')
                .createSignedUrl(metadata.profile_picture_path, 3600);

            if (!result.error && result.data) {
                picture = result.data.signedUrl;
            } else {
                console.error(
                    'Unable to load profile picture from Storage:',
                    result.error
                );
            }
        }

        // Fall back to the old browser-saved picture if necessary.
        if (!picture) {
            try {
                picture = localStorage.getItem(getPictureKey()) || '';
            } catch (error) {
                console.error('Unable to read saved profile picture:', error);
            }
        }

        // Last fallback: Google profile picture.
        if (!picture) {
            picture = getGooglePicture();
        }

        showProfilePicture(picture);

        if (window.setUserAvatar) {
            window.setUserAvatar(picture);
        }
    }

    /* ---------- RESIZE PROFILE PICTURE ---------- */

    function prepareProfilePicture(file) {
        return new Promise(function (resolve, reject) {
            var reader = new FileReader();

            reader.onload = function (event) {
                var image = new Image();

                image.onload = function () {
                    var maxSize = 512;
                    var scale = Math.min(
                        1,
                        maxSize / Math.max(image.width, image.height)
                    );

                    var canvas = document.createElement('canvas');

                    canvas.width = Math.round(image.width * scale);
                    canvas.height = Math.round(image.height * scale);

                    var context = canvas.getContext('2d');

                    if (!context) {
                        reject(new Error('Unable to process image.'));
                        return;
                    }

                    context.drawImage(
                        image,
                        0,
                        0,
                        canvas.width,
                        canvas.height
                    );

                    resolve(canvas.toDataURL('image/jpeg', 0.82));
                };

                image.onerror = function () {
                    reject(new Error('Unable to process selected image.'));
                };

                image.src = event.target.result;
            };

            reader.onerror = function () {
                reject(new Error('Unable to read selected image.'));
            };

            reader.readAsDataURL(file);
        });
    }

        if (changePictureBtn && profilePictureInput) {

        changePictureBtn.addEventListener('click', function () {
            profilePictureInput.click();
        });

        profilePictureInput.addEventListener('change', async function () {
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

            if (!user) {
                alert('Please log in before changing your profile picture.');
                this.value = '';
                return;
            }

            changePictureBtn.disabled = true;

            try {
                // Resize and compress the selected picture.
                var pictureData = await prepareProfilePicture(file);

                // Convert the compressed picture into a file Blob.
                var pictureBlob = await fetch(pictureData).then(function (response) {
                    return response.blob();
                });

                // Save the picture under this user's own folder.
                var picturePath = user.id + '/profile.jpg';

                var uploadResult = await supabaseClient.storage
                    .from('profile-pictures')
                    .upload(picturePath, pictureBlob, {
                        contentType: 'image/jpeg',
                        upsert: true
                    });

                if (uploadResult.error) {
                    throw uploadResult.error;
                }

                // Save the Storage path in the user's Supabase metadata.
                var updateResult = await supabaseClient.auth.updateUser({
                    data: {
                        profile_picture_path: picturePath
                    }
                });

                if (updateResult.error) {
                    throw updateResult.error;
                }

                user = updateResult.data.user;

                // Generate a temporary URL to display the private picture.
                var signedResult = await supabaseClient.storage
                    .from('profile-pictures')
                    .createSignedUrl(picturePath, 3600);

                if (signedResult.error) {
                    throw signedResult.error;
                }

                var signedUrl = signedResult.data.signedUrl;

                // Display the newly uploaded picture.
                showProfilePicture(signedUrl);

                if (window.setUserAvatar) {
                    window.setUserAvatar(signedUrl);
                }

                // Keep a local fallback for this browser.
                try {
                    localStorage.setItem(getPictureKey(), pictureData);
                } catch (error) {
                    console.warn('Unable to save local picture fallback:', error);
                }

                showToast('Profile picture updated successfully.');

            } catch (error) {
                console.error('Profile picture upload error:', error);

                showToast(
                    'Unable to upload picture. Please try again.'
                );

            } finally {
                changePictureBtn.disabled = false;
                profilePictureInput.value = '';
            }
        });
    }

    /* ---------- ACTIVITY STATISTICS ---------- */

    async function renderStats() {
        if (!user || !supabaseClient) return;

        var totalEl = $('sTotal');
        var femaleEl = $('sFemale');
        var maleEl = $('sMale');
        var unisexEl = $('sUnisex');

        if (totalEl) totalEl.textContent = '...';
        if (femaleEl) femaleEl.textContent = '...';
        if (maleEl) maleEl.textContent = '...';
        if (unisexEl) unisexEl.textContent = '...';

        var result = await supabaseClient
            .from('scans')
            .select('gender')
            .eq('user_id', user.id);

        var data = result.data;
        var error = result.error;

        if (error) {
            console.error('Unable to load scan statistics:', error);

            showToast('Unable to load Fit Check activity.');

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
            var gender = String(scan.gender || '')
                .trim()
                .toLowerCase();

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

    /* ---------- EDIT PROFILE INFORMATION ---------- */

    var nameDlg = $('nameDlg');
    var editInfoBtn = $('editInfoBtn');
    var nameForm = $('nameForm');

    function openNameDialog() {
        if (!user || !nameDlg) return;

        $('nameInput').value = getFullName();

        $('nameErr').textContent = '';

        nameDlg.showModal();
    }

    if (editInfoBtn) {
        editInfoBtn.addEventListener('click', openNameDialog);
    }

    if (nameDlg) {
        nameDlg.querySelectorAll('[data-close]').forEach(function (button) {
            button.addEventListener('click', function () {
                nameDlg.close();
            });
        });

        nameDlg.addEventListener('click', function (event) {
            if (event.target === nameDlg) {
                nameDlg.close();
            }
        });
    }

    if (nameForm) {
        nameForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            var input = $('nameInput');
            var errorMessage = $('nameErr');

            var newName = input.value.trim();

            if (newName.length < 2) {
                errorMessage.textContent =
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

            var result = await supabaseClient.auth.updateUser({
                data: {
                    full_name: newName
                }
            });

            if (submitButton) {
                submitButton.disabled = false;
            }

            if (result.error) {
                console.error('Profile update error:', result.error);

                errorMessage.textContent =
                    'Unable to update your profile. Please try again.';

                return;
            }

            user = result.data.user;

            renderUser();

            nameDlg.close();

            showToast('Profile updated successfully.');
        });
    }

    /* ---------- GET LOGGED-IN USER ---------- */

    async function loadUser() {
        try {
            supabaseClient = await window.getFitCheckSupabaseClient();

            var result = await supabaseClient.auth.getUser();

            if (result.error || !result.data.user) {
                console.error(
                    'Unable to retrieve user:',
                    result.error
                );

                window.location.href = 'login.html';

                return false;
            }

            user = result.data.user;

            renderUser();

            loadProfilePicture();

            return true;

        } catch (error) {
            console.error('Supabase connection error:', error);

            showToast('Unable to connect to your account.');

            return false;
        }
    }

    /* ---------- INITIALIZE PROFILE ---------- */

    async function initializeProfile() {
        var loggedIn = await loadUser();

        if (!loggedIn) return;

        await renderStats();
    }

    initializeProfile();

})();