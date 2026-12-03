
(() => {
  const supabaseClient = window.supabaseClient;

  const showMessage = message => {
    $('userList').innerHTML = `<p class="empty-users">${escapeHtml(message)}</p>`;
    $('totalUsers').textContent = '—';
    $('totalScans').textContent = '—';
  };

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));

  const personIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 19c.8-3.2 3.4-4.8 6.5-4.8s5.7 1.6 6.5 4.8"/></svg>';

  let users = [];
  let currentUserId = null;

  function render() {
    const query = $('userSearch').value.trim().toLowerCase();

    const filtered = users.filter(user =>
      `${user.name} ${user.email}`.toLowerCase().includes(query)
    );

    $('totalUsers').textContent = users.length;

    $('totalScans').textContent = users.every(user =>
      Number.isInteger(user.scanCount)
    )
      ? users.reduce((total, user) => total + user.scanCount, 0)
      : '—';

    $('userList').innerHTML = filtered.length
      ? filtered.map(user => {
          const isActive = String(user.status ?? '').toLowerCase() === 'active';

          return `
            <article class="user-card">
              <div class="user-card-top">
                <span class="user-avatar">
                  ${user.avatar
                    ? `<img src="${escapeHtml(user.avatar)}" alt="">`
                    : personIcon}
                </span>

                <div class="user-heading">
                  <span>${escapeHtml(user.name)}</span>
                </div>

                <span class="active-tag ${isActive ? 'is-active' : 'is-inactive'}">
                  <i aria-hidden="true"></i>
                  ${isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div class="user-details">
                <div class="user-email">
                  <small>Email</small>
                  <span title="${escapeHtml(user.email)}">${escapeHtml(user.email)}</span>
                </div>

                <div class="user-scans">
                  <small>Scans done</small>
                  <strong>${Number.isInteger(user.scanCount) ? user.scanCount : '—'}</strong>
                </div>
              </div>
            </article>
          `;
        }).join('')
      : '<p class="empty-users">No registered users match your search.</p>';
  }

  $('userSearch').addEventListener('input', render);

  async function loadUsers() {
    $('userList').innerHTML =
      '<p class="empty-users">Loading registered users…</p>';

    const currentUser = await window.getFitCheckUserForRole('admin');

    if (!currentUser) {
      $('userList').innerHTML = '';
      return;
    }

    currentUserId = currentUser.id;

    const { data, error } = await supabaseClient.functions.invoke('admin-users', {
      body: { action: 'list' }
    });

    if (error) throw error;

    if (!data || !Array.isArray(data.users)) {
      throw new Error('The admin service returned an invalid user list.');
    }

    users = data.users
      .filter(user => user.id !== currentUserId)
      .map(user => ({
        ...user,
        scanCount: Number.isInteger(user.scanCount)
          ? user.scanCount
          : Number.isInteger(user.scan_count)
            ? user.scan_count
            : null
      }));

    render();
  }

  $('userList').addEventListener('error', event => {
    if (
      event.target instanceof HTMLImageElement &&
      event.target.closest('.user-avatar')
    ) {
      event.target.remove();
    }
  }, true);

  loadUsers().catch(error => {
    console.error('Could not load registered users:', error);

    showMessage(
      'Could not load live users. Make sure the protected admin-users function is deployed and your account is authorized.'
    );
  });
})();