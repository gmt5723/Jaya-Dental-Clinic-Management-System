-- ============================================================================
-- JAYA DENTAL CLINIC — COMPLETE SUPABASE DATABASE SCHEMA
-- Dr. K. Rama Lakshmi, BDS, MDS (Tamil Nadu Dental Council Reg. No: 3929)
-- ============================================================================

-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. PATIENTS TABLE
CREATE TABLE IF NOT EXISTS patients (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255),
    dob DATE,
    age INT,
    gender VARCHAR(20),
    blood_group VARCHAR(10),
    address TEXT,
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(50),
    medical_alerts TEXT DEFAULT 'None reported',
    communication_consent BOOLEAN DEFAULT TRUE,
    portal_opt_out BOOLEAN DEFAULT FALSE,
    pin VARCHAR(50) DEFAULT '123456',
    last_login TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. APPOINTMENTS TABLE
CREATE TABLE IF NOT EXISTS appointments (
    id VARCHAR(50) PRIMARY KEY,
    patient_id VARCHAR(50) REFERENCES patients(id) ON DELETE CASCADE,
    patient_name VARCHAR(255),
    doctor VARCHAR(255) DEFAULT 'Dr. K. Rama Lakshmi',
    date DATE NOT NULL,
    time VARCHAR(50) NOT NULL,
    duration_minutes INT DEFAULT 30,
    type VARCHAR(100) DEFAULT 'Consultation',
    status VARCHAR(50) DEFAULT 'Scheduled',
    reason TEXT,
    clinical_notes TEXT,
    shared_with_patient BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. DENTAL CHARTS TABLE (Odontogram)
CREATE TABLE IF NOT EXISTS dental_charts (
    id VARCHAR(50) PRIMARY KEY,
    patient_id VARCHAR(50) REFERENCES patients(id) ON DELETE CASCADE,
    version INT DEFAULT 1,
    record_date TIMESTAMPTZ DEFAULT NOW(),
    dentition_type VARCHAR(50) DEFAULT 'Permanent',
    doctor VARCHAR(255) DEFAULT 'Dr. K. Rama Lakshmi',
    doctor_notes TEXT,
    teeth JSONB DEFAULT '{}'::jsonb
);

-- 5. TOOTH HISTORIES TABLE (Individual Tooth Audit Trail)
CREATE TABLE IF NOT EXISTS tooth_histories (
    id VARCHAR(50) PRIMARY KEY,
    patient_id VARCHAR(50) REFERENCES patients(id) ON DELETE CASCADE,
    tooth_number VARCHAR(10) NOT NULL,
    date TIMESTAMPTZ DEFAULT NOW(),
    condition VARCHAR(100),
    condition_code VARCHAR(50),
    surfaces TEXT[],
    diagnosis TEXT,
    treatment_recommended TEXT,
    treatment_performed TEXT,
    clinical_notes TEXT,
    follow_up_info TEXT,
    recorded_by VARCHAR(255) DEFAULT 'Dr. K. Rama Lakshmi'
);

-- 6. TREATMENT PLANS & ESTIMATES TABLE
CREATE TABLE IF NOT EXISTS treatment_plans (
    id VARCHAR(50) PRIMARY KEY,
    patient_id VARCHAR(50) REFERENCES patients(id) ON DELETE CASCADE,
    patient_name VARCHAR(255),
    creation_date DATE DEFAULT CURRENT_DATE,
    valid_until DATE,
    priority VARCHAR(50) DEFAULT 'Medium',
    status VARCHAR(50) DEFAULT 'Draft',
    shared_with_patient BOOLEAN DEFAULT FALSE,
    doctor_notes TEXT,
    patient_decision JSONB DEFAULT '{"status": "Pending", "decisionDate": null, "decisionNotes": "", "termsAccepted": false}'::jsonb,
    subtotal NUMERIC(10,2) DEFAULT 0,
    discount_percent NUMERIC(5,2) DEFAULT 0,
    discount_amount NUMERIC(10,2) DEFAULT 0,
    discount_reason TEXT,
    final_estimated_amount NUMERIC(10,2) DEFAULT 0,
    actual_amount_paid NUMERIC(10,2) DEFAULT 0,
    remaining_balance NUMERIC(10,2) DEFAULT 0,
    procedures JSONB DEFAULT '[]'::jsonb
);

-- 7. INVOICES TABLE
CREATE TABLE IF NOT EXISTS invoices (
    id VARCHAR(50) PRIMARY KEY,
    invoice_number VARCHAR(100) UNIQUE NOT NULL,
    patient_id VARCHAR(50) REFERENCES patients(id) ON DELETE CASCADE,
    patient_name VARCHAR(255),
    treatment_plan_id VARCHAR(50),
    issue_date DATE DEFAULT CURRENT_DATE,
    due_date DATE,
    status VARCHAR(50) DEFAULT 'Unpaid',
    shared_with_patient BOOLEAN DEFAULT TRUE,
    items JSONB DEFAULT '[]'::jsonb,
    subtotal NUMERIC(10,2) DEFAULT 0,
    discount NUMERIC(10,2) DEFAULT 0,
    tax NUMERIC(10,2) DEFAULT 0,
    total_amount NUMERIC(10,2) DEFAULT 0,
    amount_paid NUMERIC(10,2) DEFAULT 0,
    balance NUMERIC(10,2) DEFAULT 0,
    notes TEXT
);

-- 8. PAYMENTS & RECEIPTS TABLE
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(50) PRIMARY KEY,
    receipt_number VARCHAR(100) UNIQUE NOT NULL,
    invoice_id VARCHAR(50),
    patient_id VARCHAR(50) REFERENCES patients(id) ON DELETE CASCADE,
    patient_name VARCHAR(255),
    payment_date TIMESTAMPTZ DEFAULT NOW(),
    amount NUMERIC(10,2) NOT NULL,
    payment_method VARCHAR(100) DEFAULT 'UPI',
    reference_number VARCHAR(255),
    order_id VARCHAR(255),
    gateway VARCHAR(100) DEFAULT 'Razorpay Payment Gateway',
    notes TEXT,
    received_by VARCHAR(255) DEFAULT 'Dr. K. Rama Lakshmi',
    status VARCHAR(50) DEFAULT 'Completed'
);

