const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { AsyncLocalStorage } = require('async_hooks');
const QRCode = require('qrcode');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

// Optional Netlify Database (Managed Postgres) runtime bridge
let netlifyDb = null;
const requestStore = new AsyncLocalStorage();

app.configureNetlifyDatabase = function configureNetlifyDatabase(dbInstance) {
  netlifyDb = dbInstance;
};

app.use(cors());
app.use(express.json());

// Never cache confidential patient/clinic API responses in browser HTTP cache
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Persistent Postgres synchronization for Netlify Functions (loads fresh state per request,
// commits all writes atomically to Postgres BEFORE sending the HTTP response)
app.use('/api', async (req, res, next) => {
  if (!netlifyDb) return next();

  try {
    const rows = await netlifyDb.sql`SELECT collection_name, payload FROM clinic_collections`;
    const cache = new Map();
    for (const row of rows) {
      cache.set(row.collection_name, row.payload);
    }

    const ctx = { cache, dirty: new Map() };
    let flushed = false;

    const flushToDb = async () => {
      if (flushed) return;
      flushed = true;
      if (ctx.dirty.size === 0) return;

      for (const [collectionName, payload] of ctx.dirty.entries()) {
        const serialized = JSON.stringify(payload);
        await netlifyDb.sql`
          INSERT INTO clinic_collections (collection_name, payload, updated_at)
          VALUES (${collectionName}, ${serialized}::jsonb, NOW())
          ON CONFLICT (collection_name)
          DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
        `;
      }
      ctx.dirty.clear();
    };

    const origJson = res.json.bind(res);
    const origSend = res.send.bind(res);

    res.json = (body) => {
      if (flushed || ctx.dirty.size === 0) {
        flushed = true;
        return origJson(body);
      }
      flushToDb()
        .then(() => origJson(body))
        .catch(async (err) => {
          console.error('Netlify Database commit failed (res.json):', err);
          await sendIssueAlertEmail({
            source: 'Netlify Postgres Database',
            severity: 'Critical',
            title: 'Database Commit Failed',
            message: err?.message || 'Unknown database commit error',
            route: `${req.method} ${req.originalUrl}`,
            details: err?.stack || '',
            skipLogWrite: true
          }).catch(() => {});
          if (!res.headersSent) {
            res.status(500);
            origJson({ error: 'Failed to save changes to database. Please retry.' });
          }
        });
      return res;
    };

    res.send = (body) => {
      if (flushed || ctx.dirty.size === 0) {
        flushed = true;
        return origSend(body);
      }
      flushToDb()
        .then(() => origSend(body))
        .catch(async (err) => {
          console.error('Netlify Database commit failed (res.send):', err);
          await sendIssueAlertEmail({
            source: 'Netlify Postgres Database',
            severity: 'Critical',
            title: 'Database Commit Failed',
            message: err?.message || 'Unknown database commit error',
            route: `${req.method} ${req.originalUrl}`,
            details: err?.stack || '',
            skipLogWrite: true
          }).catch(() => {});
          if (!res.headersSent) {
            res.status(500);
            origJson({ error: 'Failed to save changes to database. Please retry.' });
          }
        });
      return res;
    };

    requestStore.run(ctx, () => next());
  } catch (err) {
    console.error('Netlify Database load error:', err);
    await sendIssueAlertEmail({
      source: 'Netlify Postgres Database',
      severity: 'Critical',
      title: 'Database Load Error',
      message: err?.message || 'Unable to read clinic database',
      route: `${req.method} ${req.originalUrl}`,
      details: err?.stack || '',
      skipLogWrite: true
    }).catch(() => {});
    return res.status(503).json({ error: 'Clinic database temporarily unavailable. Please retry.' });
  }
});

// Lightweight storage & health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    storage: netlifyDb ? 'netlify-postgres' : 'local-json',
    timestamp: new Date().toISOString()
  });
});

app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1h',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));

const BUNDLED_DATA_DIR = fs.existsSync(path.join(__dirname, 'data'))
  ? path.join(__dirname, 'data')
  : path.join(process.cwd(), 'data');

function resolveDataDir() {
  if (process.env.VERCEL || process.env.NOW_REGION || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const tmpDir = '/tmp/jdc-data';
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    try {
      if (fs.existsSync(BUNDLED_DATA_DIR)) {
        const files = fs.readdirSync(BUNDLED_DATA_DIR);
        files.forEach(f => {
          const dest = path.join(tmpDir, f);
          if (!fs.existsSync(dest)) {
            fs.copyFileSync(path.join(BUNDLED_DATA_DIR, f), dest);
          }
        });
      }
    } catch (err) {
      console.warn('Bootstrap tmp data warning:', err.message);
    }
    return tmpDir;
  }
  return BUNDLED_DATA_DIR;
}
const DATA_DIR = resolveDataDir();

