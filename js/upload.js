// Step 1 – Upload Clothing
(() => {
  const localPreview = ["localhost", "127.0.0.1"].includes(
    window.location.hostname
  );

  // If the user comes back from Step 2 (Cancel / Back), show the photo they already picked
  const saved = fcLoad('fitcheck.image');
  let state = saved
    ? { src: saved, name: fcLoad('fitcheck.name') || 'photo.jpg', size: fcLoad('fitcheck.size') || '' }
    : { src: '', name: '', size: '' };

  function render() {
    const has = !!state.src;
    $('previewState').classList.toggle('is-empty', !has);
    $('classifyBtn').classList.toggle('blocked', !has);
    $('badgeText').textContent = has ? 'Ready to scan' : 'No photo yet';
    if (!has) {
      $('previewImg').removeAttribute('src');
      frame.style.width = '';
      frame.style.height = '';
      return;
    }

    $('previewImg').onload = fitPreview;
    $('previewImg').src = state.src;
    if ($('previewImg').complete) fitPreview();
    $('fileName').textContent = state.name;
    $('fileSize').textContent = state.size ? '(' + state.size + ')' : '';
  }

  const frame = $('frame');
  function fitPreview() {
    const image = $('previewImg');
    if (!image.naturalWidth || frame.classList.contains('zoom')) return;

    const horizontalSpace = 24;
    const verticalSpace = 74;
    const maxWidth = Math.max(
      160,
      Math.min(720, frame.parentElement.clientWidth)
    );
    const maxHeight = Math.max(
      180,
      Math.min(480, window.innerHeight * 0.58)
    );
    const scale = Math.min(
      (maxWidth - horizontalSpace) / image.naturalWidth,
      (maxHeight - verticalSpace) / image.naturalHeight
    );

    frame.style.width =
      Math.round(image.naturalWidth * scale + horizontalSpace) + 'px';
    frame.style.height =
      Math.round(image.naturalHeight * scale + verticalSpace) + 'px';
  }

  function loadFile(file) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!file || !allowedTypes.includes(file.type)) {
      return toast('Please choose a JPG, PNG, or WEBP image');
    }
    if (file.size > 10 * 1024 * 1024) {
      return toast('Image must be 10 MB or smaller');
    }
    const r = new FileReader();
    r.onload = () => {
      const image = new Image();

      image.onload = () => {
        if (image.naturalWidth < 100 || image.naturalHeight < 100) {
          return toast('Image must be at least 100 x 100 pixels');
        }

        state = {
          src: r.result,
          name: file.name,
          size: (file.size / 1048576).toFixed(1) + ' MB'
        };
        render();
      };

      image.onerror = () => toast('Invalid or unreadable image');
      image.src = r.result;
    };
    r.onerror = () => toast('Unable to read the selected image');
    r.readAsDataURL(file);
  }

  $('galleryBtn').onclick = () => $('fileInput').click();
  $('changeBtn').onclick = () => $('fileInput').click();
  $('fileInput').onchange = e => { loadFile(e.target.files[0]); e.target.value = ''; };
  $('removeBtn').onclick = () => { state = { src: '', name: '', size: '' }; fcSave('fitcheck.image', ''); render(); toast('Photo removed'); };
  const expandBtn = $('expandBtn');
  function setZoom(expanded) {
    frame.classList.toggle('zoom', expanded);
    if (expanded) {
      frame.style.width = '';
      frame.style.height = '';
    } else {
      fitPreview();
    }
    expandBtn.setAttribute('aria-expanded', expanded);
    expandBtn.setAttribute('aria-label', expanded ? 'Collapse preview' : 'Expand preview');
    if (!expanded) expandBtn.focus();
  }
  expandBtn.setAttribute('aria-expanded', 'false');
  window.addEventListener('resize', fitPreview);
  expandBtn.onclick = () => setZoom(!frame.classList.contains('zoom'));
  $('zoomBackBtn').onclick = () => setZoom(false);
  document.onkeydown = e => { if (e.key === 'Escape' && frame.classList.contains('zoom')) setZoom(false); };

  // Drag & drop onto the preview frame
  ['dragenter', 'dragover'].forEach(ev => frame.addEventListener(ev, e => e.preventDefault()));
  frame.addEventListener('drop', e => { e.preventDefault(); loadFile(e.dataTransfer.files[0]); });

  // Camera
  let stream;
  const stopCam = () => { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; $('camModal').hidden = true; };
  $('cameraBtn').onclick = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return toast('Camera is not supported here');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      $('video').srcObject = stream; $('camModal').hidden = false;
    } catch { toast('Camera permission denied'); }
  };
  $('camCancel').onclick = stopCam;
  $('camSnap').onclick = () => {
    const v = $('video'), c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
    const src = c.toDataURL('image/jpeg', .9);
    state = { src, name: 'camera_' + Date.now() + '.jpg', size: (src.length * .75 / 1048576).toFixed(1) + ' MB' };
    stopCam(); render();
  };

  // Classify Clothing -> needs a photo first, then opens the Classification Process page (step 2)
  $('classifyBtn').onclick = async () => {
    if (!state.src) return toast('Upload a photo before you proceed');
    if (!localPreview && !await window.getFitCheckUserForRole('user')) return;
    $('classifyBtn').disabled = true; $('ctaText').textContent = 'Preparing…';
    fcSave('fitcheck.image', await fcShrink(state.src));
    fcSave('fitcheck.name', state.name);
    fcSave('fitcheck.size', state.size);
    window.location.href = 'classification.html';
  };

  render();
})();