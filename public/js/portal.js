// Jaya Dental Clinic - Mobile-First Patient Website & Secure Patient Portal
const portal = {
  currentPatient: null, // Scoped in-memory session (never cached in public browser storage)
  dashboardData: null,
  screenMode: 'home', // 'home' | 'auth' | 'booking' | 'dashboard'
  authMode: 'login', // 'login' | 'register' | 'forgot'
  activeTab: 'home', // 'home' | 'appointments' | 'bills' | 'profile' | 'estimates' | 'faqs' | 'equipment'

  // 6-Step Appointment Booking Wizard State
  bookingStep: 1,
  bookingDraft: {
    service: 'Consultation & Dental Checkup',
    date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    time: '',
    name: '',
    phone: '',
    email: '',
    notes: ''
  },
  availableSlots: { morning: [], evening: [] },
  slotsLoading: false,
  confirmedBooking: null,
  forgotStep: 1,
  forgotIdentifier: '',
  lastPaymentConfirmation: null,

  SERVICES: [
    { name: 'Consultation & Dental Checkup', desc: 'Complete oral exam & digital assessment', icon: 'stethoscope', tag: 'General' },
    { name: 'Tooth Pain / Root Canal (RCT)', desc: 'Single-visit painless endodontic relief', icon: 'shield-plus', tag: 'Endodontics' },
    { name: 'Dental Implant Consultation', desc: '3D bone planning & tooth replacement', icon: 'layers', tag: 'Implants' },
    { name: 'Ceramic Crown (Helios 3D Scan)', desc: 'Powderless 3D digital crown mapping', icon: 'scan', tag: 'Prosthodontics' },
    { name: 'SOL Diode Laser Gum Care', desc: 'Bloodless, stitch-free soft tissue care', icon: 'zap', tag: 'Laser' },
    { name: 'Teeth Cleaning & Scaling', desc: 'Ultrasonic plaque removal & polish', icon: 'sparkles', tag: 'Preventive' },
    { name: 'Panoramic OPG Digital X-Ray', desc: 'Ultra-low dose full-mouth imaging', icon: 'camera', tag: 'Diagnostics' }
  ],

  init() {
    this.render();
  },

  // Unified Bottom Navigation Router (Mobile & Desktop)
  navTo(target) {
    if (target === 'home') {
      if (this.currentPatient) {
        this.screenMode = 'dashboard';
        this.activeTab = 'home';
      } else {
        this.screenMode = 'home';
      }
    } else if (target === 'appointments') {
      if (this.currentPatient) {
        this.screenMode = 'dashboard';
        this.activeTab = 'appointments';
      } else {
        this.startBookingWizard();
        return;
      }
    } else if (target === 'bills') {
      if (this.currentPatient) {
        this.screenMode = 'dashboard';
        this.activeTab = 'bills';
      } else {
        UI.toast('Please sign in to view your bills & pay online.', 'info');
        this.showAuthScreen('login');
        return;
      }
    } else if (target === 'profile') {
      if (this.currentPatient) {
        this.screenMode = 'dashboard';
        this.activeTab = 'profile';
      } else {
        this.showAuthScreen('login');
        return;
      }
    }

    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  updateBottomNavHighlight() {
    const btns = document.querySelectorAll('#patient-bottom-nav [data-pnav]');
    const currentKey =
      this.screenMode === 'booking' ? 'appointments' :
      this.screenMode === 'auth' ? 'profile' :
      this.screenMode === 'dashboard' ? (['bills', 'estimates'].includes(this.activeTab) ? 'bills' : this.activeTab) :
      'home';

    btns.forEach(btn => {
      const key = btn.getAttribute('data-pnav');
      const active = key === currentKey;
      btn.className = `flex flex-col items-center justify-center py-2 px-1 text-[11px] font-bold transition-colors ${
        active ? 'text-maroon-800 bg-rose-50/90 border-t-2 border-maroon-700' : 'text-stone-500 hover:text-maroon-700'
      }`;
    });
  },

  showAuthScreen(mode = 'login') {
    this.screenMode = 'auth';
    this.authMode = mode;
    this.forgotStep = 1;
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  startBookingWizard(prefillService = '') {
    this.screenMode = 'booking';
    this.bookingStep = 1;
    this.confirmedBooking = null;
    if (prefillService) this.bookingDraft.service = prefillService;
    if (this.currentPatient) {
      this.bookingDraft.name = this.currentPatient.name || '';
      this.bookingDraft.phone = this.currentPatient.phone || '';
      this.bookingDraft.email = this.currentPatient.email || '';
    }
    this.render();
    this.loadSlotsForDate(this.bookingDraft.date);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  setTab(tab) {
    this.screenMode = 'dashboard';
    this.activeTab = tab;
    this.render();
  },

  render() {
    const container = document.getElementById('portal-container');
    if (!container) return;

    if (this.screenMode === 'auth') {
      this.renderAuthView(container);
    } else if (this.screenMode === 'booking') {
      this.renderBookingWizard(container);
    } else if (this.currentPatient && this.screenMode === 'dashboard') {
      this.renderDashboard(container);
    } else {
      this.renderPublicHomepage(container);
    }

    this.updateBottomNavHighlight();
    if (window.lucide) lucide.createIcons({ root: container });
  },

  // ---------------------------------------------------------------------------
  // 1. MOBILE-FIRST PUBLIC HOMEPAGE
  // ---------------------------------------------------------------------------
  renderPublicHomepage(container) {
    container.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-5 sm:space-y-7">
        
        <!-- HERO CLINIC & DOCTOR CARD -->
        <section class="bg-gradient-to-br from-maroon-900 via-maroon-800 to-maroon-950 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white shadow-2xl border border-rose-300/20">
          <div class="flex flex-col md:flex-row items-center md:items-start gap-5 text-center md:text-left">
            <div class="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-rose-300/80 shadow-xl shrink-0">
              <img src="/assets/dr-rama-lakshmi.jpg" alt="Dr. K. Rama Lakshmi" class="w-full h-full object-cover object-top">
            </div>

            <div class="space-y-2 flex-1 min-w-0">
              <div class="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/30 text-[10px] sm:text-xs font-black uppercase tracking-wider">
                <i data-lucide="award" class="w-3.5 h-3.5 text-rose-300"></i>
                <span>Jaya Dental Clinic • West Mambalam</span>
              </div>
              <h1 class="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Dr. K. Rama Lakshmi, <span class="text-rose-200 text-lg sm:text-2xl font-bold">BDS, MDS</span>
              </h1>
              <p class="text-xs sm:text-sm text-rose-100/90 leading-relaxed max-w-2xl">
                Chief Dental Surgeon & Specialist Prosthodontist. Painless Root Canals, Dental Implants, Helios 3D Digital Crowns, and SOL Diode Laser Care.
              </p>
              <div class="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1 text-[11px] text-rose-200">
                <span class="bg-white/10 px-2.5 py-1 rounded-lg border border-white/15">TNDC Reg. No: 3929</span>
                <span class="bg-white/10 px-2.5 py-1 rounded-lg border border-white/15">14+ Years Experience</span>
              </div>
            </div>
          </div>

          <!-- Primary Mobile-Friendly Hero Action Buttons -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-5 mt-5 border-t border-white/15 text-xs font-bold">
            <button type="button" onclick="portal.startBookingWizard()"
                    class="px-4 py-3 rounded-xl bg-white text-maroon-900 hover:bg-rose-50 shadow-lg flex items-center justify-center space-x-2">
              <i data-lucide="calendar-plus" class="w-4 h-4 text-maroon-700"></i>
              <span>Book Appointment</span>
            </button>
            <button type="button" onclick="portal.showAuthScreen('login')"
                    class="px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-lg flex items-center justify-center space-x-2">
              <i data-lucide="user-check" class="w-4 h-4"></i>
              <span>Patient Login</span>
            </button>
            <a href="https://wa.me/919884065060?text=Hello%20Dr.%20Rama%20Lakshmi%2C%20I%20would%20like%20to%20book%20a%20dental%20appointment."
               target="_blank" rel="noopener noreferrer"
               class="px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-md flex items-center justify-center space-x-2">
              <i data-lucide="message-circle" class="w-4 h-4"></i>
              <span>WhatsApp Clinic</span>
            </a>
            <a href="tel:9884065060"
               class="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center space-x-2">
              <i data-lucide="phone-call" class="w-4 h-4 text-rose-300"></i>
              <span>Call 9884065060</span>
            </a>
          </div>
        </section>

        <!-- DENTAL SERVICES SHOWCASE (Tap any service to book directly) -->
        <section class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-stone-200 shadow-sm space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span class="text-[10px] font-black uppercase tracking-widest text-maroon-800 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                Clinical Specialties
              </span>
              <h2 class="text-lg sm:text-xl font-black text-stone-900 mt-1.5">Dental Services at Jaya Dental Clinic</h2>
              <p class="text-xs text-stone-500">Tap any service below to start your step-by-step appointment booking.</p>
            </div>
            <button type="button" onclick="portal.startBookingWizard()"
                    class="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-maroon-800 text-white text-xs font-bold hover:bg-maroon-900">
              Start Booking →
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            ${this.SERVICES.map(s => `
              <button type="button" onclick="portal.startBookingWizard('${s.name}')"
                      class="p-4 rounded-2xl bg-stone-50 hover:bg-rose-50 border border-stone-200 hover:border-maroon-300 text-left transition-all flex items-start space-x-3">
                <div class="w-10 h-10 rounded-xl bg-maroon-100 text-maroon-800 flex items-center justify-center shrink-0">
                  <i data-lucide="${s.icon}" class="w-5 h-5"></i>
                </div>
                <div class="min-w-0 flex-1">
                  <span class="text-[10px] font-bold uppercase text-maroon-700">${s.tag}</span>
                  <div class="font-bold text-sm text-stone-900 leading-snug">${s.name}</div>
                  <p class="text-[11px] text-stone-500 mt-0.5">${s.desc}</p>
                </div>
              </button>
            `).join('')}
          </div>
        </section>

        <!-- RETURNING PATIENTS & ONLINE BILLS BANNER -->
        <section class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-maroon-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div class="space-y-1 text-center sm:text-left">
            <h3 class="text-base sm:text-lg font-black text-stone-900">Already a Patient at Jaya Dental Clinic?</h3>
            <p class="text-xs text-stone-500">
              Sign in or register your mobile portal to view appointments, treatment estimates, bills, and pay online via Razorpay (UPI / Cards / NetBanking).
            </p>
          </div>
          <div class="flex flex-col sm:flex-row gap-2 w-full sm:w-auto shrink-0">
            <button type="button" onclick="portal.showAuthScreen('login')"
                    class="px-5 py-3 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-white text-xs font-bold shadow-sm">
              Patient Login
            </button>
            <button type="button" onclick="portal.showAuthScreen('register')"
                    class="px-5 py-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold border border-stone-300">
              Register Account
            </button>
          </div>
        </section>

        <!-- ADVANCED TECHNOLOGY HIGHLIGHTS (Lazy Loaded Images) -->
        <section class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-stone-200 shadow-sm space-y-4">
          <div>
            <span class="text-[10px] font-black uppercase tracking-widest text-maroon-800 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
              Digital Infrastructure
            </span>
            <h3 class="text-lg sm:text-xl font-black text-stone-900 mt-1.5">Advanced Dental Technology</h3>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
              <div class="h-32 bg-white rounded-xl p-2 flex items-center justify-center border border-stone-100">
                <img src="/assets/helios-scanner.png" alt="Helios 600 3D Scanner" loading="lazy" class="max-h-full max-w-full object-contain">
              </div>
              <h4 class="text-sm font-bold text-stone-900">Helios 600 3D Scanner</h4>
              <p class="text-xs text-stone-600 leading-relaxed">Zero gag reflex. Instant powderless 3D digital impressions for precise ceramic crowns and aligners.</p>
            </div>
            <div class="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
              <div class="h-32 bg-white rounded-xl p-2 flex items-center justify-center border border-stone-100">
                <img src="/assets/sol-laser.jpg" alt="DenMat SOL Diode Laser" loading="lazy" class="max-h-full max-w-full object-contain">
              </div>
              <h4 class="text-sm font-bold text-stone-900">DenMat SOL Diode Laser</h4>
              <p class="text-xs text-stone-600 leading-relaxed">Painless, suture-free soft-tissue treatment with instant healing and zero bleeding.</p>
            </div>
            <div class="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-2.5">
              <div class="h-32 bg-white rounded-xl p-2 flex items-center justify-center border border-stone-100">
                <img src="/assets/genoray-papaya-opg.png" alt="Genoray Papaya OPG" loading="lazy" class="max-h-full max-w-full object-contain">
              </div>
              <h4 class="text-sm font-bold text-stone-900">Genoray Papaya OPG</h4>
              <p class="text-xs text-stone-600 leading-relaxed">Full-mouth 14-second panoramic digital X-ray with 70% lower radiation for accurate implant planning.</p>
            </div>
          </div>
        </section>

        <!-- DENTAL IMPLANT FAQS & ADDRESS CARD -->
        <section class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-3">
            <h3 class="text-base sm:text-lg font-black text-stone-900">Dental Implant FAQs</h3>
            <details class="group bg-stone-50 p-3.5 rounded-2xl border border-stone-200 cursor-pointer">
              <summary class="text-xs sm:text-sm font-bold text-stone-900 flex items-center justify-between">
                <span>How long does it take to get a dental implant?</span>
                <i data-lucide="chevron-down" class="w-4 h-4 text-stone-500 group-open:rotate-180 transition-transform shrink-0"></i>
              </summary>
              <p class="text-xs text-stone-600 mt-2 leading-relaxed">Depending on bone quality and gum health, rehabilitation ranges from 4–5 days to 4–6 months.</p>
            </details>
            <details class="group bg-stone-50 p-3.5 rounded-2xl border border-stone-200 cursor-pointer">
              <summary class="text-xs sm:text-sm font-bold text-stone-900 flex items-center justify-between">
                <span>Do teeth implants hurt?</span>
                <i data-lucide="chevron-down" class="w-4 h-4 text-stone-500 group-open:rotate-180 transition-transform shrink-0"></i>
              </summary>
              <p class="text-xs text-stone-600 mt-2 leading-relaxed">No. Implants are placed comfortably under local anaesthesia with minimal post-operative discomfort.</p>
            </details>
            <details class="group bg-stone-50 p-3.5 rounded-2xl border border-stone-200 cursor-pointer">
              <summary class="text-xs sm:text-sm font-bold text-stone-900 flex items-center justify-between">
                <span>How successful are dental implants?</span>
                <i data-lucide="chevron-down" class="w-4 h-4 text-stone-500 group-open:rotate-180 transition-transform shrink-0"></i>
              </summary>
              <p class="text-xs text-stone-600 mt-2 leading-relaxed">Clinical success rates reach 98%, preserving natural jawbone strength long-term.</p>
            </details>
          </div>

          <div class="bg-maroon-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xl border border-maroon-700 flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center space-x-2 text-rose-300 text-xs font-bold">
                <i data-lucide="map-pin" class="w-4 h-4"></i>
                <span>West Mambalam, Chennai</span>
              </div>
              <h3 class="text-lg sm:text-xl font-black">Visit Jaya Dental Clinic</h3>
              <p class="text-xs text-rose-100 leading-relaxed">
                21, Aryagowda Rd, AGS Colony, Ramakrishnapuram, West Mambalam, Chennai, Tamil Nadu 600033
              </p>
              <p class="text-xs text-rose-200 font-semibold">
                Mon - Sat: 9:30 AM - 1:30 PM & 4:30 PM - 8:30 PM
              </p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-bold">
              <a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033"
                 target="_blank" rel="noopener noreferrer"
                 class="px-4 py-3 rounded-xl bg-white text-maroon-900 hover:bg-rose-50 flex items-center justify-center space-x-2">
                <i data-lucide="navigation" class="w-4 h-4 text-maroon-700"></i>
                <span>Get Directions</span>
              </a>
              <a href="tel:9884065060"
                 class="px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center space-x-2">
                <i data-lucide="phone-call" class="w-4 h-4"></i>
                <span>9884065060</span>
              </a>
            </div>
          </div>
        </section>

      </div>
    `;
  },

  // ---------------------------------------------------------------------------
  // 2. MOBILE PATIENT LOGIN / REGISTER / FORGOT PASSWORD
  // ---------------------------------------------------------------------------
  renderAuthView(container) {
    container.innerHTML = `
      <div class="max-w-md mx-auto py-2 sm:py-8 space-y-4">
        <button type="button" onclick="portal.navTo('home')" class="inline-flex items-center space-x-1.5 text-xs font-bold text-rose-100 hover:text-white !min-h-0">
          <i data-lucide="arrow-left" class="w-4 h-4"></i>
          <span>Back to Clinic Home</span>
        </button>

        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-stone-200 shadow-2xl space-y-5">
          <!-- Mode Tabs -->
          <div class="grid grid-cols-3 p-1 bg-stone-100 rounded-xl text-[11px] sm:text-xs font-bold">
            <button type="button" onclick="portal.showAuthScreen('login')"
                    class="py-2 rounded-lg ${this.authMode === 'login' ? 'bg-white text-maroon-900 shadow-xs' : 'text-stone-600'}">
              Login
            </button>
            <button type="button" onclick="portal.showAuthScreen('register')"
                    class="py-2 rounded-lg ${this.authMode === 'register' ? 'bg-white text-maroon-900 shadow-xs' : 'text-stone-600'}">
              Register
            </button>
            <button type="button" onclick="portal.showAuthScreen('forgot')"
                    class="py-2 rounded-lg ${this.authMode === 'forgot' ? 'bg-white text-maroon-900 shadow-xs' : 'text-stone-600'}">
              Forgot PIN
            </button>
          </div>

          ${this.authMode === 'login' ? `
            <div class="text-center space-y-1">
              <div class="w-12 h-12 rounded-2xl bg-maroon-100 text-maroon-800 flex items-center justify-center mx-auto">
                <i data-lucide="shield-check" class="w-6 h-6"></i>
              </div>
              <h2 class="text-xl font-black text-stone-900">Patient Login</h2>
              <p class="text-xs text-stone-500">Sign in using your registered mobile number or email address.</p>
            </div>

            <form onsubmit="portal.handleLogin(event)" class="space-y-4 text-xs">
              <div>
                <label for="portal-ident-input" class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                  Mobile Number or Email *
                </label>
                <div class="relative">
                  <i data-lucide="phone" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
                  <input type="text" id="portal-ident-input" required
                         placeholder="10-digit mobile number or email"
                         class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-medium">
                </div>
              </div>

              <div>
                <label for="portal-pin-input" class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                  Password / Security PIN *
                </label>
                <div class="relative">
                  <i data-lucide="lock" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
                  <input type="password" id="portal-pin-input" required placeholder="Enter your password / PIN"
                         class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-mono">
                </div>
                <div class="flex justify-between items-center mt-1.5 text-[11px]">
                  <span class="text-stone-500">First visit PIN: <strong>123456</strong></span>
                  <button type="button" onclick="portal.showAuthScreen('forgot')" class="text-maroon-700 font-bold hover:underline !min-h-0">
                    Forgot password?
                  </button>
                </div>
              </div>

              <button type="submit" id="btn-patient-login"
                      class="w-full py-3.5 rounded-xl text-sm font-bold bg-maroon-800 hover:bg-maroon-900 text-white shadow-md flex items-center justify-center space-x-2">
                <i data-lucide="log-in" class="w-4 h-4"></i>
                <span>Sign In to Portal</span>
              </button>
            </form>

            <div class="text-center text-xs text-stone-500 pt-2 border-t border-stone-100">
              New patient?
              <button type="button" onclick="portal.showAuthScreen('register')" class="text-maroon-800 font-bold underline ml-1 !min-h-0">
                Create your patient account
              </button>
            </div>
          ` : this.authMode === 'register' ? `
            <div class="text-center space-y-1">
              <h2 class="text-xl font-black text-stone-900">Register New Account</h2>
              <p class="text-xs text-stone-500">Create your Jaya Dental Clinic patient account in 30 seconds.</p>
            </div>

            <form onsubmit="portal.handleRegister(event)" class="space-y-3.5 text-xs">
              <div>
                <label class="block font-bold text-stone-700 mb-1">Full Name *</label>
                <input type="text" id="reg-pat-name" required placeholder="Your full name"
                       class="w-full p-3 text-sm rounded-xl border border-stone-300 font-medium">
              </div>
              <div>
                <label class="block font-bold text-stone-700 mb-1">Mobile Number *</label>
                <input type="tel" id="reg-pat-phone" required placeholder="10-digit mobile number"
                       class="w-full p-3 text-sm rounded-xl border border-stone-300 font-medium">
              </div>
              <div>
                <label class="block font-bold text-stone-700 mb-1">Email Address (Optional)</label>
                <input type="email" id="reg-pat-email" placeholder="you@example.com"
                       class="w-full p-3 text-sm rounded-xl border border-stone-300 font-medium">
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block font-bold text-stone-700 mb-1">Age</label>
                  <input type="number" id="reg-pat-age" placeholder="30" class="w-full p-3 text-sm rounded-xl border border-stone-300">
                </div>
                <div>
                  <label class="block font-bold text-stone-700 mb-1">Gender</label>
                  <select id="reg-pat-gender" class="w-full p-3 text-sm rounded-xl border border-stone-300 bg-white">
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label class="block font-bold text-stone-700 mb-1">Create Password / PIN *</label>
                <input type="password" id="reg-pat-pin" required minlength="4" placeholder="Min 4 digits/characters"
                       class="w-full p-3 text-sm rounded-xl border border-stone-300 font-mono">
              </div>

              <button type="submit" id="btn-patient-register"
                      class="w-full py-3.5 rounded-xl text-sm font-bold bg-maroon-800 hover:bg-maroon-900 text-white shadow-md">
                Create Account & Continue
              </button>
            </form>
          ` : `
            <div class="text-center space-y-1">
              <h2 class="text-xl font-black text-stone-900">Reset Password / PIN</h2>
              <p class="text-xs text-stone-500">Verify your registered phone or email to set a new PIN.</p>
            </div>

            ${this.forgotStep === 1 ? `
              <form onsubmit="portal.handleForgotStep1(event)" class="space-y-4 text-xs">
                <div>
                  <label class="block font-bold text-stone-700 mb-1">Registered Mobile Number or Email *</label>
                  <input type="text" id="forgot-ident" required placeholder="Enter mobile number or email"
                         class="w-full p-3 text-sm rounded-xl border border-stone-300 font-medium">
                </div>
                <button type="submit" class="w-full py-3.5 rounded-xl text-sm font-bold bg-maroon-800 text-white hover:bg-maroon-900">
                  Send Verification OTP
                </button>
              </form>
            ` : `
              <form onsubmit="portal.handleForgotStep2(event)" class="space-y-4 text-xs">
                <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-[11px]">
                  OTP sent to <strong>${this.forgotIdentifier}</strong> (Test OTP: <strong>782910</strong>).
                </div>
                <div>
                  <label class="block font-bold text-stone-700 mb-1">Verification OTP *</label>
                  <input type="text" id="forgot-otp" value="782910" required class="w-full p-3 text-sm rounded-xl border border-stone-300 font-mono">
                </div>
                <div>
                  <label class="block font-bold text-stone-700 mb-1">New Password / PIN *</label>
                  <input type="password" id="forgot-new-pin" required minlength="4" placeholder="Enter new PIN (min 4 chars)"
                         class="w-full p-3 text-sm rounded-xl border border-stone-300 font-mono">
                </div>
                <button type="submit" class="w-full py-3.5 rounded-xl text-sm font-bold bg-maroon-800 text-white hover:bg-maroon-900">
                  Reset Password & Login
                </button>
              </form>
            `}
          `}
        </div>
      </div>
    `;
  },

  async handleLogin(e) {
    e.preventDefault();
    const ident = document.getElementById('portal-ident-input').value.trim();
    const pin = document.getElementById('portal-pin-input').value.trim();
    await this.doLogin(ident, pin);
  },

  async doLogin(identifier, pin) {
    try {
      const res = await API.portalLogin(identifier, pin);
      this.currentPatient = res.patient;
      this.screenMode = 'dashboard';
      this.activeTab = 'home';
      UI.toast(`Welcome back, ${res.patient.name}!`, 'success');
      await this.loadDashboardData();
      this.render();
    } catch (err) {
      UI.toast(err.message || 'Login failed. Please check your credentials.', 'error');
    }
  },

  async handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-pat-name').value.trim();
    const phone = document.getElementById('reg-pat-phone').value.trim();
    const email = document.getElementById('reg-pat-email').value.trim();
    const age = document.getElementById('reg-pat-age').value;
    const gender = document.getElementById('reg-pat-gender').value;
    const pin = document.getElementById('reg-pat-pin').value.trim();

    try {
      const res = await API.portalRegister({ name, phone, email, age, gender, pin });
      this.currentPatient = res.patient;
      this.screenMode = 'dashboard';
      this.activeTab = 'home';
      UI.toast(`Account created! Welcome to Jaya Dental Clinic, ${res.patient.name}.`, 'success');
      await this.loadDashboardData();
      this.render();
    } catch (err) {
      UI.toast(err.message || 'Registration failed', 'error');
    }
  },

  async handleForgotStep1(e) {
    e.preventDefault();
    const identifier = document.getElementById('forgot-ident').value.trim();
    try {
      await API.portalForgotPassword({ identifier, action: 'request_otp' });
      this.forgotIdentifier = identifier;
      this.forgotStep = 2;
      UI.toast('OTP sent! (Test code: 782910)', 'info');
      this.render();
    } catch (err) {
      UI.toast(err.message || 'Account not found', 'error');
    }
  },

  async handleForgotStep2(e) {
    e.preventDefault();
    const otp = document.getElementById('forgot-otp').value.trim();
    const newPin = document.getElementById('forgot-new-pin').value.trim();
    try {
      await API.portalForgotPassword({
        identifier: this.forgotIdentifier,
        action: 'reset',
        otp,
        newPin
      });
      UI.toast('Password reset successfully! Signing you in...', 'success');
      await this.doLogin(this.forgotIdentifier, newPin);
    } catch (err) {
      UI.toast(err.message || 'Could not reset password', 'error');
    }
  },

  logout() {
    this.currentPatient = null;
    this.dashboardData = null;
    this.confirmedBooking = null;
    this.lastPaymentConfirmation = null;
    this.screenMode = 'home';
    this.activeTab = 'home';
    this.render();
    UI.toast('You have been logged out securely.', 'info');
  },

  async loadDashboardData() {
    if (!this.currentPatient) return;
    try {
      this.dashboardData = await API.getPortalDashboard(this.currentPatient.id);
    } catch (err) {
      console.error('Error loading portal dashboard:', err);
      UI.toast('Could not refresh your patient dashboard.', 'error');
    }
  },

  // ---------------------------------------------------------------------------
  // 3. STEP-BY-STEP MOBILE APPOINTMENT BOOKING WIZARD (Steps 1 to 6)
  // ---------------------------------------------------------------------------
  async loadSlotsForDate(dateStr) {
    this.slotsLoading = true;
    try {
      this.availableSlots = await API.getAvailableSlots(dateStr);
    } catch (err) {
      this.availableSlots = { morning: [], evening: [] };
    }
    this.slotsLoading = false;
    if (this.screenMode === 'booking' && this.bookingStep === 3) {
      this.render();
    }
  },

  selectBookingService(serviceName) {
    this.bookingDraft.service = serviceName;
    this.bookingStep = 2;
    this.render();
  },

  selectBookingDate(dateStr) {
    this.bookingDraft.date = dateStr;
    this.bookingDraft.time = '';
    this.loadSlotsForDate(dateStr);
    this.render();
  },

  goToBookingStep(step) {
    if (step === 3 && !this.bookingDraft.date) {
      UI.toast('Please select an appointment date first', 'warning');
      return;
    }
    if (step === 4 && !this.bookingDraft.time) {
      UI.toast('Please select an available time slot first', 'warning');
      return;
    }
    this.bookingStep = step;
    this.render();
    if (step === 3) {
      this.loadSlotsForDate(this.bookingDraft.date);
    }
  },

  saveBookingStep4(e) {
    e.preventDefault();
    const name = document.getElementById('wiz-name').value.trim();
    const phone = document.getElementById('wiz-phone').value.trim();
    const email = document.getElementById('wiz-email')?.value.trim() || '';
    const notes = document.getElementById('wiz-notes')?.value.trim() || '';

    if (!name || !phone) {
      UI.toast('Please enter your name and mobile number', 'warning');
      return;
    }

    this.bookingDraft.name = name;
    this.bookingDraft.phone = phone;
    this.bookingDraft.email = email;
    this.bookingDraft.notes = notes;
    this.bookingStep = 5;
    this.render();
  },

  async submitBookingWizard() {
    const btn = document.getElementById('wiz-submit-btn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<i data-lucide="loader" class="w-4 h-4 animate-spin"></i><span>Submitting Booking...</span>`;
      if (window.lucide) lucide.createIcons({ root: btn });
    }

    try {
      const payload = {
        patientId: this.currentPatient ? this.currentPatient.id : undefined,
        name: this.bookingDraft.name,
        phone: this.bookingDraft.phone,
        email: this.bookingDraft.email,
        preferredDate: this.bookingDraft.date,
        preferredTime: this.bookingDraft.time,
        reason: this.bookingDraft.service,
        notes: this.bookingDraft.notes
      };

      const res = await API.portalBookAppointment(payload);
      this.confirmedBooking = res;
      if (res.patient && !this.currentPatient) {
        this.currentPatient = res.patient;
      }
      this.bookingStep = 6;
      UI.toast('Appointment request submitted successfully!', 'success');
      if (this.currentPatient) {
        await this.loadDashboardData();
      }
      this.render();
    } catch (err) {
      UI.toast(err.message || 'Could not submit appointment request.', 'error');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<span>Submit Appointment Request</span>`;
      }
    }
  },

  renderBookingWizard(container) {
    const todayStr = new Date().toISOString().split('T')[0];
    const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    const dayAfterStr = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];

    const stepTitles = [
      'Select Service',
      'Select Date',
      'Select Time Slot',
      'Your Details',
      'Review Booking',
      'Confirmed'
    ];

    container.innerHTML = `
      <div class="max-w-2xl mx-auto space-y-4">
        <div class="flex items-center justify-between text-xs">
          <button type="button" onclick="portal.navTo('home')" class="inline-flex items-center space-x-1.5 font-bold text-rose-100 hover:text-white !min-h-0">
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
            <span>Cancel & Back</span>
          </button>
          <span class="px-3 py-1 rounded-full bg-white/15 text-white font-bold">
            Step ${this.bookingStep} of 6: ${stepTitles[this.bookingStep - 1]}
          </span>
        </div>

        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-stone-200 shadow-2xl space-y-5">
          <!-- Step Progress Bar -->
          <div class="grid grid-cols-6 gap-1.5">
            ${[1, 2, 3, 4, 5, 6].map(s => `
              <div class="h-2 rounded-full ${s <= this.bookingStep ? 'bg-maroon-700' : 'bg-stone-200'}"></div>
            `).join('')}
          </div>

          ${this.bookingStep === 1 ? `
            <div class="space-y-4">
              <div>
                <h2 class="text-lg sm:text-xl font-black text-stone-900">Step 1: Select Dental Service</h2>
                <p class="text-xs text-stone-500">Choose the reason for your visit with Dr. K. Rama Lakshmi.</p>
              </div>
              <div class="grid grid-cols-1 gap-2.5">
                ${this.SERVICES.map(s => `
                  <button type="button" onclick="portal.selectBookingService('${s.name}')"
                          class="p-3.5 rounded-2xl border text-left transition-all flex items-center space-x-3 ${
                            this.bookingDraft.service === s.name
                              ? 'bg-rose-50 border-maroon-700 ring-1 ring-maroon-700'
                              : 'bg-stone-50 border-stone-200 hover:border-maroon-400'
                          }">
                    <div class="w-10 h-10 rounded-xl bg-maroon-100 text-maroon-800 flex items-center justify-center shrink-0">
                      <i data-lucide="${s.icon}" class="w-5 h-5"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="font-bold text-sm text-stone-900">${s.name}</div>
                      <div class="text-[11px] text-stone-500">${s.desc}</div>
                    </div>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-stone-400 shrink-0"></i>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : this.bookingStep === 2 ? `
            <div class="space-y-4">
              <div>
                <h2 class="text-lg sm:text-xl font-black text-stone-900">Step 2: Select Appointment Date</h2>
                <p class="text-xs text-stone-500">Service: <strong class="text-maroon-800">${this.bookingDraft.service}</strong></p>
              </div>

              <div class="grid grid-cols-3 gap-2 text-xs font-bold">
                ${[
                  ['Today', todayStr],
                  ['Tomorrow', tomorrowStr],
                  [new Date(dayAfterStr).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }), dayAfterStr]
                ].map(([label, dt]) => `
                  <button type="button" onclick="portal.selectBookingDate('${dt}')"
                          class="p-3 rounded-xl border ${this.bookingDraft.date === dt ? 'bg-maroon-800 text-white border-maroon-800' : 'bg-stone-50 text-stone-800 border-stone-200'}">
                    <div>${label}</div>
                    <div class="text-[10px] opacity-80 font-mono mt-0.5">${dt}</div>
                  </button>
                `).join('')}
              </div>

              <div>
                <label class="block text-xs font-bold text-stone-700 mb-1.5">Or Pick Custom Date *</label>
                <input type="date" id="wiz-date-input" min="${todayStr}" value="${this.bookingDraft.date}"
                       onchange="portal.selectBookingDate(this.value)"
                       class="w-full p-3 text-sm rounded-xl border border-stone-300 font-semibold">
              </div>

              <div class="flex justify-between gap-2 pt-2">
                <button type="button" onclick="portal.goToBookingStep(1)" class="px-4 py-3 rounded-xl bg-stone-100 text-stone-700 font-bold text-xs">← Back</button>
                <button type="button" onclick="portal.goToBookingStep(3)" class="flex-1 px-4 py-3 rounded-xl bg-maroon-800 text-white font-bold text-xs">Choose Time Slot →</button>
              </div>
            </div>
          ` : this.bookingStep === 3 ? `
            <div class="space-y-4">
              <div>
                <h2 class="text-lg sm:text-xl font-black text-stone-900">Step 3: Select Available Time Slot</h2>
                <p class="text-xs text-stone-500">Showing open slots for <strong class="text-maroon-800">${this.bookingDraft.date}</strong></p>
              </div>

              ${this.slotsLoading ? `
                <div class="p-6 text-center text-xs text-stone-500">Checking live clinic schedule...</div>
              ` : `
                <div class="space-y-4 text-xs">
                  <div>
                    <span class="font-bold uppercase tracking-wider text-stone-500 text-[10px] block mb-2">Morning Session (9:30 AM – 1:30 PM)</span>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      ${(this.availableSlots.morning || []).map(slot => `
                        <button type="button" ${!slot.available ? 'disabled' : ''} onclick="portal.bookingDraft.time='${slot.time}'; portal.render();"
                                class="py-2.5 px-2 rounded-xl font-bold border transition-all ${
                                  !slot.available ? 'bg-stone-100 text-stone-300 border-stone-200 line-through cursor-not-allowed' :
                                  this.bookingDraft.time === slot.time ? 'bg-maroon-800 text-white border-maroon-800 shadow-md' :
                                  'bg-stone-50 text-stone-800 border-stone-200 hover:border-maroon-500'
                                }">
                          ${slot.time}
                        </button>
                      `).join('')}
                    </div>
                  </div>
                  <div>
                    <span class="font-bold uppercase tracking-wider text-stone-500 text-[10px] block mb-2">Evening Session (4:30 PM – 8:30 PM)</span>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      ${(this.availableSlots.evening || []).map(slot => `
                        <button type="button" ${!slot.available ? 'disabled' : ''} onclick="portal.bookingDraft.time='${slot.time}'; portal.render();"
                                class="py-2.5 px-2 rounded-xl font-bold border transition-all ${
                                  !slot.available ? 'bg-stone-100 text-stone-300 border-stone-200 line-through cursor-not-allowed' :
                                  this.bookingDraft.time === slot.time ? 'bg-maroon-800 text-white border-maroon-800 shadow-md' :
                                  'bg-stone-50 text-stone-800 border-stone-200 hover:border-maroon-500'
                                }">
                          ${slot.time}
                        </button>
                      `).join('')}
                    </div>
                  </div>
                </div>
              `}

              <div class="flex justify-between gap-2 pt-2">
                <button type="button" onclick="portal.goToBookingStep(2)" class="px-4 py-3 rounded-xl bg-stone-100 text-stone-700 font-bold text-xs">← Back</button>
                <button type="button" onclick="portal.goToBookingStep(4)" class="flex-1 px-4 py-3 rounded-xl bg-maroon-800 text-white font-bold text-xs">Next: Your Details →</button>
              </div>
            </div>
          ` : this.bookingStep === 4 ? `
            <div class="space-y-4">
              <div>
                <h2 class="text-lg sm:text-xl font-black text-stone-900">Step 4: Patient & Additional Details</h2>
                <p class="text-xs text-stone-500">${this.bookingDraft.date} at ${this.bookingDraft.time} • ${this.bookingDraft.service}</p>
              </div>

              <form onsubmit="portal.saveBookingStep4(event)" class="space-y-3.5 text-xs">
                <div>
                  <label class="block font-bold text-stone-700 mb-1">Patient Full Name *</label>
                  <input type="text" id="wiz-name" required value="${this.bookingDraft.name}" placeholder="Enter patient name"
                         class="w-full p-3 text-sm rounded-xl border border-stone-300 font-medium">
                </div>
                <div>
                  <label class="block font-bold text-stone-700 mb-1">Mobile Number *</label>
                  <input type="tel" id="wiz-phone" required value="${this.bookingDraft.phone}" placeholder="10-digit mobile number"
                         class="w-full p-3 text-sm rounded-xl border border-stone-300 font-medium">
                </div>
                <div>
                  <label class="block font-bold text-stone-700 mb-1">Email Address (Optional)</label>
                  <input type="email" id="wiz-email" value="${this.bookingDraft.email}" placeholder="you@example.com"
                         class="w-full p-3 text-sm rounded-xl border border-stone-300">
                </div>
                <div>
                  <label class="block font-bold text-stone-700 mb-1">Symptoms or Notes for Dr. Rama Lakshmi (Optional)</label>
                  <textarea id="wiz-notes" rows="2" placeholder="Describe pain, sensitivity, or special request..."
                            class="w-full p-3 text-sm rounded-xl border border-stone-300">${this.bookingDraft.notes}</textarea>
                </div>

                <div class="flex justify-between gap-2 pt-2">
                  <button type="button" onclick="portal.goToBookingStep(3)" class="px-4 py-3 rounded-xl bg-stone-100 text-stone-700 font-bold text-xs">← Back</button>
                  <button type="submit" class="flex-1 px-4 py-3 rounded-xl bg-maroon-800 text-white font-bold text-xs">Step 5: Review Booking →</button>
                </div>
              </form>
            </div>
          ` : this.bookingStep === 5 ? `
            <div class="space-y-4">
              <div>
                <h2 class="text-lg sm:text-xl font-black text-stone-900">Step 5: Review Your Booking</h2>
                <p class="text-xs text-stone-500">Please verify all appointment details before submitting.</p>
              </div>

              <div class="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-2.5 text-xs">
                <div class="flex justify-between items-center border-b border-stone-200 pb-2">
                  <span class="text-stone-500">Service:</span>
                  <span class="font-bold text-maroon-900 text-right">${this.bookingDraft.service}</span>
                </div>
                <div class="flex justify-between items-center border-b border-stone-200 pb-2">
                  <span class="text-stone-500">Date & Time:</span>
                  <span class="font-bold text-stone-900">${this.bookingDraft.date} • ${this.bookingDraft.time}</span>
                </div>
                <div class="flex justify-between items-center border-b border-stone-200 pb-2">
                  <span class="text-stone-500">Patient:</span>
                  <span class="font-bold text-stone-900">${this.bookingDraft.name} (${this.bookingDraft.phone})</span>
                </div>
                <div class="flex justify-between items-center">
                  <span class="text-stone-500">Doctor:</span>
                  <span class="font-bold text-stone-900">Dr. K. Rama Lakshmi, BDS, MDS</span>
                </div>
                ${this.bookingDraft.notes ? `
                  <div class="pt-2 border-t border-stone-200 text-stone-600 italic">Notes: "${this.bookingDraft.notes}"</div>
                ` : ''}
              </div>

              <div class="flex justify-between gap-2 pt-2">
                <button type="button" onclick="portal.goToBookingStep(4)" class="px-4 py-3 rounded-xl bg-stone-100 text-stone-700 font-bold text-xs">← Edit</button>
                <button type="button" id="wiz-submit-btn" onclick="portal.submitBookingWizard()"
                        class="flex-1 px-4 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md">
                  Step 6: Submit Appointment Request ✓
                </button>
              </div>
            </div>
          ` : this.renderBookingConfirmation()}
        </div>
      </div>
    `;
  },

  renderBookingConfirmation() {
    const apt = this.confirmedBooking?.appointment || {};
    const pat = this.confirmedBooking?.patient || this.currentPatient || {};
    const waText = encodeURIComponent(
      `Hello Dr. Rama Lakshmi, I have booked an appointment (${apt.id || 'ONLINE'}) on ${apt.date} at ${apt.time} for ${apt.reason}. Patient: ${pat.name} (${pat.phone}).`
    );

    return `
      <div class="text-center space-y-5 py-2">
        <div class="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
          <i data-lucide="check-circle" class="w-10 h-10"></i>
        </div>
        <div>
          <span class="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Appointment Request Confirmed
          </span>
          <h2 class="text-xl sm:text-2xl font-black text-stone-900 mt-2">See You at Jaya Dental Clinic!</h2>
          <p class="text-xs text-stone-500 mt-1">Booking Reference: <strong class="font-mono text-maroon-900">${apt.id || 'ONLINE'}</strong></p>
        </div>

        <div class="bg-stone-50 rounded-2xl p-4 border border-stone-200 text-left text-xs space-y-2">
          <div class="flex justify-between"><span class="text-stone-500">Patient:</span><strong>${pat.name} (${pat.phone})</strong></div>
          <div class="flex justify-between"><span class="text-stone-500">Date & Slot:</span><strong>${apt.date} at ${apt.time}</strong></div>
          <div class="flex justify-between"><span class="text-stone-500">Service:</span><strong class="text-maroon-900">${apt.reason}</strong></div>
          <div class="pt-2 border-t border-stone-200 text-[11px] text-stone-500">
            📍 21, Aryagowda Rd, West Mambalam, Chennai 600033
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-bold">
          <a href="https://wa.me/919884065060?text=${waText}" target="_blank" rel="noopener noreferrer"
             class="px-4 py-3 rounded-xl bg-emerald-600 text-white flex items-center justify-center space-x-1.5">
            <i data-lucide="message-circle" class="w-4 h-4"></i>
            <span>Confirm on WhatsApp</span>
          </a>
          <button type="button" onclick="portal.navTo('appointments')"
                  class="px-4 py-3 rounded-xl bg-maroon-800 text-white flex items-center justify-center space-x-1.5">
            <i data-lucide="calendar" class="w-4 h-4"></i>
            <span>View My Appointments</span>
          </button>
        </div>
      </div>
    `;
  },

  // ---------------------------------------------------------------------------
  // 4. AUTHENTICATED MOBILE & DESKTOP PATIENT PORTAL DASHBOARD
  // ---------------------------------------------------------------------------
  renderDashboard(container) {
    const p = this.currentPatient;
    const data = this.dashboardData || {
      upcomingAppointments: [],
      previousAppointments: [],
      treatmentPlans: [],
      invoices: [],
      payments: [],
      followUps: [],
      summary: { outstandingBalance: 0, totalPaid: 0 }
    };

    container.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-5">
        
        <!-- Patient Header Card -->
        <div class="bg-gradient-to-r from-maroon-900 via-maroon-800 to-maroon-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-maroon-700">
          <div class="flex items-center space-x-3">
            <img src="/assets/dr-rama-lakshmi.jpg" alt="Dr. K. Rama Lakshmi" class="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl object-cover object-top border-2 border-rose-300/80 shrink-0">
            <div class="min-w-0">
              <div class="flex items-center space-x-2">
                <span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-rose-500/20 text-rose-200 uppercase border border-rose-400/30">Patient Portal</span>
                <span class="text-[11px] text-rose-200 font-mono">${p.id}</span>
              </div>
              <h1 class="text-lg sm:text-2xl font-black tracking-tight truncate">${p.name}</h1>
              <p class="text-[11px] text-rose-100">${p.phone} • Helpline: <a href="tel:9884065060" class="underline font-bold !min-h-0">9884065060</a></p>
            </div>
          </div>

          <div class="flex items-center gap-2 w-full sm:w-auto">
            <button type="button" onclick="portal.startBookingWizard()"
                    class="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-maroon-900 hover:bg-rose-50 shadow-sm flex items-center justify-center space-x-1.5">
              <i data-lucide="calendar-plus" class="w-4 h-4 text-maroon-700"></i>
              <span>Book Visit</span>
            </button>
            <button type="button" onclick="portal.logout()"
                    class="px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center space-x-1">
              <i data-lucide="log-out" class="w-4 h-4"></i>
              <span>Logout</span>
            </button>
          </div>
        </div>

        <!-- Desktop Subnav Tabs (Hidden on mobile < lg since Sticky Bottom Nav handles Home/Appointments/Bills/Profile) -->
        <div class="hidden lg:flex items-center space-x-1.5 bg-white/95 p-2 rounded-2xl shadow-md border border-maroon-100 text-xs font-bold">
          ${[
            ['home', 'layout-dashboard', 'Home Dashboard'],
            ['appointments', 'calendar', `Appointments (${data.upcomingAppointments.length})`],
            ['bills', 'receipt', `Bills & Payments (${data.invoices.length})`],
            ['estimates', 'file-check', `Treatment Plans (${data.treatmentPlans.length})`],
            ['profile', 'user-cog', 'Profile & Password']
          ].map(([id, icon, label]) => `
            <button type="button" onclick="portal.setTab('${id}')"
                    class="px-4 py-2 rounded-xl flex items-center space-x-1.5 transition-all ${this.activeTab === id ? 'bg-maroon-700 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'}">
              <i data-lucide="${icon}" class="w-4 h-4"></i>
              <span>${label}</span>
            </button>
          `).join('')}
        </div>

        <div>
          ${this.renderDashboardContent(data)}
        </div>

      </div>
    `;
  },

  renderDashboardContent(data) {
    if (this.activeTab === 'home') return this.renderDashboardHome(data);
    if (this.activeTab === 'appointments') return this.renderAppointmentsTab(data);
    if (this.activeTab === 'bills') return this.renderBillsTab(data);
    if (this.activeTab === 'estimates') return this.renderEstimatesTab(data);
    if (this.activeTab === 'profile') return this.renderProfileTab();
    return this.renderDashboardHome(data);
  },

  // 7 Clean Mobile Dashboard Cards Required by Part 14B
  renderDashboardHome(data) {
    const p = this.currentPatient;
    const nextApt = data.upcomingAppointments[0];
    const outstanding = data.summary?.outstandingBalance ?? data.invoices.reduce((s, i) => s + (parseFloat(i.balance) || 0), 0);
    const totalPaid = data.summary?.totalPaid ?? data.payments.reduce((s, pay) => s + (parseFloat(pay.amount) || 0), 0);
    const activePlan = data.treatmentPlans[0];

    return `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        
        <!-- 1. Upcoming Appointment Card -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex items-center justify-between font-bold text-stone-400 uppercase tracking-wider text-[10px]">
              <span>1. Upcoming Appointment</span>
              <i data-lucide="calendar" class="w-4 h-4 text-maroon-700"></i>
            </div>
            ${nextApt ? `
              <div class="text-base font-black text-stone-900">${nextApt.date} at ${nextApt.time}</div>
              <div class="text-stone-600 font-medium">${nextApt.reason}</div>
              <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-mint-100 text-mint-800">${nextApt.status}</span>
            ` : `<p class="text-stone-500 py-2">No upcoming visit scheduled.</p>`}
          </div>
          <button type="button" onclick="portal.navTo('appointments')" class="text-maroon-800 font-bold hover:underline text-left !min-h-0">
            Manage Appointments →
          </button>
        </div>

        <!-- 2. Book Appointment Card -->
        <div class="bg-gradient-to-br from-rose-50 to-white rounded-2xl sm:rounded-3xl p-5 border border-rose-200 shadow-xs space-y-3 flex flex-col justify-between">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between font-bold text-maroon-800 uppercase tracking-wider text-[10px]">
              <span>2. Book Appointment</span>
              <i data-lucide="calendar-plus" class="w-4 h-4 text-maroon-700"></i>
            </div>
            <div class="text-base font-black text-stone-900">Schedule a Clinic Visit</div>
            <p class="text-stone-600">Use our simple 6-step mobile booking flow to choose service, date, and open time slot.</p>
          </div>
          <button type="button" onclick="portal.startBookingWizard()"
                  class="w-full py-2.5 rounded-xl bg-maroon-800 text-white font-bold hover:bg-maroon-900 shadow-xs">
            Book Appointment Now
          </button>
        </div>

        <!-- 3. Outstanding Bills Card -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between font-bold text-stone-400 uppercase tracking-wider text-[10px]">
              <span>3. Outstanding Bills</span>
              <i data-lucide="receipt" class="w-4 h-4 text-rose-600"></i>
            </div>
            <div class="text-2xl font-black font-mono ${outstanding > 0 ? 'text-rose-700' : 'text-emerald-700'}">
              ₹${outstanding.toLocaleString()}
            </div>
            <p class="text-stone-500">${outstanding > 0 ? 'Pay securely online via Razorpay (UPI, Card, NetBanking).' : 'All clinic bills are settled in full.'}</p>
          </div>
          <button type="button" onclick="portal.navTo('bills')" class="text-maroon-800 font-bold hover:underline text-left !min-h-0">
            ${outstanding > 0 ? 'View Bills & Pay Now →' : 'View Invoices & Receipts →'}
          </button>
        </div>

        <!-- 4. Payment History Card -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between font-bold text-stone-400 uppercase tracking-wider text-[10px]">
              <span>4. Payment History</span>
              <i data-lucide="credit-card" class="w-4 h-4 text-emerald-600"></i>
            </div>
            <div class="text-base font-black text-stone-900">${data.payments.length} Verified Payments</div>
            <div class="font-mono font-bold text-emerald-700">Total Paid: ₹${totalPaid.toLocaleString()}</div>
          </div>
          <button type="button" onclick="portal.navTo('bills')" class="text-maroon-800 font-bold hover:underline text-left !min-h-0">
            Download Payment Receipts →
          </button>
        </div>

        <!-- 5. Treatment Information Card -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between font-bold text-stone-400 uppercase tracking-wider text-[10px]">
              <span>5. Treatment Information</span>
              <i data-lucide="file-text" class="w-4 h-4 text-amber-600"></i>
            </div>
            ${activePlan ? `
              <div class="text-base font-black text-stone-900">₹${activePlan.finalEstimatedAmount.toLocaleString()} Estimate</div>
              <div class="text-stone-600">${activePlan.procedures.length} procedure(s) • ${activePlan.status}</div>
            ` : `<p class="text-stone-500 py-2">No shared treatment estimates on file yet.</p>`}
          </div>
          <button type="button" onclick="portal.setTab('estimates')" class="text-maroon-800 font-bold hover:underline text-left !min-h-0">
            Review Treatment Plans →
          </button>
        </div>

        <!-- 6. Follow-up Reminders Card -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 border border-stone-200 shadow-xs space-y-3 flex flex-col justify-between">
          <div class="space-y-1.5">
            <div class="flex items-center justify-between font-bold text-stone-400 uppercase tracking-wider text-[10px]">
              <span>6. Follow-Up Reminders</span>
              <i data-lucide="bell-ring" class="w-4 h-4 text-purple-600"></i>
            </div>
            ${data.followUps.length > 0 ? `
              <div class="text-base font-black text-stone-900">${data.followUps.length} Active Recall(s)</div>
              <p class="text-stone-600">${data.followUps[0].category} on ${data.followUps[0].scheduledDate}</p>
            ` : `<p class="text-stone-500 py-2">No follow-up checkups currently pending.</p>`}
          </div>
          <span class="text-[11px] text-stone-400">Approved by Dr. K. Rama Lakshmi</span>
        </div>

        <!-- 7. Patient Profile Card -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 border border-stone-200 shadow-xs space-y-3 md:col-span-2 lg:col-span-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div class="font-bold text-stone-400 uppercase tracking-wider text-[10px]">7. Patient Profile</div>
            <div class="text-sm font-black text-stone-900 mt-0.5">${p.name} • ${p.phone}</div>
            <div class="text-stone-500">${p.address || 'Add your residential address'} • ${p.email || 'Add email'}</div>
          </div>
          <button type="button" onclick="portal.navTo('profile')" class="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold">
            Edit Profile & Password →
          </button>
        </div>

      </div>
    `;
  },

  renderAppointmentsTab(data) {
    return `
      <div class="space-y-5 text-xs">
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-base sm:text-lg font-black text-stone-900">Your Appointments</h2>
            <p class="text-stone-500">Book a new visit, view upcoming timings, reschedule, or cancel.</p>
          </div>
          <button type="button" onclick="portal.startBookingWizard()"
                  class="w-full sm:w-auto px-4 py-2.5 rounded-xl font-bold bg-maroon-800 text-white hover:bg-maroon-900 shadow-xs">
            + Book Appointment
          </button>
        </div>

        <div class="space-y-3">
          <h3 class="font-bold uppercase tracking-wider text-rose-100 text-[11px]">Upcoming Appointments</h3>
          ${data.upcomingAppointments.length === 0 ? `
            <div class="bg-white rounded-2xl p-6 text-center text-stone-500 border border-stone-200">
              No upcoming appointments. Tap "Book Appointment" above to pick a slot.
            </div>
          ` : data.upcomingAppointments.map(apt => `
            <div class="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-xs space-y-3">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="text-sm font-black text-stone-900">${apt.date} at ${apt.time}</div>
                  <div class="text-stone-600 font-medium mt-0.5">${apt.reason}</div>
                  <div class="text-[11px] text-stone-400">${apt.doctor || 'Dr. K. Rama Lakshmi'}</div>
                </div>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-mint-100 text-mint-800">${apt.status}</span>
              </div>
              <div class="flex flex-wrap gap-2 pt-1">
                <a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033"
                   target="_blank" rel="noopener noreferrer"
                   class="px-3 py-2 rounded-xl font-bold bg-maroon-50 text-maroon-800 border border-maroon-200">
                  Directions
                </a>
                <button type="button" onclick="portal.openRescheduleRequestModal('${apt.id}')" class="px-3 py-2 rounded-xl font-bold bg-stone-100 text-stone-700">
                  Reschedule
                </button>
                <button type="button" onclick="portal.openCancelRequestModal('${apt.id}')" class="px-3 py-2 rounded-xl font-bold bg-rose-50 text-rose-700">
                  Cancel
                </button>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="space-y-2.5">
          <h3 class="font-bold uppercase tracking-wider text-rose-100 text-[11px]">Past Visits</h3>
          ${data.previousAppointments.length === 0 ? `
            <div class="bg-white/90 rounded-2xl p-4 text-stone-500">No past visit records yet.</div>
          ` : data.previousAppointments.map(apt => `
            <div class="bg-white rounded-2xl p-4 border border-stone-200 flex items-center justify-between gap-2">
              <div>
                <div class="font-bold text-stone-900">${apt.date} — ${apt.reason}</div>
                <div class="text-[11px] text-stone-500">${apt.clinicalNotes || 'Completed'}</div>
              </div>
              <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-stone-200 text-stone-700">${apt.status}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  // Mobile Bill View + Online Razorpay Payment + Payment History
  renderBillsTab(data) {
    return `
      <div class="space-y-5 text-xs">
        
        ${this.lastPaymentConfirmation ? `
          <div class="bg-emerald-50 border-2 border-emerald-400 rounded-2xl sm:rounded-3xl p-5 space-y-3 shadow-md">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center space-x-2.5">
                <div class="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <i data-lucide="check-circle" class="w-6 h-6"></i>
                </div>
                <div>
                  <span class="text-[10px] font-black uppercase text-emerald-800">Payment Verified</span>
                  <h3 class="text-base font-black text-stone-900">₹${this.lastPaymentConfirmation.amount.toLocaleString()} Paid Successfully</h3>
                </div>
              </div>
              <button type="button" onclick="portal.lastPaymentConfirmation=null; portal.render();" class="p-1.5 text-stone-500">
                <i data-lucide="x" class="w-4 h-4"></i>
              </button>
            </div>
            <div class="p-3 bg-white rounded-xl border border-emerald-200 space-y-1">
              <div class="flex justify-between"><span>Receipt #:</span><strong>${this.lastPaymentConfirmation.receiptNumber}</strong></div>
              <div class="flex justify-between"><span>Transaction Reference:</span><strong class="font-mono">${this.lastPaymentConfirmation.referenceNumber}</strong></div>
              <div class="flex justify-between"><span>Payment Method:</span><strong>${this.lastPaymentConfirmation.paymentMethod}</strong></div>
            </div>
            <button type="button" onclick="portal.downloadReceipt('${this.lastPaymentConfirmation.id}')"
                    class="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-700 text-white font-bold">
              Download Official Receipt PDF
            </button>
          </div>
        ` : ''}

        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-base sm:text-lg font-black text-stone-900">Your Clinic Bills & Payments</h2>
            <p class="text-stone-500">Pay directly via Google Pay UPI (<strong class="font-mono text-maroon-800">dentistrama-1@okicici</strong>) or Razorpay and download PDF receipts.</p>
          </div>
          <span class="px-3 py-1.5 rounded-xl font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center space-x-1.5 w-max">
            <i data-lucide="qr-code" class="w-4 h-4 text-emerald-700"></i>
            <span>GPay UPI & Razorpay Ready</span>
          </span>
        </div>

        <!-- Mobile & Desktop Bills List -->
        <div class="space-y-3">
          <h3 class="font-bold uppercase tracking-wider text-rose-100 text-[11px]">Invoices & Outstanding Balances</h3>
          ${data.invoices.length === 0 ? `
            <div class="bg-white rounded-2xl p-6 text-center text-stone-500 border border-stone-200">
              No invoices issued on your account yet.
            </div>
          ` : data.invoices.map(inv => `
            <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-3">
              <div class="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                <div>
                  <div class="text-sm font-black text-stone-900">${inv.invoiceNumber}</div>
                  <div class="text-[11px] text-stone-500">Issued: ${inv.issueDate} • Due: ${inv.dueDate}</div>
                </div>
                <span class="px-2.5 py-1 rounded-full font-bold text-[10px] ${
                  inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' :
                  inv.status === 'Partially Paid' ? 'bg-blue-100 text-blue-800' :
                  'bg-amber-100 text-amber-800'
                }">${inv.status}</span>
              </div>

              <div>
                <span class="text-[10px] uppercase font-bold text-stone-400 block">Treatment Details:</span>
                <p class="font-semibold text-stone-800 mt-0.5">${(inv.items || []).map(i => `${i.description} (Tooth ${i.toothNumber || 'Gen'})`).join(', ')}</p>
              </div>

              <div class="grid grid-cols-3 gap-2 p-3 bg-stone-50 rounded-xl border border-stone-200 text-center">
                <div>
                  <span class="text-[10px] text-stone-400 font-bold block">Total</span>
                  <span class="font-mono font-bold text-stone-900">₹${(inv.totalAmount || 0).toLocaleString()}</span>
                </div>
                <div>
                  <span class="text-[10px] text-stone-400 font-bold block">Paid</span>
                  <span class="font-mono font-bold text-emerald-700">₹${(inv.amountPaid || 0).toLocaleString()}</span>
                </div>
                <div>
                  <span class="text-[10px] text-stone-400 font-bold block">Balance Due</span>
                  <span class="font-mono font-black ${inv.balance > 0 ? 'text-rose-700' : 'text-emerald-700'}">₹${(inv.balance || 0).toLocaleString()}</span>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button type="button" onclick="portal.downloadInvoice('${inv.id}')"
                        class="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold flex items-center justify-center space-x-1.5">
                  <i data-lucide="file-down" class="w-4 h-4"></i>
                  <span>Download Invoice</span>
                </button>
                ${inv.balance > 0 ? `
                  <button type="button" onclick="portal.payWithRazorpay('${inv.id}', ${inv.balance})"
                          class="btn-razorpay px-4 py-2.5 rounded-xl font-bold flex items-center justify-center space-x-1.5">
                    <i data-lucide="zap" class="w-4 h-4 text-amber-300"></i>
                    <span>Pay Now ₹${inv.balance.toLocaleString()}</span>
                  </button>
                ` : `
                  <div class="px-4 py-2.5 rounded-xl bg-emerald-50 text-emerald-800 font-bold flex items-center justify-center space-x-1.5 border border-emerald-200">
                    <i data-lucide="check-circle" class="w-4 h-4"></i>
                    <span>Settled in Full</span>
                  </div>
                `}
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Payment History -->
        <div class="space-y-3">
          <h3 class="font-bold uppercase tracking-wider text-rose-100 text-[11px]">Payment History</h3>
          ${data.payments.length === 0 ? `
            <div class="bg-white rounded-2xl p-5 text-center text-stone-500 border border-stone-200">No payments recorded yet.</div>
          ` : data.payments.map(pay => `
            <div class="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div class="flex items-center space-x-2">
                  <span class="font-bold text-stone-900">${pay.receiptNumber}</span>
                  <span class="px-2 py-0.5 rounded text-[10px] bg-maroon-50 text-maroon-800 border border-maroon-200 font-bold">${pay.paymentMethod}</span>
                </div>
                <div class="text-[11px] text-stone-500 mt-0.5">Date: ${new Date(pay.paymentDate).toLocaleDateString()} • Ref: <span class="font-mono">${pay.referenceNumber}</span></div>
              </div>
              <div class="flex items-center justify-between sm:justify-end gap-3">
                <span class="text-sm font-black font-mono text-emerald-700">₹${(pay.amount || 0).toLocaleString()}</span>
                <button type="button" onclick="portal.downloadReceipt('${pay.id}')"
                        class="px-3.5 py-2 rounded-xl bg-maroon-50 text-maroon-900 border border-maroon-200 font-bold flex items-center space-x-1">
                  <i data-lucide="download" class="w-3.5 h-3.5"></i>
                  <span>Receipt</span>
                </button>
              </div>
            </div>
          `).join('')}
        </div>

      </div>
    `;
  },

  renderEstimatesTab(data) {
    return `
      <div class="space-y-4 text-xs">
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <h2 class="text-base sm:text-lg font-black text-stone-900">Treatment Plans & Estimates</h2>
            <p class="text-stone-500">Review treatment plans shared by Dr. K. Rama Lakshmi.</p>
          </div>
          <button type="button" onclick="portal.navTo('bills')" class="px-3.5 py-2 rounded-xl bg-stone-100 font-bold text-stone-700">Go to Bills →</button>
        </div>

        ${data.treatmentPlans.length === 0 ? `
          <div class="bg-white rounded-2xl p-8 text-center text-stone-500 border border-stone-200">No treatment plans shared with you yet.</div>
        ` : data.treatmentPlans.map(plan => `
          <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
            <div class="flex items-start justify-between flex-wrap gap-2 border-b border-stone-100 pb-3">
              <div>
                <div class="font-black text-sm text-maroon-900">${plan.id} • ${plan.status}</div>
                <div class="text-[11px] text-stone-500">Issued: ${plan.creationDate} • Valid Until: ${plan.validUntil}</div>
              </div>
              <button type="button" onclick="pdfGen.generateTreatmentEstimatePdf(portal.currentPatient, ${JSON.stringify(plan).replace(/"/g, '&quot;')})"
                      class="px-3 py-2 rounded-xl bg-stone-100 font-bold text-stone-800">
                Download Estimate PDF
              </button>
            </div>

            <div class="space-y-2">
              ${(plan.procedures || []).map(proc => `
                <div class="p-3 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between gap-2">
                  <div>
                    <div class="font-bold text-stone-900">Tooth ${proc.toothNumber}: ${proc.recommendedProcedure}</div>
                    <div class="text-[11px] text-stone-500">${proc.diagnosis}</div>
                  </div>
                  <span class="font-mono font-bold text-stone-900">₹${(proc.estimatedTotal || 0).toLocaleString()}</span>
                </div>
              `).join('')}
            </div>

            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-stone-100">
              <div class="font-black text-base text-stone-900">Estimated Total: ₹${(plan.finalEstimatedAmount || 0).toLocaleString()}</div>
              ${plan.status !== 'Accepted' && plan.status !== 'Declined' ? `
                <div class="flex gap-2">
                  <button type="button" onclick="portal.openAcceptModal('${plan.id}')" class="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold">Accept Plan</button>
                  <button type="button" onclick="portal.openDeclineModal('${plan.id}')" class="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-stone-100 text-stone-700 font-bold">Decline</button>
                </div>
              ` : `<span class="font-bold text-emerald-700">Status: ${plan.status}</span>`}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  },

  copyText(text, label = 'Copied') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => UI.toast(`${label}: ${text}`, 'success')).catch(() => UI.toast(text, 'info'));
    } else {
      UI.toast(`${label}: ${text}`, 'info');
    }
  },

  switchPayModalTab(tab) {
    const upiPanel = document.getElementById('pay-panel-upi');
    const rzpPanel = document.getElementById('pay-panel-rzp');
    const upiBtn = document.getElementById('pay-tab-upi');
    const rzpBtn = document.getElementById('pay-tab-rzp');
    const modeInput = document.getElementById('active-pay-mode');
    if (modeInput) modeInput.value = tab;

    if (upiPanel) upiPanel.classList.toggle('hidden', tab !== 'upi');
    if (rzpPanel) rzpPanel.classList.toggle('hidden', tab !== 'rzp');
    if (upiBtn) upiBtn.className = `py-2.5 px-3 rounded-xl font-bold text-xs transition-all ${tab === 'upi' ? 'bg-white text-maroon-900 shadow-xs' : 'text-stone-600'}`;
    if (rzpBtn) rzpBtn.className = `py-2.5 px-3 rounded-xl font-bold text-xs transition-all ${tab === 'rzp' ? 'bg-white text-maroon-900 shadow-xs' : 'text-stone-600'}`;
  },

  // Mobile Checkout Flow: Direct Google Pay UPI QR (dentistrama-1@okicici) + Razorpay Checkout
  async payWithRazorpay(invoiceId, amount) {
    if (!this.currentPatient) return;
    const patient = this.currentPatient;
    const invObj = (this.dashboardData?.invoices || []).find(i => i.id === invoiceId);
    const invLabel = invObj?.invoiceNumber || invoiceId || 'Dental Bill';

    try {
      const [qrData, order] = await Promise.all([
        API.getUpiQr(amount, `Jaya Dental ${invLabel}`),
        API.createRazorpayOrder({ invoiceId, patientId: patient.id, amount })
      ]);

      const modalHtml = `
        <div class="space-y-4 text-xs">
          <input type="hidden" id="active-pay-mode" value="upi">

          <!-- Header -->
          <div class="p-4 rounded-2xl bg-gradient-to-r from-[#0C2340] to-[#800020] text-white flex items-center justify-between">
            <div>
              <div class="font-black text-sm">Jaya Dental Clinic Checkout</div>
              <p class="text-[11px] text-rose-100">Dr. K. Rama Lakshmi • ${invLabel}</p>
            </div>
            <div class="text-right">
              <span class="text-[10px] uppercase text-rose-200 block">Amount Due</span>
              <span class="text-lg font-black font-mono">₹${amount.toLocaleString()}</span>
            </div>
          </div>

          <!-- Switcher: Google Pay UPI QR vs Razorpay -->
          <div class="grid grid-cols-2 p-1 bg-stone-100 rounded-xl gap-1">
            <button type="button" id="pay-tab-upi" onclick="portal.switchPayModalTab('upi')"
                    class="py-2.5 px-3 rounded-xl font-bold text-xs transition-all bg-white text-maroon-900 shadow-xs">
              Google Pay / UPI QR
            </button>
            <button type="button" id="pay-tab-rzp" onclick="portal.switchPayModalTab('rzp')"
                    class="py-2.5 px-3 rounded-xl font-bold text-xs transition-all text-stone-600">
              Razorpay (${order.liveMode ? 'Live' : 'Cards/NetBanking'})
            </button>
          </div>

          <!-- TAB 1: DIRECT GOOGLE PAY / UPI QR -->
          <div id="pay-panel-upi" class="space-y-3">
            <div class="p-4 bg-stone-50 rounded-2xl border border-stone-200 text-center space-y-2.5">
              <div class="text-[11px] font-bold text-stone-700">Scan with Google Pay, PhonePe, Paytm, or BHIM</div>
              <div class="inline-block p-2.5 bg-white rounded-2xl border border-maroon-200 shadow-xs mx-auto">
                ${qrData.qrSvg}
              </div>
              <div class="flex items-center justify-center space-x-2">
                <span class="font-mono font-black text-maroon-900 text-xs bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">${qrData.vpa}</span>
                <button type="button" onclick="portal.copyText('${qrData.vpa}', 'UPI ID copied')"
                        class="!min-h-0 px-2.5 py-1.5 rounded-lg bg-white border border-stone-300 text-[11px] font-bold text-stone-700 hover:bg-stone-100">
                  Copy UPI
                </button>
              </div>
              <a href="${qrData.upiUri}"
                 class="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center space-x-1.5 shadow-sm">
                <i data-lucide="smartphone" class="w-4 h-4"></i>
                <span>Open Google Pay / UPI App (₹${amount.toLocaleString()})</span>
              </a>
            </div>

            <div class="space-y-2">
              <label class="block font-bold text-stone-700">Paid via UPI? Enter 12-Digit UTR / Transaction ID *</label>
              <input type="text" id="upi-utr-input" placeholder="e.g. 432198765432"
                     class="w-full p-2.5 rounded-xl border border-stone-300 font-mono font-semibold text-sm">
              <select id="upi-app-select" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
                <option value="Google Pay UPI">Google Pay (GPay)</option>
                <option value="PhonePe UPI">PhonePe</option>
                <option value="Paytm UPI">Paytm</option>
                <option value="BHIM / Bank UPI">BHIM / Other UPI App</option>
              </select>
            </div>
          </div>

          <!-- TAB 2: RAZORPAY CHECKOUT -->
          <div id="pay-panel-rzp" class="hidden space-y-3">
            <div class="space-y-2">
              <label class="block font-bold text-stone-700">Choose Razorpay Method:</label>
              <label class="flex items-center space-x-3 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <input type="radio" name="rzpMethod" value="Razorpay UPI (Google Pay / PhonePe)" checked class="text-maroon-700">
                <div class="flex-1">
                  <div class="font-bold text-stone-900">UPI (GPay / PhonePe / Paytm)</div>
                  <div class="text-[10px] text-stone-500">Settles via Razorpay Merchant Account</div>
                </div>
              </label>
              <label class="flex items-center space-x-3 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <input type="radio" name="rzpMethod" value="Razorpay Card (Visa / Mastercard / RuPay)" class="text-maroon-700">
                <div class="flex-1">
                  <div class="font-bold text-stone-900">Credit / Debit Card</div>
                  <div class="text-[10px] text-stone-500">Visa, MasterCard, RuPay</div>
                </div>
              </label>
              <label class="flex items-center space-x-3 p-3 rounded-xl border border-stone-200 bg-stone-50 cursor-pointer">
                <input type="radio" name="rzpMethod" value="Razorpay Net Banking" class="text-maroon-700">
                <div class="flex-1">
                  <div class="font-bold text-stone-900">Net Banking</div>
                  <div class="text-[10px] text-stone-500">ICICI, HDFC, SBI, Axis & more</div>
                </div>
              </label>
            </div>
            <div class="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] space-y-1">
              <div class="flex justify-between"><span>Order Ref:</span><span class="font-mono">${order.orderId}</span></div>
              <div class="flex justify-between"><span>Mode:</span><strong>${order.liveMode ? 'Razorpay Live Gateway' : 'Test Mode (Use Google Pay QR tab for direct real UPI)'}</strong></div>
            </div>
          </div>
        </div>
      `;

      UI.modal({
        title: 'Pay Jaya Dental Clinic',
        bodyHtml: modalHtml,
        confirmText: `Confirm Payment ₹${amount.toLocaleString()}`,
        onConfirm: async () => {
          const activeMode = document.getElementById('active-pay-mode')?.value || 'upi';

          if (activeMode === 'upi') {
            const utr = document.getElementById('upi-utr-input')?.value.trim() || '';
            const upiApp = document.getElementById('upi-app-select')?.value || 'Google Pay UPI';
            if (utr.length < 6) {
              UI.toast('Please complete payment on GPay first and enter the UPI UTR / Transaction ID.', 'warning');
              return true;
            }
            try {
              const res = await API.confirmUpiPayment({
                invoiceId,
                patientId: patient.id,
                amount,
                utrNumber: utr,
                upiApp
              });
              portal.lastPaymentConfirmation = res.payment;
              UI.toast(`Google Pay payment of ₹${amount.toLocaleString()} recorded! Receipt ${res.payment.receiptNumber} ready.`, 'success');
              await portal.loadDashboardData();
              portal.render();
            } catch (e) {
              UI.toast(e.message || 'Could not record UPI payment', 'error');
              return true;
            }
            return;
          }

          // Razorpay Mode (Live SDK if live keys configured, else Test Mode)
          if (order.liveMode && typeof window.Razorpay === 'function') {
            const rzp = new window.Razorpay({
              key: order.keyId,
              amount: order.amount,
              currency: order.currency,
              name: order.merchantName,
              description: `Invoice ${invLabel}`,
              order_id: order.orderId,
              prefill: { name: patient.name, email: patient.email || '', contact: patient.phone || '' },
              theme: { color: '#800020' },
              handler: async (response) => {
                try {
                  const res = await API.verifyRazorpayPayment({
                    invoiceId,
                    patientId: patient.id,
                    amount,
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                    paymentMethod: 'Razorpay Online'
                  });
                  portal.lastPaymentConfirmation = res.payment;
                  UI.toast(`Payment verified! Receipt ${res.payment.receiptNumber} generated.`, 'success');
                  await portal.loadDashboardData();
                  portal.render();
                } catch (err) {
                  UI.toast(err.message || 'Razorpay signature verification failed', 'error');
                }
              }
            });
            rzp.open();
            return;
          }

          const methodRadio = document.querySelector('input[name="rzpMethod"]:checked');
          const chosenMethod = methodRadio ? methodRadio.value : 'Razorpay UPI';

          try {
            const res = await API.verifyRazorpayPayment({
              invoiceId,
              patientId: patient.id,
              amount,
              razorpay_order_id: order.orderId,
              razorpay_payment_id: `pay_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`,
              razorpay_signature: `sig_${Math.random().toString(36).substring(2, 10)}`,
              paymentMethod: chosenMethod
            });

            portal.lastPaymentConfirmation = res.payment;
            UI.toast(`Payment of ₹${amount.toLocaleString()} Verified! Receipt ${res.payment.receiptNumber} ready.`, 'success');
            await portal.loadDashboardData();
            portal.render();
          } catch (e) {
            UI.toast('Razorpay payment verification failed', 'error');
          }
        }
      });
    } catch (err) {
      UI.toast(err.message || 'Unable to start payment checkout', 'error');
    }
  },

  // Patient Profile: Registered Info + Update Contact/Address + Change Password + Logout
  renderProfileTab() {
    const p = this.currentPatient;

    return `
      <div class="max-w-2xl space-y-5 text-xs">
        
        <!-- Registered Details & Logout -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h2 class="text-base sm:text-lg font-black text-stone-900">Your Registered Information</h2>
              <p class="text-stone-500">Patient ID: <strong class="font-mono text-maroon-900">${p.id}</strong></p>
            </div>
            <button type="button" onclick="portal.logout()" class="px-3.5 py-2 rounded-xl bg-rose-50 text-rose-700 font-bold border border-rose-200">
              Log Out
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-stone-50 p-3.5 rounded-2xl border border-stone-200">
            <div><span class="text-stone-400 block text-[10px] uppercase font-bold">Full Name</span><strong>${p.name}</strong></div>
            <div><span class="text-stone-400 block text-[10px] uppercase font-bold">Age / Gender</span><strong>${p.age || '—'} yrs / ${p.gender || '—'}</strong></div>
            <div class="sm:col-span-2"><span class="text-stone-400 block text-[10px] uppercase font-bold">Clinical Alerts (Doctor Read-Only)</span><strong>${p.medicalAlerts || 'None recorded'}</strong></div>
          </div>
        </div>

        <!-- Update Contact & Address Form -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
          <h3 class="text-base font-black text-stone-900">Update Contact Details & Address</h3>
          <form onsubmit="portal.saveContactDetails(event)" class="space-y-3.5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block font-bold text-stone-600 mb-1">Mobile Phone *</label>
                <input type="tel" id="prof-phone" value="${p.phone || ''}" required class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
              </div>
              <div>
                <label class="block font-bold text-stone-600 mb-1">Email Address</label>
                <input type="email" id="prof-email" value="${p.email || ''}" class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
              </div>
            </div>
            <div>
              <label class="block font-bold text-stone-600 mb-1">Home Address</label>
              <textarea id="prof-address" rows="2" class="w-full p-2.5 rounded-xl border border-stone-300">${p.address || ''}</textarea>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block font-bold text-stone-600 mb-1">Emergency Contact Name</label>
                <input type="text" id="prof-emg-name" value="${p.emergencyContactName || ''}" class="w-full p-2.5 rounded-xl border border-stone-300">
              </div>
              <div>
                <label class="block font-bold text-stone-600 mb-1">Emergency Contact Phone</label>
                <input type="tel" id="prof-emg-phone" value="${p.emergencyContactPhone || ''}" class="w-full p-2.5 rounded-xl border border-stone-300">
              </div>
            </div>
            <label class="flex items-center space-x-2 p-3 bg-stone-50 rounded-xl border border-stone-200 cursor-pointer">
              <input type="checkbox" id="prof-optout" ${p.portalOptOut ? 'checked' : ''} class="text-maroon-700">
              <span class="font-semibold text-stone-700">Opt out of non-essential recall messages</span>
            </label>
            <button type="submit" class="w-full sm:w-auto px-5 py-3 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-white font-bold">
              Save Contact Information
            </button>
          </form>
        </div>

        <!-- Change Password / PIN -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-stone-200 shadow-xs space-y-4">
          <h3 class="text-base font-black text-stone-900">Change Password / Security PIN</h3>
          <form onsubmit="portal.changePassword(event)" class="space-y-3.5">
            <div>
              <label class="block font-bold text-stone-600 mb-1">Current Password / PIN *</label>
              <input type="password" id="prof-curr-pin" required placeholder="Enter current PIN (default: 123456)" class="w-full p-2.5 rounded-xl border border-stone-300 font-mono">
            </div>
            <div>
              <label class="block font-bold text-stone-600 mb-1">New Password / PIN (Min 4 characters) *</label>
              <input type="password" id="prof-new-pin" required minlength="4" placeholder="Enter new PIN/password" class="w-full p-2.5 rounded-xl border border-stone-300 font-mono">
            </div>
            <button type="submit" class="w-full sm:w-auto px-5 py-3 rounded-xl bg-stone-800 hover:bg-stone-900 text-white font-bold">
              Update Password
            </button>
          </form>
        </div>

      </div>
    `;
  },

  async saveContactDetails(e) {
    e.preventDefault();
    if (!this.currentPatient) return;

    try {
      const res = await API.portalUpdateContact(this.currentPatient.id, {
        phone: document.getElementById('prof-phone').value.trim(),
        email: document.getElementById('prof-email').value.trim(),
        address: document.getElementById('prof-address').value.trim(),
        emergencyContactName: document.getElementById('prof-emg-name').value.trim(),
        emergencyContactPhone: document.getElementById('prof-emg-phone').value.trim(),
        portalOptOut: document.getElementById('prof-optout').checked
      });
      this.currentPatient = res.patient;
      UI.toast('Contact information saved', 'success');
      this.render();
    } catch (err) {
      UI.toast('Failed to save contact details', 'error');
    }
  },

  async changePassword(e) {
    e.preventDefault();
    if (!this.currentPatient) return;
    const currentPin = document.getElementById('prof-curr-pin').value.trim();
    const newPin = document.getElementById('prof-new-pin').value.trim();

    try {
      await API.portalChangePassword(this.currentPatient.id, { currentPin, newPin });
      UI.toast('Password updated successfully!', 'success');
      document.getElementById('prof-curr-pin').value = '';
      document.getElementById('prof-new-pin').value = '';
    } catch (err) {
      UI.toast(err.message || 'Could not update password', 'error');
    }
  },

  openAcceptModal(planId) {
    const modalHtml = `
      <div class="space-y-4 text-xs">
        <p class="text-stone-700">Confirm acceptance of Treatment Estimate <strong>${planId}</strong>.</p>
        <textarea id="accept-notes" rows="2" placeholder="Preferred schedule or notes..." class="w-full p-2.5 rounded-xl border border-stone-200"></textarea>
        <label class="flex items-start space-x-2 p-3 bg-emerald-50 rounded-xl border border-emerald-200 cursor-pointer text-[11px] text-emerald-900">
          <input type="checkbox" id="accept-terms" required class="mt-0.5 text-emerald-700">
          <span>I accept the proposed procedures and estimated costs.</span>
        </label>
      </div>
    `;
    UI.modal({
      title: 'Accept Treatment Estimate',
      bodyHtml: modalHtml,
      confirmText: 'Confirm & Accept',
      onConfirm: async () => {
        if (!document.getElementById('accept-terms').checked) {
          UI.toast('Please tick the confirmation checkbox', 'warning');
          return true;
        }
        try {
          await API.portalDecision(planId, {
            patientId: portal.currentPatient.id,
            decision: 'Accepted',
            decisionNotes: document.getElementById('accept-notes').value,
            termsAccepted: true
          });
          UI.toast('Treatment estimate accepted!', 'success');
          await portal.loadDashboardData();
          portal.render();
        } catch (e) {
          UI.toast('Failed to accept estimate', 'error');
        }
      }
    });
  },

  openDeclineModal(planId) {
    UI.modal({
      title: 'Decline Treatment Estimate',
      bodyHtml: `<textarea id="decline-notes" rows="3" placeholder="Optional reason..." class="w-full p-2.5 rounded-xl border border-stone-200 text-xs"></textarea>`,
      confirmText: 'Decline',
      isDanger: true,
      onConfirm: async () => {
        try {
          await API.portalDecision(planId, {
            patientId: portal.currentPatient.id,
            decision: 'Declined',
            decisionNotes: document.getElementById('decline-notes').value
          });
          UI.toast('Estimate declined', 'info');
          await portal.loadDashboardData();
          portal.render();
        } catch (e) {
          UI.toast('Error updating estimate', 'error');
        }
      }
    });
  },

  openRescheduleRequestModal(aptId) {
    UI.modal({
      title: 'Request Reschedule',
      bodyHtml: `
        <div class="space-y-3 text-xs">
          <input type="date" id="resched-req-date" class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
          <select id="resched-req-time" class="w-full p-2.5 rounded-xl border border-stone-200 bg-white font-semibold">
            <option value="10:00 AM">10:00 AM</option>
            <option value="11:30 AM">11:30 AM</option>
            <option value="05:00 PM">05:00 PM</option>
            <option value="06:30 PM">06:30 PM</option>
          </select>
          <textarea id="resched-req-reason" rows="2" placeholder="Reason for reschedule..." class="w-full p-2.5 rounded-xl border border-stone-200"></textarea>
        </div>
      `,
      confirmText: 'Submit Request',
      onConfirm: async () => {
        try {
          await API.portalModifyAppointment({
            appointmentId: aptId,
            patientId: portal.currentPatient.id,
            action: 'reschedule',
            requestedDate: document.getElementById('resched-req-date').value,
            requestedTime: document.getElementById('resched-req-time').value,
            reason: document.getElementById('resched-req-reason').value
          });
          UI.toast('Reschedule request submitted', 'success');
          await portal.loadDashboardData();
          portal.render();
        } catch (e) {
          UI.toast('Error submitting reschedule request', 'error');
        }
      }
    });
  },

  openCancelRequestModal(aptId) {
    UI.modal({
      title: 'Cancel Appointment',
      bodyHtml: `<textarea id="cancel-req-reason" rows="2" placeholder="Reason for cancellation..." class="w-full p-2.5 rounded-xl border border-stone-200 text-xs"></textarea>`,
      confirmText: 'Confirm Cancellation',
      isDanger: true,
      onConfirm: async () => {
        try {
          await API.portalModifyAppointment({
            appointmentId: aptId,
            patientId: portal.currentPatient.id,
            action: 'cancel',
            reason: document.getElementById('cancel-req-reason').value
          });
          UI.toast('Appointment cancellation requested', 'info');
          await portal.loadDashboardData();
          portal.render();
        } catch (e) {
          UI.toast('Error cancelling visit', 'error');
        }
      }
    });
  },

  downloadInvoice(invoiceId) {
    const inv = (this.dashboardData?.invoices || []).find(i => i.id === invoiceId);
    if (inv) {
      pdfGen.generateInvoicePdf(this.currentPatient, inv);
    }
  },

  downloadReceipt(paymentId) {
    const pay = (this.dashboardData?.payments || []).find(p => p.id === paymentId);
    if (pay) {
      pdfGen.generatePaymentReceipt(this.currentPatient, pay);
    }
  }
};