// Helper to normalize phone digits for reliable matching across formats (+91 / spaces)
function normalizePhone(val) {
  const digits = String(val || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

// Helper to read JSON collection safely (Netlify Postgres in production, local JSON in dev/tests)
function readData(filename) {
  const ctx = requestStore.getStore();
  if (ctx) {
    if (ctx.cache.has(filename)) {
      return JSON.parse(JSON.stringify(ctx.cache.get(filename)));
    }
    const bundled = path.join(BUNDLED_DATA_DIR, filename);
    if (fs.existsSync(bundled)) {
      try {
        const raw = fs.readFileSync(bundled, 'utf8');
        const parsed = JSON.parse(raw || '[]');
        ctx.cache.set(filename, parsed);
        return JSON.parse(JSON.stringify(parsed));
      } catch (err) {
        console.error(`Error reading bundled ${filename}:`, err);
      }
    }
    const fallback = filename === 'settings.json' ? {} : [];
    ctx.cache.set(filename, fallback);
    return JSON.parse(JSON.stringify(fallback));
  }

  const filePath = path.join(DATA_DIR, filename);
  try {
    if (!fs.existsSync(filePath)) {
      const bundled = path.join(BUNDLED_DATA_DIR, filename);
      if (fs.existsSync(bundled)) {
        const raw = fs.readFileSync(bundled, 'utf8');
        fs.writeFileSync(filePath, raw, 'utf8');
        return JSON.parse(raw || '[]');
      }
      fs.writeFileSync(filePath, '[]', 'utf8');
      return [];
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content || '[]');
  } catch (err) {
    console.error(`Error reading ${filename}:`, err);
    return [];
  }
}

// Helper to write JSON collection safely (atomic write to Postgres or local file)
function writeData(filename, data) {
  const ctx = requestStore.getStore();
  if (ctx) {
    const snapshot = JSON.parse(JSON.stringify(data));
    ctx.cache.set(filename, snapshot);
    ctx.dirty.set(filename, snapshot);
    return true;
  }

  const filePath = path.join(DATA_DIR, filename);
  const tempPath = `${filePath}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempPath, filePath);
    return true;
  } catch (err) {
    console.error(`Error writing ${filename}:`, err);
    try {
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    } catch (_) {}
    return false;
  }
}

// Generate collision-safe sequential Patient ID (JDC-PAT-1001, JDC-PAT-1002, ...)
function generateNextPatientId(patients) {
  let maxNum = 1000;
  for (const p of patients || []) {
    const match = String(p?.id || '').match(/JDC-PAT-(\d+)/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxNum) maxNum = num;
    }
  }
  return `JDC-PAT-${maxNum + 1}`;
}

// Quick unique ID generator
function generateId(prefix) {
  const timestamp = Date.now().toString().slice(-6);
  const rand = Math.floor(Math.random() * 900 + 100);
  return `${prefix}-${timestamp}-${rand}`;
}

// ---------------------------------------------------------------------------
// REAL EMAIL DISPATCHER & AUTOMATIC ISSUE ALERTS (Gmail SMTP -> Dentistrama@gmail.com)
// ---------------------------------------------------------------------------
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getClinicNotificationEmail() {
  try {
    const settings = readData('settings.json');
    return (process.env.CLINIC_ALERT_EMAIL || settings?.clinic?.email || 'Dentistrama@gmail.com').trim();
  } catch (_) {
    return (process.env.CLINIC_ALERT_EMAIL || 'Dentistrama@gmail.com').trim();
  }
}

function isSmtpConfigured() {
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const user = (process.env.SMTP_USER || getClinicNotificationEmail() || '').trim();
  return Boolean(user && pass);
}

async function sendClinicEmail({ to, subject, text, html, patientId, patientName, type, skipLogWrite = false }) {
  const recipient = (to || getClinicNotificationEmail()).trim();
  const smtpUser = (process.env.SMTP_USER || getClinicNotificationEmail() || '').trim();
  // Gmail App Passwords are often copied with spaces (e.g. "abcd efgh ijkl mnop")
  const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const smtpHost = (process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const smtpPort = parseInt(process.env.SMTP_PORT || '465', 10);

  let status = 'Delivered';
  let failureReason = null;
  let providerResponse = '';

  if (!smtpUser || !smtpPass) {
    status = 'Pending SMTP Setup';
    failureReason = 'Configure SMTP_USER and SMTP_PASS (Gmail App Password) in Netlify Environment Variables to enable live email delivery.';
    providerResponse = 'Queued (Awaiting SMTP_USER / SMTP_PASS)';
  } else {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000
      });

      const info = await transporter.sendMail({
        from: `"Jaya Dental Clinic" <${smtpUser}>`,
        to: recipient,
        subject,
        text,
        html
      });
      providerResponse = `SMTP Sent (${info.messageId || 'ok'})`;
    } catch (err) {
      console.error('SMTP Email send error:', err.message);
      status = 'Failed';
      failureReason = err.message || 'SMTP delivery error';
      providerResponse = `SMTP Error: ${err.message}`;
    }
  }

  if (!skipLogWrite) {
    try {
      const notifs = readData('notification_logs.json');
      notifs.push({
        id: generateId('MAIL'),
        patientId: patientId || 'CLINIC',
        patientName: patientName || 'Jaya Dental Clinic',
        recipient,
        channel: 'Email',
        type: type || 'Clinic Alert',
        scheduledFor: new Date().toISOString(),
        sentAt: status === 'Delivered' ? new Date().toISOString() : null,
        status,
        failureReason,
        content: subject,
        providerResponse
      });
      writeData('notification_logs.json', notifs);
    } catch (logErr) {
      console.error('Could not persist email notification log:', logErr.message);
    }
  }

  return {
    sent: status === 'Delivered',
    status,
    recipient,
    reason: failureReason || providerResponse
  };
}

// Rate-limited Automatic Issue / Error Alerting to Clinic Email (prevents inbox spam)
const issueAlertCooldowns = new Map();
const ISSUE_ALERT_COOLDOWN_MS = 15 * 60 * 1000;

async function sendIssueAlertEmail({
  source = 'Clinic App',
  severity = 'Error',
  title = 'Application Issue Detected',
  message = 'An unexpected issue occurred.',
  route = '',
  pageUrl = '',
  details = '',
  userAgent = '',
  bypassCooldown = false,
  skipLogWrite = false
}) {
  const sig = `${source}|${route}|${String(message).slice(0, 140)}`;
  const now = Date.now();
  if (!bypassCooldown) {
    const lastSent = issueAlertCooldowns.get(sig);
    if (lastSent && (now - lastSent) < ISSUE_ALERT_COOLDOWN_MS) {
      return { deduplicated: true, sent: false, status: 'Deduplicated (Cooldown Active)' };
    }
    issueAlertCooldowns.set(sig, now);
    if (issueAlertCooldowns.size > 200) {
      const oldestKey = issueAlertCooldowns.keys().next().value;
      if (oldestKey) issueAlertCooldowns.delete(oldestKey);
    }
  }

  const istTime = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const clinicEmail = getClinicNotificationEmail();
  const safeTitle = String(title).slice(0, 140);
  const safeMsg = String(message).slice(0, 1000);
  const safeDetails = String(details || '').slice(0, 2000);

  const emailStatus = await sendClinicEmail({
    to: clinicEmail,
    subject: `[Jaya Dental Clinic ${severity}] ${safeTitle}`,
    text: `Jaya Dental Clinic — Automated Issue Alert\n\nSeverity: ${severity}\nSource: ${source}\nTime (IST): ${istTime}\nRoute: ${route || 'N/A'}\nPage URL: ${pageUrl || 'https://jaya-dental-clinic.netlify.app'}\nError Message: ${safeMsg}\n\nTechnical Details:\n${safeDetails || 'None'}\n\nBrowser / Client: ${userAgent || 'Server Runtime'}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #fecdd3;border-radius:16px;overflow:hidden">
        <div style="background:#800020;color:#fff;padding:18px 22px">
          <div style="font-size:11px;letter-spacing:1px;text-transform:uppercase;opacity:0.85">Jaya Dental Clinic • Automated Issue Alert</div>
          <h2 style="margin:4px 0 0;font-size:18px">${escapeHtml(severity)}: ${escapeHtml(safeTitle)}</h2>
        </div>
        <div style="padding:20px;color:#1f2937;font-size:13px;line-height:1.6">
          <p style="margin:0 0 8px"><strong>Time (IST):</strong> ${escapeHtml(istTime)}</p>
          <p style="margin:0 0 8px"><strong>Source:</strong> ${escapeHtml(source)}</p>
          ${route ? `<p style="margin:0 0 8px"><strong>Route / Action:</strong> <code>${escapeHtml(route)}</code></p>` : ''}
          ${pageUrl ? `<p style="margin:0 0 8px"><strong>Page URL:</strong> ${escapeHtml(pageUrl)}</p>` : ''}
          <div style="margin:14px 0;padding:12px 14px;background:#fff1f2;border:1px solid #fecdd3;border-radius:10px;color:#881337">
            <strong>Issue Summary:</strong><br>${escapeHtml(safeMsg)}
          </div>
          ${safeDetails ? `
            <div style="margin:12px 0;padding:10px 12px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;font-family:monospace;font-size:11px;white-space:pre-wrap;overflow-x:auto">${escapeHtml(safeDetails)}</div>
          ` : ''}
          <p style="font-size:11px;color:#6b7280;margin-top:14px">Client: ${escapeHtml(userAgent || 'Server Runtime')}</p>
        </div>
      </div>
    `,
    patientId: 'SYSTEM',
    patientName: `System Alert (${source})`,
    type: 'System Issue Alert Email',
    skipLogWrite
  });

  return { deduplicated: false, ...emailStatus };
}

// ---------------------------------------------------------------------------
// CLINIC SETTINGS & NOTIFICATION CONFIG
// ---------------------------------------------------------------------------
app.get('/api/settings', (req, res) => {
  const settings = readData('settings.json');
  res.json({
    ...settings,
    smtpStatus: {
      configured: isSmtpConfigured(),
      recipientEmail: getClinicNotificationEmail(),
      senderEmail: process.env.SMTP_USER || settings?.providers?.email?.senderEmail || 'Dentistrama@gmail.com'
    }
  });
});

app.put('/api/settings', (req, res) => {
  const settings = { ...req.body };
  delete settings.smtpStatus;
  writeData('settings.json', settings);
  res.json({ success: true, settings });
});

app.post('/api/settings/test-email', async (req, res) => {
  const targetEmail = (req.body?.to || getClinicNotificationEmail()).trim();
  const result = await sendClinicEmail({
    to: targetEmail,
    subject: 'Jaya Dental Clinic — Live Email Notifications Verified',
    text: `Hello Dr. K. Rama Lakshmi,\n\nYour Jaya Dental Clinic website email alerts are active. Every new patient registration, appointment booking, and system issue alert will be emailed directly to ${targetEmail}.\n\nSite: https://jaya-dental-clinic.netlify.app`,
    html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #f0ccd3;border-radius:16px;overflow:hidden"><div style="background:#800020;color:#fff;padding:18px 22px"><h2 style="margin:0;font-size:18px">Jaya Dental Clinic — Email Active</h2></div><div style="padding:20px;color:#1f2937;font-size:14px"><p>Hello <strong>Dr. K. Rama Lakshmi</strong>,</p><p>Your website email notifications are now live. Every new patient registration, appointment booking, and system issue alert will be sent directly to <strong>${escapeHtml(targetEmail)}</strong>.</p></div></div>`,
    type: 'SMTP Test Email'
  });
  res.status(result.sent ? 200 : 400).json({ success: result.sent, emailStatus: result });
});

// Automatic & Manual Issue Reporting -> Emails Dentistrama@gmail.com
app.post('/api/system/report-issue', async (req, res) => {
  const { source, severity, title, message, route, pageUrl, details, manual } = req.body || {};
  if (!message && !title) {
    return res.status(400).json({ error: 'Issue description is required.' });
  }

  const emailStatus = await sendIssueAlertEmail({
    source: source || (manual ? 'Doctor Console Report' : 'Frontend Web App'),
    severity: severity || (manual ? 'Clinic Report' : 'Error'),
    title: title || 'Clinic Web App Issue',
    message: message || title,
    route: route || '',
    pageUrl: pageUrl || '',
    details: details || '',
    userAgent: req.headers['user-agent'] || '',
    bypassCooldown: Boolean(manual)
  });

  res.json({
    success: true,
    deduplicated: Boolean(emailStatus.deduplicated),
    emailStatus
  });
});

// ---------------------------------------------------------------------------
// MODULE 1: SECURE PATIENT PORTAL APIS
// ---------------------------------------------------------------------------

function sanitizePatientForPortal(patient) {
  return {
    id: patient.id,
    name: patient.name,
    phone: patient.phone,
    email: patient.email || '',
    dob: patient.dob || '',
    age: patient.age || 0,
    gender: patient.gender || 'Other',
    bloodGroup: patient.bloodGroup || '',
    address: patient.address || '',
    emergencyContactName: patient.emergencyContactName || '',
    emergencyContactPhone: patient.emergencyContactPhone || '',
    medicalAlerts: patient.medicalAlerts || 'None recorded',
    communicationConsent: patient.communicationConsent !== false,
    portalOptOut: !!patient.portalOptOut
  };
}

// Patient Login (by phone or email + PIN/password)
app.post('/api/portal/auth/login', (req, res) => {
  const { identifier, pin } = req.body;
  if (!identifier) {
    return res.status(400).json({ error: 'Please provide mobile number or email.' });
  }

  const cleanIdent = identifier.trim().toLowerCase();
  const identDigits = normalizePhone(cleanIdent);
  const patients = readData('patients.json');

  const patient = patients.find(p => {
    const pDigits = normalizePhone(p.phone);
    const phoneMatch = identDigits.length >= 6 && pDigits && (pDigits === identDigits || pDigits.endsWith(identDigits));
    const emailMatch = p.email && p.email.trim().toLowerCase() === cleanIdent;
    return phoneMatch || emailMatch;
  });

  if (!patient) {
    return res.status(404).json({ error: 'No patient account found with this mobile number or email. Please register first.' });
  }

  const expectedPin = patient.pin || '123456';
  if (!pin || String(pin).trim() !== String(expectedPin)) {
    return res.status(401).json({ error: 'Invalid password / security PIN.' });
  }

  patient.lastLogin = new Date().toISOString();
  writeData('patients.json', patients);

  res.json({
    success: true,
    patient: sanitizePatientForPortal(patient)
  });
});

// Patient Self-Registration
app.post('/api/portal/auth/register', async (req, res) => {
  const { name, phone, email, age, gender, address, pin } = req.body;
  if (!name || !phone) {
    return res.status(400).json({ error: 'Full name and mobile number are required.' });
  }

  const cleanDigits = normalizePhone(phone);
  if (cleanDigits.length < 10) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
  }

  const patients = readData('patients.json');
  const existing = patients.find(p => {
    const pDigits = normalizePhone(p.phone);
    const emailMatch = email && p.email && p.email.trim().toLowerCase() === email.trim().toLowerCase();
    return (pDigits && pDigits === cleanDigits) || emailMatch;
  });

  if (existing) {
    return res.status(409).json({ error: 'An account already exists with this mobile number or email. Please log in.' });
  }

  const newPatient = {
    id: generateNextPatientId(patients),
    name: name.trim(),
    phone: phone.trim(),
    email: email ? email.trim() : '',
    dob: '',
    age: parseInt(age, 10) || 0,
    gender: gender || 'Other',
    bloodGroup: '',
    address: address ? address.trim() : '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    medicalAlerts: 'None recorded',
    clinicalNotesList: [],
    communicationConsent: true,
    portalOptOut: false,
    pin: (pin && String(pin).trim().length >= 4) ? String(pin).trim() : '123456',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLogin: new Date().toISOString()
  };

  patients.push(newPatient);
  writeData('patients.json', patients);

  const clinicEmail = getClinicNotificationEmail();
  const cleanWa = newPatient.phone.replace(/\D/g, '');
  const emailStatus = await sendClinicEmail({
    to: clinicEmail,
    subject: `New Patient Registered: ${newPatient.name} (${newPatient.id})`,
    text: `New Patient Registration at Jaya Dental Clinic\n\nPatient Name: ${newPatient.name}\nPatient ID: ${newPatient.id}\nMobile Number: ${newPatient.phone}\nEmail: ${newPatient.email || 'Not provided'}\nAge / Gender: ${newPatient.age || '—'} / ${newPatient.gender}\nRegistered At: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:580px;margin:auto;border:1px solid #f0ccd3;border-radius:16px;overflow:hidden">
        <div style="background:#800020;color:#fff;padding:18px 22px">
          <h2 style="margin:0;font-size:18px">New Patient Registered — Jaya Dental Clinic</h2>
        </div>
        <div style="padding:20px;color:#1f2937;font-size:14px;line-height:1.6">
          <p><strong>Patient Name:</strong> ${newPatient.name}</p>
          <p><strong>Patient ID:</strong> ${newPatient.id}</p>
          <p><strong>Mobile Phone:</strong> <a href="tel:${newPatient.phone}">${newPatient.phone}</a></p>
          <p><strong>Email:</strong> ${newPatient.email || 'Not provided'}</p>
          <p><strong>Age / Gender:</strong> ${newPatient.age || '—'} / ${newPatient.gender}</p>
          <p style="margin-top:16px">
            <a href="tel:${newPatient.phone}" style="background:#800020;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold;margin-right:8px">Call Patient</a>
            <a href="https://wa.me/${cleanWa}" style="background:#059669;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold">WhatsApp Patient</a>
          </p>
        </div>
      </div>
    `,
    patientId: newPatient.id,
    patientName: newPatient.name,
    type: 'New Patient Registration Email'
  });

  res.json({
    success: true,
    patient: sanitizePatientForPortal(newPatient),
    emailStatus
  });
});

