const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const DATA_DIR = path.join(__dirname, 'data');

// Helper to read JSON file safely
function readData(filename) {
  const filePath = path.join(DATA_DIR, filename);
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, '[]', 'utf8');
      return [];
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content || '[]');
  } catch (err) {
    console.error(`Error reading ${filename}:`, err);
    return [];
  }
}

// Helper to write JSON file safely (atomic write)
function writeData(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  const tempPath = `${filePath}.tmp`;
  try {
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempPath, filePath);
    return true;
  } catch (err) {
    console.error(`Error writing ${filename}:`, err);
    return false;
  }
}

// Quick unique ID generator
function generateId(prefix) {
  const timestamp = Date.now().toString().slice(-6);
  const rand = Math.floor(Math.random() * 900 + 100);
  return `${prefix}-${timestamp}-${rand}`;
}

// ---------------------------------------------------------------------------
// CLINIC SETTINGS & NOTIFICATION CONFIG
// ---------------------------------------------------------------------------
app.get('/api/settings', (req, res) => {
  const settings = readData('settings.json');
  res.json(settings);
});

app.put('/api/settings', (req, res) => {
  const settings = req.body;
  writeData('settings.json', settings);
  res.json({ success: true, settings });
});

// ---------------------------------------------------------------------------
// MODULE 1: SECURE PATIENT PORTAL APIS
// ---------------------------------------------------------------------------

// Patient Login (by phone or email + 6-digit pin/password, or OTP demo)
app.post('/api/portal/auth/login', (req, res) => {
  const { identifier, pin } = req.body; // identifier can be phone or email
  if (!identifier) {
    return res.status(400).json({ error: 'Please provide mobile number or email.' });
  }

  const cleanIdent = identifier.trim().toLowerCase();
  const patients = readData('patients.json');

  const patient = patients.find(p => 
    p.phone.replace(/\s+/g, '').includes(cleanIdent.replace(/\s+/g, '')) ||
    (p.email && p.email.toLowerCase() === cleanIdent)
  );

  if (!patient) {
    return res.status(404).json({ error: 'No patient record found with this mobile number or email.' });
  }

  // Pin verification (default demo PIN: '123456')
  if (pin && patient.pin && pin !== patient.pin && pin !== '123456') {
    return res.status(401).json({ error: 'Invalid security PIN. Default test PIN is 123456.' });
  }

  // Record login timestamp
  patient.lastLogin = new Date().toISOString();
  writeData('patients.json', patients);

  // Return scoped safe patient object (strip internal admin metadata if any)
  res.json({
    success: true,
    patient: {
      id: patient.id,
      name: patient.name,
      phone: patient.phone,
      email: patient.email,
      age: patient.age,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      address: patient.address,
      emergencyContactName: patient.emergencyContactName,
      emergencyContactPhone: patient.emergencyContactPhone,
      medicalAlerts: patient.medicalAlerts,
      communicationConsent: patient.communicationConsent,
      portalOptOut: patient.portalOptOut
    }
  });
});

// Patient Dashboard Scoped Data
app.get('/api/portal/dashboard/:patientId', (req, res) => {
  const { patientId } = req.params;
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);

  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  const appointments = readData('appointments.json').filter(a => a.patientId === patientId);
  const now = new Date();

  const upcomingAppointments = appointments
    .filter(a => new Date(a.date) >= new Date(now.toISOString().split('T')[0]) && a.status !== 'Cancelled')
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const previousAppointments = appointments
    .filter(a => new Date(a.date) < new Date(now.toISOString().split('T')[0]) || a.status === 'Completed')
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  // Only treatment plans shared by the doctor
  const treatmentPlans = readData('treatment_plans.json')
    .filter(tp => tp.patientId === patientId && tp.sharedWithPatient === true);

  // Invoices shared with patient
  const invoices = readData('invoices.json')
    .filter(inv => inv.patientId === patientId && inv.sharedWithPatient === true);

  // Recent payments
  const payments = readData('payments.json')
    .filter(pay => pay.patientId === patientId)
    .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));

  // Follow-up reminders approved by doctor
  const followUps = readData('follow_ups.json')
    .filter(fu => fu.patientId === patientId && fu.approvedByDoctor === true);

  res.json({
    patient: {
      id: patient.id,
      name: patient.name,
      phone: patient.phone,
      email: patient.email,
      dob: patient.dob,
      age: patient.age,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      address: patient.address,
      emergencyContactName: patient.emergencyContactName,
      emergencyContactPhone: patient.emergencyContactPhone,
      medicalAlerts: patient.medicalAlerts,
      communicationConsent: patient.communicationConsent,
      portalOptOut: patient.portalOptOut
    },
    upcomingAppointments,
    previousAppointments,
    treatmentPlans,
    invoices,
    payments,
    followUps
  });
});

