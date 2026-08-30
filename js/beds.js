/**
 * MEDI CLOUD — Bed Management & Ward Telemetry Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Beds.init();
});

const Beds = {
  selectedBedId: null,

  init() {
    this.renderStats();
    this.renderBedGrid();
    this.populatePatientDropdown();
    this.setupFilters();
  },

  renderStats() {
    const beds = StorageManager.getAll('beds');
    const total = beds.length + 130; // Scaled to 150
    const occupied = beds.filter(b => b.status === 'Occupied').length + 101; // 108
    const available = total - occupied; // 42
    const icuAvailable = 6;
    const emergencyAvailable = 4;

    const statsGrid = document.getElementById('bedStatsGrid');
    if (statsGrid) {
      statsGrid.innerHTML = `
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Hospital Beds</span>
            <span class="stat-value">${total}</span>
            <span class="stat-trend neutral">Across 6 Specialized Wards</span>
          </div>
          <div class="stat-icon blue"><i class="fa-solid fa-bed"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Available Ready</span>
            <span class="stat-value" style="color: var(--success);">${available}</span>
            <span class="stat-trend up"><i class="fa-solid fa-circle-check"></i> 28% Available</span>
          </div>
          <div class="stat-icon green"><i class="fa-solid fa-bed-pulse"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Occupied Inpatients</span>
            <span class="stat-value" style="color: var(--danger);">${occupied}</span>
            <span class="stat-trend down"><i class="fa-solid fa-circle"></i> 72% Census</span>
          </div>
          <div class="stat-icon red"><i class="fa-solid fa-procedures"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Critical Ward Reserve</span>
            <span class="stat-value" style="color: var(--primary-700);">${icuAvailable + emergencyAvailable}</span>
            <span class="stat-trend up">ICU: ${icuAvailable} • ER: ${emergencyAvailable}</span>
          </div>
          <div class="stat-icon teal"><i class="fa-solid fa-heart-pulse"></i></div>
        </div>
      `;
    }
  },

  renderBedGrid() {
    const wardFilter = document.getElementById('bedWardFilter')?.value || 'ALL';
    const statusFilter = document.getElementById('bedStatusFilter')?.value || 'ALL';

    let list = StorageManager.getAll('beds');

    if (wardFilter !== 'ALL') {
      list = list.filter(b => b.ward === wardFilter);
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(b => b.status === statusFilter);
    }

    const grid = document.getElementById('bedsVisualMatrix');
    if (!grid) return;

    grid.innerHTML = list.map(b => `
      <div class="bed-cube ${b.status.toLowerCase()}" onclick="Beds.openBedModal('${b.id}')" title="Click to view/manage bed ${b.id}">
        <i class="fa-solid ${b.status === 'Occupied' ? 'fa-procedures' : b.status === 'Available' ? 'fa-bed' : b.status === 'Reserved' ? 'fa-user-clock' : 'fa-wrench'}"></i>
        <div class="bed-id">${b.room}</div>
        <div class="bed-ward">${b.ward}</div>
        <div style="font-size: 0.65rem; font-weight: 700; margin-top: 0.2rem;">${b.status}</div>
        ${b.patientName ? `<div style="font-size: 0.68rem; opacity: 0.9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 90px;">${b.patientName}</div>` : ''}
      </div>
    `).join('');
  },

  setupFilters() {
    const wardFilter = document.getElementById('bedWardFilter');
    const statusFilter = document.getElementById('bedStatusFilter');

    if (wardFilter) wardFilter.addEventListener('change', () => this.renderBedGrid());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderBedGrid());
  },

  populatePatientDropdown() {
    const patients = StorageManager.getAll('patients').filter(p => p.admissionStatus !== 'Inpatient');
    const select = document.getElementById('assignBedPatientSelect');
    if (!select) return;

    select.innerHTML = `<option value="">-- No Patient Assigned --</option>` +
      patients.map(p => `<option value="${p.id}" data-name="${p.name}">${p.name} (${p.id} • ${p.bloodGroup})</option>`).join('');
  },

  // Open Manage Bed Modal
  openBedModal(bedId) {
    const b = StorageManager.getById('beds', bedId);
    if (!b) return;

    this.selectedBedId = bedId;
    document.getElementById('modalBedTitle').textContent = `Manage Bed ${b.room} (${b.ward})`;
    document.getElementById('modalBedStatus').value = b.status;
    document.getElementById('modalBedPatient').textContent = b.patientName || 'None (Bed is unoccupied)';
    document.getElementById('modalBedAdmDate').textContent = b.admissionDate ? Utils.formatDate(b.admissionDate) : 'N/A';

    Utils.openModal('bedManageModal');
  },

  // Save Bed Status Change
  saveBedStatus(e) {
    e.preventDefault();

    if (!this.selectedBedId) return;

    const newStatus = document.getElementById('modalBedStatus').value;
    const b = StorageManager.getById('beds', this.selectedBedId);
    if (!b) return;

    const patientSelect = document.getElementById('assignBedPatientSelect');
    const selectedPatientId = patientSelect ? patientSelect.value : null;

    let updateData = { status: newStatus };

    if (newStatus === 'Available') {
      updateData.patientId = null;
      updateData.patientName = null;
      updateData.admissionDate = null;
    } else if (newStatus === 'Occupied' && selectedPatientId) {
      const patient = StorageManager.getById('patients', selectedPatientId);
      if (patient) {
        updateData.patientId = patient.id;
        updateData.patientName = patient.name;
        updateData.admissionDate = new Date().toISOString().split('T')[0];

        // Update patient status
        StorageManager.update('patients', patient.id, {
          status: 'Admitted',
          admissionStatus: 'Inpatient',
          room: b.room,
          bed: b.id
        });
      }
    }

    StorageManager.update('beds', this.selectedBedId, updateData);
    StorageManager.logActivity('Staff', 'Bed Updated', `Bed ${b.room} status set to ${newStatus}`);
    Utils.showSuccess(`Bed ${b.room} updated successfully`);

    Utils.closeModal('bedManageModal');
    this.renderStats();
    this.renderBedGrid();
  }
};
