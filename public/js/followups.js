// Jaya Dental Clinic - Module 4: Automated Follow-Up & Reminder System
const followups = {
  currentTab: 'dueToday', // 'dueToday' | 'upcoming' | 'overdue' | 'completed' | 'requiresContact' | 'templates' | 'logs'
  data: {
    all: [],
    dueToday: [],
    upcoming: [],
    overdue: [],
    completed: [],
    requiresContact: [],
    counts: {}
  },
  settings: null,
  logs: [],

  async init() {
    await this.loadData();
    this.render();
  },

  async loadData() {
    try {
      this.data = await API.getFollowUps();
      this.settings = await API.getSettings();
      this.logs = await API.getNotifications();
    } catch (err) {
      console.error('Failed to load follow-up data:', err);
      UI.toast('Could not load follow-ups', 'error');
    }
  },

  render() {
    const container = document.getElementById('followups-container');
    if (!container) return;

    const counts = this.data.counts || {};
    const emailConfig = this.settings?.providers?.email || {};
    const waConfig = this.settings?.providers?.whatsapp || {};

    container.innerHTML = `
      <div class="space-y-6">
        
        <!-- Header & Top Summary -->
        <div class="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-sm space-y-4">
          <div class="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div class="flex items-center space-x-3">
                <h2 class="text-xl font-bold text-stone-900">Automated Follow-Up & Clinical Recall Engine</h2>
                <span class="px-3 py-1 rounded-full text-xs font-bold bg-mint-100 text-mint-800 border border-mint-200">
                  Doctor-Approved Automation
                </span>
              </div>
              <p class="text-xs text-stone-500 mt-1">
                Multi-channel dispatch (Email: Dentistrama@gmail.com, WhatsApp, In-App) • Strict Consent & Credential Safeguards • Deduplication Guard
              </p>
            </div>

            <button onclick="followups.openNewFollowUpModal()" 
                    class="px-4 py-2.5 rounded-xl text-sm font-bold bg-sage-700 text-white hover:bg-sage-800 transition-colors shadow-sm flex items-center space-x-2">
              <i data-lucide="calendar-plus" class="w-4 h-4"></i>
              <span>Schedule Doctor Follow-Up</span>
            </button>
          </div>

          <!-- Provider Readiness & Communication Consent Guard Pill -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            <!-- Email Provider Status -->
            <div class="p-3 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
              <div class="flex items-center space-x-2.5">
                <div class="w-8 h-8 rounded-xl bg-sage-100 text-sage-700 flex items-center justify-center font-bold">
                  <i data-lucide="mail" class="w-4 h-4"></i>
                </div>
                <div>
                  <div class="font-bold text-stone-800">Clinic Email Relay & Issue Alerts</div>
                  <div class="text-[11px] text-stone-500">${this.settings?.smtpStatus?.recipientEmail || 'Dentistrama@gmail.com'}</div>
                </div>
              </div>
              <span class="px-2.5 py-1 rounded-lg font-bold text-[10px] ${this.settings?.smtpStatus?.configured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                ${this.settings?.smtpStatus?.configured ? '● Live SMTP Active' : '⚠ Add Gmail App Password'}
              </span>
            </div>

            <!-- WhatsApp Provider Status -->
            <div class="p-3 rounded-2xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
              <div class="flex items-center space-x-2.5">
                <div class="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <i data-lucide="message-square" class="w-4 h-4"></i>
                </div>
                <div>
                  <div class="font-bold text-stone-800">WhatsApp Business Cloud</div>
                  <div class="text-[11px] text-stone-500">Verified Direct Gateway (+91 98840 65060)</div>
                </div>
              </div>
              <span class="px-2.5 py-1 rounded-lg font-bold text-[10px] ${waConfig.isConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                ${waConfig.isConfigured ? '● Configured & Ready' : '⚠ Setup Required'}
              </span>
            </div>
          </div>
        </div>

        <!-- Dashboard Category Filter Tabs -->
        <!-- "Display: Follow-ups due today, Upcoming follow-ups, Overdue follow-ups, Completed follow-ups, Patients requiring contact." -->
        <div class="flex items-center space-x-2 overflow-x-auto pb-1 text-xs font-bold">
          <button onclick="followups.setTab('dueToday')" 
                  class="px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${this.currentTab === 'dueToday' ? 'bg-amber-600 text-white shadow-sm' : 'bg-white text-stone-600 border border-stone-200'}">
            <span>Due Today</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-white/20">${counts.dueToday || 0}</span>
          </button>
          
          <button onclick="followups.setTab('requiresContact')" 
                  class="px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${this.currentTab === 'requiresContact' ? 'bg-rose-600 text-white shadow-sm' : 'bg-white text-stone-600 border border-stone-200'}">
            <span>Requires Contact</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-white/20">${counts.requiresContact || 0}</span>
          </button>

          <button onclick="followups.setTab('upcoming')" 
                  class="px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${this.currentTab === 'upcoming' ? 'bg-sage-700 text-white shadow-sm' : 'bg-white text-stone-600 border border-stone-200'}">
            <span>Upcoming</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-white/20">${counts.upcoming || 0}</span>
          </button>

          <button onclick="followups.setTab('overdue')" 
                  class="px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${this.currentTab === 'overdue' ? 'bg-stone-800 text-white shadow-sm' : 'bg-white text-stone-600 border border-stone-200'}">
            <span>Overdue</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-white/20">${counts.overdue || 0}</span>
          </button>

          <button onclick="followups.setTab('completed')" 
                  class="px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${this.currentTab === 'completed' ? 'bg-emerald-700 text-white shadow-sm' : 'bg-white text-stone-600 border border-stone-200'}">
            <span>Completed</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] bg-white/20">${counts.completed || 0}</span>
          </button>

          <button onclick="followups.setTab('templates')" 
                  class="px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${this.currentTab === 'templates' ? 'bg-stone-700 text-white shadow-sm' : 'bg-white text-stone-600 border border-stone-200'}">
            <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
            <span>Message Templates</span>
          </button>

          <button onclick="followups.setTab('logs')" 
                  class="px-4 py-2.5 rounded-xl transition-all flex items-center space-x-2 ${this.currentTab === 'logs' ? 'bg-stone-700 text-white shadow-sm' : 'bg-white text-stone-600 border border-stone-200'}">
            <i data-lucide="list" class="w-3.5 h-3.5"></i>
            <span>Delivery & Audit Logs</span>
          </button>
        </div>

        <!-- Tab Content View -->
        <div id="followup-tab-content">
          ${this.renderTabContent()}
        </div>

      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  renderTabContent() {
    if (this.currentTab === 'templates') {
      return this.renderTemplatesEditor();
    }
    if (this.currentTab === 'logs') {
      return this.renderNotificationLogs();
    }

    const items = this.data[this.currentTab] || [];

    if (items.length === 0) {
      return `
        <div class="bg-white rounded-3xl p-12 text-center border border-dashed border-stone-300">
          <div class="w-12 h-12 rounded-2xl bg-stone-100 text-stone-500 flex items-center justify-center mx-auto mb-3">
            <i data-lucide="check" class="w-6 h-6"></i>
          </div>
          <h4 class="text-base font-bold text-stone-800">No follow-ups in this queue</h4>
          <p class="text-xs text-stone-500 max-w-sm mx-auto mt-1">
            All clinical check-ups and patient reminders in this view are up to date.
          </p>
        </div>
      `;
    }

    return `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${items.map(fu => this.renderFollowUpCard(fu)).join('')}
      </div>
    `;
  },

  renderFollowUpCard(fu) {
    const isCompleted = fu.status === 'Completed';

    return `
      <div class="bg-white rounded-3xl p-5 border border-stone-200/90 shadow-xs space-y-4">
        
        <!-- Top Status & Patient Header -->
        <div class="flex items-start justify-between">
          <div>
            <div class="flex items-center space-x-2">
              <span class="text-sm font-bold text-stone-900">${fu.patientName}</span>
              <span class="text-[11px] font-mono text-stone-400 font-semibold">${fu.patientId}</span>
            </div>
            <div class="text-xs font-bold text-sage-800 mt-0.5">${fu.category}</div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${
            fu.status === 'Due Today' ? 'bg-amber-100 text-amber-900 border border-amber-300' :
            fu.status === 'Overdue' ? 'bg-rose-100 text-rose-900 border border-rose-300' :
            fu.status === 'Completed' ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' :
            'bg-stone-100 text-stone-800 border border-stone-200'
          }">
            ${fu.status}
          </span>
        </div>

        <!-- Clinical Details -->
        <div class="p-3 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-1.5">
          <div class="flex justify-between text-stone-500">
            <span>Scheduled Follow-Up Date:</span>
            <span class="font-bold text-stone-800">${fu.scheduledDate}</span>
          </div>
          <div class="flex justify-between text-stone-500">
            <span>Procedure Ref:</span>
            <span class="text-stone-700 font-medium">${fu.treatmentReference}</span>
          </div>
          ${fu.notes ? `
            <div class="text-stone-600 italic pt-1 border-t border-stone-200/60 text-[11px]">
              Notes: "${fu.notes}"
            </div>
          ` : ''}
          <div class="flex items-center justify-between pt-1 text-[10px] text-stone-400">
            <span>Approved by: <strong>Dr. K. Rama Lakshmi</strong></span>
            <span>Channel: <strong>${fu.channel}</strong></span>
          </div>
        </div>

        <!-- Quick Actions: Mark Completed, Reschedule, Contact Patient, Add Notes -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          
          <!-- Contact Patient (Trigger Email / WhatsApp / In-app) -->
          <button onclick="followups.openContactModal('${fu.id}')" 
                  class="px-2.5 py-2 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800 transition-colors flex items-center justify-center space-x-1 shadow-xs">
            <i data-lucide="send" class="w-3.5 h-3.5"></i>
            <span>Contact</span>
          </button>

          <!-- Mark Completed -->
          <button onclick="followups.markCompleted('${fu.id}')" 
                  ${isCompleted ? 'disabled' : ''}
                  class="px-2.5 py-2 rounded-xl text-xs font-bold transition-colors flex items-center justify-center space-x-1 ${isCompleted ? 'bg-stone-100 text-stone-400 cursor-not-allowed' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'}">
            <i data-lucide="check" class="w-3.5 h-3.5"></i>
            <span>${isCompleted ? 'Done' : 'Complete'}</span>
          </button>

          <!-- Reschedule -->
          <button onclick="followups.openRescheduleModal('${fu.id}', '${fu.scheduledDate}')" 
                  class="px-2.5 py-2 rounded-xl text-xs font-bold bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors flex items-center justify-center space-x-1">
            <i data-lucide="calendar" class="w-3.5 h-3.5"></i>
            <span>Reschedule</span>
          </button>

          <!-- Add Clinical Notes -->
          <button onclick="followups.openAddNotesModal('${fu.id}', '${fu.notes ? fu.notes.replace(/'/g, "\\'") : ''}')" 
                  class="px-2.5 py-2 rounded-xl text-xs font-bold bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors flex items-center justify-center space-x-1">
            <i data-lucide="file-edit" class="w-3.5 h-3.5"></i>
            <span>Notes</span>
          </button>

        </div>

      </div>
    `;
  },

  // Modal for Scheduling New Follow-Up
  openNewFollowUpModal() {
    const patients = app.patients || [];
    const categories = [
      'Root canal treatment review',
      'Crown and bridge follow-up',
      'Extraction follow-up',
      'Implant follow-up',
      'Post-treatment review',
      'Pending treatment reminders',
      'Missed appointment reminders',
      'Routine dental check-ups',
      'General patient recall'
    ];
    const intervals = this.settings?.intervals || [];

    const modalHtml = `
      <div class="space-y-4 text-xs">
        <div>
          <label class="block font-bold text-stone-600 mb-1">Select Patient:</label>
          <select id="modal-fu-patient" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
            ${patients.map(p => `
              <option value="${p.id}" ${p.id === app.selectedPatientId ? 'selected' : ''}>
                ${p.name} (${p.id}) — ${p.phone}
              </option>
            `).join('')}
          </select>
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Clinical Follow-Up Category:</label>
          <select id="modal-fu-category" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
            ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
          </select>
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Procedure / Condition Reference:</label>
          <input type="text" id="modal-fu-ref" placeholder="e.g. Tooth 16 RCT Obturation review" 
                 class="w-full p-2.5 rounded-xl border border-stone-200">
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-stone-600 mb-1">Interval Pre-set:</label>
            <select id="modal-fu-interval" onchange="followups.onIntervalSelect(this.value)"
                    class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
              ${intervals.map(i => `<option value="${i.days}">${i.label}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block font-bold text-stone-600 mb-1">Specific Scheduled Date:</label>
            <input type="date" id="modal-fu-date" 
                   value="${new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}" 
                   class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-stone-600 mb-1">Dispatch Channel:</label>
            <select id="modal-fu-channel" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
              <option value="WhatsApp" selected>WhatsApp (Direct Link / API)</option>
              <option value="Email">Email (Dentistrama@gmail.com)</option>
              <option value="In-App">In-App Patient Portal Notification</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-stone-600 mb-1">Doctor Authorization:</label>
            <div class="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 font-bold border border-emerald-200 flex items-center space-x-1.5">
              <i data-lucide="shield-check" class="w-4 h-4 text-emerald-600"></i>
              <span>Approved by Doctor</span>
            </div>
          </div>
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Doctor's Clinical Follow-up Notes:</label>
          <textarea id="modal-fu-notes" rows="2" placeholder="Clinical instructions to evaluate during follow-up..."
                    class="w-full p-2.5 rounded-xl border border-stone-200"></textarea>
        </div>
      </div>
    `;

    UI.modal({
      title: 'Schedule Clinical Follow-Up (Doctor Approval)',
      bodyHtml: modalHtml,
      confirmText: 'Schedule & Approve Follow-Up',
      onConfirm: async () => {
        const patientId = document.getElementById('modal-fu-patient').value;
        const category = document.getElementById('modal-fu-category').value;
        const treatmentReference = document.getElementById('modal-fu-ref').value;
        const scheduledDate = document.getElementById('modal-fu-date').value;
        const channel = document.getElementById('modal-fu-channel').value;
        const notes = document.getElementById('modal-fu-notes').value;

        try {
          await API.createFollowUp({
            patientId,
            category,
            treatmentReference: treatmentReference || category,
            scheduledDate,
            channel,
            notes,
            approvedByDoctor: true
          });

          UI.toast('Follow-up scheduled and approved by Dr. K. Rama Lakshmi', 'success');
          await followups.loadData();
          followups.render();
          app.refreshBadges();
        } catch (e) {
          UI.toast('Failed to schedule follow-up', 'error');
        }
      }
    });

    if (window.lucide) lucide.createIcons();
  },

  onIntervalSelect(days) {
    const d = parseInt(days, 10);
    if (!isNaN(d) && d > 0) {
      const target = new Date(Date.now() + d * 24 * 60 * 60 * 1000);
      const dateEl = document.getElementById('modal-fu-date');
      if (dateEl) dateEl.value = target.toISOString().split('T')[0];
    }
  },

  // Modal to Contact Patient (Dispatch with Deduplication and Consent Check)
  openContactModal(fuId) {
    const fu = this.data.all.find(f => f.id === fuId);
    if (!fu) return;

    const patient = app.getPatient(fu.patientId);
    const templates = this.settings?.templates || {};
    
    // Choose template based on category
    let templateText = templates.followup_reminder?.text || '';
    if (fu.category.includes('Pending')) templateText = templates.pending_treatment?.text || '';
    else if (fu.category.includes('Routine') || fu.category.includes('Recall')) templateText = templates.routine_recall?.text || '';

    // Replace placeholders
    const renderedMsg = templateText
      .replace(/\[Patient Name\]/g, fu.patientName)
      .replace(/\[Date\]/g, fu.scheduledDate)
      .replace(/\[Procedure\]/g, fu.treatmentReference)
      .replace(/\[Plan ID\]/g, fu.treatmentReference)
      .replace(/\[Doctor Name\]/g, 'Dr. K. Rama Lakshmi');

    const modalHtml = `
      <div class="space-y-4 text-xs">
        <div class="p-3 bg-stone-50 rounded-2xl border border-stone-200">
          <div class="font-bold text-stone-800">${fu.patientName} (${fu.patientPhone})</div>
          <div class="text-[11px] text-stone-500">Email: ${fu.patientEmail || 'Not on file'}</div>
          <div class="mt-1 flex items-center space-x-2">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${patient?.communicationConsent !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">
              Communication Consent: ${patient?.communicationConsent !== false ? 'Granted' : 'Revoked'}
            </span>
            ${patient?.portalOptOut ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">Opted out of non-essential</span>` : ''}
          </div>
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Select Channel:</label>
          <select id="modal-contact-channel" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
            <option value="WhatsApp" ${fu.channel === 'WhatsApp' ? 'selected' : ''}>WhatsApp Cloud API / Direct Link</option>
            <option value="Email" ${fu.channel === 'Email' ? 'selected' : ''}>Email (Dentistrama@gmail.com Relay)</option>
            <option value="In-App" ${fu.channel === 'In-App' ? 'selected' : ''}>Secure Patient Portal Notification Feed</option>
          </select>
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Message Preview (Editable):</label>
          <textarea id="modal-contact-msg" rows="4" class="w-full p-2.5 rounded-xl border border-stone-200 font-sans leading-relaxed">${renderedMsg}</textarea>
        </div>

        <div class="p-2.5 bg-blue-50 rounded-xl border border-blue-200 text-[11px] text-blue-900 leading-snug">
          <strong>24-Hour Deduplication Safeguard:</strong> If this patient was already sent an identical category reminder within the last 24 hours, the system will automatically suppress duplicates to prevent spam.
        </div>
      </div>
    `;

    UI.modal({
      title: 'Dispatch Clinical Follow-Up Notice',
      bodyHtml: modalHtml,
      confirmText: 'Dispatch Reminder',
      onConfirm: async () => {
        const channel = document.getElementById('modal-contact-channel').value;
        const msg = document.getElementById('modal-contact-msg').value;

        try {
          const res = await API.contactPatient(fuId, {
            channel,
            customMessage: msg
          });

          UI.toast(`Reminder dispatched via ${channel}!`, 'success');
          await followups.loadData();
          followups.render();
          app.refreshBadges();
        } catch (err) {
          console.error('Contact error:', err);
          UI.toast(err.message || 'Dispatch halted by safety guard', 'warning');
        }
      }
    });
  },

  async markCompleted(fuId) {
    try {
      await API.updateFollowUp(fuId, { status: 'Completed' });
      UI.toast('Follow-up marked as completed', 'success');
      await this.loadData();
      this.render();
      app.refreshBadges();
    } catch (e) {
      UI.toast('Failed to update follow-up', 'error');
    }
  },

  openRescheduleModal(fuId, currentDate) {
    const modalHtml = `
      <div class="space-y-3 text-xs">
        <label class="block font-bold text-stone-600">Select New Follow-Up Date:</label>
        <input type="date" id="modal-resched-date" value="${currentDate}" class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
      </div>
    `;

    UI.modal({
      title: 'Reschedule Clinical Follow-Up',
      bodyHtml: modalHtml,
      confirmText: 'Save Rescheduled Date',
      onConfirm: async () => {
        const newDate = document.getElementById('modal-resched-date').value;
        try {
          await API.updateFollowUp(fuId, { scheduledDate: newDate, status: 'Upcoming' });
          UI.toast('Follow-up rescheduled', 'success');
          await followups.loadData();
          followups.render();
        } catch (e) {
          UI.toast('Error rescheduling', 'error');
        }
      }
    });
  },

  openAddNotesModal(fuId, existingNotes) {
    const modalHtml = `
      <div class="space-y-3 text-xs">
        <label class="block font-bold text-stone-600">Doctor Clinical Remarks:</label>
        <textarea id="modal-edit-notes" rows="3" class="w-full p-2.5 rounded-xl border border-stone-200">${existingNotes}</textarea>
      </div>
    `;

    UI.modal({
      title: 'Update Clinical Notes',
      bodyHtml: modalHtml,
      confirmText: 'Save Notes',
      onConfirm: async () => {
        const notes = document.getElementById('modal-edit-notes').value;
        try {
          await API.updateFollowUp(fuId, { notes });
          UI.toast('Notes updated', 'success');
          await followups.loadData();
          followups.render();
        } catch (e) {
          UI.toast('Error saving notes', 'error');
        }
      }
    });
  },

  // Templates Editor
  renderTemplatesEditor() {
    const templates = this.settings?.templates || {};

    return `
      <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-6">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-stone-900">Customizable Message Templates</h3>
            <p class="text-xs text-stone-500">Configure clinic communication copies. Placeholders: [Patient Name], [Date], [Time], [Procedure], [Doctor Name], [Plan ID]</p>
          </div>
          <button onclick="followups.saveTemplates()" 
                  class="px-4 py-2 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800 shadow-xs">
            Save All Templates
          </button>
        </div>

        <div class="space-y-4">
          ${Object.keys(templates).map(key => {
            const t = templates[key];
            return `
              <div class="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-stone-800">${t.title}</span>
                  <span class="px-2 py-0.5 rounded text-[10px] bg-stone-200 text-stone-700 font-semibold">${t.category}</span>
                </div>
                <textarea id="tmpl-${key}" rows="2" class="w-full p-2.5 rounded-xl border border-stone-200 bg-white font-sans">${t.text}</textarea>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  },

  async saveTemplates() {
    const templates = this.settings?.templates || {};
    Object.keys(templates).forEach(key => {
      const el = document.getElementById(`tmpl-${key}`);
      if (el) templates[key].text = el.value;
    });

    try {
      await API.updateSettings({ ...this.settings, templates });
      UI.toast('Message templates saved successfully', 'success');
    } catch (e) {
      UI.toast('Failed to save templates', 'error');
    }
  },

  // Notification Delivery & Failure Audit Logs
  renderNotificationLogs() {
    return `
      <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-4">
        <div>
          <h3 class="text-base font-bold text-stone-900">Notification Delivery & Audit Logs</h3>
          <p class="text-xs text-stone-500">Track delivery status (Scheduled, Sent, Delivered, Failed, Cancelled) and reason logs.</p>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b border-stone-200 text-stone-400 font-bold uppercase tracking-wider bg-stone-50/50">
                <th class="py-2.5 px-3">Log ID</th>
                <th class="py-2.5 px-3">Patient</th>
                <th class="py-2.5 px-3">Channel</th>
                <th class="py-2.5 px-3">Type</th>
                <th class="py-2.5 px-3">Status</th>
                <th class="py-2.5 px-3">Dispatch Details & Failure Reasons</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-stone-100">
              ${this.logs.map(log => `
                <tr class="hover:bg-stone-50/70">
                  <td class="py-3 px-3 font-mono font-bold text-stone-700">${log.id}</td>
                  <td class="py-3 px-3">
                    <div class="font-bold text-stone-800">${log.patientName}</div>
                    <div class="text-[10px] text-stone-400 font-mono">${log.recipient}</div>
                  </td>
                  <td class="py-3 px-3">
                    <span class="px-2 py-0.5 rounded font-bold text-[10px] ${
                      log.channel === 'WhatsApp' ? 'bg-emerald-100 text-emerald-800' :
                      log.channel === 'Email' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                    }">
                      ${log.channel}
                    </span>
                  </td>
                  <td class="py-3 px-3 font-medium text-stone-700">${log.type}</td>
                  <td class="py-3 px-3">
                    <span class="px-2.5 py-1 rounded-full font-bold text-[10px] ${
                      log.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' :
                      log.status === 'Failed' ? 'bg-rose-100 text-rose-800' :
                      log.status === 'Cancelled' ? 'bg-amber-100 text-amber-800' : 'bg-stone-100 text-stone-800'
                    }">
                      ${log.status}
                    </span>
                  </td>
                  <td class="py-3 px-3 text-[11px]">
                    ${log.failureReason ? `
                      <span class="text-rose-700 font-semibold">${log.failureReason}</span>
                    ` : `
                      <span class="text-stone-500">${log.providerResponse || 'Delivered'}</span>
                    `}
                    <div class="text-[10px] text-stone-400 truncate max-w-xs mt-0.5">"${log.content}"</div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  setTab(tab) {
    this.currentTab = tab;
    this.render();
  }
};