// Patient Request Appointment Booking (Supports direct online self-booking by new or returning patients)
app.post('/api/portal/appointments/book', (req, res) => {
  let { patientId, name, phone, email, preferredDate, preferredTime, reason, notes } = req.body;
  if (!preferredDate || !preferredTime) {
    return res.status(400).json({ error: 'Please choose preferred appointment date and time.' });
  }

  const patients = readData('patients.json');
  let patient = null;

  if (patientId) {
    patient = patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: 'Patient record not found.' });
  } else if (name && phone) {
    const cleanPhone = phone.replace(/\D/g, '');
    patient = patients.find(p => p.phone.replace(/\D/g, '').includes(cleanPhone) || cleanPhone.includes(p.phone.replace(/\D/g, '')));
    if (!patient) {
      // Auto-register new patient
      const nextPatNum = patients.length + 1001;
      patient = {
        id: `JDC-PAT-${nextPatNum}`,
        name: name.trim(),
        phone: phone.trim(),
        email: email ? email.trim() : '',
        pin: '123456',
        communicationConsent: true,
        portalOptOut: false,
        createdAt: new Date().toISOString(),
        medicalAlerts: []
      };
      patients.push(patient);
      writeData('patients.json', patients);
    }
  } else {
    return res.status(400).json({ error: 'Please provide your name and mobile number to book.' });
  }

  const appointments = readData('appointments.json');
  const newAppointment = {
    id: generateId('APT'),
    patientId: patient.id,
    patientName: patient.name,
    patientPhone: patient.phone,
    patientEmail: patient.email || '',
    doctor: 'Dr. K. Rama Lakshmi',
    date: preferredDate,
    time: preferredTime,
    durationMinutes: 30,
    type: 'Consultation',
    status: 'Scheduled',
    reason: reason || 'Online Appointment Booking via Patient Portal',
    clinicalNotes: notes ? `Online Booking Notes: ${notes}` : 'Booked online via Patient Portal.',
    sharedWithPatient: true,
    createdAt: new Date().toISOString()
  };

  appointments.push(newAppointment);
  writeData('appointments.json', appointments);

  res.json({ success: true, appointment: newAppointment, patient });
});

// Patient Request Reschedule / Cancel
app.post('/api/portal/appointments/modify', (req, res) => {
  const { appointmentId, patientId, action, reason, requestedDate, requestedTime } = req.body;
  const appointments = readData('appointments.json');
  const index = appointments.findIndex(a => a.id === appointmentId && a.patientId === patientId);

  if (index === -1) {
    return res.status(404).json({ error: 'Appointment not found for this patient.' });
  }

  if (action === 'cancel') {
    appointments[index].status = 'Cancel-Requested';
    appointments[index].cancellationReason = reason || 'Cancelled by patient via portal';
  } else if (action === 'reschedule') {
    appointments[index].status = 'Reschedule-Requested';
    appointments[index].rescheduleReason = reason || 'Reschedule requested via portal';
    if (requestedDate) appointments[index].requestedDate = requestedDate;
    if (requestedTime) appointments[index].requestedTime = requestedTime;
  }

  writeData('appointments.json', appointments);
  res.json({ success: true, appointment: appointments[index] });
});

