(function () {
  'use strict';

  
  var SAMPLE = {
    name: 'Polo',
    gender: 'Male',
    img: 'images/shirt.png',
    file: 'IMG_2026_0891.HEIC'
  };

  function read(store, key) {
    try { return JSON.parse(store.getItem(key) || 'null'); } catch (e) { return null; }
  }

  function findScan() {
    var id = new URLSearchParams(location.search).get('id');
    if (id) {
      var list = read(localStorage, 'fitcheck_history');
      if (Array.isArray(list)) {
        var hit = list.filter(function (s) { return String(s.id) === id; })[0];
        if (hit) return hit;
      }
      // sample history items (same data as history.js) when nothing is saved yet
      var demo = {
        '28': {name:'Shirt',  gender:'Female', img:'images/shirt.png'},
        '27': {name:'Pants',  gender:'Male',   img:'images/pants.png'},
        '26': {name:'Blouse', gender:'Female', img:'images/blouse.png'},
        '25': {name:'Skirt',  gender:'Female', img:'images/skirt.png'},
        '24': {name:'Jacket', gender:'Male',   img:'images/jacket.png'}
      };
      if (demo[id]) return demo[id];
    }
    return read(sessionStorage, 'fitcheck_result') ||
           read(localStorage, 'fitcheck_result') ||
           SAMPLE;
  }

  var scan = findScan();
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Fill the page ---------- */
  var img = $('resImg');
  img.src = scan.img || SAMPLE.img;
  img.alt = scan.name ? scan.name + ' clothing image' : 'Classified clothing';
  img.addEventListener('error', function () { img.style.visibility = 'hidden'; });

  $('fileName').textContent = scan.file || (scan.name ? scan.name + '.png' : 'Uploaded image');
  $('resName').textContent = scan.name || 'Unknown';
  $('resGender').textContent = scan.gender || 'Unisex';
  document.title = 'Fit Check – ' + (scan.name || 'Result');

  /* ---------- Full image viewer ---------- */
  var viewer = $('viewer');

  $('expandBtn').addEventListener('click', function () {
    $('viewerImg').src = img.src;
    if (viewer.showModal) viewer.showModal();
  });

  $('closeBtn').addEventListener('click', function () { viewer.close(); });

  viewer.addEventListener('click', function (e) {
    if (e.target === viewer) viewer.close(); // click on the dark backdrop
  });
})();