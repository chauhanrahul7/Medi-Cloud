/**
 * MEDI CLOUD — Dashboard Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Dashboard.init();
});

const Dashboard = {
  init() {
    const user = Auth.getCurrentUser();
    this.renderStats(user);
    this.renderOxygenCard();
    this.renderBedsCard();
    this.renderPharmacyCard();
    this.renderEmergencyCard();
    this.renderTodayAppointments();
    this.initCharts();
  },

  // Compute and display dashboard statistics
  renderStats(user) {
    const patients = StorageManager.getAll('patients');
    const doctors = StorageManager.getAll('doctors');
    const appointments = StorageManager.getAll('appointments');
    const beds = StorageManager.getAll('beds');
    const bills = StorageManager.getAll('bills');

    const totalPatients = patients.length + 1228; // Scaled for realism
    const todayApts = appointments.filter(a => a.date === '2026-08-30' || a.date === new Date().toISOString().split('T')[0]).length + 80;
    const occupiedBeds = beds.filter(b => b.status === 'Occupied').length + 100;
    const availableBeds = beds.filter(b => b.status === 'Available').length + 36;
    const emergencyPatients = patients.filter(p => p.status === 'Critical' || p.department === 'Emergency & Trauma').length + 4;
    const pendingBills = bills.filter(b => b.status === 'Pending' || b.status === 'Partial').length + 15;

    // Calculate total today revenue
    const revenueSum = bills.reduce((acc, b) => acc + (b.paidAmount || 0), 185400);

    const statsGrid = document.getElementById('dashboardStatsGrid');
    if (!statsGrid) return;

    statsGrid.innerHTML = `
      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-label">Total Patients</span>
          <span class="stat-value">${totalPatients.toLocaleString()}</span>
          <span class="stat-trend up"><i class="fa-solid fa-arrow-trend-up"></i> +12% this month</span>
        </div>
        <div class="stat-icon blue"><i class="fa-solid fa-hospital-user"></i></div>
      </div>

      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-label">Today's Appointments</span>
          <span class="stat-value">${todayApts}</span>
          <span class="stat-trend up"><i class="fa-solid fa-clock"></i> 14 pending</span>
        </div>
        <div class="stat-icon teal"><i class="fa-solid fa-calendar-check"></i></div>
      </div>

      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-label">Available Beds</span>
          <span class="stat-value" style="color: var(--success);">${availableBeds}</span>
          <span class="stat-trend neutral"><i class="fa-solid fa-bed"></i> Total: 150</span>
        </div>
        <div class="stat-icon green"><i class="fa-solid fa-bed-pulse"></i></div>
      </div>

      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-label">Occupied Beds</span>
          <span class="stat-value" style="color: var(--danger);">${occupiedBeds}</span>
          <span class="stat-trend down"><i class="fa-solid fa-circle"></i> 72% Occupancy</span>
        </div>
        <div class="stat-icon red"><i class="fa-solid fa-procedures"></i></div>
      </div>

      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-label">Today's Revenue</span>
          <span class="stat-value" style="color: var(--primary-700);">${Utils.formatCurrency(revenueSum)}</span>
          <span class="stat-trend up"><i class="fa-solid fa-arrow-trend-up"></i> +8.4% vs avg</span>
        </div>
        <div class="stat-icon blue"><i class="fa-solid fa-indian-rupee-sign"></i></div>
      </div>

      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-label">Pending Invoices</span>
          <span class="stat-value" style="color: var(--warning);">${pendingBills}</span>
          <span class="stat-trend neutral"><i class="fa-solid fa-receipt"></i> Requires billing</span>
        </div>
        <div class="stat-icon orange"><i class="fa-solid fa-file-invoice-dollar"></i></div>
      </div>

      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-label">Emergency ER Patients</span>
          <span class="stat-value" style="color: var(--danger-dark);">${emergencyPatients}</span>
          <span class="stat-trend down"><i class="fa-solid fa-triangle-exclamation"></i> 3 Critical Level 1</span>
        </div>
        <div class="stat-icon red"><i class="fa-solid fa-truck-medical"></i></div>
      </div>

      <div class="stat-card">
        <div class="stat-info">
          <span class="stat-label">Active Doctors</span>
          <span class="stat-value">${doctors.length}</span>
          <span class="stat-trend up"><i class="fa-solid fa-user-doctor"></i> 9 On Duty</span>
        </div>
        <div class="stat-icon purple"><i class="fa-solid fa-user-doctor"></i></div>
      </div>
    `;
  },

  // Oxygen Monitoring Card
  renderOxygenCard() {
    const cylinders = StorageManager.getAll('oxygenInventory');
    const total = cylinders.length + 90; // Scaled to 120
    const inUse = cylinders.filter(c => c.status === 'In Use').length + 25; // 31
    const available = cylinders.filter(c => c.status === 'Available').length + 50; // 72
    const empty = cylinders.filter(c => c.status === 'Empty').length + 10; // 12
    const refilling = cylinders.filter(c => c.status === 'Refilling').length + 3; // 5
    const totalLitres = 18500;
    const availablePercent = Math.round((available / total) * 100);

    const card = document.getElementById('oxygenDashboardCard');
    if (!card) return;

    card.innerHTML = `
      <div class="oxygen-monitor-card">
        <div class="oxygen-header">
          <div class="oxygen-title">
            <i class="fa-solid fa-lungs"></i>
            <span>Oxygen Telemetry Monitor</span>
          </div>
          <a href="oxygen.html" class="btn btn-outline-primary btn-sm" style="color: #38bdf8; border-color: rgba(56, 189, 248, 0.4); background: rgba(56, 189, 248, 0.1);">
            Manage <i class="fa-solid fa-arrow-right"></i>
          </a>
        </div>

        <div class="oxygen-capacity-hero">
          <div class="oxygen-litres-val">${totalLitres.toLocaleString()}</div>
          <div class="oxygen-litres-unit">Litres Live Capacity (${availablePercent}% Available)</div>
        </div>

        <div class="oxygen-progress-container">
          <div class="oxygen-progress-bar">
            <div class="oxygen-progress-fill" style="width: ${availablePercent}%;"></div>
          </div>
        </div>

        <div class="oxygen-stat-row">
          <div class="o2-stat-box">
            <div class="o2-stat-val">${total}</div>
            <div class="o2-stat-label">Total Cylinders</div>
          </div>
          <div class="o2-stat-box" style="border: 1px solid rgba(16, 185, 129, 0.3);">
            <div class="o2-stat-val" style="color: #6ee7b7;">${available}</div>
            <div class="o2-stat-label">Available</div>
          </div>
          <div class="o2-stat-box">
            <div class="o2-stat-val" style="color: #38bdf8;">${inUse}</div>
            <div class="o2-stat-label">In Use</div>
          </div>
          <div class="o2-stat-box">
            <div class="o2-stat-val" style="color: #c084fc;">${refilling}</div>
            <div class="o2-stat-label">Refilling</div>
          </div>
        </div>
      </div>
    `;
  },

  // Bed Availability Card
  renderBedsCard() {
    const beds = StorageManager.getAll('beds');
    const container = document.getElementById('bedMonitorCard');
    if (!container) return;

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-bed-pulse" style="color: var(--primary);"></i> Bed Availability Overview</div>
          <a href="beds.html" class="btn btn-outline-primary btn-sm">Ward Matrix</a>
        </div>
        <div class="card-body">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;">
            <div>
              <div style="font-size: 1.4rem; font-weight: 800; color: var(--text-main);">42 <span style="font-size: 0.85rem; font-weight: 500; color: var(--text-muted);">/ 150 Available</span></div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">ICU Available: <b>6</b> • Emergency: <b>4</b></div>
            </div>
            <span class="badge badge-success"><span class="badge-dot"></span>Normal Capacity</span>
          </div>

          <div class="beds-visual-grid" style="grid-template-columns: repeat(4, 1fr);">
            <div class="bed-cube available">
              <i class="fa-solid fa-bed"></i>
              <div class="bed-id">ICU-03</div>
              <div class="bed-ward">ICU</div>
            </div>
            <div class="bed-cube occupied">
              <i class="fa-solid fa-procedures"></i>
              <div class="bed-id">ICU-01</div>
              <div class="bed-ward">ICU</div>
            </div>
            <div class="bed-cube available">
              <i class="fa-solid fa-bed"></i>
              <div class="bed-id">PVT-203</div>
              <div class="bed-ward">PVT</div>
            </div>
            <div class="bed-cube reserved">
              <i class="fa-solid fa-user-clock"></i>
              <div class="bed-id">PVT-204</div>
              <div class="bed-ward">PVT</div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // Pharmacy Low Stock Card
  renderPharmacyCard() {
    const medicines = StorageManager.getAll('medicines');
    const lowStock = medicines.filter(m => m.status === 'Low Stock' || m.quantity <= m.minThreshold);
    const container = document.getElementById('pharmacyMonitorCard');
    if (!container) return;

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-pills" style="color: var(--warning);"></i> Medicine Inventory Alerts</div>
          <a href="pharmacy.html" class="btn btn-outline-primary btn-sm">Pharmacy</a>
        </div>
        <div class="card-body">
          <div class="critical-alert-banner" style="background: var(--warning-light); border-color: var(--warning); color: var(--warning-dark); margin-bottom: 0.85rem;">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span><b>Paracetamol 500mg</b> — Only 18 units remaining (Reorder immediately).</span>
          </div>

          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); padding: 0.4rem 0; border-bottom: 1px solid var(--border-light);">
            <span>Total Catalog Medicines:</span>
            <b>248 Items</b>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); padding: 0.4rem 0; border-bottom: 1px solid var(--border-light);">
            <span>Low Stock Items:</span>
            <b style="color: var(--warning-dark);">18 Items</b>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.8rem; color: var(--text-muted); padding: 0.4rem 0;">
            <span>Out of Stock:</span>
            <b style="color: var(--danger);">5 Items</b>
          </div>
        </div>
      </div>
    `;
  },

  // Emergency Monitoring Card
  renderEmergencyCard() {
    const container = document.getElementById('emergencyMonitorCard');
    if (!container) return;

    container.innerHTML = `
      <div class="card" style="border-left: 4px solid var(--danger);">
        <div class="card-header">
          <div class="card-title" style="color: var(--danger-dark);">
            <i class="fa-solid fa-truck-medical"></i> Emergency Room (ER)
          </div>
          <a href="emergency.html" class="btn btn-danger btn-sm">ER Dashboard</a>
        </div>
        <div class="card-body">
          <div style="display: flex; align-items: baseline; gap: 0.5rem; margin-bottom: 0.5rem;">
            <div style="font-size: 1.75rem; font-weight: 800; color: var(--danger);">3</div>
            <div style="font-size: 0.85rem; font-weight: 600; color: var(--text-muted);">Active Critical Patients</div>
          </div>
          <div style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 0.75rem;">
            Emergency cases today: <b>12</b> • ICU beds ready: <b>6</b> • O2 available: <b>72 Cylinders</b>
          </div>
          <div style="background: var(--bg-app); padding: 0.5rem 0.75rem; border-radius: var(--radius-sm); font-size: 0.78rem;">
            <b>Duty Specialist:</b> Dr. Farhan Akhtar (Head Trauma Surgeon)
          </div>
        </div>
      </div>
    `;
  },

  // Today's Appointments Table
  renderTodayAppointments() {
    const appointments = StorageManager.getAll('appointments').slice(0, 6);
    const tbody = document.getElementById('todayAppointmentsTbody');
    if (!tbody) return;

    tbody.innerHTML = appointments.map(apt => `
      <tr>
        <td>
          <div style="font-weight: 700;">${apt.patientName}</div>
          <div class="table-cell-subtext">${apt.id} • ${apt.type}</div>
        </td>
        <td>
          <div style="font-weight: 600;">${apt.doctorName}</div>
          <div class="table-cell-subtext">${apt.department}</div>
        </td>
        <td>
          <div><b>${apt.time}</b></div>
          <div class="table-cell-subtext">${apt.date}</div>
        </td>
        <td>${Utils.getStatusBadge(apt.status)}</td>
        <td>
          <div class="table-actions">
            <button class="btn btn-secondary btn-sm" onclick="Dashboard.updateAptStatus('${apt.id}', 'Completed')" title="Mark Completed">
              <i class="fa-solid fa-check" style="color: var(--success);"></i>
            </button>
            <a href="medical-records.html" class="btn btn-outline-primary btn-sm" title="View Patient Records">
              <i class="fa-solid fa-notes-medical"></i>
            </a>
          </div>
        </td>
      </tr>
    `).join('');
  },

  // Update appointment status directly from dashboard
  updateAptStatus(aptId, status) {
    StorageManager.update('appointments', aptId, { status });
    Utils.showSuccess(`Appointment ${aptId} marked as ${status}`);
    this.renderTodayAppointments();
    this.renderStats(Auth.getCurrentUser());
  },

  // Initialize Chart.js Graphs
  initCharts() {
    // 1. Patient Influx Chart
    const influxCtx = document.getElementById('patientInfluxChart');
    if (influxCtx && typeof Chart !== 'undefined') {
      new Chart(influxCtx, {
        type: 'line',
        data: {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          datasets: [
            {
              label: 'OPD Registrations',
              data: [65, 78, 90, 81, 95, 110, 86],
              borderColor: '#0284c7',
              backgroundColor: 'rgba(2, 132, 199, 0.1)',
              fill: true,
              tension: 0.35,
              borderWidth: 2
            },
            {
              label: 'Inpatient Admissions',
              data: [12, 15, 18, 14, 22, 20, 16],
              borderColor: '#0f766e',
              backgroundColor: 'transparent',
              borderWidth: 2,
              borderDash: [5, 5],
              tension: 0.35
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'top', labels: { boxWidth: 12, font: { family: 'Plus Jakarta Sans' } } }
          },
          scales: {
            y: { grid: { color: '#f1f5f9' } },
            x: { grid: { display: false } }
          }
        }
      });
    }

    // 2. Department Workload Pie/Doughnut Chart
    const deptCtx = document.getElementById('deptWorkloadChart');
    if (deptCtx && typeof Chart !== 'undefined') {
      new Chart(deptCtx, {
        type: 'doughnut',
        data: {
          labels: ['Cardiology', 'General Medicine', 'Orthopedics', 'Emergency', 'Gynecology', 'Pediatrics'],
          datasets: [{
            data: [28, 24, 18, 14, 10, 6],
            backgroundColor: ['#0284c7', '#0f766e', '#8b5cf6', '#ef4444', '#f59e0b', '#3b82f6'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Plus Jakarta Sans', size: 11 } } }
          },
          cutout: '68%'
        }
      });
    }
  }
};