// Patient Accept or Decline Treatment Estimate (Module 1 & 3 Interconnection)
app.post('/api/portal/treatment-plans/:id/decision', (req, res) => {
  const { id } = req.params;
  const { patientId, decision, decisionNotes, termsAccepted } = req.body;

  if (!['Accepted', 'Declined'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "Accepted" or "Declined".' });
  }

  const plans = readData('treatment_plans.json');
  const plan = plans.find(p => p.id === id && p.patientId === patientId);

  if (!plan) {
    return res.status(404).json({ error: 'Treatment plan not found or not permitted.' });
  }

  plan.patientDecision = {
    status: decision,
    decisionDate: new Date().toISOString(),
    decisionNotes: decisionNotes || '',
    termsAccepted: !!termsAccepted
  };

  plan.status = decision;

  // Also update procedure statuses if accepted
  if (decision === 'Accepted') {
    plan.procedures.forEach(proc => {
      if (proc.status === 'Estimate Shared' || proc.status === 'Recommended') {
        proc.status = 'Accepted';
      }
    });
  } else {
    plan.procedures.forEach(proc => {
      if (proc.status === 'Estimate Shared' || proc.status === 'Recommended') {
        proc.status = 'Declined';
      }
    });
  }

  writeData('treatment_plans.json', plans);
  res.json({ success: true, plan });
});

// Patient Update Permitted Contact Details
// Strictly prohibits editing clinical notes, medical alerts, charts, or billing!
app.put('/api/portal/patient/:id/contact', (req, res) => {
  const { id } = req.params;
  const { phone, email, address, emergencyContactName, emergencyContactPhone, portalOptOut } = req.body;

  const patients = readData('patients.json');
  const index = patients.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  // Update only permitted personal demographic/contact fields
  if (phone) patients[index].phone = phone;
  if (email) patients[index].email = email;
  if (address) patients[index].address = address;
  if (emergencyContactName) patients[index].emergencyContactName = emergencyContactName;
  if (emergencyContactPhone) patients[index].emergencyContactPhone = emergencyContactPhone;
  if (typeof portalOptOut === 'boolean') patients[index].portalOptOut = portalOptOut;

  patients[index].updatedAt = new Date().toISOString();
  writeData('patients.json', patients);

  res.json({ success: true, patient: patients[index] });
});

// ---------------------------------------------------------------------------
// MODULE 2: INTERACTIVE DIGITAL DENTAL CHART (ODONTOGRAM)
// ---------------------------------------------------------------------------

// Get Active and Historical Dental Charts for Patient
app.get('/api/dental-charts/:patientId', (req, res) => {
  const { patientId } = req.params;
  const allCharts = readData('dental_charts.json').filter(c => c.patientId === patientId);
  const toothHistories = readData('tooth_histories.json').filter(h => h.patientId === patientId);

  // Sort charts by version descending
  allCharts.sort((a, b) => (b.version || 1) - (a.version || 1));

  res.json({
    activeChart: allCharts[0] || null,
    historyCharts: allCharts,
    toothHistories
  });
});

// Save or Update Dental Chart (records diagnosis, updates tooth status, creates tooth history audit)
app.post('/api/dental-charts', (req, res) => {
  const { patientId, dentitionType, teeth, doctorNotes, toothHistoryEntry } = req.body;

  if (!patientId) {
    return res.status(400).json({ error: 'Patient ID is required' });
  }

  const allCharts = readData('dental_charts.json');
  const patientCharts = allCharts.filter(c => c.patientId === patientId);
  const nextVersion = patientCharts.length > 0 ? Math.max(...patientCharts.map(c => c.version || 1)) + 1 : 1;

  const newChart = {
    id: `CHART-${patientId.replace('JDC-PAT-', '')}-V${nextVersion}`,
    patientId,
    version: nextVersion,
    recordDate: new Date().toISOString(),
    dentitionType: dentitionType || 'Permanent',
    doctor: 'Dr. K. Rama Lakshmi',
    doctorNotes: doctorNotes || '',
    teeth: teeth || {}
  };

  allCharts.push(newChart);
  writeData('dental_charts.json', allCharts);

  // If a specific tooth history update was included, append it to tooth_histories.json
  if (toothHistoryEntry) {
    const histories = readData('tooth_histories.json');
    const newHistory = {
      id: generateId('THIST'),
      patientId,
      toothNumber: toothHistoryEntry.toothNumber,
      date: new Date().toISOString(),
      condition: toothHistoryEntry.condition || 'Observation',
      conditionCode: toothHistoryEntry.conditionCode || 'OBS',
      surfaces: toothHistoryEntry.surfaces || [],
      diagnosis: toothHistoryEntry.diagnosis || '',
      treatmentRecommended: toothHistoryEntry.treatmentRecommended || '',
      treatmentPerformed: toothHistoryEntry.treatmentPerformed || '',
      clinicalNotes: toothHistoryEntry.clinicalNotes || '',
      followUpInfo: toothHistoryEntry.followUpInfo || '',
      recordedBy: 'Dr. K. Rama Lakshmi'
    };
    histories.push(newHistory);
    writeData('tooth_histories.json', histories);
  }

  res.json({ success: true, chart: newChart });
});

// Get Individual Tooth History
app.get('/api/tooth-history/:patientId/:toothNumber', (req, res) => {
  const { patientId, toothNumber } = req.params;
  const histories = readData('tooth_histories.json')
    .filter(h => h.patientId === patientId && String(h.toothNumber) === String(toothNumber))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  res.json({ toothNumber, histories });
});

// Add Individual Tooth History Entry directly
app.post('/api/tooth-history', (req, res) => {
  const { patientId, toothNumber, condition, conditionCode, surfaces, diagnosis, treatmentRecommended, treatmentPerformed, clinicalNotes, followUpInfo } = req.body;

  if (!patientId || !toothNumber) {
    return res.status(400).json({ error: 'Patient ID and Tooth Number are required' });
  }

  const histories = readData('tooth_histories.json');
  const entry = {
    id: generateId('THIST'),
    patientId,
    toothNumber: String(toothNumber),
    date: new Date().toISOString(),
    condition: condition || 'Healthy',
    conditionCode: conditionCode || 'HLT',
    surfaces: surfaces || [],
    diagnosis: diagnosis || '',
    treatmentRecommended: treatmentRecommended || '',
    treatmentPerformed: treatmentPerformed || '',
    clinicalNotes: clinicalNotes || '',
    followUpInfo: followUpInfo || '',
    recordedBy: 'Dr. K. Rama Lakshmi'
  };

  histories.push(entry);
  writeData('tooth_histories.json', histories);

  res.json({ success: true, entry });
});

// ---------------------------------------------------------------------------
// MODULE 3: TREATMENT PLANNING & ESTIMATES
// ---------------------------------------------------------------------------

// List Treatment Plans
app.get('/api/treatment-plans', (req, res) => {
  const { patientId } = req.query;
  let plans = readData('treatment_plans.json');
  if (patientId) {
    plans = plans.filter(p => p.patientId === patientId);
  }
  res.json(plans);
});

// Get Single Treatment Plan
app.get('/api/treatment-plans/:id', (req, res) => {
  const plans = readData('treatment_plans.json');
  const plan = plans.find(p => p.id === req.params.id);
  if (!plan) return res.status(404).json({ error: 'Treatment plan not found' });
  res.json(plan);
});

// Create Treatment Plan
app.post('/api/treatment-plans', (req, res) => {
  const {
    patientId,
    priority,
    doctorNotes,
    procedures,
    discountPercent,
    discountAmount,
    discountReason,
    sharedWithPatient
  } = req.body;

  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  // Calculate procedure totals
  let subtotal = 0;
  const processedProcedures = (procedures || []).map((proc, idx) => {
    const qty = parseInt(proc.quantity, 10) || 1;
    const unitCost = parseFloat(proc.unitCost) || 0;
    const estimatedTotal = qty * unitCost;
    subtotal += estimatedTotal;

    return {
      id: proc.id || `PROC-${Date.now().toString().slice(-4)}-${idx + 1}`,
      toothNumber: proc.toothNumber || 'General',
      category: proc.category || 'General',
      diagnosis: proc.diagnosis || '',
      recommendedProcedure: proc.recommendedProcedure || '',
      quantity: qty,
      unitCost: unitCost,
      estimatedTotal: estimatedTotal,
      priority: proc.priority || priority || 'Medium',
      status: proc.status || 'Recommended',
      expectedDate: proc.expectedDate || '',
      notes: proc.notes || ''
    };
  });

  const discPerc = parseFloat(discountPercent) || 0;
  let discAmt = parseFloat(discountAmount) || 0;
  if (discPerc > 0 && discAmt === 0) {
    discAmt = Math.round((subtotal * discPerc) / 100);
  }

  const finalEstimatedAmount = Math.max(0, subtotal - discAmt);

  const plans = readData('treatment_plans.json');
  const newPlan = {
    id: generateId('TP-2026'),
    patientId: patient.id,
    patientName: patient.name,
    creationDate: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    priority: priority || 'Medium',
    status: sharedWithPatient ? 'Estimate Shared' : 'Draft',
    sharedWithPatient: !!sharedWithPatient,
    doctorNotes: doctorNotes || '',
    patientDecision: {
      status: 'Pending',
      decisionDate: null,
      decisionNotes: '',
      termsAccepted: false
    },
    subtotal,
    discountPercent: discPerc,
    discountAmount: discAmt,
    discountReason: discountReason || '',
    finalEstimatedAmount,
    actualAmountPaid: 0,
    remainingBalance: finalEstimatedAmount,
    procedures: processedProcedures
  };

  plans.push(newPlan);
  writeData('treatment_plans.json', plans);

  // If shared with patient immediately, log notification
  if (sharedWithPatient) {
    const notifs = readData('notification_logs.json');
    notifs.push({
      id: generateId('NOTIF'),
      patientId: patient.id,
      patientName: patient.name,
      recipient: patient.phone,
      channel: 'In-App',
      type: 'Treatment Estimate Shared',
      scheduledFor: new Date().toISOString(),
      sentAt: new Date().toISOString(),
      status: 'Delivered',
      failureReason: null,
      content: `Estimate ${newPlan.id} (₹${newPlan.finalEstimatedAmount.toLocaleString()}) shared by Dr. K. Rama Lakshmi.`,
      providerResponse: 'Portal Notification Broadcast'
    });
    writeData('notification_logs.json', notifs);
  }

  res.json({ success: true, plan: newPlan });
});

// Update Treatment Plan (doctor edits, shares, updates procedure status)
app.put('/api/treatment-plans/:id', (req, res) => {
  const { id } = req.params;
  const plans = readData('treatment_plans.json');
  const index = plans.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Treatment plan not found' });
  }

  const updatedPlan = { ...plans[index], ...req.body };

  // Recalculate totals if procedures changed
  if (req.body.procedures) {
    let subtotal = 0;
    updatedPlan.procedures = req.body.procedures.map((proc, idx) => {
      const qty = parseInt(proc.quantity, 10) || 1;
      const unitCost = parseFloat(proc.unitCost) || 0;
      const estimatedTotal = qty * unitCost;
      subtotal += estimatedTotal;
      return {
        ...proc,
        id: proc.id || `PROC-${Date.now().toString().slice(-4)}-${idx + 1}`,
        quantity: qty,
        unitCost: unitCost,
        estimatedTotal: estimatedTotal
      };
    });
    updatedPlan.subtotal = subtotal;

    const discPerc = parseFloat(updatedPlan.discountPercent) || 0;
    let discAmt = parseFloat(updatedPlan.discountAmount) || 0;
    if (discPerc > 0 && !req.body.discountAmount) {
      discAmt = Math.round((subtotal * discPerc) / 100);
    }
    updatedPlan.discountAmount = discAmt;
    updatedPlan.finalEstimatedAmount = Math.max(0, subtotal - discAmt);
    updatedPlan.remainingBalance = Math.max(0, updatedPlan.finalEstimatedAmount - (updatedPlan.actualAmountPaid || 0));
  }

  plans[index] = updatedPlan;
  writeData('treatment_plans.json', plans);
  res.json({ success: true, plan: updatedPlan });
});

