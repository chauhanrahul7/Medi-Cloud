/**
 * MEDI CLOUD — Medical Records & EHR Timeline Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  MedicalRecords.init();
});

const MedicalRecords = {
  selectedPatientId: 'MC-P-1001',

  init() {
    this.populatePatientSelector();
    this.renderPatientRecord();
  },

  // Populate Patient dropdown selector
  populatePatientSelector() {
    const patients = StorageManager.getAll('patients');
    const select = document.getElementById('recordPatientSelect');
    if (!select) return;

    select.innerHTML = patients.map(p => `
      <option value="${p.id}" ${p.id === this.selectedPatientId ? 'selected' : ''}>
        ${p.name} (${p.id} • ${p.bloodGroup} • ${p.department})
      </option>
    `).join('');

    select.addEventListener('change', (e) => {
      this.selectedPatientId = e.target.value;
      this.renderPatientRecord();
    });
  },

  // Render Full EHR Record for Selected Patient
  renderPatientRecord() {
    const patient = StorageManager.getById('patients', this.selectedPatientId);
    if (!patient) return;

    // 1. Patient Header Info
    const headerEl = document.getElementById('patientRecordHeader');
    if (headerEl) {
      headerEl.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <div class="user-avatar" style="width: 52px; height: 52px; font-size: 1.3rem;">
              ${patient.name.charAt(0)}
            </div>
            <div>
              <div style="font-size: 1.35rem; font-weight: 800; color: var(--text-main);">${patient.name}</div>
              <div style="font-size: 0.825rem; color: var(--text-muted);">
                Patient ID: <b>${patient.id}</b> • ${patient.age} Yrs / ${patient.gender} • Blood Group: <b style="color: var(--danger);">${patient.bloodGroup}</b> • Phone: ${patient.phone}
              </div>
            </div>
          </div>
          <div style="display: flex; gap: 0.5rem; align-items: center;">
            ${Utils.getStatusBadge(patient.status)}
            <button class="btn btn-primary btn-sm" onclick="MedicalRecords.openAddRecordModal()">
              <i class="fa-solid fa-plus"></i> Add Consultation Entry
            </button>
          </div>
        </div>
      `;
    }

    // 2. Vitals Box
    const vitals = patient.vitals || { bp: '120/80', hr: 72, temp: 98.4, spo2: 98, rr: 16, weight: 70, height: 170 };
    const isBpAbnormal = vitals.bp && (parseInt(vitals.bp.split('/')[0]) > 135 || parseInt(vitals.bp.split('/')[1]) > 88);
    const isSpo2Abnormal = vitals.spo2 < 95;

    const vitalsEl = document.getElementById('patientRecordVitals');
    if (vitalsEl) {
      vitalsEl.innerHTML = `
        <div class="vitals-grid">
          <div class="vital-card ${isBpAbnormal ? 'abnormal' : ''}">
            <div class="vital-title">Blood Pressure</div>
            <div class="vital-val">${vitals.bp}</div>
            <div class="vital-unit">mmHg ${isBpAbnormal ? '⚠ Elevated' : ''}</div>
          </div>
          <div class="vital-card">
            <div class="vital-title">Heart Rate</div>
            <div class="vital-val">${vitals.hr}</div>
            <div class="vital-unit">bpm (Pulse)</div>
          </div>
          <div class="vital-card">
            <div class="vital-title">Body Temp</div>
            <div class="vital-val">${vitals.temp}°F</div>
            <div class="vital-unit">Oral Core</div>
          </div>
          <div class="vital-card ${isSpo2Abnormal ? 'abnormal' : ''}">
            <div class="vital-title">Oxygen SpO2</div>
            <div class="vital-val">${vitals.spo2}%</div>
            <div class="vital-unit">${isSpo2Abnormal ? '⚠ Low Saturation' : 'Adequate'}</div>
          </div>
          <div class="vital-card">
            <div class="vital-title">Respiratory Rate</div>
            <div class="vital-val">${vitals.rr || 16}</div>
            <div class="vital-unit">breaths/min</div>
          </div>
          <div class="vital-card">
            <div class="vital-title">Weight / Height</div>
            <div class="vital-val">${vitals.weight || 70} kg</div>
            <div class="vital-unit">${vitals.height || 170} cm</div>
          </div>
        </div>
      `;
    }

    // 3. Clinical Timeline (Aggregated from Prescriptions, Lab Reports, Appointments, and Admissions)
    const prescriptions = StorageManager.getAll('prescriptions').filter(r => r.patientId === patient.id);
    const labs = StorageManager.getAll('labReports').filter(l => l.patientId === patient.id);
    const admissions = StorageManager.getAll('admissions').filter(a => a.patientId === patient.id);

    const timelineContainer = document.getElementById('patientTimelineContainer');
    if (!timelineContainer) return;

    let timelineEvents = [];

    // Add Prescriptions to timeline
    prescriptions.forEach(rx => {
      timelineEvents.push({
        date: rx.date,
        type: 'Prescription',
        marker: 'purple',
        icon: 'fa-prescription-bottle-medical',
        title: `Digital Prescription Issued (${rx.id})`,
        doctor: rx.doctorName,
        details: `Diagnosis: <b>${rx.diagnosis}</b><br>Medicines: ${rx.medicines.map(m => `${m.name} (${m.dosage}, ${m.frequency})`).join(' • ')}`,
        notes: rx.notes
      });
    });

    // Add Labs to timeline
    labs.forEach(l => {
      timelineEvents.push({
        date: l.reportDate || l.sampleDate,
        type: 'Laboratory',
        marker: 'green',
        icon: 'fa-vial',
        title: `Diagnostic Lab Test: ${l.testName} (${l.id})`,
        doctor: l.doctorName,
        details: `Result: <b>${l.result}</b><br>Reference Range: ${l.referenceRange}`,
        notes: `Status: ${l.status} • Verified by ${l.verifiedBy || 'Pathologist'}`
      });
    });

    // Add Admissions to timeline
    admissions.forEach(adm => {
      timelineEvents.push({
        date: adm.admissionDate,
        type: 'Inpatient Admission',
        marker: 'red',
        icon: 'fa-bed-pulse',
        title: `Inpatient Admission to ${adm.ward} (${adm.room})`,
        doctor: adm.doctorName,
        details: `Admission Reason: <b>${adm.reason}</b> • Bed: ${adm.bed}`,
        notes: `Attendant: ${adm.attendant || '-'}`
      });
    });

    // Add baseline consultation
    timelineEvents.push({
      date: patient.registrationDate || '2026-08-01',
      type: 'Initial Consultation',
      marker: 'blue',
      icon: 'fa-user-doctor',
      title: `Initial Hospital Registration & Consultation`,
      doctor: patient.doctor,
      details: `Provisional Diagnosis: <b>${patient.currentDiagnosis || 'General OPD assessment'}</b>`,
      notes: `Allergies: ${patient.allergies || 'None'} • Chronic history: ${patient.existingConditions || 'None'}`
    });

    // Sort descending by date
    timelineEvents.sort((a, b) => new Date(b.date) - new Date(a.date));

    timelineContainer.innerHTML = `
      <div class="timeline">
        ${timelineEvents.map(ev => `
          <div class="timeline-item">
            <div class="timeline-marker ${ev.marker}"></div>
            <div class="timeline-content">
              <div class="timeline-header">
                <div class="timeline-title">
                  <i class="fa-solid ${ev.icon}" style="margin-right: 0.4rem; color: var(--primary);"></i>
                  ${ev.title}
                </div>
                <div class="timeline-date">${Utils.formatDate(ev.date)}</div>
              </div>
              <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.4rem;">
                <b>Attending Physician:</b> ${ev.doctor}
              </div>
              <div style="font-size: 0.85rem; color: var(--text-main); margin-bottom: 0.4rem; line-height: 1.4;">
                ${ev.details}
              </div>
              ${ev.notes ? `
                <div style="background: var(--bg-app); padding: 0.5rem 0.75rem; border-radius: var(--radius-sm); font-size: 0.78rem; color: var(--text-muted);">
                  <b>Clinical Notes:</b> ${ev.notes}
                </div>
              ` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  },

  // Open Add Record Modal
  openAddRecordModal() {
    const patient = StorageManager.getById('patients', this.selectedPatientId);
    if (!patient) return;

    document.getElementById('addRecordPatientName').textContent = `${patient.name} (${patient.id})`;
    document.getElementById('addRecordDoctorInput').value = patient.doctor;
    document.getElementById('addRecordDateInput').value = new Date().toISOString().split('T')[0];
    document.getElementById('addRecordDiagnosisInput').value = patient.currentDiagnosis || '';

    Utils.openModal('addRecordModal');
  },

  // Save Record
  saveRecord(e) {
    e.preventDefault();

    const patient = StorageManager.getById('patients', this.selectedPatientId);
    if (!patient) return;

    const doctorName = document.getElementById('addRecordDoctorInput').value;
    const diagnosis = document.getElementById('addRecordDiagnosisInput').value;
    const notes = document.getElementById('addRecordNotesInput').value;
    const date = document.getElementById('addRecordDateInput').value;

    const bp = document.getElementById('addRecordBp').value || patient.vitals?.bp || '120/80';
    const hr = parseInt(document.getElementById('addRecordHr').value) || patient.vitals?.hr || 72;
    const temp = parseFloat(document.getElementById('addRecordTemp').value) || patient.vitals?.temp || 98.4;
    const spo2 = parseInt(document.getElementById('addRecordSpo2').value) || patient.vitals?.spo2 || 98;

    // Update patient vitals & diagnosis
    StorageManager.update('patients', this.selectedPatientId, {
      currentDiagnosis: diagnosis,
      vitals: { ...patient.vitals, bp, hr, temp, spo2 }
    });

    // Create prescription or clinical log
    StorageManager.logActivity('Doctor', 'Clinical Note Added', `Added medical consultation record for ${patient.name}`);
    Utils.showSuccess(`Clinical consultation saved for ${patient.name}`);

    Utils.closeModal('addRecordModal');
    this.renderPatientRecord();
  }
};
