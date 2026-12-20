import { create } from "zustand";
import {
  filterOppositeGenderMatches,
  type Gender,
  getOppositeGender,
} from "../utils/matching";

export interface ProfileFamilyDetails {
  fatherName: string;
  motherName: string;
  brothers: string;
  sisters: string;
  nativeRegion: string;
  nativeVillage: string;
  familyWealth: string;
  familyRelatives: string;
}

export interface ProfileExpectations {
  age: string;
  height: string;
  diet: string;
  maritalStatus: string;
  caste: string;
  manglik: string;
  preferredCountry: string;
  preferredCity: string;
  education: string;
  earning: string;
}

export interface MatchProfile {
  id: string;
  name: string;
  age: number;
  heightInches: number;
  heightLabel: string;
  city: string;
  state: string;
  country: string;
  subCaste: string;
  education: string;
  profession: string;
  workCity: string;
  earning: string;
  diet: string;
  maritalStatus: string;
  manglik: string;
  managedByLabel: string;
  profileCode: string;
  postedDate: string;
  verified: boolean;
  photoLocked: boolean;
  photoUrl?: string;
  gender: Gender;

  // Optional rich detail fields for 12.x View Profile
  memberId?: string;
  dobLabel?: string;
  birthTime?: string;
  about?: string;
  jobLocation?: string;
  nativePlace?: string;
  weightLabel?: string;
  bloodGroup?: string;
  complexion?: string;
  physicalDisability?: string;
  spectacles?: string;
  photos?: string[];
  family?: ProfileFamilyDetails;
  expectations?: ProfileExpectations;
}

export interface AppliedFilters {
  ageRange: [number, number] | null;
  heightRange: [number, number] | null;
  diet: string;
  maritalStatus: string;
  subCaste: string;
  manglik: string;
  country: string;
  state: string;
  city: string;
  education: string;
  earning: string;
}

export interface PartnerPreferences {
  ageRange: [number, number];
  heightRange: [number, number];
  diet: string;
  maritalStatus: string;
  subCaste: string;
  manglik: string;
  preferredCity: string;
  preferredCountry: string;
  education: string;
  earning: string;
}

export type RequestStatus = "accepted" | "received" | "sent" | "declined";

export interface ConnectionRequest {
  id: string;
  profileId: string;
  name: string;
  age: number;
  heightLabel: string;
  city: string;
  education: string;
  previewMessage: string;
  status: RequestStatus;
  photoUrl?: string;
}

export type NotificationCategory = "matches" | "system";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  category: NotificationCategory;
  isUnread: boolean;
  isSystemBadge?: boolean;
  photoUrl?: string;
}

export type MembershipPlanId = "free" | "silver" | "gold";

export interface PlanConfig {
  id: MembershipPlanId;
  name: string;
  price: number;
  durationMonths: number;
  durationLabel: string;
  validityLabel: string;
  badge?: string;
  features: string[];
}

export const PLAN_OPTIONS: PlanConfig[] = [
  {
    id: "free",
    name: "Free Plan",
    price: 0,
    durationMonths: 0,
    durationLabel: "forever",
    validityLabel: "Free forever",
    features: [
      "Create/Edit Profile",
      "ID Verification",
      "Browse Profiles",
      "Receive Interests",
    ],
  },
  {
    id: "silver",
    name: "Silver",
    price: 990,
    durationMonths: 6,
    durationLabel: "6 months",
    validityLabel: "Valid for 6 months",
    badge: "Most Popular",
    features: [
      "Create/Edit Profile",
      "ID Verification",
      "Browse Profiles",
      "Receive Interests",
      "Send Interest",
      "Connect With Matches",
      "Access Contact Details",
      "Set Photo Visibility",
    ],
  },
  {
    id: "gold",
    name: "Gold",
    price: 1490,
    durationMonths: 12,
    durationLabel: "12 months",
    validityLabel: "Valid for 12 months",
    badge: "Best Value",
    features: [
      "Create/Edit Profile",
      "ID Verification",
      "Browse Profiles",
      "Receive Interests",
      "Send Interest",
      "Connect With Matches",
      "Access Contact Details",
      "Set Photo Visibility",
    ],
  },
];

export type SupportTicketStatus = "In Process" | "Solved";

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  issueType: string;
  description: string;
  dateLabel: string;
  status: SupportTicketStatus;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function formatFutureDate(monthsToAdd: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() + monthsToAdd);
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function formatTodayDayMonth(): string {
  const date = new Date();
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}