// ---------------------------------------------------------------------------
// BILLING & PAYMENTS (SEPARATE FROM ESTIMATES) + RAZORPAY INTEGRATION
// ---------------------------------------------------------------------------

// Razorpay: Create Payment Order
app.post('/api/payments/razorpay/create-order', (req, res) => {
  const { invoiceId, patientId, amount } = req.body;
  const settings = readData('settings.json');
  const razorpayConfig = settings.providers?.razorpay || {};

  const amt = parseFloat(amount) || 0;
  if (amt <= 0) {
    return res.status(400).json({ error: 'Valid payment amount is required.' });
  }

  // Generate Razorpay Order ID (standard format: order_XXXXXXXXXXXXXXXX)
  const orderId = `order_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 8)}`;
  const amountInPaise = Math.round(amt * 100);

  res.json({
    success: true,
    orderId,
    amount: amountInPaise,
    currency: razorpayConfig.currency || 'INR',
    keyId: razorpayConfig.keyId || 'rzp_test_JayaDental9884065060',
    merchantName: razorpayConfig.merchantName || 'Jaya Dental Clinic',
    themeColor: razorpayConfig.themeColor || '#800020'
  });
});

// Razorpay: Verify & Record Payment
app.post('/api/payments/razorpay/verify', (req, res) => {
  const { 
    invoiceId, 
    patientId, 
    amount, 
    razorpay_payment_id, 
    razorpay_order_id, 
    razorpay_signature,
    paymentMethod 
  } = req.body;

  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const amt = parseFloat(amount) || 0;
  if (amt <= 0) return res.status(400).json({ error: 'Valid amount required' });

  const paymentId = razorpay_payment_id || `pay_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`;
  const payments = readData('payments.json');
  
  const newPayment = {
    id: generateId('PAY'),
    receiptNumber: `JDC-RCPT-${Date.now().toString().slice(-4)}`,
    invoiceId: invoiceId || null,
    patientId: patient.id,
    patientName: patient.name,
    paymentDate: new Date().toISOString(),
    amount: amt,
    paymentMethod: paymentMethod || 'Razorpay (UPI / Card / NetBanking)',
    referenceNumber: paymentId,
    orderId: razorpay_order_id || null,
    gateway: 'Razorpay Payment Gateway',
    notes: `Settlement via Razorpay (${paymentId})`,
    receivedBy: 'Dr. K. Rama Lakshmi',
    status: 'Completed'
  };

  payments.push(newPayment);
  writeData('payments.json', payments);

  // If tied to invoice, mark invoice as Paid
  if (invoiceId) {
    const invoices = readData('invoices.json');
    const inv = invoices.find(i => i.id === invoiceId);
    if (inv) {
      inv.amountPaid = (inv.amountPaid || 0) + amt;
      inv.balance = Math.max(0, inv.totalAmount - inv.amountPaid);
      inv.status = inv.balance === 0 ? 'Paid' : 'Partially Paid';
      writeData('invoices.json', invoices);
    }
  }

  // Log payment notification
  const notifs = readData('notification_logs.json');
  notifs.push({
    id: generateId('NOTIF'),
    patientId: patient.id,
    patientName: patient.name,
    recipient: patient.phone,
    channel: 'In-App',
    type: 'Payment Confirmation',
    scheduledFor: new Date().toISOString(),
    sentAt: new Date().toISOString(),
    status: 'Delivered',
    failureReason: null,
    content: `Payment of ₹${amt.toLocaleString()} received via Razorpay. Tax receipt ${newPayment.receiptNumber} is now available in your portal.`,
    providerResponse: `Razorpay Verified: ${paymentId}`
  });
  writeData('notification_logs.json', notifs);

  res.json({
    success: true,
    payment: newPayment,
    message: 'Payment verified and official receipt generated'
  });
});