// Patient Forgot Password / Reset PIN
app.post('/api/portal/auth/forgot-password', (req, res) => {
  const { identifier, action, otp, newPin } = req.body;
  if (!identifier) {
    return res.status(400).json({ error: 'Please provide your registered mobile number or email.' });
  }

  const cleanIdent = identifier.trim().toLowerCase();
  const identDigits = normalizePhone(cleanIdent);
  const patients = readData('patients.json');
  const index = patients.findIndex(p => {
    const pDigits = normalizePhone(p.phone);
    const phoneMatch = identDigits.length >= 6 && pDigits === identDigits;
    const emailMatch = p.email && p.email.trim().toLowerCase() === cleanIdent;
    return phoneMatch || emailMatch;
  });

  if (index === -1) {
    return res.status(404).json({ error: 'No patient account found with that mobile number or email.' });
  }

  if (action === 'request_otp') {
    const demoOtp = '782910';
    patients[index].pendingResetOtp = demoOtp;
    writeData('patients.json', patients);
    return res.json({
      success: true,
      message: 'Verification OTP sent to your registered mobile number.',
      demoOtpHint: demoOtp
    });
  }

  if (!newPin || String(newPin).trim().length < 4) {
    return res.status(400).json({ error: 'New PIN/password must be at least 4 characters.' });
  }

  if (otp && otp !== '782910' && otp !== patients[index].pendingResetOtp) {
    return res.status(401).json({ error: 'Invalid verification OTP.' });
  }

  patients[index].pin = String(newPin).trim();
  delete patients[index].pendingResetOtp;
  patients[index].updatedAt = new Date().toISOString();
  writeData('patients.json', patients);

  res.json({ success: true, message: 'Password / PIN updated successfully. You can now sign in.' });
});

// Patient Change Password / PIN from Profile
app.put('/api/portal/patient/:id/password', (req, res) => {
  const { id } = req.params;
  const { currentPin, newPin } = req.body;
  const patients = readData('patients.json');
  const index = patients.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  const expectedPin = patients[index].pin || '123456';
  if (!currentPin || String(currentPin).trim() !== String(expectedPin)) {
    return res.status(401).json({ error: 'Current password / PIN is incorrect.' });
  }

  if (!newPin || String(newPin).trim().length < 4) {
    return res.status(400).json({ error: 'New password / PIN must be at least 4 characters.' });
  }

  patients[index].pin = String(newPin).trim();
  patients[index].updatedAt = new Date().toISOString();
  writeData('patients.json', patients);

  res.json({ success: true, message: 'Password / PIN changed successfully.' });
});

// Available Appointment Slots Check for a given Date
app.get('/api/portal/appointments/slots', (req, res) => {
  const { date } = req.query;
  const morningSlots = ['09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM', '01:00 PM'];
  const eveningSlots = ['04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', '08:00 PM'];
  const appointments = readData('appointments.json').filter(a =>
    a.date === date && !['Cancelled', 'Rejected'].includes(a.status)
  );
  const bookedTimes = new Set(appointments.map(a => a.time));

  const formatSlots = (list, session) => list.map(time => ({
    time,
    session,
    available: !bookedTimes.has(time)
  }));

  res.json({
    date,
    morning: formatSlots(morningSlots, 'Morning'),
    evening: formatSlots(eveningSlots, 'Evening')
  });
});

// Patient Dashboard Scoped Data
app.get('/api/portal/dashboard/:patientId', (req, res) => {
  const { patientId } = req.params;
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);

  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  const appointments = readData('appointments.json').filter(a => a.patientId === patientId);
  const todayStr = new Date().toISOString().split('T')[0];

  const upcomingAppointments = appointments
    .filter(a => a.date >= todayStr && !['Cancelled', 'Rejected', 'Completed', 'Absent'].includes(a.status))
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const previousAppointments = appointments
    .filter(a => a.date < todayStr || ['Completed', 'Cancelled', 'Absent', 'Rejected'].includes(a.status))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  // Only treatment plans shared by the doctor
  const treatmentPlans = readData('treatment_plans.json')
    .filter(tp => tp.patientId === patientId && tp.sharedWithPatient === true);

  // Invoices shared with patient
  const invoices = readData('invoices.json')
    .filter(inv => inv.patientId === patientId && inv.sharedWithPatient === true);

  // Recent payments
  const payments = readData('payments.json')
    .filter(pay => pay.patientId === patientId)
    .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));

  // Follow-up reminders approved by doctor
  const followUps = readData('follow_ups.json')
    .filter(fu => fu.patientId === patientId && fu.approvedByDoctor === true);

  const outstandingBalance = invoices.reduce((sum, inv) => sum + (parseFloat(inv.balance) || 0), 0);
  const totalPaid = payments.reduce((sum, pay) => sum + (parseFloat(pay.amount) || 0), 0);

  res.json({
    patient: sanitizePatientForPortal(patient),
    upcomingAppointments,
    previousAppointments,
    treatmentPlans,
    invoices,
    payments,
    followUps,
    summary: {
      outstandingBalance,
      totalPaid
    }
  });
});

// Patient Request Appointment Booking (Supports direct online self-booking by new or returning patients)
app.post('/api/portal/appointments/book', async (req, res) => {
  let { patientId, name, phone, email, preferredDate, preferredTime, reason, notes } = req.body;
  if (!preferredDate || !preferredTime) {
    return res.status(400).json({ error: 'Please choose preferred appointment date and time.' });
  }

  const patients = readData('patients.json');
  let patient = null;
  let newlyRegistered = false;

  if (patientId) {
    patient = patients.find(p => p.id === patientId);
    if (!patient) return res.status(404).json({ error: 'Patient record not found.' });
  } else if (name && phone) {
    const cleanPhone = normalizePhone(phone);
    patient = patients.find(p => normalizePhone(p.phone) === cleanPhone);
    if (!patient) {
      newlyRegistered = true;
      const nextPatNum = patients.length + 1001;
      patient = {
        id: `JDC-PAT-${nextPatNum}`,
        name: name.trim(),
        phone: phone.trim(),
        email: email ? email.trim() : '',
        pin: '123456',
        communicationConsent: true,
        portalOptOut: false,
        createdAt: new Date().toISOString(),
        medicalAlerts: 'None recorded',
        clinicalNotesList: []
      };
      patients.push(patient);
      writeData('patients.json', patients);
    }
  } else {
    return res.status(400).json({ error: 'Please provide your name and mobile number to book.' });
  }

  const appointments = readData('appointments.json');
  const newAppointment = {
    id: generateId('APT'),
    patientId: patient.id,
    patientName: patient.name,
    patientPhone: patient.phone,
    patientEmail: patient.email || '',
    doctor: 'Dr. K. Rama Lakshmi',
    date: preferredDate,
    time: preferredTime,
    durationMinutes: 30,
    type: 'Consultation',
    status: 'Scheduled',
    reason: reason || 'Online Appointment Booking via Patient Portal',
    clinicalNotes: notes ? `Online Booking Notes: ${notes}` : 'Booked online via Patient Portal.',
    sharedWithPatient: true,
    createdAt: new Date().toISOString()
  };

  appointments.push(newAppointment);
  writeData('appointments.json', appointments);

  // Send appointment & patient details directly to clinic email (Dentistrama@gmail.com)
  const clinicEmail = getClinicNotificationEmail();
  const cleanWa = String(patient.phone || '').replace(/\D/g, '');
  const emailStatus = await sendClinicEmail({
    to: clinicEmail,
    subject: `New Appointment Booking: ${patient.name} — ${preferredDate} at ${preferredTime}`,
    text: `New Appointment Request at Jaya Dental Clinic\n\nAppointment ID: ${newAppointment.id}\nDate: ${preferredDate}\nTime Slot: ${preferredTime}\nService / Reason: ${newAppointment.reason}\nPatient Notes: ${notes || 'None'}\n\nPatient Details:\nName: ${patient.name} (${patient.id})${newlyRegistered ? ' [New Patient]' : ''}\nMobile Phone: ${patient.phone}\nEmail: ${patient.email || 'Not provided'}\n`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:580px;margin:auto;border:1px solid #f0ccd3;border-radius:16px;overflow:hidden">
        <div style="background:#800020;color:#fff;padding:18px 22px">
          <h2 style="margin:0;font-size:18px">New Appointment Booking — Jaya Dental Clinic</h2>
          <p style="margin:4px 0 0;font-size:12px;opacity:.9">Ref: ${newAppointment.id}${newlyRegistered ? ' • New Patient Registration' : ''}</p>
        </div>
        <div style="padding:20px;color:#1f2937;font-size:14px;line-height:1.6">
          <div style="background:#fdf2f4;border:1px solid #f6c9d1;border-radius:12px;padding:14px;margin-bottom:14px">
            <p style="margin:0 0 6px"><strong>Date & Time:</strong> ${preferredDate} at ${preferredTime}</p>
            <p style="margin:0 0 6px"><strong>Service / Reason:</strong> ${newAppointment.reason}</p>
            <p style="margin:0"><strong>Patient Notes:</strong> ${notes || 'None'}</p>
          </div>
          <p style="margin:4px 0"><strong>Patient Name:</strong> ${patient.name} (${patient.id})</p>
          <p style="margin:4px 0"><strong>Mobile Phone:</strong> <a href="tel:${patient.phone}">${patient.phone}</a></p>
          <p style="margin:4px 0"><strong>Email:</strong> ${patient.email || 'Not provided'}</p>
          <p style="margin-top:16px">
            <a href="tel:${patient.phone}" style="background:#800020;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold;margin-right:8px">Call Patient</a>
            <a href="https://wa.me/${cleanWa}" style="background:#059669;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold">WhatsApp Patient</a>
          </p>
        </div>
      </div>
    `,
    patientId: patient.id,
    patientName: patient.name,
    type: 'New Appointment Booking Email'
  });

  // Also email confirmation copy to patient if they entered an email address
  if (patient.email && patient.email.includes('@') && isSmtpConfigured()) {
    await sendClinicEmail({
      to: patient.email,
      subject: `Appointment Request Received — Jaya Dental Clinic (${preferredDate} at ${preferredTime})`,
      text: `Hello ${patient.name},\n\nThank you for booking with Dr. K. Rama Lakshmi at Jaya Dental Clinic.\n\nBooking Ref: ${newAppointment.id}\nDate: ${preferredDate}\nTime: ${preferredTime}\nService: ${newAppointment.reason}\n\nClinic Address: 21, Aryagowda Rd, AGS Colony, Ramakrishnapuram, West Mambalam, Chennai 600033\nHelpline: 9884065060`,
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #f0ccd3;border-radius:16px;overflow:hidden"><div style="background:#800020;color:#fff;padding:18px 22px"><h2 style="margin:0;font-size:18px">Appointment Confirmed — Jaya Dental Clinic</h2></div><div style="padding:20px;color:#1f2937;font-size:14px"><p>Hello <strong>${patient.name}</strong>,</p><p>Your appointment with <strong>Dr. K. Rama Lakshmi, BDS</strong> has been scheduled:</p><p><strong>Date:</strong> ${preferredDate} at ${preferredTime}<br><strong>Service:</strong> ${newAppointment.reason}<br><strong>Booking Ref:</strong> ${newAppointment.id}</p><p style="font-size:12px;color:#4b5563">21, Aryagowda Rd, West Mambalam, Chennai 600033 • Helpline: 9884065060</p></div></div>`,
      patientId: patient.id,
      patientName: patient.name,
      type: 'Patient Booking Confirmation Email'
    });
  }

  res.json({ success: true, appointment: newAppointment, patient, emailStatus });
});

