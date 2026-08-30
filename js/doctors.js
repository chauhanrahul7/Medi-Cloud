/**
 * MEDI CLOUD — Doctors Module Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Doctors.init();
});

const Doctors = {
  editingId: null,

  init() {
    this.renderDoctorsGrid();
    this.setupFilters();
  },

  // Render Doctor Cards Grid
  renderDoctorsGrid() {
    const query = (document.getElementById('doctorSearchInput')?.value || '').toLowerCase();
    const deptFilter = document.getElementById('doctorDeptFilter')?.value || 'ALL';
    const statusFilter = document.getElementById('doctorStatusFilter')?.value || 'ALL';

    let list = StorageManager.getAll('doctors');

    if (query) {
      list = list.filter(d => d.name.toLowerCase().includes(query) || d.specialization.toLowerCase().includes(query) || d.department.toLowerCase().includes(query));
    }
    if (deptFilter !== 'ALL') {
      list = list.filter(d => d.department === deptFilter);
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(d => d.status === statusFilter);
    }

    const grid = document.getElementById('doctorsCardsGrid');
    const countBadge = document.getElementById('doctorCountBadge');
    if (countBadge) countBadge.textContent = `${list.length} Doctors`;

    if (!grid) return;

    if (list.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1;">
          <div class="empty-state">
            <div class="empty-state-icon"><i class="fa-solid fa-user-doctor"></i></div>
            <div class="empty-state-title">No doctors found</div>
            <div class="empty-state-text">Try adjusting your department or status filter.</div>
            <button class="btn btn-primary btn-sm" onclick="Doctors.openAddModal()"><i class="fa-solid fa-user-plus"></i> Add Doctor</button>
          </div>
        </div>
      `;
      return;
    }

    grid.innerHTML = list.map(d => `
      <div class="card" style="display: flex; flex-direction: column;">
        <div class="card-body" style="flex: 1;">
          <div style="display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 1rem;">
            <div style="display: flex; align-items: center; gap: 0.85rem;">
              <div class="user-avatar" style="width: 48px; height: 48px; font-size: 1.1rem; background: linear-gradient(135deg, var(--teal-600), var(--primary-600));">
                ${d.avatar || d.name.charAt(0)}
              </div>
              <div>
                <div style="font-weight: 800; font-size: 1rem; color: var(--text-main);">${d.name}</div>
                <div style="font-size: 0.75rem; color: var(--primary-600); font-weight: 600;">${d.department}</div>
              </div>
            </div>
            ${Utils.getStatusBadge(d.status)}
          </div>

          <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.85rem; line-height: 1.4;">
            ${d.specialization} • <b>${d.experience}</b> Exp
          </p>

          <div style="background: var(--bg-app); padding: 0.75rem; border-radius: var(--radius-sm); font-size: 0.78rem; display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 0.85rem;">
            <div><i class="fa-regular fa-calendar-days" style="color: var(--primary); width: 16px;"></i> <b>Days:</b> ${d.availableDays}</div>
            <div><i class="fa-regular fa-clock" style="color: var(--primary); width: 16px;"></i> <b>Time:</b> ${d.availableTime}</div>
            <div><i class="fa-solid fa-door-closed" style="color: var(--primary); width: 16px;"></i> <b>Room:</b> ${d.room || 'OPD'}</div>
          </div>

          <div style="font-size: 0.78rem; color: var(--text-muted); display: flex; flex-direction: column; gap: 0.25rem;">
            <div><i class="fa-solid fa-phone" style="width: 16px;"></i> ${d.phone}</div>
            <div><i class="fa-solid fa-envelope" style="width: 16px;"></i> ${d.email}</div>
          </div>
        </div>

        <div class="card-footer" style="display: flex; align-items: center; justify-content: space-between;">
          <a href="appointments.html" class="btn btn-outline-primary btn-sm">
            <i class="fa-solid fa-calendar-check"></i> Book OPD
          </a>
          <div class="table-actions">
            <button class="btn btn-secondary btn-sm" onclick="Doctors.openEditModal('${d.id}')" title="Edit Doctor">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="Doctors.deleteDoctor('${d.id}')" title="Delete Doctor">
              <i class="fa-solid fa-trash" style="color: var(--danger);"></i>
            </button>
          </div>
        </div>
      </div>
    `).join('');
  },

  // Setup search and filter listeners
  setupFilters() {
    const searchInput = document.getElementById('doctorSearchInput');
    const deptFilter = document.getElementById('doctorDeptFilter');
    const statusFilter = document.getElementById('doctorStatusFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderDoctorsGrid());
    if (deptFilter) deptFilter.addEventListener('change', () => this.renderDoctorsGrid());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderDoctorsGrid());
  },

  // Open Add Doctor Modal
  openAddModal() {
    this.editingId = null;
    document.getElementById('doctorModalTitle').innerHTML = `<i class="fa-solid fa-user-doctor"></i> Add Hospital Specialist`;
    document.getElementById('doctorForm').reset();
    Utils.openModal('doctorModal');
  },

  // Open Edit Doctor Modal
  openEditModal(id) {
    const d = StorageManager.getById('doctors', id);
    if (!d) return;

    this.editingId = id;
    document.getElementById('doctorModalTitle').innerHTML = `<i class="fa-solid fa-pen-to-square"></i> Edit Specialist (${d.id})`;

    document.getElementById('doctorNameInput').value = d.name;
    document.getElementById('doctorSpecializationInput').value = d.specialization;
    document.getElementById('doctorDeptInput').value = d.department;
    document.getElementById('doctorExpInput').value = d.experience;
    document.getElementById('doctorPhoneInput').value = d.phone;
    document.getElementById('doctorEmailInput').value = d.email;
    document.getElementById('doctorDaysInput').value = d.availableDays;
    document.getElementById('doctorTimeInput').value = d.availableTime;
    document.getElementById('doctorRoomInput').value = d.room || '';
    document.getElementById('doctorStatusInput').value = d.status;

    Utils.openModal('doctorModal');
  },

  // Save Doctor
  saveDoctor(e) {
    e.preventDefault();

    const name = document.getElementById('doctorNameInput').value.trim();
    const specialization = document.getElementById('doctorSpecializationInput').value.trim();
    const department = document.getElementById('doctorDeptInput').value;
    const experience = document.getElementById('doctorExpInput').value.trim();
    const phone = document.getElementById('doctorPhoneInput').value.trim();
    const email = document.getElementById('doctorEmailInput').value.trim();
    const availableDays = document.getElementById('doctorDaysInput').value.trim();
    const availableTime = document.getElementById('doctorTimeInput').value.trim();
    const room = document.getElementById('doctorRoomInput').value.trim();
    const status = document.getElementById('doctorStatusInput').value;

    const avatar = name.replace('Dr. ', '').split(' ').map(w => w.charAt(0)).join('').substring(0, 2).toUpperCase();

    if (this.editingId) {
      StorageManager.update('doctors', this.editingId, {
        name, specialization, department, experience, phone, email,
        availableDays, availableTime, room, status, avatar
      });
      StorageManager.logActivity('Admin', 'Doctor Updated', `Updated specialist info for ${name}`);
      Utils.showSuccess(`Doctor record updated successfully`);
    } else {
      const newId = 'MC-DOC-' + Math.floor(111 + Math.random() * 800);
      const newDoc = {
        id: newId,
        name, specialization, department, experience, phone, email,
        availableDays, availableTime, room, status, avatar
      };
      StorageManager.create('doctors', newDoc);
      StorageManager.logActivity('Admin', 'Doctor Added', `Added new specialist ${name} (${newId})`);
      Utils.showSuccess(`Specialist ${name} added to hospital directory`);
    }

    Utils.closeModal('doctorModal');
    this.renderDoctorsGrid();
  },

  // Delete Doctor
  deleteDoctor(id) {
    const d = StorageManager.getById('doctors', id);
    if (!d) return;

    if (confirm(`Remove ${d.name} from hospital roster?`)) {
      StorageManager.delete('doctors', id);
      StorageManager.logActivity('Admin', 'Doctor Removed', `Removed ${d.name} from roster`);
      Utils.showSuccess(`Specialist removed`);
      this.renderDoctorsGrid();
    }
  }
};
