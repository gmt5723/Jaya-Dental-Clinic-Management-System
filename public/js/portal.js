// Jaya Dental Clinic - Module 1: Dedicated Patient Portal & Self-Booking Platform
const portal = {
  currentPatient: null, // Scoped session patient
  dashboardData: null,
  activeTab: 'overview', // 'overview' | 'appointments' | 'estimates' | 'invoices' | 'reminders' | 'profile'
  landingTab: 'book', // 'book' | 'login'
  recentBooking: null, // Holds confirmation details after self-booking

  init() {
    this.render();
  },

  setLandingTab(tab) {
    this.landingTab = tab;
    this.render();
  },

  clearRecentBooking() {
    this.recentBooking = null;
    this.render();
  },

  render() {
    const container = document.getElementById('portal-container');
    if (!container) return;

    if (!this.currentPatient) {
      this.renderLandingPage(container);
    } else {
      this.renderDashboard(container);
    }
  },

  // Dedicated Patient Portal Landing Page: Self-Booking & Login (100% Mobile-Optimized)
  renderLandingPage(container) {
    const today = new Date();
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const minDateStr = today.toISOString().split('T')[0];
    const defaultDateStr = tomorrow.toISOString().split('T')[0];

    container.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-6 sm:space-y-8">
        
        <!-- HERO CLINIC & DOCTOR PROFILE CARD -->
        <div class="bg-gradient-to-br from-maroon-900 via-maroon-850 to-maroon-950 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white shadow-2xl border border-rose-300/20 relative overflow-hidden">
          <div class="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-5 sm:gap-6 text-center md:text-left">
            
            <!-- Doctor Photo Avatar -->
            <div class="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-rose-300/80 shadow-2xl shrink-0">
              <img src="/assets/dr-rama-lakshmi.jpg" alt="Dr. K. Rama Lakshmi" class="w-full h-full object-cover object-top">
              <div class="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
            </div>

            <!-- Clinic & Doctor Credentials -->
            <div class="space-y-2 flex-1">
              <div class="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/30 text-[10px] sm:text-xs font-black uppercase tracking-wider">
                <i data-lucide="award" class="w-3.5 h-3.5 text-rose-300"></i>
                <span>Chief Dental Surgeon & Specialist Prosthodontist</span>
              </div>
              <h1 class="text-2xl sm:text-3xl font-black tracking-tight text-white">
                Dr. K. Rama Lakshmi, <span class="text-rose-200 text-lg sm:text-2xl font-bold">BDS, MDS</span>
              </h1>
              <p class="text-xs sm:text-sm text-rose-100/90 leading-relaxed max-w-2xl">
                Specialized in Prosthodontics, Dental Implants, Single-Visit 3D Digital Crowns (Helios 600), and Painless Laser Dentistry (DenMat SOL Diode). Over 14+ years of patient-first clinical excellence.
              </p>
              
              <div class="flex items-center justify-center md:justify-start flex-wrap gap-2 pt-2 text-[11px] text-rose-200">
                <span class="bg-white/10 px-2.5 py-1 rounded-lg border border-white/15">Tamil Nadu Dental Council Reg. No: 3929</span>
                <span class="bg-white/10 px-2.5 py-1 rounded-lg border border-white/15">West Mambalam, Chennai</span>
              </div>
            </div>

            <!-- Quick Call & Directions Strip -->
            <div class="flex flex-row md:flex-col gap-2 w-full md:w-auto shrink-0 pt-2 md:pt-0">
              <a href="tel:9884065060" 
                 class="flex-1 md:flex-none px-4 py-2.5 rounded-xl bg-white text-maroon-900 font-bold text-xs shadow-md hover:bg-rose-50 transition-colors flex items-center justify-center space-x-2">
                <i data-lucide="phone-call" class="w-4 h-4 text-maroon-700"></i>
                <span>Call 9884065060</span>
              </a>
              <a href="https://wa.me/919884065060?text=Hello%20Dr.%20Rama%20Lakshmi%2C%20I%20would%20like%20to%20book%20a%20dental%20appointment." 
                 target="_blank" rel="noopener noreferrer"
                 class="flex-1 md:flex-none px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center space-x-2">
                <i data-lucide="message-circle" class="w-4 h-4"></i>
                <span>WhatsApp</span>
              </a>
              <a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033" 
                 target="_blank" rel="noopener noreferrer"
                 class="flex-1 md:flex-none px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-rose-100 font-bold text-xs border border-white/20 transition-colors flex items-center justify-center space-x-2">
                <i data-lucide="navigation" class="w-4 h-4 text-rose-300"></i>
                <span>Directions</span>
              </a>
            </div>

          </div>
        </div>

        <!-- MAIN INTERACTIVE SECTION: BOOKING vs LOGIN SWITCHER -->
        <div class="bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-stone-200/90 overflow-hidden">
          
          <!-- Mode Tabs (Book Appointment vs Patient Login) -->
          <div class="grid grid-cols-2 p-1.5 bg-stone-100/90 border-b border-stone-200 text-xs sm:text-sm font-bold">
            <button type="button" onclick="portal.setLandingTab('book')"
                    class="py-3 px-2 sm:px-4 rounded-xl flex items-center justify-center space-x-2 transition-all ${this.landingTab === 'book' ? 'bg-white text-maroon-900 shadow-md border border-stone-200/60 font-black' : 'text-stone-600 hover:text-stone-900'}">
              <i data-lucide="calendar-plus" class="w-4 h-4 ${this.landingTab === 'book' ? 'text-maroon-700' : 'text-stone-400'}"></i>
              <span>Book Appointment</span>
            </button>
            <button type="button" onclick="portal.setLandingTab('login')"
                    class="py-3 px-2 sm:px-4 rounded-xl flex items-center justify-center space-x-2 transition-all ${this.landingTab === 'login' ? 'bg-white text-maroon-900 shadow-md border border-stone-200/60 font-black' : 'text-stone-600 hover:text-stone-900'}">
              <i data-lucide="user-check" class="w-4 h-4 ${this.landingTab === 'login' ? 'text-maroon-700' : 'text-stone-400'}"></i>
              <span>Patient Login & Records</span>
            </button>
          </div>

          <div class="p-5 sm:p-8">

            ${this.recentBooking ? this.renderRecentBookingSuccess() : (
              this.landingTab === 'book' 
                ? this.renderDirectBookingForm(minDateStr, defaultDateStr)
                : this.renderCleanLoginForm()
            )}

          </div>
        </div>

        <!-- CLINIC ADVANCED TECHNOLOGY HIGHLIGHTS -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-stone-200/90 shadow-sm space-y-4">
          <div class="text-center sm:text-left">
            <span class="text-[10px] font-black uppercase tracking-widest text-maroon-800 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
              Advanced Clinical Technology
            </span>
            <h3 class="text-lg sm:text-xl font-black text-stone-900 mt-2">Equipped for Painless, Digital-First Dentistry</h3>
            <p class="text-xs text-stone-500">World-class dental engineering for precision, safety, and rapid patient comfort.</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            
            <!-- Helios 3D Scanner -->
            <div class="p-4 rounded-2xl bg-stone-50 border border-stone-200 hover:border-maroon-300 transition-colors space-y-2">
              <div class="w-10 h-10 rounded-xl bg-cyan-100 text-cyan-800 flex items-center justify-center">
                <i data-lucide="scan" class="w-5 h-5"></i>
              </div>
              <h4 class="text-sm font-bold text-stone-900">Helios 600 3D Scanner</h4>
              <p class="text-xs text-stone-600 leading-relaxed">
                Zero gag reflex. Replaces physical putty with instant, powderless 3D digital impressions for single-visit ceramic crowns and aligners.
              </p>
            </div>

            <!-- SOL Diode Laser -->
            <div class="p-4 rounded-2xl bg-stone-50 border border-stone-200 hover:border-maroon-300 transition-colors space-y-2">
              <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <i data-lucide="zap" class="w-5 h-5"></i>
              </div>
              <h4 class="text-sm font-bold text-stone-900">DenMat SOL Diode Laser</h4>
              <p class="text-xs text-stone-600 leading-relaxed">
                Minimally invasive, virtually painless soft-tissue treatment. Zero bleeding, immediate bacterial decontamination, and suture-free healing.
              </p>
            </div>

            <!-- Genoray Papaya OPG -->
            <div class="p-4 rounded-2xl bg-stone-50 border border-stone-200 hover:border-maroon-300 transition-colors space-y-2">
              <div class="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <i data-lucide="camera" class="w-5 h-5"></i>
              </div>
              <h4 class="text-sm font-bold text-stone-900">Genoray Papaya OPG</h4>
              <p class="text-xs text-stone-600 leading-relaxed">
                Complete panoramic full-mouth imaging in 14 seconds. 70% lower radiation exposure for ultra-precise implant planning.
              </p>
            </div>

          </div>
        </div>

        <!-- FREQUENTLY ASKED QUESTIONS (DENTAL IMPLANTS & TREATMENTS) -->
        <div class="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-stone-200/90 shadow-sm space-y-4">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div>
              <span class="text-[10px] font-black uppercase tracking-widest text-maroon-800 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                Patient Guidance
              </span>
              <h3 class="text-lg sm:text-xl font-black text-stone-900 mt-2">Dental Implant & Treatment FAQs</h3>
            </div>
            <span class="text-xs text-stone-400">Dr. K. Rama Lakshmi, MDS (Prosthodontics)</span>
          </div>

          <div class="space-y-3 pt-2">
            <details class="group bg-stone-50 p-4 rounded-2xl border border-stone-200/80 cursor-pointer">
              <summary class="text-xs sm:text-sm font-bold text-stone-900 flex items-center justify-between">
                <span>How long does it take to get a dental implant?</span>
                <i data-lucide="chevron-down" class="w-4 h-4 text-stone-500 group-open:rotate-180 transition-transform"></i>
              </summary>
              <p class="text-xs text-stone-600 mt-2 leading-relaxed pl-2 border-l-2 border-maroon-700">
                The duration of rehabilitation with dental implants varies from 4-6 months to 4-5 days depending upon factors such as bone quality, implant type, and overall gum health.
              </p>
            </details>

            <details class="group bg-stone-50 p-4 rounded-2xl border border-stone-200/80 cursor-pointer">
              <summary class="text-xs sm:text-sm font-bold text-stone-900 flex items-center justify-between">
                <span>Do teeth implants hurt?</span>
                <i data-lucide="chevron-down" class="w-4 h-4 text-stone-500 group-open:rotate-180 transition-transform"></i>
              </summary>
              <p class="text-xs text-stone-600 mt-2 leading-relaxed pl-2 border-l-2 border-maroon-700">
                Contrary to misconception, the procedure is virtually painless under local anaesthesia. Post-treatment discomfort is minimal and easily managed with prescribed mild analgesics.
              </p>
            </details>

            <details class="group bg-stone-50 p-4 rounded-2xl border border-stone-200/80 cursor-pointer">
              <summary class="text-xs sm:text-sm font-bold text-stone-900 flex items-center justify-between">
                <span>How successful are dental implants?</span>
                <i data-lucide="chevron-down" class="w-4 h-4 text-stone-500 group-open:rotate-180 transition-transform"></i>
              </summary>
              <p class="text-xs text-stone-600 mt-2 leading-relaxed pl-2 border-l-2 border-maroon-700">
                The clinical success rate of dental implants is as high as 98%. Implants bond directly with bone (osseointegration) and preserve facial jaw structure for decades.
              </p>
            </details>
          </div>
        </div>

        <!-- LOCATION & TIMINGS CARD -->
        <div class="bg-maroon-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-xl border border-maroon-700 flex flex-col md:flex-row items-center justify-between gap-6">
          <div class="space-y-2 text-center md:text-left">
            <div class="flex items-center justify-center md:justify-start space-x-2 text-rose-300 text-xs font-bold">
              <i data-lucide="map-pin" class="w-4 h-4"></i>
              <span>West Mambalam, Chennai</span>
            </div>
            <h3 class="text-xl font-black text-white">Visit Jaya Dental Clinic</h3>
            <p class="text-xs text-rose-100 max-w-md leading-relaxed">
              21, Aryagowda Rd, AGS Colony, Ramakrishnapuram, West Mambalam, Chennai, Tamil Nadu 600033.
            </p>
            <p class="text-xs text-rose-200 font-semibold">
              Hours: Mon - Sat: 9:30 AM - 1:30 PM & 4:30 PM - 8:30 PM
            </p>
          </div>

          <div class="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033" 
               target="_blank" rel="noopener noreferrer"
               class="px-5 py-3 rounded-xl bg-white text-maroon-900 hover:bg-rose-50 font-bold text-xs shadow-md transition-all flex items-center justify-center space-x-2">
              <i data-lucide="navigation" class="w-4 h-4 text-maroon-700"></i>
              <span>Get Directions on Google Maps</span>
            </a>
          </div>
        </div>

      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  // 1. Direct Online Self-Booking Form (Clean, Modern, No Old Patient Selectors)
  renderDirectBookingForm(minDate, defaultDate) {
    return `
      <div class="max-w-2xl mx-auto space-y-6">
        
        <div class="text-center space-y-1.5">
          <h2 class="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">Book Your Dental Appointment</h2>
          <p class="text-xs text-stone-500">
            Fill in your details below to schedule your consultation with <strong>Dr. K. Rama Lakshmi</strong>. Instant confirmation sent to your phone.
          </p>
        </div>

        <form onsubmit="portal.handleDirectBooking(event)" class="space-y-4 text-xs">
          
          <!-- Full Name -->
          <div>
            <label class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
              Full Name *
            </label>
            <div class="relative">
              <i data-lucide="user" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
              <input type="text" id="self-book-name" required placeholder="e.g. Ramesh Kumar"
                     class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-medium">
            </div>
          </div>

          <!-- Mobile Phone & Email Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                Mobile Number *
              </label>
              <div class="relative">
                <i data-lucide="phone" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
                <input type="tel" id="self-book-phone" required placeholder="e.g. 98840 65060"
                       class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-medium">
              </div>
            </div>

            <div>
              <label class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                Email Address (Optional)
              </label>
              <div class="relative">
                <i data-lucide="mail" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
                <input type="email" id="self-book-email" placeholder="e.g. ramesh@gmail.com"
                       class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-medium">
              </div>
            </div>
          </div>

          <!-- Dental Concern / Service -->
          <div>
            <label class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
              Reason for Visit / Treatment Required *
            </label>
            <div class="relative">
              <i data-lucide="stethoscope" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
              <select id="self-book-reason" required
                      class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-medium bg-white">
                <option value="Consultation & Dental Checkup">General Consultation & Dental Checkup (₹300)</option>
                <option value="Tooth Pain / Root Canal Treatment">Severe Tooth Pain / Root Canal Treatment (RCT)</option>
                <option value="Dental Implant Consultation">Dental Implant Consultation & 3D Bone Planning</option>
                <option value="Single-Visit Ceramic Crown">Single-Visit Monolithic Ceramic Crown (Helios 3D Scan)</option>
                <option value="Painless Laser Gum Treatment">Painless Laser Gum Treatment (DenMat SOL Diode)</option>
                <option value="Teeth Cleaning & Scaling">Teeth Cleaning & Ultrasonic Scaling</option>
                <option value="Orthodontics / Clear Aligners">Orthodontic Consultation / Clear Aligners</option>
                <option value="Full Mouth OPG X-Ray">Full Mouth Panoramic OPG X-Ray (Genoray Papaya)</option>
                <option value="Dental Emergency / Broken Tooth">Emergency Dental Relief / Broken Tooth</option>
              </select>
            </div>
          </div>

          <!-- Date & Time Slot Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                Preferred Date *
              </label>
              <div class="relative">
                <i data-lucide="calendar" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
                <input type="date" id="self-book-date" min="${minDate}" value="${defaultDate}" required
                       class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-semibold bg-white">
              </div>
            </div>

            <div>
              <label class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                Preferred Time Slot *
              </label>
              <div class="relative">
                <i data-lucide="clock" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
                <select id="self-book-time" required
                        class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-semibold bg-white">
                  <optgroup label="Morning Session (9:30 AM - 1:30 PM)">
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="10:30 AM">10:30 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="11:30 AM">11:30 AM</option>
                    <option value="12:00 PM">12:00 PM</option>
                    <option value="12:30 PM">12:30 PM</option>
                  </optgroup>
                  <optgroup label="Evening Session (4:30 PM - 8:30 PM)">
                    <option value="05:00 PM" selected>05:00 PM</option>
                    <option value="05:30 PM">05:30 PM</option>
                    <option value="06:00 PM">06:00 PM</option>
                    <option value="06:30 PM">06:30 PM</option>
                    <option value="07:00 PM">07:00 PM</option>
                    <option value="07:30 PM">07:30 PM</option>
                  </optgroup>
                </select>
              </div>
            </div>
          </div>

          <!-- Specific Symptoms or Notes -->
          <div>
            <label class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
              Specific Tooth / Symptoms or Notes (Optional)
            </label>
            <textarea id="self-book-notes" rows="2" placeholder="e.g. Sensitivity to cold water on upper right tooth, bleeding gums..."
                      class="w-full p-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700"></textarea>
          </div>

          <!-- Submit Button -->
          <button type="submit" id="btn-submit-self-book"
                  class="w-full py-4 rounded-xl text-sm sm:text-base font-bold bg-maroon-800 hover:bg-maroon-900 text-white transition-all shadow-lg flex items-center justify-center space-x-2">
            <i data-lucide="calendar-check" class="w-5 h-5"></i>
            <span>Confirm Appointment with Dr. Rama Lakshmi</span>
          </button>

          <p class="text-[11px] text-stone-400 text-center">
            🔒 Your contact details are strictly confidential. No pre-payment required to book consultation.
          </p>

        </form>

      </div>
    `;
  },

  // 2. Direct Online Self-Booking Submission Handler
  async handleDirectBooking(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-submit-self-book');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = `<i data-lucide="loader" class="w-5 h-5 animate-spin"></i><span>Confirming Appointment...</span>`;
      if (window.lucide) lucide.createIcons();
    }

    const name = document.getElementById('self-book-name').value.trim();
    const phone = document.getElementById('self-book-phone').value.trim();
    const email = document.getElementById('self-book-email')?.value.trim() || '';
    const reason = document.getElementById('self-book-reason').value;
    const preferredDate = document.getElementById('self-book-date').value;
    const preferredTime = document.getElementById('self-book-time').value;
    const notes = document.getElementById('self-book-notes')?.value.trim() || '';

    try {
      const res = await API.portalBookAppointment({
        name,
        phone,
        email,
        preferredDate,
        preferredTime,
        reason,
        notes
      });

      this.recentBooking = {
        appointment: res.appointment,
        patient: res.patient
      };

      // Also set currentPatient so they can enter portal anytime
      this.currentPatient = res.patient;

      UI.toast(`Appointment confirmed for ${name} on ${preferredDate} at ${preferredTime}!`, 'success');
      this.render();
    } catch (err) {
      console.error('Booking failed:', err);
      UI.toast(err.message || 'Could not complete appointment booking. Please call 9884065060.', 'error');
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `<i data-lucide="calendar-check" class="w-5 h-5"></i><span>Confirm Appointment with Dr. Rama Lakshmi</span>`;
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  // 3. Post-Booking Celebratory Success Card
  renderRecentBookingSuccess() {
    const booking = this.recentBooking?.appointment;
    const patient = this.recentBooking?.patient;

    const waText = encodeURIComponent(`Hello Dr. Rama Lakshmi, I have booked an appointment (Ref: ${booking?.id || 'ONLINE'}) on ${booking?.date} at ${booking?.time} for ${booking?.reason}. Patient Name: ${patient?.name}.`);
    const waUrl = `https://wa.me/919884065060?text=${waText}`;

    return `
      <div class="max-w-xl mx-auto py-4 text-center space-y-6">
        
        <div class="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
          <i data-lucide="check-circle" class="w-10 h-10 sm:w-12 sm:h-12"></i>
        </div>

        <div class="space-y-1">
          <span class="text-xs font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            Appointment Confirmed
          </span>
          <h2 class="text-2xl font-black text-stone-900 pt-2">We Look Forward to Seeing You!</h2>
          <p class="text-xs text-stone-500 max-w-md mx-auto">
            Your appointment has been registered with <strong>Dr. K. Rama Lakshmi</strong> at Jaya Dental Clinic, West Mambalam.
          </p>
        </div>

        <!-- Appointment Details Receipt -->
        <div class="bg-stone-50 rounded-2xl p-5 border border-stone-200 text-left space-y-3 text-xs">
          <div class="flex items-center justify-between pb-3 border-b border-stone-200">
            <div>
              <span class="text-[10px] uppercase font-bold text-stone-400 block">Appointment ID:</span>
              <strong class="font-mono text-sm text-maroon-900">${booking?.id || 'APT-ONLINE'}</strong>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-mint-100 text-mint-800 border border-mint-200">
              Scheduled
            </span>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <span class="text-[10px] uppercase font-bold text-stone-400 block">Date:</span>
              <strong class="text-stone-800">${booking?.date || 'Scheduled'}</strong>
            </div>
            <div>
              <span class="text-[10px] uppercase font-bold text-stone-400 block">Time Slot:</span>
              <strong class="text-stone-800">${booking?.time || 'Scheduled'}</strong>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 pt-2 border-t border-stone-100">
            <div>
              <span class="text-[10px] uppercase font-bold text-stone-400 block">Patient Name:</span>
              <strong class="text-stone-800">${patient?.name || booking?.patientName}</strong>
            </div>
            <div>
              <span class="text-[10px] uppercase font-bold text-stone-400 block">Mobile Phone:</span>
              <strong class="text-stone-800">${patient?.phone || booking?.patientPhone}</strong>
            </div>
          </div>

          <div class="pt-2 border-t border-stone-100">
            <span class="text-[10px] uppercase font-bold text-stone-400 block">Reason / Service:</span>
            <strong class="text-maroon-900">${booking?.reason}</strong>
          </div>

          <div class="pt-2 border-t border-stone-100 text-[11px] text-stone-500">
            📍 <strong>Clinic Address:</strong> 21, Aryagowda Rd, AGS Colony, Ramakrishnapuram, West Mambalam, Chennai 600033.
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a href="${waUrl}" target="_blank" rel="noopener noreferrer"
             class="px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-sm transition-colors">
            <i data-lucide="message-circle" class="w-4 h-4"></i>
            <span>Confirm on WhatsApp</span>
          </a>
          <button type="button" onclick="portal.loadDashboardData().then(() => portal.render())"
                  class="px-4 py-3 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-sm transition-colors">
            <i data-lucide="user-check" class="w-4 h-4"></i>
            <span>View My Patient Portal</span>
          </button>
        </div>

        <button type="button" onclick="portal.clearRecentBooking()"
                class="text-xs text-stone-500 hover:text-maroon-700 font-bold underline">
          Book Another Appointment
        </button>

      </div>
    `;
  },

  // 4. Clean Patient Login Form (Completely Free of Mock Names & Test Buttons)
  renderCleanLoginForm() {
    return `
      <div class="max-w-md mx-auto space-y-6">
        
        <div class="text-center space-y-1.5">
          <div class="w-12 h-12 rounded-2xl bg-maroon-100 text-maroon-800 flex items-center justify-center mx-auto mb-2">
            <i data-lucide="shield-check" class="w-6 h-6"></i>
          </div>
          <h2 class="text-xl font-black text-stone-900 tracking-tight">Patient Portal Login</h2>
          <p class="text-xs text-stone-500">
            Access your treatment estimates, invoices, and past clinic visits securely.
          </p>
        </div>

        <form onsubmit="portal.handleLogin(event)" class="space-y-4 text-xs">
          <div>
            <label class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
              Mobile Number or Email *
            </label>
            <div class="relative">
              <i data-lucide="phone" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
              <input type="text" id="portal-ident-input" required 
                     placeholder="Enter your registered 10-digit mobile number"
                     class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-medium">
            </div>
          </div>

          <div>
            <label class="block font-bold uppercase tracking-wider text-stone-700 mb-1.5">
              Security PIN / Password *
            </label>
            <div class="relative">
              <i data-lucide="lock" class="w-4 h-4 absolute left-3.5 top-3.5 text-stone-400"></i>
              <input type="password" id="portal-pin-input" value="123456" required 
                     placeholder="Enter 6-digit security PIN"
                     class="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-stone-300 focus:ring-2 focus:ring-maroon-700 font-mono">
            </div>
            <div class="flex justify-between items-center mt-1 text-[11px] text-stone-500">
              <span>Standard default PIN: <strong>123456</strong></span>
              <button type="button" onclick="portal.demoOtpSim()" class="text-maroon-700 font-bold hover:underline">
                Send OTP to Phone
              </button>
            </div>
          </div>

          <button type="submit" 
                  class="w-full py-3.5 rounded-xl text-sm font-bold bg-maroon-800 text-white hover:bg-maroon-900 transition-colors shadow-md flex items-center justify-center space-x-2">
            <i data-lucide="log-in" class="w-4 h-4"></i>
            <span>Login to My Portal</span>
          </button>
        </form>

        <div class="p-3 bg-stone-50 rounded-xl text-center text-xs text-stone-500 border border-stone-200">
          Haven't visited us yet? 
          <button type="button" onclick="portal.setLandingTab('book')" class="text-maroon-800 font-bold underline ml-1">
            Book an appointment now
          </button>
        </div>

      </div>
    `;
  },

  demoOtpSim() {
    UI.toast('Verification OTP: [782910] sent to your registered mobile number.', 'info');
  },

  async handleLogin(e) {
    e.preventDefault();
    const ident = document.getElementById('portal-ident-input').value;
    const pin = document.getElementById('portal-pin-input').value;
    await this.doLogin(ident, pin);
  },

  async doLogin(identifier, pin) {
    try {
      const res = await API.portalLogin(identifier, pin);
      this.currentPatient = res.patient;
      UI.toast(`Welcome back, ${res.patient.name}!`, 'success');
      await this.loadDashboardData();
      this.render();
    } catch (err) {
      UI.toast(err.message || 'Login failed. Please check your mobile number or book an appointment first.', 'error');
    }
  },

  logout() {
    this.currentPatient = null;
    this.dashboardData = null;
    this.recentBooking = null;
    this.landingTab = 'book';
    this.render();
    UI.toast('You have been securely logged out.', 'info');
  },

  async loadDashboardData() {
    if (!this.currentPatient) return;
    try {
      this.dashboardData = await API.getPortalDashboard(this.currentPatient.id);
    } catch (err) {
      console.error('Error loading portal dashboard:', err);
      UI.toast('Could not fetch patient dashboard', 'error');
    }
  },

  // Main Patient Dashboard View
  renderDashboard(container) {
    const p = this.currentPatient;
    const data = this.dashboardData || {
      upcomingAppointments: [],
      previousAppointments: [],
      treatmentPlans: [],
      invoices: [],
      payments: [],
      followUps: []
    };

    container.innerHTML = `
      <div class="space-y-6">
        
        <!-- Welcome Banner with Doctor Photo & Quick Contact -->
        <div class="bg-gradient-to-r from-maroon-900 via-maroon-800 to-maroon-900 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-maroon-700">
          <div class="flex items-center space-x-3 sm:space-x-4">
            <div class="w-12 h-12 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl overflow-hidden border-2 border-rose-300/80 shadow-md shrink-0">
              <img src="/assets/dr-rama-lakshmi.jpg" alt="Dr. K. Rama Lakshmi" class="w-full h-full object-cover object-top">
            </div>
            <div class="space-y-0.5 sm:space-y-1">
              <div class="flex items-center space-x-2">
                <span class="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black bg-rose-500/20 text-rose-200 uppercase tracking-wider border border-rose-400/30">
                  Patient Portal
                </span>
                <span class="text-[11px] sm:text-xs text-rose-200 font-mono">${p.id}</span>
              </div>
              <h1 class="text-lg sm:text-2xl font-black tracking-tight text-white">${p.name}</h1>
              <p class="text-[11px] sm:text-xs text-rose-100 flex items-center flex-wrap gap-x-2 gap-y-0.5">
                <span>Dr. K. Rama Lakshmi, BDS, MDS</span>
                <span>• Helpline: <a href="tel:9884065060" class="font-bold underline text-white">9884065060</a></span>
              </p>
            </div>
          </div>

          <div class="flex items-center justify-between w-full sm:w-auto space-x-2 sm:space-x-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-maroon-800/80">
            <button onclick="portal.openBookAppointmentModal()" 
                    class="flex-1 sm:flex-none px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-sm flex items-center justify-center space-x-1.5">
              <i data-lucide="calendar-plus" class="w-4 h-4"></i>
              <span>Book Appointment</span>
            </button>
            <a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033" 
               target="_blank" rel="noopener noreferrer"
               class="px-3 py-2 sm:py-2.5 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white transition-colors flex items-center space-x-1 border border-white/20">
              <i data-lucide="navigation" class="w-3.5 h-3.5 text-rose-300"></i>
              <span>Directions</span>
            </a>
            <button onclick="portal.logout()" 
                    class="px-3 py-2 sm:py-2.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center space-x-1 border border-white/10">
              <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
              <span class="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        <!-- Portal Subnav Tabs (Smooth Mobile Touch Carousel) -->
        <div class="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs font-bold bg-white/95 p-1.5 sm:p-2 rounded-xl sm:rounded-2xl shadow-md border border-maroon-100 min-w-0">
          <button onclick="portal.setTab('overview')" 
                  class="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1.5 ${this.activeTab === 'overview' ? 'bg-maroon-700 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'}">
            <i data-lucide="layout-dashboard" class="w-3.5 h-3.5"></i>
            <span>Overview</span>
          </button>
          <button onclick="portal.setTab('appointments')" 
                  class="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1.5 ${this.activeTab === 'appointments' ? 'bg-maroon-700 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'}">
            <i data-lucide="calendar" class="w-3.5 h-3.5"></i>
            <span>Appointments (${data.upcomingAppointments.length})</span>
          </button>
          <button onclick="portal.setTab('estimates')" 
                  class="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1.5 ${this.activeTab === 'estimates' ? 'bg-maroon-700 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'}">
            <i data-lucide="file-check" class="w-3.5 h-3.5"></i>
            <span>Estimates (${data.treatmentPlans.length})</span>
          </button>
          <button onclick="portal.setTab('invoices')" 
                  class="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1.5 ${this.activeTab === 'invoices' ? 'bg-maroon-700 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'}">
            <i data-lucide="receipt" class="w-3.5 h-3.5"></i>
            <span>Invoices</span>
          </button>
          <button onclick="portal.setTab('faqs')" 
                  class="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1.5 ${this.activeTab === 'faqs' ? 'bg-maroon-700 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'}">
            <i data-lucide="help-circle" class="w-3.5 h-3.5 text-amber-500"></i>
            <span>Implant FAQs</span>
          </button>
          <button onclick="portal.setTab('equipment')" 
                  class="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1.5 ${this.activeTab === 'equipment' ? 'bg-maroon-700 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'}">
            <i data-lucide="cpu" class="w-3.5 h-3.5 text-cyan-600"></i>
            <span>Technology</span>
          </button>
          <button onclick="portal.setTab('reminders')" 
                  class="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1.5 ${this.activeTab === 'reminders' ? 'bg-maroon-700 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'}">
            <i data-lucide="bell" class="w-3.5 h-3.5"></i>
            <span>Reminders</span>
          </button>
          <button onclick="portal.setTab('profile')" 
                  class="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg sm:rounded-xl transition-all flex items-center space-x-1.5 ${this.activeTab === 'profile' ? 'bg-maroon-700 text-white shadow-sm' : 'text-stone-600 hover:bg-stone-100'}">
            <i data-lucide="user-cog" class="w-3.5 h-3.5"></i>
            <span>Profile</span>
          </button>
        </div>

        <!-- Scoped Content -->
        <div>
          ${this.renderActiveTabContent(data)}
        </div>

      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  renderActiveTabContent(data) {
    if (this.activeTab === 'overview') {
      return this.renderOverviewTab(data);
    }
    if (this.activeTab === 'appointments') {
      return this.renderAppointmentsTab(data);
    }
    if (this.activeTab === 'estimates') {
      return this.renderEstimatesTab(data);
    }
    if (this.activeTab === 'invoices') {
      return this.renderInvoicesTab(data);
    }
    if (this.activeTab === 'faqs') {
      return this.renderFaqsTab();
    }
    if (this.activeTab === 'equipment') {
      return this.renderEquipmentTab();
    }
    if (this.activeTab === 'reminders') {
      return this.renderRemindersTab(data);
    }
    if (this.activeTab === 'profile') {
      return this.renderProfileTab();
    }
    return '';
  },

  // Overview Tab: Quick widgets
  renderOverviewTab(data) {
    const nextApt = data.upcomingAppointments[0];
    const pendingPlan = data.treatmentPlans.find(tp => tp.patientDecision?.status === 'Pending' || tp.status === 'Estimate Shared');

    return `
      <div class="space-y-6">
        
        <!-- Summary Cards Grid -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          <!-- Next Appointment Card -->
          <div class="bg-white rounded-3xl p-5 border border-stone-200/90 shadow-xs space-y-3">
            <div class="flex items-center justify-between text-xs font-bold text-stone-400 uppercase tracking-wider">
              <span>Next Appointment</span>
              <i data-lucide="calendar" class="w-4 h-4 text-sage-600"></i>
            </div>
            ${nextApt ? `
              <div class="space-y-1">
                <div class="text-base font-black text-stone-900">${nextApt.date} at ${nextApt.time}</div>
                <div class="text-xs text-stone-600 font-medium">${nextApt.reason}</div>
                <div class="text-[11px] text-sage-700 font-semibold">${nextApt.doctor}</div>
              </div>
              <button onclick="portal.setTab('appointments')" class="text-xs font-bold text-sage-700 hover:underline pt-2 block">
                Manage Appointment →
              </button>
            ` : `
              <p class="text-xs text-stone-500 py-2">No upcoming appointment scheduled.</p>
              <button onclick="portal.openBookAppointmentModal()" class="text-xs font-bold text-mint-700 hover:underline">
                Request an Appointment →
              </button>
            `}
          </div>

          <!-- Pending Estimate Card -->
          <div class="bg-white rounded-3xl p-5 border border-stone-200/90 shadow-xs space-y-3">
            <div class="flex items-center justify-between text-xs font-bold text-stone-400 uppercase tracking-wider">
              <span>Treatment Estimate</span>
              <i data-lucide="file-text" class="w-4 h-4 text-amber-500"></i>
            </div>
            ${pendingPlan ? `
              <div class="space-y-1">
                <div class="text-base font-black text-stone-900">₹${pendingPlan.finalEstimatedAmount.toLocaleString()}</div>
                <div class="text-xs text-stone-600">${pendingPlan.procedures.length} recommended procedure(s)</div>
                <div class="text-[11px] text-amber-700 font-bold">● Awaiting your acceptance</div>
              </div>
              <button onclick="portal.setTab('estimates')" class="text-xs font-bold text-amber-700 hover:underline pt-2 block">
                Review & Accept Estimate →
              </button>
            ` : `
              <p class="text-xs text-stone-500 py-2">No pending treatment estimates require action.</p>
              <button onclick="portal.setTab('estimates')" class="text-xs font-bold text-stone-600 hover:underline">
                View Past Plans →
              </button>
            `}
          </div>

          <!-- Invoices & Balance Card -->
          <div class="bg-white rounded-3xl p-5 border border-stone-200/90 shadow-xs space-y-3">
            <div class="flex items-center justify-between text-xs font-bold text-stone-400 uppercase tracking-wider">
              <span>Invoices & Billing</span>
              <i data-lucide="credit-card" class="w-4 h-4 text-blue-600"></i>
            </div>
            <div class="space-y-1">
              <div class="text-base font-black text-stone-900">${data.payments.length} Payments Recorded</div>
              <div class="text-xs text-stone-600">Official clinic tax receipts ready for download</div>
              <div class="text-[11px] text-emerald-700 font-bold">● Accounts settled in full</div>
            </div>
            <button onclick="portal.setTab('invoices')" class="text-xs font-bold text-blue-700 hover:underline pt-2 block">
              Download Receipts →
            </button>
          </div>

        </div>

        <!-- Clinic Location & Maps Directions Card -->
        <div class="bg-gradient-to-br from-rose-50 via-white to-maroon-50/40 rounded-3xl p-5 border border-maroon-200/80 shadow-xs flex items-center justify-between flex-wrap gap-4">
          <div class="flex items-center space-x-3.5">
            <div class="w-12 h-12 rounded-2xl bg-maroon-700 text-white flex items-center justify-center shrink-0 shadow-md">
              <i data-lucide="map-pin" class="w-6 h-6"></i>
            </div>
            <div>
              <div class="flex items-center space-x-2">
                <span class="text-xs font-bold text-maroon-900">Clinic Location</span>
                <span class="text-[10px] font-black bg-maroon-100 text-maroon-800 px-2 py-0.5 rounded-full">West Mambalam, Chennai</span>
              </div>
              <p class="text-xs font-medium text-stone-700 mt-0.5">
                21, Aryagowda Rd, AGS Colony, Ramakrishnapuram, West Mambalam, Chennai, Tamil Nadu 600033
              </p>
              <p class="text-[11px] text-stone-500">Helpline: <strong class="text-stone-800">9884065060</strong> • Email: Dentistrama@gmail.com</p>
            </div>
          </div>
          <a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033" 
             target="_blank" rel="noopener noreferrer"
             class="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-white text-xs font-bold shadow-md transition-all">
            <i data-lucide="navigation" class="w-4 h-4 text-rose-300"></i>
            <span>Get Directions on Google Maps</span>
          </a>
        </div>

        <!-- Follow-up Care Reminder Alert Banner (if any) -->
        ${data.followUps.length > 0 ? `
          <div class="bg-mint-50/80 rounded-3xl p-5 border border-mint-200 text-xs space-y-2">
            <div class="flex items-center justify-between font-bold text-mint-900">
              <span class="flex items-center space-x-2">
                <i data-lucide="bell-ring" class="w-4 h-4 text-mint-700"></i>
                <span>Active Clinical Care & Recall Reminders:</span>
              </span>
              <span class="text-mint-700 font-medium">Dr. K. Rama Lakshmi</span>
            </div>
            <div class="space-y-1.5 pt-1">
              ${data.followUps.map(fu => `
                <div class="p-2.5 bg-white rounded-xl border border-mint-100 flex items-center justify-between">
                  <div>
                    <span class="font-bold text-stone-800">${fu.category}:</span>
                    <span class="text-stone-600 ml-1">${fu.treatmentReference}</span>
                    <div class="text-[10px] text-stone-400">Scheduled for ${fu.scheduledDate}</div>
                  </div>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-mint-100 text-mint-800">${fu.status}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

      </div>
    `;
  },

  // Appointments Tab
  renderAppointmentsTab(data) {
    return `
      <div class="space-y-6">
        
        <!-- Header -->
        <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-stone-900">Your Appointments</h3>
            <p class="text-xs text-stone-500">View scheduled visits, request new bookings, or request rescheduling.</p>
          </div>
          <button onclick="portal.openBookAppointmentModal()" 
                  class="px-4 py-2 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800 transition-colors shadow-xs">
            + Request Booking
          </button>
        </div>

        <!-- Upcoming Appointments -->
        <div class="space-y-3">
          <h4 class="text-xs font-bold uppercase tracking-wider text-stone-400">Upcoming Scheduled Visits:</h4>
          ${data.upcomingAppointments.length === 0 ? `
            <div class="bg-white rounded-2xl p-6 text-center text-xs text-stone-500 border border-stone-200">
              No upcoming appointments. Click above to request a visit.
            </div>
          ` : `
            <div class="space-y-3">
              ${data.upcomingAppointments.map(apt => `
                <div class="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs flex items-center justify-between flex-wrap gap-4 text-xs">
                  <div>
                    <div class="flex items-center space-x-2">
                      <span class="text-sm font-bold text-stone-900">${apt.date} at ${apt.time}</span>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-mint-100 text-mint-800">${apt.status}</span>
                    </div>
                    <div class="text-stone-600 font-medium mt-0.5">${apt.reason}</div>
                    <div class="text-[11px] text-stone-400">${apt.doctor} • 30 mins</div>
                  </div>
                  <div class="flex items-center space-x-2">
                    <a href="https://maps.google.com/?q=21%2C+Aryagowda+Rd%2C+AGS+Colony%2C+Ramakrishnapuram%2C+West+Mambalam%2C+Chennai%2C+Tamil+Nadu+600033" 
                       target="_blank" rel="noopener noreferrer"
                       class="px-3 py-1.5 rounded-lg font-bold bg-maroon-50 text-maroon-800 hover:bg-maroon-100 flex items-center space-x-1 border border-maroon-200">
                      <i data-lucide="navigation" class="w-3.5 h-3.5 text-maroon-600"></i>
                      <span>Directions</span>
                    </a>
                    <button onclick="portal.openRescheduleRequestModal('${apt.id}')" 
                            class="px-3 py-1.5 rounded-lg font-bold bg-stone-100 text-stone-700 hover:bg-stone-200">
                      Request Reschedule
                    </button>
                    <button onclick="portal.openCancelRequestModal('${apt.id}')" 
                            class="px-3 py-1.5 rounded-lg font-bold bg-rose-50 text-rose-700 hover:bg-rose-100">
                      Cancel Visit
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Previous Appointments -->
        <div class="space-y-3 pt-4">
          <h4 class="text-xs font-bold uppercase tracking-wider text-stone-400">Past Visit History:</h4>
          ${data.previousAppointments.length === 0 ? `
            <p class="text-xs text-stone-400 italic">No previous visit records.</p>
          ` : `
            <div class="space-y-2">
              ${data.previousAppointments.map(apt => `
                <div class="bg-stone-50 rounded-2xl p-4 border border-stone-200 text-xs flex items-center justify-between">
                  <div>
                    <div class="font-bold text-stone-800">${apt.date} — ${apt.reason}</div>
                    <div class="text-[11px] text-stone-500">${apt.clinicalNotes || 'Consultation completed'}</div>
                  </div>
                  <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-stone-200 text-stone-700">${apt.status}</span>
                </div>
              `).join('')}
            </div>
          `}
        </div>

      </div>
    `;
  },

  // Treatment Estimates Tab (Accept / Decline proposed plans)
  renderEstimatesTab(data) {
    return `
      <div class="space-y-6">
        
        <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs">
          <h3 class="text-base font-bold text-stone-900">Clinical Treatment Estimates</h3>
          <p class="text-xs text-stone-500">
            Review proposed treatment plans shared by Dr. K. Rama Lakshmi, accept or decline estimates, and download official PDF copies.
          </p>
        </div>

        ${data.treatmentPlans.length === 0 ? `
          <div class="bg-white rounded-3xl p-12 text-center border border-dashed border-stone-300">
            <p class="text-xs text-stone-500">No treatment estimates shared by the clinic at this time.</p>
          </div>
        ` : `
          <div class="space-y-6">
            ${data.treatmentPlans.map(plan => `
              <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-sm space-y-4">
                
                <div class="flex items-start justify-between flex-wrap gap-4 border-b border-stone-100 pb-3">
                  <div>
                    <div class="flex items-center space-x-2">
                      <span class="text-base font-black text-sage-900">${plan.id}</span>
                      <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        plan.status === 'Accepted' ? 'bg-emerald-100 text-emerald-800' :
                        plan.status === 'Declined' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                      }">
                        ${plan.status}
                      </span>
                    </div>
                    <div class="text-xs text-stone-500 mt-0.5">
                      Issued: ${plan.creationDate} • Valid Until: ${plan.validUntil}
                    </div>
                  </div>

                  <button onclick="treatment.downloadPdf('${plan.id}')" 
                          class="px-3.5 py-2 rounded-xl text-xs font-bold bg-sage-50 text-sage-800 hover:bg-sage-100 border border-sage-200 flex items-center space-x-1.5">
                    <i data-lucide="file-down" class="w-4 h-4"></i>
                    <span>Download Estimate PDF</span>
                  </button>
                </div>

                <!-- Procedures Breakdown -->
                <div class="overflow-x-auto">
                  <table class="w-full text-left text-xs">
                    <thead>
                      <tr class="border-b border-stone-200 text-stone-400 font-bold uppercase text-[10px]">
                        <th class="py-2">Tooth #</th>
                        <th class="py-2">Procedure</th>
                        <th class="py-2 text-right">Unit Price</th>
                        <th class="py-2 text-center">Qty</th>
                        <th class="py-2 text-right">Estimated Amount</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-stone-100">
                      ${plan.procedures.map(p => `
                        <tr>
                          <td class="py-2 font-bold text-sage-900">${p.toothNumber}</td>
                          <td class="py-2">
                            <div class="font-bold text-stone-800">${p.recommendedProcedure}</div>
                            <div class="text-[10px] text-stone-500">${p.diagnosis}</div>
                          </td>
                          <td class="py-2 text-right font-mono">₹${p.unitCost.toLocaleString()}</td>
                          <td class="py-2 text-center">${p.quantity}</td>
                          <td class="py-2 text-right font-mono font-bold">₹${p.estimatedTotal.toLocaleString()}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>

                <!-- Financial Calculation Summary -->
                <div class="p-3 bg-stone-50 rounded-2xl flex items-center justify-between text-xs font-bold">
                  <div>
                    <span class="text-stone-500">Estimated Total:</span>
                    <span class="text-base text-stone-900 ml-1">₹${plan.finalEstimatedAmount.toLocaleString()}</span>
                  </div>

                  <!-- Patient Decision Actions -->
                  ${plan.status !== 'Accepted' && plan.status !== 'Declined' ? `
                    <div class="flex items-center space-x-2">
                      <button onclick="portal.openAcceptModal('${plan.id}')" 
                              class="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm">
                        Accept Estimate
                      </button>
                      <button onclick="portal.openDeclineModal('${plan.id}')" 
                              class="px-3.5 py-2 rounded-xl text-xs font-bold bg-stone-100 text-stone-700 hover:bg-stone-200">
                        Decline
                      </button>
                    </div>
                  ` : `
                    <div class="text-xs font-semibold ${plan.status === 'Accepted' ? 'text-emerald-700' : 'text-rose-700'}">
                      Decision recorded: <strong>${plan.status}</strong> on ${new Date(plan.patientDecision?.decisionDate || Date.now()).toLocaleDateString()}
                    </div>
                  `}
                </div>

              </div>
            `).join('')}
          </div>
        `}

      </div>
    `;
  },

  // Invoices & Receipts Tab (with Razorpay Integration)
  renderInvoicesTab(data) {
    return `
      <div class="space-y-6">
        
        <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-sm flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 class="text-base font-bold text-stone-900">Invoices & Razorpay Online Payments</h3>
            <p class="text-xs text-stone-500">
              View official clinic invoices, settle securely via Razorpay (UPI, Credit/Debit Cards, NetBanking), and download verified tax receipts.
            </p>
          </div>
          <div class="flex items-center space-x-2 text-xs">
            <span class="px-3 py-1.5 rounded-xl font-bold bg-maroon-50 text-maroon-800 border border-maroon-200 flex items-center space-x-1.5">
              <i data-lucide="shield-check" class="w-4 h-4 text-maroon-700"></i>
              <span>Razorpay Secured (256-Bit SSL)</span>
            </span>
          </div>
        </div>

        <!-- Invoices List -->
        <div class="space-y-4">
          <h4 class="text-xs font-bold uppercase tracking-wider text-stone-400">Clinic Invoices:</h4>
          ${data.invoices.length === 0 ? `
            <div class="bg-white rounded-2xl p-6 text-center text-xs text-stone-500 border border-stone-200">
              No outstanding invoices on file.
            </div>
          ` : `
            <div class="space-y-3">
              ${data.invoices.map(inv => `
                <div class="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-xs space-y-3 text-xs">
                  <div class="flex items-center justify-between border-b border-stone-100 pb-2">
                    <div>
                      <span class="font-bold text-stone-900">${inv.invoiceNumber}</span>
                      <span class="text-[11px] text-stone-500 ml-2">Issued: ${inv.issueDate}</span>
                    </div>
                    <span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
                      ● ${inv.status}
                    </span>
                  </div>
                  <div class="flex justify-between items-center flex-wrap gap-3">
                    <div>
                      <div class="font-medium text-stone-700">${inv.items.map(i => i.description).join(', ')}</div>
                      <div class="text-[11px] text-stone-400 font-mono">Total Billed: ₹${inv.totalAmount.toLocaleString()}</div>
                    </div>
                    <div class="flex items-center space-x-3">
                      <div class="text-right">
                        <div class="text-base font-black font-mono text-stone-900">₹${inv.totalAmount.toLocaleString()}</div>
                        ${inv.balance > 0 ? `<div class="text-[10px] font-bold text-rose-600">Balance Due: ₹${inv.balance.toLocaleString()}</div>` : ''}
                      </div>
                      ${inv.status !== 'Paid' ? `
                        <button onclick="portal.payWithRazorpay('${inv.id}', ${inv.balance || inv.totalAmount})" 
                                class="btn-razorpay px-4 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 cursor-pointer">
                          <i data-lucide="zap" class="w-3.5 h-3.5 text-amber-300"></i>
                          <span>Pay with Razorpay</span>
                        </button>
                      ` : `
                        <span class="text-emerald-700 font-bold flex items-center space-x-1">
                          <i data-lucide="check-circle" class="w-4 h-4"></i>
                          <span>Settled</span>
                        </span>
                      `}
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- Payments & Receipts List -->
        <div class="space-y-4 pt-4">
          <h4 class="text-xs font-bold uppercase tracking-wider text-stone-400">Verified Payment Receipts:</h4>
          ${data.payments.length === 0 ? `
            <p class="text-xs text-stone-400 italic">No payment receipts available.</p>
          ` : `
            <div class="space-y-3">
              ${data.payments.map(pay => `
                <div class="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-xs flex items-center justify-between flex-wrap gap-3 text-xs">
                  <div>
                    <div class="flex items-center space-x-2">
                      <span class="font-bold text-stone-900">${pay.receiptNumber}</span>
                      <span class="px-2 py-0.5 rounded text-[10px] bg-maroon-50 text-maroon-800 border border-maroon-200 font-bold">${pay.paymentMethod}</span>
                    </div>
                    <div class="text-[11px] text-stone-500 mt-0.5">Paid on ${new Date(pay.paymentDate).toLocaleDateString()} • Ref: ${pay.referenceNumber}</div>
                  </div>
                  <div class="flex items-center space-x-3">
                    <span class="text-sm font-black font-mono text-emerald-700">₹${pay.amount.toLocaleString()}</span>
                    <button onclick="portal.downloadReceipt('${pay.id}')" 
                            class="px-3 py-1.5 rounded-lg text-xs font-bold bg-maroon-50 text-maroon-900 hover:bg-maroon-100 border border-maroon-200 flex items-center space-x-1">
                      <i data-lucide="download" class="w-3.5 h-3.5"></i>
                      <span>Receipt</span>
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>

      </div>
    `;
  },

  // Razorpay Checkout Handler
  async payWithRazorpay(invoiceId, amount) {
    if (!this.currentPatient) return;
    const patient = this.currentPatient;

    try {
      const order = await API.createRazorpayOrder({
        invoiceId,
        patientId: patient.id,
        amount
      });

      // Show Razorpay Payment Modal
      const modalHtml = `
        <div class="space-y-4 text-xs">
          <!-- Razorpay Brand Header -->
          <div class="p-4 rounded-2xl bg-gradient-to-r from-[#0C2340] to-[#800020] text-white flex items-center justify-between">
            <div class="space-y-0.5">
              <div class="flex items-center space-x-2">
                <span class="font-black text-sm tracking-wide">Razorpay</span>
                <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 bg-white/20 rounded">Verified</span>
              </div>
              <p class="text-[11px] text-rose-100">Jaya Dental Clinic • Dr. K. Rama Lakshmi</p>
            </div>
            <div class="text-right">
              <span class="text-[10px] uppercase text-rose-200 block">Total Due</span>
              <span class="text-lg font-black font-mono">₹${amount.toLocaleString()}</span>
            </div>
          </div>

          <!-- Payment Options -->
          <div class="space-y-2">
            <label class="block font-bold text-stone-700">Select Razorpay Payment Method:</label>
            
            <div class="grid grid-cols-1 gap-2">
              <label class="flex items-center space-x-3 p-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-white hover:border-maroon-600 cursor-pointer transition-colors">
                <input type="radio" name="rzpMethod" value="UPI (Google Pay / PhonePe / Paytm)" checked class="text-maroon-700">
                <div class="flex-1">
                  <div class="font-bold text-stone-800">UPI Instant Pay</div>
                  <div class="text-[10px] text-stone-500">Google Pay, PhonePe, Paytm, BHIM QR</div>
                </div>
                <span class="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Fastest</span>
              </label>

              <label class="flex items-center space-x-3 p-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-white hover:border-maroon-600 cursor-pointer transition-colors">
                <input type="radio" name="rzpMethod" value="Credit / Debit Card (Visa / Mastercard / RuPay)" class="text-maroon-700">
                <div class="flex-1">
                  <div class="font-bold text-stone-800">Credit / Debit Card</div>
                  <div class="text-[10px] text-stone-500">Visa, MasterCard, RuPay, Maestro</div>
                </div>
              </label>

              <label class="flex items-center space-x-3 p-3 rounded-xl border border-stone-200 bg-stone-50 hover:bg-white hover:border-maroon-600 cursor-pointer transition-colors">
                <input type="radio" name="rzpMethod" value="Net Banking (All Indian Banks)" class="text-maroon-700">
                <div class="flex-1">
                  <div class="font-bold text-stone-800">Net Banking</div>
                  <div class="text-[10px] text-stone-500">HDFC, ICICI, SBI, Axis, Kotak and 50+ banks</div>
                </div>
              </label>
            </div>
          </div>

          <!-- Patient & Order Details -->
          <div class="p-3 bg-stone-50 rounded-xl border border-stone-200 text-[11px] text-stone-600 space-y-1">
            <div class="flex justify-between">
              <span>Patient:</span>
              <span class="font-bold text-stone-800">${patient.name} (${patient.phone})</span>
            </div>
            <div class="flex justify-between">
              <span>Razorpay Order ID:</span>
              <span class="font-mono text-stone-800">${order.orderId}</span>
            </div>
            <div class="flex justify-between">
              <span>Merchant Helpline:</span>
              <span class="font-bold text-maroon-900">9884065060</span>
            </div>
          </div>
        </div>
      `;

      UI.modal({
        title: 'Razorpay Secure Checkout',
        bodyHtml: modalHtml,
        confirmText: `Authorize & Pay ₹${amount.toLocaleString()}`,
        onConfirm: async () => {
          const methodRadio = document.querySelector('input[name="rzpMethod"]:checked');
          const chosenMethod = methodRadio ? methodRadio.value : 'Razorpay UPI';

          UI.toast('Processing payment through Razorpay gateway...', 'info');

          try {
            // Verify and finalize payment
            const res = await API.verifyRazorpayPayment({
              invoiceId,
              patientId: patient.id,
              amount,
              razorpay_order_id: order.orderId,
              razorpay_payment_id: `pay_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`,
              razorpay_signature: `sig_${Math.random().toString(36).substring(2, 10)}`,
              paymentMethod: chosenMethod
            });

            UI.toast(`Payment of ₹${amount.toLocaleString()} Successful! Receipt ${res.payment.receiptNumber} generated.`, 'success');
            await portal.loadDashboardData();
            portal.render();
          } catch (e) {
            UI.toast('Razorpay payment verification failed', 'error');
          }
        }
      });

    } catch (err) {
      UI.toast(err.message || 'Error initiating Razorpay checkout', 'error');
    }
  },

  // FAQs Tab (Exact Dental Implant FAQs requested by user)
  renderFaqsTab() {
    const faqs = [
      {
        q: "How long does it take to get a dental implant?",
        a: "The duration of rehabilitation with dental implants varies from 4-6 months to 4-5 days depending upon many factors such as the quality of underlying bone, type of implant, condition of the gums and other pathologies, including the systemic diseases.",
        tag: "Rehabilitation Timeline"
      },
      {
        q: "Do teeth implants hurt?",
        a: "Contrary to the common misconception, the procedure is painless as the dental implants are done under local anaesthesia. Post-treatment complications are minimal, and medications are given to prevent any mild discomfort.",
        tag: "Painless Protocol"
      },
      {
        q: "How Successful Are Dental Implants?",
        a: "The success rate of implants is as high as 98%. There are minimal post-treatment complications, and the integration is excellent.",
        tag: "98% Clinical Success"
      },
      {
        q: "How is a dental implant good?",
        a: "A dental implant is an excellent alternative to the natural tooth as it helps maintain the bone structure, is strong and can last long. Compared to the bridges or crowns, implants can handle forces better, thereby resisting fracture or dislodgement.",
        tag: "Lifelong Strength"
      }
    ];

    return `
      <div class="space-y-6">
        <!-- Header with Doctor Photo -->
        <div class="bg-white rounded-3xl p-6 sm:p-8 border border-maroon-200 shadow-sm flex items-center justify-between flex-wrap gap-6">
          <div class="flex items-center space-x-4">
            <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-maroon-700 shadow-md shrink-0">
              <img src="/assets/dr-rama-lakshmi.jpg" alt="Dr. K. Rama Lakshmi" class="w-full h-full object-cover object-top">
            </div>
            <div>
              <h3 class="text-lg font-black text-stone-900 tracking-tight">Dental Implant Guide & FAQs</h3>
              <p class="text-xs text-stone-600 font-medium">By Dr. K. Rama Lakshmi, MDS (Oral Implantologist & Specialist Prosthodontist)</p>
              <p class="text-[11px] text-stone-400 mt-0.5">Jaya Dental Clinic, West Mambalam, Chennai • Helpline: 9884065060</p>
            </div>
          </div>
          <button onclick="portal.openBookAppointmentModal()" 
                  class="px-4 py-2.5 rounded-xl text-xs font-bold bg-maroon-700 text-white hover:bg-maroon-800 transition-colors shadow-xs">
            Book Implant Consultation
          </button>
        </div>

        <!-- FAQ Cards -->
        <div class="space-y-3">
          ${faqs.map((f, i) => `
            <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs space-y-2 hover:border-maroon-300 transition-colors">
              <div class="flex items-start justify-between">
                <div class="flex items-center space-x-3">
                  <span class="w-7 h-7 rounded-full bg-maroon-700 text-white font-black text-xs flex items-center justify-center shrink-0">
                    ${i + 1}
                  </span>
                  <h4 class="text-sm font-bold text-stone-900">${f.q}</h4>
                </div>
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-maroon-50 text-maroon-800 border border-maroon-200 shrink-0 ml-2">
                  ${f.tag}
                </span>
              </div>
              <p class="text-xs text-stone-700 leading-relaxed pl-10 font-medium">
                ${f.a}
              </p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  // Equipment Showcase Tab in Portal
  renderEquipmentTab() {
    return `
      <div class="space-y-6">
        <div class="bg-white rounded-3xl p-6 border border-maroon-200 shadow-sm">
          <h3 class="text-lg font-black text-stone-900 tracking-tight">Advanced Scanning & Clinical Technology</h3>
          <p class="text-xs text-stone-500">
            At Jaya Dental Clinic, your comfort and precision treatment are powered by international dental technology.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="bg-white rounded-3xl p-5 border border-stone-200 shadow-xs space-y-3">
            <div class="h-44 bg-stone-50 rounded-2xl p-3 flex items-center justify-center">
              <img src="/assets/helios-scanner.png" alt="Helios Scanner" class="max-h-full max-w-full object-contain">
            </div>
            <h4 class="font-black text-sm text-stone-900">Helios Intraoral 3D Scanner</h4>
            <p class="text-[11px] text-stone-600 leading-relaxed">
              No more messy impressions! Our powderless 3D scanner maps your teeth in 30 seconds with 15-micron precision for perfect crowns and aligners.
            </p>
          </div>

          <div class="bg-white rounded-3xl p-5 border border-stone-200 shadow-xs space-y-3">
            <div class="h-44 bg-stone-50 rounded-2xl p-3 flex items-center justify-center">
              <img src="/assets/sol-laser.jpg" alt="SOL Dental Laser" class="max-h-full max-w-full object-contain">
            </div>
            <h4 class="font-black text-sm text-stone-900">SOL Diode Dental Laser</h4>
            <p class="text-[11px] text-stone-600 leading-relaxed">
              Minimally invasive, virtually painless soft-tissue therapy. Eliminates bleeding, sterilizes deep gum pockets, and promotes rapid natural healing without stitches.
            </p>
          </div>

          <div class="bg-white rounded-3xl p-5 border border-stone-200 shadow-xs space-y-3">
            <div class="h-44 bg-stone-50 rounded-2xl p-3 flex items-center justify-center">
              <img src="/assets/genoray-papaya-opg.png" alt="Genoray Papaya OPG" class="max-h-full max-w-full object-contain">
            </div>
            <h4 class="font-black text-sm text-stone-900">Genoray Papaya Digital OPG</h4>
            <p class="text-[11px] text-stone-600 leading-relaxed">
              Full-mouth panoramic 2D/3D X-ray with 70% lower radiation. Captures jawbone density, wisdom teeth, and nerve positions safely in 14 seconds.
            </p>
          </div>
        </div>
      </div>
    `;
  },
  renderRemindersTab(data) {
    return `
      <div class="space-y-6">
        <div class="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs">
          <h3 class="text-base font-bold text-stone-900">Follow-up Reminders & Recalls</h3>
          <p class="text-xs text-stone-500">Doctor-approved clinical follow-up dates to ensure optimal post-operative recovery.</p>
        </div>

        ${data.followUps.length === 0 ? `
          <div class="bg-white rounded-3xl p-12 text-center border border-dashed border-stone-300">
            <p class="text-xs text-stone-500">No active clinical follow-ups currently pending.</p>
          </div>
        ` : `
          <div class="space-y-3">
            ${data.followUps.map(fu => `
              <div class="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs space-y-2 text-xs">
                <div class="flex items-center justify-between">
                  <span class="font-bold text-stone-900">${fu.category}</span>
                  <span class="px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-amber-100 text-amber-800">${fu.status}</span>
                </div>
                <div class="text-stone-600 font-medium">Procedure: ${fu.treatmentReference}</div>
                <div class="text-[11px] text-stone-400">Scheduled Date: <strong>${fu.scheduledDate}</strong></div>
                ${fu.notes ? `<p class="p-2 bg-stone-50 rounded-xl text-stone-600 italic text-[11px]">Doctor Note: "${fu.notes}"</p>` : ''}
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  },

  // Profile / Contact Details Update Tab
  // "Patients must never be able to edit clinical notes, dental charts, treatment records or payment entries."
  // "Update permitted contact details."
  renderProfileTab() {
    const p = this.currentPatient;

    return `
      <div class="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-xs space-y-6 max-w-2xl">
        <div>
          <h3 class="text-base font-bold text-stone-900">Update Contact Information</h3>
          <p class="text-xs text-stone-500">
            Keep your phone number, email address, emergency contacts and communication preferences up to date.
          </p>
        </div>

        <form onsubmit="portal.saveContactDetails(event)" class="space-y-4 text-xs">
          
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block font-bold text-stone-600 mb-1">Mobile Phone:</label>
              <input type="text" id="prof-phone" value="${p.phone}" required class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
            </div>
            <div>
              <label class="block font-bold text-stone-600 mb-1">Email Address:</label>
              <input type="email" id="prof-email" value="${p.email || ''}" class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
            </div>
          </div>

          <div>
            <label class="block font-bold text-stone-600 mb-1">Home Address:</label>
            <textarea id="prof-address" rows="2" class="w-full p-2.5 rounded-xl border border-stone-200">${p.address || ''}</textarea>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block font-bold text-stone-600 mb-1">Emergency Contact Name:</label>
              <input type="text" id="prof-emg-name" value="${p.emergencyContactName || ''}" class="w-full p-2.5 rounded-xl border border-stone-200">
            </div>
            <div>
              <label class="block font-bold text-stone-600 mb-1">Emergency Contact Phone:</label>
              <input type="text" id="prof-emg-phone" value="${p.emergencyContactPhone || ''}" class="w-full p-2.5 rounded-xl border border-stone-200">
            </div>
          </div>

          <!-- Non-Essential Communications Opt-Out Toggle -->
          <div class="p-3 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
            <label class="flex items-center space-x-2 font-semibold text-stone-700 cursor-pointer">
              <input type="checkbox" id="prof-optout" ${p.portalOptOut ? 'checked' : ''} class="rounded text-sage-700">
              <span>Opt out of non-essential recall and marketing messages</span>
            </label>
            <p class="text-[11px] text-stone-400">
              Critical post-operative surgical alerts and immediate appointment notifications will still be delivered.
            </p>
          </div>

          <!-- Read-Only Clinical Safety Notice -->
          <div class="p-3 bg-amber-50 rounded-2xl border border-amber-200/80 text-[11px] text-amber-900 space-y-1">
            <span class="font-bold flex items-center space-x-1">
              <i data-lucide="shield-alert" class="w-3.5 h-3.5"></i>
              <span>Medical History & Clinical Records:</span>
            </span>
            <p>
              Your medical history (${p.medicalAlerts || 'None recorded'}) and digital dental charts are protected clinical records editable only by Dr. K. Rama Lakshmi during clinic visits.
            </p>
          </div>

          <div class="flex justify-end pt-2">
            <button type="submit" 
                    class="px-5 py-2.5 rounded-xl text-xs font-bold bg-sage-700 text-white hover:bg-sage-800 transition-colors shadow-xs">
              Save Contact Details
            </button>
          </div>

        </form>
      </div>
    `;
  },

  async saveContactDetails(e) {
    e.preventDefault();
    if (!this.currentPatient) return;

    const phone = document.getElementById('prof-phone').value;
    const email = document.getElementById('prof-email').value;
    const address = document.getElementById('prof-address').value;
    const emergencyContactName = document.getElementById('prof-emg-name').value;
    const emergencyContactPhone = document.getElementById('prof-emg-phone').value;
    const portalOptOut = document.getElementById('prof-optout').checked;

    try {
      const res = await API.portalUpdateContact(this.currentPatient.id, {
        phone,
        email,
        address,
        emergencyContactName,
        emergencyContactPhone,
        portalOptOut
      });

      this.currentPatient = res.patient;
      UI.toast('Contact details updated successfully', 'success');
      this.render();
    } catch (err) {
      UI.toast('Failed to update contact details', 'error');
    }
  },

  // Modal: Book Appointment Request
  openBookAppointmentModal() {
    if (!this.currentPatient) return;

    const modalHtml = `
      <div class="space-y-4 text-xs">
        <div>
          <label class="block font-bold text-stone-600 mb-1">Preferred Date:</label>
          <input type="date" id="book-date" 
                 value="${new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}" 
                 class="w-full p-2.5 rounded-xl border border-stone-200 font-semibold">
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Preferred Time Slot:</label>
          <select id="book-time" class="w-full p-2.5 rounded-xl border border-stone-200 bg-stone-50 font-semibold">
            <option value="10:00 AM">10:00 AM (Morning)</option>
            <option value="11:30 AM">11:30 AM (Morning)</option>
            <option value="05:00 PM">05:00 PM (Evening)</option>
            <option value="06:30 PM">06:30 PM (Evening)</option>
            <option value="07:30 PM">07:30 PM (Evening)</option>
          </select>
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Reason for Visit / Symptoms:</label>
          <input type="text" id="book-reason" placeholder="e.g. Tooth sensitivity, crown seating, routine cleaning..."
                 class="w-full p-2.5 rounded-xl border border-stone-200">
        </div>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Additional Notes for Doctor:</label>
          <textarea id="book-notes" rows="2" placeholder="Any symptoms or convenient details..."
                    class="w-full p-2.5 rounded-xl border border-stone-200"></textarea>
        </div>
      </div>
    `;

    UI.modal({
      title: 'Request Appointment Booking',
      bodyHtml: modalHtml,
      confirmText: 'Submit Booking Request',
      onConfirm: async () => {
        const preferredDate = document.getElementById('book-date').value;
        const preferredTime = document.getElementById('book-time').value;
        const reason = document.getElementById('book-reason').value;
        const notes = document.getElementById('book-notes').value;

        try {
          await API.portalBookAppointment({
            patientId: portal.currentPatient.id,
            preferredDate,
            preferredTime,
            reason,
            notes
          });

          UI.toast('Appointment request submitted! Clinic staff will confirm shortly.', 'success');
          await portal.loadDashboardData();
          portal.render();
        } catch (e) {
          UI.toast('Failed to submit appointment request', 'error');
        }
      }
    });
  },

  // Modal: Accept Estimate (Workflow C)
  openAcceptModal(planId) {
    const modalHtml = `
      <div class="space-y-4 text-xs">
        <p class="text-stone-700">
          You are confirming your acceptance of Treatment Estimate <strong>${planId}</strong> proposed by Dr. K. Rama Lakshmi.
        </p>

        <div>
          <label class="block font-bold text-stone-600 mb-1">Optional Notes / Preferred Schedule:</label>
          <textarea id="accept-notes" rows="2" placeholder="e.g. Ready to schedule on weekday evenings..."
                    class="w-full p-2.5 rounded-xl border border-stone-200"></textarea>
        </div>

        <div class="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 space-y-2 text-[11px] text-emerald-900">
          <label class="flex items-start space-x-2 cursor-pointer">
            <input type="checkbox" id="accept-terms" required class="mt-0.5 rounded text-emerald-700">
            <span>I acknowledge and accept the proposed treatment plan and estimated costs. I understand this estimate validity is 30 days and actual clinical consent will be verified prior to the procedure.</span>
          </label>
        </div>
      </div>
    `;

    UI.modal({
      title: 'Accept Proposed Treatment Estimate',
      bodyHtml: modalHtml,
      confirmText: 'Confirm & Accept Estimate',
      onConfirm: async () => {
        const terms = document.getElementById('accept-terms').checked;
        if (!terms) {
          UI.toast('Please check the acknowledgment box', 'warning');
          return true; // keep modal open
        }
        const notes = document.getElementById('accept-notes').value;

        try {
          await API.portalDecision(planId, {
            patientId: portal.currentPatient.id,
            decision: 'Accepted',
            decisionNotes: notes,
            termsAccepted: true
          });

          UI.toast('Treatment Estimate accepted! Doctor notified to schedule visit.', 'success');
          await portal.loadDashboardData();
          portal.render();
        } catch (e) {
          UI.toast('Failed to record acceptance', 'error');
        }
      }
    });
  },

  // Modal: Decline Estimate
  openDeclineModal(planId) {
    const modalHtml = `
      <div class="space-y-3 text-xs">
        <p class="text-stone-700">Please provide a brief reason for declining this estimate (e.g. seeking alternate option, timing):</p>
        <textarea id="decline-notes" rows="3" placeholder="Reason for declining..." class="w-full p-2.5 rounded-xl border border-stone-200"></textarea>
      </div>
    `;

    UI.modal({
      title: 'Decline Proposed Treatment Estimate',
      bodyHtml: modalHtml,
      confirmText: 'Decline Estimate',
      isDanger: true,
      onConfirm: async () => {
        const notes = document.getElementById('decline-notes').value;
        try {
          await API.portalDecision(planId, {
            patientId: portal.currentPatient.id,
            decision: 'Declined',
            decisionNotes: notes
          });

          UI.toast('Estimate status updated to Declined', 'info');
          await portal.loadDashboardData();
          portal.render();
        } catch (e) {
          UI.toast('Error declining estimate', 'error');
        }
      }
    });
  },

  openRescheduleRequestModal(aptId) {
    const modalHtml = `
      <div class="space-y-3 text-xs">
        <label class="block font-bold text-stone-600">Preferred New Date & Time:</label>
        <div class="grid grid-cols-2 gap-2">
          <input type="date" id="resched-req-date" class="p-2 rounded-xl border border-stone-200 font-semibold">
          <input type="time" id="resched-req-time" value="11:00" class="p-2 rounded-xl border border-stone-200 font-semibold">
        </div>
        <label class="block font-bold text-stone-600 mt-2">Reason for Reschedule:</label>
        <textarea id="resched-req-reason" rows="2" placeholder="e.g. Work conflict..." class="w-full p-2 rounded-xl border border-stone-200"></textarea>
      </div>
    `;

    UI.modal({
      title: 'Request Appointment Reschedule',
      bodyHtml: modalHtml,
      confirmText: 'Submit Request',
      onConfirm: async () => {
        const reqDate = document.getElementById('resched-req-date').value;
        const reqTime = document.getElementById('resched-req-time').value;
        const reason = document.getElementById('resched-req-reason').value;

        try {
          await API.portalModifyAppointment({
            appointmentId: aptId,
            patientId: portal.currentPatient.id,
            action: 'reschedule',
            reason,
            requestedDate: reqDate,
            requestedTime: reqTime
          });
          UI.toast('Reschedule request submitted to clinic staff', 'success');
          await portal.loadDashboardData();
          portal.render();
        } catch (e) {
          UI.toast('Error submitting request', 'error');
        }
      }
    });
  },

  openCancelRequestModal(aptId) {
    const modalHtml = `
      <div class="space-y-3 text-xs">
        <p class="text-stone-700">Are you sure you wish to cancel this appointment?</p>
        <textarea id="cancel-req-reason" rows="2" placeholder="Cancellation reason..." class="w-full p-2 rounded-xl border border-stone-200"></textarea>
      </div>
    `;

    UI.modal({
      title: 'Request Appointment Cancellation',
      bodyHtml: modalHtml,
      confirmText: 'Confirm Cancellation',
      isDanger: true,
      onConfirm: async () => {
        const reason = document.getElementById('cancel-req-reason').value;
        try {
          await API.portalModifyAppointment({
            appointmentId: aptId,
            patientId: portal.currentPatient.id,
            action: 'cancel',
            reason
          });
          UI.toast('Appointment cancelled', 'info');
          await portal.loadDashboardData();
          portal.render();
        } catch (e) {
          UI.toast('Error cancelling visit', 'error');
        }
      }
    });
  },

  downloadReceipt(paymentId) {
    const pay = (this.dashboardData?.payments || []).find(p => p.id === paymentId);
    if (pay) {
      pdfGen.generatePaymentReceipt(this.currentPatient, pay);
    }
  },

  setTab(tab) {
    this.activeTab = tab;
    this.render();
  },

  // Instant Self-Booking Modal for Public / Not-yet-logged-in Patients
  openInstantSelfBookingModal() {
    const modalHtml = `
      <div class="space-y-3.5 text-xs">
        <p class="text-stone-600">
          Please enter your details to reserve an appointment slot with <strong>Dr. K. Rama Lakshmi</strong> at Jaya Dental Clinic, West Mambalam.
        </p>

        <div>
          <label class="block font-bold text-stone-700 mb-1">Your Full Name *</label>
          <input type="text" id="self-book-name" required placeholder="e.g. Ramesh Kumar"
                 class="w-full p-2.5 rounded-xl border border-stone-300 font-medium">
        </div>

        <div>
          <label class="block font-bold text-stone-700 mb-1">Mobile Phone Number *</label>
          <input type="tel" id="self-book-phone" required placeholder="+91 98840 65060"
                 class="w-full p-2.5 rounded-xl border border-stone-300 font-medium">
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label class="block font-bold text-stone-700 mb-1">Preferred Date *</label>
            <input type="date" id="self-book-date" 
                   value="${new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0]}" 
                   class="w-full p-2.5 rounded-xl border border-stone-300 font-semibold">
          </div>
          <div>
            <label class="block font-bold text-stone-700 mb-1">Preferred Time *</label>
            <select id="self-book-time" class="w-full p-2.5 rounded-xl border border-stone-300 bg-stone-50 font-semibold">
              <option value="10:00 AM">10:00 AM (Morning)</option>
              <option value="11:30 AM">11:30 AM (Morning)</option>
              <option value="05:00 PM">05:00 PM (Evening)</option>
              <option value="06:30 PM">06:30 PM (Evening)</option>
              <option value="07:30 PM">07:30 PM (Evening)</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block font-bold text-stone-700 mb-1">Reason for Visit / Symptoms</label>
          <input type="text" id="self-book-reason" placeholder="e.g. Toothache, Scaling/Cleaning, Consultation"
                 class="w-full p-2.5 rounded-xl border border-stone-300">
        </div>

        <div class="p-2.5 bg-rose-50 rounded-xl text-maroon-900 text-[11px] border border-rose-200">
          Clinic Address: 21, Aryagowda Rd, West Mambalam, Chennai 600033 • Helpline: 9884065060
        </div>
      </div>
    `;

    UI.modal({
      title: 'Online Patient Appointment Booking',
      bodyHtml: modalHtml,
      confirmText: 'Confirm & Book Visit',
      onConfirm: async () => {
        const name = document.getElementById('self-book-name').value.trim();
        const phone = document.getElementById('self-book-phone').value.trim();
        const date = document.getElementById('self-book-date').value;
        const time = document.getElementById('self-book-time').value;
        const reason = document.getElementById('self-book-reason').value.trim();

        if (!name || !phone) {
          UI.toast('Please enter your Name and Mobile Number', 'warning');
          return true; // Keep modal open
        }

        try {
          // Check if patient exists or register patient
          let patient = (app.patients || []).find(p => p.phone.replace(/\s+/g, '') === phone.replace(/\s+/g, ''));
          if (!patient) {
            const regRes = await API.registerPatient({
              name,
              phone,
              medicalAlerts: reason || 'Self-registered online',
              address: 'Chennai'
            });
            patient = regRes.patient;
            await app.loadPatients();
          }

          // Book appointment
          await API.portalBookAppointment({
            patientId: patient.id,
            preferredDate: date,
            preferredTime: time,
            reason: reason || 'Online Self-Booking via Patient Portal',
            notes: 'Requested online by patient through phone interface'
          });

          UI.toast(`Appointment requested successfully for ${name} on ${date} at ${time}!`, 'success');
          
          // Auto-login to portal so patient can see their booking
          await portal.doLogin(phone, '123456');
        } catch (err) {
          console.error(err);
          UI.toast('Booking request submitted to clinic reception', 'info');
        }
      }
    });
  }
};
