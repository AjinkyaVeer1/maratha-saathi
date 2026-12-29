import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const salt = crypto.randomBytes(16);
const derived = crypto.pbkdf2Sync("ChangeMe@123", salt, 100000, 32, "sha256");
const adminHash = `pbkdf2$100000$${salt.toString("hex")}$${derived.toString("hex")}`;

const sql = `-- Local development seed (safe to re-run; uses INSERT OR IGNORE)
INSERT OR IGNORE INTO team_members (id, name, email, mobile, password_hash, role, permissions_json, status)
VALUES (
  'TM-1001',
  'Tanmay Kalbhor',
  'tanmay@marathasaathi.com',
  '9563254784',
  '${adminHash}',
  'Super Admin',
  '{"usersProfile":"Manage","verification":"Manage","subscriptionPayment":"Manage","blogsNotification":"Manage","reports":"Manage","masterData":"Manage"}',
  'Active'
);

INSERT OR IGNORE INTO members (id, mobile, email, name, gender, age, city, sub_caste, education, profession, about, plan, verification_status, account_status, onboarding_completed)
VALUES
  ('MS-1001', '9876543201', 'aishwarya@example.com', 'Aishwarya Deshmukh', 'Female', 26, 'Pune', '96 Kuli', 'B.E. / B.Tech', 'Software Engineer', 'Based in Pune, looking for a grounded family match.', 'Gold', 'Verified', 'Active', 1),
  ('MS-1002', '9876543202', 'prathamesh@example.com', 'Prathamesh Patil', 'Male', 28, 'Pune', 'Patil', 'MBA / PGDM', 'Product Manager', 'Working in IT, family settled in Satara.', 'Silver', 'Verified', 'Active', 1),
  ('MS-1003', '9876543203', 'snehal@example.com', 'Snehal Kulkarni', 'Female', 25, 'Kolhapur', 'Maratha', 'M.Sc. / MCA', 'Data Analyst', 'Enjoy trekking and family gatherings.', 'Free', 'Pending', 'Active', 1),
  ('MS-1004', '9876543204', 'rohan@example.com', 'Rohan Jadhav', 'Male', 29, 'Mumbai', 'Deshmukh', 'B.Com / CA', 'Chartered Accountant', 'Looking for an educated and family-oriented partner.', 'Free', 'Not Submitted', 'Active', 1);

INSERT OR IGNORE INTO reports (id, ticket, member_id, issue, description, priority, status)
VALUES
  ('RPT-1001', 'TKT-1001', 'MS-1004', 'Incomplete profile info', 'Please verify employment details listed on the profile.', 'Medium', 'In Process');

INSERT OR IGNORE INTO coupons (id, code, description, message_to_member, discount_type, discount_value, max_discount_paise, min_plan_price_paise, applies_to_json, total_uses_limit, uses_per_member, start_date, end_date, eligibility, combinable, status, used_count)
VALUES
  ('cpn-renew15', 'RENEW15', 'Renewal reminder offer', 'Renewal offer applied. You save 15% today.', 'Percentage', 15, 30000, 99000, '["Silver","Gold"]', 300, 1, '2026-12-01', '2027-01-31', 'All members', 0, 'Active', 0);

INSERT OR IGNORE INTO content_pages (id, title, slug, version, status, placements_json, effective_from, ask_reaccept, content_html, versions_json, updated_by)
VALUES
  ('cnt-privacy', 'Privacy Policy', '/privacy-policy', 'v1.0', 'Live', '["Profile screen","Sign-up"]', '2026-12-01', 1, '<h2>Privacy Policy</h2><p>Your PAN document is kept private for admin verification only.</p>', '[]', 'TM-1001');

INSERT OR IGNORE INTO blogs (id, title, slug, category, summary, content_html, meta_title, meta_description, status, publish_at, author, tags_json, show_in_home_feed, views_30d)
VALUES
  ('blg-1001', '10 questions to ask before a first meeting', '/blog/first-meeting-questions', 'Guidance', 'Simple, respectful questions for a first family meeting.', '<h2>Why the first meeting matters</h2><p>Focus on shared values, expectations, and comfort.</p>', 'First Meeting Questions | Maratha Saathi', 'Ten easy questions for a first matrimony meeting.', 'Published', '2026-12-14T09:00:00Z', 'Tanmay K.', '["first meeting","guidance"]', 1, 120);

INSERT OR IGNORE INTO notifications (id, title, message, type, channels_json, audience_json, target_screen, status, schedule_mode, created_by)
VALUES
  ('ntf-1001', 'Welcome to Maratha Saathi', 'Complete your profile and verify your ID for better matches.', 'Broadcast', '["In-app list"]', '{"plan":"All plans"}', 'Profile', 'Draft', 'Schedule', 'TM-1001');

INSERT OR IGNORE INTO activity_logs (id, actor_name, actor_id, action_text, tone)
VALUES
  ('ACT-1001', 'Tanmay Kalbhor', 'TM-1001', 'Local backend seeded for development', 'green');
`;

const outPath = path.resolve(process.cwd(), "seed.local.sql");
fs.writeFileSync(outPath, sql, { encoding: "utf8" });
console.log(`Generated ${outPath}`);