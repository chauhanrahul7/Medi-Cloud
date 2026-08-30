/**
 * MEDI CLOUD — Hospital Billing & Invoices Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Billing.init();
});

const Billing = {
  init() {
    this.renderStats();
    this.renderBillsTable();
    this.populatePatientDropdown();
    this.setupFilters();
  },

  renderStats() {
    const bills = StorageManager.getAll('bills');
    const totalBilled = bills.reduce((acc, b) => acc + (b.total || 0), 285400);
    const paidSum = bills.reduce((acc, b) => acc + (b.paidAmount || 0), 185400);
    const pendingSum = totalBilled - paidSum;
    const paidCount = bills.filter(b => b.status === 'Paid').length;
    const pendingCount = bills.filter(b => b.status === 'Pending' || b.status === 'Partial').length;

    const statsGrid = document.getElementById('billingStatsGrid');
    if (statsGrid) {
      statsGrid.innerHTML = `
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Invoiced Amount</span>
            <span class="stat-value" style="color: var(--primary-800);">${Utils.formatCurrency(totalBilled)}</span>
            <span class="stat-trend neutral">${bills.length} Invoices issued</span>
          </div>
          <div class="stat-icon blue"><i class="fa-solid fa-file-invoice"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Paid Revenue</span>
            <span class="stat-value" style="color: var(--success-dark);">${Utils.formatCurrency(paidSum)}</span>
            <span class="stat-trend up"><i class="fa-solid fa-circle-check"></i> ${paidCount} Cleared</span>
          </div>
          <div class="stat-icon green"><i class="fa-solid fa-circle-check"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Outstanding Receivables</span>
            <span class="stat-value" style="color: var(--danger-dark);">${Utils.formatCurrency(pendingSum)}</span>
            <span class="stat-trend down"><i class="fa-solid fa-triangle-exclamation"></i> ${pendingCount} Pending</span>
          </div>
          <div class="stat-icon red"><i class="fa-solid fa-hand-holding-dollar"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Collection Rate</span>
            <span class="stat-value" style="color: var(--teal-600);">${Math.round((paidSum / totalBilled) * 100)}%</span>
            <span class="stat-trend up">Healthy cash flow</span>
          </div>
          <div class="stat-icon teal"><i class="fa-solid fa-percent"></i></div>
        </div>
      `;
    }
  },

  renderBillsTable() {
    const query = (document.getElementById('billSearchInput')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('billStatusFilter')?.value || 'ALL';

    let list = StorageManager.getAll('bills');

    if (query) {
      list = list.filter(b => b.patientName.toLowerCase().includes(query) || b.id.toLowerCase().includes(query));
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(b => b.status === statusFilter);
    }

    const tbody = document.getElementById('billsTableBody');
    const badge = document.getElementById('billCountBadge');
    if (badge) badge.textContent = `${list.length} Invoices`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="empty-state-title">No billing invoices found</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(b => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${b.id}</span></td>
        <td>
          <div style="font-weight: 700; color: var(--text-main);">${b.patientName}</div>
          <div class="table-cell-subtext">${b.patientId}</div>
        </td>
        <td>${Utils.formatDate(b.date)}</td>
        <td>
          <div style="font-weight: 800; font-size: 1rem; color: var(--text-main);">${Utils.formatCurrency(b.total)}</div>
          <div style="font-size: 0.72rem; color: var(--text-muted);">${b.items ? b.items.length : 1} Line items</div>
        </td>
        <td>
          <div style="font-weight: 700; color: var(--success);">${Utils.formatCurrency(b.paidAmount || 0)}</div>
          ${b.paidAmount < b.total ? `<div style="font-size: 0.72rem; color: var(--danger);">Due: ${Utils.formatCurrency(b.total - (b.paidAmount || 0))}</div>` : ''}
        </td>
        <td>${Utils.getStatusBadge(b.status)}</td>
        <td>
          <div class="table-actions">
            ${b.status !== 'Paid' ? `
              <button class="btn btn-success btn-sm" onclick="Billing.openPayModal('${b.id}')" title="Collect Payment">
                <i class="fa-solid fa-credit-card"></i> Pay
              </button>
            ` : ''}
            <button class="btn btn-primary btn-sm" onclick="Billing.printInvoice('${b.id}')" title="Print GST Invoice">
              <i class="fa-solid fa-print"></i> Invoice
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  setupFilters() {
    const searchInput = document.getElementById('billSearchInput');
    const statusFilter = document.getElementById('billStatusFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderBillsTable());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderBillsTable());
  },

  populatePatientDropdown() {
    const patients = StorageManager.getAll('patients');
    const select = document.getElementById('billPatientSelect');
    if (!select) return;

    select.innerHTML = patients.map(p => `<option value="${p.id}" data-name="${p.name}">${p.name} (${p.id} • ${p.phone})</option>`).join('');
  },

  // Open Generate Bill Modal
  openGenerateModal() {
    document.getElementById('billForm').reset();
    const container = document.getElementById('billItemsContainer');
    container.innerHTML = '';
    this.addBillItemRow('Consultation OPD Specialist Fee', 1, 1000);
    this.recalculateTotals();
    Utils.openModal('generateBillModal');
  },

  // Add Dynamic Line Item
  addBillItemRow(defaultDesc = '', defaultQty = 1, defaultRate = 500) {
    const container = document.getElementById('billItemsContainer');
    if (!container) return;

    const rowId = 'billItem_' + Math.floor(Math.random() * 100000);
    const row = document.createElement('div');
    row.id = rowId;
    row.style.cssText = 'display: grid; grid-template-columns: 2fr 1fr 1fr 1fr auto; gap: 0.5rem; align-items: center; background: var(--bg-app); padding: 0.5rem 0.75rem; border-radius: var(--radius-sm); margin-bottom: 0.5rem;';

    row.innerHTML = `
      <input type="text" class="form-control item-desc" placeholder="Service / Item Description" value="${defaultDesc}" required>
      <input type="number" class="form-control item-qty" placeholder="Qty" value="${defaultQty}" min="1" oninput="Billing.recalculateTotals()" required>
      <input type="number" step="0.01" class="form-control item-rate" placeholder="Unit Price (₹)" value="${defaultRate}" oninput="Billing.recalculateTotals()" required>
      <div class="item-amount" style="font-weight: 700; font-size: 0.85rem; text-align: right;">₹${(defaultQty * defaultRate).toLocaleString()}</div>
      <button type="button" class="btn btn-danger btn-sm" style="padding: 0.2rem 0.5rem;" onclick="document.getElementById('${rowId}').remove(); Billing.recalculateTotals();">&times;</button>
    `;

    container.appendChild(row);
    this.recalculateTotals();
  },

  // Recalculate Subtotal, GST, and Total
  recalculateTotals() {
    const rows = document.querySelectorAll('#billItemsContainer > div');
    let subtotal = 0;

    rows.forEach(row => {
      const qty = parseFloat(row.querySelector('.item-qty')?.value) || 0;
      const rate = parseFloat(row.querySelector('.item-rate')?.value) || 0;
      const amount = qty * rate;
      const amountDisplay = row.querySelector('.item-amount');
      if (amountDisplay) amountDisplay.textContent = Utils.formatCurrency(amount);
      subtotal += amount;
    });

    const discount = parseFloat(document.getElementById('billDiscountInput')?.value) || 0;
    const taxRate = 0.05; // 5% Healthcare GST where applicable
    const taxableSubtotal = Math.max(0, subtotal - discount);
    const tax = taxableSubtotal * taxRate;
    const finalTotal = taxableSubtotal + tax;

    document.getElementById('displaySubtotal').textContent = Utils.formatCurrency(subtotal);
    document.getElementById('displayTax').textContent = Utils.formatCurrency(tax);
    document.getElementById('displayTotal').textContent = Utils.formatCurrency(finalTotal);

    return { subtotal, discount, tax, finalTotal };
  },

  // Save Generated Bill
  saveBill(e) {
    e.preventDefault();

    const patientSelect = document.getElementById('billPatientSelect');
    const selectedPatient = patientSelect.options[patientSelect.selectedIndex];
    const patientId = selectedPatient.value;
    const patientName = selectedPatient.getAttribute('data-name');

    const rows = document.querySelectorAll('#billItemsContainer > div');
    const items = [];

    rows.forEach(row => {
      const desc = row.querySelector('.item-desc')?.value.trim();
      const qty = parseFloat(row.querySelector('.item-qty')?.value) || 1;
      const unitPrice = parseFloat(row.querySelector('.item-rate')?.value) || 0;
      if (desc && unitPrice > 0) {
        items.push({ desc, qty, unitPrice, amount: qty * unitPrice });
      }
    });

    if (items.length === 0) {
      Utils.showError('Please add at least one line item to the bill');
      return;
    }

    const { subtotal, discount, tax, finalTotal } = this.recalculateTotals();

    const newId = 'MC-BILL-' + Math.floor(906 + Math.random() * 800);
    const newBill = {
      id: newId,
      patientId,
      patientName,
      admissionId: '-',
      date: new Date().toISOString().split('T')[0],
      items,
      subtotal,
      discount,
      tax,
      total: finalTotal,
      paidAmount: 0,
      status: 'Pending'
    };

    StorageManager.create('bills', newBill);
    StorageManager.logActivity('Accounts', 'Bill Generated', `Generated bill ${newId} (Total: ${Utils.formatCurrency(finalTotal)}) for ${patientName}`);
    StorageManager.addNotification('Invoice Generated', `Invoice ${newId} generated for ${patientName}`, 'info', 'billing.html');

    Utils.showSuccess(`Invoice ${newId} generated for ${patientName}`);
    Utils.closeModal('generateBillModal');
    this.renderStats();
    this.renderBillsTable();
  },

  // Open Pay Modal
  openPayModal(billId) {
    const bill = StorageManager.getById('bills', billId);
    if (!bill) return;

    document.getElementById('payBillIdHidden').value = bill.id;
    document.getElementById('payBillDisplay').textContent = `${bill.id} for ${bill.patientName}`;
    document.getElementById('payTotalAmountDisplay').textContent = Utils.formatCurrency(bill.total);
    document.getElementById('payDueAmountDisplay').textContent = Utils.formatCurrency(bill.total - (bill.paidAmount || 0));
    document.getElementById('payAmountInput').value = (bill.total - (bill.paidAmount || 0));

    Utils.openModal('paymentModal');
  },

  // Process Payment
  processPayment(e) {
    e.preventDefault();

    const billId = document.getElementById('payBillIdHidden').value;
    const amount = parseFloat(document.getElementById('payAmountInput').value);
    const paymentMethod = document.getElementById('payMethodSelect').value;

    const res = StorageManager.recordPayment({
      billId,
      amount,
      paymentMethod
    });

    if (res.success) {
      Utils.showSuccess(`Payment of ${Utils.formatCurrency(amount)} via ${paymentMethod} recorded successfully!`);
      Utils.closeModal('paymentModal');
      this.renderStats();
      this.renderBillsTable();
    }
  },

  // Print Official Invoice Document
  printInvoice(billId) {
    const b = StorageManager.getById('bills', billId);
    if (!b) return;

    const patient = StorageManager.getById('patients', b.patientId) || { phone: '-', address: '-' };
    const container = document.getElementById('invoicePrintContainer');
    if (!container) return;

    container.innerHTML = `
      <div id="printableInvoiceDoc" style="background: #ffffff; padding: 2.5rem; border: 1px solid var(--border-color); border-radius: var(--radius-md); font-family: 'Plus Jakarta Sans', sans-serif;">
        <!-- Header -->
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid var(--primary); padding-bottom: 1rem; margin-bottom: 1.5rem;">
          <div style="display: flex; align-items: center; gap: 1rem;">
            <img src="assets/images/logo.png" alt="Medi Cloud Logo" style="height: 52px; width: auto; object-fit: contain;">
            <div>
              <div style="font-size: 0.8rem; color: var(--text-muted);">GSTIN: 09AAACM1234F1Z8 • Hospital Tax Invoice</div>
              <div style="font-size: 0.75rem; color: var(--text-light); margin-top: 0.15rem;">Medical Enclave, Meerut, Uttar Pradesh, India - 250002</div>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 1.3rem; font-weight: 800; color: var(--primary-700);">INVOICE</div>
            <div style="font-size: 0.85rem; font-weight: 700; color: var(--text-main);"># ${b.id}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted);">Date: ${Utils.formatDate(b.date)}</div>
          </div>
        </div>

        <!-- Billed To Strip -->
        <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem; background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 1rem; font-size: 0.85rem; margin-bottom: 1.5rem;">
          <div>
            <div style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Billed To (Patient):</div>
            <div style="font-size: 1.05rem; font-weight: 800; color: var(--text-main); margin-top: 0.25rem;">${b.patientName}</div>
            <div>Patient ID: <b>${b.patientId}</b></div>
            <div>Phone: ${patient.phone}</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Payment Status:</div>
            <div style="margin-top: 0.25rem;">
              <span class="badge ${b.status === 'Paid' ? 'badge-success' : 'badge-warning'}" style="font-size: 0.9rem; padding: 0.35rem 0.85rem;">
                ${b.status}
              </span>
            </div>
            <div style="margin-top: 0.35rem;">Amount Cleared: <b>${Utils.formatCurrency(b.paidAmount || 0)}</b></div>
          </div>
        </div>

        <!-- Line Items Table -->
        <table style="width: 100%; border-collapse: collapse; font-size: 0.875rem; margin-bottom: 1.5rem;">
          <thead>
            <tr style="border-bottom: 2px solid var(--border-color); background: #f8fafc; text-align: left;">
              <th style="padding: 0.75rem 0.85rem;">#</th>
              <th style="padding: 0.75rem 0.85rem;">Item / Service Description</th>
              <th style="padding: 0.75rem 0.85rem; text-align: center;">Qty</th>
              <th style="padding: 0.75rem 0.85rem; text-align: right;">Unit Rate</th>
              <th style="padding: 0.75rem 0.85rem; text-align: right;">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${(b.items || []).map((it, idx) => `
              <tr style="border-bottom: 1px solid var(--border-light);">
                <td style="padding: 0.75rem 0.85rem; color: var(--text-muted);">${idx + 1}</td>
                <td style="padding: 0.75rem 0.85rem; font-weight: 600; color: var(--text-main);">${it.desc}</td>
                <td style="padding: 0.75rem 0.85rem; text-align: center;">${it.qty}</td>
                <td style="padding: 0.75rem 0.85rem; text-align: right;">${Utils.formatCurrency(it.unitPrice)}</td>
                <td style="padding: 0.75rem 0.85rem; text-align: right; font-weight: 700;">${Utils.formatCurrency(it.amount)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <!-- Totals Summary -->
        <div style="display: flex; justify-content: flex-end; margin-bottom: 2rem;">
          <div style="width: 300px; display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.875rem;">
            <div style="display: flex; justify-content: space-between; color: var(--text-muted);">
              <span>Gross Subtotal:</span>
              <span>${Utils.formatCurrency(b.subtotal)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; color: var(--text-muted);">
              <span>Hospital Discount:</span>
              <span>- ${Utils.formatCurrency(b.discount || 0)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; color: var(--text-muted);">
              <span>Applicable GST / Taxes (5%):</span>
              <span>${Utils.formatCurrency(b.tax || 0)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 1.15rem; font-weight: 800; color: var(--primary-900); border-top: 2px solid var(--border-color); padding-top: 0.5rem;">
              <span>Net Payable Total:</span>
              <span>${Utils.formatCurrency(b.total)}</span>
            </div>
          </div>
        </div>

        <!-- Footer Notice -->
        <div style="border-top: 1px solid var(--border-color); padding-top: 1.5rem; display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-muted);">
          <div>
            Computer generated hospital tax receipt.<br>For billing queries contact accounts@medicloud.com
          </div>
          <div style="text-align: right;">
            <div>Authorized Accounts Officer</div>
            <div style="font-weight: 700; color: var(--text-main);">Medi Cloud Accounts Dept.</div>
          </div>
        </div>
      </div>
    `;

    Utils.openModal('invoiceModal');
  }
};
