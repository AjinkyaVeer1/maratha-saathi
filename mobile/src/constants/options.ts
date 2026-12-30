// Used by Place of Birth (searchable "City, State" format)
export const PLACE_OPTIONS = [
  "Pune, Maharashtra",
  "Mumbai, Maharashtra",
  "Nagpur, Maharashtra",
  "Nashik, Maharashtra",
  "Kolhapur, Maharashtra",
  "Satara, Maharashtra",
  "Sangli, Maharashtra",
  "Solapur, Maharashtra",
  "Thane, Maharashtra",
  "Navi Mumbai, Maharashtra",
  "Chhatrapati Sambhajinagar, Maharashtra",
  "Ahilyanagar, Maharashtra",
  "Jalgaon, Maharashtra",
  "Ratnagiri, Maharashtra",
  "Amravati, Maharashtra",
  "Nanded, Maharashtra",
  "Latur, Maharashtra",
  "Bengaluru, Karnataka",
  "Hyderabad, Telangana",
  "Belagavi, Karnataka",
  "Panaji, Goa",
] as const;

export const SUB_CASTE_OPTIONS = [
  "96 Kuli Maratha",
  "Deshmukh Maratha",
  "Kshatriya",
  "Kunbi",
  "Konkani Maratha",
  "Maratha",
  "Tirale Kunbi",
  "Other Maratha",
] as const;

export const GENDER_OPTIONS = ["Male", "Female"] as const;

export const MARITAL_STATUS_OPTIONS = [
  "Unmarried",
  "Divorced",
  "Widowed",
  "Separated",
] as const;

export const HEIGHT_OPTIONS = [
  `4'6" (137 cm)`,
  `4'7" (140 cm)`,
  `4'8" (142 cm)`,
  `4'9" (145 cm)`,
  `4'10" (147 cm)`,
  `4'11" (150 cm)`,
  `5'0" (152 cm)`,
  `5'1" (155 cm)`,
  `5'2" (157 cm)`,
  `5'3" (160 cm)`,
  `5'4" (163 cm)`,
  `5'5" (165 cm)`,
  `5'6" (168 cm)`,
  `5'7" (170 cm)`,
  `5'8" (173 cm)`,
  `5'9" (175 cm)`,
  `5'10" (178 cm)`,
  `5'11" (180 cm)`,
  `6'0" (183 cm)`,
  `6'1" (185 cm)`,
  `6'2" (188 cm)`,
  `6'3" (191 cm)`,
  `6'4" (193 cm)`,
  `6'5" (196 cm)`,
  `6'6" (198 cm)`,
  `6'7" (201 cm)`,
  `6'8" (203 cm)`,
  `6'9" (206 cm)`,
  `6'10" (208 cm)`,
  `6'11" (211 cm)`,
  `7'0" (213 cm)`,
] as const;

// 5 kg increments starting at 35 kg (change `* 5` to `* 1` and length for 1 kg steps)
export const WEIGHT_OPTIONS = Array.from(
  { length: 20 },
  (_, i) => `${35 + i * 5} kg`
);

export const BLOOD_GROUP_OPTIONS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export const COMPLEXION_OPTIONS = [
  "Fair",
  "Very Fair",
  "Wheatish",
  "Wheatish Brown",
  "Dark",
] as const;

export const YES_NO_OPTIONS = ["Yes", "No"] as const;

export const DIET_OPTIONS = [
  "Vegetarian",
  "Non-Vegetarian",
  "Eggetarian",
  "Vegan",
] as const;

export const COUNTRY_OPTIONS = [
  "India",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "United Arab Emirates",
  "Germany",
  "Singapore",
  "Other",
] as const;

export const STATE_OPTIONS = [
  "Maharashtra",
  "Karnataka",
  "Goa",
  "Gujarat",
  "Madhya Pradesh",
  "Delhi",
  "Telangana",
  "Tamil Nadu",
  "Other",
] as const;

export const CITY_OPTIONS = [
  "Pune",
  "Mumbai",
  "Thane",
  "Navi Mumbai",
  "Nashik",
  "Kolhapur",
  "Satara",
  "Sangli",
  "Solapur",
  "Chhatrapati Sambhajinagar",
  "Ahilyanagar",
  "Nagpur",
  "Jalgaon",
  "Ratnagiri",
  "Other",
] as const;

export const NATIVE_REGION_OPTIONS = [
  "Paschim Maharashtra",
  "Konkan",
  "Marathwada",
  "Vidarbha",
  "Khandesh / North Maharashtra",
  "Other",
] as const;

export const SIBLING_COUNT_OPTIONS = ["0", "1", "2", "3", "4", "5+"] as const;

export const EDUCATION_OPTIONS = [
  "No Formal Education",
  "Primary School",
  "Secondary School",
  "10th / SSC",
  "12th / HSC",
  "Diploma",
  "B.E. / B.Tech",
  "B.Sc / BCA / BCS",
  "B.Com / BBA",
  "B.A.",
  "MBBS / BDS / BAMS",
  "M.E. / M.Tech",
  "M.Sc / MCA",
  "MBA / PGDM",
  "M.Com / M.A.",
  "MD / MS",
  "CA / CS",
  "Ph.D.",
  "Other",
] as const;

export const OCCUPATION_OPTIONS = [
  "Student",
  "Business Owner / Entrepreneur",
  "Self-Employed",
  "Private Sector",
  "Government / PSU",
  "IT / Software",
  "Defence / Police",
  "Doctor / Healthcare",
  "Agriculture / Farming",
  "Banking / Finance",
  "Teacher / Professor",
  "Not Working",
  "Other",
] as const;

export const INCOME_OPTIONS = [
  "No Income",
  "Below ₹1 Lakh",
  "₹1–2 Lakh",
  "₹2–4 Lakh",
  "₹4–6 Lakh",
  "₹6–10 Lakh",
  "₹10–15 Lakh",
  "₹15–20 Lakh",
  "₹20–30 Lakh",
  "₹30–50 Lakh",
  "₹50 Lakh+",
  "Prefer not to say",
] as const;

export const ID_TYPE_OPTIONS = [
  "PAN Card",
  "Driving License",
  "Passport",
] as const;

export const FILTER_DIET_OPTIONS = [
  "Vegetarian",
  "Eggetarian",
  "Vegan",
  "Non-Vegetarian",
] as const;

export const FILTER_MARITAL_OPTIONS = [
  "Unmarried",
  "Divorced",
  "Widowed",
  "Separated",
  "Prefer Not to Say",
] as const;

export const MANGLIK_OPTIONS = ["No", "Yes", "Prefer Not to Say"] as const;

export const FILTER_EARNING_OPTIONS = [
  "Below ₹3 Lakh",
  "₹3–5 Lakh",
  "₹5–7 Lakh",
  "₹6–10 Lakh",
  "₹10–15 Lakh",
  "₹15–20 Lakh",
  "₹20 Lakh+",
] as const;

export const SUPPORT_ISSUE_OPTIONS = [
  "Fake or Misleading Profile",
  "Inappropriate Photos or Content",
  "Harassment or Abusive Behavior",
  "Payment / Subscription Issue",
  "Verification Delay",
  "Technical Issue / App Bug",
  "Other",
] as const;