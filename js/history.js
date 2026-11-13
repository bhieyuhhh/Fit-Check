
"use strict";

(function () {
    const PER_PAGE = 5;

    let all = [];
    let currentUserId = null;
    let supabaseClient = null;
    let deleting = false;

    let state = {
        filter: "all",
        date: "",
        page: 1
    };

    const $ = id => document.getElementById(id);

    const listEl = $("list");
    const pagesEl = $("pages");
    const countEl = $("count");
    const deleteAllBtn = $("deleteAllBtn");
    const detailModal = document.createElement("div");
    detailModal.className = "scan-modal";
    detailModal.hidden = true;
    document.body.appendChild(detailModal);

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
            const supabase = supabaseClient ||
                window.supabaseClient ||
                await window.getFitCheckSupabaseClient();

            supabaseClient = supabase;

            const { data: userData, error: userError } =
                await supabase.auth.getUser();

            if (userError) throw userError;

            if (!userData.user) {
                window.location.href = "logIn.html";
                return;
            }

            currentUserId = userData.user.id;

            const { data, error } = await supabase
                .from("scans")
                .select("*")
                .eq("user_id", currentUserId)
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
                gender: scan.gender || "Unclassified",
                category: scan.category || "Unclassified",
                conf: scan.confidence ?? 0,
                date: scan.created_at,
                img: imageUrl,
                imagePath: scan.image_path,
                fileName: scan.file_name || "—"
            };
            }));

            renderCounts();
            render();

            deleteAllBtn.disabled = all.length === 0;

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
    const CHECK =
        '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 3 3 5-6"/></svg>';

    const CLOCK =
        '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

    const ARROW =
        '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';

    function renderCounts() {
        $("cAll").textContent = all.length;

        $("cFemale").textContent =
            all.filter(x => x.gender === "Female").length;

        $("cMale").textContent =
            all.filter(x => x.gender === "Male").length;
    }

    // Display history records
    function renderList(rows) {
        if (!rows.length) {
            listEl.innerHTML =
                '<div class="empty">No scans match these filters. Clear the filters or ' +
                '<a href="upload.html">upload a new clothing image</a>.</div>';

            return;
        }

        listEl.innerHTML = rows.map(x => {
            return `
                <div class="history-entry">

                    <a class="item"
                       href="result.html?id=${encodeURIComponent(x.id)}">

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

                        <span
                            class="go"
                            role="button"
                            tabindex="0"
                            data-details-id="${esc(x.id)}"
                            aria-label="View scan details">
                            ${ARROW}
                        </span>

                    </a>

                    <button
                        type="button"
                        class="delete-scan-btn"
                        data-delete-id="${esc(x.id)}"
                        ${deleting ? "disabled" : ""}>
                        Delete
                    </button>

                </div>
            `;
        }).join("");
    }

    // Open scan details
function openScanDetails(scan) {
    detailModal.innerHTML = `
        <div class="scan-modal-content">

            <button type="button" class="modal-close"
                aria-label="Close">&times;</button>

            <h2>Scan Details</h2>

            ${scan.img
                ? `<img class="modal-scan-image"
                        src="${esc(scan.img)}"
                        alt="${esc(scan.name)}">`
                : '<div class="modal-no-image">No image available</div>'}

            <div class="modal-info">
                <p><strong>Scan ID:</strong> #${pad(scan.id)}</p>
                <p><strong>Clothing Name:</strong> ${esc(scan.name)}</p>
                <p><strong>Gender:</strong> ${esc(scan.gender)}</p>
                <p><strong>Category:</strong> ${esc(scan.category)}</p>
                <p><strong>Confidence:</strong> ${esc(scan.conf)}%</p>
                <p><strong>Date Scanned:</strong> ${esc(fmt(scan.date))}</p>
                <p><strong>Filename:</strong> ${esc(scan.fileName)}</p>
            </div>

            <button type="button"
                class="modal-delete-btn"
                data-delete-id="${esc(scan.id)}"
                aria-label="Delete this scan"
                title="Delete scan">
                <svg xmlns="http://www.w3.org/2000/svg"
                     width="19" height="19"
                     viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="2"
                     stroke-linecap="round"
                     stroke-linejoin="round">
                    <path d="M3 6h18"/>
                    <path d="M8 6V4h8v2"/>
                    <path d="m19 6-1 14H6L5 6"/>
                    <path d="M10 11v5"/>
                    <path d="M14 11v5"/>
                </svg>
                Delete Scan
            </button>

        </div>
    `;

    detailModal.hidden = false;
}

