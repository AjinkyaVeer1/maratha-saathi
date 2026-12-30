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

const TERMS_SECTIONS: LegalSection[] = [
  {
    title: "1. Acceptance of these terms",
    blocks: [
      {
        type: "paragraph",
        text: 'These Terms of Service ("Terms") are a legal agreement between you and Maratha Saathi Enterprises ("Maratha Saathi", "we", "us"). They apply to our website, web app, and iOS and Android apps (the "Service"). By creating an account or using the Service, you agree to these Terms and to our Privacy Policy above. If you do not agree, do not use the Service.',
      },
    ],
  },
  {
    title: "2. Who can use Maratha Saathi",
    blocks: [
      { type: "paragraph", text: "You may create a profile only if you:" },
      {
        type: "bullets",
        items: [
          "Are at least 21 years old (men) or 18 years old (women), the minimum legal age to marry in India, and are in any case an adult;",
          "Are legally free to marry, meaning you are unmarried, divorced, or widowed, and not currently married;",
          "Are looking for a marriage partner for yourself or, as a parent or guardian, for an adult family member who has agreed;",
          "Have the legal capacity to enter into a contract;",
          "Have not been removed from the Service before.",
        ],
      },
      {
        type: "paragraph",
        text: "Maratha Saathi is designed for members of the Maratha community. Choosing a community preference for a life partner is a personal matter, and we do not judge it, but we do not allow discrimination, harassment, or hate toward any person or group on the Service.",
      },
    ],
  },
  {
    title: "3. Your account and profile",
    blocks: [
      {
        type: "labeled",
        label: "Accurate information.",
        text: "You must give true, current, and complete information, including your age, marital status, education, occupation, and photographs. Using someone else's photo or identity is not allowed.",
      },
      {
        type: "labeled",
        label: "One person, one profile.",
        text: "Each person may have one profile. If a parent or relative manages a profile for you, they must have your clear consent, and you stay responsible for what is posted.",
      },
      {
        type: "labeled",
        label: "Login security.",
        text: "You are responsible for your OTPs, password, and device. Tell us immediately at info@marathasaathi.com if you think your account has been used without your permission.",
      },
      {
        type: "labeled",
        label: "Your content.",
        text: 'Your profile text, photos, and messages are "Your Content". You confirm that you own it or have the right to share it, and that it does not break any law or anyone\'s rights.',
      },
      {
        type: "labeled",
        label: "Verification.",
        text: "We may ask you to verify your phone number, photo, or ID. A profile marked as verified means only that the item shown was checked at that time, not that every detail is true.",
      },
    ],
  },
  {
    title: "4. Our role",
    blocks: [
      {
        type: "paragraph",
        text: "Maratha Saathi is an online platform that helps adults find and contact each other for marriage. We are not a party to any match, engagement, or marriage, and we do not arrange or guarantee one. We do not check every profile, background, or statement, and we cannot promise that any member is who they say they are. You are responsible for your own decisions and for doing your own checks on a person and their family before you meet, share money, or agree to marry.",
      },
    ],
  },
  {
    title: "5. Rules of conduct",
    blocks: [
      { type: "paragraph", text: "You agree that you will not:" },
      {
        type: "bullets",
        items: [
          "ask for, offer, or discuss dowry or any other demand tied to marriage, which is prohibited under the Dowry Prohibition Act, 1961;",
          "create a fake, misleading, or duplicate profile, or hide that you are married, engaged, or already in a relationship;",
          "harass, threaten, stalk, or pressure anyone, or send unwanted sexual, abusive, or hateful messages;",
          "ask other members for money, gifts, or investments, or use the Service for any scam;",
          "post nude, obscene, violent, or illegal content, or anything that promotes hatred against a caste, religion, community, or person;",
          "post content that involves a person under 18;",
          "use the Service for dating, casual relationships, advertising, recruiting, or any purpose other than finding a marriage partner;",
          "act as a marriage broker, agency, or reseller, or use other members' data for commercial purposes, unless we have agreed in writing;",
          "copy, scrape, or collect profile data with bots or automated tools, or try to break or bypass our security;",
          "share another member's photos, contact details, or messages outside the Service without their permission; or",
          "break any applicable law while using the Service.",
        ],
      },
    ],
  },
  {
    title: "6. Safety and reporting",
    blocks: [
      {
        type: "paragraph",
        text: "Please take sensible care when you meet someone from the Service:",
      },
      {
        type: "bullets",
        items: [
          "Talk on the app first, and tell a family member or friend before you meet.",
          "Meet in a public place the first time.",
          "Check a person's education, job, and family details independently.",
          "Never send money, or share OTPs, card details, or ID documents, with someone you have met on the Service.",
        ],
      },
      {
        type: "paragraph",
        text: "Use the Report button on any profile or message to tell us about a problem. We review reports and may warn, limit, suspend, or remove the account or content, with or without notice, if we believe these Terms or the law have been broken. We may also share information with the police or other authorities when the law requires it or to protect someone's safety. Complaints about content or accounts go to our Grievance Officer listed in section 10 of the Privacy Policy.",
      },
    ],
  },
  {
    title: "7. Plans and payments",
    blocks: [
      {
        type: "labeled",
        label: "Free and paid features.",
        text: "You can create a profile and browse for free. Features such as viewing contact details, sending unlimited messages, or higher visibility need a paid plan. The plans, features, and prices are shown in the app before you pay.",
      },
      {
        type: "labeled",
        label: "Price and taxes.",
        text: "Prices are in Indian rupees (for example, ₹[1,500] for [12 months]) and include applicable taxes such as GST unless stated otherwise.",
      },
      {
        type: "labeled",
        label: "Fixed term.",
        text: "A paid plan runs for the period shown at purchase. It [does not renew automatically / renews automatically unless you cancel before the renewal date. Choose one].",
      },
      {
        type: "labeled",
        label: "How you pay.",
        text: "You can pay by UPI, cards, or net banking through third-party payment gateways. We do not store your card number or UPI PIN. Payments made inside the iOS or Android app may be processed by Apple or Google under their own terms.",
      },
      {
        type: "labeled",
        label: "Changes.",
        text: "We may change features or prices for future purchases. Changes will not reduce the paid period or features of a plan you have already bought.",
      },
    ],
  },
  {
    title: "8. Refunds",
    blocks: [
      {
        type: "paragraph",
        text: "Because a paid plan gives you immediate access to other members' details, a payment is generally non-refundable once the plan is active. We will refund you in these cases:",
      },
      {
        type: "labeled",
        label: "Duplicate or failed payments.",
        text: "If you are charged twice, or charged but the plan is not activated, we will refund the amount within [7] working days after we confirm it.",
      },
      {
        type: "labeled",
        label: "Our error or suspension.",
        text: "If we suspend or remove your account without any breach of these Terms, we will refund the unused part of your plan.",
      },
      {
        type: "paragraph",
        text: "To request a refund, email info@marathasaathi.com with your registered mobile number and payment reference. Approved refunds go back to the original payment method. If you break these Terms and we remove your account, you are not entitled to a refund.",
      },
    ],
  },
  {
    title: "9. Content licence and our ownership",
    blocks: [
      {
        type: "paragraph",
        text: "You keep ownership of Your Content. You give us a non-exclusive, worldwide, royalty-free licence to host, display, and process it, only to run, protect, and improve the Service and to show your profile to other members according to your privacy settings. This licence ends when you delete the content or your account, except for copies that other members have already received in messages or that we must keep by law.",
      },
      {
        type: "paragraph",
        text: "The Maratha Saathi name, logo, app, design, software, and all other material we provide belong to us or our licensors. You may use the Service for personal use only and may not copy, modify, or sell any part of it.",
      },
    ],
  },
  {
    title: "10. Disclaimers",
    blocks: [
      {
        type: "paragraph",
        text: 'The Service is provided "as is" and "as available". To the extent the law allows, we do not promise that the Service will be uninterrupted or error-free, that profiles are accurate or genuine, or that you will find a match. Horoscope and compatibility features are for general guidance only and are not a prediction or a guarantee. Any meeting, relationship, or marriage that follows from the Service is between the people involved.',
      },
    ],
  },
  {
    title: "11. Limits on our liability",
    blocks: [
      {
        type: "paragraph",
        text: "To the extent the law allows, we are not liable for any indirect, incidental, or consequential loss, or for loss of profit, goodwill, or data, or for anything another member says or does, online or offline. Our total liability to you for any claim about the Service is limited to the amount you paid us in the [12] months before the claim arose. Nothing in these Terms limits liability that cannot be limited by law, such as for fraud or for death or personal injury caused by our negligence.",
      },
    ],
  },
  {
    title: "12. Your responsibility to us",
    blocks: [
      {
        type: "paragraph",
        text: "You will compensate us for any loss, claim, or cost, including reasonable legal fees, that arises because you broke these Terms, posted unlawful content, or broke someone's rights.",
      },
    ],
  },
  {
    title: "13. Suspension and ending your account",
    blocks: [
      {
        type: "paragraph",
        text: "You may stop using the Service and delete your account at any time. We may suspend or end your access, remove content, or refuse service if you break these Terms or the law, if we cannot verify your identity, or if we are required to by an authority. Where possible, we will tell you why. Sections that by their nature should continue after your account ends, including 9 to 12 and 14, will continue.",
      },
    ],
  },
  {
    title: "14. Governing law and disputes",
    blocks: [
      {
        type: "paragraph",
        text: "These Terms are governed by the laws of India. Please first contact our Grievance Officer so we can try to resolve a dispute informally within 30 days. If it is not resolved, the courts at Pune, Maharashtra, will have exclusive jurisdiction, except where the law gives you the right to bring a claim somewhere else. [Optional: any dispute will instead be settled by a sole arbitrator in Pune under the Arbitration and Conciliation Act, 1996.]",
      },
    ],
  },
  {
    title: "15. Changes to these terms",
    blocks: [
      {
        type: "paragraph",
        text: "We may update these Terms from time to time. For important changes, we will notify you in the app or by email before they take effect. If you keep using the Service after a change, you accept the updated Terms. If you do not agree, stop using the Service and delete your account.",
      },
    ],
  },
  {
    title: "16. Contact us",
    blocks: [
      {
        type: "paragraph",
        text: "[Company legal name], [registered address], Pune, Maharashtra, India. Support: [support email]. Phone: [support phone]. Grievance Officer: see section 10 of the Privacy Policy.",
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

export default function TermsOfServiceScreen() {
  const { pendingPolicies, acceptPolicy } = useProfile();

  const [title, setTitle] = useState("Terms of Service");
  const [meta, setMeta] = useState<string | undefined>(
    "Effective date: [DD Month YYYY]. Last updated: [DD Month YYYY]."
  );
  const [sections, setSections] = useState<LegalSection[]>(TERMS_SECTIONS);
  const [pageInfo, setPageInfo] = useState<{ id: string; version: string } | null>(
    null
  );
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadPage = async () => {
      const candidates = ["/terms-of-service", "terms-of-service", "/terms", "terms"];
      for (const slug of candidates) {
        try {
          const res = await profileService.getContentBySlug(slug);
          const page = res.page;
          if (!active || !page) return;
          const html =
            typeof page.content_html === "string" ? page.content_html : "";
          const parsed = parseHtmlToSections(
            html,
            String(page.title ?? "Terms of Service")
          );
          if (parsed.length > 0) {
            setTitle(String(page.title ?? "Terms of Service"));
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
      Alert.alert("Accepted", "Thank you for accepting the updated terms.");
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
                Accept Updated Terms of Service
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