-- 9. FOLLOW UPS TABLE (Recall Engine)
CREATE TABLE IF NOT EXISTS follow_ups (
    id VARCHAR(50) PRIMARY KEY,
    patient_id VARCHAR(50) REFERENCES patients(id) ON DELETE CASCADE,
    patient_name VARCHAR(255),
    phone VARCHAR(50),
    category VARCHAR(100) NOT NULL,
    treatment_reference TEXT,
    interval_type VARCHAR(50),
    scheduled_date DATE NOT NULL,
    approved_by_doctor BOOLEAN DEFAULT TRUE,
    status VARCHAR(50) DEFAULT 'Scheduled',
    priority VARCHAR(50) DEFAULT 'Routine',
    notes TEXT,
    last_notified_at TIMESTAMPTZ,
    notification_count INT DEFAULT 0
);

-- 10. NOTIFICATION LOGS TABLE
CREATE TABLE IF NOT EXISTS notification_logs (
    id VARCHAR(50) PRIMARY KEY,
    patient_id VARCHAR(50),
    patient_name VARCHAR(255),
    recipient VARCHAR(100),
    channel VARCHAR(50),
    type VARCHAR(100),
    scheduled_for TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    status VARCHAR(50),
    failure_reason TEXT,
    content TEXT,
    provider_response TEXT
);

-- 11. ENABLE ROW LEVEL SECURITY (RLS) FOR HEALTHCARE PRIVACY
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE dental_charts ENABLE ROW LEVEL SECURITY;
ALTER TABLE tooth_histories ENABLE ROW LEVEL SECURITY;
ALTER TABLE treatment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE follow_ups ENABLE ROW LEVEL SECURITY;

-- Allow anonymous key to read/write for now (or configure auth JWT claims)
CREATE POLICY "Public access during initial setup" ON patients FOR ALL USING (true);
CREATE POLICY "Public access during initial setup" ON appointments FOR ALL USING (true);
CREATE POLICY "Public access during initial setup" ON dental_charts FOR ALL USING (true);
CREATE POLICY "Public access during initial setup" ON tooth_histories FOR ALL USING (true);
CREATE POLICY "Public access during initial setup" ON treatment_plans FOR ALL USING (true);
CREATE POLICY "Public access during initial setup" ON invoices FOR ALL USING (true);
CREATE POLICY "Public access during initial setup" ON payments FOR ALL USING (true);
CREATE POLICY "Public access during initial setup" ON follow_ups FOR ALL USING (true);