function closeScanDetails() {
    detailModal.hidden = true;
}

    // Pagination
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

    // Delete one scanned clothing record
    async function deleteScan(id) {
        if (deleting) return;

        const scan = all.find(x => String(x.id) === String(id));

        if (!scan) return;

        const confirmed = confirm(
            "Are you sure you want to delete this scanned clothing record?"
        );

        if (!confirmed) return;

        deleting = true;
        listEl.querySelectorAll(".delete-scan-btn").forEach(button => {
            button.disabled = true;
        });

        try {
            // Delete the database record belonging to this user
            const { data, error } = await supabaseClient
                .from("scans")
                .delete()
                .eq("id", id)
                .eq("user_id", currentUserId)
                .select("id");

            if (error) throw error;

            if (!data || data.length === 0) {
                throw new Error("The scan could not be deleted. Check your Supabase permissions.");
            }

            // Remove the associated image from private Storage
            if (scan.imagePath) {
                const { error: imageError } = await supabaseClient
                    .storage
                    .from("scan-images")
                    .remove([scan.imagePath]);

                if (imageError) {
                    console.error("Image cleanup error:", imageError);
                    alert("The history record was deleted, but its stored image could not be removed. Please check Storage permissions.");
                }
            }

            all = all.filter(x => String(x.id) !== String(id));
            
            closeScanDetails();
            renderCounts();
            render();

            deleteAllBtn.disabled = all.length === 0;

        } catch (error) {
            console.error("Delete scan error:", error);
            alert("Unable to delete this scan. " + error.message);

        } finally {
            deleting = false;
            render();
        }
    }

    // Delete all scans belonging to the current user
    async function deleteAllScans() {
        if (deleting) return;

        if (!all.length) {
            alert("You don't have any scan history to delete.");
            return;
        }

        const confirmed = confirm(
            "Are you sure you want to delete ALL your scan history? This action cannot be undone."
        );

        if (!confirmed) return;

        deleting = true;
        deleteAllBtn.disabled = true;

        try {
            // Delete only the current user's database records
            const { data, error } = await supabaseClient
                .from("scans")
                .delete()
                .eq("user_id", currentUserId)
                .select("id");

            if (error) throw error;

            if (!data || data.length === 0) {
                throw new Error("No records were deleted. Check your Supabase permissions.");
            }

            // Delete associated images from private Storage
            const imagePaths = all
                .map(scan => scan.imagePath)
                .filter(Boolean);

            let imageCleanupFailed = false;

            if (imagePaths.length > 0) {
                const { error: imageError } = await supabaseClient
                    .storage
                    .from("scan-images")
                    .remove(imagePaths);

                if (imageError) {
                    console.error("Storage cleanup error:", imageError);
                    imageCleanupFailed = true;
                }
            }

            all = [];
            state.page = 1;

            renderCounts();
            render();

            deleteAllBtn.disabled = true;

            if (imageCleanupFailed) {
                alert("Your history records were deleted, but some stored images could not be removed. Please check Storage permissions.");
            } else {
                alert("All your scan history has been deleted successfully.");
            }

        } catch (error) {
            console.error("Delete all scans error:", error);
            alert("Unable to delete all scans. " + error.message);

        } finally {
            deleting = false;
            deleteAllBtn.disabled = all.length === 0;
            render();
        }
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

    // Open details and handle individual deletion
listEl.addEventListener("click", e => {

    // Open scan details
    const detailsButton = e.target.closest(".go");

    if (detailsButton) {
        e.preventDefault();
        e.stopPropagation();

        const scan = all.find(
            x => String(x.id) === String(detailsButton.dataset.detailsId)
        );

        if (scan) openScanDetails(scan);
        return;
    }

    // Individual delete button
    const button = e.target.closest(".delete-scan-btn");

    if (!button) return;

    e.preventDefault();
    e.stopPropagation();

    deleteScan(button.dataset.deleteId);
});

// Keyboard support for the arrow
listEl.addEventListener("keydown", e => {
    if (
        (e.key === "Enter" || e.key === " ") &&
        e.target.classList.contains("go")
    ) {
        e.preventDefault();

        const scan = all.find(
            x => String(x.id) === String(e.target.dataset.detailsId)
        );

        if (scan) openScanDetails(scan);
    }
});

// Close details pop-up
detailModal.addEventListener("click", e => {
    if (
        e.target === detailModal ||
        e.target.closest(".modal-close")
    ) {
        closeScanDetails();
        return;
    }

    // Delete scan from inside the pop-up
    const deleteButton = e.target.closest(".modal-delete-btn");

    if (deleteButton) {
        deleteScan(deleteButton.dataset.deleteId);
    }
});

    // Delete all button
    deleteAllBtn.addEventListener("click", deleteAllScans);

    // Hide broken thumbnails
    listEl.addEventListener("error", e => {
        if (e.target.tagName === "IMG") {
            e.target.style.visibility = "hidden";
        }
    }, true);

    // Start
    loadScans();

})();