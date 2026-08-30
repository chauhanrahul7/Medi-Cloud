/**
 * MEDI CLOUD — Oxygen Management & Telemetry Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Oxygen.init();
});

const Oxygen = {
  currentTab: 'cylinders', // 'cylinders' or 'usage'

  init() {
    this.renderStats();
    this.renderCylindersTable();
    this.renderUsageTable();
    this.populatePatientDropdown();
    this.setupFilters();
  },

  renderStats() {
    const cylinders = StorageManager.getAll('oxygenInventory');
    const total = cylinders.length;
    const available = cylinders.filter(c => c.status === 'Available').length;
    const inUse = cylinders.filter(c => c.status === 'In Use').length;
    const empty = cylinders.filter(c => c.status === 'Empty').length;
    const refilling = cylinders.filter(c => c.status === 'Refilling').length;

    // Calculate total litres
    const totalLitres = cylinders.reduce((acc, c) => acc + (c.currentQuantity || 0), 0);
    const capacityLitres = cylinders.reduce((acc, c) => acc + (c.capacity || 0), 0);
    const availablePercent = capacityLitres > 0 ? Math.round((totalLitres / capacityLitres) * 100) : 0;

    const statsGrid = document.getElementById('oxygenStatsGrid');
    if (statsGrid) {
      statsGrid.innerHTML = `
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Cylinders</span>
            <span class="stat-value">${total}</span>
            <span class="stat-trend neutral">All Categories</span>
          </div>
          <div class="stat-icon blue"><i class="fa-solid fa-lungs"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Available Ready</span>
            <span class="stat-value" style="color: var(--success);">${available}</span>
            <span class="stat-trend up"><i class="fa-solid fa-circle-check"></i> Ready to assign</span>
          </div>
          <div class="stat-icon green"><i class="fa-solid fa-check"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">In Active Use</span>
            <span class="stat-value" style="color: var(--primary);">${inUse}</span>
            <span class="stat-trend neutral">ICU, ER, Wards</span>
          </div>
          <div class="stat-icon blue"><i class="fa-solid fa-hospital-user"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Empty / In Refill</span>
            <span class="stat-value" style="color: var(--warning);">${empty + refilling}</span>
            <span class="stat-trend down">${empty} Empty • ${refilling} Refilling</span>
          </div>
          <div class="stat-icon orange"><i class="fa-solid fa-gas-pump"></i></div>
        </div>
      `;
    }

    // Render Critical Alert Banner if available litres < threshold
    const settings = StorageManager.getAll('settings') || {};
    const threshold = settings.oxygenCriticalThresholdLitres || 5000;
    const alertBanner = document.getElementById('oxygenCriticalAlert');
    if (alertBanner) {
      if (totalLitres < threshold || available <= 5) {
        alertBanner.style.display = 'flex';
        alertBanner.innerHTML = `
          <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.25rem;"></i>
          <div>
            <b>⚠ CRITICAL OXYGEN WARNING:</b> Available medical oxygen (${totalLitres.toLocaleString()} L) has fallen below safety reserve! Emergency bulk replenishment required immediately.
          </div>
        `;
      } else {
        alertBanner.style.display = 'none';
      }
    }

    // Update Progress Bar
    const progressFill = document.getElementById('oxygenMainProgress');
    const totalLitresDisplay = document.getElementById('oxygenTotalLitresDisplay');
    if (progressFill) progressFill.style.width = `${availablePercent}%`;
    if (totalLitresDisplay) totalLitresDisplay.textContent = `${totalLitres.toLocaleString()} Litres`;
  },

  renderCylindersTable() {
    const query = (document.getElementById('oxygenSearchInput')?.value || '').toLowerCase();
    const typeFilter = document.getElementById('oxygenTypeFilter')?.value || 'ALL';
    const statusFilter = document.getElementById('oxygenStatusFilter')?.value || 'ALL';

    let list = StorageManager.getAll('oxygenInventory');

    if (query) {
      list = list.filter(c => c.id.toLowerCase().includes(query) || c.location.toLowerCase().includes(query) || c.assignedPatient.toLowerCase().includes(query));
    }
    if (typeFilter !== 'ALL') {
      list = list.filter(c => c.type.includes(typeFilter));
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(c => c.status === statusFilter);
    }

    const tbody = document.getElementById('oxygenTableBody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10"><div class="empty-state"><div class="empty-state-title">No oxygen cylinders found</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(c => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${c.id}</span></td>
        <td><div style="font-weight: 700;">${c.type}</div></td>
        <td><b>${c.capacity.toLocaleString()} L</b></td>
        <td>
          <div style="font-weight: 800; color: ${c.currentQuantity === 0 ? 'var(--danger)' : 'var(--text-main)'};">
            ${c.currentQuantity.toLocaleString()} L
          </div>
          <div style="font-size: 0.72rem; color: var(--text-muted);">${Math.round((c.currentQuantity / c.capacity) * 100)}% Full</div>
        </td>
        <td>${Utils.getStatusBadge(c.status)}</td>
        <td><div style="font-size: 0.8rem; font-weight: 600;">${c.location}</div></td>
        <td><div style="font-size: 0.8rem; color: var(--primary-800); font-weight: 600;">${c.assignedPatient}</div></td>
        <td>${Utils.formatDate(c.lastRefill)}</td>
        <td>${Utils.formatDate(c.nextInspection)}</td>
        <td>
          <div class="table-actions">
            ${c.status === 'Available' ? `
              <button class="btn btn-primary btn-sm" onclick="Oxygen.openAssignModal('${c.id}')" title="Assign to Patient">
                <i class="fa-solid fa-user-plus"></i> Assign
              </button>
            ` : ''}
            ${c.status === 'In Use' ? `
              <button class="btn btn-warning btn-sm" onclick="Oxygen.markEmpty('${c.id}')" title="Mark Cylinder as Empty">
                <i class="fa-solid fa-battery-empty"></i> Empty
              </button>
            ` : ''}
            ${c.status === 'Empty' ? `
              <button class="btn btn-secondary btn-sm" onclick="Oxygen.sendRefill('${c.id}')" title="Send to Refill Plant">
                <i class="fa-solid fa-truck-ramp-box"></i> Refill
              </button>
            ` : ''}
            ${c.status === 'Refilling' ? `
              <button class="btn btn-success btn-sm" onclick="Oxygen.markAvailable('${c.id}')" title="Mark as Refilled & Ready">
                <i class="fa-solid fa-check"></i> Ready
              </button>
            ` : ''}
            <button class="btn btn-secondary btn-sm" onclick="Oxygen.deleteCylinder('${c.id}')" title="Delete Cylinder">
              <i class="fa-solid fa-trash" style="color: var(--danger);"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  renderUsageTable() {
    const list = StorageManager.getAll('oxygenUsage');
    const tbody = document.getElementById('oxygenUsageTableBody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-state-title">No oxygen usage records</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(u => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${u.id}</span></td>
        <td><span style="font-weight: 700; color: var(--text-main);">${u.cylinderId}</span></td>
        <td><div style="font-weight: 700;">${u.patientName}</div></td>
        <td>${u.ward}</td>
        <td>${u.doctorName}</td>
        <td><b>${u.litresUsed} L</b></td>
        <td><div style="font-size: 0.78rem; color: var(--text-muted);">${u.startTime}</div></td>
      </tr>
    `).join('');
  },

  setupFilters() {
    const searchInput = document.getElementById('oxygenSearchInput');
    const typeFilter = document.getElementById('oxygenTypeFilter');
    const statusFilter = document.getElementById('oxygenStatusFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderCylindersTable());
    if (typeFilter) typeFilter.addEventListener('change', () => this.renderCylindersTable());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderCylindersTable());
  },

  populatePatientDropdown() {
    const patients = StorageManager.getAll('patients');
    const select = document.getElementById('assignPatientSelect');
    if (!select) return;

    select.innerHTML = patients.map(p => `<option value="${p.name}" data-ward="${p.room || 'ICU Ward'}">${p.name} (${p.id} • ${p.room || 'ER'})</option>`).join('');
  },

  // Open Add Cylinder Modal
  openAddModal() {
    document.getElementById('addCylinderForm').reset();
    Utils.openModal('addCylinderModal');
  },

  // Save New Cylinder
  saveCylinder(e) {
    e.preventDefault();

    const type = document.getElementById('addCylType').value;
    const capacity = parseInt(document.getElementById('addCylCapacity').value);
    const location = document.getElementById('addCylLocation').value.trim();

    const newId = 'MC-O2-' + Math.floor(31 + Math.random() * 900);
    const newCyl = {
      id: newId,
      type,
      capacity,
      currentQuantity: capacity,
      status: 'Available',
      location: location || 'O2 Main Manifold Depot',
      assignedPatient: '-',
      lastRefill: new Date().toISOString().split('T')[0],
      nextInspection: '2026-12-31'
    };

    StorageManager.create('oxygenInventory', newCyl);
    StorageManager.logActivity('Biomedical', 'Cylinder Added', `Added oxygen cylinder ${newId} (${type})`);
    Utils.showSuccess(`Oxygen cylinder ${newId} registered in inventory`);

    Utils.closeModal('addCylinderModal');
    this.renderStats();
    this.renderCylindersTable();
  },

  // Open Assign Modal
  openAssignModal(cylinderId) {
    document.getElementById('assignCylinderIdDisplay').textContent = cylinderId;
    document.getElementById('assignCylinderHiddenId').value = cylinderId;
    Utils.openModal('assignOxygenModal');
  },

  // Save Oxygen Assignment
  saveAssignment(e) {
    e.preventDefault();

    const cylinderId = document.getElementById('assignCylinderHiddenId').value;
    const patientSelect = document.getElementById('assignPatientSelect');
    const patientName = patientSelect.value;
    const ward = document.getElementById('assignWardInput').value.trim() || 'General / ICU Ward';
    const notes = document.getElementById('assignNotesInput').value.trim();

    StorageManager.assignOxygen({
      cylinderId,
      patientName,
      ward,
      notes
    });

    Utils.showSuccess(`Cylinder ${cylinderId} assigned to patient ${patientName}`);
    Utils.closeModal('assignOxygenModal');
    this.renderStats();
    this.renderCylindersTable();
    this.renderUsageTable();
  },

  // Mark Empty
  markEmpty(cylinderId) {
    StorageManager.updateOxygenStatus(cylinderId, 'Empty');
    Utils.showWarning(`Cylinder ${cylinderId} marked as EMPTY`);
    this.renderStats();
    this.renderCylindersTable();
  },

  // Send for Refill
  sendRefill(cylinderId) {
    StorageManager.updateOxygenStatus(cylinderId, 'Refilling');
    Utils.showInfo(`Cylinder ${cylinderId} dispatched to Inox Air Products Refilling Plant`);
    this.renderStats();
    this.renderCylindersTable();
  },

  // Mark Available
  markAvailable(cylinderId) {
    StorageManager.updateOxygenStatus(cylinderId, 'Available');
    Utils.showSuccess(`Cylinder ${cylinderId} refilled and marked as READY`);
    this.renderStats();
    this.renderCylindersTable();
  },

  // Delete
  deleteCylinder(cylinderId) {
    if (confirm(`Remove cylinder ${cylinderId} from inventory?`)) {
      StorageManager.delete('oxygenInventory', cylinderId);
      Utils.showSuccess(`Cylinder ${cylinderId} deleted`);
      this.renderStats();
      this.renderCylindersTable();
    }
  },

  switchTab(tab) {
    this.currentTab = tab;
    document.getElementById('tabBtnCylinders').classList.toggle('active', tab === 'cylinders');
    document.getElementById('tabBtnUsage').classList.toggle('active', tab === 'usage');

    document.getElementById('tabPaneCylinders').style.display = tab === 'cylinders' ? 'block' : 'none';
    document.getElementById('tabPaneUsage').style.display = tab === 'usage' ? 'block' : 'none';
  }
};
