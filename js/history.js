
(function () {
    'use strict';

    var PER_PAGE = 5;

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

    var currentUser = null;

    /* ---------- DATA ---------- */

    var all = [];

    var state = {
        filter: 'all',
        date: '',
        page: 1
    };

    /* ---------- HELPERS ---------- */

    var $ = function (id) {
        return document.getElementById(id);
    };

    var listEl = $('list');
    var pagesEl = $('pages');
    var countEl = $('count');

    function esc(s) {
        return String(s || '').replace(/[&<>"']/g, function (c) {
            return {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;'
            }[c];
        });
    }

    function pad(n) {
        return ('000' + n).slice(-3);
    }

    function fmt(iso) {
        var d = new Date(iso);

        if (isNaN(d.getTime())) return '';

        var date = d.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        var time = d.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit'
        });

        return date + ' \u2022 ' + time;
    }

    function sameDay(iso, ymd) {
        if (!iso) return false;

        var d = new Date(iso);

        if (isNaN(d.getTime())) return false;

        var localDate =
            d.getFullYear() + '-' +
            String(d.getMonth() + 1).padStart(2, '0') + '-' +
            String(d.getDate()).padStart(2, '0');

        return localDate === ymd;
    }

    function filtered() {
        return all.filter(function (x) {
            return (
                (state.filter === 'all' ||
                    x.gender.toLowerCase() === state.filter.toLowerCase()) &&
                (!state.date || sameDay(x.date, state.date))
            );
        });
    }

    /* ---------- GET LOGGED-IN USER ---------- */

    async function loadUser() {
        var { data, error } = await supabaseClient.auth.getUser();

        if (error || !data.user) {
            console.error("Unable to retrieve user:", error);

            window.location.href = 'login.html';

            return false;
        }

        currentUser = data.user;

        return true;
    }

    /* ---------- LOAD USER'S SCANS ---------- */

    async function loadFromSupabase() {

        var { data, error } = await supabaseClient
            .from('scans')
            .select(
                'id, user_id, name, gender, category, confidence, file_name, image_path, created_at'
            )
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false });

        if (error) {
            throw error;
        }

        var records = data || [];

        if (!records.length) {
            return [];
        }

        // Get image paths
        var imagePaths = records
            .map(function (record) {
                return record.image_path;
            })
            .filter(Boolean);

        var imageMap = {};

        // Generate temporary image URLs
        if (imagePaths.length) {

            var imageResult = await supabaseClient.storage
                .from('scan-images')
                .createSignedUrls(imagePaths, 3600);

            if (imageResult.error) {
                console.error(
                    'Unable to generate image URLs:',
                    imageResult.error
                );
            } else {

                (imageResult.data || []).forEach(function (image) {

                    if (image.path && image.signedUrl) {
                        imageMap[image.path] = image.signedUrl;
                    }

                });
            }
        }

        // Convert records into the format used by the page
        return records.map(function (record) {

            return {
                id: record.id,
                gender: record.gender || '',
                category: record.category || '',
                conf: Number(record.confidence) || 0,
                name: record.name || 'Clothing Item',
                date: record.created_at,
                file: record.file_name || '',
                img: imageMap[record.image_path] || ''
            };

        });
    }

    /* ---------- ICONS ---------- */

    var CHECK =
        '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/></svg>';

    var CLOCK =
        '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

    var ARROW =
        '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';

    /* ---------- RENDER COUNTS ---------- */

    function renderCounts() {
        var female = all.filter(function (x) {
            return x.gender.toLowerCase() === 'female';
        }).length;

        var male = all.filter(function (x) {
            return x.gender.toLowerCase() === 'male';
        }).length;

        if ($('cAll')) $('cAll').textContent = all.length;
        if ($('cFemale')) $('cFemale').textContent = female;
        if ($('cMale')) $('cMale').textContent = male;
    }

    /* ---------- RENDER LIST ---------- */

    function renderList(rows) {

        if (!rows.length) {

            listEl.innerHTML =
                '<div class="empty">No scans match these filters. ' +
                'Clear the filters or ' +
                '<a href="upload.html">upload a new clothing image</a>.</div>';

            return;
        }

        listEl.innerHTML = rows.map(function (x) {

            return (
                '<a class="item" href="result.html?id=' +
                encodeURIComponent(x.id) + '">' +

                    '<div class="thumb">' +

                        (x.img
                            ? '<img src="' + esc(x.img) +
                              '" alt="' + esc(x.name) +
                              '" loading="lazy">'
                            : '') +

                        '<span class="no">#' +
                        pad(x.id) + '</span>' +

                    '</div>' +

                    '<div class="info">' +

                        '<span class="tag gender">' +
                        esc(x.gender) + '</span>' +

                        '<span class="tag cat">' +
                        esc(x.category) + '</span>' +

                        '<span class="tag conf">' +
                        CHECK + x.conf + '% Conf</span>' +

                        '<h3>' + esc(x.name) + '</h3>' +

                        '<span class="when">' +
                        CLOCK + fmt(x.date) + '</span>' +

                    '</div>' +

                    '<span class="go" aria-hidden="true">' +
                    ARROW +
                    '</span>' +

                '</a>'
            );

        }).join('');
    }

    /* ---------- PAGINATION ---------- */

    function renderPager(total, pages) {

        var from = total
            ? (state.page - 1) * PER_PAGE + 1
            : 0;

        var to = Math.min(state.page * PER_PAGE, total);

        if (countEl) {
            countEl.textContent =
                'Showing ' + from + ' - ' + to +
                ' of ' + total + ' indexed clothes scans';
        }

        var h =
            '<button class="pg" data-p="' +
            (state.page - 1) + '"' +
            (state.page <= 1 ? ' disabled' : '') +
            '>‹ Previous</button>';

        for (var i = 1; i <= pages; i++) {

            h +=
                '<button class="pg' +
                (i === state.page ? ' active' : '') +
                '" data-p="' + i + '"' +
                (i === state.page ? ' aria-current="page"' : '') +
                '>' + i + '</button>';
        }

        h +=
            '<button class="pg" data-p="' +
            (state.page + 1) + '"' +
            (state.page >= pages ? ' disabled' : '') +
            '>Next ›</button>';

        pagesEl.innerHTML = h;
    }

    /* ---------- MAIN RENDER ---------- */

    function render() {

        var rows = filtered();

        var pages = Math.max(
            1,
            Math.ceil(rows.length / PER_PAGE)
        );

        if (state.page > pages) {
            state.page = pages;
        }

        renderList(
            rows.slice(
                (state.page - 1) * PER_PAGE,
                state.page * PER_PAGE
            )
        );

        renderPager(rows.length, pages);
    }

    /* ---------- GENDER FILTERS ---------- */

    if ($('chips')) {

        $('chips').addEventListener('click', function (e) {

            var b = e.target.closest('.chip');

            if (!b) return;

            document.querySelectorAll('.chip').forEach(function (c) {

                var on = c === b;

                c.classList.toggle('active', on);

                c.setAttribute('aria-selected', String(on));
            });

            state.filter = b.dataset.filter;
            state.page = 1;

            render();
        });
    }

    /* ---------- PAGINATION EVENTS ---------- */

    if (pagesEl) {

        pagesEl.addEventListener('click', function (e) {

            var b = e.target.closest('.pg');

            if (!b || b.disabled) return;

            state.page = Number(b.dataset.p);

            render();

            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    /* ---------- DATE FILTER ---------- */

    var dateBtn = $('dateBtn');
    var datePop = $('datePop');

    if (dateBtn && datePop) {

        dateBtn.addEventListener('click', function () {

            datePop.hidden = !datePop.hidden;

            dateBtn.setAttribute(
                'aria-expanded',
                String(!datePop.hidden)
            );
        });
    }

    if ($('dateInput')) {

        $('dateInput').addEventListener('change', function (e) {

            state.date = e.target.value;
            state.page = 1;

            render();
        });
    }

    if ($('dateClear')) {

        $('dateClear').addEventListener('click', function () {

            $('dateInput').value = '';

            state.date = '';
            state.page = 1;

            render();
        });
    }

    document.addEventListener('click', function (e) {

        if (
            datePop &&
            dateBtn &&
            !datePop.hidden &&
            !e.target.closest('.date-wrap')
        ) {
            datePop.hidden = true;

            dateBtn.setAttribute('aria-expanded', 'false');
        }
    });

    /* ---------- HIDE MISSING THUMBNAILS ---------- */

    if (listEl) {

        listEl.addEventListener('error', function (e) {

            if (e.target.tagName === 'IMG') {
                e.target.style.visibility = 'hidden';
            }

        }, true);
    }

    /* ---------- INITIALIZE HISTORY ---------- */

    async function init() {

        if (!listEl || !pagesEl) {
            console.error("History page elements were not found.");
            return;
        }

        listEl.innerHTML =
            '<div class="empty">Loading your scan history...</div>';

        try {

            var loggedIn = await loadUser();

            if (!loggedIn) return;

            all = await loadFromSupabase();

            renderCounts();

            render();

        } catch (error) {

            console.error('Failed to load scan history:', error);

            listEl.innerHTML =
                '<div class="empty">Unable to load your scan history. ' +
                'Please refresh the page or try again later.</div>';

            renderCounts();

            renderPager(0, 1);
        }
    }

    init();

})();