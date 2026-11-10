
"use strict";

(function () {
    const PER_PAGE = 5;

    let all = [];
    let state = {
        filter: "all",
        date: "",
        page: 1
    };

    const $ = id => document.getElementById(id);

    const listEl = $("list");
    const pagesEl = $("pages");
    const countEl = $("count");

    function esc(value) {
        return String(value ?? "").replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]);
    }

    function pad(n) {
        return String(n).padStart(3, "0");
    }

    function fmt(iso) {
        const d = new Date(iso);

        if (isNaN(d)) return "";

        return d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
        }) + " • " + d.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit"
        });
    }

    function sameDay(iso, ymd) {
        return new Date(iso).toLocaleDateString("en-CA") === ymd;
    }

    // Load the current user's scans from Supabase
    async function loadScans() {
        try {
            const supabase = window.supabaseClient;

            const { data: userData, error: userError } =
                await supabase.auth.getUser();

            if (userError) throw userError;

            if (!userData.user) {
                window.location.href = "logIn.html";
                return;
            }

            const { data, error } = await supabase
                .from("scans")
                .select("*")
                .eq("user_id", userData.user.id)
                .order("created_at", { ascending: false });

            if (error) throw error;

            // Get private image URLs for each scan
            all = await Promise.all((data || []).map(async scan => {
                let imageUrl = "";

                if (scan.image_path) {
                    const { data: imageData, error: imageError } =
                        await supabase.storage
                            .from("scan-images")
                            .createSignedUrl(scan.image_path, 3600);

                    if (imageError) {
                        console.error("Image loading error:", imageError);
                    } else {
                        imageUrl = imageData.signedUrl;
                    }
                }

                return {
                    id: scan.id,
                    name: scan.name,
                    gender: scan.gender,
                    category: scan.category || "Unclassified",
                    conf: scan.confidence ?? 0,
                    date: scan.created_at,
                    img: imageUrl
                };
            }));

            renderCounts();
            render();

        } catch (error) {
            console.error("History loading error:", error);

            listEl.innerHTML =
                '<div class="empty">Unable to load your scan history. Please refresh the page.</div>';

            countEl.textContent = "Unable to load scans";
        }
    }

    function filtered() {
        return all.filter(x => {
            const matchesGender =
                state.filter === "all" ||
                x.gender === state.filter;

            const matchesDate =
                !state.date || sameDay(x.date, state.date);

            return matchesGender && matchesDate;
        });
    }

    // Icons
    const CHECK = '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/></svg>';

    const CLOCK = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

    const ARROW = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';

    function renderCounts() {
        $("cAll").textContent = all.length;

        $("cFemale").textContent =
            all.filter(x => x.gender === "Female").length;

        $("cMale").textContent =
            all.filter(x => x.gender === "Male").length;
    }

    function renderList(rows) {
        if (!rows.length) {
            listEl.innerHTML =
                '<div class="empty">No scans match these filters. Clear the filters or ' +
                '<a href="upload.html">upload a new clothing image</a>.</div>';

            return;
        }

        listEl.innerHTML = rows.map(x => {
            return `
                <a class="item" href="result.html?id=${encodeURIComponent(x.id)}">
                    <div class="thumb">
                        ${x.img
                            ? `<img src="${esc(x.img)}" alt="${esc(x.name)}" loading="lazy">`
                            : ""}
                        <span class="no">#${pad(x.id)}</span>
                    </div>

                    <div class="info">
                        <span class="tag gender">${esc(x.gender)}</span>
                        <span class="tag cat">${esc(x.category)}</span>
                        <span class="tag conf">${CHECK}${esc(x.conf)}% Conf</span>

                        <h3>${esc(x.name)}</h3>

                        <span class="when">${CLOCK}${esc(fmt(x.date))}</span>
                    </div>

                    <span class="go" aria-hidden="true">${ARROW}</span>
                </a>
            `;
        }).join("");
    }

    function renderPager(total, pages) {
        const from = total
            ? (state.page - 1) * PER_PAGE + 1
            : 0;

        const to = Math.min(state.page * PER_PAGE, total);

        countEl.textContent =
            `Showing ${from} - ${to} of ${total} indexed clothes scans`;

        let html = `
            <button class="pg" data-p="${state.page - 1}"
                ${state.page <= 1 ? "disabled" : ""}>
                ‹ Previous
            </button>
        `;

        for (let i = 1; i <= pages; i++) {
            html += `
                <button class="pg ${i === state.page ? "active" : ""}"
                    data-p="${i}"
                    ${i === state.page ? 'aria-current="page"' : ""}>
                    ${i}
                </button>
            `;
        }

        html += `
            <button class="pg" data-p="${state.page + 1}"
                ${state.page >= pages ? "disabled" : ""}>
                Next ›
            </button>
        `;

        pagesEl.innerHTML = html;
    }

    function render() {
        const rows = filtered();

        const pages = Math.max(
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

    // Gender filters
    $("chips").addEventListener("click", e => {
        const button = e.target.closest(".chip");

        if (!button) return;

        document.querySelectorAll(".chip").forEach(chip => {
            const active = chip === button;

            chip.classList.toggle("active", active);
            chip.setAttribute("aria-selected", String(active));
        });

        state.filter = button.dataset.filter;
        state.page = 1;

        render();
    });

    // Pagination
    pagesEl.addEventListener("click", e => {
        const button = e.target.closest(".pg");

        if (!button || button.disabled) return;

        state.page = Number(button.dataset.p);

        render();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });

    // Date filter
    const dateBtn = $("dateBtn");
    const datePop = $("datePop");

    dateBtn.addEventListener("click", () => {
        datePop.hidden = !datePop.hidden;

        dateBtn.setAttribute(
            "aria-expanded",
            String(!datePop.hidden)
        );
    });

    $("dateInput").addEventListener("change", e => {
        state.date = e.target.value;
        state.page = 1;
        render();
    });

    $("dateClear").addEventListener("click", () => {
        $("dateInput").value = "";
        state.date = "";
        state.page = 1;
        render();
    });

    document.addEventListener("click", e => {
        if (!datePop.hidden && !e.target.closest(".date-wrap")) {
            datePop.hidden = true;
            dateBtn.setAttribute("aria-expanded", "false");
        }
    });

    // Hide broken thumbnails
    listEl.addEventListener("error", e => {
        if (e.target.tagName === "IMG") {
            e.target.style.visibility = "hidden";
        }
    }, true);

    // Start
    loadScans();

})();