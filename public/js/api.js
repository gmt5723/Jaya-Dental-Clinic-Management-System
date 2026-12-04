// Jaya Dental Clinic - API Client & Automatic Issue Reporter
const API = {
  baseUrl: window.location.origin,
  _reportedIssueCache: new Map(),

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
      let data = {};
      try {
        data = await res.json();
      } catch (_) {
        data = { error: `HTTP ${res.status} (Invalid JSON response)` };
      }
      if (!res.ok) {
        const err = new Error(data.error || `HTTP ${res.status}`);
        err.status = res.status;
        if (res.status >= 500 && endpoint !== '/api/system/report-issue') {
          this.reportIssue({
            source: 'API Request Failure',
            severity: 'Error',
            title: `API ${res.status} on ${endpoint}`,
            message: err.message,
            route: `${config.method || 'GET'} ${endpoint}`,
            pageUrl: window.location.href
          });
        }
        throw err;
      }
      return data;
    } catch (err) {
      console.error(`API Error [${endpoint}]:`, err);
      if (!err.status && endpoint !== '/api/system/report-issue') {
        this.reportIssue({
          source: 'Frontend Network Error',
          severity: 'Warning',
          title: `Connection Error on ${endpoint}`,
          message: err?.message || 'Network request failed',
          route: `${config.method || 'GET'} ${endpoint}`,
          pageUrl: window.location.href
        });
      }
      throw err;
    }
  },

  // Automatic & Manual Issue Reporting -> Emails Dentistrama@gmail.com (5-min client dedupe)
  async reportIssue(payload) {
    try {
      const sig = `${payload.source || ''}|${payload.route || ''}|${String(payload.message || '').slice(0, 120)}`;
      const now = Date.now();
      if (!payload.manual) {
        const last = this._reportedIssueCache.get(sig);
        if (last && (now - last) < 5 * 60 * 1000) return { deduplicated: true };
        this._reportedIssueCache.set(sig, now);
      }

      const res = await fetch(`${this.baseUrl}/api/system/report-issue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageUrl: window.location.href,
          ...payload
        })
      });
      return await res.json().catch(() => ({ success: res.ok }));
    } catch (_) {
      return { success: false };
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

// Global Uncaught Browser Error & Promise Rejection Watcher -> Emails Clinic Automatically
window.addEventListener('error', (event) => {
  if (!event || !event.message) return;
  if (String(event.message).includes('ResizeObserver')) return;
  API.reportIssue({
    source: 'Frontend JavaScript Runtime',
    severity: 'Error',
    title: 'Uncaught Browser Error',
    message: event.message,
    route: event.filename ? `${event.filename}:${event.lineno || 0}:${event.colno || 0}` : window.location.pathname,
    details: event.error?.stack || ''
  });
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event?.reason;
  const msg = reason?.message || String(reason || 'Unhandled promise rejection');
  if (reason?.status && reason.status < 500) return; // Ignore expected validation/auth 4xx rejections
  API.reportIssue({
    source: 'Frontend Async Error',
    severity: 'Error',
    title: 'Unhandled Application Promise Rejection',
    message: msg,
    route: window.location.pathname,
    details: reason?.stack || ''
  });
});
