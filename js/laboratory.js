/**
 * MEDI CLOUD — Laboratory Management & Workflow Engine
 */

document.addEventListener('DOMContentLoaded', () => {
  Laboratory.init();
});

const Laboratory = {
  currentTestId: null,

  init() {
    this.renderLabTable();
    this.populateDropdowns();
    this.setupFilters();
  },

  renderLabTable() {
    const query = (document.getElementById('labSearchInput')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('labStatusFilter')?.value || 'ALL';

    let list = StorageManager.getAll('labReports');

    if (query) {
      list = list.filter(l => l.patientName.toLowerCase().includes(query) || l.testName.toLowerCase().includes(query) || l.id.toLowerCase().includes(query));
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(l => l.status === statusFilter);
    }

    const tbody = document.getElementById('labTableBody');
    const badge = document.getElementById('labCountBadge');
    if (badge) badge.textContent = `${list.length} Tests in Pipeline`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8">
            <div class="empty-state">
              <div class="empty-state-icon"><i class="fa-solid fa-vial-virus"></i></div>
              <div class="empty-state-title">No laboratory tests found</div>
              <div class="empty-state-text">Order a new diagnostic test to start the laboratory workflow.</div>
              <button class="btn btn-primary btn-sm" onclick="Laboratory.openOrderModal()"><i class="fa-solid fa-vial"></i> Order Lab Test</button>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map(l => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${l.id}</span></td>
        <td>
          <div style="font-weight: 700;">${l.patientName}</div>
          <div class="table-cell-subtext">${l.patientId}</div>
        </td>
        <td>
          <div style="font-weight: 700; color: var(--teal-600);">${l.testName}</div>
          <div class="table-cell-subtext">${l.department}</div>
        </td>
        <td>${l.doctorName}</td>
        <td>${Utils.formatDate(l.sampleDate)}</td>
        <td>${Utils.getStatusBadge(l.status)}</td>
        <td><div style="max-width: 220px; font-size: 0.78rem;">${l.result ? l.result.substring(0, 45) + '...' : 'Awaiting Processing'}</div></td>
        <td>
          <div class="table-actions">
            ${l.status !== 'Verified' ? `
              <button class="btn btn-secondary btn-sm" onclick="Laboratory.openResultEntryModal('${l.id}')" title="Enter / Verify Result">
                <i class="fa-solid fa-pen-to-square" style="color: var(--primary);"></i> Result
              </button>
            ` : `
              <a href="digital-reports.html" class="btn btn-outline-primary btn-sm" title="View Official Report">
                <i class="fa-solid fa-file-lines"></i>
              </a>
            `}
          </div>
        </td>
      </tr>
    `).join('');
  },

  setupFilters() {
    const searchInput = document.getElementById('labSearchInput');
    const statusFilter = document.getElementById('labStatusFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderLabTable());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderLabTable());
  },

  populateDropdowns() {
    const patients = StorageManager.getAll('patients');
    const doctors = StorageManager.getAll('doctors');

    const patientSelect = document.getElementById('orderPatientSelect');
    if (patientSelect) {
      patientSelect.innerHTML = patients.map(p => `<option value="${p.id}" data-name="${p.name}">${p.name} (${p.id})</option>`).join('');
    }

    const docSelect = document.getElementById('orderDoctorSelect');
    if (docSelect) {
      docSelect.innerHTML = doctors.map(d => `<option value="${d.name}">${d.name} (${d.department})</option>`).join('');
    }
  },

  // Open Order Test Modal
  openOrderModal() {
    document.getElementById('orderTestForm').reset();
    Utils.openModal('orderTestModal');
  },

  // Save Ordered Test
  saveOrder(e) {
    e.preventDefault();

    const patientSelect = document.getElementById('orderPatientSelect');
    const selectedPatient = patientSelect.options[patientSelect.selectedIndex];
    const patientId = selectedPatient.value;
    const patientName = selectedPatient.getAttribute('data-name');

    const doctorName = document.getElementById('orderDoctorSelect').value;
    const testName = document.getElementById('orderTestName').value.trim();
    const department = document.getElementById('orderDeptSelect').value;
    const notes = document.getElementById('orderNotes').value.trim();

    const newId = 'MC-LAB-' + Math.floor(411 + Math.random() * 800);
    const newTest = {
      id: newId,
      patientId,
      patientName,
      doctorName,
      testName,
      department,
      sampleDate: new Date().toISOString().split('T')[0],
      reportDate: null,
      result: 'Sample collected, pending lab analysis',
      referenceRange: 'Standard Clinical Diagnostic Parameters',
      status: 'Processing',
      verifiedBy: 'Dr. Karan Grover (Pathologist)',
      notes: notes || 'Routine clinical investigation ordered'
    };

    StorageManager.create('labReports', newTest);
    StorageManager.logActivity('Laboratory', 'Test Ordered', `Ordered ${testName} for ${patientName} (${newId})`);
    StorageManager.addNotification('Lab Test Ordered', `${testName} ordered for ${patientName}`, 'info', 'laboratory.html');

    Utils.closeModal('orderTestModal');
    Utils.showSuccess(`Diagnostic test ${newId} ordered and added to queue`);
    this.renderLabTable();
  },

  // Open Enter Result Modal
  openResultEntryModal(testId) {
    const test = StorageManager.getById('labReports', testId);
    if (!test) return;

    this.currentTestId = testId;
    document.getElementById('resultTestMeta').textContent = `${test.testName} for ${test.patientName} (${test.id})`;
    document.getElementById('resultFindingsInput').value = test.result || '';
    document.getElementById('resultRefRangeInput').value = test.referenceRange || '';
    document.getElementById('resultStatusInput').value = test.status || 'Verified';
    document.getElementById('resultVerifiedByInput').value = test.verifiedBy || 'Dr. Karan Grover (Senior Pathologist)';

    Utils.openModal('resultEntryModal');
  },

  // Save Result & Verify
  saveResult(e) {
    e.preventDefault();

    if (!this.currentTestId) return;

    const result = document.getElementById('resultFindingsInput').value.trim();
    const referenceRange = document.getElementById('resultRefRangeInput').value.trim();
    const status = document.getElementById('resultStatusInput').value;
    const verifiedBy = document.getElementById('resultVerifiedByInput').value.trim();

    StorageManager.update('labReports', this.currentTestId, {
      result,
      referenceRange,
      status,
      verifiedBy,
      reportDate: new Date().toISOString().split('T')[0]
    });

    StorageManager.logActivity('Laboratory', 'Test Verified', `Result entered & verified for test ${this.currentTestId}`);
    Utils.showSuccess(`Test ${this.currentTestId} verified and updated to digital reports`);

    Utils.closeModal('resultEntryModal');
    this.renderLabTable();
  }
};