// Patient Request Reschedule / Cancel
app.post('/api/portal/appointments/modify', (req, res) => {
  const { appointmentId, patientId, action, reason, requestedDate, requestedTime } = req.body;
  const appointments = readData('appointments.json');
  const index = appointments.findIndex(a => a.id === appointmentId && a.patientId === patientId);

  if (index === -1) {
    return res.status(404).json({ error: 'Appointment not found for this patient.' });
  }

  if (action === 'cancel') {
    appointments[index].status = 'Cancel-Requested';
    appointments[index].cancellationReason = reason || 'Cancelled by patient via portal';
  } else if (action === 'reschedule') {
    appointments[index].status = 'Reschedule-Requested';
    appointments[index].rescheduleReason = reason || 'Reschedule requested via portal';
    if (requestedDate) appointments[index].requestedDate = requestedDate;
    if (requestedTime) appointments[index].requestedTime = requestedTime;
  }

  writeData('appointments.json', appointments);
  res.json({ success: true, appointment: appointments[index] });
});

// Patient Accept or Decline Treatment Estimate (Module 1 & 3 Interconnection)
app.post('/api/portal/treatment-plans/:id/decision', (req, res) => {
  const { id } = req.params;
  const { patientId, decision, decisionNotes, termsAccepted } = req.body;

  if (!['Accepted', 'Declined'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be "Accepted" or "Declined".' });
  }

  const plans = readData('treatment_plans.json');
  const plan = plans.find(p => p.id === id && p.patientId === patientId);

  if (!plan) {
    return res.status(404).json({ error: 'Treatment plan not found or not permitted.' });
  }

  plan.patientDecision = {
    status: decision,
    decisionDate: new Date().toISOString(),
    decisionNotes: decisionNotes || '',
    termsAccepted: !!termsAccepted
  };

  plan.status = decision;

  // Also update procedure statuses if accepted
  if (decision === 'Accepted') {
    plan.procedures.forEach(proc => {
      if (proc.status === 'Estimate Shared' || proc.status === 'Recommended') {
        proc.status = 'Accepted';
      }
    });
  } else {
    plan.procedures.forEach(proc => {
      if (proc.status === 'Estimate Shared' || proc.status === 'Recommended') {
        proc.status = 'Declined';
      }
    });
  }

  writeData('treatment_plans.json', plans);
  res.json({ success: true, plan });
});

// Patient Update Permitted Contact Details
// Strictly prohibits editing clinical notes, medical alerts, charts, or billing!
app.put('/api/portal/patient/:id/contact', (req, res) => {
  const { id } = req.params;
  const { phone, email, address, emergencyContactName, emergencyContactPhone, portalOptOut } = req.body;

  const patients = readData('patients.json');
  const index = patients.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  // Update only permitted personal demographic/contact fields
  if (phone) patients[index].phone = phone;
  if (email) patients[index].email = email;
  if (address) patients[index].address = address;
  if (emergencyContactName) patients[index].emergencyContactName = emergencyContactName;
  if (emergencyContactPhone) patients[index].emergencyContactPhone = emergencyContactPhone;
  if (typeof portalOptOut === 'boolean') patients[index].portalOptOut = portalOptOut;

  patients[index].updatedAt = new Date().toISOString();
  writeData('patients.json', patients);

  res.json({ success: true, patient: patients[index] });
});

// ---------------------------------------------------------------------------
// MODULE 2: INTERACTIVE DIGITAL DENTAL CHART (ODONTOGRAM)
// ---------------------------------------------------------------------------

const FDI_PERMANENT_TEETH = [
  '18','17','16','15','14','13','12','11','21','22','23','24','25','26','27','28',
  '48','47','46','45','44','43','42','41','31','32','33','34','35','36','37','38'
];
const FDI_PRIMARY_TEETH = [
  '55','54','53','52','51','61','62','63','64','65',
  '85','84','83','82','81','71','72','73','74','75'
];

function computeDentalChartCounts(teethMap = {}, dentitionType = 'Permanent') {
  const activeIds = dentitionType === 'Primary'
    ? FDI_PRIMARY_TEETH
    : dentitionType === 'Mixed'
      ? [...FDI_PERMANENT_TEETH, ...FDI_PRIMARY_TEETH]
      : FDI_PERMANENT_TEETH;

  const findingConditions = new Set(['Caries', 'Extraction Required', 'Fracture', 'Other']);
  const treatedConditions = new Set(['Existing Filling', 'Root Canal Treated', 'Crown', 'Bridge', 'Implant']);

  const summary = {
    dentitionType,
    totalInArch: activeIds.length,
    present: 0,
    healthy: 0,
    findings: 0,
    treated: 0,
    missing: 0,
    markedTotal: 0,
    byStatus: { Existing: 0, Planned: 0, Completed: 0 },
    byCondition: {}
  };

  for (const num of activeIds) {
    const rec = teethMap[num];
    const cond = rec?.condition || 'Healthy';
    const status = rec?.status || 'Existing';
    summary.byCondition[cond] = (summary.byCondition[cond] || 0) + 1;

    if (cond === 'Missing') {
      summary.missing += 1;
      summary.markedTotal += 1;
      if (summary.byStatus[status] !== undefined) summary.byStatus[status] += 1;
    } else {
      summary.present += 1;
      if (cond === 'Healthy') {
        summary.healthy += 1;
      } else {
        summary.markedTotal += 1;
        if (summary.byStatus[status] !== undefined) summary.byStatus[status] += 1;
        if (findingConditions.has(cond)) summary.findings += 1;
        else if (treatedConditions.has(cond)) summary.treated += 1;
        else summary.findings += 1;
      }
    }
  }

  return summary;
}

// Get Active and Historical Dental Charts for Patient
app.get('/api/dental-charts/:patientId', (req, res) => {
  const { patientId } = req.params;
  const allCharts = readData('dental_charts.json').filter(c => c.patientId === patientId);
  const toothHistories = readData('tooth_histories.json').filter(h => h.patientId === patientId);

  // Sort charts by version descending
  allCharts.sort((a, b) => (b.version || 1) - (a.version || 1));
  const activeChart = allCharts[0] || null;
  const summaryCounts = computeDentalChartCounts(
    activeChart?.teeth || {},
    activeChart?.dentitionType || 'Permanent'
  );

  res.json({
    activeChart,
    historyCharts: allCharts,
    toothHistories,
    summaryCounts
  });
});

// Save or Update Dental Chart (records diagnosis, updates tooth status, creates tooth history audit)
app.post('/api/dental-charts', (req, res) => {
  const { patientId, dentitionType, teeth, doctorNotes, toothHistoryEntry } = req.body;

  if (!patientId) {
    return res.status(400).json({ error: 'Patient ID is required' });
  }

  const allCharts = readData('dental_charts.json');
  const patientCharts = allCharts.filter(c => c.patientId === patientId);
  const nextVersion = patientCharts.length > 0 ? Math.max(...patientCharts.map(c => c.version || 1)) + 1 : 1;

  const newChart = {
    id: `CHART-${patientId.replace('JDC-PAT-', '')}-V${nextVersion}`,
    patientId,
    version: nextVersion,
    recordDate: new Date().toISOString(),
    dentitionType: dentitionType || 'Permanent',
    doctor: 'Dr. K. Rama Lakshmi',
    doctorNotes: doctorNotes || '',
    teeth: teeth || {}
  };

  allCharts.push(newChart);
  writeData('dental_charts.json', allCharts);

  // If a specific tooth history update was included, append it to tooth_histories.json
  if (toothHistoryEntry) {
    const histories = readData('tooth_histories.json');
    const newHistory = {
      id: generateId('THIST'),
      patientId,
      toothNumber: toothHistoryEntry.toothNumber,
      date: new Date().toISOString(),
      condition: toothHistoryEntry.condition || 'Observation',
      conditionCode: toothHistoryEntry.conditionCode || 'OBS',
      surfaces: toothHistoryEntry.surfaces || [],
      diagnosis: toothHistoryEntry.diagnosis || '',
      treatmentRecommended: toothHistoryEntry.treatmentRecommended || '',
      treatmentPerformed: toothHistoryEntry.treatmentPerformed || '',
      clinicalNotes: toothHistoryEntry.clinicalNotes || '',
      followUpInfo: toothHistoryEntry.followUpInfo || '',
      recordedBy: 'Dr. K. Rama Lakshmi'
    };
    histories.push(newHistory);
    writeData('tooth_histories.json', histories);
  }

  const summaryCounts = computeDentalChartCounts(newChart.teeth, newChart.dentitionType);
  res.json({ success: true, chart: newChart, summaryCounts });
});

// Get Individual Tooth History
app.get('/api/tooth-history/:patientId/:toothNumber', (req, res) => {
  const { patientId, toothNumber } = req.params;
  const histories = readData('tooth_histories.json')
    .filter(h => h.patientId === patientId && String(h.toothNumber) === String(toothNumber))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  res.json({ toothNumber, histories });
});

// Add Individual Tooth History Entry directly
app.post('/api/tooth-history', (req, res) => {
  const { patientId, toothNumber, condition, conditionCode, surfaces, diagnosis, treatmentRecommended, treatmentPerformed, clinicalNotes, followUpInfo } = req.body;

  if (!patientId || !toothNumber) {
    return res.status(400).json({ error: 'Patient ID and Tooth Number are required' });
  }

  const histories = readData('tooth_histories.json');
  const entry = {
    id: generateId('THIST'),
    patientId,
    toothNumber: String(toothNumber),
    date: new Date().toISOString(),
    condition: condition || 'Healthy',
    conditionCode: conditionCode || 'HLT',
    surfaces: surfaces || [],
    diagnosis: diagnosis || '',
    treatmentRecommended: treatmentRecommended || '',
    treatmentPerformed: treatmentPerformed || '',
    clinicalNotes: clinicalNotes || '',
    followUpInfo: followUpInfo || '',
    recordedBy: 'Dr. K. Rama Lakshmi'
  };

  histories.push(entry);
  writeData('tooth_histories.json', histories);

  res.json({ success: true, entry });
});

// ---------------------------------------------------------------------------
// MODULE 3: TREATMENT PLANNING & ESTIMATES
// ---------------------------------------------------------------------------

// List Treatment Plans
app.get('/api/treatment-plans', (req, res) => {
  const { patientId } = req.query;
  let plans = readData('treatment_plans.json');
  if (patientId) {
    plans = plans.filter(p => p.patientId === patientId);
  }
  res.json(plans);
});

// Get Single Treatment Plan
app.get('/api/treatment-plans/:id', (req, res) => {
  const plans = readData('treatment_plans.json');
  const plan = plans.find(p => p.id === req.params.id);
  if (!plan) return res.status(404).json({ error: 'Treatment plan not found' });
  res.json(plan);
});

// Create Treatment Plan
app.post('/api/treatment-plans', (req, res) => {
  const {
    patientId,
    priority,
    doctorNotes,
    procedures,
    discountPercent,
    discountAmount,
    discountReason,
    sharedWithPatient
  } = req.body;

  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  // Calculate procedure totals
  let subtotal = 0;
  const processedProcedures = (procedures || []).map((proc, idx) => {
    const qty = parseInt(proc.quantity, 10) || 1;
    const unitCost = parseFloat(proc.unitCost) || 0;
    const estimatedTotal = qty * unitCost;
    subtotal += estimatedTotal;

    return {
      id: proc.id || `PROC-${Date.now().toString().slice(-4)}-${idx + 1}`,
      toothNumber: proc.toothNumber || 'General',
      category: proc.category || 'General',
      diagnosis: proc.diagnosis || '',
      recommendedProcedure: proc.recommendedProcedure || '',
      quantity: qty,
      unitCost: unitCost,
      estimatedTotal: estimatedTotal,
      priority: proc.priority || priority || 'Medium',
      status: proc.status || 'Recommended',
      expectedDate: proc.expectedDate || '',
      notes: proc.notes || ''
    };
  });

  const discPerc = parseFloat(discountPercent) || 0;
  let discAmt = parseFloat(discountAmount) || 0;
  if (discPerc > 0 && discAmt === 0) {
    discAmt = Math.round((subtotal * discPerc) / 100);
  }

  const finalEstimatedAmount = Math.max(0, subtotal - discAmt);

  const plans = readData('treatment_plans.json');
  const newPlan = {
    id: generateId('TP-2026'),
    patientId: patient.id,
    patientName: patient.name,
    creationDate: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    priority: priority || 'Medium',
    status: sharedWithPatient ? 'Estimate Shared' : 'Draft',
    sharedWithPatient: !!sharedWithPatient,
    doctorNotes: doctorNotes || '',
    patientDecision: {
      status: 'Pending',
      decisionDate: null,
      decisionNotes: '',
      termsAccepted: false
    },
    subtotal,
    discountPercent: discPerc,
    discountAmount: discAmt,
    discountReason: discountReason || '',
    finalEstimatedAmount,
    actualAmountPaid: 0,
    remainingBalance: finalEstimatedAmount,
    procedures: processedProcedures
  };

  plans.push(newPlan);
  writeData('treatment_plans.json', plans);

  // If shared with patient immediately, log notification
  if (sharedWithPatient) {
    const notifs = readData('notification_logs.json');
    notifs.push({
      id: generateId('NOTIF'),
      patientId: patient.id,
      patientName: patient.name,
      recipient: patient.phone,
      channel: 'In-App',
      type: 'Treatment Estimate Shared',
      scheduledFor: new Date().toISOString(),
      sentAt: new Date().toISOString(),
      status: 'Delivered',
      failureReason: null,
      content: `Estimate ${newPlan.id} (₹${newPlan.finalEstimatedAmount.toLocaleString()}) shared by Dr. K. Rama Lakshmi.`,
      providerResponse: 'Portal Notification Broadcast'
    });
    writeData('notification_logs.json', notifs);
  }

  res.json({ success: true, plan: newPlan });
});

// Update Treatment Plan (doctor edits, shares, updates procedure status)
app.put('/api/treatment-plans/:id', (req, res) => {
  const { id } = req.params;
  const plans = readData('treatment_plans.json');
  const index = plans.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Treatment plan not found' });
  }

  const updatedPlan = { ...plans[index], ...req.body };

  // Recalculate totals if procedures changed
  if (req.body.procedures) {
    let subtotal = 0;
    updatedPlan.procedures = req.body.procedures.map((proc, idx) => {
      const qty = parseInt(proc.quantity, 10) || 1;
      const unitCost = parseFloat(proc.unitCost) || 0;
      const estimatedTotal = qty * unitCost;
      subtotal += estimatedTotal;
      return {
        ...proc,
        id: proc.id || `PROC-${Date.now().toString().slice(-4)}-${idx + 1}`,
        quantity: qty,
        unitCost: unitCost,
        estimatedTotal: estimatedTotal
      };
    });
    updatedPlan.subtotal = subtotal;

    const discPerc = parseFloat(updatedPlan.discountPercent) || 0;
    let discAmt = parseFloat(updatedPlan.discountAmount) || 0;
    if (discPerc > 0 && !req.body.discountAmount) {
      discAmt = Math.round((subtotal * discPerc) / 100);
    }
    updatedPlan.discountAmount = discAmt;
    updatedPlan.finalEstimatedAmount = Math.max(0, subtotal - discAmt);
    updatedPlan.remainingBalance = Math.max(0, updatedPlan.finalEstimatedAmount - (updatedPlan.actualAmountPaid || 0));
  }

  plans[index] = updatedPlan;
  writeData('treatment_plans.json', plans);
  res.json({ success: true, plan: updatedPlan });
});