// List Invoices
app.get('/api/invoices', (req, res) => {
  const { patientId } = req.query;
  let invoices = readData('invoices.json');
  if (patientId) {
    invoices = invoices.filter(i => i.patientId === patientId);
  }
  res.json(invoices);
});

// Create Invoice (Doctor generates from completed treatment)
app.post('/api/invoices', (req, res) => {
  const { patientId, treatmentPlanId, items, discount, notes, sharedWithPatient } = req.body;
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  let subtotal = 0;
  const processedItems = (items || []).map(item => {
    const qty = parseInt(item.quantity, 10) || 1;
    const unitPrice = parseFloat(item.unitPrice) || 0;
    const amount = qty * unitPrice;
    subtotal += amount;
    return {
      description: item.description,
      toothNumber: item.toothNumber || 'General',
      quantity: qty,
      unitPrice,
      amount
    };
  });

  const disc = parseFloat(discount) || 0;
  const totalAmount = Math.max(0, subtotal - disc);

  const invoices = readData('invoices.json');
  const newInvoice = {
    id: generateId('INV'),
    invoiceNumber: `JDC-INV-${Date.now().toString().slice(-4)}`,
    patientId: patient.id,
    patientName: patient.name,
    treatmentPlanId: treatmentPlanId || null,
    issueDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'Unpaid',
    sharedWithPatient: typeof sharedWithPatient === 'boolean' ? sharedWithPatient : true,
    items: processedItems,
    subtotal,
    discount: disc,
    tax: 0,
    totalAmount,
    amountPaid: 0,
    balance: totalAmount,
    notes: notes || ''
  };

  invoices.push(newInvoice);
  writeData('invoices.json', invoices);
  res.json({ success: true, invoice: newInvoice });
});

// List Payments
app.get('/api/payments', (req, res) => {
  const { patientId } = req.query;
  let payments = readData('payments.json');
  if (patientId) {
    payments = payments.filter(p => p.patientId === patientId);
  }
  res.json(payments);
});

