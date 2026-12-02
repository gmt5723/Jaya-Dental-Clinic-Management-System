// Jaya Dental Clinic - Module 3: Treatment Planning & Estimates
const treatment = {
  currentPatientId: null,
  plans: [],

  async init(patientId) {
    this.currentPatientId = patientId;
    await this.loadData();
    this.render();
  },

  async loadData() {
    try {
      this.plans = await API.getTreatmentPlans(this.currentPatientId);
    } catch (err) {
      console.error('Error fetching treatment plans:', err);
      UI.toast('Failed to load treatment plans', 'error');
    }
  },

  render() {
    const container = document.getElementById('treatment-plans-container');
    if (!container) return;

    const patient = app.getPatient(this.currentPatientId);
    if (!patient) {
      container.innerHTML = `
        <div class="bg-white rounded-3xl p-12 text-center border border-stone-200">
          <p class="text-stone-500 font-medium">Please select a patient to manage their treatment plans and estimates.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="space-y-6">
        
        <!-- Header & Action Bar -->
        <div class="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-sm flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 class="text-xl font-bold text-stone-900">Treatment Planning & Formal Estimates</h2>
            <p class="text-xs text-stone-500 mt-1">
              Multi-procedure itemized estimates • Doctor authorization • Patient digital acceptance • Professional PDF engine
            </p>
          </div>
          <button onclick="treatment.openNewPlanModal()" 
                  class="px-5 py-2.5 rounded-xl text-sm font-bold bg-sage-700 text-white hover:bg-sage-800 transition-colors shadow-sm flex items-center space-x-2">
            <i data-lucide="plus" class="w-4 h-4"></i>
            <span>Create New Treatment Plan</span>
          </button>
        </div>

        <!-- Treatment Plans List -->
        ${this.plans.length === 0 ? `
          <div class="bg-white rounded-3xl p-12 text-center border border-dashed border-stone-300">
            <div class="w-12 h-12 rounded-2xl bg-sage-50 text-sage-600 flex items-center justify-center mx-auto mb-3">
              <i data-lucide="file-plus" class="w-6 h-6"></i>
            </div>
            <h4 class="text-base font-bold text-stone-800">No Treatment Plans Yet</h4>
            <p class="text-xs text-stone-500 max-w-sm mx-auto mt-1 mb-4">
              Create an itemized plan with recommended procedures, estimated costs, and doctor notes to share with ${patient.name}.
            </p>
            <button onclick="treatment.openNewPlanModal()" 
                    class="px-4 py-2 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800">
              Create First Treatment Plan
            </button>
          </div>
        ` : `
          <div class="space-y-6">
            ${this.plans.map(plan => this.renderPlanCard(plan)).join('')}
          </div>
        `}

      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  renderPlanCard(plan) {
    const isShared = plan.sharedWithPatient;
    const decision = plan.patientDecision || {};
    const statusBadges = {
      'Draft': 'bg-stone-100 text-stone-700 border-stone-200',
      'Estimate Shared': 'bg-amber-100 text-amber-800 border-amber-200',
      'Accepted': 'bg-emerald-100 text-emerald-800 border-emerald-200',
      'Declined': 'bg-rose-100 text-rose-800 border-rose-200',
      'In Progress': 'bg-blue-100 text-blue-800 border-blue-200',
      'Completed': 'bg-teal-100 text-teal-800 border-teal-200'
    };

    return `
      <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-sm space-y-5">
        
        <!-- Top Info Row -->
        <div class="flex items-start justify-between flex-wrap gap-4 border-b border-stone-100 pb-4">
          <div>
            <div class="flex items-center space-x-3">
              <span class="text-base font-black text-sage-900">${plan.id}</span>
              <span class="px-3 py-1 rounded-full text-xs font-bold border ${statusBadges[plan.status] || 'bg-stone-100 text-stone-800'}">
                ● ${plan.status}
              </span>
              <span class="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-600">
                Priority: ${plan.priority}
              </span>
            </div>
            <div class="flex items-center space-x-4 text-xs text-stone-500 mt-1">
              <span>Created: <strong>${plan.creationDate}</strong></span>
              <span>Valid Until: <strong>${plan.validUntil}</strong></span>
              <span>Patient: <strong>${plan.patientName} (${plan.patientId})</strong></span>
            </div>
          </div>

          <!-- Actions Toolbar -->
          <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button onclick="treatment.toggleShare('${plan.id}', ${!isShared})"
                    class="flex-1 sm:flex-none px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 ${isShared ? 'bg-mint-100 text-mint-800 hover:bg-mint-200' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'}">
              <i data-lucide="${isShared ? 'eye' : 'eye-off'}" class="w-4 h-4"></i>
              <span>${isShared ? 'Visible on Portal' : 'Share to Portal'}</span>
            </button>

            <button onclick="treatment.downloadPdf('${plan.id}')" title="Download Treatment Estimate PDF"
                    class="flex-1 sm:flex-none px-3 py-2 rounded-xl text-xs font-bold bg-sage-50 text-sage-800 hover:bg-sage-100 transition-colors flex items-center justify-center space-x-1.5 border border-sage-200">
              <i data-lucide="file-down" class="w-4 h-4"></i>
              <span>PDF</span>
            </button>

            <button onclick="treatment.shareWhatsApp('${plan.id}')" title="Share via WhatsApp Direct"
                    class="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors flex items-center justify-center space-x-1">
              <i data-lucide="message-circle" class="w-4 h-4"></i>
              <span class="hidden sm:inline">WhatsApp</span>
            </button>

            <button onclick="treatment.shareEmail('${plan.id}')" title="Share via Email from Dentistrama@gmail.com"
                    class="px-3 py-2 rounded-xl text-xs font-bold bg-stone-700 text-white hover:bg-stone-800 transition-colors flex items-center justify-center space-x-1">
              <i data-lucide="mail" class="w-4 h-4"></i>
              <span class="hidden sm:inline">Email</span>
            </button>
          </div>
        </div>

        <!-- Mobile Procedure Cards (< md) -->
        <div class="md:hidden space-y-2.5">
          ${plan.procedures.map(proc => `
            <div class="p-3.5 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <span class="font-black text-maroon-900">Tooth ${proc.toothNumber}</span>
                  <span class="text-stone-400 mx-1">•</span>
                  <span class="text-stone-600 font-semibold">${proc.category}</span>
                  <div class="font-bold text-stone-900 text-sm mt-0.5">${proc.recommendedProcedure}</div>
                  <div class="text-[11px] text-stone-500">${proc.diagnosis}</div>
                </div>
                <span class="px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                  proc.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                  proc.status === 'Accepted' ? 'bg-mint-100 text-mint-800' : 'bg-stone-200 text-stone-700'
                }">${proc.status}</span>
              </div>
              <div class="flex items-center justify-between pt-2 border-t border-stone-200">
                <span class="font-mono font-bold text-stone-900">₹${proc.estimatedTotal.toLocaleString()}</span>
                ${proc.status !== 'Completed' ? `
                  <button onclick="treatment.markProcedureCompleted('${plan.id}', '${proc.id}')"
                          class="px-3 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 text-white">
                    Mark Complete
                  </button>
                ` : `<span class="text-emerald-700 font-bold text-[11px]">✓ Done</span>`}
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Desktop Procedures Table (>= md) -->
        <div class="hidden md:block overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b border-stone-200 text-stone-400 font-bold uppercase tracking-wider bg-stone-50/50">
                <th class="py-2.5 px-3">Tooth #</th>
                <th class="py-2.5 px-3">Category</th>
                <th class="py-2.5 px-3">Diagnosis & Procedure</th>
                <th class="py-2.5 px-3 text-center">Qty</th>
                <th class="py-2.5 px-3 text-right">Unit Cost</th>
                <th class="py-2.5 px-3 text-right">Est. Total</th>
                <th class="py-2.5 px-3 text-center">Lifecycle Status</th>
                <th class="py-2.5 px-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-100">
              ${plan.procedures.map(proc => `
                <tr class="hover:bg-stone-50/70 transition-colors">
                  <td class="py-3 px-3 font-black text-sage-900">${proc.toothNumber}</td>
                  <td class="py-3 px-3 font-semibold text-stone-600">${proc.category}</td>
                  <td class="py-3 px-3">
                    <div class="font-bold text-stone-800">${proc.recommendedProcedure}</div>
                    <div class="text-[11px] text-stone-500">${proc.diagnosis}</div>
                    ${proc.notes ? `<div class="text-[10px] text-stone-400 italic">Notes: ${proc.notes}</div>` : ''}
                  </td>
                  <td class="py-3 px-3 text-center font-semibold">${proc.quantity}</td>
                  <td class="py-3 px-3 text-right font-mono">₹${proc.unitCost.toLocaleString()}</td>
                  <td class="py-3 px-3 text-right font-mono font-bold text-stone-800">₹${proc.estimatedTotal.toLocaleString()}</td>
                  <td class="py-3 px-3 text-center">
                    <span class="inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      proc.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' :
                      proc.status === 'Accepted' ? 'bg-mint-100 text-mint-800' :
                      proc.status === 'In Progress' ? 'bg-blue-100 text-blue-800' : 'bg-stone-100 text-stone-700'
                    }">
                      ${proc.status}
                    </span>
                  </td>
                  <td class="py-3 px-3 text-center">
                    ${proc.status !== 'Completed' ? `
                      <button onclick="treatment.markProcedureCompleted('${plan.id}', '${proc.id}')" 
                              class="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                              title="Mark Completed, Update Dental Chart & Prompt Invoice/Follow-up">
                        Complete
                      </button>
                    ` : `
                      <span class="text-emerald-600 font-bold text-[11px] flex items-center justify-center space-x-1">
                        <i data-lucide="check-check" class="w-3.5 h-3.5"></i>
                        <span>Done</span>
                      </span>
                    `}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <!-- Financial Breakdown & Patient Acceptance Section -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-stone-100 bg-stone-50/50 p-4 rounded-2xl">
          
          <!-- Doctor Notes & Legal Consent Notice -->
          <div class="space-y-2 text-xs">
            <div>
              <span class="font-bold text-stone-700 uppercase tracking-wider text-[10px]">Doctor Clinical Notes:</span>
              <p class="text-stone-600 italic mt-0.5">${plan.doctorNotes || 'No specific clinical notes attached.'}</p>
            </div>
            
            <div class="p-2.5 bg-amber-50/80 rounded-xl border border-amber-200/60 text-[11px] text-amber-900 leading-snug">
              <strong>Patient Acceptance Notice:</strong> Acceptance of a treatment estimate confirms the patient's agreement with proposed procedures and estimated costs, but does not replace formal informed consent for surgical or endodontic procedures.
            </div>

            <!-- Patient Decision Box -->
            <div class="p-2.5 bg-white rounded-xl border border-stone-200 text-xs">
              <span class="font-bold text-stone-700">Patient Acceptance Status:</span>
              ${decision.status === 'Accepted' ? `
                <div class="mt-1 text-emerald-800 font-semibold flex items-center space-x-1.5">
                  <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600"></i>
                  <span>Accepted on ${new Date(decision.decisionDate).toLocaleString()}</span>
                </div>
                ${decision.decisionNotes ? `<p class="text-[11px] text-stone-500 italic mt-0.5">"${decision.decisionNotes}"</p>` : ''}
              ` : decision.status === 'Declined' ? `
                <div class="mt-1 text-rose-800 font-semibold flex items-center space-x-1.5">
                  <i data-lucide="x-circle" class="w-4 h-4 text-rose-600"></i>
                  <span>Declined on ${new Date(decision.decisionDate).toLocaleString()}</span>
                </div>
              ` : `
                <div class="mt-1 text-amber-700 font-medium">Pending patient review on portal.</div>
              `}
            </div>
          </div>

          <!-- Financial Calculation Summary -->
          <!-- "Ensure estimated costs are kept separate from actual payments and completed treatment costs." -->
          <div class="space-y-2 text-xs">
            <div class="bg-white p-3.5 rounded-xl border border-stone-200 space-y-1.5">
              <div class="flex justify-between text-stone-500">
                <span>Subtotal (Procedures):</span>
                <span class="font-mono">₹${plan.subtotal.toLocaleString()}</span>
              </div>
              ${plan.discountAmount > 0 ? `
                <div class="flex justify-between text-emerald-700 font-medium">
                  <span>Authorised Discount (${plan.discountPercent || 0}%):</span>
                  <span class="font-mono">-₹${plan.discountAmount.toLocaleString()}</span>
                </div>
                ${plan.discountReason ? `<div class="text-[10px] text-emerald-600 text-right italic">${plan.discountReason}</div>` : ''}
              ` : ''}
              <div class="flex justify-between text-base font-black text-stone-900 pt-1 border-t border-stone-100">
                <span>Final Estimated Total:</span>
                <span class="font-mono text-sage-900">₹${plan.finalEstimatedAmount.toLocaleString()}</span>
              </div>
            </div>

            <!-- Ledger Separation Notice -->
            <div class="bg-blue-50/70 p-2.5 rounded-xl border border-blue-200/60 text-[11px] text-blue-900 space-y-1">
              <div class="flex justify-between">
                <span>Actual Payments Received (Ledger):</span>
                <span class="font-bold font-mono">₹${(plan.actualAmountPaid || 0).toLocaleString()}</span>
              </div>
              <div class="flex justify-between text-stone-500 text-[10px]">
                <span>*Estimates do not alter accounting ledger until an invoice is issued & payment is received.</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    `;
  },

  // Modal to create treatment plan with multi-procedure support
  openNewPlanModal(prefill = {}) {
    const patient = app.getPatient(prefill.patientId || this.currentPatientId);
    if (!patient) {
      UI.toast('Please select a patient first', 'error');
      return;
    }

    const modalHtml = `
      <div class="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
        <div class="p-3 bg-sage-50 rounded-2xl border border-sage-200 text-xs">
          <strong>Patient:</strong> ${patient.name} (${patient.id}) • Phone: ${patient.phone}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label class="block font-bold text-stone-600 mb-1">Priority:</label>
            <select id="modal-plan-priority" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
              <option value="Urgent">Urgent</option>
              <option value="High" selected>High</option>
              <option value="Medium">Medium</option>
              <option value="Routine">Routine / Elective</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-stone-600 mb-1">Authorised Discount (%):</label>
            <input type="number" id="modal-plan-discount" value="0" min="0" max="100" 
                   oninput="treatment.calcModalEstimate()"
                   class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
          </div>
        </div>

        <div>
          <label class="block font-bold text-stone-600 text-xs mb-1">Doctor's Clinical Notes:</label>
          <textarea id="modal-plan-notes" rows="2" 
                    placeholder="Rationale for recommended procedures, material choices, prognosis..."
                    class="w-full text-xs p-2.5 rounded-xl border border-stone-200">${prefill.initialDiagnosis ? `Initial diagnosis: ${prefill.initialDiagnosis}. Recommended plan for tooth ${prefill.initialTooth}.` : ''}</textarea>
        </div>

        <!-- Procedures List -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-bold uppercase tracking-wider text-stone-600">Procedures & Treatments:</span>
            <button onclick="treatment.addProcedureRow()" type="button"
                    class="text-xs font-bold text-sage-700 hover:text-sage-900 flex items-center space-x-1">
              <i data-lucide="plus-circle" class="w-3.5 h-3.5"></i>
              <span>Add Procedure</span>
            </button>
          </div>

          <div id="modal-procedures-list" class="space-y-3">
            <!-- Row 1 -->
            <div class="proc-row p-3 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label class="block text-[10px] font-bold text-stone-400">Tooth #:</label>
                  <input type="text" class="proc-tooth w-full p-2 rounded-lg border border-stone-200 font-bold" 
                         value="${prefill.initialTooth || '16'}">
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-stone-400">Category:</label>
                  <select class="proc-category w-full p-2 rounded-lg border border-stone-200">
                    <option value="Prosthodontics">Prosthodontics</option>
                    <option value="Endodontics">Endodontics</option>
                    <option value="Restorative">Restorative</option>
                    <option value="Implantology">Implantology</option>
                    <option value="Periodontics">Periodontics</option>
                    <option value="Oral Surgery">Oral Surgery</option>
                    <option value="Preventive">Preventive</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-stone-400">Unit Cost (₹):</label>
                  <input type="number" class="proc-cost w-full p-2 rounded-lg border border-stone-200 font-mono font-bold" 
                         value="8500" oninput="treatment.calcModalEstimate()">
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label class="block text-[10px] font-bold text-stone-400">Diagnosis:</label>
                  <input type="text" class="proc-diag w-full p-2 rounded-lg border border-stone-200" 
                         value="${prefill.initialDiagnosis || 'Coronal breakdown post-RCT'}">
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-stone-400">Procedure Name:</label>
                  <input type="text" class="proc-name w-full p-2 rounded-lg border border-stone-200 font-semibold" 
                         value="${prefill.initialProcedure || 'Monolithic Zirconia Crown'}">
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Calculated Totals Display -->
        <div class="p-3 bg-stone-100 rounded-xl flex items-center justify-between text-xs font-bold text-stone-800">
          <span>Final Estimated Amount:</span>
          <span id="modal-calculated-total" class="font-mono text-base text-sage-900">₹8,500</span>
        </div>

        <!-- Share with patient immediately -->
        <label class="flex items-center space-x-2 text-xs font-semibold text-stone-700 cursor-pointer">
          <input type="checkbox" id="modal-share-immediately" checked class="rounded text-sage-700">
          <span>Make immediately visible on Secure Patient Portal</span>
        </label>
      </div>
    `;

    UI.modal({
      title: 'New Treatment Plan & Formal Estimate',
      bodyHtml: modalHtml,
      confirmText: 'Generate Treatment Plan',
      onConfirm: async () => {
        const priority = document.getElementById('modal-plan-priority').value;
        const discountPercent = parseFloat(document.getElementById('modal-plan-discount').value) || 0;
        const doctorNotes = document.getElementById('modal-plan-notes').value;
        const sharedWithPatient = document.getElementById('modal-share-immediately').checked;

        const rows = document.querySelectorAll('.proc-row');
        const procedures = [];

        rows.forEach(r => {
          const tooth = r.querySelector('.proc-tooth').value;
          const cat = r.querySelector('.proc-category').value;
          const cost = parseFloat(r.querySelector('.proc-cost').value) || 0;
          const diag = r.querySelector('.proc-diag').value;
          const name = r.querySelector('.proc-name').value;

          procedures.push({
            toothNumber: tooth,
            category: cat,
            diagnosis: diag,
            recommendedProcedure: name,
            quantity: 1,
            unitCost: cost,
            estimatedTotal: cost,
            priority,
            status: sharedWithPatient ? 'Estimate Shared' : 'Recommended'
          });
        });

        try {
          const res = await API.createTreatmentPlan({
            patientId: patient.id,
            priority,
            doctorNotes,
            procedures,
            discountPercent,
            sharedWithPatient
          });

          UI.toast(`Treatment Plan ${res.plan.id} created successfully`, 'success');
          await treatment.loadData();
          treatment.render();
        } catch (e) {
          UI.toast('Failed to create treatment plan', 'error');
          return true;
        }
      }
    });

    if (window.lucide) lucide.createIcons();
    this.calcModalEstimate();
  },

  addProcedureRow() {
    const list = document.getElementById('modal-procedures-list');
    if (!list) return;

    const row = document.createElement('div');
    row.className = 'proc-row p-3 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2 relative';
    row.innerHTML = `
      <button type="button" onclick="this.parentElement.remove(); treatment.calcModalEstimate();" 
              class="absolute top-2 right-2 text-stone-400 hover:text-rose-600">
        <i data-lucide="trash-2" class="w-4 h-4"></i>
      </button>
      <div class="grid grid-cols-3 gap-2">
        <div>
          <label class="block text-[10px] font-bold text-stone-400">Tooth #:</label>
          <input type="text" class="proc-tooth w-full p-1.5 rounded-lg border border-stone-200 font-bold" value="General">
        </div>
        <div>
          <label class="block text-[10px] font-bold text-stone-400">Category:</label>
          <select class="proc-category w-full p-1.5 rounded-lg border border-stone-200">
            <option value="Periodontics">Periodontics</option>
            <option value="Prosthodontics">Prosthodontics</option>
            <option value="Endodontics">Endodontics</option>
            <option value="Restorative">Restorative</option>
            <option value="Implantology">Implantology</option>
            <option value="Preventive">Preventive</option>
          </select>
        </div>
        <div>
          <label class="block text-[10px] font-bold text-stone-400">Unit Cost (₹):</label>
          <input type="number" class="proc-cost w-full p-1.5 rounded-lg border border-stone-200 font-mono font-bold" 
                 value="2000" oninput="treatment.calcModalEstimate()">
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div>
          <label class="block text-[10px] font-bold text-stone-400">Diagnosis:</label>
          <input type="text" class="proc-diag w-full p-1.5 rounded-lg border border-stone-200" value="Routine maintenance">
        </div>
        <div>
          <label class="block text-[10px] font-bold text-stone-400">Procedure Name:</label>
          <input type="text" class="proc-name w-full p-1.5 rounded-lg border border-stone-200 font-semibold" value="Ultrasonic Scaling & Polish">
        </div>
      </div>
    `;
    list.appendChild(row);
    if (window.lucide) lucide.createIcons({ root: row });
    this.calcModalEstimate();
  },

  calcModalEstimate() {
    let subtotal = 0;
    const costs = document.querySelectorAll('.proc-cost');
    costs.forEach(c => subtotal += (parseFloat(c.value) || 0));

    const discInput = document.getElementById('modal-plan-discount');
    const discPerc = discInput ? (parseFloat(discInput.value) || 0) : 0;
    const discAmt = Math.round((subtotal * discPerc) / 100);
    const finalAmt = Math.max(0, subtotal - discAmt);

    const totalEl = document.getElementById('modal-calculated-total');
    if (totalEl) totalEl.textContent = `₹${finalAmt.toLocaleString()}`;
  },

  async toggleShare(planId, shouldShare) {
    try {
      await API.updateTreatmentPlan(planId, {
        sharedWithPatient: shouldShare,
        status: shouldShare ? 'Estimate Shared' : 'Draft'
      });
      UI.toast(shouldShare ? 'Estimate shared to patient portal' : 'Estimate hidden from patient portal', 'info');
      await this.loadData();
      this.render();
    } catch (e) {
      UI.toast('Failed to update share status', 'error');
    }
  },

  // Workflow D Connector: Doctor marks procedure completed
  async markProcedureCompleted(planId, procId) {
    const plan = this.plans.find(p => p.id === planId);
    if (!plan) return;

    const proc = plan.procedures.find(pr => pr.id === procId);
    if (!proc) return;

    UI.modal({
      title: `Complete Procedure: ${proc.recommendedProcedure}`,
      bodyHtml: `
        <div class="space-y-3 text-xs">
          <p>Marking this procedure as <strong>Completed</strong> will automatically:</p>
          <ul class="list-disc list-inside space-y-1 text-stone-600">
            <li>Update tooth <strong>${proc.toothNumber}</strong> in the Digital Dental Chart to "Completed".</li>
            <li>Create an official billable invoice item (Workflow D).</li>
            <li>Prompt scheduling of a post-treatment clinical follow-up (Module 4).</li>
          </ul>
        </div>
      `,
      confirmText: 'Mark Completed & Proceed to Billing',
      onConfirm: async () => {
        proc.status = 'Completed';
        try {
          await API.updateTreatmentPlan(planId, { procedures: plan.procedures });
          
          // Generate Invoice automatically for this completed procedure
          await API.createInvoice({
            patientId: plan.patientId,
            treatmentPlanId: plan.id,
            items: [{
              description: proc.recommendedProcedure,
              toothNumber: proc.toothNumber,
              quantity: proc.quantity,
              unitPrice: proc.unitCost
            }],
            notes: `Procedure completed on ${new Date().toLocaleDateString()}`
          });

          // Propose Clinical Follow-Up (Module 4)
          await API.createFollowUp({
            patientId: plan.patientId,
            category: proc.category.includes('Endo') ? 'Root canal treatment review' : 'Post-treatment review',
            intervalKey: '7_days',
            intervalDays: 7,
            treatmentReference: `${proc.recommendedProcedure} (Tooth ${proc.toothNumber})`,
            notes: 'Check post-op healing and bite comfort.',
            channel: 'WhatsApp',
            approvedByDoctor: true
          });

          UI.toast(`Procedure completed! Invoice generated & 7-day follow-up queued.`, 'success');
          await treatment.loadData();
          treatment.render();
          app.refreshBadges();
        } catch (e) {
          console.error(e);
          UI.toast('Error completing procedure', 'error');
        }
      }
    });
  },

  downloadPdf(planId) {
    const plan = this.plans.find(p => p.id === planId);
    const patient = app.getPatient(plan?.patientId);
    if (plan && patient) {
      pdfGen.generateTreatmentEstimatePdf(patient, plan);
    }
  },

  shareWhatsApp(planId) {
    const plan = this.plans.find(p => p.id === planId);
    const patient = app.getPatient(plan?.patientId);
    if (!plan || !patient) return;

    const text = encodeURIComponent(
      `Hello ${patient.name}, Dr. K. Rama Lakshmi from Jaya Dental Clinic has shared your treatment estimate (${plan.id}) for ₹${plan.finalEstimatedAmount.toLocaleString()}. Please view and confirm your plan in your patient portal or contact us at 9884065060.`
    );
    const cleanPhone = patient.phone.replace(/[^0-9]/g, '');
    window.open(`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${text}`, '_blank');
    UI.toast('WhatsApp share link launched', 'success');
  },

  shareEmail(planId) {
    const plan = this.plans.find(p => p.id === planId);
    const patient = app.getPatient(plan?.patientId);
    if (!plan || !patient) return;

    const subject = encodeURIComponent(`Jaya Dental Clinic — Treatment Estimate (${plan.id})`);
    const body = encodeURIComponent(
      `Dear ${patient.name},\n\nDr. K. Rama Lakshmi has prepared your clinical treatment estimate (${plan.id}) for an estimated amount of ₹${plan.finalEstimatedAmount.toLocaleString()}.\n\nPlease log in to your secure patient portal to review and accept the proposed plan.\n\nWarm regards,\nDr. K. Rama Lakshmi, BDS\nJaya Dental Clinic, West Mambalam, Chennai\nEmail: Dentistrama@gmail.com\nPhone / WhatsApp: 9884065060\nEquipped with Helios Scanner, SOL Laser & Genoray Papaya OPG`
    );
    window.open(`mailto:${patient.email || ''}?subject=${subject}&body=${body}`, '_blank');
    UI.toast('Email client launched with clinic details', 'success');
  }
};
