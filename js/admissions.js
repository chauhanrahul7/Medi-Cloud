/**
 * MEDI CLOUD — Inpatient Admissions Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Admissions.init();
});

const Admissions = {
  init() {
    this.renderAdmissionsTable();
    this.populateDropdowns();
    this.setupFilters();
  },

  renderAdmissionsTable() {
    const query = (document.getElementById('admSearchInput')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('admStatusFilter')?.value || 'ALL';
    const wardFilter = document.getElementById('admWardFilter')?.value || 'ALL';

    let list = StorageManager.getAll('admissions');

    if (query) {
      list = list.filter(a => a.patientName.toLowerCase().includes(query) || a.doctorName.toLowerCase().includes(query) || a.id.toLowerCase().includes(query));
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(a => a.status === statusFilter);
    }
    if (wardFilter !== 'ALL') {
      list = list.filter(a => a.ward === wardFilter);
    }

    const tbody = document.getElementById('admTableBody');
    const badge = document.getElementById('admCountBadge');
    if (badge) badge.textContent = `${list.length} Inpatient Admissions`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><div class="empty-state-title">No inpatient admissions found</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(a => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${a.id}</span></td>
        <td>
          <div style="font-weight: 700; color: var(--text-main);">${a.patientName}</div>
          <div class="table-cell-subtext">${a.patientId}</div>
        </td>
        <td>
          <div style="font-weight: 600;">${a.doctorName}</div>
          <div class="table-cell-subtext">${a.department}</div>
        </td>
        <td>
          <div style="font-weight: 700; color: var(--teal-700);">${a.ward}</div>
          <div class="table-cell-subtext">${a.room} • ${a.bed}</div>
        </td>
        <td>${Utils.formatDate(a.admissionDate)}</td>
        <td><div style="max-width: 220px; font-size: 0.8rem; color: var(--text-muted);">${a.reason}</div></td>
        <td><div style="font-size: 0.78rem;">${a.attendant || '-'}</div></td>
        <td>${Utils.getStatusBadge(a.status)}</td>
        <td>
          <div class="table-actions">
            ${a.status !== 'Discharged' ? `
              <a href="discharge.html?admId=${a.id}" class="btn btn-secondary btn-sm" title="Initiate Discharge">
                <i class="fa-solid fa-file-invoice" style="color: var(--warning-dark);"></i> Discharge
              </a>
            ` : `
              <span class="badge badge-success">Discharged</span>
            `}
          </div>
        </td>
      </tr>
    `).join('');
  },

  setupFilters() {
    const searchInput = document.getElementById('admSearchInput');
    const statusFilter = document.getElementById('admStatusFilter');
    const wardFilter = document.getElementById('admWardFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderAdmissionsTable());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderAdmissionsTable());
    if (wardFilter) wardFilter.addEventListener('change', () => this.renderAdmissionsTable());
  },

  populateDropdowns() {
    const patients = StorageManager.getAll('patients').filter(p => p.admissionStatus !== 'Inpatient');
    const doctors = StorageManager.getAll('doctors');

    const patientSelect = document.getElementById('admPatientSelect');
    if (patientSelect) {
      patientSelect.innerHTML = patients.map(p => `<option value="${p.id}" data-name="${p.name}">${p.name} (${p.id} • ${p.bloodGroup})</option>`).join('');
    }

    const docSelect = document.getElementById('admDoctorSelect');
    if (docSelect) {
      docSelect.innerHTML = doctors.map(d => `<option value="${d.name}" data-dept="${d.department}">${d.name} (${d.department})</option>`).join('');
      docSelect.addEventListener('change', () => {
        const sel = docSelect.options[docSelect.selectedIndex];
        document.getElementById('admDeptInput').value = sel.getAttribute('data-dept') || 'General Medicine';
      });
    }

    this.updateAvailableBedsDropdown();
  },

  updateAvailableBedsDropdown() {
    const ward = document.getElementById('admWardSelect')?.value || 'ICU';
    const beds = StorageManager.getAll('beds').filter(b => b.ward === ward && b.status === 'Available');

    const bedSelect = document.getElementById('admBedSelect');
    if (bedSelect) {
      if (beds.length === 0) {
        bedSelect.innerHTML = `<option value="">No available beds in ${ward}</option>`;
      } else {
        bedSelect.innerHTML = beds.map(b => `<option value="${b.id}" data-room="${b.room}">${b.room} (Bed ID: ${b.id})</option>`).join('');
      }
    }
  },

  // Open Admit Modal
  openAdmitModal() {
    document.getElementById('admitForm').reset();
    document.getElementById('admDateInput').value = new Date().toISOString().split('T')[0];

    const docSelect = document.getElementById('admDoctorSelect');
    if (docSelect && docSelect.options.length > 0) {
      document.getElementById('admDeptInput').value = docSelect.options[0].getAttribute('data-dept') || 'Cardiology';
    }

    this.updateAvailableBedsDropdown();
    Utils.openModal('admitModal');
  },

  // Save Admission
  saveAdmission(e) {
    e.preventDefault();

    const patientSelect = document.getElementById('admPatientSelect');
    if (!patientSelect || patientSelect.options.length === 0) {
      Utils.showError('No non-admitted patients available to admit');
      return;
    }

    const patientId = patientSelect.value;
    const doctorName = document.getElementById('admDoctorSelect').value;
    const department = document.getElementById('admDeptInput').value;
    const ward = document.getElementById('admWardSelect').value;

    const bedSelect = document.getElementById('admBedSelect');
    const selectedBedOption = bedSelect.options[bedSelect.selectedIndex];
    if (!selectedBedOption || !selectedBedOption.value) {
      Utils.showError(`No available beds in ${ward}. Please select another ward or free up a bed.`);
      return;
    }

    const bedId = selectedBedOption.value;
    const room = selectedBedOption.getAttribute('data-room') || 'Room 101';
    const reason = document.getElementById('admReasonInput').value.trim() || 'Clinical inpatient treatment';
    const attendant = document.getElementById('admAttendantInput').value.trim();

    const res = StorageManager.admitPatient({
      patientId,
      doctorName,
      department,
      ward,
      room,
      bedId,
      reason,
      attendant
    });

    if (res.success) {
      Utils.showSuccess(`Patient admitted to ${ward} (${room}) with ID ${res.admission.id}`);
      Utils.closeModal('admitModal');
      this.renderAdmissionsTable();
      this.populateDropdowns();
    }
  }
};