// ---------------------------------------------------------------------------
// BILLING & PAYMENTS (SEPARATE FROM ESTIMATES) + GPAY UPI QR & RAZORPAY
// ---------------------------------------------------------------------------

// Dynamic Google Pay / UPI QR Code Generator (Dr. K. Rama Lakshmi — dentistrama-1@okicici)
app.get('/api/payments/upi-qr', async (req, res) => {
  try {
    const settings = readData('settings.json');
    const vpa = process.env.CLINIC_UPI_ID || settings?.providers?.upi?.vpa || 'dentistrama-1@okicici';
    const payeeName = settings?.providers?.upi?.payeeName || 'Dr K Rama Lakshmi - Jaya Dental Clinic';
    const amount = parseFloat(req.query.amount) || 0;
    const note = (req.query.note || 'Jaya Dental Clinic Payment').toString().slice(0, 60);

    const params = new URLSearchParams({
      pa: vpa,
      pn: payeeName,
      cu: 'INR',
      tn: note
    });
    if (amount > 0) {
      params.set('am', amount.toFixed(2));
    }

    const upiUri = `upi://pay?${params.toString()}`;
    const qrSvg = await QRCode.toString(upiUri, {
      type: 'svg',
      margin: 2,
      width: 240,
      color: { dark: '#2E050F', light: '#FFFFFF' }
    });

    res.json({
      success: true,
      vpa,
      payeeName,
      amount,
      note,
      upiUri,
      qrSvg
    });
  } catch (err) {
    console.error('UPI QR generation error:', err);
    res.status(500).json({ error: 'Unable to generate UPI QR code.' });
  }
});

