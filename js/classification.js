
"use strict";

// Step 2 – Classification Process + Supabase Saving
(() => {
    const src = fcLoad("fitcheck.image");
    const localPreview = ["localhost", "127.0.0.1"].includes(
        window.location.hostname
    );

    if (!src) {
        window.location.href = "upload.html";
        return;
    }

    const procImage = $("procImg");
    const procContainer = procImage.parentElement;

    function fitProcessImage() {
        if (!procImage.naturalWidth) return;

        const styles = window.getComputedStyle(procContainer.parentElement);
        const horizontalPadding =
            parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
        const maxWidth = Math.min(
            300,
            Math.max(120, procContainer.parentElement.clientWidth - horizontalPadding)
        );
        const maxHeight = Math.max(
            180,
            Math.min(420, window.innerHeight * 0.52)
        );
        const scale = Math.min(
            maxWidth / procImage.naturalWidth,
            maxHeight / procImage.naturalHeight
        );

        procContainer.style.width =
            Math.round(procImage.naturalWidth * scale) + "px";
        procContainer.style.height =
            Math.round(procImage.naturalHeight * scale) + "px";
    }

    procImage.onload = fitProcessImage;
    procImage.src = src;
    if (procImage.complete) fitProcessImage();
    window.addEventListener("resize", fitProcessImage);

    const t0 = Date.now();
    let pct = 0;
    let finished = false;
    let timer;
    let cancelled = false;

    async function saveScan(result) {
        const supabase = window.supabaseClient;

        if (!supabase) {
            throw new Error("Supabase connection is unavailable.");
        }

        // 1. Get the currently logged-in user
        const { data: userData, error: userError } =
            await supabase.auth.getUser();

        if (userError) throw userError;

        const user = userData.user;

        if (!user) {
            throw new Error("Please log in before saving your scan.");
        }

        // 2. Convert the uploaded image into a file
        const imageResponse = await fetch(src);
        const imageBlob = await imageResponse.blob();

        // 3. Create a private Storage path under the user's UUID
        const originalName =
            fcLoad("fitcheck.name") || "clothing-image.jpg";

        const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");

        const filePath =
            user.id + "/" + Date.now() + "-" + safeName;

        // 4. Upload the image to the existing scan-images bucket
        const { error: uploadError } = await supabase.storage
            .from("scan-images")
            .upload(filePath, imageBlob, {
                contentType: imageBlob.type || "image/jpeg",
                upsert: false
            });

        if (uploadError) throw uploadError;

        // 5. Save the AI prediction and image path in public.scans
        const { data: scanData, error: insertError } = await supabase
            .from("scans")
            .insert({
                user_id: user.id,
                name: result.type,
                gender: result.gender,
                category: result.type,
                confidence: Math.round(result.confidence),
                file_name: originalName,
                image_path: filePath,
                created_at: new Date().toISOString()
            })
            .select()
            .single();

        // Remove the uploaded image if saving the database record fails
        if (insertError) {
            await supabase.storage
                .from("scan-images")
                .remove([filePath]);

            throw insertError;
        }

        console.log("Scan saved successfully:", scanData);

        // Keep the saved scan ID for future use
        fcSave("fitcheck.scanId", String(scanData.id));

        return scanData;
    }

    async function processScan() {
        try {
            const { data: sessionData, error: sessionError } =
                await window.supabaseClient.auth.getSession();

            if (sessionError) throw sessionError;

            const user = sessionData.session
                ? await window.getFitCheckUserForRole("user")
                : null;

            if (sessionData.session && !user) return;

            if (!sessionData.session && !localPreview) {
                window.location.replace("login.html");
                return;
            }

            // 1. Run the browser-based TensorFlow.js model
            const result = await window.classifyImage(src);

            if (!["Female", "Male", "Unisex"].includes(result.gender)) {
                throw new Error(
                    "The audience model did not return Female, Male, or Unisex."
                );
            }

            console.log("FULL AI RESULT:", result);
            console.log("CLOTHING TYPE:", result.type);
            console.log("CLOTHING GENDER:", result.gender);
            console.log("CONFIDENCE:", result.confidence);

            if (cancelled) return;

            // 2. Save the AI result locally
            fcSave("fitcheck.result", JSON.stringify(result));

            // 3. Save scans to Supabase outside local preview
            if (user) {
                await saveScan(result);
            }

            if (cancelled) return;

            // 4. Complete the progress bar
            finished = true;

        } catch (error) {
            console.error("FIT CHECK scan error:", error);

            clearInterval(timer);

            alert(
                "Unable to complete or save your scan.\n\n" +
                error.message +
                "\n\nPlease try again."
            );

            if (!cancelled) {
                window.location.href = "upload.html";
            }
        }
    }

    // Progress bar
    timer = setInterval(() => {
        const target = finished
            ? 100
            : Math.min(92, (Date.now() - t0) / 2000 * 92);

        pct = Math.min(
            target,
            pct + Math.max(0.4, (target - pct) * 0.12)
        );

        const p = Math.round(pct);

        $("barFill").style.width = pct + "%";
        $("pct").textContent = p + "%";
        $("bar").setAttribute("aria-valuenow", p);

        if (finished && pct >= 100) {
            clearInterval(timer);
            setTimeout(() => {
                if (!cancelled) {
                    window.location.href = "result.html";
                }
            }, 350);
        }
    }, 30);

    // Start classification and saving
    processScan();

    // Cancel button
    $("cancelBtn").onclick = () => {
        cancelled = true;
        clearInterval(timer);
        window.location.href = "upload.html";
    };
})();