import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  LegalDocumentView,
  type LegalSection,
} from "../../src/components/ui/LegalDocumentView";
import { COLORS, SPACING } from "../../src/constants/theme";
import { useProfile } from "../../src/context/ProfileContext";
import { profileService } from "../../src/services/profile.service";

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: "1. Who we are and what this policy covers",
    blocks: [
      {
        type: "paragraph",
        text: 'Maratha Saathi ("we", "us", "our") is a matrimony service for the Maratha community, operated by Maratha Saathi Enterprises, Horizon Chambers, Shop No. 6, GAT NO 281/2, Plot No 26, Kasar Amboli Ghotavade, Pirangut, Mulshi, Pune 412115, India. This policy explains what personal data we collect when you use our website, web app, and mobile apps for iOS and Android (together, the "Service"), why we collect it, and the choices you have.',
      },
      {
        type: "paragraph",
        text: 'We are the "Data Fiduciary" under India\'s Digital Personal Data Protection Act, 2023 (DPDP Act). By creating an account you agree to this policy. If you do not agree, please do not use the Service.',
      },
    ],
  },
  {
    title: "2. Data we collect",
    blocks: [
      { type: "subheading", text: "Data you give us" },
      {
        type: "labeled",
        label: "Account data:",
        text: "name, mobile number, email address, date of birth, gender, and password or one-time passcode (OTP) records.",
      },
      {
        type: "labeled",
        label: "Profile data:",
        text: "photographs, height, education, occupation, income range, city, marital status, about-me text, and partner preferences.",
      },
      {
        type: "labeled",
        label: "Community and family data:",
        text: "caste or sub-caste (for example 96 Kuli Maratha), gotra, kuldaivat, family type, and details about parents and siblings that you choose to add.",
      },
      {
        type: "labeled",
        label: "Horoscope data:",
        text: "date, time, and place of birth, rashi, nakshatra, and a kundli if you upload one.",
      },
      {
        type: "labeled",
        label: "Verification data:",
        text: "a government ID or other proof you submit so we can verify your profile. We use it only for verification and do not show it to other members.",
      },
      {
        type: "labeled",
        label: "Messages and interactions:",
        text: "interests sent and received, shortlists, chats, and messages to our support team.",
      },
      {
        type: "labeled",
        label: "Payment data:",
        text: "the plan you buy, the amount, and transaction status and reference from our payment gateway. We do not store your card number, UPI PIN, or bank credentials.",
      },
      { type: "subheading", text: "Data collected automatically" },
      {
        type: "labeled",
        label: "Device and app data:",
        text: "device model, operating system, app version, language, and crash logs.",
      },
      {
        type: "labeled",
        label: "Usage data:",
        text: "pages and features used, search filters, and the time and date of activity.",
      },
      {
        type: "labeled",
        label: "Approximate location",
        text: "from your IP address. We collect precise GPS location only if you turn it on in your device settings.",
      },
      {
        type: "labeled",
        label: "Cookies and similar technologies",
        text: "on the website and web view, used for login, security, and analytics.",
      },
      {
        type: "labeled",
        label: "Sensitive information.",
        text: "Caste, religion, horoscope details, and photographs are central to how a matrimony service works. We collect them only because you provide them to find a match, and you can choose who sees them (see section 5).",
      },
      {
        type: "labeled",
        label: "Data from others.",
        text: "A family member or friend may create or manage a profile for you. If so, that person confirms that you have agreed. You can ask us to correct or remove any profile about you.",
      },
    ],
  },
  {
    title: "3. How we use your data",
    blocks: [
      {
        type: "paragraph",
        text: "We use your data only for the purposes below, and only after you have agreed or where the law allows it.",
      },
      {
        type: "labeled",
        label: "Provide the Service:",
        text: "create and show your profile, suggest matches, run search and filters, deliver interests and chats, and handle horoscope matching.",
      },
      {
        type: "labeled",
        label: "Verify and keep the community safe:",
        text: "check IDs and photos, detect fake or duplicate profiles, prevent fraud and misuse, and enforce our Terms of Service.",
      },
      {
        type: "labeled",
        label: "Process payments:",
        text: "activate your plan, issue invoices, and handle refunds.",
      },
      {
        type: "labeled",
        label: "Communicate with you:",
        text: "send OTPs, service notices, match alerts, and support replies by SMS, email, WhatsApp, and push notification. You can turn off marketing messages at any time.",
      },
      {
        type: "labeled",
        label: "Improve the Service:",
        text: "fix bugs, measure performance, and understand which features are useful, using aggregated or de-identified data where possible.",
      },
      {
        type: "labeled",
        label: "Meet legal duties:",
        text: "respond to lawful requests from courts and authorities, and keep records the law requires.",
      },
      {
        type: "paragraph",
        text: "We do not sell your personal data. We do not use your caste, religion, horoscope, or photographs for advertising or profiling outside the matchmaking Service.",
      },
    ],
  },
  {
    title: "4. Who we share your data with",
    blocks: [
      {
        type: "labeled",
        label: "Other members.",
        text: "Your profile is visible to other registered members according to your privacy settings. Your phone number, email, and exact address are never shown unless you choose to share them or accept an interest.",
      },
      {
        type: "labeled",
        label: "Service providers",
        text: "who work for us under written contracts and may use data only for our purposes:",
      },
      {
        type: "bullets",
        items: [
          "Cloud hosting and storage providers;",
          "SMS, email, WhatsApp, and push-notification providers;",
          "Payment gateways, such as Razorpay;",
          "Analytics and crash-reporting tools;",
          "ID-verification partners;",
          "Customer-support tools;",
        ],
      },
      {
        type: "labeled",
        label: "Legal and safety reasons.",
        text: "We may disclose data to courts, police, or government authorities when the law requires it or to protect the safety of a person, prevent fraud, or establish or defend legal claims.",
      },
      {
        type: "labeled",
        label: "Business changes.",
        text: "If we merge with or are acquired by another company, your data may move to the new owner, who must honour this policy. We will tell you before that happens.",
      },
      {
        type: "labeled",
        label: "Aggregated data.",
        text: "We may share statistics that do not identify you, such as the number of members in a city.",
      },
    ],
  },
  {
    title: "5. Your controls and rights",
    blocks: [
      {
        type: "labeled",
        label: "Privacy settings.",
        text: "In the app you can choose who sees your photos, horoscope, income, family details, and contact information, for example only members you accept or only paid members. You can hide or pause your profile at any time.",
      },
      {
        type: "labeled",
        label: "Your rights under the DPDP Act.",
        text: "You can:",
      },
      {
        type: "bullets",
        items: [
          "Ask for a summary of the personal data we hold about you and how we use it;",
          "Ask us to correct, complete, or update your data;",
          "Ask us to erase your data when you no longer need the Service, unless the law requires us to keep it;",
          "Withdraw your consent at any time (this will not affect what we did before, and some features may stop working);",
          "Nominate another person to exercise your rights if you die or cannot act for yourself;",
        ],
      },
      {
        type: "paragraph",
        text: "To use these rights, email info@marathasaathi.com or write to our Grievance Officer in section 10. We may ask you to confirm your identity first.",
      },
      {
        type: "labeled",
        label: "Deleting your account.",
        text: "You can delete your profile from Settings or by contacting us. Deleting your account ends your membership, and unused paid time is not refunded unless the Refund Policy in our Terms of Service says so.",
      },
    ],
  },
  {
    title: "6. How long we keep your data",
    blocks: [
      {
        type: "paragraph",
        text: "We keep your data while your account is active. After you delete your account, we remove or anonymise your profile data within [30] days, except for data we must keep by law, such as payment and tax records, or that we need to resolve disputes, prevent fraud, or enforce our Terms. Backups are overwritten on a regular cycle. If an account is inactive for [24] months, we will warn you and may then delete it.",
      },
    ],
  },
  {
    title: "7. Security",
    blocks: [
      {
        type: "paragraph",
        text: "We use reasonable safeguards, including encrypted connections (HTTPS), encrypted storage for sensitive data, role-based access for our staff, and regular security reviews. No online service is completely secure, so please keep your OTPs and password private, and never share them, even with someone who says they are from Maratha Saathi. If a data breach affects you, we will inform you and the authorities as the law requires.",
      },
    ],
  },
  {
    title: "8. Children",
    blocks: [
      {
        type: "paragraph",
        text: "Maratha Saathi is for adults only. You must be at least 18 years old, and also meet the legal minimum age to marry in India, to create a profile. We do not knowingly collect data from anyone under 18. If we learn that we have, we will delete the account and its data.",
      },
    ],
  },
  {
    title: "9. Storage outside India",
    blocks: [
      {
        type: "paragraph",
        text: "Our service providers may store or process data on servers in or outside India. We transfer data only to places permitted under Indian law and require providers to protect it to the standard in this policy.",
      },
    ],
  },
  {
    title: "10. Grievance Officer and contact",
    blocks: [
      {
        type: "paragraph",
        text: "For any privacy concern or complaint, contact our Grievance Officer:",
      },
      { type: "labeled", label: "Name:", text: "[Full name]" },
      { type: "labeled", label: "Email:", text: "[grievance email]" },
      {
        type: "labeled",
        label: "Address:",
        text: "[Company legal name, full address, Pune, Maharashtra, India]",
      },
      {
        type: "labeled",
        label: "Hours:",
        text: "[Monday to Saturday, 10:00 to 18:00 IST]",
      },
      {
        type: "paragraph",
        text: "We will acknowledge your complaint within 24 hours and aim to resolve it within 30 days. If you are not satisfied, you may complain to the Data Protection Board of India once it is operational and you have first raised the issue with us.",
      },
    ],
  },
  {
    title: "11. Changes to this policy",
    blocks: [
      {
        type: "paragraph",
        text: 'We may update this policy from time to time. If a change is significant, we will notify you in the app or by email before it takes effect. The "Last updated" date at the top shows the current version. If you keep using the Service after a change, you accept the updated policy.',
      },
    ],
  },
];