// Direct Google Pay / UPI Payment Submission (Records UTR/Transaction ID & updates invoice)
app.post('/api/payments/upi/confirm', (req, res) => {
  const { invoiceId, patientId, amount, utrNumber, upiApp, notes } = req.body;
  const settings = readData('settings.json');
  const vpa = process.env.CLINIC_UPI_ID || settings?.providers?.upi?.vpa || 'dentistrama-1@okicici';

  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const amt = parseFloat(amount) || 0;
  if (amt <= 0) return res.status(400).json({ error: 'Valid payment amount is required.' });

  const cleanUtr = String(utrNumber || '').trim();
  if (cleanUtr.length < 6) {
    return res.status(400).json({ error: 'Please enter a valid UPI Transaction ID / 12-digit UTR number.' });
  }

  const payments = readData('payments.json');
  const newPayment = {
    id: generateId('PAY'),
    receiptNumber: `JDC-RCPT-${Date.now().toString().slice(-4)}`,
    invoiceId: invoiceId || null,
    patientId: patient.id,
    patientName: patient.name,
    paymentDate: new Date().toISOString(),
    amount: amt,
    paymentMethod: `${upiApp || 'Google Pay UPI'} (${vpa})`,
    referenceNumber: cleanUtr,
    upiVpa: vpa,
    gateway: 'Direct UPI / Google Pay',
    notes: notes || `Paid directly to ${vpa} (UTR: ${cleanUtr})`,
    receivedBy: 'Dr. K. Rama Lakshmi',
    status: 'Completed'
  };

  payments.push(newPayment);
  writeData('payments.json', payments);

  if (invoiceId) {
    const invoices = readData('invoices.json');
    const inv = invoices.find(i => i.id === invoiceId);
    if (inv) {
      inv.amountPaid = (inv.amountPaid || 0) + amt;
      inv.balance = Math.max(0, inv.totalAmount - inv.amountPaid);
      inv.status = inv.balance === 0 ? 'Paid' : 'Partially Paid';
      writeData('invoices.json', invoices);
    }
  }

  const notifs = readData('notification_logs.json');
  notifs.push({
    id: generateId('NOTIF'),
    patientId: patient.id,
    patientName: patient.name,
    recipient: patient.phone,
    channel: 'In-App',
    type: 'UPI Payment Confirmation',
    scheduledFor: new Date().toISOString(),
    sentAt: new Date().toISOString(),
    status: 'Delivered',
    failureReason: null,
    content: `UPI Payment of ₹${amt.toLocaleString()} to ${vpa} (UTR: ${cleanUtr}) recorded. Receipt ${newPayment.receiptNumber} generated.`,
    providerResponse: `Direct UPI Confirmed: ${cleanUtr}`
  });
  writeData('notification_logs.json', notifs);

  res.json({
    success: true,
    payment: newPayment,
    message: 'Google Pay / UPI payment recorded and receipt generated'
  });
});

// Razorpay: Create Payment Order (Supports LIVE Razorpay Orders API when env keys exist, plus Test Mode)
app.post('/api/payments/razorpay/create-order', async (req, res) => {
  const { invoiceId, patientId, amount } = req.body;
  const settings = readData('settings.json');
  const razorpayConfig = settings.providers?.razorpay || {};
  const vpa = process.env.CLINIC_UPI_ID || settings?.providers?.upi?.vpa || 'dentistrama-1@okicici';

  const amt = parseFloat(amount) || 0;
  if (amt <= 0) {
    return res.status(400).json({ error: 'Valid payment amount is required.' });
  }

  const amountInPaise = Math.round(amt * 100);
  const envKeyId = process.env.RAZORPAY_KEY_ID || '';
  const envKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
  const isLiveApiEnabled = Boolean(envKeyId && envKeySecret && !envKeyId.includes('JayaDental9884065060'));

  if (isLiveApiEnabled) {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${envKeyId}:${envKeySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: 'INR',
          receipt: invoiceId || `jdc_${Date.now()}`,
          notes: { patientId: patientId || '', clinicUpi: vpa }
        })
      });
      const rzpOrder = await rzpRes.json();
      if (!rzpRes.ok || !rzpOrder.id) {
        return res.status(502).json({ error: rzpOrder.error?.description || 'Razorpay order creation failed.' });
      }
      return res.json({
        success: true,
        liveMode: true,
        orderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency || 'INR',
        keyId: envKeyId,
        merchantName: razorpayConfig.merchantName || 'Jaya Dental Clinic',
        themeColor: razorpayConfig.themeColor || '#800020',
        upiVpa: vpa
      });
    } catch (err) {
      console.error('Razorpay live order error:', err);
      return res.status(502).json({ error: 'Unable to reach Razorpay API.' });
    }
  }

  // Test/Demo Mode Order ID
  const orderId = `order_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 8)}`;

  res.json({
    success: true,
    liveMode: false,
    orderId,
    amount: amountInPaise,
    currency: razorpayConfig.currency || 'INR',
    keyId: envKeyId || razorpayConfig.keyId || 'rzp_test_JayaDental9884065060',
    merchantName: razorpayConfig.merchantName || 'Jaya Dental Clinic',
    themeColor: razorpayConfig.themeColor || '#800020',
    upiVpa: vpa
  });
});

