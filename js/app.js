/**
 * MEDI CLOUD — Global App Shell & Navigation Layout
 */

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});

const App = {
  init() {
    // 1. Guard route if not on login page
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (currentPage === 'login.html' || currentPage === 'index.html') {
      return; // Handled by login logic
    }

    if (!Auth.requireAuth()) return;

    const user = Auth.getCurrentUser();

    // 2. Render Shared Sidebar & Topbar
    this.renderSidebar(user, currentPage);
    this.renderTopbar(user);

    // 3. Setup Global Search and Notification Listeners
    this.setupGlobalSearch();
    this.setupMobileDrawer();
    this.updateNotificationBadge();
  },

  // Generate and render Left Navigation Sidebar based on Role
  renderSidebar(user, currentPage) {
    const sidebarContainer = document.getElementById('appSidebar');
    if (!sidebarContainer) return;

    const role = user ? user.role : 'Admin';

    // Navigation item definitions with roles allowed
    const navSections = [
      {
        title: 'Core',
        items: [
          { name: 'Public Home', icon: 'fa-house-medical', link: 'index.html', roles: ['Admin', 'Doctor', 'Receptionist', 'Patient'] },
          { name: 'Dashboard', icon: 'fa-chart-pie', link: 'dashboard.html', roles: ['Admin', 'Doctor', 'Receptionist', 'Patient'] },
          { name: 'Patients', icon: 'fa-hospital-user', link: 'patients.html', roles: ['Admin', 'Doctor', 'Receptionist'] },
          { name: 'Doctors', icon: 'fa-user-doctor', link: 'doctors.html', roles: ['Admin'] },
          { name: 'Appointments', icon: 'fa-calendar-check', link: 'appointments.html', roles: ['Admin', 'Doctor', 'Receptionist', 'Patient'] },
          { name: 'Emergency Triage', icon: 'fa-truck-medical', link: 'emergency.html', roles: ['Admin', 'Doctor'] }
        ]
      },
      {
        title: 'Clinical & Diagnostics',
        items: [
          { name: 'Medical Records', icon: 'fa-notes-medical', link: 'medical-records.html', roles: ['Admin', 'Doctor', 'Patient'] },
          { name: 'Digital Reports', icon: 'fa-file-waveform', link: 'digital-reports.html', roles: ['Admin', 'Doctor', 'Patient'] },
          { name: 'Prescriptions', icon: 'fa-prescription-bottle-medical', link: 'prescriptions.html', roles: ['Admin', 'Doctor', 'Patient'] },
          { name: 'Laboratory', icon: 'fa-vials', link: 'laboratory.html', roles: ['Admin', 'Doctor', 'Patient'] }
        ]
      },
      {
        title: 'Logistics & Critical Supplies',
        items: [
          { name: 'Oxygen Management', icon: 'fa-lungs', link: 'oxygen.html', roles: ['Admin'] },
          { name: 'Pharmacy Inventory', icon: 'fa-pills', link: 'pharmacy.html', roles: ['Admin'] },
          { name: 'Blood Bank', icon: 'fa-droplet', link: 'blood-bank.html', roles: ['Admin'] },
          { name: 'Bed Management', icon: 'fa-bed-pulse', link: 'beds.html', roles: ['Admin', 'Receptionist'] },
          { name: 'Admissions', icon: 'fa-door-open', link: 'admissions.html', roles: ['Admin', 'Receptionist'] },
          { name: 'Discharge Summary', icon: 'fa-file-invoice', link: 'discharge.html', roles: ['Admin', 'Receptionist'] }
        ]
      },
      {
        title: 'Finance & Administration',
        items: [
          { name: 'Billing & Invoices', icon: 'fa-receipt', link: 'billing.html', roles: ['Admin', 'Receptionist', 'Patient'] },
          { name: 'Payment Gateway', icon: 'fa-credit-card', link: 'payments.html', roles: ['Admin', 'Receptionist', 'Patient'] },
          { name: 'Staff Management', icon: 'fa-user-nurse', link: 'staff.html', roles: ['Admin'] },
          { name: 'Departments', icon: 'fa-sitemap', link: 'departments.html', roles: ['Admin'] },
          { name: 'Reports & Analytics', icon: 'fa-chart-line', link: 'reports.html', roles: ['Admin'] },
          { name: 'Settings', icon: 'fa-gear', link: 'settings.html', roles: ['Admin'] }
        ]
      }
    ];

    let navHtml = `
      <div class="sidebar-header" style="padding: 0.75rem 1rem;">
        <a href="dashboard.html" class="brand-logo" style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
          <img src="assets/images/logo.png" alt="Medi Cloud Logo" style="height: 36px; width: auto; object-fit: contain; background: #ffffff; padding: 3px 8px; border-radius: 6px;">
          <span class="badge-prototype" style="font-size: 0.65rem;">PORTAL</span>
        </a>
      </div>
      <div class="sidebar-nav">
    `;

    navSections.forEach(section => {
      // Filter items accessible to current role
      const accessibleItems = section.items.filter(item => item.roles.includes(role));
      if (accessibleItems.length > 0) {
        navHtml += `<div class="nav-section-title">${section.title}</div>`;
        accessibleItems.forEach(item => {
          const isActive = currentPage === item.link;
          navHtml += `
            <a href="${item.link}" class="nav-link ${isActive ? 'active' : ''}">
              <i class="fa-solid ${item.icon}"></i>
              <span>${item.name}</span>
            </a>
          `;
        });
      }
    });

    navHtml += `
      </div>
      <div class="sidebar-footer">
        <div class="sidebar-user-card">
          <div class="user-avatar">${user.avatar || 'U'}</div>
          <div class="user-info">
            <div class="user-name">${user.name}</div>
            <div class="user-role-badge">${user.role}</div>
          </div>
          <button class="btn-sidebar-logout" title="Logout" onclick="Auth.logout()">
            <i class="fa-solid fa-right-from-bracket"></i>
          </button>
        </div>
      </div>
    `;

    sidebarContainer.innerHTML = navHtml;
  },

  // Render Topbar
  renderTopbar(user) {
    const topbarContainer = document.getElementById('appTopbar');
    if (!topbarContainer) return;

    const todayStr = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

    topbarContainer.innerHTML = `
      <div class="topbar-left">
        <button class="btn-toggle-sidebar" id="sidebarToggleBtn" title="Toggle Navigation">
          <i class="fa-solid fa-bars"></i>
        </button>
        <div class="topbar-search">
          <i class="fa-solid fa-magnifying-glass"></i>
          <input type="text" id="globalSearchInput" placeholder="Search patients, doctors, medicines, records..." autocomplete="off">
        </div>
      </div>

      <div class="topbar-right">
        <div class="hospital-badge">
          <i class="fa-solid fa-hospital"></i>
          <span>Medi Cloud Hospital</span>
        </div>

        <a href="emergency.html" class="emergency-live-indicator" title="Live Emergency Triage Status">
          <span class="pulse-dot"></span>
          <span>ER LIVE (3 Critical)</span>
        </a>

        <div class="topbar-date">
          <i class="fa-regular fa-calendar"></i>
          <span>${todayStr}</span>
        </div>

        <button class="btn-icon-badge" id="btnNotifications" title="Notifications" onclick="App.toggleNotifications()">
          <i class="fa-regular fa-bell"></i>
          <span class="badge-count" id="notifUnreadCount">2</span>
        </button>

        <a href="profile.html" class="user-avatar" title="View Profile" style="cursor: pointer; text-decoration: none;">
          ${user.avatar || 'U'}
        </a>
      </div>
    `;
  },

  // Global Search
  setupGlobalSearch() {
    const searchInput = document.getElementById('globalSearchInput');
    if (!searchInput) return;

    // Create Search Modal if not exists
    let modal = document.getElementById('globalSearchModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'globalSearchModal';
      modal.className = 'global-search-modal';
      modal.innerHTML = `
        <div class="search-box-card">
          <div class="search-modal-header">
            <i class="fa-solid fa-magnifying-glass" style="color: var(--primary);"></i>
            <input type="text" id="modalSearchInput" placeholder="Search everything in Medi Cloud..." autocomplete="off">
            <button class="btn-close-modal" onclick="document.getElementById('globalSearchModal').classList.remove('active')">&times;</button>
          </div>
          <div class="search-results-container" id="searchResultsList">
            <div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.9rem;">
              Type patient name, doctor, medicine, cylinder ID, bill or test...
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
      });
    }

    const openSearch = () => {
      modal.classList.add('active');
      const input = document.getElementById('modalSearchInput');
      input.focus();
      input.value = searchInput.value;
      this.executeGlobalSearch(input.value);
    };

    searchInput.addEventListener('focus', openSearch);
    searchInput.addEventListener('input', openSearch);

    const modalInput = document.getElementById('modalSearchInput');
    modalInput.addEventListener('input', (e) => {
      this.executeGlobalSearch(e.target.value);
    });

    // Keyboard shortcut (Ctrl + K / Cmd + K)
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        openSearch();
      }
    });
  },

  // Execute global multi-collection search
  executeGlobalSearch(query) {
    const resultsContainer = document.getElementById('searchResultsList');
    if (!resultsContainer) return;

    const q = (query || '').trim().toLowerCase();
    if (!q) {
      resultsContainer.innerHTML = `
        <div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.9rem;">
          Type patient name, doctor, medicine, cylinder ID, bill or test...
        </div>
      `;
      return;
    }

    const patients = StorageManager.getAll('patients').filter(p => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.phone.includes(q));
    const doctors = StorageManager.getAll('doctors').filter(d => d.name.toLowerCase().includes(q) || d.department.toLowerCase().includes(q));
    const medicines = StorageManager.getAll('medicines').filter(m => m.name.toLowerCase().includes(q) || m.genericName.toLowerCase().includes(q));
    const appointments = StorageManager.getAll('appointments').filter(a => a.patientName.toLowerCase().includes(q) || a.doctorName.toLowerCase().includes(q));
    const oxygen = StorageManager.getAll('oxygenInventory').filter(o => o.id.toLowerCase().includes(q) || o.location.toLowerCase().includes(q));

    let html = '';

    if (patients.length === 0 && doctors.length === 0 && medicines.length === 0 && appointments.length === 0 && oxygen.length === 0) {
      resultsContainer.innerHTML = `
        <div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.9rem;">
          No matching records found for "<b>${query}</b>"
        </div>
      `;
      return;
    }

    // Patient results
    patients.forEach(p => {
      html += `
        <a href="patients.html" class="search-result-item">
          <div class="search-result-icon"><i class="fa-solid fa-user"></i></div>
          <div style="flex: 1;">
            <div style="font-weight: 700; font-size: 0.9rem;">${p.name} <span style="font-size: 0.75rem; color: var(--text-muted);">(${p.id})</span></div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">${p.gender}, ${p.age} yrs • ${p.bloodGroup} • ${p.department}</div>
          </div>
          ${Utils.getStatusBadge(p.status)}
        </a>
      `;
    });

    // Doctor results
    doctors.forEach(d => {
      html += `
        <a href="doctors.html" class="search-result-item">
          <div class="search-result-icon" style="background: var(--teal-light); color: var(--teal-600);"><i class="fa-solid fa-user-doctor"></i></div>
          <div style="flex: 1;">
            <div style="font-weight: 700; font-size: 0.9rem;">${d.name}</div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">${d.specialization} • ${d.department}</div>
          </div>
          ${Utils.getStatusBadge(d.status)}
        </a>
      `;
    });

    // Medicine results
    medicines.forEach(m => {
      html += `
        <a href="pharmacy.html" class="search-result-item">
          <div class="search-result-icon" style="background: var(--warning-light); color: var(--warning-dark);"><i class="fa-solid fa-pills"></i></div>
          <div style="flex: 1;">
            <div style="font-weight: 700; font-size: 0.9rem;">${m.name}</div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">${m.category} • ${m.quantity} ${m.unit} in stock</div>
          </div>
          ${Utils.getStatusBadge(m.status)}
        </a>
      `;
    });

    // Oxygen cylinders
    oxygen.forEach(o => {
      html += `
        <a href="oxygen.html" class="search-result-item">
          <div class="search-result-icon" style="background: #e0f2fe; color: #0284c7;"><i class="fa-solid fa-lungs"></i></div>
          <div style="flex: 1;">
            <div style="font-weight: 700; font-size: 0.9rem;">${o.id} (${o.type})</div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">${o.location} • ${o.currentQuantity}/${o.capacity} L</div>
          </div>
          ${Utils.getStatusBadge(o.status)}
        </a>
      `;
    });

    resultsContainer.innerHTML = html;
  },

  // Mobile Drawer Toggle
  setupMobileDrawer() {
    const toggleBtn = document.getElementById('sidebarToggleBtn');
    const sidebar = document.getElementById('appSidebar');

    let overlay = document.getElementById('sidebarOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'sidebarOverlay';
      overlay.className = 'sidebar-overlay';
      document.body.appendChild(overlay);
    }

    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('sidebar-open');
        overlay.classList.toggle('active');
      });

      overlay.addEventListener('click', () => {
        sidebar.classList.remove('sidebar-open');
        overlay.classList.remove('active');
      });

      // Auto-close on link click in mobile view
      sidebar.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
          if (window.innerWidth <= 992) {
            sidebar.classList.remove('sidebar-open');
            overlay.classList.remove('active');
          }
        });
      });
    }
  },

  // Notification Drawer
  toggleNotifications() {
    let modal = document.getElementById('notifModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'notifModal';
      modal.className = 'modal-overlay';
      modal.innerHTML = `
        <div class="modal-content" style="max-width: 480px;">
          <div class="modal-header">
            <div class="modal-title"><i class="fa-solid fa-bell"></i> Notifications Center</div>
            <button class="btn-close-modal" onclick="Utils.closeModal('notifModal')">&times;</button>
          </div>
          <div class="modal-body" id="notifListBody" style="padding: 0.75rem;"></div>
          <div class="modal-footer" style="justify-content: space-between;">
            <button class="btn btn-secondary btn-sm" onclick="App.markAllNotificationsRead()">Mark all as read</button>
            <button class="btn btn-primary btn-sm" onclick="Utils.closeModal('notifModal')">Close</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.addEventListener('click', (e) => {
        if (e.target === modal) Utils.closeModal('notifModal');
      });
    }

    // Render notifications
    const notifs = StorageManager.getAll('notifications');
    const body = document.getElementById('notifListBody');
    if (notifs.length === 0) {
      body.innerHTML = `<div class="empty-state"><div class="empty-state-title">No notifications</div></div>`;
    } else {
      body.innerHTML = notifs.map(n => `
        <a href="${n.link || '#'}" class="search-result-item" style="border-bottom: 1px solid var(--border-light); ${n.read ? 'opacity: 0.7;' : 'font-weight: 600;'}">
          <div class="stat-icon ${n.type === 'danger' ? 'red' : n.type === 'warning' ? 'orange' : 'blue'}" style="width: 32px; height: 32px; font-size: 0.9rem;">
            <i class="fa-solid ${n.type === 'danger' ? 'fa-triangle-exclamation' : 'fa-bell'}"></i>
          </div>
          <div style="flex: 1;">
            <div style="font-size: 0.85rem; color: var(--text-main);">${n.title}</div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">${n.message}</div>
            <div style="font-size: 0.68rem; color: var(--text-light); margin-top: 0.2rem;">${n.timestamp}</div>
          </div>
        </a>
      `).join('');
    }

    Utils.openModal('notifModal');
  },

  markAllNotificationsRead() {
    const notifs = StorageManager.getAll('notifications');
    notifs.forEach(n => n.read = true);
    StorageManager.saveAll('notifications', notifs);
    this.updateNotificationBadge();
    this.toggleNotifications();
    Utils.showSuccess('All notifications marked as read');
  },

  updateNotificationBadge() {
    const unreadCount = StorageManager.getAll('notifications').filter(n => !n.read).length;
    const badge = document.getElementById('notifUnreadCount');
    if (badge) {
      badge.textContent = unreadCount;
      badge.style.display = unreadCount > 0 ? 'flex' : 'none';
    }
  }
};
