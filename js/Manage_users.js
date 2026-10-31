// Manage Users (admin)
(() => {
  const PAGE_SIZE = 4;
  // Demo data from the design. Replace with your database rows (id, name, email, scans, status, avatar).
  let users = [
    { id: 1, name: 'Juan Dela Cruz', email: 'juandelacruz@example.com', scans: 23, status: 'active', avatar: '' },
    { id: 2, name: 'Bea Angela Verastigue', email: 'bea.veratigue@ctu.edu.ph', scans: 14, status: 'active', avatar: '' },
    { id: 3, name: 'Hannah Jean Racho', email: 'hannah.racho@ctu.edu.ph', scans: 19, status: 'active', avatar: '' },
    { id: 4, name: 'Gaysil Mae Sullano', email: 'gaysil.sullano@ctu.edu.ph', scans: 11, status: 'active', avatar: '' }
  ];
  // Hooks for your database: assign these (they may return a Promise)
  window.onUserUpdate = window.onUserUpdate || null;   // (user) => {}
  window.onUserDelete = window.onUserDelete || null;   // (user) => {}
  window.setUsers = list => { users = list; page = 1; render(); };

  let query = '', status = 'all', page = 1, editing = null, deleting = null;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (p, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${p}</svg>`;
  const ICON = {
    person: svg('<circle cx="12" cy="8" r="3.2"/><path d="M5.5 19c.8-3.2 3.4-4.8 6.5-4.8s5.7 1.6 6.5 4.8"/>'),
    check: svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'),
    scan: svg('<path d="M3 8V6a3 3 0 0 1 3-3h2M16 3h2a3 3 0 0 1 3 3v2M21 16v2a3 3 0 0 1-3 3h-2M8 21H6a3 3 0 0 1-3-3v-2"/><circle cx="12" cy="12" r="3"/>'),
    trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    left: svg('<path d="m15 6-6 6 6 6"/>'), right: svg('<path d="m9 6 6 6-6 6"/>')
  };

  const matches = u => (status === 'all' || u.status === status) && (!query || (u.name + ' ' + u.email).toLowerCase().includes(query));
  const count = s => users.filter(u => s === 'all' || u.status === s).length;

  function render() {
    const list = users.filter(matches);
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    page = Math.min(page, pages);
    const from = (page - 1) * PAGE_SIZE, slice = list.slice(from, from + PAGE_SIZE);

    $('activeCount').textContent = count('active');
    $('scanTotal').textContent = users.reduce((a, u) => a + (u.scans || 0), 0);
    $('statusLabel').textContent = ({ all: 'All Statuses', active: 'Active', inactive: 'Inactive' }[status]) + ' (' + count(status) + ')';

    $('rows').innerHTML = slice.length ? slice.map(u => `
      <div class="urow" data-id="${u.id}">
        <div class="who">
          <span class="av"><span class="pic">${u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : ICON.person}</span><i class="dot ${u.status === 'active' ? '' : 'off'}"></i></span>
          <div style="min-width:0"><div class="nm"><span>${esc(u.name)}</span>${ICON.check}</div><div class="em">${esc(u.email)}</div></div>
        </div>
        <div class="sc"><span class="scans">${ICON.scan}${u.scans} scans</span></div>
        <div class="acts"><button class="ubtn" data-act="edit">Edit Info</button><button class="ubtn del" data-act="del">${ICON.trash}Delete</button></div>
      </div>`).join('') : '<div class="empty">No users found.</div>';

    $('showing').textContent = list.length ? `Showing ${from + 1} – ${from + slice.length} of ${list.length} registered users` : 'Showing 0 of 0 registered users';
    let pg = `<button class="pg" data-p="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Previous page">${ICON.left}</button>`;
    for (let i = 1; i <= pages; i++) pg += `<button class="pg ${i === page ? 'on' : ''}" data-p="${i}">${i}</button>`;
    pg += `<button class="pg" data-p="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="Next page">${ICON.right}</button>`;
    $('pager').innerHTML = pg;

    $('statusMenu').innerHTML = ['all', 'active', 'inactive'].map(s => `<li role="option" data-s="${s}" aria-selected="${s === status}"><span>${{ all: 'All Statuses', active: 'Active', inactive: 'Inactive' }[s]}</span><span>${count(s)}</span></li>`).join('');
  }

  // Search + status filter
  $('search').addEventListener('input', e => { query = e.target.value.trim().toLowerCase(); page = 1; render(); });
  $('statusBtn').onclick = e => { e.stopPropagation(); const m = $('statusMenu'); m.hidden = !m.hidden; $('statusBtn').setAttribute('aria-expanded', !m.hidden); };
  $('statusMenu').onclick = e => { const li = e.target.closest('li'); if (!li) return; status = li.dataset.s; page = 1; $('statusMenu').hidden = true; render(); };
  document.addEventListener('click', () => { $('statusMenu').hidden = true; });

  // Pagination
  $('pager').onclick = e => { const b = e.target.closest('.pg'); if (!b || b.disabled) return; page = +b.dataset.p; render(); };

  // Row buttons
  $('rows').onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const u = users.find(x => x.id == b.closest('.urow').dataset.id); if (!u) return;
    if (b.dataset.act === 'edit') { editing = u; $('editName').value = u.name; $('editEmail').value = u.email; $('editErr').hidden = true; $('editModal').hidden = false; $('editName').focus(); }
    else { deleting = u; $('delText').textContent = `Delete ${u.name}? This cannot be undone.`; $('delModal').hidden = false; }
  };

  // Edit modal
  const closeEdit = () => { $('editModal').hidden = true; editing = null; };
  $('editCancel').onclick = closeEdit;
  $('editForm').onsubmit = async e => {
    e.preventDefault();
    const name = $('editName').value.trim(), email = $('editEmail').value.trim();
    if (!name) return showErr('Please enter a name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return showErr('Please enter a valid email.');
    editing.name = name; editing.email = email;
    try { if (window.onUserUpdate) await window.onUserUpdate(editing); } catch { return showErr('Could not save. Try again.'); }
    closeEdit(); render(); toast('User updated');
  };
  const showErr = m => { $('editErr').textContent = m; $('editErr').hidden = false; };

  // Delete modal
  const closeDel = () => { $('delModal').hidden = true; deleting = null; };
  $('delCancel').onclick = closeDel;
  $('delOk').onclick = async () => {
    const u = deleting;
    try { if (window.onUserDelete) await window.onUserDelete(u); } catch { closeDel(); return toast('Could not delete. Try again.'); }
    users = users.filter(x => x.id !== u.id); closeDel(); render(); toast('User deleted');
  };
  [$('editModal'), $('delModal')].forEach(m => m.addEventListener('click', e => { if (e.target === m) { closeEdit(); closeDel(); } }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeEdit(); closeDel(); $('statusMenu').hidden = true; } });

  render();
})();