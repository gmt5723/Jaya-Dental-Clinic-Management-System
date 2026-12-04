// Jaya Dental Clinic - Mobile-First Doctor / Admin Management Dashboard
const doctor = {
  authenticated: false,
  doctorProfile: null,
  dashboardData: null,
  appointments: [],
  appointmentDateFilter: '', // '' for All, or YYYY-MM-DD
  appointmentStatusFilter: 'all', // 'all' | 'today' | 'requests' | 'pending' | 'completed'
  patientSearchQuery: '',
  activeProfilePatientId: null,
  activeProfileTab: 'details', // 'details' | 'appointments' | 'treatments' | 'bills' | 'notes'

  render() {
    const authContainer = document.getElementById('doctor-auth-container');
    const workspace = document.getElementById('doctor-workspace');
    const docBottomNav = document.getElementById('doctor-bottom-nav');

    if (!authContainer || !workspace) return;

    if (!this.authenticated) {
      authContainer.classList.remove('hidden');
      workspace.classList.add('hidden');
      if (docBottomNav) docBottomNav.classList.add('hidden');
      this.renderAuthScreen(authContainer);
    } else {
      authContainer.classList.add('hidden');
      workspace.classList.remove('hidden');
      if (docBottomNav && app.currentView === 'doctor') {
        docBottomNav.classList.remove('hidden');
      }
    }
  },

  renderAuthScreen(container) {
    container.innerHTML = `
      <div class="max-w-md mx-auto py-4 sm:py-10 px-1">
        <div class="bg-white rounded-3xl p-6 sm:p-8 border border-maroon-200 shadow-2xl space-y-6">
          <div class="text-center space-y-2">
            <div class="w-16 h-16 rounded-2xl overflow-hidden border-2 border-maroon-700 shadow-md mx-auto">
              <img src="/assets/dr-rama-lakshmi.jpg" alt="Dr. K. Rama Lakshmi" class="w-full h-full object-cover object-top">
            </div>
            <span class="inline-block px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-maroon-100 text-maroon-800">
              Doctor & Staff Console
            </span>
            <h2 class="text-xl sm:text-2xl font-black text-stone-900">Dr. K. Rama Lakshmi</h2>
            <p class="text-xs text-stone-500">
              Sign in with your clinic passcode to manage patients, appointments, dental charts, billing, and follow-ups from your phone or computer.
            </p>
          </div>

          <form onsubmit="doctor.handleLogin(event)" class="space-y-4 text-xs">
            <div>
              <label for="doctor-pin-input" class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                Doctor Security PIN *
              </label>
              <div class="relative">
                <i data-lucide="key-round" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
                <input type="password" id="doctor-pin-input" required autocomplete="current-password"
                       placeholder="Enter clinic passcode"
                       class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-mono">
              </div>
            </div>

            <button type="submit" id="btn-doctor-login"
                    class="w-full py-3.5 rounded-xl text-sm font-bold bg-maroon-800 hover:bg-maroon-900 text-white shadow-lg transition-colors flex items-center justify-center space-x-2">
              <i data-lucide="stethoscope" class="w-4 h-4"></i>
              <span>Sign In to Doctor Dashboard</span>
            </button>
          </form>

          <div class="pt-3 border-t border-stone-100 text-center">
            <button type="button" onclick="app.switchView('portal')"
                    class="text-xs font-bold text-maroon-700 hover:underline">
              ← Return to Patient Website & Booking
            </button>
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons({ root: container });
  },

  async handleLogin(e) {
    e.preventDefault();
    const pinEl = document.getElementById('doctor-pin-input');
    const btn = document.getElementById('btn-doctor-login');
    const pin = pinEl ? pinEl.value.trim() : '';

    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<i data-lucide="loader" class="w-4 h-4 animate-spin"></i><span>Verifying...</span>`;
      if (window.lucide) lucide.createIcons({ root: btn });
    }

    try {
      const res = await API.doctorLogin(pin);
      this.authenticated = true;
      this.doctorProfile = res.doctor;
      UI.toast(`Welcome, ${res.doctor.name}`, 'success');
      this.render();
      await this.refreshAllData();
      app.switchDoctorTab('home');
    } catch (err) {
      UI.toast(err.message || 'Invalid Doctor PIN', 'error');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<i data-lucide="stethoscope" class="w-4 h-4"></i><span>Sign In to Doctor Dashboard</span>`;
        if (window.lucide) lucide.createIcons({ root: btn });
      }
    }
  },

  logout() {
    this.authenticated = false;
    this.doctorProfile = null;
    this.dashboardData = null;
    this.appointments = [];
    this.activeProfilePatientId = null;
    this.render();
    UI.toast('Doctor console locked securely.', 'info');
  },

  async refreshAllData() {
    if (!this.authenticated) return;
    try {
      const [dash, apts] = await Promise.all([
        API.getDoctorDashboard(),
        API.getAppointments()
      ]);
      this.dashboardData = dash;
      this.appointments = apts || [];
      await app.loadPatients();
      app.populateGlobalPatientSelect();
      await followups.loadData();
      await app.refreshBadges();
    } catch (err) {
      console.error('Doctor dashboard refresh error:', err);
      UI.toast('Unable to refresh clinic metrics. Please retry.', 'error');
    }
  },

  // ---------------------------------------------------------------------------
  // MOBILE & DESKTOP DOCTOR HOME SCREEN
  // ---------------------------------------------------------------------------
  async renderHome() {
    const container = document.getElementById('doctor-home-container');
    if (!container) return;

    if (!this.dashboardData) {
      container.innerHTML = `
        <div class="bg-white rounded-3xl p-8 text-center border border-stone-200 shadow-sm">
          <div class="w-8 h-8 border-4 border-maroon-200 border-t-maroon-700 rounded-full animate-spin mx-auto mb-3"></div>
          <p class="text-xs font-semibold text-stone-500">Loading clinic dashboard metrics...</p>
        </div>
      `;
      await this.refreshAllData();
    }

    const d = this.dashboardData || { kpis: {}, todayAppointments: [], newRequests: [], followUpsDue: [] };
    const k = d.kpis || {};

    container.innerHTML = `
      <div class="space-y-5">
        
        <!-- Doctor Greeting Banner -->
        <div class="bg-gradient-to-r from-maroon-900 via-maroon-800 to-maroon-950 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-xl border border-maroon-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center space-x-3.5">
            <img src="/assets/dr-rama-lakshmi.jpg" alt="Dr. K. Rama Lakshmi" class="w-14 h-14 rounded-2xl object-cover object-top border-2 border-rose-300/70 shrink-0">
            <div>
              <span class="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/30">
                Clinic Command Center
              </span>
              <h1 class="text-lg sm:text-2xl font-black tracking-tight mt-1">Dr. K. Rama Lakshmi</h1>
              <p class="text-xs text-rose-100/80">${new Date().toDateString()} • West Mambalam, Chennai</p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="doctor.refreshAllData().then(() => doctor.renderHome())"
                    class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 flex items-center justify-center space-x-1.5">
              <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
              <span>Refresh</span>
            </button>
            <button type="button" onclick="doctor.openMoreSheet()"
                    class="lg:hidden flex-1 px-4 py-2.5 rounded-xl bg-white text-maroon-900 text-xs font-bold shadow-md flex items-center justify-center space-x-1.5">
              <i data-lucide="grid" class="w-3.5 h-3.5"></i>
              <span>More Tools</span>
            </button>
          </div>
        </div>

        <!-- KPI SUMMARY CARDS (2 cols on Phone, 4 cols on Desktop) -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button type="button" onclick="doctor.viewTodaysAppointments()" class="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs text-left hover:border-maroon-400 transition-all">
            <div class="flex items-center justify-between text-[11px] font-bold text-stone-400 uppercase">
              <span>Today's Appts</span>
              <i data-lucide="calendar-check" class="w-4 h-4 text-maroon-700"></i>
            </div>
            <div class="text-2xl font-black text-stone-900 mt-1">${k.todaysAppointmentsCount || 0}</div>
            <div class="text-[11px] text-maroon-700 font-semibold mt-0.5">Tap to view schedule →</div>
          </button>

          <button type="button" onclick="app.switchDoctorTab('patients')" class="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs text-left hover:border-maroon-400 transition-all">
            <div class="flex items-center justify-between text-[11px] font-bold text-stone-400 uppercase">
              <span>Total Patients</span>
              <i data-lucide="users" class="w-4 h-4 text-blue-600"></i>
            </div>
            <div class="text-2xl font-black text-stone-900 mt-1">${k.totalPatientsCount || 0}</div>
            <div class="text-[11px] text-blue-700 font-semibold mt-0.5">Directory & records →</div>
          </button>

          <button type="button" onclick="doctor.appointmentStatusFilter='requests'; app.switchDoctorTab('appointments')" class="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs text-left hover:border-maroon-400 transition-all">
            <div class="flex items-center justify-between text-[11px] font-bold text-stone-400 uppercase">
              <span>New Requests</span>
              <i data-lucide="inbox" class="w-4 h-4 text-amber-600"></i>
            </div>
            <div class="text-2xl font-black text-stone-900 mt-1">${k.newRequestsCount || 0}</div>
            <div class="text-[11px] text-amber-700 font-semibold mt-0.5">Pending: ${k.pendingAppointmentsCount || 0} →</div>
          </button>

          <button type="button" onclick="app.switchDoctorTab('followups')" class="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs text-left hover:border-maroon-400 transition-all">
            <div class="flex items-center justify-between text-[11px] font-bold text-stone-400 uppercase">
              <span>Follow-Ups Due</span>
              <i data-lucide="bell-ring" class="w-4 h-4 text-purple-600"></i>
            </div>
            <div class="text-2xl font-black text-stone-900 mt-1">${k.followUpsDueCount || 0}</div>
            <div class="text-[11px] text-purple-700 font-semibold mt-0.5">Manage recalls →</div>
          </button>

          <button type="button" onclick="app.switchDoctorTab('billing')" class="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs text-left hover:border-emerald-400 transition-all">
            <div class="flex items-center justify-between text-[11px] font-bold text-stone-400 uppercase">
              <span>Today Collected</span>
              <i data-lucide="indian-rupee" class="w-4 h-4 text-emerald-600"></i>
            </div>
            <div class="text-xl sm:text-2xl font-black text-emerald-800 mt-1 font-mono">₹${(k.todayCollections || 0).toLocaleString()}</div>
            <div class="text-[11px] text-stone-500 font-semibold mt-0.5">Total: ₹${(k.totalCollections || 0).toLocaleString()}</div>
          </button>

          <button type="button" onclick="app.switchDoctorTab('billing')" class="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs text-left hover:border-rose-400 transition-all">
            <div class="flex items-center justify-between text-[11px] font-bold text-stone-400 uppercase">
              <span>Outstanding Dues</span>
              <i data-lucide="alert-circle" class="w-4 h-4 text-rose-600"></i>
            </div>
            <div class="text-xl sm:text-2xl font-black text-rose-700 mt-1 font-mono">₹${(k.outstandingPayments || 0).toLocaleString()}</div>
            <div class="text-[11px] text-rose-600 font-semibold mt-0.5">Invoices & collections →</div>
          </button>

          <button type="button" onclick="doctor.appointmentStatusFilter='pending'; app.switchDoctorTab('appointments')" class="col-span-2 bg-white rounded-2xl p-4 border border-stone-200 shadow-xs text-left hover:border-maroon-400 transition-all flex items-center justify-between">
            <div>
              <div class="text-[11px] font-bold text-stone-400 uppercase">Active / Pending Appointments</div>
              <div class="text-xl sm:text-2xl font-black text-stone-900 mt-0.5">${k.pendingAppointmentsCount || 0} Upcoming Visits</div>
            </div>
            <span class="px-3 py-1.5 rounded-xl bg-maroon-50 text-maroon-800 text-xs font-bold border border-maroon-200">
              Manage Queue →
            </span>
          </button>
        </div>

        <!-- 10 MOBILE QUICK ACTIONS GRID -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-4">
          <div>
            <h2 class="text-base sm:text-lg font-black text-stone-900">Quick Clinic Actions</h2>
            <p class="text-xs text-stone-500">One-tap smartphone shortcuts for clinic administration</p>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 text-xs font-bold">
            <button type="button" onclick="app.openNewPatientModal()" class="p-3 rounded-2xl bg-maroon-50 hover:bg-maroon-100 text-maroon-900 border border-maroon-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="user-plus" class="w-5 h-5 text-maroon-700"></i>
              <span>1. Add New Patient</span>
            </button>
            <button type="button" onclick="doctor.focusPatientSearch()" class="p-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="search" class="w-5 h-5 text-blue-600"></i>
              <span>2. Search Patient</span>
            </button>
            <button type="button" onclick="doctor.openBookAppointmentModal()" class="p-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="calendar-plus" class="w-5 h-5 text-rose-600"></i>
              <span>3. Book Appointment</span>
            </button>
            <button type="button" onclick="doctor.viewTodaysAppointments()" class="p-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="calendar-days" class="w-5 h-5 text-maroon-700"></i>
              <span>4. Today's Appts</span>
            </button>
            <button type="button" onclick="app.openNewInvoiceModal()" class="p-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="file-plus" class="w-5 h-5 text-amber-600"></i>
              <span>5. Create Invoice</span>
            </button>
            <button type="button" onclick="app.openRecordPaymentModal()" class="p-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="indian-rupee" class="w-5 h-5 text-emerald-600"></i>
              <span>6. Record Payment</span>
            </button>
            <button type="button" onclick="app.switchDoctorTab('patients')" class="p-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="folder-open" class="w-5 h-5 text-indigo-600"></i>
              <span>7. Patient Records</span>
            </button>
            <button type="button" onclick="app.switchDoctorTab('chart')" class="p-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="activity" class="w-5 h-5 text-cyan-600"></i>
              <span>8. Dental Chart</span>
            </button>
            <button type="button" onclick="treatment.openNewPlanModal()" class="p-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="clipboard-list" class="w-5 h-5 text-purple-600"></i>
              <span>9. Treatment Plan</span>
            </button>
            <button type="button" onclick="app.switchDoctorTab('followups')" class="p-3 rounded-2xl bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 flex flex-col items-center justify-center text-center space-y-1.5 min-h-[76px]">
              <i data-lucide="bell-ring" class="w-5 h-5 text-amber-500"></i>
              <span>10. Follow-Ups</span>
            </button>
          </div>
        </div>

        <!-- TODAY'S SCHEDULE & NEW REQUESTS PREVIEW -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm sm:text-base font-black text-stone-900">Today's Appointments</h3>
              <button onclick="doctor.viewTodaysAppointments()" class="text-xs font-bold text-maroon-700 hover:underline !min-h-0">View All →</button>
            </div>
            ${(d.todayAppointments || []).length === 0 ? `
              <p class="text-xs text-stone-500 py-4 text-center bg-stone-50 rounded-2xl">No appointments scheduled for today.</p>
            ` : `
              <div class="space-y-2.5">
                ${d.todayAppointments.slice(0, 4).map(a => this.renderAppointmentCard(a)).join('')}
              </div>
            `}
          </div>

          <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm sm:text-base font-black text-stone-900">New Appointment Requests</h3>
              <button onclick="doctor.appointmentStatusFilter='requests'; app.switchDoctorTab('appointments')" class="text-xs font-bold text-maroon-700 hover:underline !min-h-0">Manage Requests →</button>
            </div>
            ${(d.newRequests || []).length === 0 ? `
              <p class="text-xs text-stone-500 py-4 text-center bg-stone-50 rounded-2xl">No pending appointment requests.</p>
            ` : `
              <div class="space-y-2.5">
                ${d.newRequests.slice(0, 4).map(a => this.renderAppointmentCard(a)).join('')}
              </div>
            `}
          </div>
        </div>

      </div>
    `;

    if (window.lucide) lucide.createIcons({ root: container });
  },

  focusPatientSearch() {
    app.switchDoctorTab('patients');
    setTimeout(() => {
      document.getElementById('doctor-patient-search')?.focus();
    }, 100);
  },

  viewTodaysAppointments() {
    this.appointmentDateFilter = new Date().toISOString().split('T')[0];
    this.appointmentStatusFilter = 'today';
    app.switchDoctorTab('appointments');
  },

  // ---------------------------------------------------------------------------
  // MOBILE-FIRST PATIENTS DIRECTORY + COMPLETE PATIENT PROFILE VIEW
  // ---------------------------------------------------------------------------
  renderPatientsView() {
    const container = document.getElementById('patients-container');
    if (!container) return;

    if (this.activeProfilePatientId) {
      this.renderPatientProfile(container, this.activeProfilePatientId);
      return;
    }

    const q = (this.patientSearchQuery || '').trim().toLowerCase();
    const filtered = (app.patients || []).filter(p => {
      if (!q) return true;
      return (p.name || '').toLowerCase().includes(q) ||
             (p.phone || '').toLowerCase().includes(q) ||
             (p.id || '').toLowerCase().includes(q);
    });

    container.innerHTML = `
      <div class="space-y-4">
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-lg sm:text-xl font-black text-stone-900">Patients Directory (${filtered.length})</h2>
              <p class="text-xs text-stone-500">Search by name or mobile number and tap a patient to manage full records.</p>
            </div>
            <button type="button" onclick="app.openNewPatientModal()"
                    class="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold bg-maroon-800 text-white hover:bg-maroon-900 shadow-sm flex items-center justify-center space-x-1.5">
              <i data-lucide="user-plus" class="w-4 h-4"></i>
              <span>Add New Patient</span>
            </button>
          </div>

          <!-- Search Bar -->
          <div class="relative">
            <i data-lucide="search" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
            <input type="text" id="doctor-patient-search" value="${this.patientSearchQuery}"
                   oninput="doctor.onPatientSearch(this.value)"
                   placeholder="Search patient by name, mobile number, or ID..."
                   class="w-full pl-10 pr-10 py-3 rounded-xl border border-stone-300 text-sm focus:ring-2 focus:ring-maroon-700 font-medium">
            ${this.patientSearchQuery ? `
              <button type="button" onclick="doctor.onPatientSearch('')" aria-label="Clear search"
                      class="absolute right-2 top-1.5 p-2 text-stone-400 hover:text-stone-700">
                <i data-lucide="x" class="w-4 h-4"></i>
              </button>
            ` : ''}
          </div>
        </div>

        ${filtered.length === 0 ? `
          <div class="bg-white rounded-2xl sm:rounded-3xl p-8 text-center border border-dashed border-stone-300 space-y-3">
            <p class="text-sm font-bold text-stone-700">${(app.patients || []).length === 0 ? 'No patients registered yet.' : 'No patients match your search.'}</p>
            <button type="button" onclick="app.openNewPatientModal()" class="px-4 py-2.5 rounded-xl bg-maroon-800 text-white text-xs font-bold">
              + Register First Patient
            </button>
          </div>
        ` : `
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            ${filtered.map(p => `
              <div class="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs space-y-3 hover:border-maroon-400 transition-all">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <span class="text-[10px] font-mono font-bold text-maroon-800 bg-maroon-50 px-2 py-0.5 rounded">${p.id}</span>
                    <h3 class="text-base font-black text-stone-900 truncate mt-1">${p.name}</h3>
                    <p class="text-xs text-stone-500">${p.age || '—'} yrs • ${p.gender || 'Other'}</p>
                  </div>
                  ${p.outstandingBalance > 0 ? `
                    <span class="px-2 py-1 rounded-lg bg-rose-100 text-rose-800 text-[10px] font-bold shrink-0">Due ₹${p.outstandingBalance.toLocaleString()}</span>
                  ` : `
                    <span class="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0">Settled</span>
                  `}
                </div>

                <div class="p-2.5 bg-stone-50 rounded-xl text-xs space-y-1 border border-stone-100">
                  <div class="flex items-center justify-between">
                    <span class="text-stone-500">Phone:</span>
                    <a href="tel:${p.phone}" class="font-bold text-maroon-800 underline !min-h-0">${p.phone}</a>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-stone-500">Next Visit:</span>
                    <span class="font-medium text-stone-700">${p.nextAppointment || 'None'}</span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-stone-500">Alerts:</span>
                    <span class="font-semibold text-amber-800 truncate max-w-[160px]">${p.medicalAlerts || 'None'}</span>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-2 text-xs font-bold">
                  <button type="button" onclick="doctor.openPatientProfile('${p.id}')"
                          class="px-3 py-2.5 rounded-xl bg-maroon-800 text-white hover:bg-maroon-900 flex items-center justify-center space-x-1">
                    <i data-lucide="user" class="w-3.5 h-3.5"></i>
                    <span>Open Profile</span>
                  </button>
                  <button type="button" onclick="app.selectPatientAndTab('${p.id}', 'chart')"
                          class="px-3 py-2.5 rounded-xl bg-stone-100 text-stone-800 hover:bg-stone-200 flex items-center justify-center space-x-1">
                    <i data-lucide="activity" class="w-3.5 h-3.5 text-maroon-700"></i>
                    <span>Dental Chart</span>
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
    if (window.lucide) lucide.createIcons({ root: container });
  },

  onPatientSearch(val) {
    this.patientSearchQuery = val;
    this.renderPatientsView();
    const input = document.getElementById('doctor-patient-search');
    if (input) {
      input.focus();
      input.setSelectionRange(val.length, val.length);
    }
  },

  async openPatientProfile(patientId, tab = 'details') {
    this.activeProfilePatientId = patientId;
    this.activeProfileTab = tab;
    app.selectedPatientId = patientId;
    app.populateGlobalPatientSelect();
    app.switchDoctorTab('patients');
    await this.renderPatientProfile(document.getElementById('patients-container'), patientId);
  },

  closePatientProfile() {
    this.activeProfilePatientId = null;
    this.renderPatientsView();
  },

  async renderPatientProfile(container, patientId) {
    if (!container) return;
    container.innerHTML = `<div class="bg-white rounded-3xl p-8 text-center text-xs text-stone-500">Loading patient clinical file...</div>`;

    try {
      const [patient, apts, plans, invoices] = await Promise.all([
        API.getPatient(patientId),
        API.getAppointments(patientId),
        API.getTreatmentPlans(patientId),
        API.getInvoices(patientId)
      ]);

      const outstanding = invoices.reduce((s, i) => s + (parseFloat(i.balance) || 0), 0);
      const notes = patient.clinicalNotesList || [];

      container.innerHTML = `
        <div class="space-y-4">
          <!-- Profile Top Header -->
          <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="flex items-center space-x-3">
                <button type="button" onclick="doctor.closePatientProfile()" class="p-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700">
                  <i data-lucide="arrow-left" class="w-4 h-4"></i>
                </button>
                <div>
                  <span class="text-[10px] font-mono font-bold text-maroon-800 bg-maroon-50 px-2 py-0.5 rounded">${patient.id}</span>
                  <h2 class="text-lg sm:text-xl font-black text-stone-900 mt-0.5">${patient.name}</h2>
                  <p class="text-xs text-stone-500">${patient.phone} • ${patient.age || '—'} yrs • ${patient.gender || 'Other'}</p>
                </div>
              </div>

              <div class="flex flex-wrap gap-2 text-xs font-bold">
                <a href="tel:${patient.phone}" class="px-3 py-2 rounded-xl bg-emerald-600 text-white flex items-center space-x-1">
                  <i data-lucide="phone-call" class="w-3.5 h-3.5"></i>
                  <span>Call</span>
                </a>
                <button type="button" onclick="doctor.openEditPatientModal('${patient.id}')" class="px-3 py-2 rounded-xl bg-stone-100 text-stone-800 flex items-center space-x-1">
                  <i data-lucide="edit" class="w-3.5 h-3.5"></i>
                  <span>Edit Info</span>
                </button>
                <button type="button" onclick="app.selectPatientAndTab('${patient.id}', 'chart')" class="px-3 py-2 rounded-xl bg-maroon-800 text-white flex items-center space-x-1">
                  <i data-lucide="activity" class="w-3.5 h-3.5"></i>
                  <span>Dental Chart</span>
                </button>
                <button type="button" onclick="app.selectPatientAndTab('${patient.id}', 'treatment'); treatment.openNewPlanModal({patientId:'${patient.id}'})" class="px-3 py-2 rounded-xl bg-sage-700 text-white flex items-center space-x-1">
                  <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                  <span>Treatment Plan</span>
                </button>
              </div>
            </div>

            <!-- Profile Sub-Tabs -->
            <div class="flex items-center space-x-1.5 mobile-scroll-x pt-2 border-t border-stone-100 text-xs font-bold">
              ${[
                ['details', 'Details'],
                ['appointments', `Appointments (${apts.length})`],
                ['treatments', `Treatments (${plans.length})`],
                ['bills', `Bills (₹${outstanding.toLocaleString()})`],
                ['notes', `Clinical Notes (${notes.length})`]
              ].map(([id, label]) => `
                <button type="button" onclick="doctor.openPatientProfile('${patient.id}', '${id}')"
                        class="whitespace-nowrap px-3.5 py-2 rounded-xl ${this.activeProfileTab === id ? 'bg-maroon-700 text-white' : 'bg-stone-100 text-stone-700'}">
                  ${label}
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Profile Sub-Content -->
          <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm text-xs space-y-4">
            ${this.activeProfileTab === 'details' ? `
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <span class="text-stone-400 font-bold uppercase text-[10px] block">Mobile & Email</span>
                  <div class="font-bold text-stone-900 mt-1">${patient.phone}</div>
                  <div class="text-stone-600">${patient.email || 'No email recorded'}</div>
                </div>
                <div class="p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <span class="text-stone-400 font-bold uppercase text-[10px] block">Blood Group & Address</span>
                  <div class="font-bold text-stone-900 mt-1">Blood Group: ${patient.bloodGroup || 'Not recorded'}</div>
                  <div class="text-stone-600">${patient.address || 'No address recorded'}</div>
                </div>
                <div class="p-3 bg-amber-50 rounded-xl border border-amber-200 sm:col-span-2">
                  <span class="text-amber-800 font-bold uppercase text-[10px] block">Medical History & Allergy Alerts</span>
                  <div class="font-bold text-stone-900 mt-1">${patient.medicalAlerts || 'None recorded'}</div>
                </div>
              </div>
            ` : this.activeProfileTab === 'appointments' ? `
              <div class="space-y-3">
                <div class="flex justify-between items-center">
                  <h4 class="font-bold text-sm text-stone-900">Appointment History</h4>
                  <button onclick="doctor.openBookAppointmentModal('${patient.id}')" class="px-3 py-2 rounded-xl bg-maroon-800 text-white font-bold">+ Book Visit</button>
                </div>
                ${apts.length === 0 ? '<p class="text-stone-500">No appointments recorded.</p>' : apts.map(a => this.renderAppointmentCard(a)).join('')}
              </div>
            ` : this.activeProfileTab === 'treatments' ? `
              <div class="space-y-3">
                <div class="flex justify-between items-center">
                  <h4 class="font-bold text-sm text-stone-900">Treatment Plans & Estimates</h4>
                  <button onclick="app.selectPatientAndTab('${patient.id}', 'treatment'); treatment.openNewPlanModal({patientId:'${patient.id}'})" class="px-3 py-2 rounded-xl bg-sage-700 text-white font-bold">+ New Plan</button>
                </div>
                ${plans.length === 0 ? '<p class="text-stone-500">No treatment plans yet.</p>' : plans.map(pl => `
                  <div class="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-1.5">
                    <div class="flex justify-between font-bold">
                      <span class="text-maroon-900">${pl.id}</span>
                      <span>₹${(pl.finalEstimatedAmount || 0).toLocaleString()} • ${pl.status}</span>
                    </div>
                    <div class="text-stone-600">${(pl.procedures || []).map(pr => pr.recommendedProcedure).join(', ')}</div>
                  </div>
                `).join('')}
              </div>
            ` : this.activeProfileTab === 'bills' ? `
              <div class="space-y-3">
                <div class="flex justify-between items-center">
                  <h4 class="font-bold text-sm text-stone-900">Bills & Outstanding Balance: ₹${outstanding.toLocaleString()}</h4>
                  <button onclick="app.openNewInvoiceModal('${patient.id}')" class="px-3 py-2 rounded-xl bg-maroon-800 text-white font-bold">+ Create Invoice</button>
                </div>
                ${invoices.length === 0 ? '<p class="text-stone-500">No invoices issued for this patient.</p>' : invoices.map(inv => `
                  <div class="p-3.5 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                    <div class="flex justify-between font-bold">
                      <span>${inv.invoiceNumber} (${inv.issueDate})</span>
                      <span class="${inv.balance > 0 ? 'text-rose-700' : 'text-emerald-700'}">${inv.status} • Bal ₹${inv.balance.toLocaleString()}</span>
                    </div>
                    <div class="flex gap-2">
                      <button onclick="app.downloadInvoice('${inv.id}')" class="px-3 py-1.5 rounded-lg bg-white border border-stone-300 font-bold">Download PDF</button>
                      ${inv.balance > 0 ? `<button onclick="app.openRecordPaymentModal('${inv.id}', ${inv.balance})" class="px-3 py-1.5 rounded-lg bg-sage-700 text-white font-bold">Record Payment</button>` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div class="space-y-4">
                <form onsubmit="doctor.handleAddPatientNote(event, '${patient.id}')" class="space-y-2.5 bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
                  <label class="block font-bold text-stone-700">Add Clinical Note (Doctor Only)</label>
                  <select id="profile-note-cat" class="w-full p-2.5 rounded-xl border border-stone-300 bg-white font-semibold">
                    <option value="Clinical Observation">Clinical Observation</option>
                    <option value="Procedure Note">Procedure Note</option>
                    <option value="Prescription / Post-Op">Prescription / Post-Op</option>
                  </select>
                  <textarea id="profile-note-text" rows="2" required placeholder="Enter clinical findings or prescription..." class="w-full p-2.5 rounded-xl border border-stone-300 bg-white"></textarea>
                  <button type="submit" class="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-maroon-800 text-white font-bold">Save Clinical Note</button>
                </form>
                <div class="space-y-2">
                  ${notes.length === 0 ? '<p class="text-stone-400 italic">No clinical notes added yet.</p>' : notes.map(n => `
                    <div class="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-1">
                      <div class="flex justify-between text-[10px] text-stone-400 font-bold">
                        <span class="text-maroon-800">${n.category}</span>
                        <span>${new Date(n.date).toLocaleString()}</span>
                      </div>
                      <p class="text-stone-800 font-medium">${n.note}</p>
                    </div>
                  `).join('')}
                </div>
              </div>
            `}
          </div>
        </div>
      `;
      if (window.lucide) lucide.createIcons({ root: container });
    } catch (err) {
      container.innerHTML = `<div class="bg-white rounded-3xl p-8 text-center text-xs text-rose-700">Failed to load patient profile.</div>`;
    }
  },

  async handleAddPatientNote(e, patientId) {
    e.preventDefault();
    const category = document.getElementById('profile-note-cat').value;
    const note = document.getElementById('profile-note-text').value.trim();
    if (!note) return;

    try {
      await API.addPatientNote(patientId, { category, note });
      UI.toast('Clinical note saved to patient record', 'success');
      await this.renderPatientProfile(document.getElementById('patients-container'), patientId);
    } catch (err) {
      UI.toast(err.message || 'Could not save note', 'error');
    }
  },

  async openEditPatientModal(patientId) {
    const patient = await API.getPatient(patientId);
    const modalHtml = `
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-stone-700 mb-1">Full Name</label>
          <input type="text" id="edit-pat-name" value="${patient.name || ''}" class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label class="block font-bold text-stone-700 mb-1">Mobile Phone</label>
            <input type="tel" id="edit-pat-phone" value="${patient.phone || ''}" class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Email</label>
            <input type="email" id="edit-pat-email" value="${patient.email || ''}" class="w-full p-2.5 rounded-xl border border-stone-300">
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block font-bold text-stone-700 mb-1">Age</label>
            <input type="number" id="edit-pat-age" value="${patient.age || 0}" class="w-full p-2.5 rounded-xl border border-stone-300">
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Blood Group</label>
            <input type="text" id="edit-pat-blood" value="${patient.bloodGroup || ''}" class="w-full p-2.5 rounded-xl border border-stone-300">
          </div>
        </div>
        <div>
          <label class="block font-bold text-stone-700 mb-1">Address</label>
          <input type="text" id="edit-pat-addr" value="${patient.address || ''}" class="w-full p-2.5 rounded-xl border border-stone-300">
        </div>
        <div>
          <label class="block font-bold text-stone-700 mb-1">Medical Alerts / Allergies</label>
          <input type="text" id="edit-pat-alerts" value="${patient.medicalAlerts || ''}" class="w-full p-2.5 rounded-xl border border-stone-300">
        </div>
      </div>
    `;

    UI.modal({
      title: `Update Patient Details — ${patient.name}`,
      bodyHtml: modalHtml,
      confirmText: 'Save Patient Info',
      onConfirm: async () => {
        try {
          await API.updatePatient(patientId, {
            name: document.getElementById('edit-pat-name').value.trim(),
            phone: document.getElementById('edit-pat-phone').value.trim(),
            email: document.getElementById('edit-pat-email').value.trim(),
            age: parseInt(document.getElementById('edit-pat-age').value, 10) || 0,
            bloodGroup: document.getElementById('edit-pat-blood').value.trim(),
            address: document.getElementById('edit-pat-addr').value.trim(),
            medicalAlerts: document.getElementById('edit-pat-alerts').value.trim()
          });
          UI.toast('Patient details updated', 'success');
          await app.loadPatients();
          app.populateGlobalPatientSelect();
          await doctor.renderPatientProfile(document.getElementById('patients-container'), patientId);
        } catch (err) {
          UI.toast('Failed to update patient info', 'error');
        }
      }
    });
  },

  // ---------------------------------------------------------------------------
  // MOBILE APPOINTMENT MANAGEMENT
  // ---------------------------------------------------------------------------
  async renderAppointments() {
    const container = document.getElementById('doctor-appointments-container');
    if (!container) return;

    try {
      this.appointments = await API.getAppointments();
    } catch (err) {
      UI.toast('Failed to load appointments', 'error');
    }

    const todayStr = new Date().toISOString().split('T')[0];
    let list = [...this.appointments];

    if (this.appointmentDateFilter) {
      list = list.filter(a => a.date === this.appointmentDateFilter);
    }

    if (this.appointmentStatusFilter === 'today') {
      list = list.filter(a => a.date === todayStr);
    } else if (this.appointmentStatusFilter === 'requests') {
      list = list.filter(a => ['Scheduled', 'Pending', 'Reschedule-Requested', 'Cancel-Requested'].includes(a.status));
    } else if (this.appointmentStatusFilter === 'pending') {
      list = list.filter(a => !['Completed', 'Cancelled', 'Rejected', 'Absent'].includes(a.status));
    } else if (this.appointmentStatusFilter === 'completed') {
      list = list.filter(a => a.status === 'Completed');
    }

    container.innerHTML = `
      <div class="space-y-4">
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-lg sm:text-xl font-black text-stone-900">Appointment Schedule & Requests</h2>
              <p class="text-xs text-stone-500">Approve/reject booking requests, reschedule visits, mark completed or absent, and contact patients.</p>
            </div>
            <button type="button" onclick="doctor.openBookAppointmentModal()"
                    class="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold bg-maroon-800 text-white hover:bg-maroon-900 shadow-sm flex items-center justify-center space-x-1.5">
              <i data-lucide="calendar-plus" class="w-4 h-4"></i>
              <span>+ Book Appointment</span>
            </button>
          </div>

          <!-- Filter Row: Date Picker & Quick Filter Tabs -->
          <div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div class="flex items-center space-x-1.5 mobile-scroll-x text-xs font-bold">
              ${[
                ['all', 'All'],
                ['today', 'Today'],
                ['requests', 'Requests'],
                ['pending', 'Confirmed/Pending'],
                ['completed', 'Completed']
              ].map(([key, label]) => `
                <button type="button" onclick="doctor.setAppointmentFilter('${key}')"
                        class="whitespace-nowrap px-3.5 py-2 rounded-xl ${this.appointmentStatusFilter === key ? 'bg-maroon-700 text-white' : 'bg-stone-100 text-stone-700'}">
                  ${label}
                </button>
              `).join('')}
            </div>

            <div class="flex items-center space-x-2 text-xs">
              <label for="doc-apt-date-filter" class="font-bold text-stone-500 shrink-0">Date:</label>
              <input type="date" id="doc-apt-date-filter" value="${this.appointmentDateFilter}"
                     onchange="doctor.setAppointmentDateFilter(this.value)"
                     class="p-2 rounded-xl border border-stone-300 font-semibold bg-white flex-1">
              ${this.appointmentDateFilter ? `
                <button type="button" onclick="doctor.setAppointmentDateFilter('')" class="px-2.5 py-2 rounded-xl bg-stone-100 text-stone-700 font-bold">Clear</button>
              ` : ''}
            </div>
          </div>
        </div>

        ${list.length === 0 ? `
          <div class="bg-white rounded-2xl sm:rounded-3xl p-8 text-center border border-dashed border-stone-300">
            <p class="text-xs text-stone-500 font-medium">No appointments found for this filter.</p>
          </div>
        ` : `
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            ${list.map(a => this.renderAppointmentCard(a)).join('')}
          </div>
        `}
      </div>
    `;
    if (window.lucide) lucide.createIcons({ root: container });
  },

  setAppointmentFilter(statusFilter) {
    this.appointmentStatusFilter = statusFilter;
    if (statusFilter === 'today') {
      this.appointmentDateFilter = new Date().toISOString().split('T')[0];
    } else if (statusFilter === 'all') {
      this.appointmentDateFilter = '';
    }
    this.renderAppointments();
  },

  setAppointmentDateFilter(dateVal) {
    this.appointmentDateFilter = dateVal;
    if (dateVal && this.appointmentStatusFilter === 'today') {
      this.appointmentStatusFilter = 'all';
    }
    this.renderAppointments();
  },

  renderAppointmentCard(a) {
    const badgeClass =
      a.status === 'Confirmed' ? 'bg-emerald-100 text-emerald-800' :
      a.status === 'Completed' ? 'bg-teal-100 text-teal-800' :
      a.status === 'Rejected' || a.status === 'Cancelled' ? 'bg-rose-100 text-rose-800' :
      a.status === 'Absent' ? 'bg-stone-200 text-stone-700' :
      'bg-amber-100 text-amber-800';

    const phone = a.patientPhone || (app.getPatient(a.patientId)?.phone) || '';

    return `
      <div class="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs space-y-3 text-xs">
        <div class="flex items-start justify-between gap-2">
          <div>
            <div class="font-black text-sm text-stone-900">${a.patientName || 'Patient'}</div>
            <div class="text-[11px] font-bold text-maroon-800 mt-0.5">${a.date} • ${a.time}</div>
            <div class="text-[11px] text-stone-500 mt-0.5">${a.reason || 'Clinical Visit'}</div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${badgeClass}">
            ${a.status}
          </span>
        </div>

        ${phone ? `
          <div class="flex items-center justify-between bg-stone-50 p-2.5 rounded-xl border border-stone-100">
            <span class="text-stone-600 font-mono">${phone}</span>
            <div class="flex items-center space-x-2">
              <a href="tel:${phone}" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold !min-h-0 flex items-center space-x-1">
                <i data-lucide="phone-call" class="w-3 h-3"></i>
                <span>Call</span>
              </a>
              <a href="https://wa.me/${phone.replace(/\D/g, '')}" target="_blank" rel="noopener noreferrer"
                 class="px-2.5 py-1.5 rounded-lg bg-white border border-stone-300 text-stone-800 font-bold !min-h-0">
                WhatsApp
              </a>
            </div>
          </div>
        ` : ''}

        <!-- Doctor Appointment Actions -->
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1 font-bold">
          ${!['Confirmed', 'Completed'].includes(a.status) ? `
            <button type="button" onclick="doctor.updateAppointmentStatus('${a.id}', 'Confirmed')"
                    class="px-2.5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700">
              ✓ Approve
            </button>
          ` : ''}
          ${!['Rejected', 'Cancelled', 'Completed'].includes(a.status) ? `
            <button type="button" onclick="doctor.updateAppointmentStatus('${a.id}', 'Rejected')"
                    class="px-2.5 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100">
              ✕ Reject
            </button>
          ` : ''}
          ${a.status !== 'Completed' ? `
            <button type="button" onclick="doctor.updateAppointmentStatus('${a.id}', 'Completed')"
                    class="px-2.5 py-2 rounded-xl bg-sage-700 text-white hover:bg-sage-800">
              ✓ Complete
            </button>
          ` : ''}
          <button type="button" onclick="doctor.openRescheduleModal('${a.id}', '${a.date}', '${a.time}')"
                  class="px-2.5 py-2 rounded-xl bg-stone-100 text-stone-700 hover:bg-stone-200">
            Reschedule
          </button>
          ${a.status !== 'Absent' && a.status !== 'Completed' ? `
            <button type="button" onclick="doctor.updateAppointmentStatus('${a.id}', 'Absent')"
                    class="px-2.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
              Mark Absent
            </button>
          ` : ''}
        </div>
      </div>
    `;
  },

  async updateAppointmentStatus(aptId, status) {
    try {
      await API.updateAppointment(aptId, { status });
      UI.toast(`Appointment marked as ${status}`, 'success');
      await this.refreshAllData();
      if (app.currentDoctorTab === 'home') this.renderHome();
      else if (app.currentDoctorTab === 'appointments') this.renderAppointments();
    } catch (err) {
      UI.toast('Failed to update appointment', 'error');
    }
  },

  openRescheduleModal(aptId, currentDate, currentTime) {
    const modalHtml = `
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-stone-700 mb-1">New Date *</label>
          <input type="date" id="doc-resched-date" value="${currentDate || ''}" class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
        </div>
        <div>
          <label class="block font-bold text-stone-700 mb-1">New Time Slot *</label>
          <select id="doc-resched-time" class="w-full p-2.5 rounded-xl border border-stone-300 bg-white font-semibold">
            ${['09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','05:00 PM','05:30 PM','06:00 PM','06:30 PM','07:00 PM','07:30 PM'].map(t => `
              <option value="${t}" ${t === currentTime ? 'selected' : ''}>${t}</option>
            `).join('')}
          </select>
        </div>
      </div>
    `;

    UI.modal({
      title: 'Reschedule Patient Appointment',
      bodyHtml: modalHtml,
      confirmText: 'Save New Slot',
      onConfirm: async () => {
        const date = document.getElementById('doc-resched-date').value;
        const time = document.getElementById('doc-resched-time').value;
        try {
          await API.updateAppointment(aptId, { date, time, status: 'Confirmed' });
          UI.toast(`Appointment rescheduled to ${date} at ${time}`, 'success');
          await doctor.refreshAllData();
          doctor.renderAppointments();
        } catch (err) {
          UI.toast('Could not reschedule appointment', 'error');
        }
      }
    });
  },

  openBookAppointmentModal(prefillPatientId = '') {
    const patients = app.patients || [];
    if (patients.length === 0) {
      UI.toast('Register a patient first before booking', 'warning');
      app.openNewPatientModal();
      return;
    }

    const modalHtml = `
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-stone-700 mb-1">Select Patient *</label>
          <select id="doc-book-patient" class="w-full p-2.5 rounded-xl border border-stone-300 bg-white font-semibold">
            ${patients.map(p => `
              <option value="${p.id}" ${(prefillPatientId || app.selectedPatientId) === p.id ? 'selected' : ''}>
                ${p.name} (${p.phone})
              </option>
            `).join('')}
          </select>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label class="block font-bold text-stone-700 mb-1">Appointment Date *</label>
            <input type="date" id="doc-book-date" value="${new Date().toISOString().split('T')[0]}" class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Time Slot *</label>
            <select id="doc-book-time" class="w-full p-2.5 rounded-xl border border-stone-300 bg-white font-semibold">
              <option value="10:00 AM">10:00 AM</option>
              <option value="11:30 AM">11:30 AM</option>
              <option value="05:00 PM">05:00 PM</option>
              <option value="06:30 PM">06:30 PM</option>
              <option value="07:30 PM">07:30 PM</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block font-bold text-stone-700 mb-1">Treatment / Reason</label>
          <input type="text" id="doc-book-reason" value="Clinical Consultation & Dental Exam" class="w-full p-2.5 rounded-xl border border-stone-300">
        </div>
      </div>
    `;

    UI.modal({
      title: 'Book Clinic Appointment (Doctor)',
      bodyHtml: modalHtml,
      confirmText: 'Confirm Booking',
      onConfirm: async () => {
        const patientId = document.getElementById('doc-book-patient').value;
        const date = document.getElementById('doc-book-date').value;
        const time = document.getElementById('doc-book-time').value;
        const reason = document.getElementById('doc-book-reason').value.trim();

        try {
          await API.createAppointment({ patientId, date, time, reason });
          UI.toast('Appointment confirmed and added to patient portal', 'success');
          await doctor.refreshAllData();
          doctor.renderAppointments();
        } catch (err) {
          UI.toast('Error creating appointment', 'error');
        }
      }
    });
  },

  // ---------------------------------------------------------------------------
  // DOCTOR "MORE" SHEET (Mobile Bottom Nav More Tab)
  // ---------------------------------------------------------------------------
  openMoreSheet() {
    const bodyHtml = `
      <div class="grid grid-cols-2 gap-3 text-xs font-bold">
        <button type="button" onclick="app.switchDoctorTab('chart'); document.querySelector('.close-modal')?.click();"
                class="p-4 rounded-2xl bg-stone-50 hover:bg-maroon-50 border border-stone-200 flex flex-col items-center space-y-2 text-stone-800">
          <i data-lucide="activity" class="w-6 h-6 text-maroon-700"></i>
          <span>Dental Charts</span>
        </button>
        <button type="button" onclick="app.switchDoctorTab('treatment'); document.querySelector('.close-modal')?.click();"
                class="p-4 rounded-2xl bg-stone-50 hover:bg-maroon-50 border border-stone-200 flex flex-col items-center space-y-2 text-stone-800">
          <i data-lucide="file-text" class="w-6 h-6 text-purple-600"></i>
          <span>Treatment Plans</span>
        </button>
        <button type="button" onclick="app.switchDoctorTab('billing'); document.querySelector('.close-modal')?.click();"
                class="p-4 rounded-2xl bg-stone-50 hover:bg-maroon-50 border border-stone-200 flex flex-col items-center space-y-2 text-stone-800">
          <i data-lucide="receipt" class="w-6 h-6 text-emerald-600"></i>
          <span>Invoices & Billing</span>
        </button>
        <button type="button" onclick="app.switchDoctorTab('reports'); document.querySelector('.close-modal')?.click();"
                class="p-4 rounded-2xl bg-stone-50 hover:bg-maroon-50 border border-stone-200 flex flex-col items-center space-y-2 text-stone-800">
          <i data-lucide="bar-chart-3" class="w-6 h-6 text-cyan-600"></i>
          <span>Reports</span>
        </button>
        <button type="button" onclick="app.switchDoctorTab('followups'); document.querySelector('.close-modal')?.click();"
                class="p-4 rounded-2xl bg-stone-50 hover:bg-maroon-50 border border-stone-200 flex flex-col items-center space-y-2 text-stone-800">
          <i data-lucide="bell-ring" class="w-6 h-6 text-amber-500"></i>
          <span>Follow-ups</span>
        </button>
        <button type="button" onclick="app.switchDoctorTab('settings'); document.querySelector('.close-modal')?.click();"
                class="p-4 rounded-2xl bg-stone-50 hover:bg-maroon-50 border border-stone-200 flex flex-col items-center space-y-2 text-stone-800">
          <i data-lucide="settings" class="w-6 h-6 text-stone-600"></i>
          <span>Settings</span>
        </button>
      </div>
    `;

    UI.modal({
      title: 'More Clinic Management Tools',
      bodyHtml,
      confirmText: '',
      cancelText: 'Close'
    });
  },

  // ---------------------------------------------------------------------------
  // CLINIC REPORTS VIEW
  // ---------------------------------------------------------------------------
  async renderReports() {
    const container = document.getElementById('doctor-reports-container');
    if (!container) return;

    await this.refreshAllData();
    const d = this.dashboardData || { kpis: {}, paymentByMethod: {} };
    const k = d.kpis || {};
    const methods = d.paymentByMethod || {};

    container.innerHTML = `
      <div class="space-y-4">
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm">
          <h2 class="text-lg sm:text-xl font-black text-stone-900">Clinic Financial & Clinical Reports</h2>
          <p class="text-xs text-stone-500">Live overview of collections, outstanding receivables, treatment plans, and clinic load.</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-xs">
          <div class="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs">
            <span class="text-stone-400 font-bold uppercase text-[10px]">Total Collected Revenue</span>
            <div class="text-2xl font-black font-mono text-emerald-800 mt-1">₹${(k.totalCollections || 0).toLocaleString()}</div>
          </div>
          <div class="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs">
            <span class="text-stone-400 font-bold uppercase text-[10px]">Outstanding Invoice Dues</span>
            <div class="text-2xl font-black font-mono text-rose-700 mt-1">₹${(k.outstandingPayments || 0).toLocaleString()}</div>
          </div>
          <div class="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs">
            <span class="text-stone-400 font-bold uppercase text-[10px]">Issued Invoices</span>
            <div class="text-2xl font-black text-stone-900 mt-1">${k.totalInvoices || 0}</div>
          </div>
          <div class="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs">
            <span class="text-stone-400 font-bold uppercase text-[10px]">Treatment Plans Created</span>
            <div class="text-2xl font-black text-stone-900 mt-1">${k.totalTreatmentPlans || 0}</div>
          </div>
        </div>

        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-3 text-xs">
          <h3 class="text-sm font-black text-stone-900">Collections by Payment Mode</h3>
          ${Object.keys(methods).length === 0 ? '<p class="text-stone-400">No recorded payment settlements yet.</p>' : `
            <div class="space-y-2">
              ${Object.entries(methods).map(([method, amt]) => `
                <div class="flex items-center justify-between p-3 bg-stone-50 rounded-xl border border-stone-200">
                  <span class="font-bold text-stone-800">${method}</span>
                  <span class="font-mono font-black text-emerald-800">₹${amt.toLocaleString()}</span>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  },

  // ---------------------------------------------------------------------------
  // CLINIC SETTINGS VIEW
  // ---------------------------------------------------------------------------
  async renderSettings() {
    const container = document.getElementById('doctor-settings-container');
    if (!container) return;

    const settings = await API.getSettings();
    const clinic = settings.clinic || {};

    container.innerHTML = `
      <div class="max-w-2xl space-y-4">
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-5">
          <div>
            <h2 class="text-lg sm:text-xl font-black text-stone-900">Clinic & Security Settings</h2>
            <p class="text-xs text-stone-500">Manage Jaya Dental Clinic details, Doctor PIN, and payment gateway configuration.</p>
          </div>

          <form onsubmit="doctor.saveSettings(event)" class="space-y-4 text-xs">
            <div>
              <label class="block font-bold text-stone-700 mb-1">Clinic Helpline Phone</label>
              <input type="text" id="set-phone" value="${clinic.phone || '9884065060'}" class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
            </div>
            <div>
              <label class="block font-bold text-stone-700 mb-1">Clinic Address</label>
              <textarea id="set-address" rows="2" class="w-full p-2.5 rounded-xl border border-stone-300">${clinic.address || ''}</textarea>
            </div>
            <div>
              <label class="block font-bold text-stone-700 mb-1">Working Hours</label>
              <input type="text" id="set-hours" value="${clinic.workingHours || ''}" class="w-full p-2.5 rounded-xl border border-stone-300">
            </div>
            <div>
              <label class="block font-bold text-stone-700 mb-1">Clinic Notification Email (Registrations & Bookings)</label>
              <input type="email" id="set-clinic-email" value="${clinic.email || 'Dentistrama@gmail.com'}" class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
            </div>
            <div>
              <label class="block font-bold text-stone-700 mb-1">Google Pay / Clinic UPI ID</label>
              <input type="text" id="set-upi-vpa" value="${settings.providers?.upi?.vpa || 'dentistrama-1@okicici'}" class="w-full p-2.5 rounded-xl border border-stone-300 font-mono font-bold text-maroon-900">
            </div>
            <div>
              <label class="block font-bold text-stone-700 mb-1">Update Doctor Console Passcode (leave blank to keep current)</label>
              <input type="password" id="set-doctor-pin" placeholder="New 6-digit PIN" class="w-full p-2.5 rounded-xl border border-stone-300 font-mono">
            </div>

            <div class="p-3.5 bg-maroon-50 rounded-2xl border border-maroon-200 text-[11px] text-maroon-900 space-y-2">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <span><strong>Email & Issue Alerts Status:</strong> ${settings.smtpStatus?.configured ? '<span class="text-emerald-700 font-bold">● Live SMTP Connected</span>' : '<span class="text-amber-700 font-bold">● Pending Gmail App Password (SMTP_PASS) in Netlify</span>'}</span>
                <div class="flex items-center gap-1.5">
                  <button type="button" onclick="doctor.sendTestEmail()" class="!min-h-0 px-3 py-1.5 rounded-lg bg-white border border-maroon-300 text-maroon-900 font-bold hover:bg-rose-50">
                    Send Test Email
                  </button>
                  <button type="button" onclick="doctor.openReportIssueModal()" class="!min-h-0 px-3 py-1.5 rounded-lg bg-rose-700 text-white font-bold hover:bg-rose-800">
                    Report Issue
                  </button>
                </div>
              </div>
              <div class="text-stone-600">Auto-mails <strong>${settings.smtpStatus?.recipientEmail || 'Dentistrama@gmail.com'}</strong> on Patient Registration, Appointment Booking, and any App / Server Issue.</div>
              <div><strong>Active Google Pay UPI:</strong> <span class="font-mono">${settings.providers?.upi?.vpa || 'dentistrama-1@okicici'}</span></div>
              <div><strong>Razorpay Gateway:</strong> <span class="font-mono">${settings.providers?.razorpay?.keyId || 'Configured'}</span></div>
            </div>

            <button type="submit" class="w-full sm:w-auto px-5 py-3 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-white font-bold">
              Save Clinic Settings
            </button>
          </form>
        </div>
      </div>
    `;
  },

  async saveSettings(e) {
    e.preventDefault();
    try {
      const settings = await API.getSettings();
      settings.clinic = settings.clinic || {};
      settings.clinic.phone = document.getElementById('set-phone').value.trim();
      settings.clinic.address = document.getElementById('set-address').value.trim();
      settings.clinic.workingHours = document.getElementById('set-hours').value.trim();
      const clinicEmail = document.getElementById('set-clinic-email')?.value.trim();
      if (clinicEmail) settings.clinic.email = clinicEmail;

      const upiVpa = document.getElementById('set-upi-vpa')?.value.trim();
      if (upiVpa) {
        settings.providers = settings.providers || {};
        settings.providers.upi = settings.providers.upi || {};
        settings.providers.upi.vpa = upiVpa;
      }

      const newPin = document.getElementById('set-doctor-pin').value.trim();
      if (newPin && newPin.length >= 4) {
        settings.doctorPin = newPin;
      }

      await API.updateSettings(settings);
      UI.toast('Clinic settings updated successfully', 'success');
    } catch (err) {
      UI.toast('Failed to save settings', 'error');
    }
  },

  async sendTestEmail() {
    const email = document.getElementById('set-clinic-email')?.value.trim() || 'Dentistrama@gmail.com';
    try {
      await API.sendTestEmail(email);
      UI.toast(`Test email delivered to ${email}!`, 'success');
    } catch (err) {
      UI.toast(err.message || 'Add SMTP_USER and SMTP_PASS (Gmail App Password) in Netlify Environment Variables to activate live emails.', 'warning', 5500);
    }
  },

  openReportIssueModal() {
    UI.modal({
      title: 'Report Clinic App Issue',
      bodyHtml: `
        <div class="space-y-3 text-xs">
          <p class="text-stone-500">Any system error is automatically emailed to <strong>Dentistrama@gmail.com</strong>. You can also send a manual issue report below:</p>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Issue Title *</label>
            <input type="text" id="issue-title" placeholder="e.g. Issue with odontogram / payment / booking" class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Details *</label>
            <textarea id="issue-details" rows="3" placeholder="Describe what happened..." class="w-full p-2.5 rounded-xl border border-stone-300"></textarea>
          </div>
        </div>
      `,
      confirmText: 'Email Issue Report',
      onConfirm: async () => {
        const title = document.getElementById('issue-title').value.trim();
        const message = document.getElementById('issue-details').value.trim();
        if (!title || !message) {
          UI.toast('Please enter both an issue title and details.', 'warning');
          return true;
        }
        const res = await API.reportIssue({
          manual: true,
          source: 'Doctor Console Manual Report',
          severity: 'Clinic Report',
          title,
          message,
          route: `Doctor Tab: ${app.currentDoctorTab}`
        });
        if (res?.emailStatus?.sent) {
          UI.toast(`Issue report emailed to ${res.emailStatus.recipient}`, 'success');
        } else {
          UI.toast(res?.emailStatus?.reason || 'Issue logged! Add Gmail App Password in Netlify to activate live email delivery.', 'info', 5000);
        }
      }
    });
  }
};
