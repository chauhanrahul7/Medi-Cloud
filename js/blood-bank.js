/**
 * MEDI CLOUD — Blood Bank Inventory Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  BloodBank.init();
});

const BloodBank = {
  init() {
    this.renderBloodGrid();
  },

  renderBloodGrid() {
    const list = StorageManager.getAll('bloodInventory');
    const grid = document.getElementById('bloodBankGrid');
    if (!grid) return;

    grid.innerHTML = list.map(b => {
      const isLow = b.availableUnits <= b.minThreshold;
      return `
        <div class="blood-group-card ${isLow ? 'low-stock' : ''}">
          <div class="blood-type-badge">${b.bloodGroup}</div>
          <div class="blood-units-count" style="color: ${isLow ? 'var(--danger)' : 'var(--text-main)'};">
            ${b.availableUnits} <span style="font-size: 0.85rem; font-weight: 500; color: var(--text-muted);">Units</span>
          </div>
          <div class="blood-units-sub">
            Reserved: <b>${b.reservedUnits}</b> • Expired: <b>${b.expiredUnits}</b>
          </div>
          ${isLow ? `
            <div style="margin-top: 0.65rem;">
              <span class="badge badge-danger">⚠ Low Reserve</span>
            </div>
          ` : `
            <div style="margin-top: 0.65rem;">
              <span class="badge badge-success">Sufficient</span>
            </div>
          `}
          <div style="margin-top: 0.85rem;">
            <button class="btn btn-secondary btn-sm" style="width: 100%;" onclick="BloodBank.openUpdateModal('${b.bloodGroup}')">
              <i class="fa-solid fa-plus-minus"></i> Update Stock
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  openUpdateModal(group) {
    const b = StorageManager.getAll('bloodInventory').find(item => item.bloodGroup === group);
    if (!b) return;

    document.getElementById('bloodGroupTitle').textContent = `Blood Group ${b.bloodGroup}`;
    document.getElementById('bloodGroupHidden').value = b.bloodGroup;
    document.getElementById('bloodUnitsInput').value = b.availableUnits;
    document.getElementById('bloodReservedInput').value = b.reservedUnits;

    Utils.openModal('updateBloodModal');
  },

  saveBloodStock(e) {
    e.preventDefault();

    const group = document.getElementById('bloodGroupHidden').value;
    const availableUnits = parseInt(document.getElementById('bloodUnitsInput').value) || 0;
    const reservedUnits = parseInt(document.getElementById('bloodReservedInput').value) || 0;

    const list = StorageManager.getAll('bloodInventory');
    const idx = list.findIndex(b => b.bloodGroup === group);
    if (idx !== -1) {
      list[idx].availableUnits = availableUnits;
      list[idx].reservedUnits = reservedUnits;
      list[idx].lastUpdated = new Date().toISOString().split('T')[0];
      StorageManager.saveAll('bloodInventory', list);

      StorageManager.logActivity('Blood Bank', 'Stock Updated', `Updated ${group} units to ${availableUnits}`);
      Utils.showSuccess(`Blood Group ${group} stock updated to ${availableUnits} Units`);
    }

    Utils.closeModal('updateBloodModal');
    this.renderBloodGrid();
  }
};
