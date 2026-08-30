/**
 * MEDI CLOUD — Patients Module Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Patients.init();
});

const Patients = {
  editingId: null,

  init() {
    this.renderPatientsTable();
    this.populateDoctorDropdown();
    this.setupFilters();
  },

  // Render Table
  renderPatientsTable() {
    const query = (document.getElementById('patientSearchInput')?.value || '').toLowerCase();
    const deptFilter = document.getElementById('patientDeptFilter')?.value || 'ALL';
    const statusFilter = document.getElementById('patientStatusFilter')?.value || 'ALL';

    let list = StorageManager.getAll('patients');

    // Filter
    if (query) {
      list = list.filter(p => p.name.toLowerCase().includes(query) || p.id.toLowerCase().includes(query) || p.phone.includes(query));
    }
    if (deptFilter !== 'ALL') {
      list = list.filter(p => p.department === deptFilter);
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(p => p.status === statusFilter);
    }

    const tbody = document.getElementById('patientsTableBody');
    const countBadge = document.getElementById('patientCountBadge');
    if (countBadge) countBadge.textContent = `${list.length} Patients`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="10">
            <div class="empty-state">
              <div class="empty-state-icon"><i class="fa-solid fa-user-slash"></i></div>
              <div class="empty-state-title">No patients found</div>
              <div class="empty-state-text">Try adjusting your search criteria or register a new patient.</div>
              <button class="btn btn-primary btn-sm" onclick="Patients.openAddModal()"><i class="fa-solid fa-user-plus"></i> Register Patient</button>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map(p => `
      <tr>
        <td>
          <span style="font-weight: 800; color: var(--primary-700);">${p.id}</span>
        </td>
        <td>
          <div class="table-avatar-cell">
            <div class="table-avatar">${p.name.charAt(0)}</div>
            <div>
              <div style="font-weight: 700; cursor: pointer; color: var(--primary-700);" onclick="Patients.viewProfile('${p.id}')">${p.name}</div>
              <div class="table-cell-subtext">${p.email || 'No email registered'}</div>
            </div>
          </div>
        </td>
        <td>${p.age} Yrs / ${p.gender}</td>
        <td><b>${p.bloodGroup || 'O+'}</b></td>
        <td>${p.phone}</td>
        <td>
          <div style="font-weight: 600;">${p.doctor || 'Unassigned'}</div>
          <div class="table-cell-subtext">${p.department || 'General'}</div>
        </td>
        <td>${Utils.getStatusBadge(p.status)}</td>
        <td>${Utils.formatDate(p.registrationDate)}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-secondary btn-sm" onclick="Patients.viewProfile('${p.id}')" title="View Digital Profile">
              <i class="fa-solid fa-id-card" style="color: var(--primary);"></i>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="Patients.openEditModal('${p.id}')" title="Edit Patient">
              <i class="fa-solid fa-pen-to-square" style="color: var(--teal-600);"></i>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="Patients.deletePatient('${p.id}')" title="Delete">
              <i class="fa-solid fa-trash" style="color: var(--danger);"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  // Setup search & filters
  setupFilters() {
    const searchInput = document.getElementById('patientSearchInput');
    const deptFilter = document.getElementById('patientDeptFilter');
    const statusFilter = document.getElementById('patientStatusFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderPatientsTable());
    if (deptFilter) deptFilter.addEventListener('change', () => this.renderPatientsTable());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderPatientsTable());
  },

  // Populate doctor select options in modal
  populateDoctorDropdown() {
    const doctors = StorageManager.getAll('doctors');
    const select = document.getElementById('patientDoctorInput');
    if (!select) return;

    select.innerHTML = doctors.map(d => `<option value="${d.name}" data-dept="${d.department}">${d.name} (${d.department})</option>`).join('');
  },

  // Open Add Patient Modal
  openAddModal() {
    this.editingId = null;
    document.getElementById('patientModalTitle').innerHTML = `<i class="fa-solid fa-user-plus"></i> Register New Patient`;
    document.getElementById('patientForm').reset();
    document.getElementById('patientRegDateInput').value = new Date().toISOString().split('T')[0];
    Utils.openModal('patientModal');
  },

  // Open Edit Patient Modal
  openEditModal(id) {
    const p = StorageManager.getById('patients', id);
    if (!p) return;

    this.editingId = id;
    document.getElementById('patientModalTitle').innerHTML = `<i class="fa-solid fa-pen-to-square"></i> Edit Patient Record (${p.id})`;

    document.getElementById('patientNameInput').value = p.name;
    document.getElementById('patientAgeInput').value = p.age;
    document.getElementById('patientGenderInput').value = p.gender;
    document.getElementById('patientPhoneInput').value = p.phone;
    document.getElementById('patientEmailInput').value = p.email || '';
    document.getElementById('patientBloodGroupInput').value = p.bloodGroup;
    document.getElementById('patientAddressInput').value = p.address || '';
    document.getElementById('patientEmergencyContactInput').value = p.emergencyContact || '';
    document.getElementById('patientDoctorInput').value = p.doctor;
    document.getElementById('patientDeptInput').value = p.department;
    document.getElementById('patientStatusInput').value = p.status;
    document.getElementById('patientDiagnosisInput').value = p.currentDiagnosis || '';
    document.getElementById('patientAllergiesInput').value = p.allergies || '';
    document.getElementById('patientConditionsInput').value = p.existingConditions || '';
    document.getElementById('patientRegDateInput').value = p.registrationDate || new Date().toISOString().split('T')[0];

    // Vitals
    if (p.vitals) {
      document.getElementById('patientBpInput').value = p.vitals.bp || '';
      document.getElementById('patientHrInput').value = p.vitals.hr || '';
      document.getElementById('patientTempInput').value = p.vitals.temp || '';
      document.getElementById('patientSpo2Input').value = p.vitals.spo2 || '';
    }

    Utils.openModal('patientModal');
  },

  // Save Patient
  savePatient(e) {
    e.preventDefault();

    const name = document.getElementById('patientNameInput').value.trim();
    const age = parseInt(document.getElementById('patientAgeInput').value);
    const gender = document.getElementById('patientGenderInput').value;
    const phone = document.getElementById('patientPhoneInput').value.trim();
    const email = document.getElementById('patientEmailInput').value.trim();
    const bloodGroup = document.getElementById('patientBloodGroupInput').value;
    const address = document.getElementById('patientAddressInput').value.trim();
    const emergencyContact = document.getElementById('patientEmergencyContactInput').value.trim();
    const doctor = document.getElementById('patientDoctorInput').value;
    const department = document.getElementById('patientDeptInput').value;
    const status = document.getElementById('patientStatusInput').value;
    const currentDiagnosis = document.getElementById('patientDiagnosisInput').value.trim();
    const allergies = document.getElementById('patientAllergiesInput').value.trim();
    const existingConditions = document.getElementById('patientConditionsInput').value.trim();
    const registrationDate = document.getElementById('patientRegDateInput').value;

    const vitals = {
      bp: document.getElementById('patientBpInput').value.trim() || '120/80',
      hr: parseInt(document.getElementById('patientHrInput').value) || 72,
      temp: parseFloat(document.getElementById('patientTempInput').value) || 98.4,
      spo2: parseInt(document.getElementById('patientSpo2Input').value) || 98,
      rr: 16,
      weight: 70,
      height: 170
    };

    if (this.editingId) {
      // Update
      StorageManager.update('patients', this.editingId, {
        name, age, gender, phone, email, bloodGroup, address, emergencyContact,
        doctor, department, status, currentDiagnosis, allergies, existingConditions,
        registrationDate, vitals
      });
      StorageManager.logActivity('Admin', 'Patient Updated', `Updated patient record for ${name} (${this.editingId})`);
      Utils.showSuccess(`Patient record ${this.editingId} updated successfully`);
    } else {
      // Create new
      const newId = 'MC-P-' + Math.floor(1021 + Math.random() * 8000);
      const newPatient = {
        id: newId,
        name, age, gender, phone, email, bloodGroup, address, emergencyContact,
        doctor, department, status, currentDiagnosis, allergies, existingConditions,
        registrationDate, vitals, admissionStatus: 'Outpatient'
      };
      StorageManager.create('patients', newPatient);
      StorageManager.logActivity('Admin', 'Patient Registered', `Registered new patient ${name} (${newId})`);
      StorageManager.addNotification('New Patient Registered', `${name} registered under ${department}`, 'info', 'patients.html');
      Utils.showSuccess(`Patient ${name} registered with ID ${newId}`);
    }

    Utils.closeModal('patientModal');
    this.renderPatientsTable();
  },

  // Delete Patient
  deletePatient(id) {
    const p = StorageManager.getById('patients', id);
    if (!p) return;

    if (confirm(`Are you sure you want to delete patient record ${p.name} (${p.id})?`)) {
      StorageManager.delete('patients', id);
      StorageManager.logActivity('Admin', 'Patient Deleted', `Deleted patient record ${p.name} (${id})`);
      Utils.showSuccess(`Patient ${p.name} removed from system`);
      this.renderPatientsTable();
    }
  },

  // View Digital Patient Profile Modal
  viewProfile(id) {
    const p = StorageManager.getById('patients', id);
    if (!p) return;

    const modalBody = document.getElementById('patientProfileBody');
    if (!modalBody) return;

    const vitals = p.vitals || { bp: '120/80', hr: 72, temp: 98.4, spo2: 98, rr: 16, weight: 70, height: 170 };
    const isSpo2Abnormal = vitals.spo2 < 95;
    const isBpAbnormal = vitals.bp && (parseInt(vitals.bp.split('/')[0]) > 135 || parseInt(vitals.bp.split('/')[1]) > 88);

    modalBody.innerHTML = `
      <div id="printablePatientCard">
        <!-- Patient Header Card -->
        <div style="background: linear-gradient(135deg, #0284c7, #0369a1); color: #ffffff; padding: 1.5rem; border-radius: var(--radius-md); margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <div style="width: 56px; height: 56px; border-radius: var(--radius-full); background: #ffffff; color: var(--primary-700); font-weight: 800; font-size: 1.4rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.2);">
              ${p.name.charAt(0)}
            </div>
            <div>
              <div style="font-size: 1.35rem; font-weight: 800;">${p.name}</div>
              <div style="font-size: 0.85rem; opacity: 0.9;">Patient ID: <b>${p.id}</b> • Registered: ${Utils.formatDate(p.registrationDate)}</div>
            </div>
          </div>
          <div style="text-align: right;">
            <span class="badge" style="background: #ffffff; color: var(--primary-700); font-weight: 800; font-size: 0.85rem; padding: 0.35rem 0.85rem;">
              ${p.status}
            </span>
            <div style="font-size: 0.75rem; opacity: 0.85; margin-top: 0.35rem;">Admission: ${p.admissionStatus || 'Outpatient'} ${p.room ? `(${p.room})` : ''}</div>
          </div>
        </div>

        <!-- Vitals Metrics Grid -->
        <div style="margin-bottom: 1.5rem;">
          <div style="font-weight: 700; font-size: 0.9rem; margin-bottom: 0.65rem; color: var(--text-main);">
            <i class="fa-solid fa-heart-pulse" style="color: var(--danger);"></i> Latest Recorded Vital Signs
          </div>
          <div class="vitals-grid">
            <div class="vital-card ${isBpAbnormal ? 'abnormal' : ''}">
              <div class="vital-title">Blood Pressure</div>
              <div class="vital-val">${vitals.bp}</div>
              <div class="vital-unit">mmHg ${isBpAbnormal ? '⚠ High' : ''}</div>
            </div>
            <div class="vital-card">
              <div class="vital-title">Heart Rate</div>
              <div class="vital-val">${vitals.hr}</div>
              <div class="vital-unit">bpm (Normal)</div>
            </div>
            <div class="vital-card">
              <div class="vital-title">Temperature</div>
              <div class="vital-val">${vitals.temp}°F</div>
              <div class="vital-unit">Oral</div>
            </div>
            <div class="vital-card ${isSpo2Abnormal ? 'abnormal' : ''}">
              <div class="vital-title">SpO2 Oxygen</div>
              <div class="vital-val">${vitals.spo2}%</div>
              <div class="vital-unit">${isSpo2Abnormal ? '⚠ Low Oxygen' : 'Normal'}</div>
            </div>
            <div class="vital-card">
              <div class="vital-title">Weight</div>
              <div class="vital-val">${vitals.weight || 70}</div>
              <div class="vital-unit">kg</div>
            </div>
          </div>
        </div>

        <!-- Personal & Medical Tabs/Grid -->
        <div class="form-grid" style="gap: 1.5rem; margin-bottom: 1.5rem;">
          <!-- Left: Personal Demographics -->
          <div class="card" style="border: 1px solid var(--border-color); box-shadow: none;">
            <div class="card-header" style="padding: 0.85rem 1.15rem;">
              <div class="card-title" style="font-size: 0.95rem;"><i class="fa-solid fa-id-card"></i> Personal Information</div>
            </div>
            <div class="card-body" style="padding: 1.15rem; font-size: 0.85rem; display: flex; flex-direction: column; gap: 0.6rem;">
              <div><b>Age / Gender:</b> ${p.age} Years / ${p.gender}</div>
              <div><b>Blood Group:</b> <span class="badge badge-danger">${p.bloodGroup}</span></div>
              <div><b>Primary Phone:</b> ${p.phone}</div>
              <div><b>Email:</b> ${p.email || '-'}</div>
              <div><b>Residential Address:</b> ${p.address || '-'}</div>
              <div><b>Emergency Contact:</b> ${p.emergencyContact || '-'}</div>
            </div>
          </div>

          <!-- Right: Clinical Diagnosis & History -->
          <div class="card" style="border: 1px solid var(--border-color); box-shadow: none;">
            <div class="card-header" style="padding: 0.85rem 1.15rem;">
              <div class="card-title" style="font-size: 0.95rem;"><i class="fa-solid fa-stethoscope"></i> Clinical Diagnosis & History</div>
            </div>
            <div class="card-body" style="padding: 1.15rem; font-size: 0.85rem; display: flex; flex-direction: column; gap: 0.6rem;">
              <div><b>Assigned Doctor:</b> ${p.doctor} (${p.department})</div>
              <div><b>Current Diagnosis:</b> <span style="font-weight: 700; color: var(--primary-700);">${p.currentDiagnosis || 'General checkup'}</span></div>
              <div><b>Known Allergies:</b> <span style="color: var(--danger); font-weight: 600;">${p.allergies || 'None reported'}</span></div>
              <div><b>Chronic Medical History:</b> ${p.existingConditions || 'None'}</div>
              <div><b>Ward / Room / Bed:</b> ${p.room ? `${p.room} • ${p.bed}` : 'Outpatient (No bed allocated)'}</div>
            </div>
          </div>
        </div>
      </div>
    `;

    // Setup action buttons in modal footer
    const modalFooter = document.getElementById('patientProfileFooter');
    if (modalFooter) {
      modalFooter.innerHTML = `
        <button class="btn btn-secondary" onclick="Utils.printElement('printablePatientCard')">
          <i class="fa-solid fa-print"></i> Print Patient Card
        </button>
        <a href="medical-records.html" class="btn btn-outline-primary">
          <i class="fa-solid fa-notes-medical"></i> Medical Records
        </a>
        <a href="prescriptions.html" class="btn btn-outline-primary">
          <i class="fa-solid fa-prescription-bottle-medical"></i> Prescriptions
        </a>
        <a href="billing.html" class="btn btn-primary">
          <i class="fa-solid fa-receipt"></i> Billing
        </a>
      `;
    }

    Utils.openModal('patientProfileModal');
  }
};
