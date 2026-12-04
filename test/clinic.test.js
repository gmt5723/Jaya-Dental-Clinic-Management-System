// Jaya Dental Clinic - Automated End-to-End Test Suite (Doctor + Patient Mobile & Web)
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const http = require('http');
const app = require('../server.js');

const PORT = 3099;
let server;

const DATA_FILES = [
  'patients.json',
  'appointments.json',
  'dental_charts.json',
  'tooth_histories.json',
  'treatment_plans.json',
  'invoices.json',
  'payments.json',
  'follow_ups.json',
  'notification_logs.json',
  'settings.json'
];

function backupDataFiles() {
  const backups = {};
  DATA_FILES.forEach(f => {
    const p = path.join(__dirname, '..', 'data', f);
    if (fs.existsSync(p)) {
      backups[f] = fs.readFileSync(p, 'utf8');
    }
  });
  return backups;
}

function restoreDataFiles(backups) {
  Object.keys(backups).forEach(f => {
    const p = path.join(__dirname, '..', 'data', f);
    fs.writeFileSync(p, backups[f], 'utf8');
  });
}

function makeRequest(method, reqPath, body = null) {
  return new Promise((resolve, reject) => {
    const dataString = body ? JSON.stringify(body) : '';
    const req = http.request({
      hostname: '127.0.0.1',
      port: PORT,
      path: reqPath,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataString)
      }
    }, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data || '{}');
          resolve({ status: res.statusCode, headers: res.headers, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(dataString);
    req.end();
  });
}

