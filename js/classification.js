// Step 2 – Classification Process
(() => {
  const src = fcLoad('fitcheck.image');
  if (!src) { window.location.href = 'upload.html'; return; } // no photo uploaded yet
  $('procImg').src = src;

  const t0 = Date.now();
  let pct = 0, finished = false, timer;

  // Run your model; when it resolves, the bar completes and the Result page opens
  window.classifyImage(src).then(r => { fcSave('fitcheck.result', JSON.stringify(r)); finished = true; });

  timer = setInterval(() => {
    const target = finished ? 100 : Math.min(92, (Date.now() - t0) / 2000 * 92);
    pct = Math.min(target, pct + Math.max(0.4, (target - pct) * 0.12));
    const p = Math.round(pct);
    $('barFill').style.width = pct + '%';
    $('pct').textContent = p + '%';
    $('bar').setAttribute('aria-valuenow', p);
    if (finished && pct >= 100) { clearInterval(timer); setTimeout(() => { window.location.href = 'result.html'; }, 350); }
  }, 30);

  $('cancelBtn').onclick = () => { clearInterval(timer); window.location.href = 'upload.html'; };
})();