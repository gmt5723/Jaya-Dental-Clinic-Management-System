// Jaya Dental Clinic - API Client
const API = {
  baseUrl: window.location.origin,

  async request(endpoint, options = {}) {
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };
    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }
    try {
      const res = await fetch(`${this.baseUrl}${endpoint}`, config);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      return data;
    } catch (err) {
      console.error(`API Error [${endpoint}]:`, err);
      throw err;
    }
  },

  // Patients & Doctor Operations
  getPatients() { return this.request('/api/patients'); },
  getPatient(id) { return this.request(`/api/patients/${id}`); },
  createPatient(data) { return this.request('/api/patients', { method: 'POST', body: data }); },
  updatePatient(id, data) { return this.request(`/api/patients/${id}`, { method: 'PUT', body: data }); },
  addPatientNote(patientId, data) { return this.request(`/api/patients/${patientId}/notes`, { method: 'POST', body: data }); },

  // Doctor Auth & Mobile Dashboard KPIs
  doctorLogin(pin) { return this.request('/api/doctor/auth/login', { method: 'POST', body: { pin } }); },
  getDoctorDashboard() { return this.request('/api/doctor/dashboard'); },

  // Dental Charts & Odontogram
  getDentalCharts(patientId) { return this.request(`/api/dental-charts/${patientId}`); },
  saveDentalChart(data) { return this.request('/api/dental-charts', { method: 'POST', body: data }); },
  getToothHistory(patientId, toothNumber) { return this.request(`/api/tooth-history/${patientId}/${toothNumber}`); },
  addToothHistory(data) { return this.request('/api/tooth-history', { method: 'POST', body: data }); },

  // Treatment Plans & Estimates
  getTreatmentPlans(patientId) {
    const query = patientId ? `?patientId=${patientId}` : '';
    return this.request(`/api/treatment-plans${query}`);
  },
  getTreatmentPlan(id) { return this.request(`/api/treatment-plans/${id}`); },
  createTreatmentPlan(data) { return this.request('/api/treatment-plans', { method: 'POST', body: data }); },
  updateTreatmentPlan(id, data) { return this.request(`/api/treatment-plans/${id}`, { method: 'PUT', body: data }); },

  // Invoices & Actual Payments
  getInvoices(patientId) {
    const query = patientId ? `?patientId=${patientId}` : '';
    return this.request(`/api/invoices${query}`);
  },
  createInvoice(data) { return this.request('/api/invoices', { method: 'POST', body: data }); },
  getPayments(patientId) {
    const query = patientId ? `?patientId=${patientId}` : '';
    return this.request(`/api/payments${query}`);
  },
  recordPayment(data) { return this.request('/api/payments', { method: 'POST', body: data }); },

  // Google Pay / UPI QR & Razorpay Payment Gateway
  getUpiQr(amount = 0, note = '') {
    const params = new URLSearchParams();
    if (amount > 0) params.set('amount', amount);
    if (note) params.set('note', note);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/payments/upi-qr${query}`);
  },
  confirmUpiPayment(data) {
    return this.request('/api/payments/upi/confirm', { method: 'POST', body: data });
  },
  createRazorpayOrder(data) {
    return this.request('/api/payments/razorpay/create-order', { method: 'POST', body: data });
  },
  verifyRazorpayPayment(data) {
    return this.request('/api/payments/razorpay/verify', { method: 'POST', body: data });
  },

  // Follow-ups & Reminders
  getFollowUps() { return this.request('/api/follow-ups'); },
  createFollowUp(data) { return this.request('/api/follow-ups', { method: 'POST', body: data }); },
  updateFollowUp(id, data) { return this.request(`/api/follow-ups/${id}`, { method: 'PUT', body: data }); },
  contactPatient(id, data) { return this.request(`/api/follow-ups/${id}/contact`, { method: 'POST', body: data }); },
  getNotifications(patientId) {
    const query = patientId ? `?patientId=${patientId}` : '';
    return this.request(`/api/notifications${query}`);
  },

  // Appointments
  getAppointments(patientId, date) {
    const params = new URLSearchParams();
    if (patientId) params.set('patientId', patientId);
    if (date) params.set('date', date);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/api/appointments${query}`);
  },
  createAppointment(data) { return this.request('/api/appointments', { method: 'POST', body: data }); },
  updateAppointment(id, data) { return this.request(`/api/appointments/${id}`, { method: 'PUT', body: data }); },

  // Settings
  getSettings() { return this.request('/api/settings'); },
  updateSettings(data) { return this.request('/api/settings', { method: 'PUT', body: data }); },
  sendTestEmail(to) { return this.request('/api/settings/test-email', { method: 'POST', body: { to } }); },

  // Patient Portal
  portalLogin(identifier, pin) {
    return this.request('/api/portal/auth/login', { method: 'POST', body: { identifier, pin } });
  },
  portalRegister(data) {
    return this.request('/api/portal/auth/register', { method: 'POST', body: data });
  },
  portalForgotPassword(data) {
    return this.request('/api/portal/auth/forgot-password', { method: 'POST', body: data });
  },
  portalChangePassword(patientId, data) {
    return this.request(`/api/portal/patient/${patientId}/password`, { method: 'PUT', body: data });
  },
  getAvailableSlots(date) {
    return this.request(`/api/portal/appointments/slots?date=${encodeURIComponent(date)}`);
  },
  getPortalDashboard(patientId) {
    return this.request(`/api/portal/dashboard/${patientId}`);
  },
  portalBookAppointment(data) {
    return this.request('/api/portal/appointments/book', { method: 'POST', body: data });
  },
  portalModifyAppointment(data) {
    return this.request('/api/portal/appointments/modify', { method: 'POST', body: data });
  },
  portalDecision(planId, data) {
    return this.request(`/api/portal/treatment-plans/${planId}/decision`, { method: 'POST', body: data });
  },
  portalUpdateContact(patientId, data) {
    return this.request(`/api/portal/patient/${patientId}/contact`, { method: 'PUT', body: data });
  }
};
