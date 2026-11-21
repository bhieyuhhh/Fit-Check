
"use strict";

(async function () {
    const $ = id => document.getElementById(id);

    function read(store, key) {
        try {
            return JSON.parse(store.getItem(key) || "null");
        } catch {
            return null;
        }
    }

    function showError(message) {
        document.body.innerHTML = `
            <p style="text-align:center;padding:50px;">
                ${message}
                <br><br>
                <a href="history.html">Back to History</a>
            </p>
        `;
    }

    let scan;
    let imageUrl = "";

    try {
        const scanId = new URLSearchParams(location.search).get("id");
        const localPreview =
            ["localhost", "127.0.0.1"].includes(location.hostname) &&
            !scanId;
        let userId = null;

        if (!localPreview) {
            const supabase = window.supabaseClient;
            const { data: userData, error: userError } =
                await supabase.auth.getUser();

            if (userError) throw userError;

            const user = userData.user;

            if (!user) {
                window.location.href = "login.html";
                return;
            }

            userId = user.id;
        }

        // Check whether this is an older History scan
        if (scanId) {
            const supabase = window.supabaseClient;

            // Retrieve the selected scan belonging to this user
            const { data, error } = await supabase
                .from("scans")
                .select("*")
                .eq("id", scanId)
                .eq("user_id", userId)
                .single();

            if (error) throw error;

            scan = {
                type: data.name,
                gender: data.gender,
                confidence: data.confidence,
                file: data.file_name
            };

            // Retrieve the private image
            const { data: imageData, error: imageError } =
                await supabase.storage
                    .from("scan-images")
                    .createSignedUrl(data.image_path, 3600);

            if (imageError) throw imageError;

            imageUrl = imageData.signedUrl;

        } else {

            // Display the latest classification result
            scan = read(sessionStorage, "fitcheck.result");

            if (!scan) {
                showError(
                    "No classification result found. Please upload an image again."
                );
                return;
            }

            imageUrl = sessionStorage.getItem("fitcheck.image") || "";
            scan.file = sessionStorage.getItem("fitcheck.name") || "Uploaded image";
        }

    } catch (error) {
        console.error("Result loading error:", error);

        showError(
            "Unable to load this scan. It may not exist or you may not have permission to view it."
        );

        return;
    }

    // Display image
    const img = $("resImg");

    if (imageUrl) {
        img.src = imageUrl;
    }

    img.alt = (scan.type || "Clothing") + " clothing image";

    img.addEventListener("error", function () {
        img.style.visibility = "hidden";
    });

    // Display scan information
    $("fileName").textContent = scan.file || "Uploaded image";

    $("resName").textContent = scan.type || "Unknown";

    $("resGender").textContent = scan.gender || "Unclassified";

    document.title = "Fit Check – " + (scan.type || "Result");

    // Display confidence if the page has a confidence element
    const confidenceEl = $("resConfidence");

    if (confidenceEl && scan.confidence != null) {
        confidenceEl.textContent = scan.confidence + "%";
    }

    // Full image viewer
    const viewer = $("viewer");

    if (viewer) {
        $("expandBtn").addEventListener("click", function () {
            $("viewerImg").src = img.src;

            if (viewer.showModal) {
                viewer.showModal();
            }
        });

        $("closeBtn").addEventListener("click", function () {
            viewer.close();
        });

        viewer.addEventListener("click", function (e) {
            if (e.target === viewer) {
                viewer.close();
            }
        });
    }

})();