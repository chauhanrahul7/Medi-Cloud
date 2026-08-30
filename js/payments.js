/**
 * MEDI CLOUD — Payments & Financial Transactions Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Payments.init();
});

const Payments = {
  init() {
    this.renderStats();
    this.renderPaymentsTable();
    this.populatePendingBills();
    this.setupFilters();
  },

  renderStats() {
    const payments = StorageManager.getAll('payments');
    const totalCollected = payments.reduce((acc, p) => acc + (p.amount || 0), 185400);
    const upiCollected = payments.filter(p => p.paymentMethod === 'UPI').reduce((acc, p) => acc + p.amount, 45200);
    const cardCollected = payments.filter(p => p.paymentMethod.includes('Card')).reduce((acc, p) => acc + p.amount, 68000);
    const cashCollected = payments.filter(p => p.paymentMethod === 'Cash').reduce((acc, p) => acc + p.amount, 22200);

    const statsGrid = document.getElementById('paymentsStatsGrid');
    if (statsGrid) {
      statsGrid.innerHTML = `
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Collections</span>
            <span class="stat-value" style="color: var(--success-dark);">${Utils.formatCurrency(totalCollected)}</span>
            <span class="stat-trend up">${payments.length} Transactions</span>
          </div>
          <div class="stat-icon green"><i class="fa-solid fa-circle-check"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">UPI / Digital Payments</span>
            <span class="stat-value" style="color: var(--primary);">${Utils.formatCurrency(upiCollected)}</span>
            <span class="stat-trend neutral">Instant settlement</span>
          </div>
          <div class="stat-icon blue"><i class="fa-solid fa-mobile-screen"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">POS Card Swipes</span>
            <span class="stat-value" style="color: var(--teal-600);">${Utils.formatCurrency(cardCollected)}</span>
            <span class="stat-trend neutral">Debit / Credit</span>
          </div>
          <div class="stat-icon teal"><i class="fa-solid fa-credit-card"></i></div>
        </div>

        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Counter Cash Collection</span>
            <span class="stat-value" style="color: var(--warning-dark);">${Utils.formatCurrency(cashCollected)}</span>
            <span class="stat-trend neutral">Daily cash drawer</span>
          </div>
          <div class="stat-icon orange"><i class="fa-solid fa-money-bill-wave"></i></div>
        </div>
      `;
    }
  },

  renderPaymentsTable() {
    const query = (document.getElementById('paySearchInput')?.value || '').toLowerCase();
    const methodFilter = document.getElementById('payMethodFilter')?.value || 'ALL';

    let list = StorageManager.getAll('payments');

    if (query) {
      list = list.filter(p => p.patientName.toLowerCase().includes(query) || p.billId.toLowerCase().includes(query) || p.txnRef.toLowerCase().includes(query));
    }
    if (methodFilter !== 'ALL') {
      list = list.filter(p => p.paymentMethod.includes(methodFilter));
    }

    const tbody = document.getElementById('paymentsTableBody');
    const badge = document.getElementById('payCountBadge');
    if (badge) badge.textContent = `${list.length} Transactions`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-state-title">No payment transactions found</div></div></td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(p => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${p.id}</span></td>
        <td>
          <a href="billing.html" style="font-weight: 700; color: var(--primary);">${p.billId}</a>
        </td>
        <td><div style="font-weight: 700; color: var(--text-main);">${p.patientName}</div></td>
        <td>
          <span style="font-weight: 800; font-size: 1rem; color: var(--success-dark);">${Utils.formatCurrency(p.amount)}</span>
        </td>
        <td>
          <span class="badge badge-neutral"><i class="fa-solid fa-money-check"></i> ${p.paymentMethod}</span>
        </td>
        <td><div style="font-family: monospace; font-size: 0.8rem; color: var(--text-muted);">${p.txnRef}</div></td>
        <td><div style="font-size: 0.78rem; color: var(--text-light);">${p.date}</div></td>
      </tr>
    `).join('');
  },

  setupFilters() {
    const searchInput = document.getElementById('paySearchInput');
    const methodFilter = document.getElementById('payMethodFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderPaymentsTable());
    if (methodFilter) methodFilter.addEventListener('change', () => this.renderPaymentsTable());
  },

  populatePendingBills() {
    const pendingBills = StorageManager.getAll('bills').filter(b => b.status !== 'Paid');
    const select = document.getElementById('directPayBillSelect');
    if (!select) return;

    if (pendingBills.length === 0) {
      select.innerHTML = `<option value="">No pending unpaid bills</option>`;
    } else {
      select.innerHTML = pendingBills.map(b => `
        <option value="${b.id}" data-due="${b.total - (b.paidAmount || 0)}">
          ${b.id} — ${b.patientName} (Due: ${Utils.formatCurrency(b.total - (b.paidAmount || 0))})
        </option>
      `).join('');

      select.addEventListener('change', () => {
        const sel = select.options[select.selectedIndex];
        document.getElementById('directPayAmountInput').value = sel.getAttribute('data-due') || 0;
      });

      const firstOption = select.options[0];
      if (firstOption) {
        document.getElementById('directPayAmountInput').value = firstOption.getAttribute('data-due') || 0;
      }
    }
  },

  openRecordPaymentModal() {
    this.populatePendingBills();
    Utils.openModal('directPaymentModal');
  },

  saveDirectPayment(e) {
    e.preventDefault();

    const select = document.getElementById('directPayBillSelect');
    const billId = select.value;
    if (!billId) {
      Utils.showError('No pending invoice selected');
      return;
    }

    const amount = parseFloat(document.getElementById('directPayAmountInput').value);
    const paymentMethod = document.getElementById('directPayMethodSelect').value;

    const res = StorageManager.recordPayment({
      billId,
      amount,
      paymentMethod
    });

    if (res.success) {
      Utils.showSuccess(`Payment of ${Utils.formatCurrency(amount)} recorded! Bill status updated.`);
      Utils.closeModal('directPaymentModal');
      this.renderStats();
      this.renderPaymentsTable();
      this.populatePendingBills();
    }
  }
};
