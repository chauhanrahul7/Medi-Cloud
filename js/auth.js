/**
 * MEDI CLOUD — Authentication & Role-Based Access Control
 */

const Auth = {
  CURRENT_USER_KEY: 'medi_cloud_current_user',

  // Get current logged-in user session
  getCurrentUser() {
    try {
      const user = localStorage.getItem(this.CURRENT_USER_KEY);
      return user ? JSON.parse(user) : null;
    } catch (e) {
      return null;
    }
  },

  // Check if authenticated
  isAuthenticated() {
    return !!this.getCurrentUser();
  },

  // Login handler
  login(email, password) {
    const users = StorageManager.getAll('users');
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);

    if (user) {
      // Save session
      const sessionUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department || 'General',
        phone: user.phone,
        patientId: user.patientId,
        avatar: user.avatar || user.name.charAt(0)
      };
      localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(sessionUser));
      StorageManager.logActivity(user.role, 'User Login', `${user.name} logged into system`);
      return { success: true, user: sessionUser };
    }

    return { success: false, message: 'Invalid email or password. Please check your credentials.' };
  },

  // Quick Demo Login helper
  loginAs(role) {
    const demoAccounts = {
      Admin: { email: 'admin@medicloud.com', pass: 'admin123' },
      Doctor: { email: 'doctor@medicloud.com', pass: 'doctor123' },
      Receptionist: { email: 'reception@medicloud.com', pass: 'reception123' },
      Patient: { email: 'patient@medicloud.com', pass: 'patient123' }
    };

    const target = demoAccounts[role];
    if (target) {
      return this.login(target.email, target.pass);
    }
    return { success: false, message: 'Role not found' };
  },

  // Logout
  logout() {
    const user = this.getCurrentUser();
    if (user) {
      StorageManager.logActivity(user.role, 'User Logout', `${user.name} logged out`);
    }
    localStorage.removeItem(this.CURRENT_USER_KEY);
    window.location.href = 'login.html';
  },

  // Check role permission for a given page/module
  canAccess(page) {
    const user = this.getCurrentUser();
    if (!user) return false;
    if (user.role === 'Admin') return true; // Admin has full access

    const permissions = {
      Doctor: ['dashboard.html', 'appointments.html', 'patients.html', 'medical-records.html', 'digital-reports.html', 'prescriptions.html', 'laboratory.html', 'emergency.html', 'profile.html'],
      Receptionist: ['dashboard.html', 'patients.html', 'appointments.html', 'beds.html', 'admissions.html', 'discharge.html', 'billing.html', 'payments.html', 'profile.html'],
      Patient: ['dashboard.html', 'appointments.html', 'medical-records.html', 'digital-reports.html', 'prescriptions.html', 'laboratory.html', 'billing.html', 'payments.html', 'profile.html']
    };

    const allowedPages = permissions[user.role] || [];
    return allowedPages.some(p => page.endsWith(p));
  },

  // Route Protection Guard
  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = 'login.html';
      return false;
    }
    return true;
  }
};
