/**
 * MEDI CLOUD — Staff Directory & HR Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Staff.init();
});

const Staff = {
  init() {
    this.renderStaffTable();
    this.setupFilters();
  },

  renderStaffTable() {
    const query = (document.getElementById('staffSearchInput')?.value || '').toLowerCase();
    const roleFilter = document.getElementById('staffRoleFilter')?.value || 'ALL';

    let list = StorageManager.getAll('staff');

    if (query) {
      list = list.filter(s => s.name.toLowerCase().includes(query) || s.role.toLowerCase().includes(query) || s.department.toLowerCase().includes(query) || s.id.toLowerCase().includes(query));
    }
    if (roleFilter !== 'ALL') {
      list = list.filter(s => s.role.includes(roleFilter));
    }

    const tbody = document.getElementById('staffTableBody');
    const badge = document.getElementById('staffCountBadge');
    if (badge) badge.textContent = `${list.length} Staff Members`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-state-title">No staff members found</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(s => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${s.id}</span></td>
        <td>
          <div class="table-avatar-cell">
            <div class="table-avatar" style="background: var(--purple-light); color: var(--purple);">${s.name.charAt(0)}</div>
            <div>
              <div style="font-weight: 700; color: var(--text-main);">${s.name}</div>
              <div class="table-cell-subtext">${s.email}</div>
            </div>
          </div>
        </td>
        <td><span class="badge badge-neutral"><i class="fa-solid fa-id-badge"></i> ${s.role}</span></td>
        <td><div style="font-weight: 600;">${s.department}</div></td>
        <td>${s.phone}</td>
        <td><div style="font-size: 0.8rem; color: var(--text-muted);">${s.shift}</div></td>
        <td>${Utils.formatDate(s.joiningDate)}</td>
        <td>${Utils.getStatusBadge(s.status)}</td>
      </tr>
    `).join('');
  },

  setupFilters() {
    const searchInput = document.getElementById('staffSearchInput');
    const roleFilter = document.getElementById('staffRoleFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderStaffTable());
    if (roleFilter) roleFilter.addEventListener('change', () => this.renderStaffTable());
  },

  openAddModal() {
    document.getElementById('staffForm').reset();
    document.getElementById('staffJoinDateInput').value = new Date().toISOString().split('T')[0];
    Utils.openModal('staffModal');
  },

  saveStaff(e) {
    e.preventDefault();

    const name = document.getElementById('staffNameInput').value.trim();
    const role = document.getElementById('staffRoleInput').value;
    const department = document.getElementById('staffDeptInput').value;
    const phone = document.getElementById('staffPhoneInput').value.trim();
    const email = document.getElementById('staffEmailInput').value.trim();
    const shift = document.getElementById('staffShiftInput').value;
    const joiningDate = document.getElementById('staffJoinDateInput').value;

    const newId = 'MC-STF-' + String(Math.floor(9 + Math.random() * 90)).padStart(2, '0');
    const newStaff = {
      id: newId,
      name,
      role,
      department,
      phone,
      email,
      shift,
      joiningDate,
      status: 'Active'
    };

    StorageManager.create('staff', newStaff);
    StorageManager.logActivity('Admin', 'Staff Added', `Added employee ${name} (${role})`);
    Utils.showSuccess(`Employee ${name} added to staff roster`);

    Utils.closeModal('staffModal');
    this.renderStaffTable();
  }
};
