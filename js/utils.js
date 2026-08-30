/**
 * MEDI CLOUD — Utilities & Helper Functions
 */

const Utils = {
  // Format Indian Currency INR (e.g. ₹ 1,85,400)
  formatCurrency(amount) {
    if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
    return '₹' + Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
  },

  // Format Date (YYYY-MM-DD or DD Mon YYYY)
  formatDate(dateStr) {
    if (!dateStr || dateStr === '-') return '-';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  },

  // Generate Status Badge HTML
  getStatusBadge(status) {
    if (!status) return `<span class="badge badge-neutral">Unknown</span>`;

    const statusMap = {
      // General & Medical Statuses
      'Available': 'badge-success',
      'In Stock': 'badge-success',
      'Completed': 'badge-success',
      'Verified': 'badge-success',
      'Paid': 'badge-success',
      'Active': 'badge-success',
      'Recovered': 'badge-success',

      'Occupied': 'badge-danger',
      'Critical': 'badge-danger',
      'Emergency': 'badge-danger',
      'Emergency Duty': 'badge-danger',
      'Out of Stock': 'badge-danger',
      'Expired': 'badge-danger',
      'Cancelled': 'badge-danger',

      'Low Stock': 'badge-warning',
      'Expiring Soon': 'badge-warning',
      'Reserved': 'badge-warning',
      'Waiting': 'badge-warning',
      'Pending': 'badge-warning',
      'Partial': 'badge-warning',
      'Busy': 'badge-warning',

      'In Use': 'badge-info',
      'Scheduled': 'badge-info',
      'Confirmed': 'badge-info',
      'Processing': 'badge-info',
      'Admitted': 'badge-info',
      'Under Treatment': 'badge-info',
      'Refilling': 'badge-purple',
      'Maintenance': 'badge-neutral',
      'On Leave': 'badge-neutral'
    };

    const badgeClass = statusMap[status] || 'badge-neutral';
    return `<span class="badge ${badgeClass}"><span class="badge-dot"></span>${status}</span>`;
  },

  // Toast Notification System
  showToast(message, title = 'Notification', type = 'info') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const icons = {
      success: 'fa-circle-check',
      error: 'fa-circle-exclamation',
      warning: 'fa-triangle-exclamation',
      info: 'fa-circle-info'
    };

    const toast = document.createElement('div');
    toast.className = `toast-item ${type}`;
    toast.innerHTML = `
      <i class="fa-solid ${icons[type] || 'fa-bell'} toast-icon"></i>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-msg">${message}</div>
      </div>
      <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      if (toast && toast.parentElement) {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(50px)';
        setTimeout(() => toast.remove(), 300);
      }
    }, 4500);
  },

  showSuccess(msg, title = 'Success') { this.showToast(msg, title, 'success'); },
  showError(msg, title = 'Error') { this.showToast(msg, title, 'error'); },
  showWarning(msg, title = 'Warning') { this.showToast(msg, title, 'warning'); },
  showInfo(msg, title = 'Info') { this.showToast(msg, title, 'info'); },

  // Modal Dialog Helpers
  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  },

  // Print specific printable element
  printElement(elementId) {
    const el = document.getElementById(elementId);
    if (!el) {
      window.print();
      return;
    }

    const originalContents = document.body.innerHTML;
    const printContents = el.innerHTML;

    document.body.innerHTML = `<div class="print-container" style="padding: 20px; font-family: 'Plus Jakarta Sans', sans-serif;">${printContents}</div>`;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload(); // Reload to restore event listeners cleanly
  }
};
