# Jaya Dental Clinic — Comprehensive Clinic Management Platform & Secure Patient Portal

**Chief Dental Surgeon:** Dr. K. Rama Lakshmi, BDS, MDS (Reg. No: 3929)  
**Location:** 21, Aryagowda Rd, AGS Colony, Ramakrishnapuram, West Mambalam, Chennai, Tamil Nadu 600033  
**Google Maps Directions:** [Click for Turn-by-Turn Directions](https://www.google.com/maps/dir/?api=1&destination=21,+Aryagowda+Rd,+AGS+Colony,+Ramakrishnapuram,+West+Mambalam,+Chennai,+Tamil+Nadu+600033)  
**Official Clinic Contact:** Dentistrama@gmail.com | +91 98840 65060  

---

## Overview

A modern, responsive, touch-optimised clinic management platform and secure patient portal built specifically for **Dr. K. Rama Lakshmi's** dental practice.

Designed with a clean, light and bright aesthetic using a **white, ivory, mint and sage green** palette, rounded cards, high-contrast typography, and full responsiveness optimised for **iPad touch interaction** (minimum 44x44px touch targets).

---

## Core Modules

### 1. Secure Patient Portal
- **Secure Authentication:** Mobile number / email login with 6-digit verification PIN / OTP.
- **Patient Dashboard:**
  - Personalized welcome banner with patient ID.
  - Upcoming & past appointment records.
  - Treatment estimates shared by the clinic.
  - Invoices and verified payment receipts.
  - Clinical follow-up reminders.
- **Patient Capabilities:**
  - Request new appointment bookings (preferred date, time slot, symptoms).
  - Request rescheduling or cancellation.
  - Review itemized treatment plans and formal estimates.
  - Accept or decline proposed estimates with timestamped digital declarations.
  - Download and print official payment receipts.
  - Update permitted contact details (phone, email, home address, emergency contacts).
  - Opt-out toggle for non-essential communications.
- **Security & Data Isolation:**
  - Patients can **only** access their own scoped records.
  - Patients can **never** edit clinical notes, dental charts, treatment plans, or accounting ledgers.
  - Doctors retain granular control over which documents and estimates are shared (`sharedWithPatient`).

### 2. Interactive Digital Dental Chart (Odontogram)
- **FDI Two-Digit World Dental Federation Standard:**
  - Permanent dentition (11–18, 21–28, 31–38, 41–48).
  - Deciduous / primary dentition (51–55, 61–65, 71–75, 81–85).
  - View switcher: Permanent (32), Primary (20), Mixed dentition.
- **iPad Touch Optimized:**
  - Tap any tooth to trigger an iPad slide-over clinical inspection drawer.
  - Interactive 5-surface SVG anatomogram (Mesial, Distal, Occlusal/Incisal, Buccal/Facial, Lingual/Palatal).
- **10 Diagnostic Conditions & Multi-Channel Accessibility:**
  - Healthy (`[HLT]`), Caries / Decay (`[CAR]`), Existing Filling (`[FIL]`), Root Canal Treated (`[RCT]`), Crown (`[CRN]`), Bridge (`[BRG]`), Missing Tooth (`[MIS]`), Extraction Required (`[EXT]`), Implant (`[IMP]`), Fracture (`[FRC]`), Other Observations (`[OBS]`).
  - Distinguishes *Existing Condition*, *Planned Procedure*, and *Completed Procedure* via color, symbols, and labels (accessible for color-blind practitioners).
- **Individual Tooth History Audit Trail:**
  - Every single tooth preserves an immutable history log (date of observation, condition, diagnosis, recommended treatment, treatment performed, clinical notes, follow-up).
- **Clinical Integration:**
  - One-click *"Add to Treatment Plan"* directly transfers diagnosed tooth and procedure into a formal estimate.
  - Historical comparison tool to review baseline vs subsequent dental charts over time.
  - Printable / downloadable comprehensive clinical dental chart report.

### 3. Treatment Planning & Estimates
- **Itemized Multi-Procedure Builder:**
  - Tooth numbers, dental category (Endodontics, Prosthodontics, Restorative, Periodontics, Implantology, etc.), diagnosis, recommended procedure, unit cost, quantity, priority, and doctor notes.
- **Financial Calculations:**
  - Procedure totals, gross subtotal, authorized courtesy discounts, and net estimate.
  - **Strict Accounting Separation:** Estimated costs are kept completely separate from actual payments and ledger entries.
- **Professional PDF Estimate Engine:**
  - Clinic logo & letterhead, Dr. K. Rama Lakshmi's credentials, clinic contact info (`Dentistrama@gmail.com`).
  - Patient demographics & ID, validity period (30 days), itemized procedures, doctor notes, and patient acceptance declaration.
  - Instant print, PDF download, and one-click direct WhatsApp / Email sharing.
  - Real-time digital acceptance logging with timestamp and terms acknowledgment.

### 4. Automated Follow-Up & Clinical Recall System
- **9 Clinical Categories:**
  1. Root canal treatment review
  2. Crown and bridge follow-up
  3. Extraction follow-up
  4. Implant follow-up
  5. Post-treatment review
  6. Pending treatment reminders
  7. Missed appointment reminders
  8. Routine dental check-ups (6-month recall)
  9. General patient recall
- **Configurable Intervals:** Next day (24h), 3 days, 7 days, 30 days, 3 months, 6 months, or custom date.
- **Doctor Oversight:** Follow-up dates and procedures are approved by the doctor, not prescribed autonomously by bots.
- **Multi-Channel Dispatch:**
  - Email reminders from `Dentistrama@gmail.com`.
  - WhatsApp Business Cloud API / Click-to-chat.
  - In-app Patient Portal notification feed.
- **Safety Safeguards:**
  - Provider credentials status check before live dispatch.
  - Patient communication consent verification.
  - Non-essential communications opt-out guard.
  - **24-Hour Deduplication Guard:** Prevents duplicate reminders to the same patient on the same day.
  - Delivery audit logs with failure reasoning.

---

## End-to-End Interconnected Workflows

- **Workflow A (New Patient):** Registration ➔ Auto-provisions Portal PIN ➔ Welcome invitation sent ➔ Appointment scheduled.
- **Workflow B (Dental Examination):** Doctor selects patient ➔ Digital Dental Chart ➔ Records tooth condition & surfaces ➔ Diagnoses & prescribes ➔ One-click generates Treatment Estimate.
- **Workflow C (Treatment Acceptance):** Patient logs into Portal ➔ Views itemized estimate ➔ Accepts with digital terms ➔ Doctor sees status updated in real-time.
- **Workflow D (Treatment Completion):** Doctor records completed treatment ➔ Dental chart status updates to "Completed" ➔ Invoice generated ➔ Payment recorded with receipt ➔ Automated follow-up queued.
- **Workflow E (Automated Follow-Up):** Doctor approves recall date ➔ System queues reminder ➔ Checks consent & deduplication ➔ Dispatches via WhatsApp/Email ➔ Logs delivery.

---

## Running the Application

### 1. Start Server
```bash
npm start
```
The server will boot on `http://localhost:3000`.

### 2. Run Test Suite
```bash
npm test
```
Executes all 12 automated verification tests covering authentication, isolation, odontogram, estimates, billing separation, acceptance, follow-ups, deduplication, and persistence.

---

## License

ISC License — Built for Jaya Dental Clinic, West Mambalam, Chennai.