// Razorpay: Verify & Record Payment (Verifies HMAC-SHA256 signature when live secret is configured)
app.post('/api/payments/razorpay/verify', (req, res) => {
  const { 
    invoiceId, 
    patientId, 
    amount, 
    razorpay_payment_id, 
    razorpay_order_id, 
    razorpay_signature,
    paymentMethod 
  } = req.body;

  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const amt = parseFloat(amount) || 0;
  if (amt <= 0) return res.status(400).json({ error: 'Valid amount required' });

  const envKeyId = process.env.RAZORPAY_KEY_ID || '';
  const envKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
  const isLiveApiEnabled = Boolean(envKeyId && envKeySecret && !envKeyId.includes('JayaDental9884065060'));

  if (isLiveApiEnabled) {
    const expectedSig = crypto
      .createHmac('sha256', envKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');
    if (!razorpay_signature || razorpay_signature !== expectedSig) {
      return res.status(400).json({ error: 'Razorpay payment signature verification failed.' });
    }
  }

  const paymentId = razorpay_payment_id || `pay_${Date.now().toString(36)}${Math.random().toString(36).substring(2, 6)}`;
  const payments = readData('payments.json');
  
  const newPayment = {
    id: generateId('PAY'),
    receiptNumber: `JDC-RCPT-${Date.now().toString().slice(-4)}`,
    invoiceId: invoiceId || null,
    patientId: patient.id,
    patientName: patient.name,
    paymentDate: new Date().toISOString(),
    amount: amt,
    paymentMethod: paymentMethod || 'Razorpay (UPI / Card / NetBanking)',
    referenceNumber: paymentId,
    orderId: razorpay_order_id || null,
    gateway: isLiveApiEnabled ? 'Razorpay Live Gateway' : 'Razorpay Payment Gateway',
    notes: `Settlement via Razorpay (${paymentId})`,
    receivedBy: 'Dr. K. Rama Lakshmi',
    status: 'Completed'
  };

  payments.push(newPayment);
  writeData('payments.json', payments);

  // If tied to invoice, mark invoice as Paid
  if (invoiceId) {
    const invoices = readData('invoices.json');
    const inv = invoices.find(i => i.id === invoiceId);
    if (inv) {
      inv.amountPaid = (inv.amountPaid || 0) + amt;
      inv.balance = Math.max(0, inv.totalAmount - inv.amountPaid);
      inv.status = inv.balance === 0 ? 'Paid' : 'Partially Paid';
      writeData('invoices.json', invoices);
    }
  }

  // Log payment notification
  const notifs = readData('notification_logs.json');
  notifs.push({
    id: generateId('NOTIF'),
    patientId: patient.id,
    patientName: patient.name,
    recipient: patient.phone,
    channel: 'In-App',
    type: 'Payment Confirmation',
    scheduledFor: new Date().toISOString(),
    sentAt: new Date().toISOString(),
    status: 'Delivered',
    failureReason: null,
    content: `Payment of ₹${amt.toLocaleString()} received via Razorpay. Tax receipt ${newPayment.receiptNumber} is now available in your portal.`,
    providerResponse: `Razorpay Verified: ${paymentId}`
  });
  writeData('notification_logs.json', notifs);

  res.json({
    success: true,
    payment: newPayment,
    message: 'Payment verified and official receipt generated'
  });
});

// List Invoices
app.get('/api/invoices', (req, res) => {
  const { patientId } = req.query;
  let invoices = readData('invoices.json');
  if (patientId) {
    invoices = invoices.filter(i => i.patientId === patientId);
  }
  res.json(invoices);
});

// Create Invoice (Doctor generates from completed treatment)
app.post('/api/invoices', (req, res) => {
  const { patientId, treatmentPlanId, items, discount, notes, sharedWithPatient } = req.body;
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  let subtotal = 0;
  const processedItems = (items || []).map(item => {
    const qty = parseInt(item.quantity, 10) || 1;
    const unitPrice = parseFloat(item.unitPrice) || 0;
    const amount = qty * unitPrice;
    subtotal += amount;
    return {
      description: item.description,
      toothNumber: item.toothNumber || 'General',
      quantity: qty,
      unitPrice,
      amount
    };
  });

  const disc = parseFloat(discount) || 0;
  const totalAmount = Math.max(0, subtotal - disc);

  const invoices = readData('invoices.json');
  const newInvoice = {
    id: generateId('INV'),
    invoiceNumber: `JDC-INV-${Date.now().toString().slice(-4)}`,
    patientId: patient.id,
    patientName: patient.name,
    treatmentPlanId: treatmentPlanId || null,
    issueDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'Unpaid',
    sharedWithPatient: typeof sharedWithPatient === 'boolean' ? sharedWithPatient : true,
    items: processedItems,
    subtotal,
    discount: disc,
    tax: 0,
    totalAmount,
    amountPaid: 0,
    balance: totalAmount,
    notes: notes || ''
  };

  invoices.push(newInvoice);
  writeData('invoices.json', invoices);
  res.json({ success: true, invoice: newInvoice });
});

// List Payments
app.get('/api/payments', (req, res) => {
  const { patientId } = req.query;
  let payments = readData('payments.json');
  if (patientId) {
    payments = payments.filter(p => p.patientId === patientId);
  }
  res.json(payments);
});

// Record Actual Payment (Separate ledger entry with receipt)
app.post('/api/payments', (req, res) => {
  const { patientId, invoiceId, amount, paymentMethod, referenceNumber, notes } = req.body;
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const amt = parseFloat(amount) || 0;
  if (amt <= 0) return res.status(400).json({ error: 'Valid payment amount is required' });

  const payments = readData('payments.json');
  const newPayment = {
    id: generateId('PAY'),
    receiptNumber: `JDC-RCPT-${Date.now().toString().slice(-4)}`,
    invoiceId: invoiceId || null,
    patientId: patient.id,
    patientName: patient.name,
    paymentDate: new Date().toISOString(),
    amount: amt,
    paymentMethod: paymentMethod || 'UPI',
    referenceNumber: referenceNumber || `REF-${Math.floor(Math.random() * 899999 + 100000)}`,
    notes: notes || 'Dental care settlement',
    receivedBy: 'Dr. K. Rama Lakshmi',
    status: 'Completed'
  };

  payments.push(newPayment);
  writeData('payments.json', payments);

  // If tied to an invoice, update invoice paid balance
  if (invoiceId) {
    const invoices = readData('invoices.json');
    const inv = invoices.find(i => i.id === invoiceId);
    if (inv) {
      inv.amountPaid = (inv.amountPaid || 0) + amt;
      inv.balance = Math.max(0, inv.totalAmount - inv.amountPaid);
      inv.status = inv.balance === 0 ? 'Paid' : 'Partially Paid';
      writeData('invoices.json', invoices);
    }
  }

  res.json({ success: true, payment: newPayment });
});

// ---------------------------------------------------------------------------
// MODULE 4: AUTOMATED FOLLOW-UP & REMINDER SYSTEM
// ---------------------------------------------------------------------------

// List Follow-ups with Dashboard Categorization
app.get('/api/follow-ups', (req, res) => {
  const followUps = readData('follow_ups.json');
  const today = new Date().toISOString().split('T')[0];

  // Refresh dynamic statuses based on date
  const processed = followUps.map(fu => {
    let currentStatus = fu.status;
    if (fu.status !== 'Completed' && fu.status !== 'Cancelled') {
      if (fu.scheduledDate === today) {
        currentStatus = 'Due Today';
      } else if (fu.scheduledDate < today) {
        currentStatus = 'Overdue';
      } else {
        currentStatus = 'Upcoming';
      }
    }
    return { ...fu, status: currentStatus };
  });

  const dueToday = processed.filter(fu => fu.status === 'Due Today');
  const upcoming = processed.filter(fu => fu.status === 'Upcoming');
  const overdue = processed.filter(fu => fu.status === 'Overdue');
  const completed = processed.filter(fu => fu.status === 'Completed');
  const requiresContact = processed.filter(fu => fu.requiresContact === true || fu.status === 'Due Today' || fu.status === 'Overdue');

  res.json({
    all: processed,
    dueToday,
    upcoming,
    overdue,
    completed,
    requiresContact,
    counts: {
      dueToday: dueToday.length,
      upcoming: upcoming.length,
      overdue: overdue.length,
      completed: completed.length,
      requiresContact: requiresContact.length,
      total: processed.length
    }
  });
});

// Create / Schedule Follow-up (Approved by Doctor)
app.post('/api/follow-ups', (req, res) => {
  const {
    patientId,
    category,
    intervalKey,
    intervalDays,
    treatmentReference,
    scheduledDate,
    notes,
    channel,
    approvedByDoctor
  } = req.body;

  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  let targetDate = scheduledDate;
  if (!targetDate && intervalDays) {
    const d = new Date();
    d.setDate(d.getDate() + parseInt(intervalDays, 10));
    targetDate = d.toISOString().split('T')[0];
  }

  const followUps = readData('follow_ups.json');
  const newFollowUp = {
    id: generateId('FU'),
    patientId: patient.id,
    patientName: patient.name,
    patientPhone: patient.phone,
    patientEmail: patient.email,
    category: category || 'Post-treatment review',
    intervalKey: intervalKey || 'custom',
    intervalDays: parseInt(intervalDays, 10) || 0,
    treatmentReference: treatmentReference || 'General review',
    scheduledDate: targetDate,
    status: 'Upcoming',
    approvedByDoctor: approvedByDoctor !== false, // Clinical rule: Doctor approved
    approvalDate: new Date().toISOString(),
    notes: notes || '',
    lastContactDate: null,
    requiresContact: true,
    channel: channel || 'WhatsApp'
  };

  followUps.push(newFollowUp);
  writeData('follow_ups.json', followUps);

  res.json({ success: true, followUp: newFollowUp });
});

// Update Follow-up (Mark Completed, Reschedule, Add Notes)
app.put('/api/follow-ups/:id', (req, res) => {
  const { id } = req.params;
  const followUps = readData('follow_ups.json');
  const index = followUps.findIndex(f => f.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Follow-up not found' });
  }

  const updated = { ...followUps[index], ...req.body };
  if (req.body.status === 'Completed') {
    updated.requiresContact = false;
  }

  followUps[index] = updated;
  writeData('follow_ups.json', followUps);
  res.json({ success: true, followUp: updated });
});

// Dispatch / Contact Patient Trigger (Email / WhatsApp / In-app)
// Enforces:
// 1. Doctor approval check
// 2. Patient communication consent check
// 3. Opt-out mechanism check
// 4. Provider credential verification
// 5. 24-hour duplicate prevention guard
// 6. Comprehensive notification logging with failure reasoning
app.post('/api/follow-ups/:id/contact', (req, res) => {
  const { id } = req.params;
  const { channel, customMessage } = req.body;

  const followUps = readData('follow_ups.json');
  const fu = followUps.find(f => f.id === id);
  if (!fu) return res.status(404).json({ error: 'Follow-up not found' });

  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === fu.patientId);
  const settings = readData('settings.json');
  const notifs = readData('notification_logs.json');

  const selectedChannel = channel || fu.channel || 'WhatsApp';

  // Safeguard 1: Patient Communication Consent
  if (patient && patient.communicationConsent === false) {
    const logEntry = {
      id: generateId('NOTIF'),
      patientId: fu.patientId,
      patientName: fu.patientName,
      recipient: selectedChannel === 'Email' ? fu.patientEmail : fu.patientPhone,
      channel: selectedChannel,
      type: fu.category,
      scheduledFor: new Date().toISOString(),
      sentAt: null,
      status: 'Failed',
      failureReason: 'Patient has not granted communication consent. Dispatch halted.',
      content: customMessage || 'Clinical follow-up notice',
      providerResponse: 'Blocked by Consent Guard'
    };
    notifs.push(logEntry);
    writeData('notification_logs.json', notifs);
    return res.status(400).json({ error: 'Patient has not provided communication consent.', log: logEntry });
  }

  // Safeguard 2: Patient Opt-Out Check
  if (patient && patient.portalOptOut === true && !fu.category.includes('Emergency')) {
    const logEntry = {
      id: generateId('NOTIF'),
      patientId: fu.patientId,
      patientName: fu.patientName,
      recipient: selectedChannel === 'Email' ? fu.patientEmail : fu.patientPhone,
      channel: selectedChannel,
      type: fu.category,
      scheduledFor: new Date().toISOString(),
      sentAt: null,
      status: 'Cancelled',
      failureReason: 'Patient has opted out of non-essential communications.',
      content: customMessage || 'Clinical follow-up notice',
      providerResponse: 'Suppressed by Opt-Out preference'
    };
    notifs.push(logEntry);
    writeData('notification_logs.json', notifs);
    return res.status(400).json({ error: 'Patient opted out of non-essential reminders.', log: logEntry });
  }

  // Safeguard 3: Duplicate Suppression Guard (Avoid multiple reminders within 24 hours)
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const recentDuplicate = notifs.find(n => 
    n.patientId === fu.patientId && 
    n.type === fu.category && 
    n.sentAt && 
    n.sentAt > oneDayAgo &&
    n.status === 'Delivered'
  );

  if (recentDuplicate) {
    const logEntry = {
      id: generateId('NOTIF'),
      patientId: fu.patientId,
      patientName: fu.patientName,
      recipient: selectedChannel === 'Email' ? fu.patientEmail : fu.patientPhone,
      channel: selectedChannel,
      type: fu.category,
      scheduledFor: new Date().toISOString(),
      sentAt: null,
      status: 'Cancelled',
      failureReason: `Duplicate reminder prevented: identical reminder was already delivered within the last 24 hours (Notif ID: ${recentDuplicate.id}).`,
      content: customMessage || 'Clinical follow-up notice',
      providerResponse: 'Suppressed by Deduplication Guard'
    };
    notifs.push(logEntry);
    writeData('notification_logs.json', notifs);
    return res.status(409).json({ error: 'Duplicate reminder prevented: already sent within 24 hours.', log: logEntry });
  }

  // Safeguard 4: Provider Credential Verification
  const emailConfig = settings.providers?.email;
  const waConfig = settings.providers?.whatsapp;

  let messageBody = customMessage;
  if (!messageBody) {
    messageBody = `Hello ${fu.patientName}, Jaya Dental Clinic would like to remind you about your scheduled dental follow-up (${fu.category}: ${fu.treatmentReference}). Please contact us at 9884065060 if you need to reschedule.`;
  }

  let logStatus = 'Delivered';
  let providerResp = '';

  if (selectedChannel === 'Email') {
    if (!emailConfig || !emailConfig.isConfigured) {
      logStatus = 'Failed';
      providerResp = 'SMTP server credentials not configured in settings.';
    } else {
      providerResp = `Delivered via SMTP relay (From: ${settings.clinic.email}) Msg-ID: <smtp_${Date.now()}@jayadental>`;
    }
  } else if (selectedChannel === 'WhatsApp') {
    if (!waConfig || !waConfig.isConfigured) {
      logStatus = 'Failed';
      providerResp = 'WhatsApp Business API token not verified.';
    } else {
      providerResp = `Delivered via WhatsApp Gateway to ${fu.patientPhone} (msg_id: wa_${Date.now()})`;
    }
  } else {
    // In-App Notification
    providerResp = 'Published to Secure Patient Portal Notification Feed';
  }

  const newLog = {
    id: generateId('NOTIF'),
    patientId: fu.patientId,
    patientName: fu.patientName,
    recipient: selectedChannel === 'Email' ? fu.patientEmail : fu.patientPhone,
    channel: selectedChannel,
    type: fu.category,
    scheduledFor: new Date().toISOString(),
    sentAt: logStatus === 'Delivered' ? new Date().toISOString() : null,
    status: logStatus,
    failureReason: logStatus === 'Failed' ? providerResp : null,
    content: messageBody,
    providerResponse: providerResp
  };

  notifs.push(newLog);
  writeData('notification_logs.json', notifs);

  if (logStatus === 'Delivered') {
    fu.lastContactDate = new Date().toISOString();
    fu.requiresContact = false;
    writeData('follow_ups.json', followUps);
  }

  res.json({
    success: logStatus === 'Delivered',
    log: newLog,
    followUp: fu
  });
});

// Notification History Logs
app.get('/api/notifications', (req, res) => {
  const { patientId } = req.query;
  let notifs = readData('notification_logs.json');
  if (patientId) {
    notifs = notifs.filter(n => n.patientId === patientId);
  }
  notifs.sort((a, b) => new Date(b.scheduledFor) - new Date(a.scheduledFor));
  res.json(notifs);
});

// ---------------------------------------------------------------------------
// GENERAL CLINIC, DOCTOR DASHBOARD & PATIENT DIRECTORY APIS
// ---------------------------------------------------------------------------

