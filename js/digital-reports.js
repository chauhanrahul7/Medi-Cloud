/**
 * MEDI CLOUD — Digital Diagnostic Reports Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  DigitalReports.init();
});

const DigitalReports = {
  init() {
    this.renderReportsTable();
    this.setupFilters();
  },

  renderReportsTable() {
    const query = (document.getElementById('reportSearchInput')?.value || '').toLowerCase();
    const deptFilter = document.getElementById('reportDeptFilter')?.value || 'ALL';
    const statusFilter = document.getElementById('reportStatusFilter')?.value || 'ALL';

    let list = StorageManager.getAll('labReports');

    if (query) {
      list = list.filter(r => r.patientName.toLowerCase().includes(query) || r.testName.toLowerCase().includes(query) || r.id.toLowerCase().includes(query));
    }
    if (deptFilter !== 'ALL') {
      list = list.filter(r => r.department === deptFilter);
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(r => r.status === statusFilter);
    }

    const tbody = document.getElementById('reportsTableBody');
    const badge = document.getElementById('reportCountBadge');
    if (badge) badge.textContent = `${list.length} Reports`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8">
            <div class="empty-state">
              <div class="empty-state-icon"><i class="fa-solid fa-file-waveform"></i></div>
              <div class="empty-state-title">No digital reports found</div>
              <div class="empty-state-text">Check your search terms or filter criteria.</div>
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
        <td>
          <div style="font-weight: 700; color: var(--primary-800);">${r.testName}</div>
          <div class="table-cell-subtext">${r.department}</div>
        </td>
        <td>${r.doctorName}</td>
        <td>${Utils.formatDate(r.reportDate || r.sampleDate)}</td>
        <td><div style="max-width: 260px; font-size: 0.8rem; line-height: 1.3;">${r.result}</div></td>
        <td>${Utils.getStatusBadge(r.status)}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-primary btn-sm" onclick="DigitalReports.openViewer('${r.id}')">
              <i class="fa-solid fa-file-lines"></i> View Report
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  setupFilters() {
    const searchInput = document.getElementById('reportSearchInput');
    const deptFilter = document.getElementById('reportDeptFilter');
    const statusFilter = document.getElementById('reportStatusFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderReportsTable());
    if (deptFilter) deptFilter.addEventListener('change', () => this.renderReportsTable());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderReportsTable());
  },

  // Open Full Digital Diagnostic Report Viewer
  openViewer(reportId) {
    const r = StorageManager.getById('labReports', reportId);
    if (!r) return;

    const patient = StorageManager.getById('patients', r.patientId) || { age: 40, gender: 'Unknown', phone: '-' };

    const viewer = document.getElementById('reportViewerContainer');
    if (!viewer) return;

    viewer.innerHTML = `
      <div id="printableReportDoc" style="background: #ffffff; padding: 2rem; border-radius: var(--radius-md); border: 1px solid var(--border-color); font-family: 'Plus Jakarta Sans', sans-serif;">
        <!-- Hospital Header -->
        <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid var(--primary); padding-bottom: 1.25rem; margin-bottom: 1.5rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <div style="width: 44px; height: 44px; border-radius: 8px; background: var(--primary); color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 1.4rem;">
              <i class="fa-solid fa-heart-pulse"></i>
            </div>
            <div>
              <div style="font-size: 1.4rem; font-weight: 800; color: var(--primary-900);">MEDI CLOUD HOSPITAL</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">Department of Diagnostic Pathology & Clinical Imaging • Meerut, UP</div>
            </div>
          </div>
          <div style="text-align: right; font-size: 0.8rem; color: var(--text-muted);">
            <div><b>Report ID:</b> ${r.id}</div>
            <div><b>Date:</b> ${Utils.formatDate(r.reportDate || r.sampleDate)}</div>
          </div>
        </div>

        <!-- Patient & Test Info Strip -->
        <div style="background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 1rem; margin-bottom: 1.5rem; display: grid; grid-template-columns: repeat(2, 1fr); gap: 0.75rem; font-size: 0.85rem;">
          <div><b>Patient Name:</b> ${r.patientName}</div>
          <div><b>Patient ID:</b> ${r.patientId}</div>
          <div><b>Age / Gender:</b> ${patient.age} Yrs / ${patient.gender}</div>
          <div><b>Referring Physician:</b> ${r.doctorName}</div>
          <div><b>Diagnostic Test:</b> <span style="font-weight: 700; color: var(--primary);">${r.testName}</span></div>
          <div><b>Department:</b> ${r.department}</div>
        </div>

        <!-- Findings / Quantitative Results -->
        <div style="margin-bottom: 1.5rem;">
          <div style="font-size: 1rem; font-weight: 700; margin-bottom: 0.75rem; color: var(--text-main); border-bottom: 1px solid var(--border-light); padding-bottom: 0.35rem;">
            Test Findings & Numerical Observations
          </div>
          <div style="background: #ffffff; border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 1.25rem; font-size: 0.9rem; line-height: 1.6;">
            <b>Observation / Value:</b>
            <p style="margin: 0.5rem 0 1rem; color: var(--text-main); font-weight: 600;">${r.result}</p>

            <b>Biological Reference Range / Normal Criteria:</b>
            <p style="margin: 0.5rem 0 1rem; color: var(--text-muted); font-size: 0.85rem;">${r.referenceRange}</p>

            ${r.notes ? `
              <b>Diagnostic Remarks & Clinical Notes:</b>
              <p style="margin: 0.5rem 0 0; color: var(--primary-800); font-size: 0.85rem;">${r.notes}</p>
            ` : ''}
          </div>
        </div>

        <!-- Verification & Signature -->
        <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 2rem; border-top: 1px dashed var(--border-color); font-size: 0.8rem; color: var(--text-muted);">
          <div>
            <div><b>Status:</b> ${r.status}</div>
            <div>Generated electronically via Medi Cloud Diagnostic Engine</div>
          </div>
          <div style="text-align: right;">
            <div style="font-family: cursive; font-size: 1.1rem; color: var(--primary-900);">${r.verifiedBy || 'Dr. Karan Grover'}</div>
            <div style="font-weight: 700; color: var(--text-main);">${r.verifiedBy || 'Dr. Karan Grover (Senior Pathologist)'}</div>
            <div>Authorized Medical Signatory</div>
          </div>
        </div>
      </div>
    `;

    Utils.openModal('reportViewerModal');
  },

  printCurrentReport() {
    Utils.printElement('printableReportDoc');
  },

  downloadPdfSimulation() {
    Utils.showSuccess('Downloading simulated official PDF report...');
    setTimeout(() => {
      window.print();
    }, 500);
  }
};