export const DEFAULT_AGE_RANGE: [number, number] = [26, 30];
export const DEFAULT_HEIGHT_RANGE: [number, number] = [65, 70]; // 5.5 to 5.10

export function formatHeightDots(totalInches: number): string {
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}.${inches}`;
}

export function formatHeightDisplay(totalInches: number): string {
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return `${feet}.${inches} ft`;
}

export const INITIAL_PROFILES: MatchProfile[] = [
  // Female profiles
  {
    id: "p1",
    gender: "Female",
    name: "Shruti Deshmukh",
    age: 26,
    heightInches: 65,
    heightLabel: "5.5 ft",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    subCaste: "96 Kuli Maratha",
    education: "MBA, Symbiosis",
    profession: "Marketing Manager",
    workCity: "Pune",
    earning: "₹5–7 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "309",
    postedDate: "14 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS160926",
    dobLabel: "20-Mar-2000",
    birthTime: "6:05 AM",
    about:
      "Simple, family-oriented from Satara. Love cooking, classical dance, and trekking in the Sahyadris. Looking for a grounded partner who values tradition and modernity equally.",
    jobLocation: "TCS, Pune",
    nativePlace: "Pune",
    weightLabel: "56 Kg",
    bloodGroup: "B+",
    complexion: "Fair",
    physicalDisability: "No - No Physical Disability",
    spectacles: "Yes",
    family: {
      fatherName: "Rajaram Deshmukh (Alive)",
      motherName: "Ankita Deshmukh (Passed Away)",
      brothers: "3, (2 Married)",
      sisters: "1, (1 Married)",
      nativeRegion: "Pune",
      nativeVillage: "Pirangut",
      familyWealth: "Car, Flat, Bungalow, Rented Shop",
      familyRelatives:
        "Bhosale (Mama), Tapkir, More, Patil, Chavhan, Bhagat, Kale",
    },
    expectations: {
      age: "26 to 30 Years",
      height: "5.5 to 5.10 Feet",
      diet: "Vegetarian",
      maritalStatus: "Unmarried",
      caste: "Maratha",
      manglik: "No",
      preferredCountry: "India, USA, UK",
      preferredCity: "Pune, Mumbai, Bangalore",
      education: "Engineering, MBBS, Architect",
      earning: "5 - 10 Lacs",
    },
  },
  {
    id: "p2",
    gender: "Female",
    name: "Aishwarya Bhosale",
    age: 28,
    heightInches: 65,
    heightLabel: "5.5 ft",
    city: "Chhatrapati Sambhajinagar",
    state: "Maharashtra",
    country: "India",
    subCaste: "Maratha",
    education: "B.Com, Bharati Vidyapeeth",
    profession: "Bank Manager",
    workCity: "Kolhapur",
    earning: "₹5–7 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Self",
    profileCode: "308",
    postedDate: "14 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS140308",
    dobLabel: "11-Aug-1998",
    birthTime: "8:20 AM",
    about:
      "Warm, calm, and career-focused. Enjoy reading, travel with family, and exploring Maharashtrian cuisine.",
    jobLocation: "SBI, Kolhapur",
    nativePlace: "Chhatrapati Sambhajinagar",
    weightLabel: "54 Kg",
    bloodGroup: "O+",
    complexion: "Wheatish",
    physicalDisability: "No - No Physical Disability",
    spectacles: "No",
  },
  {
    id: "p3",
    gender: "Female",
    name: "Priyanka Pawar",
    age: 31,
    heightInches: 65,
    heightLabel: "5.5 ft",
    city: "Nagpur",
    state: "Maharashtra",
    country: "India",
    subCaste: "Kunbi",
    education: "BE Computer, MIT Pune",
    profession: "HR in Finance",
    workCity: "Pune",
    earning: "₹5–7 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "307",
    postedDate: "14 Oct 2026",
    verified: true,
    photoLocked: true,
    memberId: "MS140307",
    dobLabel: "04-Nov-1995",
    birthTime: "5:40 AM",
    jobLocation: "FinServe, Pune",
    nativePlace: "Nagpur",
    weightLabel: "57 Kg",
    bloodGroup: "A+",
    complexion: "Fair",
    physicalDisability: "No - No Physical Disability",
    spectacles: "Yes",
  },
  {
    id: "p4",
    gender: "Female",
    name: "Aishwarya Awalekar",
    age: 28,
    heightInches: 65,
    heightLabel: "5.5 ft",
    city: "Sangli",
    state: "Maharashtra",
    country: "India",
    subCaste: "Kunbi Tirale",
    education: "BCS, Fergusson College",
    profession: "Software Developer",
    workCity: "Mumbai",
    earning: "₹5–7 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "306",
    postedDate: "14 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS140306",
    dobLabel: "18-Feb-1998",
    birthTime: "10:15 AM",
    jobLocation: "Infosys, Mumbai",
    nativePlace: "Sangli",
  },
  {
    id: "p5",
    gender: "Female",
    name: "Snehal Jadhav",
    age: 29,
    heightInches: 66,
    heightLabel: "5.6 ft",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    subCaste: "96 Kuli Maratha",
    education: "BE Computer, MIT Pune",
    profession: "HR Analyst",
    workCity: "Pune",
    earning: "₹6–10 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "305",
    postedDate: "13 Oct 2026",
    verified: true,
    photoLocked: true,
    memberId: "MS130305",
    dobLabel: "25-Jul-1997",
    birthTime: "7:30 AM",
    jobLocation: "Pune",
    nativePlace: "Satara",
  },
  {
    id: "p6",
    gender: "Female",
    name: "Rutuja Patil",
    age: 27,
    heightInches: 65,
    heightLabel: "5.5 ft",
    city: "Kolhapur",
    state: "Maharashtra",
    country: "India",
    subCaste: "96 Kuli Maratha",
    education: "M.Sc, Shivaji University",
    profession: "Data Analyst",
    workCity: "Pune",
    earning: "₹6–10 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Self",
    profileCode: "304",
    postedDate: "12 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS120304",
    dobLabel: "09-Jan-1999",
    birthTime: "9:00 AM",
    jobLocation: "Pune",
    nativePlace: "Kolhapur",
  },
  {
    id: "p7",
    gender: "Female",
    name: "Meera Sawant",
    age: 26,
    heightInches: 67,
    heightLabel: "5.7 ft",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    subCaste: "Konkani Maratha",
    education: "B.Arch, JJ School",
    profession: "Architect",
    workCity: "Mumbai",
    earning: "₹10–15 Lakh",
    diet: "Non-Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Self",
    profileCode: "303",
    postedDate: "12 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS120303",
    dobLabel: "14-May-2000",
    birthTime: "11:10 AM",
    jobLocation: "Mumbai",
    nativePlace: "Ratnagiri",
  },
  {
    id: "p8",
    gender: "Female",
    name: "Tanvi Chavan",
    age: 30,
    heightInches: 68,
    heightLabel: "5.8 ft",
    city: "Satara",
    state: "Maharashtra",
    country: "India",
    subCaste: "Deshmukh Maratha",
    education: "MBBS, BJMC Pune",
    profession: "Resident Doctor",
    workCity: "Pune",
    earning: "₹10–15 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "Yes",
    managedByLabel: "Family",
    profileCode: "302",
    postedDate: "11 Oct 2026",
    verified: true,
    photoLocked: true,
    memberId: "MS110302",
    dobLabel: "22-Sep-1996",
    birthTime: "4:55 AM",
    jobLocation: "Pune",
    nativePlace: "Satara",
  },
  {
    id: "p9",
    gender: "Female",
    name: "Komal Shinde",
    age: 25,
    heightInches: 63,
    heightLabel: "5.3 ft",
    city: "Nashik",
    state: "Maharashtra",
    country: "India",
    subCaste: "Maratha",
    education: "B.Tech, KKWIEER",
    profession: "Product Analyst",
    workCity: "Pune",
    earning: "₹6–10 Lakh",
    diet: "Vegan",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Self",
    profileCode: "301",
    postedDate: "11 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS110301",
    dobLabel: "03-Dec-2001",
    birthTime: "6:45 PM",
    jobLocation: "Pune",
    nativePlace: "Nashik",
  },
  {
    id: "p10",
    gender: "Female",
    name: "Pallavi More",
    age: 29,
    heightInches: 65,
    heightLabel: "5.5 ft",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    subCaste: "96 Kuli Maratha",
    education: "MCA, SPPU",
    profession: "Senior QA Engineer",
    workCity: "Pune",
    earning: "₹6–10 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Divorced",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "300",
    postedDate: "10 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS100300",
    dobLabel: "28-Jun-1997",
    birthTime: "3:20 PM",
    jobLocation: "Pune",
    nativePlace: "Pune",
  },

  // Male profiles
  {
    id: "p11",
    gender: "Male",
    name: "Omkar Kulkarni",
    age: 28,
    heightInches: 70,
    heightLabel: "5.10 ft",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    subCaste: "96 Kuli Maratha",
    education: "BE Computer, COEP",
    profession: "Software Engineer",
    workCity: "Pune",
    earning: "₹10–15 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "401",
    postedDate: "14 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS160401",
    dobLabel: "12-Apr-1998",
    birthTime: "7:15 AM",
    about:
      "Grounded and family-oriented engineer working in Pune. Enjoy trekking, badminton, and weekend drives with family.",
    jobLocation: "Infosys, Pune",
    nativePlace: "Satara",
    weightLabel: "74 Kg",
    bloodGroup: "B+",
    complexion: "Wheatish",
    physicalDisability: "No - No Physical Disability",
    spectacles: "No",
    family: {
      fatherName: "Suresh Kulkarni (Alive)",
      motherName: "Sunita Kulkarni (Alive)",
      brothers: "1, (Unmarried)",
      sisters: "1, (Married)",
      nativeRegion: "Satara",
      nativeVillage: "Karad",
      familyWealth: "Own Flat, Car, Agricultural Land",
      familyRelatives: "Deshmukh, Patil, Jadhav, Sawant",
    },
    expectations: {
      age: "24 to 28 Years",
      height: "5.2 to 5.7 Feet",
      diet: "Vegetarian",
      maritalStatus: "Unmarried",
      caste: "Maratha",
      manglik: "No",
      preferredCountry: "India",
      preferredCity: "Pune, Mumbai",
      education: "Graduate / Post Graduate",
      earning: "₹5–10 Lakh",
    },
  },
  {
    id: "p12",
    gender: "Male",
    name: "Rohan Deshmukh",
    age: 29,
    heightInches: 71,
    heightLabel: "5.11 ft",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    subCaste: "Deshmukh Maratha",
    education: "MBA, JBIMS Mumbai",
    profession: "Product Manager",
    workCity: "Mumbai",
    earning: "₹10–15 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Self",
    profileCode: "402",
    postedDate: "14 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS160402",
    dobLabel: "05-Sep-1997",
    birthTime: "9:30 AM",
    about:
      "Career-focused yet deeply connected to family values. Passionate about cricket, books, and travel.",
    jobLocation: "Mumbai",
    nativePlace: "Kolhapur",
    weightLabel: "76 Kg",
    bloodGroup: "O+",
    complexion: "Fair",
    physicalDisability: "No - No Physical Disability",
    spectacles: "Yes",
  },
  {
    id: "p13",
    gender: "Male",
    name: "Siddharth Patil",
    age: 27,
    heightInches: 69,
    heightLabel: "5.9 ft",
    city: "Kolhapur",
    state: "Maharashtra",
    country: "India",
    subCaste: "96 Kuli Maratha",
    education: "M.Tech, VJTI Mumbai",
    profession: "Data Engineer",
    workCity: "Pune",
    earning: "₹6–10 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "403",
    postedDate: "13 Oct 2026",
    verified: true,
    photoLocked: true,
    memberId: "MS160403",
    dobLabel: "19-Jan-1999",
    birthTime: "6:10 AM",
    jobLocation: "Pune",
    nativePlace: "Kolhapur",
    weightLabel: "72 Kg",
    bloodGroup: "A+",
    complexion: "Wheatish",
    physicalDisability: "No - No Physical Disability",
    spectacles: "No",
  },
  {
    id: "p14",
    gender: "Male",
    name: "Aditya Bhosale",
    age: 30,
    heightInches: 72,
    heightLabel: "6.0 ft",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    subCaste: "Maratha",
    education: "MBBS, MD, BJMC Pune",
    profession: "Resident Physician",
    workCity: "Pune",
    earning: "₹10–15 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "404",
    postedDate: "13 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS160404",
    dobLabel: "27-Oct-1996",
    birthTime: "5:25 AM",
    jobLocation: "Pune",
    nativePlace: "Pune",
    weightLabel: "78 Kg",
    bloodGroup: "AB+",
    complexion: "Fair",
    physicalDisability: "No - No Physical Disability",
    spectacles: "Yes",
  },
  {
    id: "p15",
    gender: "Male",
    name: "Nikhil Pawar",
    age: 26,
    heightInches: 68,
    heightLabel: "5.8 ft",
    city: "Nashik",
    state: "Maharashtra",
    country: "India",
    subCaste: "Kunbi",
    education: "BE Mechanical, SPPU",
    profession: "Design Engineer",
    workCity: "Pune",
    earning: "₹6–10 Lakh",
    diet: "Non-Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Self",
    profileCode: "405",
    postedDate: "12 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS160405",
    dobLabel: "08-Mar-2000",
    birthTime: "10:45 AM",
    jobLocation: "Pune",
    nativePlace: "Nashik",
    weightLabel: "70 Kg",
    bloodGroup: "B+",
    complexion: "Wheatish",
    physicalDisability: "No - No Physical Disability",
    spectacles: "No",
  },
  {
    id: "p16",
    gender: "Male",
    name: "Pranav Jadhav",
    age: 29,
    heightInches: 70,
    heightLabel: "5.10 ft",
    city: "Satara",
    state: "Maharashtra",
    country: "India",
    subCaste: "96 Kuli Maratha",
    education: "CA, ICAI",
    profession: "Chartered Accountant",
    workCity: "Mumbai",
    earning: "₹10–15 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "Yes",
    managedByLabel: "Family",
    profileCode: "406",
    postedDate: "12 Oct 2026",
    verified: true,
    photoLocked: true,
    memberId: "MS160406",
    dobLabel: "14-Jul-1997",
    birthTime: "4:35 AM",
    jobLocation: "Mumbai",
    nativePlace: "Satara",
    weightLabel: "75 Kg",
    bloodGroup: "O+",
    complexion: "Fair",
    physicalDisability: "No - No Physical Disability",
    spectacles: "Yes",
  },
  {
    id: "p17",
    gender: "Male",
    name: "Tejas Sawant",
    age: 28,
    heightInches: 69,
    heightLabel: "5.9 ft",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    subCaste: "Konkani Maratha",
    education: "B.Arch, Sir JJ College",
    profession: "Architect",
    workCity: "Mumbai",
    earning: "₹6–10 Lakh",
    diet: "Non-Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Self",
    profileCode: "407",
    postedDate: "11 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS160407",
    dobLabel: "02-Dec-1998",
    birthTime: "11:20 AM",
    jobLocation: "Mumbai",
    nativePlace: "Ratnagiri",
    weightLabel: "71 Kg",
    bloodGroup: "A+",
    complexion: "Wheatish",
    physicalDisability: "No - No Physical Disability",
    spectacles: "No",
  },
  {
    id: "p18",
    gender: "Male",
    name: "Kunal Shinde",
    age: 31,
    heightInches: 70,
    heightLabel: "5.10 ft",
    city: "Chhatrapati Sambhajinagar",
    state: "Maharashtra",
    country: "India",
    subCaste: "Maratha",
    education: "MBA Finance, PUMBA",
    profession: "Banking Officer",
    workCity: "Pune",
    earning: "₹6–10 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Divorced",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "408",
    postedDate: "11 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS160408",
    dobLabel: "16-May-1995",
    birthTime: "8:05 AM",
    jobLocation: "Pune",
    nativePlace: "Chhatrapati Sambhajinagar",
    weightLabel: "77 Kg",
    bloodGroup: "B+",
    complexion: "Wheatish",
    physicalDisability: "No - No Physical Disability",
    spectacles: "Yes",
  },
  {
    id: "p19",
    gender: "Male",
    name: "Akash Chavan",
    age: 27,
    heightInches: 71,
    heightLabel: "5.11 ft",
    city: "Sangli",
    state: "Maharashtra",
    country: "India",
    subCaste: "Kunbi Tirale",
    education: "B.Tech IT, Walchand College",
    profession: "Cloud Engineer",
    workCity: "Pune",
    earning: "₹10–15 Lakh",
    diet: "Vegan",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Self",
    profileCode: "409",
    postedDate: "10 Oct 2026",
    verified: true,
    photoLocked: false,
    memberId: "MS160409",
    dobLabel: "21-Jun-1999",
    birthTime: "6:50 PM",
    jobLocation: "Pune",
    nativePlace: "Sangli",
    weightLabel: "73 Kg",
    bloodGroup: "O+",
    complexion: "Fair",
    physicalDisability: "No - No Physical Disability",
    spectacles: "No",
  },
  {
    id: "p20",
    gender: "Male",
    name: "Sagar More",
    age: 30,
    heightInches: 68,
    heightLabel: "5.8 ft",
    city: "Nagpur",
    state: "Maharashtra",
    country: "India",
    subCaste: "96 Kuli Maratha",
    education: "BE Civil, VNIT Nagpur",
    profession: "Civil Engineer",
    workCity: "Pune",
    earning: "₹5–7 Lakh",
    diet: "Vegetarian",
    maritalStatus: "Unmarried",
    manglik: "No",
    managedByLabel: "Family",
    profileCode: "410",
    postedDate: "10 Oct 2026",
    verified: true,
    photoLocked: true,
    memberId: "MS160410",
    dobLabel: "30-Nov-1996",
    birthTime: "3:40 PM",
    jobLocation: "Pune",
    nativePlace: "Nagpur",
    weightLabel: "72 Kg",
    bloodGroup: "B+",
    complexion: "Wheatish",
    physicalDisability: "No - No Physical Disability",
    spectacles: "No",
  },
];

const INITIAL_REQUESTS: ConnectionRequest[] = [
  {
    id: "r1",
    profileId: "p1",
    name: "Shruti Deshmukh",
    age: 26,
    heightLabel: "5.5 ft",
    city: "Pune",
    education: "MBA, Symbiosis",
    previewMessage: "Hi Prathamesh, I found your profile int...",
    status: "accepted",
  },
  {
    id: "r2",
    profileId: "p2",
    name: "Aishwarya Bhosale",
    age: 28,
    heightLabel: "5.5 ft",
    city: "Sambhaji Nagar",
    education: "B.Com, Bharati",
    previewMessage: "Hi Prathamesh, I found your profile int...",
    status: "accepted",
  },
  {
    id: "r3",
    profileId: "p3",
    name: "Priyanka Pawar",
    age: 31,
    heightLabel: "5.5 ft",
    city: "Nagpur",
    education: "BE Computer, MIT Pune",
    previewMessage: "Hi Prathamesh, I found your profile int...",
    status: "accepted",
  },
  {
    id: "r4",
    profileId: "p1",
    name: "Shruti Deshmukh",
    age: 26,
    heightLabel: "5.5 ft",
    city: "Pune",
    education: "MBA, Symbiosis",
    previewMessage: "Sent you a connect request.",
    status: "received",
  },
  {
    id: "r5",
    profileId: "p2",
    name: "Aishwarya Bhosale",
    age: 28,
    heightLabel: "5.5 ft",
    city: "Sambhaji Nagar",
    education: "B.Com, Bharati",
    previewMessage: "Sent you a connect request.",
    status: "received",
  },
  {
    id: "r6",
    profileId: "p4",
    name: "Aishwarya Awalekar",
    age: 28,
    heightLabel: "5.5 ft",
    city: "Sangli",
    education: "BCS, Fergusson College",
    previewMessage: "Awaiting response.",
    status: "sent",
  },
  {
    id: "r7",
    profileId: "p6",
    name: "Rutuja Patil",
    age: 27,
    heightLabel: "5.5 ft",
    city: "Kolhapur",
    education: "M.Sc, Shivaji Univ",
    previewMessage: "Awaiting response.",
    status: "sent",
  },
  {
    id: "r8",
    profileId: "p7",
    name: "Meera Sawant",
    age: 26,
    heightLabel: "5.7 ft",
    city: "Mumbai",
    education: "B.Arch, JJ School",
    previewMessage: "Awaiting response.",
    status: "sent",
  },
  {
    id: "r9",
    profileId: "p8",
    name: "Tanvi Chavan",
    age: 30,
    heightLabel: "5.8 ft",
    city: "Satara",
    education: "MBBS, BJMC Pune",
    previewMessage: "Previously declined.",
    status: "declined",
  },
  {
    id: "r10",
    profileId: "p10",
    name: "Pallavi More",
    age: 29,
    heightLabel: "5.5 ft",
    city: "Pune",
    education: "MCA, SPPU",
    previewMessage: "Previously declined.",
    status: "declined",
  },
];

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "n1",
    title: "New Connect Request",
    body: "Priya Patil from Pune sent you a connect request.",
    timeLabel: "Just Now",
    category: "matches",
    isUnread: true,
  },
  {
    id: "n2",
    title: "New Connect Request",
    body: "Shruti Deshmukh from Pune sent you a connect request.",
    timeLabel: "2 Hr",
    category: "matches",
    isUnread: true,
  },
  {
    id: "n3",
    title: "New Connect Request",
    body: "Aishwarya Bhosale from Kolhapur sent you a connect request.",
    timeLabel: "Yesterday",
    category: "matches",
    isUnread: false,
  },
  {
    id: "n4",
    title: "Profile Match Alert",
    body: "Rutuja Patil matches your saved partner preferences.",
    timeLabel: "Friday",
    category: "matches",
    isUnread: false,
  },
  {
    id: "n5",
    title: "New Connect Request",
    body: "Komal Shinde from Nashik sent you a connect request.",
    timeLabel: "10 Oct",
    category: "matches",
    isUnread: false,
  },
  {
    id: "n6",
    title: "Gold Plan Active",
    body: "Your Gold subscription is active until 9 Oct 2027. Enjoy unlimited connects!",
    timeLabel: "10 Oct",
    category: "system",
    isUnread: false,
    isSystemBadge: true,
  },
];

const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: "t1",
    ticketNumber: "2568",
    issueType: "Fake or Misleading Profile",
    description:
      "I found the profile called Pooja Bhosale, ID - MS160926 is a fake profile please take necessary action against it.",
    dateLabel: "2 Dec",
    status: "In Process",
  },
  {
    id: "t2",
    ticketNumber: "2689",
    issueType: "Fake or Misleading Profile",
    description:
      "I found the profile called Pooja Bhosale, ID - MS160926 is a fake profile please take necessary action against it.",
    dateLabel: "12 Nov",
    status: "Solved",
  },
];

export const EMPTY_APPLIED_FILTERS: AppliedFilters = {
  ageRange: null,
  heightRange: null,
  diet: "",
  maritalStatus: "",
  subCaste: "",
  manglik: "",
  country: "",
  state: "",
  city: "",
  education: "",
  earning: "",
};

const DEFAULT_PREFERENCES: PartnerPreferences = {
  ageRange: DEFAULT_AGE_RANGE,
  heightRange: DEFAULT_HEIGHT_RANGE,
  diet: "Vegetarian",
  maritalStatus: "Unmarried",
  subCaste: "",
  manglik: "No",
  preferredCity: "",
  preferredCountry: "",
  education: "",
  earning: "",
};

export function filterProfiles(
  profiles: MatchProfile[],
  filters: AppliedFilters | null,
  currentUserGender?: string | null
): MatchProfile[] {
  const baseProfiles =
    currentUserGender !== undefined
      ? filterOppositeGenderMatches(profiles, currentUserGender)
      : profiles;

  if (!filters) return baseProfiles;

  return baseProfiles.filter((p) => {
    if (
      filters.ageRange &&
      (p.age < filters.ageRange[0] || p.age > filters.ageRange[1])
    ) {
      return false;
    }
    if (
      filters.heightRange &&
      (p.heightInches < filters.heightRange[0] ||
        p.heightInches > filters.heightRange[1])
    ) {
      return false;
    }
    if (filters.diet && p.diet !== filters.diet) return false;
    if (filters.maritalStatus && p.maritalStatus !== filters.maritalStatus) {
      return false;
    }
    if (filters.subCaste && p.subCaste !== filters.subCaste) return false;
    if (
      filters.manglik &&
      filters.manglik !== "Prefer Not to Say" &&
      p.manglik !== filters.manglik
    ) {
      return false;
    }
    if (filters.country && p.country !== filters.country) return false;
    if (filters.state && p.state !== filters.state) return false;
    if (
      filters.city &&
      !p.city.toLowerCase().includes(filters.city.toLowerCase())
    ) {
      return false;
    }
    if (
      filters.education &&
      !p.education.toLowerCase().includes(filters.education.toLowerCase())
    ) {
      return false;
    }
    if (filters.earning && p.earning !== filters.earning) return false;
    return true;
  });
}

export function countActiveFilterFields(filters: AppliedFilters | null): number {
  if (!filters) return 0;
  let count = 0;
  if (filters.ageRange) count += 1;
  if (filters.heightRange) count += 1;
  if (filters.diet) count += 1;
  if (filters.maritalStatus) count += 1;
  if (filters.subCaste) count += 1;
  if (filters.manglik) count += 1;
  if (filters.country) count += 1;
  if (filters.state) count += 1;
  if (filters.city) count += 1;
  if (filters.education) count += 1;
  if (filters.earning) count += 1;
  return count;
}

interface MatchState {
  profiles: MatchProfile[];
  savedIds: string[];
  appliedFilters: AppliedFilters | null;
  preferences: PartnerPreferences;
  preferencesSet: boolean;
  isPaidMember: boolean;
  activePlan: MembershipPlanId;
  planExpiryLabel: string;
  requests: ConnectionRequest[];
  notifications: NotificationItem[];
  supportTickets: SupportTicket[];

  toggleSaved: (profileId: string) => void;
  setAppliedFilters: (filters: AppliedFilters | null) => void;
  clearFilterKey: (key: keyof AppliedFilters) => void;
  savePreferences: (prefs: PartnerPreferences) => void;
  setPaidMember: (paid: boolean) => void;
  selectPlan: (planId: MembershipPlanId) => void;

  sendConnectRequest: (
    profileId: string,
    currentUserGender?: string | null
  ) => ConnectionRequest | null;
  acceptRequest: (requestId: string) => void;
  declineRequest: (requestId: string) => void;
  cancelRequest: (requestId: string) => void;
  acceptAgainRequest: (requestId: string) => void;

  markNotificationRead: (notificationId: string) => void;
  addSupportTicket: (issueType: string, description: string) => SupportTicket;
}

export const useMatchStore = create<MatchState>((set, get) => ({
  profiles: INITIAL_PROFILES,
  savedIds: [],
  appliedFilters: null,
  preferences: DEFAULT_PREFERENCES,
  preferencesSet: false,
  isPaidMember: false,
  activePlan: "free",
  planExpiryLabel: "",
  requests: INITIAL_REQUESTS,
  notifications: INITIAL_NOTIFICATIONS,
  supportTickets: INITIAL_SUPPORT_TICKETS,

  toggleSaved: (profileId) =>
    set((state) => ({
      savedIds: state.savedIds.includes(profileId)
        ? state.savedIds.filter((id) => id !== profileId)
        : [...state.savedIds, profileId],
    })),

  setAppliedFilters: (filters) =>
    set({
      appliedFilters:
        filters && countActiveFilterFields(filters) > 0 ? filters : null,
    }),

  clearFilterKey: (key) =>
    set((state) => {
      if (!state.appliedFilters) return state;
      const next: AppliedFilters = {
        ...state.appliedFilters,
        [key]: key === "ageRange" || key === "heightRange" ? null : "",
      };
      return {
        appliedFilters: countActiveFilterFields(next) > 0 ? next : null,
      };
    }),

  savePreferences: (prefs) =>
    set({ preferences: prefs, preferencesSet: true }),

  setPaidMember: (paid) =>
    set({
      isPaidMember: paid,
      activePlan: paid ? "gold" : "free",
      planExpiryLabel: paid ? formatFutureDate(12) : "",
    }),

  selectPlan: (planId) => {
    const plan = PLAN_OPTIONS.find((item) => item.id === planId);
    const months = plan?.durationMonths ?? 0;
    set({
      activePlan: planId,
      isPaidMember: planId !== "free",
      planExpiryLabel: months > 0 ? formatFutureDate(months) : "",
    });
  },

  sendConnectRequest: (profileId, currentUserGender) => {
    const state = get();
    const profile = state.profiles.find((p) => p.id === profileId);
    if (!profile) return null;

    if (currentUserGender !== undefined) {
      const targetGender = getOppositeGender(currentUserGender);
      if (!targetGender || profile.gender !== targetGender) {
        return null;
      }
    }

    const existingSent = state.requests.find(
      (r) => r.profileId === profileId && r.status === "sent"
    );
    if (existingSent) return existingSent;

    const newRequest: ConnectionRequest = {
      id: `r-${Date.now()}`,
      profileId: profile.id,
      name: profile.name,
      age: profile.age,
      heightLabel: profile.heightLabel,
      city: profile.city,
      education: profile.education,
      previewMessage: "Awaiting response.",
      status: "sent",
      photoUrl: profile.photoUrl,
    };

    set((prev) => ({
      requests: [newRequest, ...prev.requests],
    }));
    return newRequest;
  },

  acceptRequest: (requestId) =>
    set((state) => ({
      requests: state.requests.map((item) =>
        item.id === requestId ? { ...item, status: "accepted" } : item
      ),
    })),

  declineRequest: (requestId) =>
    set((state) => ({
      requests: state.requests.map((item) =>
        item.id === requestId ? { ...item, status: "declined" } : item
      ),
    })),

  cancelRequest: (requestId) =>
    set((state) => ({
      requests: state.requests.filter((item) => item.id !== requestId),
    })),

  acceptAgainRequest: (requestId) =>
    set((state) => ({
      requests: state.requests.map((item) =>
        item.id === requestId ? { ...item, status: "accepted" } : item
      ),
    })),

  markNotificationRead: (notificationId) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === notificationId ? { ...n, isUnread: false } : n
      ),
    })),

  addSupportTicket: (issueType, description) => {
    const nextNumber = String(2700 + get().supportTickets.length + 1);
    const ticket: SupportTicket = {
      id: `t-${Date.now()}`,
      ticketNumber: nextNumber,
      issueType,
      description: description.trim(),
      dateLabel: formatTodayDayMonth(),
      status: "In Process",
    };
    set((state) => ({
      supportTickets: [ticket, ...state.supportTickets],
    }));
    return ticket;
  },
}));