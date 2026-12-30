import { useCallback, useState } from "react";
import { authService } from "../services/auth.service";
import { useAuthStore } from "../store/authStore";
import { useOnboardingStore } from "../store/onboardingStore";

export function useAuth() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const pendingMobile = useAuthStore((s) => s.pendingMobile);
  const setPendingMobile = useAuthStore((s) => s.setPendingMobile);
  const setSession = useAuthStore((s) => s.setSession);
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const logoutStore = useAuthStore((s) => s.logout);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendOtp = useCallback(
    async (mobile: string) => {
      const cleaned = mobile.trim();
      setSubmitting(true);
      setError(null);
      try {
        const res = await authService.sendOtp(cleaned);
        setPendingMobile(cleaned);
        useOnboardingStore.getState().setMobileNumber(cleaned);
        return res; // includes devOtp in local development
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to send OTP";
        setError(msg);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [setPendingMobile]
  );

  const verifyOtp = useCallback(
    async (mobile: string, otp: string) => {
      const cleanedMobile = mobile.trim();
      setSubmitting(true);
      setError(null);
      try {
        const res = await authService.verifyOtp(cleanedMobile, otp.trim());
        await setSession(res.token, res.user);
        setPendingMobile(null);

        const onboarding = useOnboardingStore.getState();
        onboarding.setMemberId(res.user.id);
        onboarding.setMobileNumber(res.user.mobile);
        onboarding.setVerificationStatus(
          res.user.verificationStatus === "Verified" ? "verified" : "pending"
        );

        // Flush pre-OTP selections (managedBy / relation / auto-gender) for new users
        if (res.isNewUser) {
          await onboarding.syncToBackend().catch(() => {});
        }

        return res;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid OTP";
        setError(msg);
        throw err;
      } finally {
        setSubmitting(false);
      }
    },
    [setPendingMobile, setSession]
  );

  const logout = useCallback(async () => {
    useOnboardingStore.getState().resetOnboarding();
    await logoutStore();
  }, [logoutStore]);

  return {
    token,
    user,
    hydrated,
    isAuthenticated: Boolean(token && user),
    pendingMobile,
    submitting,
    error,
    setError,
    sendOtp,
    verifyOtp,
    refreshUser,
    logout,
  };
}