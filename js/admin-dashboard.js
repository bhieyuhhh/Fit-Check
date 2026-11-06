(() => {
  const users = [
    { id: 1, name: 'Juan Dela Cruz', email: 'juandelacruz@example.com', scans: 23, status: 'active' },
    { id: 2, name: 'Bea Angela Verastigue', email: 'bea.verastigue@ctu.edu.ph', scans: 14, status: 'active' },
    { id: 3, name: 'Hannah Jean Racho', email: 'hannah.racho@ctu.edu.ph', scans: 19, status: 'active' },
    { id: 4, name: 'Gaysil Mae Sullano', email: 'gaysil.sullano@ctu.edu.ph', scans: 11, status: 'active' }
  ];
  let editing = null;
  let deleting = null;

  window.onAdminUserUpdate = window.onAdminUserUpdate || null;
  window.onAdminUserDelete = window.onAdminUserDelete || null;
  window.setAdminUsers = list => {
    if (!Array.isArray(list)) throw new TypeError('Admin users must be an array.');
    users.splice(0, users.length, ...list);
    render();
  };

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const icon = {
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 19c.8-3.2 3.4-4.8 6.5-4.8s5.7 1.6 6.5 4.8"/></svg>',
    verified: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>'
  };

  function render() {
    const query = $('userSearch').value.trim().toLowerCase();
    const filtered = users.filter(user => `${user.name} ${user.email}`.toLowerCase().includes(query));
    $('totalUsers').textContent = users.length;
    $('totalScans').textContent = users.reduce((total, user) => total + (Number(user.scans) || 0), 0);
    $('userList').innerHTML = filtered.length ? filtered.map(user => `
      <article class="user-card" data-user-id="${escapeHtml(user.id)}">
        <div class="user-card-top">
          <span class="user-avatar">${icon.person}<i aria-hidden="true"></i></span>
          <div class="user-heading"><span>${escapeHtml(user.name)}</span>${icon.verified}</div>
          <span class="active-tag">${user.status === 'active' ? 'Active' : 'Inactive'}</span>
        </div>
        <div class="user-details">
          <div class="user-email"><small>Email</small><span title="${escapeHtml(user.email)}">${escapeHtml(user.email)}</span></div>
          <div class="user-scans"><small>Scans done</small><strong>${Number(user.scans) || 0}</strong></div>
        </div>
        <div class="user-actions">
          <button type="button" class="action-button" data-action="edit">${icon.edit}Edit Info</button>
          <button type="button" class="action-button danger" data-action="delete">${icon.trash}Delete User</button>
        </div>
      </article>`).join('') : '<p class="empty-users">No users match your search.</p>';
  }

  $('userSearch').addEventListener('input', render);
  $('userList').addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const card = button.closest('[data-user-id]');
    const user = users.find(item => String(item.id) === card.dataset.userId);
    if (!user) return;

    if (button.dataset.action === 'edit') {
      editing = user;
      $('editName').value = user.name;
      $('editEmail').value = user.email;
      $('editError').hidden = true;
      $('editModal').hidden = false;
      $('editName').focus();
    } else {
      deleting = user;
      $('deleteMessage').textContent = `Delete ${user.name}? This action cannot be undone.`;
      $('deleteModal').hidden = false;
      $('deleteCancel').focus();
    }
  });

  const closeEdit = () => { $('editModal').hidden = true; editing = null; };
  $('editCancel').addEventListener('click', closeEdit);
  $('editForm').addEventListener('submit', async event => {
    event.preventDefault();
    const name = $('editName').value.trim();
    const email = $('editEmail').value.trim();
    if (!name) return showEditError('Please enter a name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return showEditError('Please enter a valid email address.');

    const updatedUser = { ...editing, name, email };
    try {
      if (window.onAdminUserUpdate) await window.onAdminUserUpdate(updatedUser);
    } catch {
      return showEditError('Could not save changes. Please try again.');
    }
    Object.assign(editing, updatedUser);
    closeEdit();
    render();
    toast('User updated');
  });

  function showEditError(message) {
    $('editError').textContent = message;
    $('editError').hidden = false;
  }

  const closeDelete = () => { $('deleteModal').hidden = true; deleting = null; };
  $('deleteCancel').addEventListener('click', closeDelete);
  $('deleteConfirm').addEventListener('click', async () => {
    if (!deleting) return;
    try {
      if (window.onAdminUserDelete) await window.onAdminUserDelete(deleting);
    } catch {
      closeDelete();
      toast('Could not delete user. Please try again.');
      return;
    }
    users.splice(users.indexOf(deleting), 1);
    closeDelete();
    render();
    toast('User deleted');
  });

  [$('editModal'), $('deleteModal')].forEach(modal => modal.addEventListener('click', event => {
    if (event.target !== modal) return;
    if (modal === $('editModal')) closeEdit();
    else closeDelete();
  }));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    closeEdit();
    closeDelete();
  });

  render();
})();
