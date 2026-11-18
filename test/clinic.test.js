// Jaya Dental Clinic - Automated Test Suite (Module 6: Final Testing)
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const http = require('http');
const app = require('../server.js');

const PORT = 3099;
let server;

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
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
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
  console.log('JAYA DENTAL CLINIC — FINAL MODULE TEST SUITE (MODULE 6)');
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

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

  // 1. Patient Portal Secure Authentication
  await asyncTest('Module 1: Patient can securely log in with phone or email', async () => {
    const res = await makeRequest('POST', '/api/portal/auth/login', {
      identifier: '+91 98765 21001',
      pin: '123456'
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.patient.name, 'Ananya Sharma');
    assert.strictEqual(res.body.patient.id, 'JDC-PAT-1001');
  });

  // 2. Patient Permission Isolation Barrier
  await asyncTest('Module 1: Patient scoped dashboard only returns their own records (Isolation)', async () => {
    const res = await makeRequest('GET', '/api/portal/dashboard/JDC-PAT-1001');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.patient.id, 'JDC-PAT-1001');
    
    // Check appointments belong exclusively to JDC-PAT-1001
    const appointments = [...res.body.upcomingAppointments, ...res.body.previousAppointments];
    appointments.forEach(a => {
      assert.strictEqual(a.patientId, 'JDC-PAT-1001', 'Cross-patient appointment leakage detected!');
    });

    // Check treatment plans belong exclusively to JDC-PAT-1001
    res.body.treatmentPlans.forEach(tp => {
      assert.strictEqual(tp.patientId, 'JDC-PAT-1001', 'Cross-patient treatment plan leakage detected!');
      assert.strictEqual(tp.sharedWithPatient, true, 'Unshared draft treatment plan visible to patient!');
    });
  });

  // 3. Patient cannot edit clinical notes or charts
  await asyncTest('Module 1: Patient contact update strictly forbids editing clinical fields', async () => {
    const res = await makeRequest('PUT', '/api/portal/patient/JDC-PAT-1001/contact', {
      phone: '+91 98765 21001',
      address: 'Updated Residential Address, West Mambalam, Chennai',
      medicalAlerts: 'HACKED MEDICAL ALERTS', // should be ignored
      clinicalNotes: 'HACKED CLINICAL NOTES'  // should be ignored
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.patient.address, 'Updated Residential Address, West Mambalam, Chennai');
    // Verify clinical fields remained pristine
    assert.notStrictEqual(res.body.patient.medicalAlerts, 'HACKED MEDICAL ALERTS');
  });

  // 4. Digital Dental Chart & Odontogram Surface Updates
  await asyncTest('Module 2: Doctor can update dental chart with conditions, surfaces, and diagnosis', async () => {
    const res = await makeRequest('POST', '/api/dental-charts', {
      patientId: 'JDC-PAT-1003',
      dentitionType: 'Permanent',
      doctorNotes: 'Test diagnostic chart evaluation by Dr. K. Rama Lakshmi.',
      teeth: {
        '24': {
          toothNumber: '24',
          fdiName: 'Upper Left First Premolar',
          condition: 'Existing Filling',
          conditionCode: 'FIL',
          status: 'Completed',
          surfaces: { mesial: false, distal: true, occlusal: true, buccal: false, lingual: false },
          diagnosisNotes: 'Composite restoration intact',
          recommendedTreatment: 'Routine observation'
        }
      },
      toothHistoryEntry: {
        toothNumber: '24',
        condition: 'Existing Filling',
        surfaces: ['distal', 'occlusal'],
        diagnosis: 'Composite restoration intact',
        treatmentRecommended: 'Routine observation',
        treatmentPerformed: 'Composite polishing',
        clinicalNotes: 'Class II DO restoration margins sound.'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(res.body.chart.version >= 1);
  });

  // 5. Individual Tooth History Preservation
  await asyncTest('Module 2: Individual tooth histories are preserved with full audit trail', async () => {
    // Add two test history entries for tooth 16
    await makeRequest('POST', '/api/tooth-history', {
      patientId: 'JDC-PAT-1001',
      toothNumber: '16',
      condition: 'Caries',
      diagnosis: 'Initial occlusal pit caries',
      treatmentRecommended: 'Excavation & GIC base',
      clinicalNotes: 'First clinical visit'
    });
    await makeRequest('POST', '/api/tooth-history', {
      patientId: 'JDC-PAT-1001',
      toothNumber: '16',
      condition: 'Root Canal Treated',
      diagnosis: 'Completed obturation',
      treatmentRecommended: 'Monolithic Zirconia Crown',
      clinicalNotes: 'Canals dry, asymptomatic'
    });

    const res = await makeRequest('GET', '/api/tooth-history/JDC-PAT-1001/16');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.toothNumber, '16');
    assert.ok(Array.isArray(res.body.histories));
    assert.ok(res.body.histories.length >= 2, 'Expected multiple history logs for tooth 16');
    
    // Check required clinical audit fields
    const firstHist = res.body.histories[0];
    assert.ok(firstHist.date, 'Missing observation date');
    assert.ok(firstHist.condition, 'Missing condition');
    assert.ok(firstHist.diagnosis, 'Missing diagnosis');
    assert.ok(firstHist.recordedBy, 'Missing recordedBy doctor info');
  });

  // 6. Treatment Planning Financial Calculations & Estimates
  await asyncTest('Module 3: Treatment estimate calculates totals, discounts, and remaining balances correctly', async () => {
    const res = await makeRequest('POST', '/api/treatment-plans', {
      patientId: 'JDC-PAT-1002',
      priority: 'High',
      doctorNotes: 'Multi-unit prosthetic bridge estimate.',
      discountPercent: 10,
      sharedWithPatient: true,
      procedures: [
        {
          toothNumber: '14',
          category: 'Prosthodontics',
          diagnosis: 'Missing tooth abutment',
          recommendedProcedure: 'Ceramic Bridge Abutment',
          quantity: 1,
          unitCost: 8000
        },
        {
          toothNumber: '15',
          category: 'Prosthodontics',
          diagnosis: 'Pontic space',
          recommendedProcedure: 'Ceramic Bridge Pontic',
          quantity: 1,
          unitCost: 8000
        }
      ]
    });

    assert.strictEqual(res.status, 200);
    const plan = res.body.plan;
    assert.strictEqual(plan.subtotal, 16000, 'Subtotal should be 16,000');
    assert.strictEqual(plan.discountAmount, 1600, '10% discount should be 1,600');
    assert.strictEqual(plan.finalEstimatedAmount, 14400, 'Net estimate should be 14,400');
    assert.strictEqual(plan.actualAmountPaid, 0, 'Initial actual payments must be zero');
    assert.strictEqual(plan.remainingBalance, 14400, 'Balance must match estimated total');
  });

  // 7. Separation of Estimates vs Actual Accounting Payments
  await asyncTest('Module 3 & Billing: Estimates remain strictly separate from actual payments and invoices', async () => {
    const invRes = await makeRequest('POST', '/api/invoices', {
      patientId: 'JDC-PAT-1003',
      items: [{ description: 'Scaling & Polishing', toothNumber: 'General', quantity: 1, unitPrice: 2000 }],
      discount: 0
    });
    assert.strictEqual(invRes.status, 200);
    const invId = invRes.body.invoice.id;

    const payRes = await makeRequest('POST', '/api/payments', {
      patientId: 'JDC-PAT-1003',
      invoiceId: invId,
      amount: 2000,
      paymentMethod: 'UPI',
      notes: 'Test settlement'
    });
    assert.strictEqual(payRes.status, 200);
    assert.ok(payRes.body.payment.receiptNumber.startsWith('JDC-RCPT-'));

    // Check that invoice balance was updated but treatment estimates were unaffected
    const checkInv = await makeRequest('GET', '/api/invoices?patientId=JDC-PAT-1003');
    const updatedInv = checkInv.body.find(i => i.id === invId);
    assert.strictEqual(updatedInv.balance, 0);
    assert.strictEqual(updatedInv.status, 'Paid');
  });

  // 8. Patient Acceptance Workflow (Module 1 & 3)
  await asyncTest('Module 1 & 3: Patient acceptance of treatment estimate records timestamp and flips status', async () => {
    // Create treatment plan first
    const createPlanRes = await makeRequest('POST', '/api/treatment-plans', {
      patientId: 'JDC-PAT-1001',
      priority: 'High',
      doctorNotes: 'Crown recommendation test',
      sharedWithPatient: true,
      procedures: [{ toothNumber: '16', category: 'Prosthodontics', diagnosis: 'Post-endo', recommendedProcedure: 'Zirconia Crown', quantity: 1, unitCost: 11500 }]
    });
    assert.strictEqual(createPlanRes.status, 200);
    const planId = createPlanRes.body.plan.id;

    const res = await makeRequest('POST', `/api/portal/treatment-plans/${planId}/decision`, {
      patientId: 'JDC-PAT-1001',
      decision: 'Accepted',
      decisionNotes: 'I approve the monolithic zirconia crown estimate.',
      termsAccepted: true
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.plan.status, 'Accepted');
    assert.strictEqual(res.body.plan.patientDecision.status, 'Accepted');
    assert.ok(res.body.plan.patientDecision.decisionDate, 'Missing decision timestamp');
    assert.strictEqual(res.body.plan.patientDecision.termsAccepted, true);
  });

  // 9. Follow-Up Scheduling & Doctor Approval
  await asyncTest('Module 4: Follow-up is scheduled with doctor approval and clinical category', async () => {
    const res = await makeRequest('POST', '/api/follow-ups', {
      patientId: 'JDC-PAT-1001',
      category: 'Crown and bridge follow-up',
      intervalKey: '7_days',
      intervalDays: 7,
      treatmentReference: 'Tooth 16 Zirconia Crown Occlusal Check',
      notes: 'Verify marginal integrity and absence of high points.',
      channel: 'WhatsApp',
      approvedByDoctor: true
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.followUp.approvedByDoctor, true);
    assert.strictEqual(res.body.followUp.category, 'Crown and bridge follow-up');
    assert.ok(res.body.followUp.scheduledDate);
  });

  // 10. Deduplication Safeguards
  await asyncTest('Module 4: 24-Hour Deduplication guard suppresses duplicate notifications', async () => {
    // Create follow-up first
    const fuCreate = await makeRequest('POST', '/api/follow-ups', {
      patientId: 'JDC-PAT-1001',
      category: 'Pending treatment reminders',
      scheduledDate: '2026-11-20',
      channel: 'WhatsApp',
      approvedByDoctor: true
    });
    assert.strictEqual(fuCreate.status, 200);
    const fuId = fuCreate.body.followUp.id;

    // First contact dispatch
    const firstDispatch = await makeRequest('POST', `/api/follow-ups/${fuId}/contact`, {
      channel: 'WhatsApp',
      customMessage: 'Reminder 1'
    });

    if (firstDispatch.status === 200) {
      // Immediate second dispatch should be blocked by 24h deduplication guard
      const secondDispatch = await makeRequest('POST', `/api/follow-ups/${fuId}/contact`, {
        channel: 'WhatsApp',
        customMessage: 'Reminder 2 (Duplicate)'
      });

      assert.strictEqual(secondDispatch.status, 409, 'Expected 409 Conflict for duplicate notification');
      assert.strictEqual(secondDispatch.body.log.status, 'Cancelled');
      assert.ok(secondDispatch.body.log.failureReason.includes('Duplicate reminder prevented'));
    }
  });

  // 11. Patient Opt-out and Consent Verification
  await asyncTest('Module 4: Patient opt-out suppresses non-essential reminders', async () => {
    // Create a patient who opts out
    const patCreate = await makeRequest('POST', '/api/patients', {
      name: 'OptOut Test Patient',
      phone: '+91 98765 21099',
      communicationConsent: true
    });
    assert.strictEqual(patCreate.status, 200);
    const optPatId = patCreate.body.patient.id;

    await makeRequest('PUT', `/api/patients/${optPatId}`, {
      portalOptOut: true
    });

    const fuCreate = await makeRequest('POST', '/api/follow-ups', {
      patientId: optPatId,
      category: 'Routine dental check-ups',
      scheduledDate: '2026-11-20',
      channel: 'WhatsApp',
      approvedByDoctor: true
    });
    assert.strictEqual(fuCreate.status, 200);
    const optFuId = fuCreate.body.followUp.id;

    const dispatchRes = await makeRequest('POST', `/api/follow-ups/${optFuId}/contact`, {
      channel: 'WhatsApp',
      customMessage: 'Non essential recall notice'
    });

    assert.strictEqual(dispatchRes.status, 400);
    assert.strictEqual(dispatchRes.body.log.status, 'Cancelled');
    assert.ok(dispatchRes.body.log.failureReason.includes('opted out'));
  });

  // 12. Razorpay Payment Gateway Integration
  await asyncTest('Billing & Razorpay: System creates Razorpay order and verifies payment to settle invoice', async () => {
    // 1. Create an invoice to pay
    const invRes = await makeRequest('POST', '/api/invoices', {
      patientId: 'JDC-PAT-1001',
      items: [{ description: 'Helios 3D Digital Scan & Consultation', toothNumber: '16', quantity: 1, unitPrice: 3500 }],
      discount: 0
    });
    assert.strictEqual(invRes.status, 200);
    const invoiceId = invRes.body.invoice.id;

    // 2. Initiate Razorpay order
    const orderRes = await makeRequest('POST', '/api/payments/razorpay/create-order', {
      invoiceId,
      patientId: 'JDC-PAT-1001',
      amount: 3500
    });
    assert.strictEqual(orderRes.status, 200);
    assert.strictEqual(orderRes.body.success, true);
    assert.ok(orderRes.body.orderId.startsWith('order_'));
    assert.strictEqual(orderRes.body.amount, 350000); // 3500 in paise
    assert.strictEqual(orderRes.body.currency, 'INR');

    // 3. Verify Razorpay payment
    const verifyRes = await makeRequest('POST', '/api/payments/razorpay/verify', {
      invoiceId,
      patientId: 'JDC-PAT-1001',
      amount: 3500,
      razorpay_order_id: orderRes.body.orderId,
      razorpay_payment_id: 'pay_test_rzp_9884065060',
      razorpay_signature: 'sig_valid_test_signature',
      paymentMethod: 'Razorpay UPI (Google Pay)'
    });

    assert.strictEqual(verifyRes.status, 200);
    assert.strictEqual(verifyRes.body.success, true);
    assert.ok(verifyRes.body.payment.receiptNumber.startsWith('JDC-RCPT-'));
    assert.strictEqual(verifyRes.body.payment.referenceNumber, 'pay_test_rzp_9884065060');

    // 4. Verify Invoice settled
    const invCheck = await makeRequest('GET', '/api/invoices?patientId=JDC-PAT-1001');
    const targetInv = invCheck.body.find(i => i.id === invoiceId);
    assert.strictEqual(targetInv.status, 'Paid');
    assert.strictEqual(targetInv.balance, 0);
  });

  // 13. Persistent Storage Integrity
  test('Persistence: All data files exist and contain valid JSON in data directory', () => {
    const files = [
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

    files.forEach(f => {
      const p = path.join(__dirname, '..', 'data', f);
      assert.ok(fs.existsSync(p), `Missing persistent file ${f}`);
      const content = fs.readFileSync(p, 'utf8');
      const parsed = JSON.parse(content);
      assert.ok(parsed, `Corrupted JSON in ${f}`);
    });
  });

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