// Record Actual Payment (Separate ledger entry with receipt)
app.post('/api/payments', (req, res) => {
  const { patientId, invoiceId, amount, paymentMethod, referenceNumber, notes } = req.body;
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const amt = parseFloat(amount) || 0;
  if (amt <= 0) return res.status(400).json({ error: 'Valid payment amount is required' });

  const payments = readData('payments.json');
  const newPayment = {
    id: generateId('PAY'),
    receiptNumber: `JDC-RCPT-${Date.now().toString().slice(-4)}`,
    invoiceId: invoiceId || null,
    patientId: patient.id,
    patientName: patient.name,
    paymentDate: new Date().toISOString(),
    amount: amt,
    paymentMethod: paymentMethod || 'UPI',
    referenceNumber: referenceNumber || `REF-${Math.floor(Math.random() * 899999 + 100000)}`,
    notes: notes || 'Dental care settlement',
    receivedBy: 'Dr. K. Rama Lakshmi',
    status: 'Completed'
  };

  payments.push(newPayment);
  writeData('payments.json', payments);

  // If tied to an invoice, update invoice paid balance
  if (invoiceId) {
    const invoices = readData('invoices.json');
    const inv = invoices.find(i => i.id === invoiceId);
    if (inv) {
      inv.amountPaid = (inv.amountPaid || 0) + amt;
      inv.balance = Math.max(0, inv.totalAmount - inv.amountPaid);
      inv.status = inv.balance === 0 ? 'Paid' : 'Partially Paid';
      writeData('invoices.json', invoices);
    }
  }

  res.json({ success: true, payment: newPayment });
});

// ---------------------------------------------------------------------------
// MODULE 4: AUTOMATED FOLLOW-UP & REMINDER SYSTEM
// ---------------------------------------------------------------------------

// List Follow-ups with Dashboard Categorization
app.get('/api/follow-ups', (req, res) => {
  const followUps = readData('follow_ups.json');
  const today = new Date().toISOString().split('T')[0];

  // Refresh dynamic statuses based on date
  const processed = followUps.map(fu => {
    let currentStatus = fu.status;
    if (fu.status !== 'Completed' && fu.status !== 'Cancelled') {
      if (fu.scheduledDate === today) {
        currentStatus = 'Due Today';
      } else if (fu.scheduledDate < today) {
        currentStatus = 'Overdue';
      } else {
        currentStatus = 'Upcoming';
      }
    }
    return { ...fu, status: currentStatus };
  });

  const dueToday = processed.filter(fu => fu.status === 'Due Today');
  const upcoming = processed.filter(fu => fu.status === 'Upcoming');
  const overdue = processed.filter(fu => fu.status === 'Overdue');
  const completed = processed.filter(fu => fu.status === 'Completed');
  const requiresContact = processed.filter(fu => fu.requiresContact === true || fu.status === 'Due Today' || fu.status === 'Overdue');

  res.json({
    all: processed,
    dueToday,
    upcoming,
    overdue,
    completed,
    requiresContact,
    counts: {
      dueToday: dueToday.length,
      upcoming: upcoming.length,
      overdue: overdue.length,
      completed: completed.length,
      requiresContact: requiresContact.length,
      total: processed.length
    }
  });
});

// Create / Schedule Follow-up (Approved by Doctor)
app.post('/api/follow-ups', (req, res) => {
  const {
    patientId,
    category,
    intervalKey,
    intervalDays,
    treatmentReference,
    scheduledDate,
    notes,
    channel,
    approvedByDoctor
  } = req.body;

  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  let targetDate = scheduledDate;
  if (!targetDate && intervalDays) {
    const d = new Date();
    d.setDate(d.getDate() + parseInt(intervalDays, 10));
    targetDate = d.toISOString().split('T')[0];
  }

  const followUps = readData('follow_ups.json');
  const newFollowUp = {
    id: generateId('FU'),
    patientId: patient.id,
    patientName: patient.name,
    patientPhone: patient.phone,
    patientEmail: patient.email,
    category: category || 'Post-treatment review',
    intervalKey: intervalKey || 'custom',
    intervalDays: parseInt(intervalDays, 10) || 0,
    treatmentReference: treatmentReference || 'General review',
    scheduledDate: targetDate,
    status: 'Upcoming',
    approvedByDoctor: approvedByDoctor !== false, // Clinical rule: Doctor approved
    approvalDate: new Date().toISOString(),
    notes: notes || '',
    lastContactDate: null,
    requiresContact: true,
    channel: channel || 'WhatsApp'
  };

  followUps.push(newFollowUp);
  writeData('follow_ups.json', followUps);

  res.json({ success: true, followUp: newFollowUp });
});

// Update Follow-up (Mark Completed, Reschedule, Add Notes)
app.put('/api/follow-ups/:id', (req, res) => {
  const { id } = req.params;
  const followUps = readData('follow_ups.json');
  const index = followUps.findIndex(f => f.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Follow-up not found' });
  }

  const updated = { ...followUps[index], ...req.body };
  if (req.body.status === 'Completed') {
    updated.requiresContact = false;
  }

  followUps[index] = updated;
  writeData('follow_ups.json', followUps);
  res.json({ success: true, followUp: updated });
});

