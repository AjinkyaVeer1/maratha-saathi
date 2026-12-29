-- Members (core profile + verification status)
CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  mobile TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  name TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female')),
  age INTEGER,
  city TEXT,
  sub_caste TEXT,
  education TEXT,
  profession TEXT,
  about TEXT,
  plan TEXT NOT NULL DEFAULT 'Free' CHECK (plan IN ('Free', 'Silver', 'Gold')),
  verification_status TEXT NOT NULL DEFAULT 'Not Submitted'
    CHECK (verification_status IN ('Not Submitted', 'Pending', 'Verified')),
  account_status TEXT NOT NULL DEFAULT 'Active'
    CHECK (account_status IN ('Active', 'Suspended')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_members_browse
  ON members (gender, account_status, verification_status, plan, city);

-- Member media (up to 3 profile photos + private PAN card KYC)
CREATE TABLE IF NOT EXISTS member_media (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('photo', 'kyc_pan')),
  r2_key TEXT NOT NULL UNIQUE,
  content_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_member_media_member_kind
  ON member_media (member_id, kind);

-- Admin team & RBAC
CREATE TABLE IF NOT EXISTS team_members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  mobile TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Super Admin', 'Admin', 'Support', 'Finance')),
  permissions_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  last_active_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Subscriptions & Payments (INR stored in paise to avoid float rounding)
CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  plan TEXT NOT NULL CHECK (plan IN ('Silver', 'Gold')),
  status TEXT NOT NULL CHECK (status IN ('Active', 'Expired', 'Cancelled')),
  started_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_status_expiry
  ON subscriptions (status, expires_at);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  subscription_id TEXT,
  coupon_code TEXT,
  amount_paise INTEGER NOT NULL,
  discount_paise INTEGER NOT NULL DEFAULT 0,
  gst_paise INTEGER NOT NULL DEFAULT 0,
  gateway_ref TEXT,
  status TEXT NOT NULL CHECK (status IN ('Paid', 'Pending', 'Failed', 'Refunded')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_payments_member_status
  ON payments (member_id, status, created_at);

-- Reports / Moderation tickets
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  ticket TEXT NOT NULL UNIQUE,
  member_id TEXT NOT NULL,
  issue TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
  status TEXT NOT NULL CHECK (status IN ('In Process', 'Solved', 'Escalated')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_reports_status_priority
  ON reports (status, priority);

-- Admin modules: Notifications, Content Pages, Blogs, Coupons
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Broadcast', 'Automatic')),
  channels_json TEXT NOT NULL,
  audience_json TEXT NOT NULL,
  target_screen TEXT,
  status TEXT NOT NULL CHECK (status IN ('Sent', 'Scheduled', 'Draft', 'Live')),
  schedule_mode TEXT NOT NULL DEFAULT 'Send now',
  scheduled_for TEXT,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  opened_count INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_status_schedule
  ON notifications (status, scheduled_for);

CREATE TABLE IF NOT EXISTS content_pages (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  version TEXT NOT NULL DEFAULT 'v0.1',
  status TEXT NOT NULL CHECK (status IN ('Live', 'Draft')),
  placements_json TEXT NOT NULL,
  effective_from TEXT,
  ask_reaccept INTEGER NOT NULL DEFAULT 0,
  content_html TEXT NOT NULL,
  versions_json TEXT NOT NULL DEFAULT '[]',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS blogs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  summary TEXT,
  content_html TEXT NOT NULL,
  meta_title TEXT,
  meta_description TEXT,
  status TEXT NOT NULL CHECK (status IN ('Published', 'Scheduled', 'Draft')),
  publish_at TEXT,
  author TEXT NOT NULL,
  cover_r2_key TEXT,
  tags_json TEXT NOT NULL DEFAULT '[]',
  show_in_home_feed INTEGER NOT NULL DEFAULT 0,
  views_30d INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_blogs_status_publish
  ON blogs (status, publish_at);

CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  message_to_member TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('Percentage', 'Flat')),
  discount_value REAL NOT NULL,
  max_discount_paise INTEGER,
  min_plan_price_paise INTEGER NOT NULL DEFAULT 0,
  applies_to_json TEXT NOT NULL,
  total_uses_limit INTEGER,
  uses_per_member INTEGER NOT NULL DEFAULT 1,
  start_date TEXT,
  end_date TEXT,
  eligibility TEXT NOT NULL DEFAULT 'All members',
  combinable INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('Active', 'Scheduled', 'Expired', 'Draft')),
  used_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_coupons_status_dates
  ON coupons (status, end_date);

-- Real-time chat messages (written from ChatRoom Durable Object)
CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conv_time
  ON chat_messages (conversation_id, created_at DESC);

-- Activity audit log (powers Live Activity)
CREATE TABLE IF NOT EXISTS activity_logs (
  id TEXT PRIMARY KEY,
  actor_name TEXT NOT NULL,
  actor_id TEXT,
  action_text TEXT NOT NULL,
  target_name TEXT,
  target_id TEXT,
  tone TEXT NOT NULL DEFAULT 'orange',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_activity_created
  ON activity_logs (created_at DESC);