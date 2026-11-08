// HANDLE GOOGLE SIGNUP ERRORS (KANG BEA NI)
const authParams = new URLSearchParams(
    window.location.hash.substring(1)
);

const errorCode = authParams.get("error_code");
const errorDescription = authParams.get("error_description");

if (errorCode) {
    alert(
        errorDescription ||
        "This Google account is not registered in FITCHECK. Please register first."
    );

    window.location.replace("/login.html");
} //END HERE SA KANG BEA

// Home / Dashboard
(() => {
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