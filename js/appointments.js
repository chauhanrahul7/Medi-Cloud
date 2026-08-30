/**
 * MEDI CLOUD — Appointments Module Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Appointments.init();
});

const Appointments = {
  currentView: 'list', // 'list' or 'calendar'

  init() {
    this.renderAppointments();
    this.populateDropdowns();
    this.setupFilters();
  },

  renderAppointments() {
    if (this.currentView === 'list') {
      this.renderListView();
    } else {
      this.renderCalendarView();
    }
  },

  // List View
  renderListView() {
    const query = (document.getElementById('aptSearchInput')?.value || '').toLowerCase();
    const statusFilter = document.getElementById('aptStatusFilter')?.value || 'ALL';
    const typeFilter = document.getElementById('aptTypeFilter')?.value || 'ALL';

    let list = StorageManager.getAll('appointments');

    if (query) {
      list = list.filter(a => a.patientName.toLowerCase().includes(query) || a.doctorName.toLowerCase().includes(query) || a.id.toLowerCase().includes(query));
    }
    if (statusFilter !== 'ALL') {
      list = list.filter(a => a.status === statusFilter);
    }
    if (typeFilter !== 'ALL') {
      list = list.filter(a => a.type === typeFilter);
    }

    const tbody = document.getElementById('aptTableBody');
    const badge = document.getElementById('aptCountBadge');
    if (badge) badge.textContent = `${list.length} Appointments`;

    if (!tbody) return;

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8">
            <div class="empty-state">
              <div class="empty-state-icon"><i class="fa-solid fa-calendar-xmark"></i></div>
              <div class="empty-state-title">No appointments found</div>
              <div class="empty-state-text">Book a consultation or change your active filters.</div>
              <button class="btn btn-primary btn-sm" onclick="Appointments.openBookModal()"><i class="fa-solid fa-calendar-plus"></i> Book Appointment</button>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map(a => `
      <tr>
        <td><span style="font-weight: 800; color: var(--primary-700);">${a.id}</span></td>
        <td>
          <div style="font-weight: 700; color: var(--text-main);">${a.patientName}</div>
          <div class="table-cell-subtext">${a.patientId || '-'}</div>
        </td>
        <td>
          <div style="font-weight: 600;">${a.doctorName}</div>
          <div class="table-cell-subtext">${a.department}</div>
        </td>
        <td>
          <div><b>${a.time}</b></div>
          <div class="table-cell-subtext">${Utils.formatDate(a.date)}</div>
        </td>
        <td><span class="badge badge-neutral">${a.type}</span></td>
        <td><div style="max-width: 200px; font-size: 0.8rem; color: var(--text-muted);">${a.reason}</div></td>
        <td>${Utils.getStatusBadge(a.status)}</td>
        <td>
          <div class="table-actions">
            ${a.status !== 'Completed' ? `
              <button class="btn btn-secondary btn-sm" onclick="Appointments.changeStatus('${a.id}', 'Completed')" title="Mark Completed">
                <i class="fa-solid fa-circle-check" style="color: var(--success);"></i>
              </button>
            ` : ''}
            ${a.status === 'Scheduled' ? `
              <button class="btn btn-secondary btn-sm" onclick="Appointments.changeStatus('${a.id}', 'Confirmed')" title="Confirm">
                <i class="fa-solid fa-thumbs-up" style="color: var(--primary);"></i>
              </button>
            ` : ''}
            <button class="btn btn-secondary btn-sm" onclick="Appointments.cancelAppointment('${a.id}')" title="Cancel Appointment">
              <i class="fa-solid fa-xmark" style="color: var(--danger);"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  },

  // Calendar View
  renderCalendarView() {
    const container = document.getElementById('calendarScheduleView');
    if (!container) return;

    const appointments = StorageManager.getAll('appointments');

    // Group by Date
    const grouped = {};
    appointments.forEach(a => {
      const d = a.date || 'Upcoming';
      if (!grouped[d]) grouped[d] = [];
      grouped[d].push(a);
    });

    let html = '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.25rem;">';

    for (const [date, apts] of Object.entries(grouped)) {
      html += `
        <div class="card">
          <div class="card-header" style="background: var(--primary-50); padding: 0.85rem 1.15rem;">
            <div class="card-title" style="font-size: 0.95rem; color: var(--primary-800);">
              <i class="fa-regular fa-calendar"></i> ${Utils.formatDate(date)}
            </div>
            <span class="badge badge-info">${apts.length} Slots</span>
          </div>
          <div class="card-body" style="padding: 0.85rem; display: flex; flex-direction: column; gap: 0.65rem;">
            ${apts.map(a => `
              <div style="background: var(--bg-app); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.65rem; font-size: 0.825rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                  <span style="font-weight: 700; color: var(--text-main);">${a.time}</span>
                  ${Utils.getStatusBadge(a.status)}
                </div>
                <div style="font-weight: 600; color: var(--primary-700);">${a.patientName}</div>
                <div style="font-size: 0.75rem; color: var(--text-muted);">${a.doctorName} (${a.department})</div>
                <div style="font-size: 0.72rem; color: var(--text-light); margin-top: 0.25rem;">Reason: ${a.reason}</div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    html += '</div>';
    container.innerHTML = html;
  },

  // Toggle View
  switchView(view) {
    this.currentView = view;
    document.getElementById('btnListView').classList.toggle('active', view === 'list');
    document.getElementById('btnCalendarView').classList.toggle('active', view === 'calendar');

    document.getElementById('aptListViewContainer').style.display = view === 'list' ? 'block' : 'none';
    document.getElementById('calendarScheduleView').style.display = view === 'calendar' ? 'block' : 'none';

    this.renderAppointments();
  },

  // Filters
  setupFilters() {
    const searchInput = document.getElementById('aptSearchInput');
    const statusFilter = document.getElementById('aptStatusFilter');
    const typeFilter = document.getElementById('aptTypeFilter');

    if (searchInput) searchInput.addEventListener('input', () => this.renderAppointments());
    if (statusFilter) statusFilter.addEventListener('change', () => this.renderAppointments());
    if (typeFilter) typeFilter.addEventListener('change', () => this.renderAppointments());
  },

  // Populate Dropdowns
  populateDropdowns() {
    const patients = StorageManager.getAll('patients');
    const doctors = StorageManager.getAll('doctors');

    const patientSelect = document.getElementById('bookPatientSelect');
    if (patientSelect) {
      patientSelect.innerHTML = patients.map(p => `<option value="${p.name}" data-id="${p.id}">${p.name} (${p.id} • ${p.phone})</option>`).join('');
    }

    const docSelect = document.getElementById('bookDoctorSelect');
    if (docSelect) {
      docSelect.innerHTML = doctors.map(d => `<option value="${d.name}" data-id="${d.id}" data-dept="${d.department}">${d.name} — ${d.department}</option>`).join('');
      docSelect.addEventListener('change', () => {
        const selected = docSelect.options[docSelect.selectedIndex];
        document.getElementById('bookDeptInput').value = selected.getAttribute('data-dept') || 'General Medicine';
      });
    }
  },

  // Open Book Modal
  openBookModal() {
    document.getElementById('bookAptForm').reset();
    document.getElementById('bookDateInput').value = new Date().toISOString().split('T')[0];
    
    // Auto set dept for first doc
    const docSelect = document.getElementById('bookDoctorSelect');
    if (docSelect && docSelect.options.length > 0) {
      document.getElementById('bookDeptInput').value = docSelect.options[0].getAttribute('data-dept') || 'Cardiology';
    }

    Utils.openModal('bookAptModal');
  },

  // Save Booked Appointment
  saveAppointment(e) {
    e.preventDefault();

    const patientSelect = document.getElementById('bookPatientSelect');
    const selectedPatient = patientSelect.options[patientSelect.selectedIndex];
    const patientName = selectedPatient.value;
    const patientId = selectedPatient.getAttribute('data-id');

    const docSelect = document.getElementById('bookDoctorSelect');
    const selectedDoc = docSelect.options[docSelect.selectedIndex];
    const doctorName = selectedDoc.value;
    const doctorId = selectedDoc.getAttribute('data-id');
    const department = document.getElementById('bookDeptInput').value;

    const date = document.getElementById('bookDateInput').value;
    const time = document.getElementById('bookTimeInput').value;
    const type = document.getElementById('bookTypeInput').value;
    const reason = document.getElementById('bookReasonInput').value.trim() || 'General Consultation';

    const newId = 'MC-APT-' + Math.floor(516 + Math.random() * 900);
    const newApt = {
      id: newId,
      patientId,
      patientName,
      doctorId,
      doctorName,
      department,
      date,
      time,
      type,
      reason,
      status: 'Scheduled'
    };

    StorageManager.create('appointments', newApt);
    StorageManager.logActivity('Front Desk', 'Appointment Booked', `Booked ${type} with ${doctorName} for ${patientName}`);
    StorageManager.addNotification('New Appointment Scheduled', `${patientName} booked with ${doctorName} on ${date}`, 'success', 'appointments.html');

    Utils.closeModal('bookAptModal');
    Utils.showSuccess(`Appointment ${newId} booked successfully!`);
    this.renderAppointments();
  },

  // Change Status
  changeStatus(id, newStatus) {
    StorageManager.update('appointments', id, { status: newStatus });
    Utils.showSuccess(`Appointment ${id} status updated to ${newStatus}`);
    this.renderAppointments();
  },

  // Cancel
  cancelAppointment(id) {
    if (confirm(`Are you sure you want to cancel appointment ${id}?`)) {
      StorageManager.update('appointments', id, { status: 'Cancelled' });
      Utils.showWarning(`Appointment ${id} cancelled`);
      this.renderAppointments();
    }
  }
};
