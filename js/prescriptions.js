/**
 * MEDI CLOUD — Prescriptions Module Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Prescriptions.init();
});

const Prescriptions = {
  init() {
    this.renderPrescriptionsTable();
    this.populateDropdowns();
    this.setupFilters();
  },

  renderPrescriptionsTable() {
    const query = (document.getElementById('rxSearchInput')?.value || '').toLowerCase();
    let list = StorageManager.getAll('prescriptions');

    if (query) {
      list = list.filter(r => r.patientName.toLowerCase().includes(query) || r.doctorName.toLowerCase().includes(query) || r.diagnosis.toLowerCase().includes(query) || r.id.toLowerCase().includes(query));
    }

    const tbody = document.getElementById('rxTableBody');
    const badge = document.getElementById('rxCountBadge');
    if (badge) badge.textContent = `${list.length} Prescriptions`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7">
            <div class="empty-state">
              <div class="empty-state-icon"><i class="fa-solid fa-prescription"></i></div>
              <div class="empty-state-title">No prescriptions found</div>
              <div class="empty-state-text">Create a new digital prescription for an outpatient or inpatient.</div>
              <button class="btn btn-primary btn-sm" onclick="Prescriptions.openCreateModal()"><i class="fa-solid fa-plus"></i> Create Prescription</button>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map(r => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${r.id}</span></td>
        <td>
          <div style="font-weight: 700; color: var(--text-main);">${r.patientName}</div>
          <div class="table-cell-subtext">${r.patientId}</div>
        </td>
        <td><div style="font-weight: 600;">${r.doctorName}</div></td>
        <td><span style="font-weight: 700; color: var(--teal-600);">${r.diagnosis}</span></td>
        <td>
          <div style="font-size: 0.8rem; line-height: 1.3;">
            ${r.medicines.map(m => `<div>• <b>${m.name}</b> (${m.dosage}, ${m.frequency})</div>`).join('')}
          </div>
        </td>
        <td>${Utils.formatDate(r.date)}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-primary btn-sm" onclick="Prescriptions.openPrintView('${r.id}')" title="Print Prescription">
              <i class="fa-solid fa-print"></i> Print Rx
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  setupFilters() {
    const searchInput = document.getElementById('rxSearchInput');
    if (searchInput) searchInput.addEventListener('input', () => this.renderPrescriptionsTable());
  },

  populateDropdowns() {
    const patients = StorageManager.getAll('patients');
    const doctors = StorageManager.getAll('doctors');

    const patientSelect = document.getElementById('rxPatientSelect');
    if (patientSelect) {
      patientSelect.innerHTML = patients.map(p => `<option value="${p.id}" data-name="${p.name}">${p.name} (${p.id})</option>`).join('');
    }

    const docSelect = document.getElementById('rxDoctorSelect');
    if (docSelect) {
      docSelect.innerHTML = doctors.map(d => `<option value="${d.name}" data-id="${d.id}">${d.name} (${d.department})</option>`).join('');
    }
  },

  // Open Create Prescription Modal
  openCreateModal() {
    document.getElementById('rxForm').reset();
    const container = document.getElementById('medRowsContainer');
    container.innerHTML = '';
    this.addMedicineRow(); // Start with 1 row
    Utils.openModal('createRxModal');
  },

  // Add Dynamic Medicine Row
  addMedicineRow() {
    const container = document.getElementById('medRowsContainer');
    if (!container) return;

    const rowId = 'medRow_' + Math.floor(Math.random() * 100000);
    const row = document.createElement('div');
    row.id = rowId;
    row.style.cssText = 'background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.85rem; margin-bottom: 0.75rem; position: relative;';

    row.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
        <span style="font-size: 0.8rem; font-weight: 700; color: var(--primary);">Medicine Item</span>
        <button type="button" class="btn btn-danger btn-sm" style="padding: 0.15rem 0.45rem; font-size: 0.7rem;" onclick="document.getElementById('${rowId}').remove()">&times; Remove</button>
      </div>
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">Medicine Name <span class="req">*</span></label>
          <input type="text" class="form-control med-name" placeholder="e.g. Paracetamol 500mg, Amlodipine 5mg" required>
        </div>
        <div class="form-group">
          <label class="form-label">Dosage <span class="req">*</span></label>
          <input type="text" class="form-control med-dosage" placeholder="e.g. 1 Tablet, 2 Puffs, 5ml" required>
        </div>
        <div class="form-group">
          <label class="form-label">Frequency <span class="req">*</span></label>
          <select class="form-control med-freq">
            <option value="Once daily (Morning)">Once daily (Morning)</option>
            <option value="Once daily (Night)">Once daily (Night)</option>
            <option value="Twice daily (BD)">Twice daily (BD)</option>
            <option value="Thrice daily (TDS)">Thrice daily (TDS)</option>
            <option value="SOS (As needed)">SOS (As needed for symptoms)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Duration <span class="req">*</span></label>
          <input type="text" class="form-control med-duration" placeholder="e.g. 5 Days, 1 Month" required>
        </div>
        <div class="form-group full-width">
          <label class="form-label">Special Instructions</label>
          <input type="text" class="form-control med-instructions" placeholder="e.g. After meals with warm water">
        </div>
      </div>
    `;

    container.appendChild(row);
  },

  // Save Prescription
  savePrescription(e) {
    e.preventDefault();

    const patientSelect = document.getElementById('rxPatientSelect');
    const selectedPatient = patientSelect.options[patientSelect.selectedIndex];
    const patientId = selectedPatient.value;
    const patientName = selectedPatient.getAttribute('data-name');

    const docSelect = document.getElementById('rxDoctorSelect');
    const selectedDoc = docSelect.options[docSelect.selectedIndex];
    const doctorName = selectedDoc.value;
    const doctorId = selectedDoc.getAttribute('data-id');

    const diagnosis = document.getElementById('rxDiagnosisInput').value.trim();
    const notes = document.getElementById('rxNotesInput').value.trim();

    // Extract medicine rows
    const rows = document.querySelectorAll('#medRowsContainer > div');
    const medicines = [];

    rows.forEach(row => {
      const name = row.querySelector('.med-name')?.value.trim();
      const dosage = row.querySelector('.med-dosage')?.value.trim();
      const frequency = row.querySelector('.med-freq')?.value;
      const duration = row.querySelector('.med-duration')?.value.trim();
      const instructions = row.querySelector('.med-instructions')?.value.trim();

      if (name && dosage) {
        medicines.push({ name, dosage, frequency, duration, instructions: instructions || 'After food' });
      }
    });

    if (medicines.length === 0) {
      Utils.showError('Please add at least one medicine to the prescription');
      return;
    }

    // Call relational storage operation
    const res = StorageManager.issuePrescription({
      patientId,
      patientName,
      doctorId,
      doctorName,
      diagnosis,
      medicines,
      notes
    });

    if (res.success) {
      Utils.showSuccess(`Prescription ${res.prescription.id} issued and deducted from pharmacy stock`);
      Utils.closeModal('createRxModal');
      this.renderPrescriptionsTable();
      this.openPrintView(res.prescription.id);
    }
  },

  // Open Printable Prescription Slip
  openPrintView(rxId) {
    const rx = StorageManager.getById('prescriptions', rxId);
    if (!rx) return;

    const patient = StorageManager.getById('patients', rx.patientId) || { age: 42, gender: 'Male', phone: '-' };
    const container = document.getElementById('rxPrintContainer');
    if (!container) return;

    container.innerHTML = `
      <div id="printableRxDoc" style="background: #ffffff; padding: 2.5rem; border: 1px solid var(--border-color); border-radius: var(--radius-md); font-family: 'Plus Jakarta Sans', sans-serif;">
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid var(--primary); padding-bottom: 1rem; margin-bottom: 1.5rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <img src="assets/images/logo.png" alt="Medi Cloud Logo" style="height: 48px; width: auto; object-fit: contain;">
            <div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">"Smarter Healthcare. Connected Care."</div>
              <div style="font-size: 0.75rem; color: var(--text-light); margin-top: 0.15rem;">Medical Enclave, Meerut, UP • Ph: +91 1800-000-0000</div>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 1.1rem; font-weight: 800; color: var(--text-main);">${rx.doctorName}</div>
            <div style="font-size: 0.8rem; color: var(--primary-700); font-weight: 600;">Consultant Specialist</div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">Reg. No: MCI-UP-29810</div>
          </div>
        </div>

        <!-- Patient Demographics -->
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.85rem; font-size: 0.85rem; margin-bottom: 1.5rem;">
          <div><b>Patient:</b> ${rx.patientName}</div>
          <div><b>Patient ID:</b> ${rx.patientId}</div>
          <div><b>Date:</b> ${Utils.formatDate(rx.date)}</div>
          <div><b>Age / Gender:</b> ${patient.age} Yrs / ${patient.gender}</div>
          <div><b>Contact:</b> ${patient.phone}</div>
          <div><b>Diagnosis:</b> <span style="font-weight: 700; color: var(--primary);">${rx.diagnosis}</span></div>
        </div>

        <!-- Rx Symbol & Medicines Table -->
        <div style="margin-bottom: 1.5rem;">
          <div style="font-family: serif; font-size: 2.2rem; font-weight: bold; color: var(--primary); margin-bottom: 0.5rem; line-height: 1;">℞</div>
          <table style="width: 100%; border-collapse: collapse; font-size: 0.875rem;">
            <thead>
              <tr style="border-bottom: 1px solid var(--border-color); background: #f8fafc; text-align: left;">
                <th style="padding: 0.6rem 0.85rem;">Medicine / Drug Name</th>
                <th style="padding: 0.6rem 0.85rem;">Dosage</th>
                <th style="padding: 0.6rem 0.85rem;">Frequency</th>
                <th style="padding: 0.6rem 0.85rem;">Duration</th>
                <th style="padding: 0.6rem 0.85rem;">Instructions</th>
              </tr>
            </thead>
            <tbody>
              ${rx.medicines.map(m => `
                <tr style="border-bottom: 1px solid var(--border-light);">
                  <td style="padding: 0.75rem 0.85rem; font-weight: 700; color: var(--text-main);">${m.name}</td>
                  <td style="padding: 0.75rem 0.85rem;">${m.dosage}</td>
                  <td style="padding: 0.75rem 0.85rem;">${m.frequency}</td>
                  <td style="padding: 0.75rem 0.85rem;">${m.duration}</td>
                  <td style="padding: 0.75rem 0.85rem; color: var(--text-muted);">${m.instructions}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <!-- Notes -->
        ${rx.notes ? `
          <div style="background: #ffffff; border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.85rem; font-size: 0.825rem; margin-bottom: 2rem;">
            <b>Physician's Advice & Diet:</b> ${rx.notes}
          </div>
        ` : ''}

        <!-- Signature -->
        <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 2rem; border-top: 1px solid var(--border-color);">
          <div style="font-size: 0.75rem; color: var(--text-muted);">
            Generated via Medi Cloud Digital Prescription Suite.<br>Dispense only as directed.
          </div>
          <div style="text-align: right;">
            <div style="font-family: cursive; font-size: 1.2rem; color: var(--primary-900);">${rx.doctorName}</div>
            <div style="font-weight: 700; font-size: 0.85rem;">Doctor's Signature</div>
          </div>
        </div>
      </div>
    `;

    Utils.openModal('printRxModal');
  }
};