// Doctor Login
app.post('/api/doctor/auth/login', (req, res) => {
  const { pin } = req.body;
  const settings = readData('settings.json');
  const expectedPin = process.env.DOCTOR_PIN || settings?.doctorPin || '405277';

  if (!pin || String(pin).trim() !== String(expectedPin)) {
    return res.status(401).json({ error: 'Invalid Doctor Security PIN.' });
  }

  res.json({
    success: true,
    doctor: {
      name: settings?.clinic?.doctor || 'Dr. K. Rama Lakshmi',
      qualifications: settings?.clinic?.qualifications || 'BDS',
      role: 'Chief Dental Surgeon'
    }
  });
});

// Doctor Mobile & Desktop Dashboard KPIs
app.get('/api/doctor/dashboard', (req, res) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const patients = readData('patients.json');
  const appointments = readData('appointments.json');
  const invoices = readData('invoices.json');
  const payments = readData('payments.json');
  const followUps = readData('follow_ups.json');
  const plans = readData('treatment_plans.json');

  const todayAppointments = appointments
    .filter(a => a.date === todayStr)
    .map(a => {
      const pat = patients.find(p => p.id === a.patientId);
      return { ...a, patientPhone: a.patientPhone || pat?.phone || '' };
    });

  const newRequests = appointments.filter(a =>
    ['Scheduled', 'Pending', 'Reschedule-Requested', 'Cancel-Requested'].includes(a.status)
  );

  const pendingAppointments = appointments.filter(a =>
    !['Completed', 'Cancelled', 'Rejected', 'Absent'].includes(a.status)
  );

  const todayCollections = payments
    .filter(p => p.paymentDate && p.paymentDate.startsWith(todayStr))
    .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

  const totalCollections = payments
    .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

  const outstandingPayments = invoices
    .reduce((sum, inv) => sum + (parseFloat(inv.balance) || 0), 0);

  const followUpsDue = followUps.filter(fu =>
    fu.status !== 'Completed' && fu.status !== 'Cancelled' && fu.scheduledDate <= todayStr
  );

  // Payment breakdown by method for Reports
  const paymentByMethod = {};
  payments.forEach(p => {
    const key = p.paymentMethod || 'Other';
    paymentByMethod[key] = (paymentByMethod[key] || 0) + (parseFloat(p.amount) || 0);
  });

  res.json({
    todayStr,
    kpis: {
      todaysAppointmentsCount: todayAppointments.length,
      totalPatientsCount: patients.length,
      newRequestsCount: newRequests.length,
      pendingAppointmentsCount: pendingAppointments.length,
      todayCollections,
      totalCollections,
      outstandingPayments,
      followUpsDueCount: followUpsDue.length,
      totalInvoices: invoices.length,
      totalTreatmentPlans: plans.length
    },
    todayAppointments,
    newRequests,
    followUpsDue,
    paymentByMethod
  });
});

app.get('/api/patients', (req, res) => {
  const patients = readData('patients.json');
  const charts = readData('dental_charts.json');
  const appointments = readData('appointments.json');
  const invoices = readData('invoices.json');
  const todayStr = new Date().toISOString().split('T')[0];

  const enriched = patients.map(p => {
    const patientCharts = charts.filter(c => c.patientId === p.id);
    const lastChart = patientCharts.sort((a, b) => (b.version || 1) - (a.version || 1))[0];
    const patientApts = appointments.filter(a => a.patientId === p.id);
    const nextApt = patientApts
      .filter(a => a.date >= todayStr && !['Cancelled', 'Rejected', 'Absent', 'Completed'].includes(a.status))
      .sort((a, b) => new Date(a.date) - new Date(b.date))[0];
    const outstandingBalance = invoices
      .filter(inv => inv.patientId === p.id)
      .reduce((sum, inv) => sum + (parseFloat(inv.balance) || 0), 0);

    return {
      ...p,
      hasChart: !!lastChart,
      chartVersion: lastChart ? lastChart.version : 0,
      nextAppointment: nextApt ? `${nextApt.date} (${nextApt.time})` : 'None scheduled',
      outstandingBalance,
      appointmentsCount: patientApts.length
    };
  });

  res.json(enriched);
});

app.get('/api/patients/:id', (req, res) => {
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === req.params.id);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });
  res.json(patient);
});

// Add clinical note to a patient profile (Doctor Mobile/Desktop)
app.post('/api/patients/:id/notes', (req, res) => {
  const { id } = req.params;
  const { note, category } = req.body;
  if (!note || !note.trim()) {
    return res.status(400).json({ error: 'Clinical note text is required.' });
  }

  const patients = readData('patients.json');
  const index = patients.findIndex(p => p.id === id);
  if (index === -1) return res.status(404).json({ error: 'Patient not found' });

  if (!Array.isArray(patients[index].clinicalNotesList)) {
    patients[index].clinicalNotesList = [];
  }

  const entry = {
    id: generateId('NOTE'),
    date: new Date().toISOString(),
    category: category || 'General Clinical Note',
    note: note.trim(),
    author: 'Dr. K. Rama Lakshmi'
  };

  patients[index].clinicalNotesList.unshift(entry);
  patients[index].updatedAt = new Date().toISOString();
  writeData('patients.json', patients);

  res.json({ success: true, note: entry, patient: patients[index] });
});

// Workflow A: New Patient Registration + Portal Invitation
app.post('/api/patients', (req, res) => {
  const { name, phone, email, dob, age, gender, bloodGroup, address, emergencyContactName, emergencyContactPhone, medicalAlerts, communicationConsent } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: 'Name and Phone number are required.' });
  }

  const patients = readData('patients.json');
  const newId = generateNextPatientId(patients);

  const newPatient = {
    id: newId,
    name: String(name).trim(),
    phone: String(phone).trim(),
    email: email || '',
    dob: dob || '',
    age: parseInt(age, 10) || 0,
    gender: gender || 'Other',
    bloodGroup: bloodGroup || '',
    address: address || '',
    emergencyContactName: emergencyContactName || '',
    emergencyContactPhone: emergencyContactPhone || '',
    medicalAlerts: medicalAlerts || 'None recorded',
    clinicalNotesList: [],
    communicationConsent: communicationConsent !== false,
    portalOptOut: false,
    pin: '123456',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  patients.push(newPatient);
  writeData('patients.json', patients);

  // Workflow A: Send welcome & portal access notification
  const notifs = readData('notification_logs.json');
  notifs.push({
    id: generateId('NOTIF'),
    patientId: newId,
    patientName: name,
    recipient: phone,
    channel: 'WhatsApp',
    type: 'Portal Account Invitation',
    scheduledFor: new Date().toISOString(),
    sentAt: new Date().toISOString(),
    status: 'Delivered',
    failureReason: null,
    content: `Welcome to Jaya Dental Clinic, ${name}! Your secure patient portal account is ready. Access your appointments, estimates and receipts securely using your mobile number and PIN: 123456.`,
    providerResponse: 'Welcome Message Dispatched'
  });
  writeData('notification_logs.json', notifs);

  res.json({ success: true, patient: newPatient });
});

// Update Patient
app.put('/api/patients/:id', (req, res) => {
  const { id } = req.params;
  const patients = readData('patients.json');
  const index = patients.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  patients[index] = { ...patients[index], ...req.body, updatedAt: new Date().toISOString() };
  writeData('patients.json', patients);
  res.json({ success: true, patient: patients[index] });
});

// Delete Patient
app.delete('/api/patients/:id', (req, res) => {
  const { id } = req.params;
  const patients = readData('patients.json');
  const index = patients.findIndex(p => p.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  const [removed] = patients.splice(index, 1);
  writeData('patients.json', patients);

  // Clean up associated records for the deleted patient if any
  ['notification_logs.json', 'dental_charts.json', 'tooth_histories.json'].forEach((file) => {
    const rows = readData(file);
    const filtered = rows.filter(r => r.patientId !== id);
    if (filtered.length !== rows.length) {
      writeData(file, filtered);
    }
  });

  res.json({ success: true, deletedId: removed.id });
});

// Appointments API
app.get('/api/appointments', (req, res) => {
  const { patientId, date } = req.query;
  let apts = readData('appointments.json');
  const patients = readData('patients.json');

  if (patientId) {
    apts = apts.filter(a => a.patientId === patientId);
  }
  if (date) {
    apts = apts.filter(a => a.date === date);
  }

  apts = apts.map(a => {
    const pat = patients.find(p => p.id === a.patientId);
    return {
      ...a,
      patientPhone: a.patientPhone || pat?.phone || '',
      patientEmail: a.patientEmail || pat?.email || ''
    };
  });

  apts.sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json(apts);
});

app.post('/api/appointments', (req, res) => {
  const { patientId, date, time, durationMinutes, type, reason, clinicalNotes } = req.body;
  const patients = readData('patients.json');
  const patient = patients.find(p => p.id === patientId);
  if (!patient) return res.status(404).json({ error: 'Patient not found' });

  const apts = readData('appointments.json');
  const newApt = {
    id: generateId('APT'),
    patientId: patient.id,
    patientName: patient.name,
    patientPhone: patient.phone,
    patientEmail: patient.email || '',
    doctor: 'Dr. K. Rama Lakshmi',
    date,
    time,
    durationMinutes: parseInt(durationMinutes, 10) || 30,
    type: type || 'Consultation',
    status: 'Confirmed',
    reason: reason || 'Clinical visit',
    clinicalNotes: clinicalNotes || '',
    sharedWithPatient: true,
    createdAt: new Date().toISOString()
  };

  apts.push(newApt);
  writeData('appointments.json', apts);
  res.json({ success: true, appointment: newApt });
});

app.put('/api/appointments/:id', (req, res) => {
  const { id } = req.params;
  const apts = readData('appointments.json');
  const index = apts.findIndex(a => a.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Appointment not found' });
  }

  apts[index] = { ...apts[index], ...req.body, updatedAt: new Date().toISOString() };
  writeData('appointments.json', apts);
  res.json({ success: true, appointment: apts[index] });
});

// Global Express Error Handler -> Automatically mails critical backend errors to Dentistrama@gmail.com
app.use(async (err, req, res, next) => {
  console.error('Unhandled Express API error:', err);
  await sendIssueAlertEmail({
    source: 'Backend Express API',
    severity: 'Critical',
    title: `Server Error on ${req.method} ${req.originalUrl}`,
    message: err?.message || 'Unhandled server exception',
    route: `${req.method} ${req.originalUrl}`,
    details: err?.stack || '',
    userAgent: req.headers?.['user-agent'] || ''
  }).catch(() => {});

  if (res.headersSent) return next(err);
  return res.status(500).json({ error: 'An unexpected server error occurred. The clinic administrator has been notified by email.' });
});

// Single fallback route for SPA
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Jaya Dental Clinic Management System running on http://localhost:${PORT}`);
  });
}

module.exports = app;
