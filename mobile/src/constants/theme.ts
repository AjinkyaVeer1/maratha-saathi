// Approximate values visually sampled from Figma screenshots.
// Replace with exact hex codes from Figma Inspect whenever ready.
export const COLORS = {
  // Brand
  primary: "#5A0F1F", // "Maratha" deep maroon & Gold Plan banner
  primaryDark: "#3D1C12", // "เคฎเคฐเคพเค เคพ" espresso-brown tone
  accent: "#FF6B14", // Saffron orange CTA, active border, icons
  accentDisabled: "#F6C0A0", // Muted peach fill for disabled CTA
  heart: "#FF9452", // Soft orange-peach heart icon

  // Feature, selection & form accents
  pillBg: "#F8E8DC", // Warm peach badge & "View Profile" pill
  pillText: "#5A3825", // Badge label text
  illustrationBg: "#FFF7F1", // Soft peach placeholder / main photo slot
  cardSelectedBg: "#FAE8DC", // Selected radio card fill
  iconBoxBg: "#FCF1EA", // Unselected icon square & circular icon fill
  noticeBg: "#FDF2EB", // Privacy notice & selected option tint
  noticeBorder: "#F3C3A3", // Unread notification & selected option border
  dotActive: "#221D1C", // Active pill indicator & unselected radio ring
  dotInactive: "#5B5452", // Inactive dot indicator
  error: "#D93025", // Required asterisk (*)
  danger: "#C44106", // "Delete Account" button fill

  // Verification & ticket status badges
  verifiedBg: "#E6F4EA",
  verifiedText: "#1E7B3C",
  pendingBg: "#EBF3FF",
  pendingText: "#2563EB",
  statusProcessText: "#B4690E", // "Status - In Process" in Help & Support

  // Membership / locked card accents
  gold: "#E5B454", // "Upgrade to view", "Best Value" pill & Gold title
  goldBg: "#FCF4E3", // "Gold Plan Active" icon circle & Gold badge
  goldIcon: "#A8741A", // Star icon & Gold badge text
  planInvoiceBg: "rgba(255, 255, 255, 0.22)", // Translucent Invoice button
  maroonIconBg: "rgba(229, 180, 84, 0.16)", // Crown circle on Gold card
  maroonCheckBg: "rgba(229, 180, 84, 0.20)", // Feature check circle on Gold card

  // Guna Milan button (visually sampled from 14.4 Requests)
  gunaBg: "#E9E0E6",
  gunaBorder: "#DCD0D8",
  gunaText: "#4A2B36",

  // Surfaces & neutrals
  background: "#FAF9F7", // Clean warm off-white canvas
  surface: "#FFFFFF",
  textPrimary: "#1F1617",
  textSecondary: "#6B5E5F",
  placeholder: "#8D8280",
  border: "#EAE3E0",
  inputBorder: "#DDD6D2",
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;

export const FONTS = {
  poppinsSemiBold: "Poppins_600SemiBold",
  plexRegular: "IBMPlexSans_400Regular",
  plexMedium: "IBMPlexSans_500Medium",
  plexSemiBold: "IBMPlexSans_600SemiBold",
} as const;

export const TYPOGRAPHY = {
  h1: { fontFamily: FONTS.poppinsSemiBold, fontSize: 30, lineHeight: 38 },
  h2: { fontFamily: FONTS.poppinsSemiBold, fontSize: 26, lineHeight: 34 },
  h3: { fontFamily: FONTS.poppinsSemiBold, fontSize: 22, lineHeight: 30 },
  h4: { fontFamily: FONTS.poppinsSemiBold, fontSize: 18, lineHeight: 26 },
  bodyLarge: { fontFamily: FONTS.plexSemiBold, fontSize: 20, lineHeight: 28 },
  body: { fontFamily: FONTS.plexRegular, fontSize: 16, lineHeight: 24 },
  bodySmall: { fontFamily: FONTS.plexRegular, fontSize: 14, lineHeight: 20 },
  appNav: { fontFamily: FONTS.plexMedium, fontSize: 14, lineHeight: 20 },
  appLargeButton: {
    fontFamily: FONTS.plexSemiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  appButton: { fontFamily: FONTS.plexSemiBold, fontSize: 14, lineHeight: 20 },
  input: { fontFamily: FONTS.plexRegular, fontSize: 16, lineHeight: 22 },
  tableHeader: { fontFamily: FONTS.plexSemiBold, fontSize: 14, lineHeight: 20 },
  tableBody: { fontFamily: FONTS.plexRegular, fontSize: 14, lineHeight: 20 },
  badge: { fontFamily: FONTS.plexMedium, fontSize: 12, lineHeight: 16 },
  caption: { fontFamily: FONTS.plexRegular, fontSize: 12, lineHeight: 16 },
  tooltip: { fontFamily: FONTS.plexRegular, fontSize: 12, lineHeight: 16 },
  alertError: { fontFamily: FONTS.plexMedium, fontSize: 14, lineHeight: 20 },
} as const;