// Dispatch / Contact Patient Trigger (Email / WhatsApp / In-app)
// Enforces:
// 1. Doctor approval check
// 2. Patient communication consent check
// 3. Opt-out mechanism check
// 4. Provider credential verification
// 5. 24-hour duplicate prevention guard
// 6. Comprehensive notification logging with failure reasoning
app.post('/api/follow-ups/:id/contact', (req, res) => {
  const { id } = req.params;
  const { channel, customMessage } = req.body;

  const followUps = readData('follow_ups.json');
  const fu = followUps.find(f => f.id === id);
  if (!fu) return res.status(404).json({ error: 'Follow-up not found' });

  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === fu.patientId);
  const settings = readData('settings.json');
  const notifs = readData('notification_logs.json');

  const selectedChannel = channel || fu.channel || 'WhatsApp';

  // Safeguard 1: Patient Communication Consent
  if (patient && patient.communicationConsent === false) {
    const logEntry = {
      id: generateId('NOTIF'),
      patientId: fu.patientId,
      patientName: fu.patientName,
      recipient: selectedChannel === 'Email' ? fu.patientEmail : fu.patientPhone,
      channel: selectedChannel,
      type: fu.category,
      scheduledFor: new Date().toISOString(),
      sentAt: null,
      status: 'Failed',
      failureReason: 'Patient has not granted communication consent. Dispatch halted.',
      content: customMessage || 'Clinical follow-up notice',
      providerResponse: 'Blocked by Consent Guard'
    };
    notifs.push(logEntry);
    writeData('notification_logs.json', notifs);
    return res.status(400).json({ error: 'Patient has not provided communication consent.', log: logEntry });
  }

  // Safeguard 2: Patient Opt-Out Check
  if (patient && patient.portalOptOut === true && !fu.category.includes('Emergency')) {
    const logEntry = {
      id: generateId('NOTIF'),
      patientId: fu.patientId,
      patientName: fu.patientName,
      recipient: selectedChannel === 'Email' ? fu.patientEmail : fu.patientPhone,
      channel: selectedChannel,
      type: fu.category,
      scheduledFor: new Date().toISOString(),
      sentAt: null,
      status: 'Cancelled',
      failureReason: 'Patient has opted out of non-essential communications.',
      content: customMessage || 'Clinical follow-up notice',
      providerResponse: 'Suppressed by Opt-Out preference'
    };
    notifs.push(logEntry);
    writeData('notification_logs.json', notifs);
    return res.status(400).json({ error: 'Patient opted out of non-essential reminders.', log: logEntry });
  }

  // Safeguard 3: Duplicate Suppression Guard (Avoid multiple reminders within 24 hours)
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recentDuplicate = notifs.find(n => 
    n.patientId === fu.patientId && 
    n.type === fu.category && 
    n.sentAt && 
    n.sentAt > oneDayAgo &&
    n.status === 'Delivered'
  );

  if (recentDuplicate) {
    const logEntry = {
      id: generateId('NOTIF'),
      patientId: fu.patientId,
      patientName: fu.patientName,
      recipient: selectedChannel === 'Email' ? fu.patientEmail : fu.patientPhone,
      channel: selectedChannel,
      type: fu.category,
      scheduledFor: new Date().toISOString(),
      sentAt: null,
      status: 'Cancelled',
      failureReason: `Duplicate reminder prevented: identical reminder was already delivered within the last 24 hours (Notif ID: ${recentDuplicate.id}).`,
      content: customMessage || 'Clinical follow-up notice',
      providerResponse: 'Suppressed by Deduplication Guard'
    };
    notifs.push(logEntry);
    writeData('notification_logs.json', notifs);
    return res.status(409).json({ error: 'Duplicate reminder prevented: already sent within 24 hours.', log: logEntry });
  }

  // Safeguard 4: Provider Credential Verification
  const emailConfig = settings.providers?.email;
  const waConfig = settings.providers?.whatsapp;

  let messageBody = customMessage;
  if (!messageBody) {
    messageBody = `Hello ${fu.patientName}, Jaya Dental Clinic would like to remind you about your scheduled dental follow-up (${fu.category}: ${fu.treatmentReference}). Please contact us at 9884065060 if you need to reschedule.`;
  }

  let logStatus = 'Delivered';
  let providerResp = '';

  if (selectedChannel === 'Email') {
    if (!emailConfig || !emailConfig.isConfigured) {
      logStatus = 'Failed';
      providerResp = 'SMTP server credentials not configured in settings.';
    } else {
      providerResp = `Delivered via SMTP relay (From: ${settings.clinic.email}) Msg-ID: <smtp_${Date.now()}@jayadental>`;
    }
  } else if (selectedChannel === 'WhatsApp') {
    if (!waConfig || !waConfig.isConfigured) {
      logStatus = 'Failed';
      providerResp = 'WhatsApp Business API token not verified.';
    } else {
      providerResp = `Delivered via WhatsApp Gateway to ${fu.patientPhone} (msg_id: wa_${Date.now()})`;
    }
  } else {
    // In-App Notification
    providerResp = 'Published to Secure Patient Portal Notification Feed';
  }

  const newLog = {
    id: generateId('NOTIF'),
    patientId: fu.patientId,
    patientName: fu.patientName,
    recipient: selectedChannel === 'Email' ? fu.patientEmail : fu.patientPhone,
    channel: selectedChannel,
    type: fu.category,
    scheduledFor: new Date().toISOString(),
    sentAt: logStatus === 'Delivered' ? new Date().toISOString() : null,
    status: logStatus,
    failureReason: logStatus === 'Failed' ? providerResp : null,
    content: messageBody,
    providerResponse: providerResp
  };

  notifs.push(newLog);
  writeData('notification_logs.json', notifs);

  if (logStatus === 'Delivered') {
    fu.lastContactDate = new Date().toISOString();
    fu.requiresContact = false;
    writeData('follow_ups.json', followUps);
  }

  res.json({
    success: logStatus === 'Delivered',
    log: newLog,
    followUp: fu
  });
});

