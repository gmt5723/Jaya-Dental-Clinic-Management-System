// Jaya Dental Clinic - Master Application Controller & Workflows Engine
const app = {
  currentView: 'portal', // Default to Patient Portal for patient-facing experience!
  currentDoctorTab: 'chart', // 'chart' | 'treatment' | 'followups' | 'billing' | 'patients'
  patients: [],
  selectedPatientId: 'JDC-PAT-1001',
  invoices: [],
  payments: [],

  async init() {
    await this.loadPatients();
    this.populateGlobalPatientSelect();

    // Check URL parameters for explicit view if provided (e.g. ?view=doctor)
    const urlParams = new URLSearchParams(window.location.search);
    const initialView = urlParams.get('view') || 'portal';

    // Initialize individual modules
    await odontogram.init(this.selectedPatientId);
    await treatment.init(this.selectedPatientId);
    await followups.init();
    portal.init();

    await this.refreshBadges();
    this.renderBillingView();
    this.renderPatientsView();
    this.renderWorkflowsTour();

    this.switchView(initialView);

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
      btnDoc.className = `px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center space-x-1.5 ${viewName === 'doctor' ? 'bg-white text-maroon-900 shadow-md' : 'text-rose-200 hover:text-white'}`;
    }
    if (btnPor) {
      btnPor.className = `px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center space-x-1.5 ${viewName === 'portal' ? 'bg-white text-maroon-900 shadow-md' : 'text-rose-200 hover:text-white'}`;
    }
    if (btnWf) {
      btnWf.className = `hidden md:flex px-3 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all items-center space-x-1.5 ${viewName === 'workflows' ? 'bg-white text-amber-900 shadow-md' : 'text-rose-200 hover:text-white'}`;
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

    const tabs = ['chart', 'treatment', 'followups', 'billing', 'equipment', 'faqs', 'patients'];
    tabs.forEach(t => {
      const panel = document.getElementById(`panel-${t}`);
      const btn = document.getElementById(`doc-tab-${t}`);

      if (panel) panel.classList.toggle('hidden', t !== tabName);
      if (btn) {
        if (t === tabName) {
          btn.className = 'px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center space-x-2 bg-maroon-700 text-white shadow-md';
        } else {
          btn.className = 'px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center space-x-2 bg-stone-100 text-stone-700 hover:bg-stone-200';
        }
      }
    });

    if (tabName === 'chart') odontogram.render();
    else if (tabName === 'treatment') treatment.render();
    else if (tabName === 'followups') followups.render();
    else if (tabName === 'billing') this.renderBillingView();
    else if (tabName === 'equipment') this.renderEquipmentView();
    else if (tabName === 'faqs') this.renderFaqsView();
    else if (tabName === 'patients') this.renderPatientsView();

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
              <span class="text-xs font-semibold text-stone-500">Dr. K. Rama Lakshmi, BDS, MDS</span>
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
                BDS, MDS (Prosthodontics, Crown & Bridge, Oral Implantology)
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
            <p class="text-xs text-stone-500">Answers by Dr. K. Rama Lakshmi, MDS (Oral Implantologist & Prosthodontist)</p>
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