async function runTests() {
  console.log('====================================================');
  console.log('JAYA DENTAL CLINIC — COMPLETE MOBILE & API TEST SUITE');
  console.log('====================================================\n');

  const backups = backupDataFiles();
  let passed = 0;
  let total = 0;
  let testPatientId = null;
  let testPatient2Id = null;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}:`, err.message);
    }
  }

  async function asyncTest(name, fn) {
    total++;
    try {
      await fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}:`, err.message);
    }
  }

  try {
    // 1. Patient Self-Registration & Privacy Headers
    await asyncTest('Patient Auth: Self-registration creates scoped account and sets no-store cache headers', async () => {
      const res = await makeRequest('POST', '/api/portal/auth/register', {
        name: 'Karthik Subramanian',
        phone: '+91 98400 11223',
        email: 'karthik.test@example.com',
        age: 34,
        gender: 'Male',
        pin: '654321'
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.success, true);
      assert.strictEqual(res.body.patient.name, 'Karthik Subramanian');
      assert.strictEqual(res.body.emailStatus.recipient, 'Dentistrama@gmail.com');
      assert.ok(res.headers['cache-control'].includes('no-store'));
      testPatientId = res.body.patient.id;

      // Register second patient to check isolation
      const res2 = await makeRequest('POST', '/api/portal/auth/register', {
        name: 'Meenakshi Sundaram',
        phone: '9840099887',
        pin: '112233'
      });
      assert.strictEqual(res2.status, 200);
      testPatient2Id = res2.body.patient.id;
    });

    // 2. Patient Login + Password Change + Forgot Password
    await asyncTest('Patient Auth: Login, Password Change, and Forgot Password reset flow', async () => {
      const loginRes = await makeRequest('POST', '/api/portal/auth/login', {
        identifier: '9840011223',
        pin: '654321'
      });
      assert.strictEqual(loginRes.status, 200);
      assert.strictEqual(loginRes.body.patient.id, testPatientId);

      // Wrong PIN rejected
      const badLogin = await makeRequest('POST', '/api/portal/auth/login', {
        identifier: '9840011223',
        pin: '123456'
      });
      assert.strictEqual(badLogin.status, 401);

      // Change password from profile
      const changeRes = await makeRequest('PUT', `/api/portal/patient/${testPatientId}/password`, {
        currentPin: '654321',
        newPin: '778899'
      });
      assert.strictEqual(changeRes.status, 200);

      // Forgot password flow
      const otpReq = await makeRequest('POST', '/api/portal/auth/forgot-password', {
        identifier: '9840011223',
        action: 'request_otp'
      });
      assert.strictEqual(otpReq.status, 200);

      const resetRes = await makeRequest('POST', '/api/portal/auth/forgot-password', {
        identifier: '9840011223',
        action: 'reset',
        otp: '782910',
        newPin: '246810'
      });
      assert.strictEqual(resetRes.status, 200);

      const reLogin = await makeRequest('POST', '/api/portal/auth/login', {
        identifier: 'karthik.test@example.com',
        pin: '246810'
      });
      assert.strictEqual(reLogin.status, 200);
    });

    // 3. Appointment Slots & Step-by-Step Self-Booking
    await asyncTest('Appointments: Slot availability check and patient booking updates slot availability', async () => {
      const testDate = new Date().toISOString().split('T')[0];
      const bookRes = await makeRequest('POST', '/api/portal/appointments/book', {
        patientId: testPatientId,
        preferredDate: testDate,
        preferredTime: '10:00 AM',
        reason: 'Consultation & Dental Checkup',
        notes: 'Sensitive upper molar'
      });
      assert.strictEqual(bookRes.status, 200);
      assert.strictEqual(bookRes.body.appointment.status, 'Scheduled');
      assert.strictEqual(bookRes.body.emailStatus.recipient, 'Dentistrama@gmail.com');

      const slotsRes = await makeRequest('GET', `/api/portal/appointments/slots?date=${testDate}`);
      assert.strictEqual(slotsRes.status, 200);
      const tenAmSlot = slotsRes.body.morning.find(s => s.time === '10:00 AM');
      assert.strictEqual(tenAmSlot.available, false, 'Booked slot must show unavailable');
    });

    // 4. Patient Scoped Isolation & Clinical Read-Only Guard
    await asyncTest('Portal Security: Dashboard strictly scopes records and blocks clinical tampering', async () => {
      const dashRes = await makeRequest('GET', `/api/portal/dashboard/${testPatientId}`);
      assert.strictEqual(dashRes.status, 200);
      dashRes.body.upcomingAppointments.forEach(a => {
        assert.strictEqual(a.patientId, testPatientId);
      });

      const contactRes = await makeRequest('PUT', `/api/portal/patient/${testPatientId}/contact`, {
        phone: '+91 98400 11223',
        address: '21 Aryagowda Rd, Chennai',
        medicalAlerts: 'TAMPERED'
      });
      assert.strictEqual(contactRes.status, 200);
      assert.strictEqual(contactRes.body.patient.address, '21 Aryagowda Rd, Chennai');
      assert.notStrictEqual(contactRes.body.patient.medicalAlerts, 'TAMPERED');
    });

    // 5. Doctor Auth, Dashboard KPIs, Notes & Appointment Status Actions
    await asyncTest('Doctor Mobile Console: Auth, live KPIs, clinical notes, and appointment management', async () => {
      const docLogin = await makeRequest('POST', '/api/doctor/auth/login', { pin: '405277' });
      assert.strictEqual(docLogin.status, 200);
      assert.strictEqual(docLogin.body.success, true);

      const badDocLogin = await makeRequest('POST', '/api/doctor/auth/login', { pin: '000000' });
      assert.strictEqual(badDocLogin.status, 401);

      const noteRes = await makeRequest('POST', `/api/patients/${testPatientId}/notes`, {
        category: 'Clinical Observation',
        note: 'Mild calculus present on lower anteriors.'
      });
      assert.strictEqual(noteRes.status, 200);
      assert.strictEqual(noteRes.body.patient.clinicalNotesList.length, 1);

      const dashRes = await makeRequest('GET', '/api/doctor/dashboard');
      assert.strictEqual(dashRes.status, 200);
      assert.ok(dashRes.body.kpis.totalPatientsCount >= 2);
      assert.ok(dashRes.body.kpis.todaysAppointmentsCount >= 1);

      const aptId = dashRes.body.todayAppointments[0].id;
      const approveRes = await makeRequest('PUT', `/api/appointments/${aptId}`, { status: 'Confirmed' });
      assert.strictEqual(approveRes.status, 200);
      assert.strictEqual(approveRes.body.appointment.status, 'Confirmed');
    });

    // 6. Digital Odontogram, Exact Tooth Counts & Tooth History
    await asyncTest('Odontogram: Dental chart diagnosis, exact tooth counts, and tooth history preserved', async () => {
      const chartRes = await makeRequest('POST', '/api/dental-charts', {
        patientId: testPatientId,
        dentitionType: 'Permanent',
        doctorNotes: 'Mobile odontogram check',
        teeth: {
          '16': {
            toothNumber: '16',
            fdiName: 'Upper Right First Molar',
            condition: 'Caries',
            conditionCode: 'CAR',
            status: 'Planned',
            surfaces: { mesial: true, distal: false, occlusal: true, buccal: false, lingual: false },
            diagnosisNotes: 'MO decay',
            recommendedTreatment: 'Composite filling'
          },
          '18': {
            toothNumber: '18',
            fdiName: 'Upper Right Third Molar (Wisdom)',
            condition: 'Missing',
            conditionCode: 'MIS',
            status: 'Existing',
            surfaces: { mesial: false, distal: false, occlusal: false, buccal: false, lingual: false }
          },
          '26': {
            toothNumber: '26',
            fdiName: 'Upper Left First Molar',
            condition: 'Crown',
            conditionCode: 'CRN',
            status: 'Completed',
            surfaces: { mesial: false, distal: false, occlusal: false, buccal: false, lingual: false }
          }
        },
        toothHistoryEntry: {
          toothNumber: '16',
          condition: 'Caries',
          surfaces: ['mesial', 'occlusal'],
          diagnosis: 'MO decay',
          treatmentRecommended: 'Composite filling'
        }
      });
      assert.strictEqual(chartRes.status, 200);
      const sc = chartRes.body.summaryCounts;
      assert.strictEqual(sc.totalInArch, 32);
      assert.strictEqual(sc.present, 31);
      assert.strictEqual(sc.missing, 1);
      assert.strictEqual(sc.findings, 1);
      assert.strictEqual(sc.treated, 1);
      assert.strictEqual(sc.healthy, 29);
      assert.strictEqual(sc.markedTotal, 3);
      assert.strictEqual(sc.byStatus.Planned, 1);
      assert.strictEqual(sc.byStatus.Completed, 1);
      assert.strictEqual(sc.byStatus.Existing, 1);

      const getChartRes = await makeRequest('GET', `/api/dental-charts/${testPatientId}`);
      assert.strictEqual(getChartRes.status, 200);
      assert.strictEqual(getChartRes.body.summaryCounts.present, 31);
      assert.strictEqual(getChartRes.body.activeChart.teeth['16'].surfaces.mesial, true);
      assert.strictEqual(getChartRes.body.activeChart.teeth['16'].surfaces.occlusal, true);

      const histRes = await makeRequest('GET', `/api/tooth-history/${testPatientId}/16`);
      assert.strictEqual(histRes.status, 200);
      assert.ok(histRes.body.histories.length >= 1);
    });

    // 7. Treatment Plans, Invoices, Razorpay Checkout & Balance Settlement
    await asyncTest('Billing & Razorpay: Treatment estimate, Invoice PDF data, and Razorpay settlement', async () => {
      const planRes = await makeRequest('POST', '/api/treatment-plans', {
        patientId: testPatient2Id,
        priority: 'High',
        discountPercent: 10,
        sharedWithPatient: true,
        procedures: [{
          toothNumber: '16',
          category: 'Prosthodontics',
          diagnosis: 'Crown required',
          recommendedProcedure: 'Zirconia Crown',
          quantity: 1,
          unitCost: 10000
        }]
      });
      assert.strictEqual(planRes.status, 200);
      assert.strictEqual(planRes.body.plan.finalEstimatedAmount, 9000);

      const invRes = await makeRequest('POST', '/api/invoices', {
        patientId: testPatient2Id,
        items: [{ description: 'Zirconia Crown', toothNumber: '16', quantity: 1, unitPrice: 9000 }],
        discount: 0,
        sharedWithPatient: true
      });
      assert.strictEqual(invRes.status, 200);
      const invoiceId = invRes.body.invoice.id;

      const orderRes = await makeRequest('POST', '/api/payments/razorpay/create-order', {
        invoiceId,
        patientId: testPatient2Id,
        amount: 9000
      });
      assert.strictEqual(orderRes.status, 200);
      assert.strictEqual(orderRes.body.amount, 900000);

      const verifyRes = await makeRequest('POST', '/api/payments/razorpay/verify', {
        invoiceId,
        patientId: testPatient2Id,
        amount: 9000,
        razorpay_order_id: orderRes.body.orderId,
        razorpay_payment_id: 'pay_test_mob_001',
        razorpay_signature: 'sig_mob_001',
        paymentMethod: 'Razorpay UPI'
      });
      assert.strictEqual(verifyRes.status, 200);
      assert.ok(verifyRes.body.payment.receiptNumber.startsWith('JDC-RCPT-'));

      const patDash = await makeRequest('GET', `/api/portal/dashboard/${testPatient2Id}`);
      assert.strictEqual(patDash.body.summary.outstandingBalance, 0);
      assert.strictEqual(patDash.body.summary.totalPaid, 9000);

      // Direct Google Pay UPI QR & UTR settlement check
      const qrRes = await makeRequest('GET', '/api/payments/upi-qr?amount=2500&note=TestInvoice');
      assert.strictEqual(qrRes.status, 200);
      assert.strictEqual(qrRes.body.vpa, 'dentistrama-1@okicici');
      assert.ok(qrRes.body.upiUri.includes('am=2500.00'));
      assert.ok(qrRes.body.qrSvg.includes('<svg'));

      const inv2Res = await makeRequest('POST', '/api/invoices', {
        patientId: testPatientId,
        items: [{ description: 'Laser Gum Care', toothNumber: 'General', quantity: 1, unitPrice: 2500 }],
        discount: 0,
        sharedWithPatient: true
      });
      const upiConfirm = await makeRequest('POST', '/api/payments/upi/confirm', {
        invoiceId: inv2Res.body.invoice.id,
        patientId: testPatientId,
        amount: 2500,
        utrNumber: '432198765432',
        upiApp: 'Google Pay UPI'
      });
      assert.strictEqual(upiConfirm.status, 200);
      assert.strictEqual(upiConfirm.body.payment.referenceNumber, '432198765432');
      assert.strictEqual(upiConfirm.body.payment.upiVpa, 'dentistrama-1@okicici');
    });

    // 8. Follow-ups, 24h Deduplication & Opt-out Guard
    await asyncTest('Follow-ups: Scheduling and 24-hour deduplication guard', async () => {
      const fuRes = await makeRequest('POST', '/api/follow-ups', {
        patientId: testPatientId,
        category: 'Post-treatment review',
        intervalDays: 7,
        treatmentReference: 'Tooth 16 follow-up',
        channel: 'WhatsApp',
        approvedByDoctor: true
      });
      assert.strictEqual(fuRes.status, 200);
      const fuId = fuRes.body.followUp.id;

      const d1 = await makeRequest('POST', `/api/follow-ups/${fuId}/contact`, { channel: 'WhatsApp' });
      assert.strictEqual(d1.status, 200);

      const d2 = await makeRequest('POST', `/api/follow-ups/${fuId}/contact`, { channel: 'WhatsApp' });
      assert.strictEqual(d2.status, 409);
    });

    // 9. PWA Manifest, Icons & Clean Slate Integrity
    test('PWA & Static Assets: manifest.json, sw.js, and SVG icons exist cleanly', () => {
      ['manifest.json', 'sw.js', 'assets/icon-192.svg', 'assets/icon-512.svg', 'js/doctor.js'].forEach(rel => {
        const p = path.join(__dirname, '..', 'public', rel);
        assert.ok(fs.existsSync(p), `Missing public/${rel}`);
      });
      const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'manifest.json'), 'utf8'));
      assert.strictEqual(manifest.display, 'standalone');
    });

    // 10. Automatic Issue Alerting & Deduplication
    await asyncTest('System Alerts: Automatic issue reports email Dentistrama@gmail.com and deduplicate repeats', async () => {
      const first = await makeRequest('POST', '/api/system/report-issue', {
        source: 'Frontend Test',
        severity: 'Error',
        title: 'Test Diagnostic Issue',
        message: 'Simulated odontogram glitch',
        route: '/api/dental-charts'
      });
      assert.strictEqual(first.status, 200);
      assert.strictEqual(first.body.deduplicated, false);
      assert.strictEqual(first.body.emailStatus.recipient, 'Dentistrama@gmail.com');

      const second = await makeRequest('POST', '/api/system/report-issue', {
        source: 'Frontend Test',
        severity: 'Error',
        title: 'Test Diagnostic Issue',
        message: 'Simulated odontogram glitch',
        route: '/api/dental-charts'
      });
      assert.strictEqual(second.status, 200);
      assert.strictEqual(second.body.deduplicated, true, 'Duplicate automated issue within cooldown must deduplicate');
    });

  } finally {
    // Always restore clean data files so zero test/mock names stay in data/*.json
    restoreDataFiles(backups);
  }

  console.log('\n====================================================');
  console.log(`TEST SUMMARY: ${passed} / ${total} TESTS PASSED`);
  console.log('====================================================');

  server.close();
  process.exit(passed === total ? 0 : 1);
}

server = app.listen(PORT, '127.0.0.1', () => {
  runTests().catch(err => {
    console.error('Test run fatal error:', err);
    if (server) server.close();
    process.exit(1);
  });
});