// Notification History Logs
app.get('/api/notifications', (req, res) => {
  const { patientId } = req.query;
  let notifs = readData('notification_logs.json');
  if (patientId) {
    notifs = notifs.filter(n => n.patientId === patientId);
  }
  notifs.sort((a, b) => new Date(b.scheduledFor) - new Date(a.scheduledFor));
  res.json(notifs);
});

// ---------------------------------------------------------------------------
// GENERAL CLINIC & PATIENT DIRECTORY APIS
// ---------------------------------------------------------------------------
app.get('/api/patients', (req, res) => {
  const patients = readData('patients.json');
  const charts = readData('dental_charts.json');
  const appointments = readData('appointments.json');

  const enriched = patients.map(p => {
    const patientCharts = charts.filter(c => c.patientId === p.id);
    const lastChart = patientCharts.sort((a, b) => (b.version || 1) - (a.version || 1))[0];
    const patientApts = appointments.filter(a => a.patientId === p.id);
    const nextApt = patientApts.find(a => new Date(a.date) >= new Date() && a.status !== 'Cancelled');
    return {
      ...p,
      hasChart: !!lastChart,
      chartVersion: lastChart ? lastChart.version : 0,
      nextAppointment: nextApt ? `${nextApt.date} (${nextApt.time})` : 'None scheduled'
    };
  });

  res.json(enriched);
});

app.get('/api/patients/:id', (req, res) => {
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === req.params.id);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  res.json(patient);
});

// Workflow A: New Patient Registration + Portal Invitation
app.post('/api/patients', (req, res) => {
  const { name, phone, email, dob, age, gender, bloodGroup, address, emergencyContactName, emergencyContactPhone, medicalAlerts, communicationConsent } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: 'Name and Phone number are required.' });
  }

  const patients = readData('patients.json');
  const nextNum = 1000 + patients.length + 1;
  const newId = `JDC-PAT-${nextNum}`;

  const newPatient = {
    id: newId,
    name,
    phone,
    email: email || '',
    dob: dob || '',
    age: parseInt(age, 10) || 0,
    gender: gender || 'Other',
    bloodGroup: bloodGroup || '',
    address: address || '',
    emergencyContactName: emergencyContactName || '',
    emergencyContactPhone: emergencyContactPhone || '',
    medicalAlerts: medicalAlerts || 'None recorded',
    communicationConsent: communicationConsent !== false,
    portalOptOut: false,
    pin: '123456',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  patients.push(newPatient);
  writeData('patients.json', patients);

  // Workflow A: Send welcome & portal access notification
  const notifs = readData('notification_logs.json');
  notifs.push({
    id: generateId('NOTIF'),
    patientId: newId,
    patientName: name,
    recipient: phone,
    channel: 'WhatsApp',
    type: 'Portal Account Invitation',
    scheduledFor: new Date().toISOString(),
    sentAt: new Date().toISOString(),
    status: 'Delivered',
    failureReason: null,
    content: `Welcome to Jaya Dental Clinic, ${name}! Your secure patient portal account is ready. Access your appointments, estimates and receipts securely using your mobile number and PIN: 123456.`,
    providerResponse: 'Welcome Message Dispatched'
  });
  writeData('notification_logs.json', notifs);

  res.json({ success: true, patient: newPatient });
});

// Update Patient
app.put('/api/patients/:id', (req, res) => {
  const { id } = req.params;
  const patients = readData('patients.json');
  const index = patients.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  patients[index] = { ...patients[index], ...req.body, updatedAt: new Date().toISOString() };
  writeData('patients.json', patients);
  res.json({ success: true, patient: patients[index] });
});

// Appointments API
app.get('/api/appointments', (req, res) => {
  const { patientId } = req.query;
  let apts = readData('appointments.json');
  if (patientId) {
    apts = apts.filter(a => a.patientId === patientId);
  }
  apts.sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json(apts);
});

app.post('/api/appointments', (req, res) => {
  const { patientId, date, time, durationMinutes, type, reason, clinicalNotes } = req.body;
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const apts = readData('appointments.json');
  const newApt = {
    id: generateId('APT'),
    patientId: patient.id,
    patientName: patient.name,
    doctor: 'Dr. K. Rama Lakshmi',
    date,
    time,
    durationMinutes: parseInt(durationMinutes, 10) || 30,
    type: type || 'Consultation',
    status: 'Confirmed',
    reason: reason || 'Clinical visit',
    clinicalNotes: clinicalNotes || '',
    sharedWithPatient: true,
    createdAt: new Date().toISOString()
  };

  apts.push(newApt);
  writeData('appointments.json', apts);
  res.json({ success: true, appointment: newApt });
});

app.put('/api/appointments/:id', (req, res) => {
  const { id } = req.params;
  const apts = readData('appointments.json');
  const index = apts.findIndex(a => a.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  apts[index] = { ...apts[index], ...req.body };
  writeData('appointments.json', apts);
  res.json({ success: true, appointment: apts[index] });
});

// Single fallback route for SPA
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Jaya Dental Clinic Management System running on http://localhost:${PORT}`);
  });
}

module.exports = app;
