/**
 * MEDI CLOUD — Discharge Management & Summary Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Discharge.init();
});

const Discharge = {
  init() {
    this.renderDischargesTable();
    this.populateActiveInpatients();
    this.checkUrlParams();
  },

  // Check if routed with ?admId=...
  checkUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const admId = params.get('admId');
    if (admId) {
      this.openGenerateModal(admId);
    }
  },

  renderDischargesTable() {
    const list = StorageManager.getAll('discharges');
    const tbody = document.getElementById('dischargeTableBody');
    const badge = document.getElementById('dischargeCountBadge');
    if (badge) badge.textContent = `${list.length} Discharges`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-state-title">No discharge summaries generated</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(d => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${d.id}</span></td>
        <td>
          <div style="font-weight: 700; color: var(--text-main);">${d.patientName}</div>
          <div class="table-cell-subtext">${d.patientId}</div>
        </td>
        <td><span style="font-weight: 700; color: var(--teal-700);">${d.diagnosis}</span></td>
        <td><div style="max-width: 250px; font-size: 0.8rem; line-height: 1.3;">${d.summary}</div></td>
        <td>${Utils.formatDate(d.dischargeDate)}</td>
        <td><div style="font-size: 0.8rem; font-weight: 600; color: var(--primary);">${d.followUp || '-'}</div></td>
        <td>
          <div class="table-actions">
            <button class="btn btn-primary btn-sm" onclick="Discharge.printDischarge('${d.id}')" title="Print Official Summary">
              <i class="fa-solid fa-print"></i> Summary
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  populateActiveInpatients() {
    const admissions = StorageManager.getAll('admissions').filter(a => a.status !== 'Discharged');
    const select = document.getElementById('disPatientSelect');
    if (!select) return;

    if (admissions.length === 0) {
      select.innerHTML = `<option value="">No active inpatients in wards</option>`;
    } else {
      select.innerHTML = admissions.map(a => `<option value="${a.id}">${a.patientName} (${a.id} • ${a.ward} ${a.room})</option>`).join('');
      select.addEventListener('change', () => this.autoFillAdmissionData(select.value));
      this.autoFillAdmissionData(admissions[0].id);
    }
  },

  autoFillAdmissionData(admId) {
    const adm = StorageManager.getById('admissions', admId);
    if (!adm) return;

    document.getElementById('disDiagnosisInput').value = adm.reason || '';
    document.getElementById('disDateInput').value = new Date().toISOString().split('T')[0];
  },

  // Open Generate Modal
  openGenerateModal(preSelectedAdmId) {
    if (preSelectedAdmId) {
      const select = document.getElementById('disPatientSelect');
      if (select) {
        select.value = preSelectedAdmId;
        this.autoFillAdmissionData(preSelectedAdmId);
      }
    }
    Utils.openModal('dischargeModal');
  },

  // Save Discharge
  saveDischarge(e) {
    e.preventDefault();

    const select = document.getElementById('disPatientSelect');
    const admissionId = select.value;
    if (!admissionId) {
      Utils.showError('Please select an active inpatient admission');
      return;
    }

    const dischargeDate = document.getElementById('disDateInput').value;
    const diagnosis = document.getElementById('disDiagnosisInput').value.trim();
    const summary = document.getElementById('disSummaryInput').value.trim();
    const advice = document.getElementById('disAdviceInput').value.trim();
    const followUp = document.getElementById('disFollowUpInput').value.trim();

    const res = StorageManager.dischargePatient({
      admissionId,
      dischargeDate,
      diagnosis,
      summary,
      advice,
      followUp
    });

    if (res.success) {
      Utils.showSuccess(`Discharge summary generated with ID ${res.discharge.id}. Bed has been freed!`);
      Utils.closeModal('dischargeModal');
      this.renderDischargesTable();
      this.populateActiveInpatients();
      this.printDischarge(res.discharge.id);
    }
  },

  // Print Official Discharge Summary
  printDischarge(dischargeId) {
    const d = StorageManager.getById('discharges', dischargeId);
    if (!d) return;

    const patient = StorageManager.getById('patients', d.patientId) || { age: 45, gender: 'Male', phone: '-' };
    const container = document.getElementById('dischargePrintContainer');
    if (!container) return;

    container.innerHTML = `
      <div id="printableDischargeDoc" style="background: #ffffff; padding: 2.5rem; border: 1px solid var(--border-color); border-radius: var(--radius-md); font-family: 'Plus Jakarta Sans', sans-serif;">
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; border-bottom: 2px solid var(--primary); padding-bottom: 1rem; margin-bottom: 1.5rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <div style="width: 44px; height: 44px; border-radius: 8px; background: var(--primary); color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 1.4rem;">
              <i class="fa-solid fa-heart-pulse"></i>
            </div>
            <div>
              <div style="font-size: 1.4rem; font-weight: 800; color: var(--primary-900);">MEDI CLOUD HOSPITAL</div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">Inpatient Clinical Discharge & Treatment Summary</div>
            </div>
          </div>
          <div style="text-align: right; font-size: 0.8rem; color: var(--text-muted);">
            <div><b>Discharge ID:</b> ${d.id}</div>
            <div><b>Date:</b> ${Utils.formatDate(d.dischargeDate)}</div>
          </div>
        </div>

        <!-- Patient Demographics -->
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.75rem; background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.85rem; font-size: 0.85rem; margin-bottom: 1.5rem;">
          <div><b>Patient:</b> ${d.patientName}</div>
          <div><b>Patient ID:</b> ${d.patientId}</div>
          <div><b>Age / Gender:</b> ${patient.age} Yrs / ${patient.gender}</div>
          <div><b>Attending Doctor:</b> ${patient.doctor || 'Chief Medical Officer'}</div>
          <div><b>Department:</b> ${patient.department || 'Clinical Medicine'}</div>
          <div><b>Final Diagnosis:</b> <span style="font-weight: 700; color: var(--primary);">${d.diagnosis}</span></div>
        </div>

        <!-- Hospital Course & Clinical Summary -->
        <div style="margin-bottom: 1.5rem;">
          <div style="font-weight: 700; font-size: 0.95rem; margin-bottom: 0.5rem; color: var(--text-main);">Clinical Hospitalization Course & Treatment Summary:</div>
          <div style="background: #ffffff; border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 1rem; font-size: 0.875rem; line-height: 1.5;">
            ${d.summary}
          </div>
        </div>

        <!-- Doctor's Advice on Discharge -->
        <div style="margin-bottom: 1.5rem;">
          <div style="font-weight: 700; font-size: 0.95rem; margin-bottom: 0.5rem; color: var(--text-main);">Discharge Advice, Medications & Home Care:</div>
          <div style="background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 1rem; font-size: 0.85rem; line-height: 1.5;">
            ${d.advice || 'Continue prescribed oral medications. Maintain normal hydration and wound hygiene.'}
          </div>
        </div>

        <!-- Follow-up Appointment Date -->
        <div style="background: var(--primary-50); border: 1px solid var(--primary-200); border-radius: var(--radius-sm); padding: 0.85rem; font-size: 0.85rem; margin-bottom: 2rem;">
          <b>Scheduled OPD Follow-up:</b> <span style="font-weight: 700; color: var(--primary-800);">${d.followUp || 'After 7 days in OPD'}</span>
        </div>

        <!-- Signatures -->
        <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 2rem; border-top: 1px solid var(--border-color);">
          <div style="font-size: 0.75rem; color: var(--text-muted);">
            Certified that the patient is hemodynamically stable at time of discharge.
          </div>
          <div style="text-align: right;">
            <div style="font-family: cursive; font-size: 1.2rem; color: var(--primary-900);">Dr. Rajesh Goel</div>
            <div style="font-weight: 700; font-size: 0.85rem;">Authorized Medical Officer</div>
          </div>
        </div>
      </div>
    `;

    Utils.openModal('printDischargeModal');
  }
};
