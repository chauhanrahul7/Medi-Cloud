/**
 * MEDI CLOUD — Storage Manager
 * LocalStorage Repository with Relational Cross-Module Operations
 */

const StorageManager = {
  PREFIX: 'medi_cloud_',

  // Initialize storage with seed data if first time
  init() {
    if (!localStorage.getItem(this.PREFIX + 'initialized')) {
      this.seedAllData();
      localStorage.setItem(this.PREFIX + 'initialized', 'true');
    }
  },

  // Seed all demo data collections
  seedAllData() {
    for (const [key, val] of Object.entries(MEDI_CLOUD_SEED_DATA)) {
      localStorage.setItem(this.PREFIX + key, JSON.stringify(val));
    }
  },

  // Reset all data to factory demo state
  resetAll() {
    for (const key of Object.keys(MEDI_CLOUD_SEED_DATA)) {
      localStorage.removeItem(this.PREFIX + key);
    }
    localStorage.removeItem(this.PREFIX + 'initialized');
    this.init();
  },

  // Generic Get All
  getAll(collection) {
    try {
      const data = localStorage.getItem(this.PREFIX + collection);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error(`Error reading collection ${collection}:`, e);
      return [];
    }
  },

  // Generic Get By ID
  getById(collection, id) {
    const list = this.getAll(collection);
    return list.find(item => item.id === id || item.patientId === id) || null;
  },

  // Generic Save Entire Collection
  saveAll(collection, data) {
    try {
      localStorage.setItem(this.PREFIX + collection, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error(`Error saving collection ${collection}:`, e);
      return false;
    }
  },

  // Generic Create
  create(collection, item) {
    const list = this.getAll(collection);
    list.unshift(item);
    this.saveAll(collection, list);
    return item;
  },

  // Generic Update
  update(collection, id, updatedData) {
    const list = this.getAll(collection);
    const index = list.findIndex(item => item.id === id);
    if (index !== -1) {
      list[index] = { ...list[index], ...updatedData };
      this.saveAll(collection, list);
      return list[index];
    }
    return null;
  },

  // Generic Delete
  delete(collection, id) {
    let list = this.getAll(collection);
    const initialLen = list.length;
    list = list.filter(item => item.id !== id);
    if (list.length !== initialLen) {
      this.saveAll(collection, list);
      return true;
    }
    return false;
  },

  // =========================================================================
  // Relational & Cross-Module Operations
  // =========================================================================

  // Admit Patient -> Updates Patient, Bed, creates Admission record, and logs activity
  admitPatient({ patientId, doctorName, department, ward, room, bedId, reason, attendant }) {
    const patient = this.getById('patients', patientId);
    if (!patient) return { success: false, message: 'Patient not found' };

    const admissionId = 'MC-ADM-' + Math.floor(100 + Math.random() * 900);
    const newAdmission = {
      id: admissionId,
      patientId,
      patientName: patient.name,
      doctorName,
      department,
      ward,
      room,
      bed: bedId,
      admissionDate: new Date().toISOString().split('T')[0],
      reason,
      attendant,
      status: 'Admitted'
    };

    // 1. Create Admission
    this.create('admissions', newAdmission);

    // 2. Update Patient status & bed
    this.update('patients', patientId, {
      status: 'Admitted',
      admissionStatus: 'Inpatient',
      room,
      bed: bedId,
      doctor: doctorName,
      department
    });

    // 3. Update Bed status to Occupied
    const beds = this.getAll('beds');
    const bedIdx = beds.findIndex(b => b.id === bedId || (b.room === room && b.ward === ward));
    if (bedIdx !== -1) {
      beds[bedIdx].status = 'Occupied';
      beds[bedIdx].patientId = patientId;
      beds[bedIdx].patientName = patient.name;
      beds[bedIdx].admissionDate = new Date().toISOString().split('T')[0];
      this.saveAll('beds', beds);
    }

    // 4. Log Activity & Notification
    this.logActivity('Admin / Front Desk', 'Admission', `Admitted patient ${patient.name} to ${ward} (${room})`);
    this.addNotification('Patient Admitted', `${patient.name} admitted to ${ward} - Room ${room}`, 'info', 'admissions.html');

    return { success: true, admission: newAdmission };
  },

  // Discharge Patient -> Updates Admission, Bed freed, generates Discharge record
  dischargePatient({ admissionId, dischargeDate, diagnosis, summary, advice, followUp }) {
    const admissions = this.getAll('admissions');
    const admIndex = admissions.findIndex(a => a.id === admissionId);
    if (admIndex === -1) return { success: false, message: 'Admission not found' };

    const adm = admissions[admIndex];
    adm.status = 'Discharged';
    this.saveAll('admissions', admissions);

    // Free the bed
    const beds = this.getAll('beds');
    const bedIdx = beds.findIndex(b => b.id === adm.bed || b.patientId === adm.patientId);
    if (bedIdx !== -1) {
      beds[bedIdx].status = 'Available';
      beds[bedIdx].patientId = null;
      beds[bedIdx].patientName = null;
      beds[bedIdx].admissionDate = null;
      this.saveAll('beds', beds);
    }

    // Update patient status
    this.update('patients', adm.patientId, {
      status: 'Discharged / Follow-up',
      admissionStatus: 'Outpatient',
      room: '-',
      bed: '-'
    });

    // Create discharge record
    const dischargeId = 'MC-DIS-' + Math.floor(100 + Math.random() * 900);
    const newDischarge = {
      id: dischargeId,
      admissionId,
      patientId: adm.patientId,
      patientName: adm.patientName,
      dischargeDate: dischargeDate || new Date().toISOString().split('T')[0],
      diagnosis: diagnosis || adm.reason,
      summary,
      advice,
      followUp
    };
    this.create('discharges', newDischarge);

    this.logActivity('Doctor', 'Discharge', `Generated discharge summary for ${adm.patientName}`);
    this.addNotification('Patient Discharged', `${adm.patientName} discharged from ${adm.ward}`, 'success', 'discharge.html');

    return { success: true, discharge: newDischarge };
  },

  // Issue Digital Prescription -> Decrements Pharmacy Stock, creates Transaction, saves Rx
  issuePrescription({ patientId, patientName, doctorId, doctorName, diagnosis, medicines, notes }) {
    const rxId = 'MC-RX-' + Math.floor(100 + Math.random() * 900);
    const newRx = {
      id: rxId,
      patientId,
      patientName,
      doctorId,
      doctorName,
      date: new Date().toISOString().split('T')[0],
      diagnosis,
      medicines,
      notes
    };

    // 1. Save Prescription
    this.create('prescriptions', newRx);

    // 2. Decrement medicine stock in pharmacy inventory & record transactions
    const inventory = this.getAll('medicines');
    for (const medItem of medicines) {
      // Find matching medicine in stock
      const matchedIdx = inventory.findIndex(m => m.name.toLowerCase().includes(medItem.name.toLowerCase().split(' ')[0]));
      if (matchedIdx !== -1) {
        const qtyToDeduct = parseInt(medItem.dosage) || 10;
        inventory[matchedIdx].quantity = Math.max(0, inventory[matchedIdx].quantity - qtyToDeduct);
        if (inventory[matchedIdx].quantity === 0) {
          inventory[matchedIdx].status = 'Out of Stock';
        } else if (inventory[matchedIdx].quantity <= inventory[matchedIdx].minThreshold) {
          inventory[matchedIdx].status = 'Low Stock';
        }

        // Add transaction
        const txId = 'MC-TX-' + Math.floor(100 + Math.random() * 900);
        this.create('medicineTransactions', {
          id: txId,
          medicineId: inventory[matchedIdx].id,
          medicineName: inventory[matchedIdx].name,
          type: 'Prescription',
          quantity: qtyToDeduct,
          date: new Date().toLocaleString(),
          patient: patientName,
          staff: doctorName,
          reason: `Prescription ${rxId}`
        });
      }
    }
    this.saveAll('medicines', inventory);

    // 3. Log Activity & Notification
    this.logActivity('Doctor', 'Prescription Created', `Prescription ${rxId} created for ${patientName}`);
    this.addNotification('New Prescription', `Doctor ${doctorName} issued prescription for ${patientName}`, 'info', 'prescriptions.html');

    return { success: true, prescription: newRx };
  },

  // Assign Oxygen Cylinder to Patient / Ward
  assignOxygen({ cylinderId, patientName, ward, doctorName, notes }) {
    const cylinders = this.getAll('oxygenInventory');
    const cylIdx = cylinders.findIndex(c => c.id === cylinderId);
    if (cylIdx === -1) return { success: false, message: 'Cylinder not found' };

    cylinders[cylIdx].status = 'In Use';
    cylinders[cylIdx].assignedPatient = patientName;
    cylinders[cylIdx].location = ward;
    this.saveAll('oxygenInventory', cylinders);

    // Add usage log
    const usageId = 'MC-O2U-' + Math.floor(100 + Math.random() * 900);
    const newUsage = {
      id: usageId,
      cylinderId,
      patientName,
      ward,
      doctorName: doctorName || 'Attending Physician',
      startTime: new Date().toLocaleString(),
      endTime: 'Ongoing',
      litresUsed: 50,
      notes: notes || 'Oxygen administration ongoing'
    };
    this.create('oxygenUsage', newUsage);

    this.logActivity('Staff', 'Oxygen Assigned', `Cylinder ${cylinderId} assigned to ${patientName} (${ward})`);
    this.addNotification('Oxygen Cylinder In Use', `Cylinder ${cylinderId} active for ${patientName}`, 'info', 'oxygen.html');

    return { success: true, cylinder: cylinders[cylIdx] };
  },

  // Mark Oxygen Cylinder as Empty or Send for Refill
  updateOxygenStatus(cylinderId, newStatus) {
    const cylinders = this.getAll('oxygenInventory');
    const cylIdx = cylinders.findIndex(c => c.id === cylinderId);
    if (cylIdx === -1) return false;

    cylinders[cylIdx].status = newStatus;
    if (newStatus === 'Empty') {
      cylinders[cylIdx].currentQuantity = 0;
      cylinders[cylIdx].assignedPatient = '-';
      cylinders[cylIdx].location = 'O2 Return Bay';
    } else if (newStatus === 'Refilling') {
      cylinders[cylIdx].location = 'Inox Air Products Plant';
    } else if (newStatus === 'Available') {
      cylinders[cylIdx].currentQuantity = cylinders[cylIdx].capacity;
      cylinders[cylIdx].assignedPatient = '-';
      cylinders[cylIdx].location = 'O2 Main Manifold Depot';
      cylinders[cylIdx].lastRefill = new Date().toISOString().split('T')[0];
    }
    this.saveAll('oxygenInventory', cylinders);
    return true;
  },

  // Record Bill Payment
  recordPayment({ billId, amount, paymentMethod, txnRef }) {
    const bills = this.getAll('bills');
    const billIdx = bills.findIndex(b => b.id === billId);
    if (billIdx === -1) return { success: false, message: 'Bill not found' };

    const bill = bills[billIdx];
    const newPaidAmount = (bill.paidAmount || 0) + parseFloat(amount);
    bill.paidAmount = newPaidAmount;
    bill.status = (newPaidAmount >= bill.total) ? 'Paid' : 'Partial';
    this.saveAll('bills', bills);

    // Create payment entry
    const payId = 'MC-PAY-' + Math.floor(100 + Math.random() * 900);
    const payment = {
      id: payId,
      billId,
      patientName: bill.patientName,
      amount: parseFloat(amount),
      paymentMethod,
      date: new Date().toLocaleString(),
      status: 'Completed',
      txnRef: txnRef || `${paymentMethod.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`
    };
    this.create('payments', payment);

    this.logActivity('Accounts', 'Payment Received', `Received ₹${amount} for ${bill.id} via ${paymentMethod}`);
    this.addNotification('Payment Received', `₹${amount} recorded for ${bill.patientName} (${bill.id})`, 'success', 'payments.html');

    return { success: true, payment };
  },

  // Activity Logger
  logActivity(role, action, details) {
    const logId = 'LOG-' + Math.floor(100 + Math.random() * 900);
    const currentUser = JSON.parse(localStorage.getItem('medi_cloud_current_user') || '{}');
    const userLabel = currentUser.name ? `${currentUser.name} (${currentUser.role})` : role;
    
    const newLog = {
      id: logId,
      user: userLabel,
      role: currentUser.role || role,
      action,
      details,
      timestamp: new Date().toLocaleString()
    };
    this.create('activityLogs', newLog);
  },

  // Push Notifications
  addNotification(title, message, type = 'info', link = '#') {
    const notifId = 'NOTIF-' + Math.floor(100 + Math.random() * 900);
    const notif = {
      id: notifId,
      title,
      message,
      type,
      timestamp: 'Just now',
      read: false,
      link
    };
    this.create('notifications', notif);
  }
};

// Initialize immediately on load
StorageManager.init();
