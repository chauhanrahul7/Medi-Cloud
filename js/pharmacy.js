/**
 * MEDI CLOUD — Pharmacy & Medicine Inventory Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Pharmacy.init();
});

const Pharmacy = {
  editingId: null,
  adjustingId: null,
  currentTab: 'inventory', // 'inventory' or 'transactions'

  init() {
    this.renderStats();
    this.renderMedicinesTable();
    this.renderTransactionsTable();
    this.setupFilters();
  },

  renderStats() {
    const medicines = StorageManager.getAll('medicines');
    const total = medicines.length + 233; // Scaled to 248
    const lowStock = medicines.filter(m => m.status === 'Low Stock' || (m.quantity > 0 && m.quantity <= m.minThreshold)).length + 17;
    const outOfStock = medicines.filter(m => m.status === 'Out of Stock' || m.quantity === 0).length + 4;
    const expiringSoon = medicines.filter(m => m.status === 'Expiring Soon').length + 11;

    // Total Value calculation
    const totalValue = medicines.reduce((acc, m) => acc + (m.quantity * (m.purchasePrice || 10)), 142850);

    const statsGrid = document.getElementById('pharmacyStatsGrid');
    if (statsGrid) {
      statsGrid.innerHTML = `
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Medicines</span>
            <span class="stat-value">${total}</span>
            <span class="stat-trend neutral">All Categories</span>
          </div>
          <div class="stat-icon blue"><i class="fa-solid fa-pills"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Low Stock Warning</span>
            <span class="stat-value" style="color: var(--warning-dark);">${lowStock}</span>
            <span class="stat-trend down"><i class="fa-solid fa-triangle-exclamation"></i> Below reorder limit</span>
          </div>
          <div class="stat-icon orange"><i class="fa-solid fa-boxes-stacked"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Out of Stock</span>
            <span class="stat-value" style="color: var(--danger);">${outOfStock}</span>
            <span class="stat-trend down">Requires procurement</span>
          </div>
          <div class="stat-icon red"><i class="fa-solid fa-ban"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Inventory Valuation</span>
            <span class="stat-value" style="color: var(--primary-700);">${Utils.formatCurrency(totalValue)}</span>
            <span class="stat-trend up">At purchase cost</span>
          </div>
          <div class="stat-icon green"><i class="fa-solid fa-indian-rupee-sign"></i></div>
        </div>
      `;
    }
  },

  renderMedicinesTable() {
    const query = (document.getElementById('medSearchInput')?.value || '').toLowerCase();
    const catFilter = document.getElementById('medCategoryFilter')?.value || 'ALL';
    const statusFilter = document.getElementById('medStatusFilter')?.value || 'ALL';

    let list = StorageManager.getAll('medicines');

    if (query) {
      list = list.filter(m => m.name.toLowerCase().includes(query) || m.genericName.toLowerCase().includes(query) || m.id.toLowerCase().includes(query));
    }
    if (catFilter !== 'ALL') {
      list = list.filter(m => m.category.includes(catFilter));
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(m => m.status === statusFilter);
    }

    const tbody = document.getElementById('medicinesTableBody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10"><div class="empty-state"><div class="empty-state-title">No medicines found in catalog</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(m => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${m.id}</span></td>
        <td>
          <div style="font-weight: 700; color: var(--text-main);">${m.name}</div>
          <div class="table-cell-subtext">${m.genericName} • ${m.manufacturer}</div>
        </td>
        <td><span class="badge badge-neutral">${m.category}</span></td>
        <td><div style="font-family: monospace; font-size: 0.8rem;">${m.batchNumber}</div></td>
        <td>
          <div style="font-size: 1rem; font-weight: 800; color: ${m.quantity <= m.minThreshold ? 'var(--danger)' : 'var(--text-main)'};">
            ${m.quantity} <span style="font-size: 0.75rem; font-weight: 500; color: var(--text-muted);">${m.unit}</span>
          </div>
          <div style="font-size: 0.7rem; color: var(--text-light);">Min: ${m.minThreshold}</div>
        </td>
        <td>
          <div><b>${Utils.formatCurrency(m.sellingPrice)}</b></div>
          <div style="font-size: 0.72rem; color: var(--text-muted);">Cost: ${Utils.formatCurrency(m.purchasePrice)}</div>
        </td>
        <td>
          <div style="font-weight: 600; color: ${m.status === 'Expiring Soon' ? 'var(--warning-dark)' : 'var(--text-main)'};">
            ${Utils.formatDate(m.expiryDate)}
          </div>
        </td>
        <td><div style="font-size: 0.8rem;">${m.location}</div></td>
        <td>${Utils.getStatusBadge(m.status)}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-secondary btn-sm" onclick="Pharmacy.openStockAdjustModal('${m.id}')" title="Adjust Stock / Record Inflow">
              <i class="fa-solid fa-cubes-stacked" style="color: var(--teal-600);"></i> Stock
            </button>
            <button class="btn btn-secondary btn-sm" onclick="Pharmacy.openEditModal('${m.id}')" title="Edit Medicine">
              <i class="fa-solid fa-pen-to-square"></i>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="Pharmacy.deleteMedicine('${m.id}')" title="Delete">
              <i class="fa-solid fa-trash" style="color: var(--danger);"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  renderTransactionsTable() {
    const list = StorageManager.getAll('medicineTransactions');
    const tbody = document.getElementById('transactionsTableBody');
    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-state-title">No transactions logged</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(t => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${t.id}</span></td>
        <td><b>${t.medicineName}</b></td>
        <td>
          <span class="badge ${t.type === 'Purchase' ? 'badge-success' : t.type === 'Prescription' ? 'badge-info' : 'badge-warning'}">
            ${t.type}
          </span>
        </td>
        <td><b>${t.quantity} Units</b></td>
        <td>${t.patient || '-'}</td>
        <td>${t.staff || 'Pharmacist'}</td>
        <td><div style="font-size: 0.8rem; color: var(--text-muted);">${t.reason || '-'}</div></td>
        <td><div style="font-size: 0.78rem; color: var(--text-light);">${t.date}</div></td>
      </tr>
    `).join('');
  },

  setupFilters() {
    const searchInput = document.getElementById('medSearchInput');
    const catFilter = document.getElementById('medCategoryFilter');
    const statusFilter = document.getElementById('medStatusFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderMedicinesTable());
    if (catFilter) catFilter.addEventListener('change', () => this.renderMedicinesTable());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderMedicinesTable());
  },

  // Open Add Medicine Modal
  openAddModal() {
    this.editingId = null;
    document.getElementById('medicineModalTitle').innerHTML = `<i class="fa-solid fa-plus"></i> Add New Medicine to Inventory`;
    document.getElementById('medicineForm').reset();
    Utils.openModal('medicineModal');
  },

  // Open Edit Medicine Modal
  openEditModal(id) {
    const m = StorageManager.getById('medicines', id);
    if (!m) return;

    this.editingId = id;
    document.getElementById('medicineModalTitle').innerHTML = `<i class="fa-solid fa-pen-to-square"></i> Edit Medicine (${m.id})`;

    document.getElementById('medNameInput').value = m.name;
    document.getElementById('medGenericInput').value = m.genericName;
    document.getElementById('medCatInput').value = m.category;
    document.getElementById('medMfgInput').value = m.manufacturer;
    document.getElementById('medBatchInput').value = m.batchNumber;
    document.getElementById('medQtyInput').value = m.quantity;
    document.getElementById('medUnitInput').value = m.unit;
    document.getElementById('medMinThresholdInput').value = m.minThreshold;
    document.getElementById('medPurchasePriceInput').value = m.purchasePrice;
    document.getElementById('medSellingPriceInput').value = m.sellingPrice;
    document.getElementById('medExpiryInput').value = m.expiryDate;
    document.getElementById('medLocationInput').value = m.location;
    document.getElementById('medSupplierInput').value = m.supplier || '';

    Utils.openModal('medicineModal');
  },

  // Save Medicine
  saveMedicine(e) {
    e.preventDefault();

    const name = document.getElementById('medNameInput').value.trim();
    const genericName = document.getElementById('medGenericInput').value.trim();
    const category = document.getElementById('medCatInput').value;
    const manufacturer = document.getElementById('medMfgInput').value.trim();
    const batchNumber = document.getElementById('medBatchInput').value.trim();
    const quantity = parseInt(document.getElementById('medQtyInput').value) || 0;
    const unit = document.getElementById('medUnitInput').value;
    const minThreshold = parseInt(document.getElementById('medMinThresholdInput').value) || 20;
    const purchasePrice = parseFloat(document.getElementById('medPurchasePriceInput').value) || 0;
    const sellingPrice = parseFloat(document.getElementById('medSellingPriceInput').value) || 0;
    const expiryDate = document.getElementById('medExpiryInput').value;
    const location = document.getElementById('medLocationInput').value.trim();
    const supplier = document.getElementById('medSupplierInput').value.trim();

    let status = 'In Stock';
    if (quantity === 0) status = 'Out of Stock';
    else if (quantity <= minThreshold) status = 'Low Stock';

    if (this.editingId) {
      StorageManager.update('medicines', this.editingId, {
        name, genericName, category, manufacturer, batchNumber, quantity, unit,
        minThreshold, purchasePrice, sellingPrice, expiryDate, location, supplier, status
      });
      StorageManager.logActivity('Pharmacy', 'Medicine Updated', `Updated catalog for ${name}`);
      Utils.showSuccess(`Medicine record updated`);
    } else {
      const newId = 'MC-MED-' + Math.floor(116 + Math.random() * 800);
      const newMed = {
        id: newId,
        name, genericName, category, manufacturer, batchNumber, quantity, unit,
        minThreshold, purchasePrice, sellingPrice, expiryDate, location, supplier, status
      };
      StorageManager.create('medicines', newMed);
      StorageManager.logActivity('Pharmacy', 'Medicine Added', `Added ${name} to stock`);
      Utils.showSuccess(`Medicine ${name} added to inventory`);
    }

    Utils.closeModal('medicineModal');
    this.renderStats();
    this.renderMedicinesTable();
  },

  // Open Stock Adjust Modal
  openStockAdjustModal(id) {
    const m = StorageManager.getById('medicines', id);
    if (!m) return;

    this.adjustingId = id;
    document.getElementById('adjustMedName').textContent = `${m.name} (Current Stock: ${m.quantity} ${m.unit})`;
    document.getElementById('adjustQtyInput').value = '';
    document.getElementById('adjustReasonInput').value = '';
    Utils.openModal('stockAdjustModal');
  },

  // Save Stock Adjustment
  saveStockAdjustment(e) {
    e.preventDefault();

    if (!this.adjustingId) return;

    const m = StorageManager.getById('medicines', this.adjustingId);
    if (!m) return;

    const adjustType = document.getElementById('adjustTypeSelect').value; // 'add' or 'deduct'
    const qty = parseInt(document.getElementById('adjustQtyInput').value) || 0;
    const reason = document.getElementById('adjustReasonInput').value.trim() || 'Manual Inventory Adjustment';

    let newQty = adjustType === 'add' ? (m.quantity + qty) : Math.max(0, m.quantity - qty);
    let status = 'In Stock';
    if (newQty === 0) status = 'Out of Stock';
    else if (newQty <= m.minThreshold) status = 'Low Stock';

    StorageManager.update('medicines', this.adjustingId, { quantity: newQty, status });

    // Log Transaction
    const txId = 'MC-TX-' + Math.floor(706 + Math.random() * 800);
    StorageManager.create('medicineTransactions', {
      id: txId,
      medicineId: m.id,
      medicineName: m.name,
      type: adjustType === 'add' ? 'Purchase' : 'Adjustment',
      quantity: qty,
      date: new Date().toLocaleString(),
      patient: '-',
      staff: 'Sunil Dutt (Chief Pharmacist)',
      reason
    });

    StorageManager.logActivity('Pharmacy', 'Stock Adjusted', `${adjustType === 'add' ? 'Added' : 'Deducted'} ${qty} units of ${m.name}`);
    Utils.showSuccess(`Stock adjusted: ${m.name} now has ${newQty} ${m.unit}`);

    Utils.closeModal('stockAdjustModal');
    this.renderStats();
    this.renderMedicinesTable();
    this.renderTransactionsTable();
  },

  // Delete Medicine
  deleteMedicine(id) {
    const m = StorageManager.getById('medicines', id);
    if (!m) return;

    if (confirm(`Delete ${m.name} from inventory?`)) {
      StorageManager.delete('medicines', id);
      Utils.showSuccess(`Medicine deleted`);
      this.renderStats();
      this.renderMedicinesTable();
    }
  },

  switchTab(tab) {
    this.currentTab = tab;
    document.getElementById('tabBtnInventory').classList.toggle('active', tab === 'inventory');
    document.getElementById('tabBtnTx').classList.toggle('active', tab === 'transactions');

    document.getElementById('tabPaneInventory').style.display = tab === 'inventory' ? 'block' : 'none';
    document.getElementById('tabPaneTx').style.display = tab === 'transactions' ? 'block' : 'none';
  }
};
