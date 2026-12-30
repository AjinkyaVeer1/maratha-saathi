import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Svg, { Path } from "react-native-svg";
import {
  DEFAULT_COUNTRY_CONFIG,
  getCountryConfig,
} from "../src/constants/locations";
import { COLORS, RADIUS, SPACING } from "../src/constants/theme";
import { type ProfileAddress, useProfile } from "../src/context/ProfileContext";
import { getProtectedMediaSource } from "../src/services/api";
import { chatService } from "../src/services/chat.service";
import { useAuthStore } from "../src/store/authStore";
import {
  formatHeightDisplay,
  type MatchProfile,
  type ProfileExpectations,
  type ProfileFamilyDetails,
  useMatchStore,
} from "../src/store/matchStore";
import { useOnboardingStore } from "../src/store/onboardingStore";

type ProfileTabKey = "about" | "family" | "preferences";

type SlideItem =
  | { kind: "media"; id: string; key: string }
  | { kind: "local"; uri: string; key: string }
  | { kind: "empty"; key: string };

const TABS: ReadonlyArray<{ key: ProfileTabKey; label: string }> = [
  { key: "about", label: "About" },
  { key: "family", label: "Family" },
  { key: "preferences", label: "Preferences" },
];

const DEFAULT_FAMILY: ProfileFamilyDetails = {
  fatherName: "Not specified",
  motherName: "Not specified",
  brothers: "Not specified",
  sisters: "Not specified",
  nativeRegion: "Not specified",
  nativeVillage: "Not specified",
  familyWealth: "Not specified",
  familyRelatives: "Not specified",
};

function formatShortLocation(address: ProfileAddress): string {
  return [address.city, address.state].map((s) => s.trim()).filter(Boolean).join(", ");
}

function SwastikaIcon({
  size = 17,
  color = COLORS.gunaText,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4V20M4 12H20M12 4H20M20 12V20M12 20H4M4 12V4"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </Svg>
  );
}

function buildScallopPath(
  lobes = 12,
  cx = 12,
  cy = 12,
  outerR = 11.4,
  innerR = 7.6
): string {
  const count = lobes * 2;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i += 1) {
    const angle = (i * Math.PI) / lobes - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push({
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    });
  }

  const mid = (a: { x: number; y: number }, b: { x: number; y: number }) => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
  });

  const start = mid(pts[count - 1], pts[0]);
  let d = `M${start.x.toFixed(2)} ${start.y.toFixed(2)}`;
  for (let i = 0; i < count; i += 1) {
    const v = pts[i];
    const nextMid = mid(v, pts[(i + 1) % count]);
    d += ` Q${v.x.toFixed(2)} ${v.y.toFixed(2)} ${nextMid.x.toFixed(2)} ${nextMid.y.toFixed(2)}`;
  }
  return `${d} Z`;
}

const VERIFIED_SEAL_PATH = buildScallopPath();

