import { mobileRequest, setApiAuthToken } from "./api";

export interface AuthUser {
  id: string;
  name: string;
  mobile: string;
  plan: "Free" | "Silver" | "Gold";
  verificationStatus: "Not Submitted" | "Pending" | "Verified";
  onboardingCompleted: boolean;
}

export const authService = {
  sendOtp: (mobile: string) =>
    mobileRequest<{ sent: boolean; expiresInSeconds: number; devOtp?: string }>(
      "/auth/otp/send",
      { method: "POST", body: { mobile }, skipAuth: true }
    ),

  async verifyOtp(mobile: string, otp: string) {
    const res = await mobileRequest<{
      token: string;
      isNewUser: boolean;
      user: AuthUser;
    }>("/auth/otp/verify", {
      method: "POST",
      body: { mobile, otp },
      skipAuth: true,
    });
    setApiAuthToken(res.token);
    return res;
  },

  me: () => mobileRequest<{ role: string; user: Record<string, unknown> }>("/auth/me"),

  clearSession() {
    setApiAuthToken(null);
  },
};