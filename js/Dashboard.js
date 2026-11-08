// SUPABASE CONFIGURATION (BEA NI)
const SUPABASE_URL = "https://qzbzwqmwdtwubzxnmgyo.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_q4URHrdgijmrDR600IoBOQ_lH87NhRw";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// HOME / DASHBOARD
(async () => {

    // HIDE DASHBOARD WHILE CHECKING
    document.body.style.display = "none";

    // HANDLE GOOGLE SIGNUP ERRORS
    const hashParams = new URLSearchParams(
        window.location.hash.substring(1)
    );

    const queryParams = new URLSearchParams(
        window.location.search
    );

    const errorCode =
        hashParams.get("error_code") ||
        queryParams.get("error_code") ||
        hashParams.get("error") ||
        queryParams.get("error");

    const errorDescription =
        hashParams.get("error_description") ||
        queryParams.get("error_description");

    if (errorCode) {
        alert(
            errorDescription ||
            "This Google account is not registered in FITCHECK. Please register an account first."
        );

        window.location.replace("/register.html");
        return;
    }

    // CHECK IF USER IS LOGGED IN
    const { data: { session }, error } =
        await supabaseClient.auth.getSession();

    if (error || !session) {
        window.location.replace("/login.html");
        return;
    }

    // SHOW DASHBOARD AFTER SUCCESSFUL LOGIN
    document.body.style.display = "";
    //END BEA


  // Placeholder numbers from the design. Call renderDashboard(data) with real data (e.g. from Supabase).
  const demo = {
    latency: 142, scans: 28, scansThisWeek: 4, scanGoal: 40, avgConf: 94.8,
    latest: { id: 28, category: 'Shirt / Button-Up', gender: 'Female', conf: 96, time: 'Today, 2:15 PM', image: '' }
  };

  window.renderDashboard = d => {
    $('latency').textContent = 'Inference Latency: ' + d.latency + 'ms';
    $('scanCount').textContent = d.scans;
    $('scanDelta').textContent = '+' + d.scansThisWeek + ' this week';
    $('scanMeter').style.width = Math.min(100, d.scans / d.scanGoal * 100) + '%';
    $('confValue').textContent = d.avgConf + '%';
    $('confMeter').style.width = d.avgConf + '%';
    const l = d.latest;
    $('recentImg').src = l.image || fcLoad('fitcheck.image') || sample;
    $('scanTag').textContent = 'Scan #' + l.id;
    $('whenText').textContent = l.time;
    $('recentCat').textContent = l.category;
    $('recentGender').textContent = l.gender;
    $('recentConf').textContent = l.conf + '% Conf.';
    $('topMeter').style.width = l.conf + '%';
    $('historyCount').textContent = 'Browse all ' + d.scans + ' indexed garments';
  };

  renderDashboard(demo);
})();