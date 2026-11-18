// Jaya Dental Clinic - Master Application Controller & Workflows Engine
const app = {
  currentView: 'doctor', // 'doctor' | 'portal' | 'workflows'
  currentDoctorTab: 'chart', // 'chart' | 'treatment' | 'followups' | 'billing' | 'patients'
  patients: [],
  selectedPatientId: 'JDC-PAT-1001',
  invoices: [],
  payments: [],

  async init() {
    await this.loadPatients();
    this.populateGlobalPatientSelect();

    // Initialize individual modules
    await odontogram.init(this.selectedPatientId);
    await treatment.init(this.selectedPatientId);
    await followups.init();
    portal.init();

    await this.refreshBadges();
    this.renderBillingView();
    this.renderPatientsView();
    this.renderWorkflowsTour();

    if (window.lucide) lucide.createIcons();
  },

  async loadPatients() {
    try {
      this.patients = await API.getPatients();
      if (!this.selectedPatientId && this.patients.length > 0) {
        this.selectedPatientId = this.patients[0].id;
      }
    } catch (err) {
      console.error('Failed to load patients:', err);
    }
  },

  getPatient(id) {
    return this.patients.find(p => p.id === id);
  },

  populateGlobalPatientSelect() {
    const sel = document.getElementById('global-patient-select');
    if (!sel) return;

    sel.innerHTML = this.patients.map(p => `
      <option value="${p.id}" ${p.id === this.selectedPatientId ? 'selected' : ''}>
        ${p.name} (${p.id}) — ${p.phone}
      </option>
    `).join('');
  },

  async onPatientChange(patientId) {
    this.selectedPatientId = patientId;
    await odontogram.init(patientId);
    await treatment.init(patientId);
    this.renderBillingView();
  },

  // View Switcher (Doctor vs Portal vs Workflows)
  switchView(viewName) {
    this.currentView = viewName;

    // Toggle view containers
    document.getElementById('view-doctor')?.classList.toggle('hidden', viewName !== 'doctor');
    document.getElementById('view-portal')?.classList.toggle('hidden', viewName !== 'portal');
    document.getElementById('view-workflows')?.classList.toggle('hidden', viewName !== 'workflows');

    // Update navigation button active styles
    const btnDoc = document.getElementById('nav-btn-doctor');
    const btnPor = document.getElementById('nav-btn-portal');
    const btnWf = document.getElementById('nav-btn-workflows');

    if (btnDoc) {
      btnDoc.className = `px-3.5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center space-x-2 ${viewName === 'doctor' ? 'bg-white text-sage-800 shadow-sm' : 'text-stone-600 hover:text-stone-900'}`;
    }
    if (btnPor) {
      btnPor.className = `px-3.5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center space-x-2 ${viewName === 'portal' ? 'bg-white text-sage-800 shadow-sm' : 'text-stone-600 hover:text-stone-900'}`;
    }
    if (btnWf) {
      btnWf.className = `px-3 py-2 rounded-lg text-sm font-semibold transition-all flex items-center space-x-1.5 ${viewName === 'workflows' ? 'bg-white text-amber-800 shadow-sm' : 'text-stone-600 hover:text-stone-900'}`;
    }

    if (viewName === 'portal') {
      portal.render();
    } else if (viewName === 'workflows') {
      this.renderWorkflowsTour();
    }

    if (window.lucide) lucide.createIcons();
  },

  // Switch Doctor Console Subtab
  switchDoctorTab(tabName) {
    this.currentDoctorTab = tabName;

    const tabs = ['chart', 'treatment', 'followups', 'billing', 'patients'];
    tabs.forEach(t => {
      const panel = document.getElementById(`panel-${t}`);
      const btn = document.getElementById(`doc-tab-${t}`);

      if (panel) panel.classList.toggle('hidden', t !== tabName);
      if (btn) {
        if (t === tabName) {
          btn.className = 'px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center space-x-2 bg-sage-700 text-white shadow-sm';
        } else {
          btn.className = 'px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center space-x-2 bg-white text-stone-700 hover:bg-stone-50 border border-stone-200';
        }
      }
    });

    if (tabName === 'chart') odontogram.render();
    else if (tabName === 'treatment') treatment.render();
    else if (tabName === 'followups') followups.render();
    else if (tabName === 'billing') this.renderBillingView();
    else if (tabName === 'patients') this.renderPatientsView();

    if (window.lucide) lucide.createIcons();
  },

  async refreshBadges() {
    try {
      const fuData = await API.getFollowUps();
      const badge = document.getElementById('badge-due-count');
      if (badge) {
        const dueCount = fuData.counts?.dueToday || 0;
        badge.textContent = dueCount;
        badge.classList.toggle('hidden', dueCount === 0);
      }
    } catch (e) {
      console.warn('Badge error', e);
    }
  },

  // ---------------------------------------------------------------------------
  // BILLING & PAYMENTS VIEW (Doctor View - Separate from Estimates)
  // ---------------------------------------------------------------------------
  async renderBillingView() {
    const container = document.getElementById('billing-container');
    if (!container) return;

    try {
      this.invoices = await API.getInvoices(this.selectedPatientId);
      this.payments = await API.getPayments(this.selectedPatientId);
    } catch (e) {
      console.error(e);
    }

    const patient = this.getPatient(this.selectedPatientId);

    container.innerHTML = `
      <div class="space-y-6">
        
        <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 class="text-xl font-bold text-stone-900">Clinic Billing & Payment Ledger</h2>
            <p class="text-xs text-stone-500 mt-1">
              Actual accounting ledger entries for ${patient ? patient.name : 'Patient'} • Kept strictly separate from Treatment Estimates
            </p>
          </div>
          <div class="flex items-center space-x-2">
            <button onclick="app.openNewInvoiceModal()" 
                    class="px-4 py-2 rounded-xl text-xs font-bold bg-white text-stone-700 hover:bg-stone-50 border border-stone-200">
              + Generate Invoice
            </button>
            <button onclick="app.openRecordPaymentModal()" 
                    class="px-4 py-2 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800 shadow-sm">
              + Record Payment
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <!-- Invoices Section -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-4">
            <h3 class="text-sm font-bold text-stone-900 uppercase tracking-wider text-xs">Issued Invoices</h3>
            ${this.invoices.length === 0 ? `
              <p class="text-xs text-stone-400 italic">No invoices issued for this patient.</p>
            ` : `
              <div class="space-y-3">
                ${this.invoices.map(inv => `
                  <div class="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2">
                    <div class="flex justify-between items-center">
                      <span class="font-bold text-stone-800">${inv.invoiceNumber}</span>
                      <span class="px-2 py-0.5 rounded font-bold text-[10px] ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${inv.status}</span>
                    </div>
                    <div class="text-stone-600 font-medium">${inv.items.map(i => i.description).join('; ')}</div>
                    <div class="flex justify-between border-t border-stone-200 pt-1.5 font-mono">
                      <span>Total: ₹${inv.totalAmount.toLocaleString()}</span>
                      <span class="font-bold ${inv.balance === 0 ? 'text-emerald-700' : 'text-rose-700'}">Balance: ₹${inv.balance.toLocaleString()}</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

          <!-- Payments Section -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-4">
            <h3 class="text-sm font-bold text-stone-900 uppercase tracking-wider text-xs">Recorded Payments & Receipts</h3>
            ${this.payments.length === 0 ? `
              <p class="text-xs text-stone-400 italic">No payments recorded yet.</p>
            ` : `
              <div class="space-y-3">
                ${this.payments.map(pay => `
                  <div class="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2">
                    <div class="flex justify-between items-center">
                      <span class="font-bold text-stone-800">${pay.receiptNumber}</span>
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-stone-200 text-stone-700">${pay.paymentMethod}</span>
                    </div>
                    <div class="flex justify-between">
                      <span class="text-stone-500">${pay.notes}</span>
                      <span class="font-bold font-mono text-emerald-800 text-sm">₹${pay.amount.toLocaleString()}</span>
                    </div>
                    <div class="flex justify-between items-center text-[10px] text-stone-400 border-t border-stone-200 pt-1">
                      <span>Ref: ${pay.referenceNumber}</span>
                      <button onclick="portal.downloadReceipt('${pay.id}')" class="text-sage-700 font-bold hover:underline">
                        Print Receipt
                      </button>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

        </div>

      </div>
    `;
  },

  openRecordPaymentModal() {
    const patient = this.getPatient(this.selectedPatientId);
    if (!patient) return;

    const modalHtml = `
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-stone-600 mb-1">Patient:</label>
          <div class="p-2.5 bg-stone-50 rounded-xl font-bold text-stone-800">${patient.name} (${patient.id})</div>
        </div>
        <div>
          <label class="block font-bold text-stone-600 mb-1">Payment Amount (₹):</label>
          <input type="number" id="modal-pay-amt" value="5000" class="w-full p-2.5 rounded-xl border border-stone-200 font-mono text-base font-bold">
        </div>
        <div>
          <label class="block font-bold text-stone-600 mb-1">Payment Method:</label>
          <select id="modal-pay-method" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
            <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Debit Card">Debit Card</option>
            <option value="Cash">Cash</option>
            <option value="Net Banking">Net Banking</option>
          </select>
        </div>
        <div>
          <label class="block font-bold text-stone-600 mb-1">Transaction Reference / UTR:</label>
          <input type="text" id="modal-pay-ref" placeholder="e.g. UPI/8839201928" class="w-full p-2.5 rounded-xl border border-stone-200 font-mono">
        </div>
        <div>
          <label class="block font-bold text-stone-600 mb-1">Notes / Procedure Settlement:</label>
          <input type="text" id="modal-pay-notes" placeholder="Settlement for clinical procedure" class="w-full p-2.5 rounded-xl border border-stone-200">
        </div>
      </div>
    `;

    UI.modal({
      title: 'Record Payment Settlement',
      bodyHtml: modalHtml,
      confirmText: 'Record Payment & Generate Receipt',
      onConfirm: async () => {
        const amount = document.getElementById('modal-pay-amt').value;
        const paymentMethod = document.getElementById('modal-pay-method').value;
        const referenceNumber = document.getElementById('modal-pay-ref').value;
        const notes = document.getElementById('modal-pay-notes').value;

        try {
          await API.recordPayment({
            patientId: patient.id,
            amount,
            paymentMethod,
            referenceNumber,
            notes
          });
          UI.toast('Payment recorded and official receipt generated', 'success');
          await app.renderBillingView();
        } catch (e) {
          UI.toast('Error recording payment', 'error');
        }
      }
    });
  },

  // ---------------------------------------------------------------------------
  // PATIENT DIRECTORY VIEW
  // ---------------------------------------------------------------------------
  renderPatientsView() {
    const container = document.getElementById('patients-container');
    if (!container) return;

    container.innerHTML = `
      <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-stone-900">Patient Directory & Clinical Files</h3>
            <p class="text-xs text-stone-500">Comprehensive patient records, medical history alerts, and portal account statuses.</p>
          </div>
          <button onclick="app.openNewPatientModal()" 
                  class="px-4 py-2 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800 shadow-xs">
            + Register New Patient
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b border-stone-200 text-stone-400 font-bold uppercase tracking-wider bg-stone-50/50">
                <th class="py-2.5 px-3">Patient ID</th>
                <th class="py-2.5 px-3">Name</th>
                <th class="py-2.5 px-3">Contact</th>
                <th class="py-2.5 px-3">Medical Alerts</th>
                <th class="py-2.5 px-3">Dental Chart</th>
                <th class="py-2.5 px-3">Next Visit</th>
                <th class="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-100">
              ${this.patients.map(p => `
                <tr class="hover:bg-stone-50/70">
                  <td class="py-3 px-3 font-mono font-bold text-sage-900">${p.id}</td>
                  <td class="py-3 px-3">
                    <div class="font-bold text-stone-900">${p.name}</div>
                    <div class="text-[10px] text-stone-400">${p.age || '—'} yrs • ${p.gender}</div>
                  </td>
                  <td class="py-3 px-3">
                    <div class="font-medium text-stone-800">${p.phone}</div>
                    <div class="text-[10px] text-stone-400">${p.email || '—'}</div>
                  </td>
                  <td class="py-3 px-3">
                    <span class="px-2 py-0.5 rounded text-[10px] font-semibold ${p.medicalAlerts?.includes('allergy') || p.medicalAlerts?.includes('Diabetes') ? 'bg-amber-100 text-amber-900' : 'bg-stone-100 text-stone-600'}">
                      ${p.medicalAlerts || 'None'}
                    </span>
                  </td>
                  <td class="py-3 px-3">
                    ${p.hasChart ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">Chart V${p.chartVersion} Active</span>` : '<span class="text-stone-400">No chart</span>'}
                  </td>
                  <td class="py-3 px-3 text-stone-600 font-medium">${p.nextAppointment || 'None'}</td>
                  <td class="py-3 px-3 text-center">
                    <button onclick="app.selectPatientAndTab('${p.id}', 'chart')" 
                            class="px-3 py-1.5 rounded-lg text-xs font-bold bg-sage-50 text-sage-800 hover:bg-sage-100 border border-sage-200">
                      Open Chart
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  selectPatientAndTab(patientId, tab) {
    this.selectedPatientId = patientId;
    this.populateGlobalPatientSelect();
    this.onPatientChange(patientId);
    this.switchDoctorTab(tab);
  },

  // Workflow A: Register New Patient Modal
  openNewPatientModal() {
    const modalHtml = `
      <div class="space-y-4 text-xs">
        <p class="text-stone-500">
          Registering a new patient automatically provisions their secure patient portal access and dispatches a welcome invitation (Workflow A).
        </p>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-stone-600 mb-1">Full Name:</label>
            <input type="text" id="reg-name" required placeholder="e.g. Sneha Reddy" class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
          </div>
          <div>
            <label class="block font-bold text-stone-600 mb-1">Mobile Phone:</label>
            <input type="text" id="reg-phone" required placeholder="+91 98765 21006" class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block font-bold text-stone-600 mb-1">Age:</label>
            <input type="number" id="reg-age" value="29" class="w-full p-2.5 rounded-xl border border-stone-200">
          </div>
          <div>
            <label class="block font-bold text-stone-600 mb-1">Gender:</label>
            <select id="reg-gender" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-stone-600 mb-1">Blood Group:</label>
            <input type="text" id="reg-blood" value="O+" class="w-full p-2.5 rounded-xl border border-stone-200">
          </div>
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Email Address:</label>
          <input type="email" id="reg-email" placeholder="sneha.r@example.com" class="w-full p-2.5 rounded-xl border border-stone-200">
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Medical Alerts / Allergies:</label>
          <input type="text" id="reg-alerts" placeholder="e.g. Latex allergy, asthma, hypertension..." class="w-full p-2.5 rounded-xl border border-stone-200">
        </div>

        <div class="p-3 bg-mint-50 rounded-2xl border border-mint-200 text-[11px] text-mint-900 flex items-center space-x-2">
          <i data-lucide="shield-check" class="w-4 h-4 text-mint-700 shrink-0"></i>
          <span>Communication consent verified. Welcome notice with portal PIN (123456) will be dispatched.</span>
        </div>
      </div>
    `;

    UI.modal({
      title: 'Workflow A: Register New Patient',
      bodyHtml: modalHtml,
      confirmText: 'Register Patient & Provision Portal',
      onConfirm: async () => {
        const name = document.getElementById('reg-name').value;
        const phone = document.getElementById('reg-phone').value;
        const email = document.getElementById('reg-email').value;
        const age = document.getElementById('reg-age').value;
        const gender = document.getElementById('reg-gender').value;
        const bloodGroup = document.getElementById('reg-blood').value;
        const medicalAlerts = document.getElementById('reg-alerts').value;

        try {
          const res = await API.createPatient({
            name,
            phone,
            email,
            age,
            gender,
            bloodGroup,
            medicalAlerts
          });

          UI.toast(`Patient ${res.patient.name} (${res.patient.id}) registered! Portal invitation sent.`, 'success');
          await app.loadPatients();
          app.populateGlobalPatientSelect();
          app.selectPatientAndTab(res.patient.id, 'chart');
        } catch (e) {
          UI.toast(e.message || 'Registration failed', 'error');
        }
      }
    });
  },

  // ---------------------------------------------------------------------------
  // MODULE 5: INTERCONNECTED WORKFLOWS (A, B, C, D, E)
  // ---------------------------------------------------------------------------
  renderWorkflowsTour() {
    const container = document.getElementById('workflows-container');
    if (!container) return;

    container.innerHTML = `
      <div class="space-y-6">
        
        <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm space-y-2">
          <div class="flex items-center space-x-3">
            <div class="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
              <i data-lucide="git-merge" class="w-5 h-5"></i>
            </div>
            <div>
              <h2 class="text-xl font-bold text-stone-900">Module 5: Interconnected Clinical Workflows</h2>
              <p class="text-xs text-stone-500">
                End-to-end integration across Patient Portal, Digital Odontogram, Treatment Planning, and Follow-up Automation.
              </p>
            </div>
          </div>
        </div>

        <!-- Workflows Interactive Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <!-- Workflow A Card -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-3">
            <div class="flex items-center justify-between">
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-900">
                Workflow A: New Patient Journey
              </span>
              <span class="text-xs font-mono text-stone-400">Registration ➔ Portal</span>
            </div>
            <p class="text-xs text-stone-600 leading-relaxed">
              Online appointment booking ➔ Patient demographic registration ➔ Automatic patient portal invitation & PIN provisioning ➔ Instant appointment confirmation.
            </p>
            <div class="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-[11px] text-stone-500">
              <strong>Connected Modules:</strong> Module 1 (Patient Portal) & Patient Master DB.
            </div>
            <button onclick="app.openNewPatientModal()" 
                    class="w-full py-2.5 rounded-xl text-xs font-bold bg-sage-50 text-sage-800 hover:bg-sage-100 border border-sage-200 flex items-center justify-center space-x-1.5">
              <span>Execute Workflow A Demo</span>
              <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <!-- Workflow B Card -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-3">
            <div class="flex items-center justify-between">
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-900">
                Workflow B: Dental Examination
              </span>
              <span class="text-xs font-mono text-stone-400">Chart ➔ Estimate</span>
            </div>
            <p class="text-xs text-stone-600 leading-relaxed">
              Doctor selects patient ➔ Opens Interactive Digital Dental Chart ➔ Diagnoses tooth & surfaces on iPad ➔ Adds recommended treatment ➔ Generates formal treatment plan.
            </p>
            <div class="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-[11px] text-stone-500">
              <strong>Connected Modules:</strong> Module 2 (Digital Odontogram) & Module 3 (Treatment Planning).
            </div>
            <button onclick="app.switchView('doctor'); app.switchDoctorTab('chart'); odontogram.selectTooth('16');" 
                    class="w-full py-2.5 rounded-xl text-xs font-bold bg-sage-50 text-sage-800 hover:bg-sage-100 border border-sage-200 flex items-center justify-center space-x-1.5">
              <span>Execute Workflow B Demo</span>
              <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <!-- Workflow C Card -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-3">
            <div class="flex items-center justify-between">
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
                Workflow C: Treatment Acceptance
              </span>
              <span class="text-xs font-mono text-stone-400">Portal ➔ Doctor Alert</span>
            </div>
            <p class="text-xs text-stone-600 leading-relaxed">
              Patient logs into secure portal ➔ Views itemized estimate ➔ Accepts or declines proposal ➔ Doctor dashboard reflects decision in real-time ➔ Appointment scheduled.
            </p>
            <div class="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-[11px] text-stone-500">
              <strong>Connected Modules:</strong> Module 1 (Patient Portal) & Module 3 (Treatment Planning).
            </div>
            <button onclick="app.switchView('portal'); portal.quickLogin('+91 98765 21001'); portal.setTab('estimates');" 
                    class="w-full py-2.5 rounded-xl text-xs font-bold bg-sage-50 text-sage-800 hover:bg-sage-100 border border-sage-200 flex items-center justify-center space-x-1.5">
              <span>Execute Workflow C Demo</span>
              <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <!-- Workflow D Card -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-3">
            <div class="flex items-center justify-between">
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-900">
                Workflow D: Treatment Completion
              </span>
              <span class="text-xs font-mono text-stone-400">Treatment ➔ Receipt ➔ Recall</span>
            </div>
            <p class="text-xs text-stone-600 leading-relaxed">
              Doctor marks procedure completed ➔ Dental chart updates to "Completed" ➔ Invoices generated ➔ Payment recorded with receipt ➔ Automated follow-up queued.
            </p>
            <div class="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-[11px] text-stone-500">
              <strong>Connected Modules:</strong> Module 2 (Chart), Module 3 (Treatment), Billing, Module 4 (Follow-up).
            </div>
            <button onclick="app.switchView('doctor'); app.switchDoctorTab('treatment');" 
                    class="w-full py-2.5 rounded-xl text-xs font-bold bg-sage-50 text-sage-800 hover:bg-sage-100 border border-sage-200 flex items-center justify-center space-x-1.5">
              <span>Execute Workflow D Demo</span>
              <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
          </div>

          <!-- Workflow E Card -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-3 md:col-span-2">
            <div class="flex items-center justify-between">
              <span class="px-3 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-900">
                Workflow E: Automated Clinical Follow-Up & Deduplication
              </span>
              <span class="text-xs font-mono text-stone-400">Doctor Approval ➔ Multi-Channel Dispatch</span>
            </div>
            <p class="text-xs text-stone-600 leading-relaxed">
              Doctor approves follow-up date ➔ System queues reminder ➔ Evaluates provider credentials & patient communication consent ➔ Enforces 24-hour deduplication guard ➔ Dispatches WhatsApp/Email (Dentistrama@gmail.com) ➔ Logs audit trail.
            </p>
            <div class="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-[11px] text-stone-500">
              <strong>Connected Modules:</strong> Module 4 (Follow-up Engine), Provider Relay, Notification Logs.
            </div>
            <button onclick="app.switchView('doctor'); app.switchDoctorTab('followups');" 
                    class="w-full py-2.5 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800 shadow-xs flex items-center justify-center space-x-1.5">
              <span>Execute Workflow E Demo</span>
              <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
            </button>
          </div>

        </div>

      </div>
    `;

    if (window.lucide) lucide.createIcons();
  }
};

// Auto-boot on load
window.addEventListener('DOMContentLoaded', () => {
  app.init();
});
