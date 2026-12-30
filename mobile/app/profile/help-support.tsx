import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { FormInput } from "../../src/components/ui/Input";
import { ReportIssueModal } from "../../src/components/ui/ReportIssueModal";
import { SUPPORT_ISSUE_OPTIONS } from "../../src/constants/options";
import { COLORS, RADIUS, SPACING } from "../../src/constants/theme";
import { matchService } from "../../src/services/match.service";
import {
  type SupportTicket,
  useMatchStore,
} from "../../src/store/matchStore";

const SUPPORT_PHONE = "9652314587";
const SUPPORT_EMAIL = "info@marathasaathi.com";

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

function formatTodayDayMonth(): string {
  const date = new Date();
  return `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
}

export default function HelpSupportScreen() {
  const supportTickets = useMatchStore((state) => state.supportTickets);

  const [issueType, setIssueType] = useState("");
  const [issuePickerOpen, setIssuePickerOpen] = useState(false);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleCall = () => {
    Linking.openURL(`tel:${SUPPORT_PHONE}`).catch(() => {
      Alert.alert("Call Us", SUPPORT_PHONE);
    });
  };

  const handleEmail = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {
      Alert.alert("Email Us", SUPPORT_EMAIL);
    });
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!issueType) {
      Alert.alert("Select Issue", "Please choose an issue type first.");
      return;
    }
    const trimmed = description.trim();
    if (trimmed.length < 5) {
      Alert.alert(
        "Add Details",
        "Please describe what happened (at least 5 characters) so our team can review it."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await matchService.reportIssue({
        issue: issueType,
        description: trimmed,
      });

      const created: SupportTicket = {
        id: res.id,
        ticketNumber: res.ticket,
        issueType,
        description: trimmed,
        dateLabel: formatTodayDayMonth(),
        status: "In Process",
      };

      useMatchStore.setState((state) => ({
        supportTickets: [created, ...state.supportTickets],
      }));

      setIssueType("");
      setDescription("");
      Alert.alert(
        "Issue Submitted",
        `Your ticket #${res.ticket} has been logged under Report History.`
      );
    } catch (err) {
      Alert.alert(
        "Submission Failed",
        err instanceof Error
          ? err.message
          : "Could not submit your issue. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Help &amp; Support</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.subtitle}>
            We&apos;re here to help you find your perfect match.
          </Text>

          {/* Call Us Card */}
          <Pressable
            onPress={handleCall}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.contactCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.contactIconBox}>
              <Ionicons name="call-outline" size={20} color={COLORS.accent} />
            </View>
            <View style={styles.contactBody}>
              <Text style={styles.contactTitle}>Call Us</Text>
              <Text style={styles.contactValue}>{SUPPORT_PHONE}</Text>
              <Text style={styles.contactMeta}>
                Monday - Saturday, 10 AM - 7 PM
              </Text>
            </View>
          </Pressable>

          {/* Email Us Card */}
          <Pressable
            onPress={handleEmail}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.contactCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.contactIconBox}>
              <Ionicons name="mail-outline" size={20} color={COLORS.accent} />
            </View>
            <View style={styles.contactBody}>
              <Text style={styles.contactTitle}>Email Us</Text>
              <Text style={styles.contactValue}>{SUPPORT_EMAIL}</Text>
              <Text style={styles.contactMeta}>Reply within 24 hours</Text>
            </View>
          </Pressable>

          {/* Report an Issue Card */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Report an Issue</Text>

            <Pressable
              onPress={() => setIssuePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Select Issue"
              style={({ pressed }) => [
                styles.selectField,
                pressed && styles.pressed,
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.selectText,
                  !issueType && styles.placeholderText,
                ]}
              >
                {issueType || "Select Issue"}
              </Text>
              <Ionicons
                name="chevron-down"
                size={18}
                color={COLORS.textSecondary}
              />
            </Pressable>

            <FormInput
              placeholder="Tell us what happened and we will help you to resolve."
              multiline
              value={description}
              onChangeText={setDescription}
            />

            <Pressable
              onPress={() => {
                void handleSubmit();
              }}
              disabled={submitting}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.submitBtn,
                submitting && styles.submitBtnDisabled,
                !submitting && pressed && styles.pressed,
              ]}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.submitBtnText}>Submit Issue</Text>
              )}
            </Pressable>
          </View>

          {/* Report History Card */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Report History</Text>

            {supportTickets.length === 0 ? (
              <Text style={styles.emptyTicketsText}>
                Issues you submit in this session will appear here.
              </Text>
            ) : (
              <View style={styles.ticketsList}>
                {supportTickets.map((ticket) => {
                  const isSolved = ticket.status === "Solved";
                  return (
                    <View key={ticket.id} style={styles.ticketCard}>
                      <View style={styles.ticketHeader}>
                        <Text numberOfLines={1} style={styles.ticketTitle}>
                          {ticket.issueType}
                        </Text>
                        <Text style={styles.ticketDate}>
                          {ticket.dateLabel}
                        </Text>
                      </View>

                      <View style={styles.ticketDivider} />

                      <Text style={styles.ticketDesc}>
                        {ticket.description}
                      </Text>

                      <View style={styles.ticketFooter}>
                        <Text
                          style={[
                            styles.ticketStatus,
                            isSolved
                              ? styles.ticketStatusSolved
                              : styles.ticketStatusProcess,
                          ]}
                        >
                          Status - {ticket.status}
                        </Text>
                        <Text style={styles.ticketNumber}>
                          Ticket - {ticket.ticketNumber}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ReportIssueModal
        visible={issuePickerOpen}
        value={issueType}
        options={SUPPORT_ISSUE_OPTIONS}
        onClose={() => setIssuePickerOpen(false)}
        onSave={(selected) => {
          setIssueType(selected);
          setIssuePickerOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
    gap: 8,
  },
  backBtn: {
    width: 30,
    height: 30,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
    gap: 12,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 14,
  },
  contactIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.iconBoxBg,
    alignItems: "center",
    justifyContent: "center",
  },
  contactBody: {
    flex: 1,
    gap: 2,
  },
  contactTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  contactValue: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.accent,
  },
  contactMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  selectField: {
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    gap: 8,
  },
  selectText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  placeholderText: {
    color: COLORS.placeholder,
  },
  submitBtn: {
    height: 46,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnDisabled: {
    backgroundColor: COLORS.accentDisabled,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  emptyTicketsText: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  ticketsList: {
    gap: 10,
  },
  ticketCard: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    padding: 12,
    gap: 8,
  },
  ticketHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  ticketTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  ticketDate: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  ticketDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
  },
  ticketDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  ticketFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  ticketStatus: {
    fontSize: 11,
    fontWeight: "600",
  },
  ticketStatusProcess: {
    color: COLORS.statusProcessText,
  },
  ticketStatusSolved: {
    color: COLORS.verifiedText,
  },
  ticketNumber: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
});