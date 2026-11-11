// Reuse the shared client initialized by common.js.
const supabaseClient = window.supabaseClient;

// HOME / DASHBOARD
(async () => {

    // HIDE DASHBOARD
    document.body.style.display = "none";

    // HANDLE GOOGLE SIGNUP ERRORS
    const hashParams = new URLSearchParams(
        window.location.hash.substring(1)
    );

    const queryParams = new URLSearchParams(
        window.location.search
    );

    const error =
        hashParams.get("error") ||
        queryParams.get("error");

    if (error) {
        window.location.replace(
            "/register.html?google_error=unregistered"
        );
        return;
    } // IMPORTANT: CLOSE THE ERROR CONDITION HERE

    // CHECK USER SESSION
    const { data: { session }, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !session) {
        window.location.replace("/login.html");
        return;
    }

    const user = session.user;
    const displayName =
        user.user_metadata?.full_name?.trim() ||
        user.user_metadata?.name?.trim() ||
        user.email?.split("@")[0] ||
        "User";
    setUserName(displayName);

    // SHOW DASHBOARD
    document.body.style.display = ""; //END BEA

    window.renderDashboard = d => {
        $('latency').textContent = 'Inference Latency: —';
        $('scanCount').textContent = d.scans;
        $('scanDelta').textContent = '+' + d.scansThisWeek + ' this week';
        $('scanMeter').style.width = Math.min(100, d.scans / d.scanGoal * 100) + '%';
        $('confValue').textContent = d.avgConf == null ? '—' : d.avgConf + '%';
        $('confMeter').style.width = (d.avgConf || 0) + '%';

        const l = d.latest;
        $('recentI').src = l ? l.image || sample : sample;
        $('scanTag').textContent = l ? 'LATEST' : 'NO SCANS';
        $('whenText').textContent = l
            ? new Date(l.created_at).toLocaleString()
            : 'No classifications yet';
        $('recentCat').textContent = l
            ? [l.name, l.category].filter(Boolean).join(' / ')
            : 'No classification yet';
        $('recentGender').textContent = l ? l.gender || 'Unisex' : '—';
        $('recentConf').textContent = l && l.confidence != null
            ? l.confidence + '% Conf.'
            : '— Conf.';
        $('topMeter').style.width = Math.min(100, Math.max(0, l && l.confidence || 0)) + '%';
        $('historyCount').textContent = 'Browse all ' + d.scans + ' indexed garments';
    };

    try {
        const PAGE_SIZE = 1000;
        const scans = [];
        for (let offset = 0; ; offset += PAGE_SIZE) {
            const { data, error } = await supabaseClient
                .from('scans')
                .select('id, user_id, name, gender, category, confidence, file_name, image_path, created_at')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .range(offset, offset + PAGE_SIZE - 1);

            if (error) throw error;
            scans.push(...data);
            if (data.length < PAGE_SIZE) break;
        }

        const weekStart = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const recentScans = scans.filter(scan => Date.parse(scan.created_at) >= weekStart);
        const confidences = scans
            .map(scan => {
                if (scan.confidence == null || scan.confidence === '') return null;
                const value = Number(scan.confidence);
                return Number.isFinite(value) && value >= 0 && value <= 100
                    ? value <= 1 ? value * 100 : value
                    : null;
            })
            .filter(value => value != null);
        const averageConfidence = confidences.length
            ? confidences.reduce((sum, value) => sum + value, 0) / confidences.length
            : null;
        const confidencePercent = averageConfidence == null
            ? null
            : Math.round(averageConfidence * 10) / 10;
        const latest = scans[0] || null;
        const imagePath = latest && latest.image_path;
        let imageUrl = '';
        if (typeof imagePath === 'string') {
            if (/^https?:\/\//i.test(imagePath) || imagePath.startsWith('data:')) {
                imageUrl = imagePath;
            } else if (imagePath) {
                const { data: imageData, error: imageError } = await supabaseClient
                    .storage
                    .from('scan-images')
                    .createSignedUrl(imagePath, 3600);

                if (imageError) {
                    console.error('Could not load the latest scan image:', imageError);
                } else {
                    imageUrl = imageData.signedUrl;
                }
            }
        }

        window.renderDashboard({
            scans: scans.length,
            scansThisWeek: recentScans.length,
            scanGoal: 40,
            avgConf: confidencePercent,
            latest: latest ? {
                ...latest,
                confidence: latest.confidence == null ||
                    !Number.isFinite(Number(latest.confidence)) ||
                    Number(latest.confidence) < 0 ||
                    Number(latest.confidence) > 100
                    ? null
                    : Math.round((Number(latest.confidence) <= 1
                        ? Number(latest.confidence) * 100
                        : Number(latest.confidence)) * 10) / 10,
                image: imageUrl
            } : null
        });
    } catch (error) {
        console.error('Could not load the user scans:', error);
        toast('Could not load your scan history. Check that the scans table allows users to read their own rows.');
    }

})();