function stripTagsAndDecode(input: string): string {
  return input
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseHtmlToSections(html: string, fallbackTitle: string): LegalSection[] {
  const sections: LegalSection[] = [];
  const headingParts = html.split(/<h2[^>]*>([\s\S]*?)<\/h2>/i);

  const pushBlocks = (title: string, bodyHtml: string) => {
    const blocks: LegalSection["blocks"] = [];
    const blockRegex = /<(h3|p|ul)[^>]*>([\s\S]*?)<\/\1>/gi;
    let match: RegExpExecArray | null = blockRegex.exec(bodyHtml);

    while (match !== null) {
      const tag = match[1].toLowerCase();
      const inner = match[2];
      if (tag === "h3") {
        const text = stripTagsAndDecode(inner);
        if (text) blocks.push({ type: "subheading", text });
      } else if (tag === "p") {
        const text = stripTagsAndDecode(inner);
        if (text) blocks.push({ type: "paragraph", text });
      } else if (tag === "ul") {
        const items: string[] = [];
        const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
        let liMatch: RegExpExecArray | null = liRegex.exec(inner);
        while (liMatch !== null) {
          const itemText = stripTagsAndDecode(liMatch[1]);
          if (itemText) items.push(itemText);
          liMatch = liRegex.exec(inner);
        }
        if (items.length > 0) blocks.push({ type: "bullets", items });
      }
      match = blockRegex.exec(bodyHtml);
    }

    if (blocks.length === 0) {
      const plain = stripTagsAndDecode(bodyHtml);
      if (plain) blocks.push({ type: "paragraph", text: plain });
    }
    if (blocks.length > 0) {
      sections.push({ title, blocks });
    }
  };

  if (headingParts[0] && stripTagsAndDecode(headingParts[0])) {
    pushBlocks(fallbackTitle, headingParts[0]);
  }
  for (let i = 1; i < headingParts.length; i += 2) {
    const heading = stripTagsAndDecode(headingParts[i] ?? "") || fallbackTitle;
    const body = headingParts[i + 1] ?? "";
    pushBlocks(heading, body);
  }

  return sections;
}

export default function PrivacyPolicyScreen() {
  const { pendingPolicies, acceptPolicy } = useProfile();

  const [title, setTitle] = useState("Privacy Policy");
  const [meta, setMeta] = useState<string | undefined>(undefined);
  const [sections, setSections] = useState<LegalSection[]>(PRIVACY_SECTIONS);
  const [pageInfo, setPageInfo] = useState<{ id: string; version: string } | null>(
    null
  );
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadPage = async () => {
      const candidates = ["/privacy-policy", "privacy-policy"];
      for (const slug of candidates) {
        try {
          const res = await profileService.getContentBySlug(slug);
          const page = res.page;
          if (!active || !page) return;
          const html =
            typeof page.content_html === "string" ? page.content_html : "";
          const parsed = parseHtmlToSections(html, String(page.title ?? "Privacy Policy"));
          if (parsed.length > 0) {
            setTitle(String(page.title ?? "Privacy Policy"));
            setSections(parsed);
            const parts = [
              page.version ? `Version ${String(page.version)}` : null,
              page.effective_from
                ? `Effective ${String(page.effective_from)}`
                : null,
            ].filter(Boolean);
            setMeta(parts.length > 0 ? parts.join(" • ") : undefined);
            if (page.id && page.version) {
              setPageInfo({
                id: String(page.id),
                version: String(page.version),
              });
            }
            return;
          }
        } catch {
          // Try next slug candidate or keep static fallback
        }
      }
    };

    void loadPage();
    return () => {
      active = false;
    };
  }, []);

  const needsReaccept = Boolean(
    pageInfo &&
      pendingPolicies.some(
        (p) => p.id === pageInfo.id && p.version === pageInfo.version
      )
  );

  const handleAccept = async () => {
    if (!pageInfo || accepting) return;
    setAccepting(true);
    try {
      await acceptPolicy(pageInfo.id, pageInfo.version);
      Alert.alert("Accepted", "Thank you for accepting the updated policy.");
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "Could not record acceptance."
      );
    } finally {
      setAccepting(false);
    }
  };

  return (
    <View style={styles.flex}>
      <LegalDocumentView title={title} meta={meta} sections={sections} />

      {needsReaccept ? (
        <View style={styles.acceptBar}>
          <Pressable
            onPress={() => {
              void handleAccept();
            }}
            disabled={accepting}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.acceptBtn,
              accepting && styles.acceptBtnDisabled,
              !accepting && pressed && styles.pressed,
            ]}
          >
            {accepting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.acceptBtnText}>
                Accept Updated Privacy Policy
              </Text>
            )}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  acceptBar: {
    paddingHorizontal: SPACING.md,
    paddingTop: 10,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  acceptBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  acceptBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  acceptBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  pressed: { opacity: 0.85 },
});