function VerifiedBadgeIcon({ size = 24 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={VERIFIED_SEAL_PATH} fill={COLORS.accent} />
      <Path
        d="M8.6 12.2L10.9 14.5L15.6 9.6"
        stroke="#FFFFFF"
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function BookmarkIcon({
  size = 17,
  color = COLORS.textPrimary,
  filled = false,
}: {
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5.5 5.5A2 2 0 0 1 7.5 3.5H16.5A2 2 0 0 1 18.5 5.5V20.5L12 16.6L5.5 20.5Z"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? color : "none"}
      />
    </Svg>
  );
}

interface DetailRowProps {
  icon: ReactNode;
  label: string;
  value: string;
}

function DetailRow({ icon, label, value }: DetailRowProps) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIconCircle}>{icon}</View>
      <View style={styles.detailTextWrap}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

function buildPhotoSlides(
  profile: MatchProfile,
  ownLocalPhotos: (string | null)[],
  ownServerMediaIds: string[],
  isOwnProfile: boolean
): SlideItem[] {
  if (isOwnProfile) {
    const localItems: SlideItem[] = ownLocalPhotos
      .filter((u): u is string => Boolean(u))
      .map((uri, i) => ({ kind: "local", uri, key: `local-${i}` }));
    if (localItems.length > 0) return localItems;
    if (ownServerMediaIds.length > 0) {
      return ownServerMediaIds.map((id) => ({
        kind: "media",
        id,
        key: `own-media-${id}`,
      }));
    }
    return [{ kind: "empty", key: "empty-0" }];
  }

  if (profile.photoIds && profile.photoIds.length > 0) {
    return profile.photoIds.map((id) => ({
      kind: "media",
      id,
      key: `media-${id}`,
    }));
  }
  if (profile.photoUrl) {
    return [{ kind: "local", uri: profile.photoUrl, key: "url-0" }];
  }
  return [{ kind: "empty", key: "empty-0" }];
}

function buildBirthLine(
  profile: MatchProfile,
  locationOverride?: string
): string {
  const parts: string[] = [];
  if (profile.dobLabel) parts.push(profile.dobLabel);
  if (profile.birthTime) parts.push(profile.birthTime);
  const locationText = locationOverride?.trim() || profile.city;
  if (locationText) parts.push(locationText);
  return parts.join("  •  ");
}

function formatHeightWithoutUnit(heightLabel: string): string {
  return heightLabel.replace(/\s*ft\.?$/i, "").trim();
}

export default function ViewProfileScreen() {
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{
    profileId?: string;
    requestId?: string;
    from?: string;
  }>();

  const token = useAuthStore((state) => state.token);
  const authUser = useAuthStore((state) => state.user);
  const { address, profile: rawOwnProfile, media: ownMedia } = useProfile();

  const ownMemberId = useOnboardingStore((state) => state.memberId);
  const ownManagedBy = useOnboardingStore((state) => state.managedBy);
  const ownVerification = useOnboardingStore(
    (state) => state.verificationStatus
  );
  const ownBasicInfo = useOnboardingStore((state) => state.basicInfo);
  const ownFamily = useOnboardingStore((state) => state.family);
  const ownEducation = useOnboardingStore((state) => state.education);
  const ownPhotos = useOnboardingStore((state) => state.photos);

  const profiles = useMatchStore((state) => state.profiles);
  const savedProfiles = useMatchStore((state) => state.savedProfiles);
  const savedIds = useMatchStore((state) => state.savedIds);
  const requests = useMatchStore((state) => state.requests);
  const preferences = useMatchStore((state) => state.preferences);
  const storePaidMember = useMatchStore((state) => state.isPaidMember);
  const fetchProfileDetail = useMatchStore((state) => state.fetchProfileDetail);
  const fetchRequests = useMatchStore((state) => state.fetchRequests);
  const toggleSaved = useMatchStore((state) => state.toggleSaved);
  const sendConnectRequest = useMatchStore((state) => state.sendConnectRequest);
  const acceptRequest = useMatchStore((state) => state.acceptRequest);
  const declineRequest = useMatchStore((state) => state.declineRequest);
  const acceptAgainRequest = useMatchStore((state) => state.acceptAgainRequest);

  const [activeTab, setActiveTab] = useState<ProfileTabKey>("about");
  const [activeSlide, setActiveSlide] = useState(0);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState(
    "Connection request\nsent successfully!"
  );
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [openingContact, setOpeningContact] = useState(false);
  const [failedKeys, setFailedKeys] = useState<string[]>([]);

  const autoDismissRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (autoDismissRef.current) {
        clearTimeout(autoDismissRef.current);
      }
    };
  }, []);

  const profileId =
    typeof params.profileId === "string" ? params.profileId : undefined;
  const requestId =
    typeof params.requestId === "string" ? params.requestId : undefined;

  const isOwnProfile =
    params.from === "my-profile" ||
    params.from === "profile" ||
    Boolean(profileId && authUser?.id && profileId === authUser.id);

  const isPaidMember = authUser
    ? authUser.plan === "Silver" || authUser.plan === "Gold"
    : storePaidMember;

  useFocusEffect(
    useCallback(() => {
      if (isOwnProfile || !profileId) return;
      let active = true;
      setLoadingDetail(true);
      void Promise.all([
        fetchProfileDetail(profileId),
        fetchRequests(),
      ]).finally(() => {
        if (active) setLoadingDetail(false);
      });
      return () => {
        active = false;
      };
    }, [isOwnProfile, profileId, fetchProfileDetail, fetchRequests])
  );

  const ownServerMediaIds = useMemo(
    () => ownMedia.filter((m) => m.kind === "photo").map((m) => String(m.id)),
    [ownMedia]
  );

  const ownMatchProfile = useMemo<MatchProfile | null>(() => {
    if (!isOwnProfile) return null;
    const rawAge =
      typeof rawOwnProfile?.age === "number" ? rawOwnProfile.age : 0;
    const id = ownMemberId || authUser?.id || "";
    const family: ProfileFamilyDetails = {
      fatherName: ownFamily.fatherName
        ? `${ownFamily.fatherName}${ownFamily.fatherAlive ? ` (${ownFamily.fatherAlive === "Yes" ? "Alive" : "Passed Away"})` : ""}`
        : "Not specified",
      motherName: ownFamily.motherName
        ? `${ownFamily.motherName}${ownFamily.motherAlive ? ` (${ownFamily.motherAlive === "Yes" ? "Alive" : "Passed Away"})` : ""}`
        : "Not specified",
      brothers: ownFamily.brothers
        ? `${ownFamily.brothers}${ownFamily.marriedBrothers ? `, (${ownFamily.marriedBrothers} Married)` : ""}`
        : "Not specified",
      sisters: ownFamily.sisters
        ? `${ownFamily.sisters}${ownFamily.marriedSisters ? `, (${ownFamily.marriedSisters} Married)` : ""}`
        : "Not specified",
      nativeRegion: ownFamily.nativeRegion || "Not specified",
      nativeVillage: ownFamily.nativeVillage || "Not specified",
      familyWealth: ownFamily.familyWealth || "Not specified",
      familyRelatives: ownFamily.familyRelatives || "Not specified",
    };

    return {
      id,
      memberId: id,
      gender: ownBasicInfo.gender === "Female" ? "Female" : "Male",
      name:
        ownBasicInfo.fullName.trim() ||
        (typeof rawOwnProfile?.name === "string"
          ? rawOwnProfile.name.trim()
          : "") ||
        authUser?.name ||
        "Member",
      age: rawAge,
      heightInches: 0,
      heightLabel: ownBasicInfo.height,
      city: address.city,
      state: address.state,
      country: address.country,
      subCaste: ownBasicInfo.subCaste,
      education: ownEducation.highestEducation,
      profession: ownEducation.occupation,
      workCity: ownEducation.workingCity || address.city,
      earning: ownEducation.annualIncome,
      diet: ownBasicInfo.diet,
      maritalStatus: ownBasicInfo.maritalStatus,
      manglik: "",
      managedByLabel: ownManagedBy === "family" ? "Family" : "Self",
      profileCode: id.slice(-4),
      postedDate: "",
      verified:
        ownVerification === "verified" ||
        authUser?.verificationStatus === "Verified",
      photoLocked: false,
      dobLabel: ownBasicInfo.dob || undefined,
      birthTime: ownBasicInfo.timeOfBirth || undefined,
      about: ownBasicInfo.about || undefined,
      jobLocation: ownEducation.company || ownEducation.workingCity || undefined,
      nativePlace: ownFamily.nativeVillage || ownFamily.nativeRegion || undefined,
      weightLabel: ownBasicInfo.weight || undefined,
      bloodGroup: ownBasicInfo.bloodGroup || undefined,
      complexion: ownBasicInfo.complexion || undefined,
      physicalDisability: ownBasicInfo.physicalDisability
        ? ownBasicInfo.physicalDisability === "Yes" &&
          ownBasicInfo.disabilityDetails
          ? `Yes - ${ownBasicInfo.disabilityDetails}`
          : ownBasicInfo.physicalDisability
        : undefined,
      spectacles: ownBasicInfo.spectacles || undefined,
      family,
      expectations: {
        age: `${preferences.ageRange[0]} to ${preferences.ageRange[1]} Years`,
        height: `${formatHeightDisplay(preferences.heightRange[0])} to ${formatHeightDisplay(preferences.heightRange[1])}`,
        diet: preferences.diet || "Any",
        maritalStatus: preferences.maritalStatus || "Any",
        caste: preferences.subCaste || "Any",
        manglik: preferences.manglik || "Any",
        preferredCountry: preferences.preferredCountry || "Any",
        preferredCity: preferences.preferredCity || "Any",
        education: preferences.education || "Any",
        earning: preferences.earning || "Any",
      },
    };
  }, [
    isOwnProfile,
    rawOwnProfile,
    ownMemberId,
    authUser,
    ownFamily,
    ownBasicInfo,
    ownEducation,
    ownManagedBy,
    ownVerification,
    address,
    preferences,
  ]);

  const profile = useMemo(() => {
    if (isOwnProfile) return ownMatchProfile;
    if (!profileId) return null;
    return (
      profiles.find((item) => item.id === profileId) ??
      savedProfiles.find((item) => item.id === profileId) ??
      null
    );
  }, [isOwnProfile, ownMatchProfile, profileId, profiles, savedProfiles]);

  const linkedRequest = useMemo(() => {
    if (requestId) {
      const exact = requests.find((item) => item.id === requestId);
      if (exact) return exact;
    }
    if (profile?.id) {
      return requests.find((item) => item.profileId === profile.id);
    }
    return undefined;
  }, [requests, requestId, profile?.id]);

  const isSaved = profile ? savedIds.includes(profile.id) : false;
  const openedFromRequestDetail = params.from === "request-detail";

  const isAcceptedRequest =
    !isOwnProfile &&
    (openedFromRequestDetail || linkedRequest?.status === "accepted");
  const isReceivedRequest =
    !isOwnProfile && linkedRequest?.status === "received";
  const isDeclinedRequest =
    !isOwnProfile && linkedRequest?.status === "declined";
  const isSentRequest = !isOwnProfile && linkedRequest?.status === "sent";

  const locationConfig = useMemo(
    () => getCountryConfig(address.country) ?? DEFAULT_COUNTRY_CONFIG,
    [address.country]
  );
  const shortLocation = useMemo(() => formatShortLocation(address), [address]);
  const hasAnyAddress = Boolean(
    address.country ||
      address.state ||
      address.city ||
      address.landmark ||
      address.houseNo ||
      address.postalCode
  );

  const photoSlides = useMemo(
    () =>
      profile
        ? buildPhotoSlides(profile, ownPhotos, ownServerMediaIds, isOwnProfile)
        : [],
    [profile, ownPhotos, ownServerMediaIds, isOwnProfile]
  );

  const isLocked = Boolean(
    !isOwnProfile && profile?.photoLocked && !isPaidMember
  );
  const heroHeight = Math.min(Math.round(width * 1.05), 420);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/home");
    }
  };

  const handleOpenEditAddress = () => {
    router.push({ pathname: "/address", params: { from: "profile" } });
  };

  const handlePhotoScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>
  ) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const nextIndex = Math.round(offsetX / Math.max(width, 1));
    if (nextIndex !== activeSlide) {
      setActiveSlide(nextIndex);
    }
  };

  const handleCheckGunaMilan = () => {
    if (!profile) return;
    Alert.alert(
      "Check Guna Milan",
      `Kundli compatibility for ${profile.name} will appear here once horoscope details and the Guna Milan lookup matrix are configured.`
    );
  };

  const handleCloseConfirm = () => {
    if (autoDismissRef.current) {
      clearTimeout(autoDismissRef.current);
      autoDismissRef.current = null;
    }
    setConfirmVisible(false);
  };

  const showConfirmation = (message: string) => {
    setModalMessage(message);
    setConfirmVisible(true);

    if (autoDismissRef.current) {
      clearTimeout(autoDismissRef.current);
    }
    autoDismissRef.current = setTimeout(() => {
      setConfirmVisible(false);
      autoDismissRef.current = null;
    }, 1800);
  };

  const handleAcceptLinkedRequest = () => {
    if (!linkedRequest) return;
    acceptRequest(linkedRequest.id);
    showConfirmation("Connection request\naccepted!");
  };

  const handleDeclineLinkedRequest = () => {
    if (!linkedRequest) return;
    declineRequest(linkedRequest.id);
    handleBack();
  };

  const handleViewContactDetails = async () => {
    if (!profile || openingContact) return;
    setOpeningContact(true);
    try {
      const res = await chatService.getConversations();
      const match = res.conversations.find(
        (c) => String(c.peer_id ?? "") === profile.id
      );
      if (match && match.id) {
        router.push({
          pathname: "/chat/[conversationId]",
          params: { conversationId: String(match.id) },
        });
      } else {
        router.push("/(tabs)/chat");
      }
    } catch {
      router.push("/(tabs)/chat");
    } finally {
      setOpeningContact(false);
    }
  };

  const handlePrimaryAction = () => {
    if (!profile) return;

    if (isOwnProfile) {
      handleOpenEditAddress();
      return;
    }

    if (isAcceptedRequest) {
      void handleViewContactDetails();
      return;
    }

    if (linkedRequest?.status === "declined") {
      acceptAgainRequest(linkedRequest.id);
      showConfirmation("Connection request\naccepted!");
      return;
    }

    if (isSentRequest) {
      return;
    }

    sendConnectRequest(profile.id);
    showConfirmation("Connection request\nsent successfully!");
  };

  if (loadingDetail && !profile) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.emptyWrap}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Profile not found.</Text>
          <Pressable onPress={handleBack} style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const memberCode = profile.memberId ?? profile.id;
  const heightFeetText = profile.heightLabel
    ? `${formatHeightWithoutUnit(profile.heightLabel)} Feet`
    : "Not specified";
  const family: ProfileFamilyDetails = profile.family ?? {
    ...DEFAULT_FAMILY,
    nativeRegion: profile.state || "Not specified",
    nativeVillage: profile.nativePlace || profile.city || "Not specified",
  };
  const expectations: ProfileExpectations | null = profile.expectations ?? null;

  const aboutDetails: Array<{
    key: string;
    label: string;
    value: string;
    icon: ReactNode;
  }> = [
    {
      key: "education",
      label: "Education",
      value: profile.education || "Not specified",
      icon: (
        <Ionicons name="school-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "profession",
      label: "Profession",
      value: profile.profession || "Not specified",
      icon: (
        <Ionicons
          name="briefcase-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "jobLocation",
      label: "Job Location",
      value: profile.jobLocation || profile.workCity || "Not specified",
      icon: (
        <Ionicons
          name="location-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "community",
      label: "Community",
      value: profile.subCaste || "Not specified",
      icon: (
        <Ionicons name="people-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "nativePlace",
      label: "Native Place",
      value: profile.nativePlace || profile.city || "Not specified",
      icon: (
        <Ionicons
          name="location-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "income",
      label: "Annual Income",
      value: profile.earning || "Not specified",
      icon: (
        <MaterialCommunityIcons
          name="currency-inr"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "height",
      label: "Height",
      value: heightFeetText,
      icon: (
        <Ionicons name="resize-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "weight",
      label: "Weight",
      value: profile.weightLabel ?? "Not specified",
      icon: (
        <Ionicons name="scale-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "maritalStatus",
      label: "Marital Status",
      value: profile.maritalStatus || "Not specified",
      icon: (
        <Ionicons name="heart-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "manglik",
      label: "Manglik",
      value: profile.manglik || "Not specified",
      icon: (
        <Ionicons name="planet-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "diet",
      label: "Diet",
      value: profile.diet || "Not specified",
      icon: (
        <Ionicons
          name="restaurant-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "bloodGroup",
      label: "Blood Group",
      value: profile.bloodGroup ?? "Not specified",
      icon: (
        <Ionicons name="water-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "complexion",
      label: "Complexion",
      value: profile.complexion ?? "Not specified",
      icon: (
        <Ionicons name="happy-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "disability",
      label: "Physical Disability",
      value: profile.physicalDisability ?? "Not specified",
      icon: (
        <Ionicons
          name="accessibility-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "spectacles",
      label: "Spectacles",
      value: profile.spectacles ?? "Not specified",
      icon: (
        <Ionicons name="glasses-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
  ];

  const addressRows: Array<{
    key: string;
    label: string;
    value: string;
    icon: ReactNode;
  }> = [
    {
      key: "country",
      label: "Country",
      value: address.country || "Not added",
      icon: (
        <Ionicons name="globe-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "state",
      label: locationConfig.stateLabel,
      value: address.state || "Not added",
      icon: (
        <Ionicons name="map-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "city",
      label: locationConfig.cityLabel,
      value: address.city || "Not added",
      icon: (
        <Ionicons
          name="business-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "landmark",
      label: "Landmark",
      value: address.landmark || "Not added",
      icon: (
        <Ionicons
          name="navigate-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "houseNo",
      label: locationConfig.houseLabel,
      value: address.houseNo || "Not added",
      icon: (
        <Ionicons name="home-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "postalCode",
      label: locationConfig.postalLabel,
      value: address.postalCode || "Not added",
      icon: (
        <Ionicons name="mail-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
  ];

  const familyRows: Array<{
    key: string;
    label: string;
    value: string;
    icon: ReactNode;
  }> = [
    {
      key: "fatherName",
      label: "Father's Name",
      value: family.fatherName || "Not specified",
      icon: (
        <Ionicons name="man-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "motherName",
      label: "Mother's Name",
      value: family.motherName || "Not specified",
      icon: (
        <Ionicons name="woman-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "brothers",
      label: "Brother",
      value: family.brothers || "Not specified",
      icon: (
        <Ionicons name="people-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "sisters",
      label: "Sister",
      value: family.sisters || "Not specified",
      icon: (
        <Ionicons name="people-outline" size={16} color={COLORS.textPrimary} />
      ),
    },
    {
      key: "nativeRegion",
      label: "Family Native Region",
      value: family.nativeRegion || "Not specified",
      icon: (
        <Ionicons
          name="location-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "nativeVillage",
      label: "Family Native Village/Town",
      value: family.nativeVillage || "Not specified",
      icon: (
        <Ionicons
          name="location-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "familyWealth",
      label: "Family Wealth",
      value: family.familyWealth || "Not specified",
      icon: (
        <MaterialCommunityIcons
          name="currency-inr"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
    {
      key: "familyRelatives",
      label: "Family Relatives",
      value: family.familyRelatives || "Not specified",
      icon: (
        <Ionicons
          name="git-network-outline"
          size={16}
          color={COLORS.textPrimary}
        />
      ),
    },
  ];

  const expectationRows: Array<{
    key: string;
    label: string;
    value: string;
    icon: ReactNode;
  }> = expectations
    ? [
        {
          key: "age",
          label: "Age",
          value: expectations.age,
          icon: (
            <Ionicons
              name="person-outline"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
        {
          key: "height",
          label: "Height",
          value: expectations.height,
          icon: (
            <Ionicons
              name="resize-outline"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
        {
          key: "diet",
          label: "Diet",
          value: expectations.diet,
          icon: (
            <Ionicons
              name="restaurant-outline"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
        {
          key: "maritalStatus",
          label: "Marital Status",
          value: expectations.maritalStatus,
          icon: (
            <Ionicons
              name="heart-outline"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
        {
          key: "caste",
          label: "Caste",
          value: expectations.caste,
          icon: (
            <Ionicons
              name="people-outline"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
        {
          key: "manglik",
          label: "Manglik",
          value: expectations.manglik,
          icon: (
            <Ionicons
              name="planet-outline"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
        {
          key: "preferredCountry",
          label: "Preferred Country",
          value: expectations.preferredCountry,
          icon: (
            <Ionicons
              name="globe-outline"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
        {
          key: "preferredCity",
          label: "Preferred City",
          value: expectations.preferredCity,
          icon: (
            <Ionicons
              name="location-outline"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
        {
          key: "education",
          label: "Education",
          value: expectations.education,
          icon: (
            <Ionicons
              name="school-outline"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
        {
          key: "earning",
          label: "Earning",
          value: expectations.earning,
          icon: (
            <MaterialCommunityIcons
              name="currency-inr"
              size={16}
              color={COLORS.textPrimary}
            />
          ),
        },
      ]
    : [];

  const isCtaDisabled =
    openingContact ||
    (!isOwnProfile &&
      !isAcceptedRequest &&
      !isDeclinedRequest &&
      isSentRequest);

  const ctaLabel = isOwnProfile
    ? hasAnyAddress
      ? "Edit Address"
      : "Add Address"
    : isAcceptedRequest
      ? "View Contact Details"
      : isDeclinedRequest
        ? "Accept Again"
        : isSentRequest
          ? "Connect Request Sent"
          : "Send Connect Request";

  const birthLine = buildBirthLine(
    profile,
    isOwnProfile && shortLocation ? shortLocation : undefined
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>

        <View style={styles.topRightActions}>
          {profile.verified ? (
            <View
              style={styles.topIconCircle}
              accessibilityLabel="Verified profile"
            >
              <VerifiedBadgeIcon size={24} />
            </View>
          ) : null}

          {!isOwnProfile ? (
            <Pressable
              onPress={() => toggleSaved(profile.id)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={isSaved ? "Remove bookmark" : "Save profile"}
              style={({ pressed }) => [
                styles.topIconCircle,
                pressed && styles.pressed,
              ]}
            >
              <BookmarkIcon
                size={17}
                color={isSaved ? COLORS.accent : COLORS.textPrimary}
                filled={isSaved}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.heroContainer, { height: heroHeight }]}>
          {isLocked ? (
            <View style={[styles.lockedHero, { width, height: heroHeight }]}>
              <Ionicons
                name="lock-closed-outline"
                size={34}
                color="rgba(255,255,255,0.85)"
              />
              <Text style={styles.lockedText}>
                Photo visible to paid members only
              </Text>
              <Pressable
                onPress={() => router.push("/plans")}
                style={({ pressed }) => [
                  styles.upgradeBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.upgradeBtnText}>Upgrade to view</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={handlePhotoScroll}
              >
                {photoSlides.map((slide, index) => {
                  const hasFailed = failedKeys.includes(slide.key);
                  const showPlaceholder = slide.kind === "empty" || hasFailed;

                  return (
                    <View
                      key={slide.key}
                      style={[styles.heroSlide, { width, height: heroHeight }]}
                    >
                      {!showPlaceholder && slide.kind === "media" ? (
                        <Image
                          source={getProtectedMediaSource(slide.id, token)}
                          style={styles.heroImage}
                          resizeMode="cover"
                          onError={() =>
                            setFailedKeys((prev) =>
                              prev.includes(slide.key)
                                ? prev
                                : [...prev, slide.key]
                            )
                          }
                        />
                      ) : !showPlaceholder && slide.kind === "local" ? (
                        <Image
                          source={{ uri: slide.uri }}
                          style={styles.heroImage}
                          resizeMode="cover"
                          onError={() =>
                            setFailedKeys((prev) =>
                              prev.includes(slide.key)
                                ? prev
                                : [...prev, slide.key]
                            )
                          }
                        />
                      ) : (
                        <View style={styles.heroPlaceholder}>
                          <View style={styles.heroAvatarCircle}>
                            <Ionicons
                              name="person"
                              size={72}
                              color={COLORS.pillText}
                            />
                          </View>
                          <Text style={styles.heroSlideHint}>
                            {photoSlides.length > 1
                              ? `Photo ${index + 1} of ${photoSlides.length}`
                              : "No photo added yet"}
                          </Text>
                        </View>
                      )}
                    </View>
                  );
                })}
              </ScrollView>

              {photoSlides.length > 1 ? (
                <View style={styles.dotsRow}>
                  {photoSlides.map((slide, index) => {
                    const active = index === activeSlide;
                    return (
                      <View
                        key={`dot-${slide.key}`}
                        style={[
                          styles.dot,
                          active ? styles.dotActive : styles.dotInactive,
                        ]}
                      />
                    );
                  })}
                </View>
              ) : null}
            </>
          )}
        </View>

        <View style={styles.body}>
          <View style={styles.summaryCard}>
            <View style={styles.metaTopRow}>
              <Text numberOfLines={1} style={styles.managedText}>
                Managed by {profile.managedByLabel}
                {profile.postedDate ? `, DOR - ${profile.postedDate}` : ""}
              </Text>
              {memberCode ? (
                <Text style={styles.idText}>ID - {memberCode}</Text>
              ) : null}
            </View>

            <Text style={styles.nameHeading}>
              {profile.name}
              {profile.age > 0 ? `, ${profile.age}` : ""}
            </Text>

            {birthLine ? (
              <Text style={styles.birthLine}>{birthLine}</Text>
            ) : null}
          </View>

          <View style={styles.tabBarCard} accessibilityRole="tablist">
            {TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [
                    styles.tabPill,
                    active ? styles.tabPillActive : styles.tabPillInactive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.tabPillText,
                      active && styles.tabPillTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {activeTab === "about" ? (
            <>
              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>About</Text>
                <Text style={styles.bioText}>
                  {profile.about || "No introduction added yet."}
                </Text>
              </View>

              <View style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>Details</Text>
                <View style={styles.detailsList}>
                  {aboutDetails.map((row) => (
                    <DetailRow
                      key={row.key}
                      icon={row.icon}
                      label={row.label}
                      value={row.value}
                    />
                  ))}
                </View>
              </View>

              {isOwnProfile ? (
                <View style={styles.sectionCard}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Address</Text>
                    <Pressable
                      onPress={handleOpenEditAddress}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="Edit Address"
                      style={({ pressed }) => [
                        styles.editActionBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name="create-outline"
                        size={14}
                        color={COLORS.accent}
                      />
                      <Text style={styles.editActionText}>
                        {hasAnyAddress ? "Edit" : "Add"}
                      </Text>
                    </Pressable>
                  </View>

                  <View style={styles.detailsList}>
                    {addressRows.map((row) => (
                      <DetailRow
                        key={row.key}
                        icon={row.icon}
                        label={row.label}
                        value={row.value}
                      />
                    ))}
                  </View>
                </View>
              ) : (
                <Pressable
                  onPress={handleCheckGunaMilan}
                  accessibilityRole="button"
                  accessibilityLabel="Check Guna Milan"
                  style={({ pressed }) => [
                    styles.gunaBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <SwastikaIcon size={17} color={COLORS.gunaText} />
                  <Text style={styles.gunaBtnText}>Check Guna Milan</Text>
                  <SwastikaIcon size={17} color={COLORS.gunaText} />
                </Pressable>
              )}
            </>
          ) : null}

          {activeTab === "family" ? (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Family Background</Text>
              <View style={styles.detailsList}>
                {familyRows.map((row) => (
                  <DetailRow
                    key={row.key}
                    icon={row.icon}
                    label={row.label}
                    value={row.value}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {activeTab === "preferences" ? (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Expectations</Text>
              {expectationRows.length > 0 ? (
                <View style={styles.detailsList}>
                  {expectationRows.map((row) => (
                    <DetailRow
                      key={row.key}
                      icon={row.icon}
                      label={row.label}
                      value={row.value}
                    />
                  ))}
                </View>
              ) : (
                <Text style={styles.bioText}>
                  Partner preferences are not available for this profile yet.
                </Text>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {isReceivedRequest ? (
          <View style={styles.dualFooterRow}>
            <Pressable
              onPress={handleDeclineLinkedRequest}
              accessibilityRole="button"
              accessibilityLabel="Decline request"
              style={({ pressed }) => [
                styles.outlineFooterBtn,
                styles.halfFooterBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.outlineFooterBtnText}>Decline</Text>
            </Pressable>
            <Pressable
              onPress={handleAcceptLinkedRequest}
              accessibilityRole="button"
              accessibilityLabel="Accept request"
              style={({ pressed }) => [
                styles.ctaBtn,
                styles.halfFooterBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.ctaBtnText}>Accept</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={handlePrimaryAction}
            disabled={isCtaDisabled}
            accessibilityRole="button"
            accessibilityLabel={ctaLabel}
            style={({ pressed }) => [
              styles.ctaBtn,
              isSentRequest && !isAcceptedRequest && styles.ctaBtnSent,
              pressed && !isCtaDisabled && styles.pressed,
            ]}
          >
            {openingContact ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.ctaBtnText}>{ctaLabel}</Text>
            )}
          </Pressable>
        )}
      </View>

      <Modal
        visible={confirmVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={handleCloseConfirm}
      >
        <Pressable style={styles.modalBackdrop} onPress={handleCloseConfirm}>
          <View style={styles.modalCard}>
            <View style={styles.checkCircle}>
              <Ionicons
                name="checkmark"
                size={34}
                color={COLORS.verifiedText}
              />
            </View>
            <Text style={styles.modalTitle}>{modalMessage}</Text>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  topRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  topIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingBottom: SPACING.lg,
  },
  heroContainer: {
    width: "100%",
    backgroundColor: "#E8DDD6",
    position: "relative",
  },
  heroSlide: {
    overflow: "hidden",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroPlaceholder: {
    flex: 1,
    backgroundColor: "#D9C4B8",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  heroAvatarCircle: {
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: "rgba(90, 56, 37, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroSlideHint: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.pillText,
    opacity: 0.75,
  },
  lockedHero: {
    backgroundColor: "#261B16",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
    gap: 12,
  },
  lockedText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
    textAlign: "center",
  },
  upgradeBtn: {
    marginTop: 2,
    backgroundColor: COLORS.gold,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
  },
  upgradeBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#22180C",
  },
  dotsRow: {
    position: "absolute",
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  dot: {
    height: 5,
    borderRadius: 3,
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.dotActive,
  },
  dotInactive: {
    width: 6,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
  },
  body: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    gap: 12,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 5,
  },
  metaTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  managedText: {
    flex: 1,
    fontSize: 10.5,
    color: COLORS.textSecondary,
  },
  idText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: COLORS.gunaText,
  },
  nameHeading: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  birthLine: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  tabBarCard: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 5,
    gap: 6,
  },
  tabPill: {
    flex: 1,
    height: 34,
    borderRadius: RADIUS.full,
    alignItems: "center",
    justifyContent: "center",
  },
  tabPillActive: {
    backgroundColor: COLORS.accent,
  },
  tabPillInactive: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
  },
  tabPillTextActive: {
    color: "#FFFFFF",
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  editActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.iconBoxBg,
  },
  editActionText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.accent,
  },
  bioText: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  detailsList: {
    gap: 14,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  detailIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  detailTextWrap: {
    flex: 1,
    gap: 2,
  },
  detailLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: 13.5,
    fontWeight: "700",
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  gunaBtn: {
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.gunaBg,
    borderWidth: 1,
    borderColor: COLORS.gunaBorder,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  gunaBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.gunaText,
  },
  footer: {
    paddingHorizontal: SPACING.md,
    paddingTop: 12,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  dualFooterRow: {
    flexDirection: "row",
    gap: 10,
  },
  halfFooterBtn: {
    flex: 1,
  },
  outlineFooterBtn: {
    height: 48,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineFooterBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  ctaBtn: {
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaBtnSent: {
    backgroundColor: COLORS.danger,
  },
  ctaBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
  },
  modalCard: {
    width: 230,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 16,
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2.8,
    borderColor: COLORS.verifiedText,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  emptyBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  emptyBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.accent,
  },
  pressed: {
    opacity: 0.85,
  },
});