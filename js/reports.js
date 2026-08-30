/**
 * MEDI CLOUD — Reports & Clinical Analytics Controller
 */

document.addEventListener('DOMContentLoaded', () => {
  Reports.init();
});

const Reports = {
  init() {
    this.initPatientTrendsChart();
    this.initAppointmentsChart();
    this.initRevenueChart();
    this.initDeptWorkloadChart();
    this.initPharmacyUsageChart();
    this.initOxygenConsumptionChart();
  },

  // 1. Patient Registration Trends
  initPatientTrendsChart() {
    const ctx = document.getElementById('analyticsPatientTrendsChart');
    if (!ctx || typeof Chart === 'undefined') return;

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
        datasets: [
          {
            label: 'OPD Patients',
            data: [980, 1120, 1050, 1240, 1310, 1280, 1420, 1248],
            borderColor: '#0284c7',
            backgroundColor: 'rgba(2, 132, 199, 0.08)',
            fill: true,
            tension: 0.35,
            borderWidth: 2.5
          },
          {
            label: 'Inpatient Admissions',
            data: [140, 160, 155, 180, 195, 175, 210, 185],
            borderColor: '#0f766e',
            backgroundColor: 'rgba(15, 118, 110, 0.08)',
            fill: true,
            tension: 0.35,
            borderWidth: 2.5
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
  },

  // 2. Appointment Statistics Doughnut
  initAppointmentsChart() {
    const ctx = document.getElementById('analyticsAptChart');
    if (!ctx || typeof Chart === 'undefined') return;

    new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Completed', 'Confirmed', 'Scheduled', 'Cancelled', 'Waiting'],
        datasets: [{
          data: [62, 18, 12, 5, 3],
          backgroundColor: ['#10b981', '#0284c7', '#3b82f6', '#ef4444', '#f59e0b'],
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
        cutout: '65%'
      }
    });
  },

  // 3. Monthly Revenue Growth Bar Chart
  initRevenueChart() {
    const ctx = document.getElementById('analyticsRevenueChart');
    if (!ctx || typeof Chart === 'undefined') return;

    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'],
        datasets: [{
          label: 'Hospital Collections (in Lakhs ₹)',
          data: [14.5, 16.8, 15.2, 18.4, 21.0, 19.8, 22.5, 18.5],
          backgroundColor: '#0284c7',
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: { grid: { color: '#f1f5f9' } },
          x: { grid: { display: false } }
        }
      }
    });
  },

  // 4. Department Workload
  initDeptWorkloadChart() {
    const ctx = document.getElementById('analyticsDeptChart');
    if (!ctx || typeof Chart === 'undefined') return;

    new Chart(ctx, {
      type: 'polarArea',
      data: {
        labels: ['Cardiology', 'General Med', 'Orthopedics', 'Emergency', 'Gynecology', 'Surgery', 'Pediatrics'],
        datasets: [{
          data: [32, 28, 22, 18, 16, 14, 12],
          backgroundColor: [
            'rgba(2, 132, 199, 0.75)',
            'rgba(15, 118, 110, 0.75)',
            'rgba(139, 92, 246, 0.75)',
            'rgba(239, 68, 68, 0.75)',
            'rgba(245, 158, 11, 0.75)',
            'rgba(59, 130, 246, 0.75)',
            'rgba(16, 185, 129, 0.75)'
          ]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right', labels: { boxWidth: 10, font: { family: 'Plus Jakarta Sans', size: 11 } } }
        }
      }
    });
  },

  // 5. Pharmacy Medicine Usage
  initPharmacyUsageChart() {
    const ctx = document.getElementById('analyticsPharmacyChart');
    if (!ctx || typeof Chart === 'undefined') return;

    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Paracetamol', 'Amlodipine', 'Metformin', 'Pantoprazole', 'Amoxicillin', 'Atorvastatin'],
        datasets: [{
          label: 'Units Dispensed this Month',
          data: [1420, 980, 850, 780, 620, 540],
          backgroundColor: '#0f766e',
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { grid: { color: '#f1f5f9' } },
          y: { grid: { display: false } }
        }
      }
    });
  },

  // 6. Oxygen Consumption
  initOxygenConsumptionChart() {
    const ctx = document.getElementById('analyticsOxygenChart');
    if (!ctx || typeof Chart === 'undefined') return;

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
        datasets: [{
          label: 'Oxygen Flow Rate (Litres / Hour)',
          data: [120, 110, 240, 310, 280, 190],
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.15)',
          fill: true,
          tension: 0.4,
          borderWidth: 2.5
        }]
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
};
