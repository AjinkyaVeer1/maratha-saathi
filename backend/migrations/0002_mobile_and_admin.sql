-- Mobile onboarding, settings, and KYC columns on existing members table
ALTER TABLE members ADD COLUMN profile_for TEXT;
ALTER TABLE members ADD COLUMN family_relation TEXT;
ALTER TABLE members ADD COLUMN dob TEXT;
ALTER TABLE members ADD COLUMN marital_status TEXT;
ALTER TABLE members ADD COLUMN height_cm INTEGER;
ALTER TABLE members ADD COLUMN mother_tongue TEXT;
ALTER TABLE members ADD COLUMN religion TEXT;
ALTER TABLE members ADD COLUMN caste TEXT;
ALTER TABLE members ADD COLUMN diet TEXT;
ALTER TABLE members ADD COLUMN smoke TEXT;
ALTER TABLE members ADD COLUMN drink TEXT;
ALTER TABLE members ADD COLUMN income_range TEXT;
ALTER TABLE members ADD COLUMN address_json TEXT;
ALTER TABLE members ADD COLUMN family_json TEXT;
ALTER TABLE members ADD COLUMN preferences_json TEXT;
ALTER TABLE members ADD COLUMN notification_prefs_json TEXT;
ALTER TABLE members ADD COLUMN privacy_prefs_json TEXT;
ALTER TABLE members ADD COLUMN onboarding_completed INTEGER DEFAULT 0;
ALTER TABLE members ADD COLUMN kyc_document_type TEXT;
ALTER TABLE members ADD COLUMN kyc_submitted_at TEXT;
ALTER TABLE members ADD COLUMN kyc_reject_reason TEXT;
ALTER TABLE members ADD COLUMN last_seen_at TEXT;
ALTER TABLE members ADD COLUMN is_deleted INTEGER DEFAULT 0;

-- OTP codes (stored as SHA-256 hash, never plaintext)
CREATE TABLE IF NOT EXISTS otp_codes (
  id TEXT PRIMARY KEY,
  mobile TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_otp_mobile_created ON otp_codes (mobile, created_at DESC);

-- Connect requests / interests between members
CREATE TABLE IF NOT EXISTS interests_requests (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL,
  receiver_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
  message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (sender_id, receiver_id),
  FOREIGN KEY (sender_id) REFERENCES members (id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES members (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_interests_receiver ON interests_requests (receiver_id, status);
CREATE INDEX IF NOT EXISTS idx_interests_sender ON interests_requests (sender_id, status);

-- Saved / shortlisted profiles
CREATE TABLE IF NOT EXISTS saved_profiles (
  member_id TEXT NOT NULL,
  target_member_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (member_id, target_member_id),
  FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE,
  FOREIGN KEY (target_member_id) REFERENCES members (id) ON DELETE CASCADE
);

-- Blocked users
CREATE TABLE IF NOT EXISTS blocked_users (
  blocker_id TEXT NOT NULL,
  blocked_id TEXT NOT NULL,
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (blocker_id, blocked_id),
  FOREIGN KEY (blocker_id) REFERENCES members (id) ON DELETE CASCADE,
  FOREIGN KEY (blocked_id) REFERENCES members (id) ON DELETE CASCADE
);

-- Conversations (store member_a_id < member_b_id to avoid duplicates)
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  member_a_id TEXT NOT NULL,
  member_b_id TEXT NOT NULL,
  last_message_text TEXT,
  last_message_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (member_a_id, member_b_id),
  FOREIGN KEY (member_a_id) REFERENCES members (id) ON DELETE CASCADE,
  FOREIGN KEY (member_b_id) REFERENCES members (id) ON DELETE CASCADE
);

-- Per-member in-app notifications
CREATE TABLE IF NOT EXISTS member_notifications (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  target_screen TEXT,
  target_id TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_member_notif_user ON member_notifications (member_id, is_read, created_at DESC);

-- Plans pricing (shared by admin Plans.tsx and mobile plans.tsx/checkout.tsx)
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE CHECK (code IN ('Free', 'Silver', 'Gold')),
  name TEXT NOT NULL,
  price_paise INTEGER NOT NULL,
  duration_days INTEGER NOT NULL,
  features_json TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Coupon redemptions (powers checkout limit checks + admin redemption list)
CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id TEXT PRIMARY KEY,
  coupon_id TEXT NOT NULL,
  coupon_code TEXT NOT NULL,
  member_id TEXT NOT NULL,
  payment_id TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('Silver', 'Gold')),
  paid_paise INTEGER NOT NULL,
  discount_paise INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (coupon_id) REFERENCES coupons (id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_redemptions_coupon ON coupon_redemptions (coupon_id, member_id);

-- Master data dropdown values (admin /master-data + mobile onboarding)
CREATE TABLE IF NOT EXISTS master_data (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  label TEXT NOT NULL,
  value TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (category, value)
);
CREATE INDEX IF NOT EXISTS idx_master_data_cat ON master_data (category, is_active, sort_order);

-- Policy re-acceptance records
CREATE TABLE IF NOT EXISTS policy_acceptances (
  member_id TEXT NOT NULL,
  content_page_id TEXT NOT NULL,
  version TEXT NOT NULL,
  accepted_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (member_id, content_page_id, version),
  FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
);

-- Member account deletion requests
CREATE TABLE IF NOT EXISTS deletion_requests (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  processed_at TEXT,
  FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
);

-- Seed default plans
INSERT OR IGNORE INTO plans (id, code, name, price_paise, duration_days, features_json, sort_order) VALUES
  ('plan-free', 'Free', 'Free', 0, 0, '["Browse profiles","Send up to 5 requests/month","Blurred photos"]', 0),
  ('plan-silver', 'Silver', 'Silver • 6 months', 99000, 180, '["Unlimited requests","View member photos","Direct chat after acceptance"]', 1),
  ('plan-gold', 'Gold', 'Gold • 12 months', 149000, 365, '["All Silver benefits","Priority search visibility","Verified contact numbers"]', 2);

-- Seed starter master data
INSERT OR IGNORE INTO master_data (id, category, label, value, sort_order) VALUES
  ('md-city-pune', 'city', 'Pune', 'Pune', 1),
  ('md-city-mumbai', 'city', 'Mumbai', 'Mumbai', 2),
  ('md-city-kolhapur', 'city', 'Kolhapur', 'Kolhapur', 3),
  ('md-city-nashik', 'city', 'Nashik', 'Nashik', 4),
  ('md-city-nagpur', 'city', 'Nagpur', 'Nagpur', 5),
  ('md-city-satara', 'city', 'Satara', 'Satara', 6),
  ('md-city-sambhajinagar', 'city', 'Chh. Sambhajinagar', 'Chh. Sambhajinagar', 7),
  ('md-caste-96kuli', 'sub_caste', '96 Kuli', '96 Kuli', 1),
  ('md-caste-deshmukh', 'sub_caste', 'Deshmukh', 'Deshmukh', 2),
  ('md-caste-patil', 'sub_caste', 'Patil', 'Patil', 3),
  ('md-caste-maratha', 'sub_caste', 'Maratha', 'Maratha', 4),
  ('md-edu-be', 'education', 'B.E. / B.Tech', 'B.E. / B.Tech', 1),
  ('md-edu-mba', 'education', 'MBA / PGDM', 'MBA / PGDM', 2),
  ('md-edu-msc', 'education', 'M.Sc. / MCA', 'M.Sc. / MCA', 3),
  ('md-edu-mbbs', 'education', 'MBBS / MD', 'MBBS / MD', 4),
  ('md-edu-bcom', 'education', 'B.Com / CA', 'B.Com / CA', 5);