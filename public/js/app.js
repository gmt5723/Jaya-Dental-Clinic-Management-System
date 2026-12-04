// Jaya Dental Clinic - Master Application Controller
const app = {
  currentView: 'portal', // 'portal' | 'doctor'
  currentDoctorTab: 'home', // 'home' | 'patients' | 'appointments' | 'billing' | 'chart' | 'treatment' | 'followups' | 'reports' | 'settings' | 'equipment' | 'faqs'
  patients: [],
  selectedPatientId: null,
  invoices: [],
  payments: [],
  deferredPwaPrompt: null,

  async init() {
    this.setupPwaInstall();

    const urlParams = new URLSearchParams(window.location.search);
    const initialView = urlParams.get('view') === 'doctor' ? 'doctor' : 'portal';

    // Initialize patient portal first for fast first-paint
    portal.init();
    this.switchView(initialView);

    // Load clinic data if needed (without caching confidential records in browser storage)
    await this.loadPatients();
    this.populateGlobalPatientSelect();

    await odontogram.init(this.selectedPatientId);
    await treatment.init(this.selectedPatientId);
    await followups.init();
    await this.refreshBadges();

    if (window.lucide) lucide.createIcons();
  },

  setupPwaInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPwaPrompt = e;
      document.getElementById('pwa-install-btn-menu')?.classList.remove('hidden');
      document.getElementById('pwa-install-banner')?.classList.remove('hidden');
    });
  },

  async promptPwaInstall() {
    if (!this.deferredPwaPrompt) {
      UI.toast('To install: open your browser menu and tap "Add to Home Screen".', 'info');
      return;
    }
    this.deferredPwaPrompt.prompt();
    await this.deferredPwaPrompt.userChoice;
    this.deferredPwaPrompt = null;
  },

  goHome() {
    this.toggleMobileMenu(false);
    this.switchView('portal');
    portal.navTo('home');
  },

  toggleMobileMenu(forceState) {
    const menu = document.getElementById('mobile-nav-menu');
    const btn = document.getElementById('mobile-menu-btn');
    if (!menu) return;
    const isHidden = menu.classList.contains('hidden');
    const shouldOpen = typeof forceState === 'boolean' ? forceState : isHidden;
    menu.classList.toggle('hidden', !shouldOpen);
    if (btn) btn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    if (window.lucide) lucide.createIcons({ root: menu });
  },

  async loadPatients() {
    try {
      this.patients = await API.getPatients();
      if (this.selectedPatientId && !this.patients.some(p => p.id === this.selectedPatientId)) {
        this.selectedPatientId = null;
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

    if (this.patients.length === 0) {
      sel.innerHTML = `<option value="">No patients registered yet</option>`;
      return;
    }

    sel.innerHTML = `<option value="" ${!this.selectedPatientId ? 'selected' : ''}>-- Select Patient --</option>` +
      this.patients.map(p => `
        <option value="${p.id}" ${p.id === this.selectedPatientId ? 'selected' : ''}>
          ${p.name} (${p.id}) — ${p.phone}
        </option>
      `).join('');
  },

  async onPatientChange(patientId) {
    this.selectedPatientId = patientId || null;
    await odontogram.init(this.selectedPatientId);
    await treatment.init(this.selectedPatientId);
    if (this.currentDoctorTab === 'billing') {
      await this.renderBillingView();
    }
  },

  // View Switcher (Doctor Console vs Patient Portal)
  switchView(viewName) {
    this.currentView = viewName === 'doctor' ? 'doctor' : 'portal';

    document.getElementById('view-doctor')?.classList.toggle('hidden', this.currentView !== 'doctor');
    document.getElementById('view-portal')?.classList.toggle('hidden', this.currentView !== 'portal');

    const btnDoc = document.getElementById('nav-btn-doctor');
    const btnPor = document.getElementById('nav-btn-portal');
    if (btnDoc) {
      btnDoc.className = `px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center space-x-1.5 ${this.currentView === 'doctor' ? 'bg-white text-maroon-900 shadow-md' : 'text-rose-200 hover:text-white'}`;
    }
    if (btnPor) {
      btnPor.className = `px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center space-x-1.5 ${this.currentView === 'portal' ? 'bg-white text-maroon-900 shadow-md' : 'text-rose-200 hover:text-white'}`;
    }

    const patBottom = document.getElementById('patient-bottom-nav');
    const docBottom = document.getElementById('doctor-bottom-nav');

    if (this.currentView === 'portal') {
      if (patBottom) patBottom.classList.remove('hidden');
      if (docBottom) docBottom.classList.add('hidden');
      portal.render();
    } else {
      if (patBottom) patBottom.classList.add('hidden');
      doctor.render();
      if (doctor.authenticated) {
        this.switchDoctorTab(this.currentDoctorTab || 'home');
      }
    }

    if (window.lucide) lucide.createIcons();
  },

  // Switch Doctor Console Subtab
  async switchDoctorTab(tabName) {
    this.currentDoctorTab = tabName;

    const tabs = ['home', 'patients', 'appointments', 'billing', 'chart', 'treatment', 'followups', 'reports', 'settings', 'equipment', 'faqs'];
    tabs.forEach(t => {
      const panel = document.getElementById(`panel-${t}`);
      const btn = document.getElementById(`doc-tab-${t}`);

      if (panel) panel.classList.toggle('hidden', t !== tabName);
      if (btn) {
        if (t === tabName) {
          btn.className = 'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 bg-maroon-700 text-white shadow-md whitespace-nowrap';
        } else {
          btn.className = 'px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 bg-stone-100 text-stone-700 hover:bg-stone-200 whitespace-nowrap';
        }
      }
    });

    // Update Doctor Mobile Bottom Navigation active indicator
    const bottomBtns = document.querySelectorAll('#doctor-bottom-nav [data-dnav]');
    const moreTabs = ['chart', 'treatment', 'reports', 'followups', 'settings', 'equipment', 'faqs'];
    bottomBtns.forEach(b => {
      const target = b.getAttribute('data-dnav');
      const isActive = target === tabName || (target === 'more' && moreTabs.includes(tabName));
      b.className = `flex flex-col items-center justify-center py-2 px-1 text-[11px] font-bold transition-colors ${isActive ? 'text-white bg-maroon-800/80' : 'text-rose-200/80 hover:text-white'}`;
    });

    if (tabName === 'home') await doctor.renderHome();
    else if (tabName === 'patients') {
      doctor.activeProfilePatientId = null;
      doctor.renderPatientsView();
    } else if (tabName === 'appointments') await doctor.renderAppointments();
    else if (tabName === 'billing') await this.renderBillingView();
    else if (tabName === 'chart') {
      await odontogram.init(this.selectedPatientId);
    } else if (tabName === 'treatment') {
      await treatment.init(this.selectedPatientId);
    } else if (tabName === 'followups') {
      await followups.init();
    } else if (tabName === 'reports') await doctor.renderReports();
    else if (tabName === 'settings') await doctor.renderSettings();
    else if (tabName === 'equipment') this.renderEquipmentView();
    else if (tabName === 'faqs') this.renderFaqsView();

    if (window.lucide) lucide.createIcons();
  },

  // ---------------------------------------------------------------------------
  // ADVANCED SCANNING & CLINICAL EQUIPMENT BRIEF VIEW
  // ---------------------------------------------------------------------------
  renderEquipmentView() {
    const container = document.getElementById('equipment-container');
    if (!container) return;

    container.innerHTML = `
      <div class="space-y-6">
        
        <!-- Header -->
        <div class="bg-white rounded-3xl p-6 border border-maroon-200 shadow-sm flex items-center justify-between flex-wrap gap-4">
          <div class="space-y-1">
            <div class="flex items-center space-x-2">
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-maroon-100 text-maroon-800 uppercase tracking-wider">
                Clinic Infrastructure
              </span>
              <span class="text-xs font-semibold text-stone-500">Dr. K. Rama Lakshmi, BDS</span>
            </div>
            <h2 class="text-xl font-black text-stone-900 tracking-tight">Advanced Diagnostic & Surgical Scanning Equipments</h2>
            <p class="text-xs text-stone-500">
              Jaya Dental Clinic is equipped with world-class digital impression, diode laser, and low-dose panoramic radiology workstations.
            </p>
          </div>
          <div class="flex items-center space-x-2">
            <a href="tel:9884065060" class="px-4 py-2 rounded-xl text-xs font-bold bg-maroon-50 text-maroon-900 border border-maroon-200 flex items-center space-x-1.5">
              <i data-lucide="phone" class="w-3.5 h-3.5 text-maroon-700"></i>
              <span>Helpline: 9884065060</span>
            </a>
          </div>
        </div>

        <!-- 3 Equipment In-Depth Showcase Cards -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          <!-- 1. Helios Intraoral 3D Scanner -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm space-y-4 flex flex-col justify-between">
            <div class="space-y-4">
              <!-- Image Container -->
              <div class="h-56 bg-stone-50 rounded-2xl p-4 flex items-center justify-center border border-stone-100 relative overflow-hidden group">
                <img src="/assets/helios-scanner.png" alt="Helios Intraoral Scanner" 
                     class="max-h-full max-w-full object-contain transform group-hover:scale-105 transition-transform duration-300">
                <span class="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-cyan-100 text-cyan-800 text-[10px] font-black uppercase">
                  3D Digital Scanner
                </span>
              </div>

              <!-- Content -->
              <div class="space-y-2">
                <h3 class="text-lg font-black text-stone-900">Eighteeth Helios 600</h3>
                <p class="text-xs font-bold text-cyan-800">High-Speed Powderless Intraoral 3D Scanner</p>
                <p class="text-xs text-stone-600 leading-relaxed">
                  Replaces uncomfortable, gag-inducing physical impression trays with instant, powderless 3D digital oral mapping. Captures full arch photorealistic 3D meshes in under 30 seconds.
                </p>

                <!-- Technical Specs Pill -->
                <div class="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] space-y-1">
                  <div class="flex justify-between">
                    <span class="text-stone-500">Optical Accuracy:</span>
                    <span class="font-bold font-mono text-stone-800">≤ 15 µm (Crowns)</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-stone-500">Scan Frame Rate:</span>
                    <span class="font-bold text-stone-800">30 fps High-Speed Video</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-stone-500">Clinical Focus:</span>
                    <span class="font-bold text-stone-800">Zirconia Crowns, Aligners, Implants</span>
                  </div>
                </div>

                <!-- Key Benefits List -->
                <div class="space-y-1.5 pt-1">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Patient Advantages:</span>
                  <div class="flex items-center space-x-1.5 text-xs text-stone-700">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
                    <span>Zero gag reflex or messy impression materials</span>
                  </div>
                  <div class="flex items-center space-x-1.5 text-xs text-stone-700">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
                    <span>Precise fit eliminates remakes & chairside grinding</span>
                  </div>
                  <div class="flex items-center space-x-1.5 text-xs text-stone-700">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
                    <span>Instant chairside 3D smile preview on iPad</span>
                  </div>
                </div>
              </div>
            </div>

            <button onclick="odontogram.attachHeliosScan('16')" 
                    class="w-full py-2.5 rounded-xl text-xs font-bold bg-maroon-700 text-white hover:bg-maroon-800 transition-colors shadow-sm flex items-center justify-center space-x-1.5 mt-4">
              <i data-lucide="scan" class="w-3.5 h-3.5 text-cyan-300"></i>
              <span>Use Helios in Dental Chart</span>
            </button>
          </div>

          <!-- 2. SOL Diode Dental Laser -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm space-y-4 flex flex-col justify-between">
            <div class="space-y-4">
              <!-- Image Container -->
              <div class="h-56 bg-stone-50 rounded-2xl p-4 flex items-center justify-center border border-stone-100 relative overflow-hidden group">
                <img src="/assets/sol-laser.jpg" alt="SOL Dental Laser" 
                     class="max-h-full max-w-full object-contain transform group-hover:scale-105 transition-transform duration-300">
                <span class="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                  Soft Tissue Laser
                </span>
              </div>

              <!-- Content -->
              <div class="space-y-2">
                <h3 class="text-lg font-black text-stone-900">DenMat SOL Diode Laser</h3>
                <p class="text-xs font-bold text-amber-800">Portable 808nm Soft-Tissue Surgical Laser</p>
                <p class="text-xs text-stone-600 leading-relaxed">
                  Advanced 808nm diode laser tailored for bloodless soft-tissue surgery, pocket sterilization, aesthetic gingivectomy, and painless ulcer biostimulation.
                </p>

                <!-- Technical Specs Pill -->
                <div class="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] space-y-1">
                  <div class="flex justify-between">
                    <span class="text-stone-500">Laser Wavelength:</span>
                    <span class="font-bold font-mono text-stone-800">808 nm ± 5 nm</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-stone-500">Operating Power:</span>
                    <span class="font-bold text-stone-800">0.1W to 3.0W Pulse / Continuous</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-stone-500">Clinical Focus:</span>
                    <span class="font-bold text-stone-800">Gingival Aesthetics, Periodontal Therapy</span>
                  </div>
                </div>

                <!-- Key Benefits List -->
                <div class="space-y-1.5 pt-1">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Patient Advantages:</span>
                  <div class="flex items-center space-x-1.5 text-xs text-stone-700">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
                    <span>Virtually painless — often eliminates needle anesthesia</span>
                  </div>
                  <div class="flex items-center space-x-1.5 text-xs text-stone-700">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
                    <span>Zero bleeding and no post-surgical sutures required</span>
                  </div>
                  <div class="flex items-center space-x-1.5 text-xs text-stone-700">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
                    <span>Rapid healing with zero scar tissue or swelling</span>
                  </div>
                </div>
              </div>
            </div>

            <button onclick="odontogram.applySolLaser('16')" 
                    class="w-full py-2.5 rounded-xl text-xs font-bold bg-maroon-700 text-white hover:bg-maroon-800 transition-colors shadow-sm flex items-center justify-center space-x-1.5 mt-4">
              <i data-lucide="zap" class="w-3.5 h-3.5 text-amber-300"></i>
              <span>Prescribe SOL Laser in Chart</span>
            </button>
          </div>

          <!-- 3. Genoray Papaya Digital Panoramic OPG -->
          <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm space-y-4 flex flex-col justify-between">
            <div class="space-y-4">
              <!-- Image Container -->
              <div class="h-56 bg-stone-50 rounded-2xl p-4 flex items-center justify-center border border-stone-100 relative overflow-hidden group">
                <img src="/assets/genoray-papaya-opg.png" alt="Genoray Papaya OPG" 
                     class="max-h-full max-w-full object-contain transform group-hover:scale-105 transition-transform duration-300">
                <span class="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                  Digital Panoramic OPG
                </span>
              </div>

              <!-- Content -->
              <div class="space-y-2">
                <h3 class="text-lg font-black text-stone-900">Genoray Papaya Plus</h3>
                <p class="text-xs font-bold text-emerald-800">Ultra-Low Dose Panoramic & Cephalometric Imaging</p>
                <p class="text-xs text-stone-600 leading-relaxed">
                  Full-mouth extra-oral digital diagnostic workstation capturing complete dentition, mandibular nerve channels, and maxillary sinuses in one 14-second scan.
                </p>

                <!-- Technical Specs Pill -->
                <div class="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] space-y-1">
                  <div class="flex justify-between">
                    <span class="text-stone-500">Sensor Technology:</span>
                    <span class="font-bold font-mono text-stone-800">High-Definition CdTe / CMOS</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-stone-500">Scan Duration:</span>
                    <span class="font-bold text-stone-800">9 to 14 Seconds</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-stone-500">Clinical Focus:</span>
                    <span class="font-bold text-stone-800">Implant Planning, Impactions, TMJ</span>
                  </div>
                </div>

                <!-- Key Benefits List -->
                <div class="space-y-1.5 pt-1">
                  <span class="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">Patient Advantages:</span>
                  <div class="flex items-center space-x-1.5 text-xs text-stone-700">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
                    <span>70% lower radiation exposure than analog dental X-rays</span>
                  </div>
                  <div class="flex items-center space-x-1.5 text-xs text-stone-700">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
                    <span>Safe 3D mapping of nerve canals for dental implants</span>
                  </div>
                  <div class="flex items-center space-x-1.5 text-xs text-stone-700">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
                    <span>Extra-oral comfort (no painful sensor bitten in mouth)</span>
                  </div>
                </div>
              </div>
            </div>

            <button onclick="odontogram.viewPapayaOpg('16')" 
                    class="w-full py-2.5 rounded-xl text-xs font-bold bg-maroon-700 text-white hover:bg-maroon-800 transition-colors shadow-sm flex items-center justify-center space-x-1.5 mt-4">
              <i data-lucide="camera" class="w-3.5 h-3.5 text-emerald-300"></i>
              <span>Open Papaya OPG Viewer</span>
            </button>
          </div>

        </div>

      </div>
    `;
  },

  // ---------------------------------------------------------------------------
  // FREQUENTLY ASKED QUESTIONS (DENTAL IMPLANTS) VIEW
  // ---------------------------------------------------------------------------
  renderFaqsView() {
    const container = document.getElementById('faqs-container');
    if (!container) return;

    const faqs = [
      {
        question: "How long does it take to get a dental implant?",
        answer: "The duration of rehabilitation with dental implants varies from 4-6 months to 4-5 days depending upon many factors such as the quality of underlying bone, type of implant, condition of the gums and other pathologies, including the systemic diseases.",
        category: "Duration & Protocol"
      },
      {
        question: "Do teeth implants hurt?",
        answer: "Contrary to the common misconception, the procedure is painless as the dental implants are done under local anaesthesia. Post-treatment complications are minimal, and medications are given to prevent any mild discomfort.",
        category: "Pain & Anesthesia"
      },
      {
        question: "How Successful Are Dental Implants?",
        answer: "The success rate of implants is as high as 98%. There are minimal post-treatment complications, and the integration is excellent.",
        category: "Clinical Success Rate"
      },
      {
        question: "How is a dental implant good?",
        answer: "A dental implant is an excellent alternative to the natural tooth as it helps maintain the bone structure, is strong and can last long. Compared to the bridges or crowns, implants can handle forces better, thereby resisting fracture or dislodgement.",
        category: "Anatomy & Bone Longevity"
      }
    ];

    container.innerHTML = `
      <div class="space-y-6">
        
        <!-- Doctor Profile & FAQ Header -->
        <div class="bg-white rounded-3xl p-6 sm:p-8 border border-maroon-200 shadow-sm flex items-center justify-between flex-wrap gap-6">
          <div class="flex items-center space-x-5">
            <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl overflow-hidden border-2 border-maroon-700 shadow-lg shrink-0">
              <img src="/assets/dr-rama-lakshmi.jpg" alt="Dr. K. Rama Lakshmi" class="w-full h-full object-cover object-top">
            </div>
            <div class="space-y-1">
              <div class="flex items-center space-x-2">
                <span class="text-lg sm:text-2xl font-black text-stone-900 tracking-tight">Dr. K. Rama Lakshmi</span>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-maroon-100 text-maroon-900">Chief Specialist</span>
              </div>
              <p class="text-xs sm:text-sm font-bold text-maroon-800">
                BDS (Prosthodontics, Crown & Bridge, Oral Implantology)
              </p>
              <p class="text-xs text-stone-500">
                Chief Dental Surgeon • 14+ Years Experience • Reg. No: 3929 (TNDC)
              </p>
              <p class="text-xs text-stone-600 font-medium pt-1">
                Helpline: <strong>9884065060</strong> • Email: <strong>Dentistrama@gmail.com</strong>
              </p>
            </div>
          </div>

          <div class="bg-maroon-50 p-4 rounded-2xl border border-maroon-200 text-xs space-y-1 max-w-xs">
            <span class="font-bold text-maroon-900 block">Dental Implant Consultation:</span>
            <p class="text-stone-600 text-[11px]">
              Every implant plan includes Genoray Papaya OPG bone assessment and Helios 3D digital prosthetic planning.
            </p>
            <a href="tel:9884065060" class="text-maroon-800 font-bold block pt-1 hover:underline">Call 9884065060 for Appointment →</a>
          </div>
        </div>

        <!-- Frequently Asked Questions Accordion Grid -->
        <div class="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm space-y-4">
          <div class="border-b border-stone-100 pb-3">
            <h3 class="text-lg font-black text-stone-900 tracking-tight">Frequently Asked Questions — Dental Implants</h3>
            <p class="text-xs text-stone-500">Answers by Dr. K. Rama Lakshmi, BDS (Oral Implantologist & Prosthodontist)</p>
          </div>

          <div class="space-y-3">
            ${faqs.map((faq, idx) => `
              <div class="p-5 rounded-2xl bg-stone-50/70 border border-stone-200 space-y-2 hover:bg-stone-50 transition-colors">
                <div class="flex items-start justify-between">
                  <div class="flex items-center space-x-2.5">
                    <span class="w-6 h-6 rounded-full bg-maroon-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      ${idx + 1}
                    </span>
                    <h4 class="text-sm font-bold text-stone-900">${faq.question}</h4>
                  </div>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-maroon-100 text-maroon-800 shrink-0 ml-2">
                    ${faq.category}
                  </span>
                </div>
                <p class="text-xs text-stone-700 leading-relaxed pl-8 font-medium">
                  ${faq.answer}
                </p>
              </div>
            `).join('')}
          </div>
        </div>

      </div>
    `;
  },

  openEquipmentModal(type = 'scanner') {
    const equip = {
      scanner: {
        title: 'Eighteeth Helios 600 Intraoral 3D Scanner',
        img: '/assets/helios-scanner.png',
        desc: 'Sub-micron 15µm high-speed optical digital scanner. Eliminates physical impression materials for painless, perfect CAD/CAM Zirconia crown seating.'
      },
      laser: {
        title: 'DenMat SOL Diode Dental Laser (808nm)',
        img: '/assets/sol-laser.jpg',
        desc: 'Minimally invasive soft-tissue laser for painless gum recontouring, deep pocket bacterial decontamination, and instant bloodless healing without stitches.'
      },
      opg: {
        title: 'Genoray Papaya Plus Panoramic Digital OPG',
        img: '/assets/genoray-papaya-opg.png',
        desc: 'Ultra-low dose panoramic dental X-ray capturing complete full-mouth dentition, nerve canal depth, and maxillary sinus clearance in 14 seconds.'
      }
    }[type];

    UI.modal({
      title: equip.title,
      bodyHtml: `
        <div class="space-y-3 text-xs">
          <div class="h-56 bg-stone-50 rounded-2xl p-4 flex items-center justify-center border border-stone-100">
            <img src="${equip.img}" alt="${equip.title}" class="max-h-full max-w-full object-contain">
          </div>
          <p class="text-stone-700 leading-relaxed font-medium">${equip.desc}</p>
          <div class="p-2.5 bg-maroon-50 rounded-xl text-maroon-900 text-[11px] font-semibold border border-maroon-200 flex items-center justify-between flex-wrap gap-2">
            <span>21, Aryagowda Rd, West Mambalam, Chennai 600033 • Helpline: 9884065060</span>
            <a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033" target="_blank" class="underline font-bold text-maroon-800">Directions →</a>
          </div>
        </div>
      `,
      confirmText: 'Got It'
    });
  },

  openFaqModal() {
    this.switchDoctorTab('faqs');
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
  // BILLING & PAYMENTS VIEW (Doctor Mobile & Desktop Ledger)
  // ---------------------------------------------------------------------------
  async renderBillingView() {
    const container = document.getElementById('billing-container');
    if (!container) return;

    try {
      this.invoices = await API.getInvoices();
      this.payments = await API.getPayments();
    } catch (e) {
      console.error(e);
    }

    const totalOutstanding = this.invoices.reduce((sum, inv) => sum + (parseFloat(inv.balance) || 0), 0);
    const totalCollected = this.payments.reduce((sum, pay) => sum + (parseFloat(pay.amount) || 0), 0);

    container.innerHTML = `
      <div class="space-y-4 sm:space-y-6">
        
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-lg sm:text-xl font-black text-stone-900">Clinic Billing, Invoices & Payments</h2>
              <p class="text-xs text-stone-500 mt-0.5">
                Create patient invoices, record Cash/UPI/Razorpay settlements, and share official PDFs.
              </p>
            </div>
            <div class="grid grid-cols-2 sm:flex items-center gap-2">
              <button type="button" onclick="app.openClinicQrModal()" 
                      class="col-span-2 sm:col-span-1 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm flex items-center justify-center space-x-1.5">
                <i data-lucide="qr-code" class="w-4 h-4"></i>
                <span>Show GPay QR</span>
              </button>
              <button type="button" onclick="app.openNewInvoiceModal()" 
                      class="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-maroon-800 text-white hover:bg-maroon-900 shadow-sm">
                + Create Invoice
              </button>
              <button type="button" onclick="app.openRecordPaymentModal()" 
                      class="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800 shadow-sm">
                + Record Payment
              </button>
            </div>
          </div>

          <!-- Billing Summary Strip -->
          <div class="grid grid-cols-2 gap-3 text-xs">
            <div class="p-3 bg-emerald-50 rounded-2xl border border-emerald-200">
              <span class="text-emerald-800 font-bold uppercase text-[10px] block">Total Collections</span>
              <span class="text-lg font-black font-mono text-emerald-900">₹${totalCollected.toLocaleString()}</span>
            </div>
            <div class="p-3 bg-rose-50 rounded-2xl border border-rose-200">
              <span class="text-rose-800 font-bold uppercase text-[10px] block">Outstanding Balance</span>
              <span class="text-lg font-black font-mono text-rose-900">₹${totalOutstanding.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          
          <!-- Invoices Section -->
          <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-3">
            <h3 class="text-xs font-black text-stone-900 uppercase tracking-wider">Issued Invoices (${this.invoices.length})</h3>
            ${this.invoices.length === 0 ? `
              <p class="text-xs text-stone-400 italic py-4 text-center bg-stone-50 rounded-2xl">No invoices issued yet.</p>
            ` : `
              <div class="space-y-3">
                ${this.invoices.map(inv => `
                  <div class="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2.5">
                    <div class="flex justify-between items-start gap-2">
                      <div>
                        <span class="font-black text-stone-900">${inv.invoiceNumber}</span>
                        <div class="text-[11px] font-bold text-maroon-800">${inv.patientName || inv.patientId}</div>
                        <div class="text-[10px] text-stone-400">Issued: ${inv.issueDate}</div>
                      </div>
                      <span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">${inv.status}</span>
                    </div>
                    <div class="text-stone-700 font-medium">${(inv.items || []).map(i => i.description).join('; ')}</div>
                    <div class="flex justify-between border-t border-stone-200 pt-2 font-mono text-[11px]">
                      <span>Total: ₹${(inv.totalAmount || 0).toLocaleString()}</span>
                      <span>Paid: ₹${(inv.amountPaid || 0).toLocaleString()}</span>
                      <span class="font-bold ${inv.balance === 0 ? 'text-emerald-700' : 'text-rose-700'}">Due: ₹${(inv.balance || 0).toLocaleString()}</span>
                    </div>
                    <div class="flex flex-wrap gap-2 pt-1">
                      <button type="button" onclick="app.downloadInvoice('${inv.id}')" class="px-3 py-1.5 rounded-lg bg-white border border-stone-300 font-bold text-stone-800 hover:bg-stone-100">
                        Download PDF
                      </button>
                      <button type="button" onclick="app.shareInvoiceWhatsApp('${inv.id}')" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold">
                        WhatsApp
                      </button>
                      ${inv.balance > 0 ? `
                        <button type="button" onclick="app.openRecordPaymentModal('${inv.id}', ${inv.balance}, '${inv.patientId}')" class="px-3 py-1.5 rounded-lg bg-maroon-800 text-white font-bold">
                          Record Pay
                        </button>
                      ` : ''}
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>

          <!-- Payments & Razorpay Transactions Section -->
          <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-3">
            <h3 class="text-xs font-black text-stone-900 uppercase tracking-wider">Payments & Razorpay Transactions (${this.payments.length})</h3>
            ${this.payments.length === 0 ? `
              <p class="text-xs text-stone-400 italic py-4 text-center bg-stone-50 rounded-2xl">No payments recorded yet.</p>
            ` : `
              <div class="space-y-3">
                ${this.payments.map(pay => `
                  <div class="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-xs space-y-2">
                    <div class="flex justify-between items-start gap-2">
                      <div>
                        <span class="font-black text-stone-900">${pay.receiptNumber}</span>
                        <div class="text-[11px] font-bold text-maroon-800">${pay.patientName || pay.patientId}</div>
                      </div>
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-stone-200 text-stone-700">${pay.paymentMethod}</span>
                    </div>
                    <div class="flex justify-between items-center">
                      <span class="text-stone-500">${pay.notes || 'Payment settlement'}</span>
                      <span class="font-bold font-mono text-emerald-800 text-sm">₹${(pay.amount || 0).toLocaleString()}</span>
                    </div>
                    <div class="flex justify-between items-center text-[10px] text-stone-500 border-t border-stone-200 pt-2">
                      <span class="font-mono truncate max-w-[180px]">Ref: ${pay.referenceNumber}</span>
                      <button type="button" onclick="app.downloadPaymentReceipt('${pay.id}')" class="text-maroon-800 font-bold hover:underline !min-h-0">
                        Download Receipt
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
    if (window.lucide) lucide.createIcons({ root: container });
  },

  async openClinicQrModal(defaultAmount = 0) {
    try {
      const qr = await API.getUpiQr(defaultAmount, 'Jaya Dental Clinic Consultation');
      const modalHtml = `
        <div class="space-y-4 text-xs text-center">
          <p class="text-stone-600">
            Show this scannable Google Pay / UPI QR code to the patient at reception. Enter an amount below to pre-fill it inside their GPay app.
          </p>
          <div class="flex items-center space-x-2">
            <input type="number" id="clinic-qr-amt" value="${defaultAmount || ''}" min="0" placeholder="Optional Amount (₹)"
                   class="flex-1 p-2.5 rounded-xl border border-stone-300 font-mono font-bold text-sm">
            <button type="button" onclick="app.refreshClinicQr()"
                    class="px-4 py-2.5 rounded-xl bg-maroon-800 text-white font-bold">
              Update QR
            </button>
          </div>
          <div id="clinic-qr-box" class="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-2.5">
            <div class="inline-block p-3 bg-white rounded-2xl border border-maroon-200 shadow-xs">
              ${qr.qrSvg}
            </div>
            <div class="font-bold text-stone-900 text-sm">Dr. K. Rama Lakshmi — Jaya Dental Clinic</div>
            <div class="font-mono font-black text-maroon-900 bg-rose-50 inline-block px-3 py-1 rounded-lg border border-rose-200">
              ${qr.vpa}
            </div>
            ${defaultAmount > 0 ? `<div class="text-emerald-700 font-bold">Pre-filled Amount: ₹${Number(defaultAmount).toLocaleString()}</div>` : `<div class="text-stone-400">Any UPI App: Google Pay • PhonePe • Paytm • BHIM</div>`}
          </div>
        </div>
      `;

      UI.modal({
        title: 'Clinic Google Pay / UPI QR Code',
        bodyHtml: modalHtml,
        confirmText: 'Copy UPI ID',
        cancelText: 'Close',
        onConfirm: () => {
          portal.copyText(qr.vpa, 'UPI ID copied');
          return true;
        }
      });
    } catch (err) {
      UI.toast('Unable to load clinic UPI QR code', 'error');
    }
  },

  async refreshClinicQr() {
    const amt = parseFloat(document.getElementById('clinic-qr-amt')?.value) || 0;
    const box = document.getElementById('clinic-qr-box');
    if (!box) return;
    try {
      const qr = await API.getUpiQr(amt, amt > 0 ? `Jaya Dental Clinic ₹${amt}` : 'Jaya Dental Clinic');
      box.innerHTML = `
        <div class="inline-block p-3 bg-white rounded-2xl border border-maroon-200 shadow-xs">
          ${qr.qrSvg}
        </div>
        <div class="font-bold text-stone-900 text-sm">Dr. K. Rama Lakshmi — Jaya Dental Clinic</div>
        <div class="font-mono font-black text-maroon-900 bg-rose-50 inline-block px-3 py-1 rounded-lg border border-rose-200">
          ${qr.vpa}
        </div>
        ${amt > 0 ? `<div class="text-emerald-700 font-bold">Pre-filled Amount: ₹${amt.toLocaleString()}</div>` : `<div class="text-stone-400">Any UPI App: Google Pay • PhonePe • Paytm • BHIM</div>`}
      `;
    } catch (e) {
      UI.toast('Failed to refresh QR code', 'error');
    }
  },

  downloadInvoice(invoiceId) {
    const inv = (this.invoices || []).find(i => i.id === invoiceId);
    if (!inv) return;
    const patient = this.getPatient(inv.patientId) || { id: inv.patientId, name: inv.patientName || 'Patient', phone: '' };
    pdfGen.generateInvoicePdf(patient, inv);
  },

  shareInvoiceWhatsApp(invoiceId) {
    const inv = (this.invoices || []).find(i => i.id === invoiceId);
    if (!inv) return;
    const patient = this.getPatient(inv.patientId);
    const cleanPhone = (patient?.phone || '').replace(/\D/g, '');
    const msg = encodeURIComponent(
      `Hello ${inv.patientName || 'Patient'}, Jaya Dental Clinic has issued invoice ${inv.invoiceNumber} for ₹${inv.totalAmount.toLocaleString()} (Balance Due: ₹${inv.balance.toLocaleString()}). Pay directly via Google Pay UPI: dentistrama-1@okicici or online in your Patient Portal.`
    );
    window.open(`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${msg}`, '_blank');
  },

  downloadPaymentReceipt(paymentId) {
    const pay = (this.payments || []).find(p => p.id === paymentId);
    if (!pay) return;
    const patient = this.getPatient(pay.patientId) || { id: pay.patientId, name: pay.patientName || 'Patient', phone: '' };
    pdfGen.generatePaymentReceipt(patient, pay);
  },

  openNewInvoiceModal(prefillPatientId = '') {
    const patients = this.patients || [];
    if (patients.length === 0) {
      UI.toast('Please register a patient first', 'warning');
      this.openNewPatientModal();
      return;
    }

    const selectedPat = prefillPatientId || this.selectedPatientId || patients[0].id;
    const modalHtml = `
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-stone-700 mb-1">Select Patient *</label>
          <select id="inv-patient-id" class="w-full p-2.5 rounded-xl border border-stone-300 bg-white font-semibold">
            ${patients.map(p => `<option value="${p.id}" ${p.id === selectedPat ? 'selected' : ''}>${p.name} (${p.phone})</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block font-bold text-stone-700 mb-1">Treatment / Charge Description *</label>
          <input type="text" id="inv-desc" required placeholder="e.g. Consultation & Scaling / Ceramic Crown" class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label class="block font-bold text-stone-700 mb-1">Tooth #</label>
            <input type="text" id="inv-tooth" value="General" class="w-full p-2.5 rounded-xl border border-stone-300">
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Amount (₹) *</label>
            <input type="number" id="inv-price" value="1500" min="1" required class="w-full p-2.5 rounded-xl border border-stone-300 font-mono font-bold">
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Discount (₹)</label>
            <input type="number" id="inv-discount" value="0" min="0" class="w-full p-2.5 rounded-xl border border-stone-300 font-mono">
          </div>
        </div>
        <div>
          <label class="block font-bold text-stone-700 mb-1">Invoice Notes</label>
          <input type="text" id="inv-notes" placeholder="Optional clinical remarks" class="w-full p-2.5 rounded-xl border border-stone-300">
        </div>
      </div>
    `;

    UI.modal({
      title: 'Create Patient Invoice',
      bodyHtml: modalHtml,
      confirmText: 'Issue Invoice',
      onConfirm: async () => {
        const patientId = document.getElementById('inv-patient-id').value;
        const description = document.getElementById('inv-desc').value.trim();
        const toothNumber = document.getElementById('inv-tooth').value.trim() || 'General';
        const unitPrice = parseFloat(document.getElementById('inv-price').value) || 0;
        const discount = parseFloat(document.getElementById('inv-discount').value) || 0;
        const notes = document.getElementById('inv-notes').value.trim();

        if (!description || unitPrice <= 0) {
          UI.toast('Please enter treatment description and valid amount', 'warning');
          return true;
        }

        try {
          const res = await API.createInvoice({
            patientId,
            items: [{ description, toothNumber, quantity: 1, unitPrice }],
            discount,
            notes,
            sharedWithPatient: true
          });
          UI.toast(`Invoice ${res.invoice.invoiceNumber} created and shared to portal!`, 'success');
          await app.renderBillingView();
          if (typeof doctor !== 'undefined' && doctor.authenticated) {
            await doctor.refreshAllData();
            if (doctor.activeProfilePatientId) {
              doctor.renderPatientProfile(document.getElementById('patients-container'), doctor.activeProfilePatientId);
            }
          }
        } catch (err) {
          UI.toast('Failed to create invoice', 'error');
        }
      }
    });
  },

  openRecordPaymentModal(prefillInvoiceId = '', prefillAmount = 1500, prefillPatientId = '') {
    const patients = this.patients || [];
    if (patients.length === 0) {
      UI.toast('Register a patient first', 'warning');
      return;
    }

    const patId = prefillPatientId || this.selectedPatientId || patients[0].id;
    const unpaidInvoices = (this.invoices || []).filter(i => i.balance > 0);

    const modalHtml = `
      <div class="space-y-3 text-xs">
        <div>
          <label class="block font-bold text-stone-600 mb-1">Patient *</label>
          <select id="modal-pay-patient" class="w-full p-2.5 rounded-xl border border-stone-200 bg-white font-semibold">
            ${patients.map(p => `<option value="${p.id}" ${p.id === patId ? 'selected' : ''}>${p.name} (${p.phone})</option>`).join('')}
          </select>
        </div>
        ${unpaidInvoices.length > 0 ? `
          <div>
            <label class="block font-bold text-stone-600 mb-1">Link to Invoice (Optional):</label>
            <select id="modal-pay-invoice" onchange="const opt=this.options[this.selectedIndex]; const bal=opt.getAttribute('data-bal'); if(bal) document.getElementById('modal-pay-amt').value=bal;"
                    class="w-full p-2.5 rounded-xl border border-stone-200 bg-white font-semibold">
              <option value="">General Payment Settlement</option>
              ${unpaidInvoices.map(i => `
                <option value="${i.id}" data-bal="${i.balance}" ${i.id === prefillInvoiceId ? 'selected' : ''}>
                  ${i.invoiceNumber} — ${i.patientName} (Due: ₹${i.balance.toLocaleString()})
                </option>
              `).join('')}
            </select>
          </div>
        ` : `<input type="hidden" id="modal-pay-invoice" value="${prefillInvoiceId}">`}
        <div>
          <label class="block font-bold text-stone-600 mb-1">Payment Amount (₹) *</label>
          <input type="number" id="modal-pay-amt" value="${prefillAmount || 1500}" class="w-full p-2.5 rounded-xl border border-stone-200 font-mono text-base font-bold">
        </div>
        <div>
          <label class="block font-bold text-stone-600 mb-1">Payment Method *</label>
          <select id="modal-pay-method" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
            <option value="Cash">Cash</option>
            <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
            <option value="Razorpay">Razorpay Online</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Debit Card">Debit Card</option>
          </select>
        </div>
        <div>
          <label class="block font-bold text-stone-600 mb-1">Transaction Reference / UTR:</label>
          <input type="text" id="modal-pay-ref" placeholder="e.g. UPI/8839201928 or Cash Receipt" class="w-full p-2.5 rounded-xl border border-stone-200 font-mono">
        </div>
        <div>
          <label class="block font-bold text-stone-600 mb-1">Notes:</label>
          <input type="text" id="modal-pay-notes" placeholder="Settlement for clinical procedure" class="w-full p-2.5 rounded-xl border border-stone-200">
        </div>
      </div>
    `;

    UI.modal({
      title: 'Record Payment Settlement',
      bodyHtml: modalHtml,
      confirmText: 'Record Payment & Generate Receipt',
      onConfirm: async () => {
        const patientId = document.getElementById('modal-pay-patient').value;
        const invoiceId = document.getElementById('modal-pay-invoice')?.value || null;
        const amount = document.getElementById('modal-pay-amt').value;
        const paymentMethod = document.getElementById('modal-pay-method').value;
        const referenceNumber = document.getElementById('modal-pay-ref').value;
        const notes = document.getElementById('modal-pay-notes').value;

        try {
          await API.recordPayment({
            patientId,
            invoiceId: invoiceId || null,
            amount,
            paymentMethod,
            referenceNumber,
            notes
          });
          UI.toast('Payment recorded and official receipt generated', 'success');
          await app.renderBillingView();
          if (typeof doctor !== 'undefined' && doctor.authenticated) {
            await doctor.refreshAllData();
          }
        } catch (e) {
          UI.toast('Error recording payment', 'error');
        }
      }
    });
  },

  // ---------------------------------------------------------------------------
  // PATIENT DIRECTORY VIEW (Delegated to Mobile-First doctor.js)
  // ---------------------------------------------------------------------------
  renderPatientsView() {
    if (typeof doctor !== 'undefined') {
      doctor.renderPatientsView();
    }
  },

  async selectPatientAndTab(patientId, tab) {
    this.selectedPatientId = patientId;
    this.populateGlobalPatientSelect();
    await this.onPatientChange(patientId);
    await this.switchDoctorTab(tab);
  },

  // Register New Patient Modal (Responsive Mobile Grid)
  openNewPatientModal() {
    const modalHtml = `
      <div class="space-y-3.5 text-xs">
        <p class="text-stone-500">
          Registering a patient provisions their secure Patient Portal access with mobile number & default PIN (123456).
        </p>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-bold text-stone-600 mb-1">Full Name *</label>
            <input type="text" id="reg-name" required placeholder="Patient full name" class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
          </div>
          <div>
            <label class="block font-bold text-stone-600 mb-1">Mobile Phone *</label>
            <input type="tel" id="reg-phone" required placeholder="10-digit mobile number" class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block font-bold text-stone-600 mb-1">Age</label>
            <input type="number" id="reg-age" value="30" class="w-full p-2.5 rounded-xl border border-stone-200">
          </div>
          <div>
            <label class="block font-bold text-stone-600 mb-1">Gender</label>
            <select id="reg-gender" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label class="block font-bold text-stone-600 mb-1">Blood Group</label>
            <input type="text" id="reg-blood" value="O+" class="w-full p-2.5 rounded-xl border border-stone-200">
          </div>
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Email Address</label>
          <input type="email" id="reg-email" placeholder="patient@example.com" class="w-full p-2.5 rounded-xl border border-stone-200">
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Medical Alerts / Allergies</label>
          <input type="text" id="reg-alerts" placeholder="e.g. Drug allergy, diabetes, none..." class="w-full p-2.5 rounded-xl border border-stone-200">
        </div>
      </div>
    `;

    UI.modal({
      title: 'Register New Patient',
      bodyHtml: modalHtml,
      confirmText: 'Register Patient',
      onConfirm: async () => {
        const name = document.getElementById('reg-name').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const age = document.getElementById('reg-age').value;
        const gender = document.getElementById('reg-gender').value;
        const bloodGroup = document.getElementById('reg-blood').value;
        const medicalAlerts = document.getElementById('reg-alerts').value;

        if (!name || !phone) {
          UI.toast('Name and phone number are required', 'warning');
          return true;
        }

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

          UI.toast(`Patient ${res.patient.name} (${res.patient.id}) registered!`, 'success');
          await app.loadPatients();
          app.populateGlobalPatientSelect();
          if (typeof doctor !== 'undefined' && doctor.authenticated) {
            await doctor.refreshAllData();
          }
          await app.selectPatientAndTab(res.patient.id, app.currentDoctorTab === 'home' ? 'patients' : app.currentDoctorTab);
        } catch (e) {
          UI.toast(e.message || 'Registration failed', 'error');
          return true;
        }
      }
    });
  }
};

// Auto-boot on load
window.addEventListener('DOMContentLoaded', () => {
  app.init();
});
