
// Manage Users (admin)
(() => {
  const PAGE_SIZE = 4;
  const supabaseClient = window.supabaseClient;

  let users = [];
  let currentUserId = null;
  let query = '', status = 'all', page = 1;

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));

  const safeAvatarUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' ? url.href : '';
    } catch {
      return '';
    }
  };

  const svg = (path, extra = '') =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${path}</svg>`;

  const ICON = {
    person: svg('<circle cx="12" cy="8" r="3.2"/><path d="M5.5 19c.8-3.2 3.4-4.8 6.5-4.8s5.7 1.6 6.5 4.8"/>'),
    left: svg('<path d="m15 6-6 6 6 6"/>'),
    right: svg('<path d="m9 6 6 6-6 6"/>')
  };

  const matches = user =>
    (status === 'all' || user.status === status) &&
    (!query || `${user.name} ${user.email}`.toLowerCase().includes(query));

  const count = value =>
    users.filter(user => value === 'all' || user.status === value).length;

  const normalizeScanCount = (...values) => {
    for (const value of values) {
      if (
        value === null ||
        value === undefined ||
        typeof value === 'boolean' ||
        (typeof value === 'string' && value.trim() === '')
      ) continue;

      const count = Number(value);
      if (Number.isSafeInteger(count) && count >= 0) return count;
    }

    return null;
  };

  const genderCountFields = {
    female: 'femaleScanCount',
    male: 'maleScanCount',
    unisex: 'unisexScanCount'
  };

  function updateGenderSortAvailability() {
    const select = $('genderSort');
    let available = 0;
    let missing = false;

    Object.entries(genderCountFields).forEach(([gender, field]) => {
      const hasCounts = users.some(user =>
        Number.isSafeInteger(user[field])
      );
      const option = select.querySelector(`option[value="${gender}"]`);

      option.disabled = !hasCounts;
      if (hasCounts) available++;
      if (users.some(user => !Number.isSafeInteger(user[field]))) {
        missing = true;
      }
    });

    if (select.options[select.selectedIndex].disabled) {
      select.value = 'none';
    }

    const message = $('genderSortMessage');

    if (!available) {
      message.textContent =
        'Per-user gender scan counts were not returned by the admin service.';
      message.hidden = false;
    } else if (missing) {
      message.textContent =
        'Some counts are unavailable; users without counts sort last.';
      message.hidden = false;
    } else {
      message.textContent = '';
      message.hidden = true;
    }
  }

  // Sort users by total scans or selected gender scans.
  const sortUsers = list => {
    const genderSort = $('genderSort').value;
    const direction = $('scanSort').value === 'asc' ? 1 : -1;

    if (genderSort !== 'none' && genderCountFields[genderSort]) {
      const countField = genderCountFields[genderSort];

      return list.sort((a, b) => {
        const aCount = a[countField];
        const bCount = b[countField];

        if (aCount == null && bCount != null) return 1;
        if (aCount != null && bCount == null) return -1;
        if (aCount != null && bCount != null && aCount !== bCount) {
          return (aCount - bCount) * direction;
        }
        return String(a.name).localeCompare(String(b.name));
      });
    }

    // Existing total scan sorting
    return list.sort((a, b) => {
      const aCount = Number.isInteger(a.scanCount) ? a.scanCount : null;
      const bCount = Number.isInteger(b.scanCount) ? b.scanCount : null;

      if (aCount == null && bCount != null) return 1;
      if (aCount != null && bCount == null) return -1;

      if (aCount != null && bCount != null && aCount !== bCount) {
        return (aCount - bCount) * direction;
      }

      return String(a.name).localeCompare(String(b.name));
    });
  };

  function showMessage(message) {
    $('rows').innerHTML = `<div class="empty">${esc(message)}</div>`;
    $('activeCount').textContent = '—';
    $('scanTotal').textContent = '—';
    $('showing').textContent = '';
    $('pager').innerHTML = '';
    $('statusLabel').textContent = 'All Statuses';
    $('statusMenu').innerHTML = '';
  }

  function render() {
    const list = sortUsers(users.filter(matches));

    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    page = Math.min(page, pages);

    const from = (page - 1) * PAGE_SIZE;
    const visible = list.slice(from, from + PAGE_SIZE);

    $('activeCount').textContent = count('active');

    const scanCounts = users.map(user => user.scanCount);

    $('scanTotal').textContent = scanCounts.every(Number.isFinite)
      ? scanCounts.reduce((sum, value) => sum + value, 0)
      : '—';

    $('statusLabel').textContent =
      ({ all: 'All Statuses', active: 'Active', inactive: 'Inactive' }[status]) +
      ' (' + count(status) + ')';

    $('rows').innerHTML = visible.length ? visible.map(user => `
      <div class="urow">
        <div class="who">
          <span class="av">
            <span class="pic">${user.avatar
              ? `<img src="${esc(user.avatar)}" alt="">`
              : ICON.person}
            </span>
            <i class="dot ${user.status === 'active' ? '' : 'off'}"></i>
          </span>

          <div style="min-width:0">
            <div class="nm"><span>${esc(user.name)}</span></div>
            <div class="em">${esc(user.email)}</div>
            <span class="account-status ${user.status === 'active' ? '' : 'inactive'}">
              ${user.status === 'active' ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>

        <div class="sc">
          <span class="scans">
            ${Number.isFinite(user.scanCount) ? `${user.scanCount} scans` : '—'}
          </span>

          <div class="gender-scan-counts">
            <span>Female: ${user.femaleScanCount ?? '—'}</span>
            <span>Male: ${user.maleScanCount ?? '—'}</span>
            <span>Unisex: ${user.unisexScanCount ?? '—'}</span>
          </div>
        </div>

        <div class="acts">
          <button class="ubtn details" type="button" data-user-details="${esc(user.id)}">
            Details
          </button>

          <button class="ubtn del" type="button" data-delete-user="${esc(user.id)}">
            Delete
          </button>
        </div>
      </div>
    `).join('') : '<div class="empty">No registered users match these filters.</div>';

    $('showing').textContent = list.length
      ? `Showing ${from + 1} – ${from + visible.length} of ${list.length} registered users`
      : 'Showing 0 of 0 registered users';

    let pager = `<button class="pg" data-p="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Previous page">${ICON.left}</button>`;

    for (let i = 1; i <= pages; i++) {
      pager += `<button class="pg ${i === page ? 'on' : ''}" data-p="${i}" ${i === page ? 'aria-current="page"' : ''}>${i}</button>`;
    }

    pager += `<button class="pg" data-p="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="Next page">${ICON.right}</button>`;

    $('pager').innerHTML = pager;

    $('statusMenu').innerHTML = ['all', 'active', 'inactive'].map(value =>
      `<li role="option" data-s="${value}" aria-selected="${value === status}"><span>${{ all: 'All Statuses', active: 'Active', inactive: 'Inactive' }[value]}</span><span>${count(value)}</span></li>`
    ).join('');
  }

  // Search users
  $('search').addEventListener('input', event => {
    query = event.target.value.trim().toLowerCase();
    page = 1;
    render();
  });

  // Sort by total scans
  $('scanSort').addEventListener('change', () => {
    page = 1;
    render();
  });

  $('genderSort').addEventListener('change', () => {
    page = 1;
    render();
  });

  // Status filter
  $('statusBtn').addEventListener('click', event => {
    event.stopPropagation();

    const menu = $('statusMenu');
    menu.hidden = !menu.hidden;

    $('statusBtn').setAttribute('aria-expanded', String(!menu.hidden));
  });

  $('statusMenu').addEventListener('click', event => {
    const option = event.target.closest('li[data-s]');
    if (!option) return;

    status = option.dataset.s;
    page = 1;

    $('statusMenu').hidden = true;
    $('statusBtn').setAttribute('aria-expanded', 'false');

    render();
  });

  // Pagination
  $('pager').addEventListener('click', event => {
    const button = event.target.closest('.pg');

    if (!button || button.disabled) return;

    page = Number(button.dataset.p);
    render();
  });

  // User details and delete actions
  $('rows').addEventListener('click', async event => {
    const detailsButton = event.target.closest('[data-user-details]');

    if (detailsButton) {
      const user = users.find(item => item.id === detailsButton.dataset.userDetails);
      if (!user) return;

      $('detailsName').textContent = user.name;
      $('detailsEmail').textContent = user.email || 'Not provided';
      $('detailsStatus').textContent = user.status === 'active' ? 'Active' : 'Inactive';
      $('detailsLastSignIn').textContent = formatLastSignIn(user.lastSignIn);

      $('detailsScanCount').textContent = Number.isFinite(user.scanCount)
        ? String(user.scanCount)
        : 'Unavailable';

      $('userDetails').showModal();
      return;
    }

    const button = event.target.closest('[data-delete-user]');
    if (!button) return;

    const user = users.find(item => item.id === button.dataset.deleteUser);

    if (!user || user.id === currentUserId) return;

    if (!window.confirm(`Delete the account for ${user.name} (${user.email})? This cannot be undone.`)) return;

    button.disabled = true;

    try {
      const { data, error } = await supabaseClient.functions.invoke('admin-users', {
        body: { action: 'delete', userId: user.id }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data?.deleted !== true) {
        throw new Error('The admin-users function did not confirm deletion. Add and deploy its delete action before trying again.');
      }

      users = users.filter(item => item.id !== user.id);
      render();

    } catch (error) {
      console.error('Could not delete user account:', error);
      window.alert(error.message || 'Could not delete this account. Please try again.');
      button.disabled = false;
    }
  });

  // Close user details modal
  $('detailsClose').addEventListener('click', () => $('userDetails').close());
  $('detailsDone').addEventListener('click', () => $('userDetails').close());

  $('userDetails').addEventListener('click', event => {
    if (event.target === $('userDetails')) {
      $('userDetails').close();
    }
  });

  // Close status menu when clicking outside
  document.addEventListener('click', event => {
    if (!event.target.closest('.filter')) {
      $('statusMenu').hidden = true;
      $('statusBtn').setAttribute('aria-expanded', 'false');
    }
  });

  // Load registered users from Supabase
  async function loadUsers() {
    $('rows').innerHTML = '<div class="empty">Loading registered accounts…</div>';

    const currentUser = await window.getFitCheckUserForRole('admin');
    if (!currentUser) {
      $('rows').innerHTML = '';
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
      .map(user => {
        const metadata = user.user_metadata || user.metadata || {};

        return {
          id: user.id,

          name: user.name || metadata.full_name || metadata.name || user.email || 'User',

          email: user.email || '',

          avatar: safeAvatarUrl(
            user.avatar ||
            user.avatar_url ||
            user.picture ||
            metadata.avatar_url ||
            metadata.picture ||
            metadata.photo_url ||
            metadata.profile_image
          ),

          lastSignIn: user.lastSignIn || user.last_sign_in_at || null,

          scanCount: normalizeScanCount(
            user.scanCount,
            user.scan_count
          ),

          femaleScanCount: normalizeScanCount(
            user.femaleScanCount,
            user.female_scan_count
          ),

          maleScanCount: normalizeScanCount(
            user.maleScanCount,
            user.male_scan_count
          ),

          unisexScanCount: normalizeScanCount(
            user.unisexScanCount,
            user.unisex_scan_count
          ),

          status: user.status === 'active' ? 'active' : 'inactive'
        };
      });

    updateGenderSortAvailability();
    render();
  }

  function formatLastSignIn(value) {
    if (!value) return 'Never';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Unknown'
      : date.toLocaleString();
  }

  // Handle broken profile pictures
  $('rows').addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement && event.target.closest('.pic')) {
      event.target.closest('.pic').innerHTML = ICON.person;
    }
  }, true);

  loadUsers().catch(error => {
    console.error('Could not load registered users:', error);
    $('genderSortMessage').textContent =
      'Gender scan counts are unavailable because users could not be loaded.';
    $('genderSortMessage').hidden = false;

    showMessage(
      'Could not load registered users. Make sure the admin-users Supabase Function is deployed and your account is authorized.'
    );
  });
})();
