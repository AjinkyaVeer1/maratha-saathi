import { create } from "zustand";
import {
  configureAuthTokenGetter,
  MobileApiError,
  setApiAuthToken,
} from "../services/api";
import { authService, type AuthUser } from "../services/auth.service";
import { deleteToken, getToken, saveToken } from "../utils/secureStorage";

const VALID_PLANS = new Set<AuthUser["plan"]>(["Free", "Silver", "Gold"]);
const VALID_VERIFICATION = new Set<AuthUser["verificationStatus"]>([
  "Not Submitted",
  "Pending",
  "Verified",
]);

function normalizeUser(raw: Record<string, unknown>): AuthUser {
  const planRaw = raw.plan;
  const verificationRaw = raw.verificationStatus ?? raw.verification_status;
  const onboardingRaw = raw.onboardingCompleted ?? raw.onboarding_completed;

  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? ""),
    mobile: String(raw.mobile ?? ""),
    plan:
      typeof planRaw === "string" && VALID_PLANS.has(planRaw as AuthUser["plan"])
        ? (planRaw as AuthUser["plan"])
        : "Free",
    verificationStatus:
      typeof verificationRaw === "string" &&
      VALID_VERIFICATION.has(verificationRaw as AuthUser["verificationStatus"])
        ? (verificationRaw as AuthUser["verificationStatus"])
        : "Not Submitted",
    onboardingCompleted: onboardingRaw === true || onboardingRaw === 1,
  };
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  hydrated: boolean;
  isLoading: boolean;
  error: string | null;
  pendingMobile: string | null;
  hydrate: () => Promise<void>;
  setPendingMobile: (mobile: string | null) => void;
  setSession: (token: string, user: AuthUser) => Promise<void>;
  updateUser: (patch: Partial<AuthUser>) => void;
  refreshUser: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  hydrated: false,
  isLoading: false,
  error: null,
  pendingMobile: null,

  hydrate: async () => {
    set({ isLoading: true, error: null });
    try {
      const savedToken = await getToken();
      if (!savedToken) {
        setApiAuthToken(null);
        set({ token: null, user: null, hydrated: true, isLoading: false });
        return;
      }

      setApiAuthToken(savedToken);
      set({ token: savedToken });

      const me = await authService.me();
      const user = normalizeUser(me.user);
      set({ user, hydrated: true, isLoading: false });
    } catch (err) {
      const isAuthFailure =
        err instanceof MobileApiError &&
        (err.status === 401 || err.status === 403 || err.status === 404);

      if (isAuthFailure) {
        await deleteToken().catch(() => {});
        authService.clearSession();
        set({ token: null, user: null, hydrated: true, isLoading: false });
        return;
      }

      // Network / server-down error: keep the stored token so it survives a backend restart
      set({
        user: null,
        hydrated: true,
        isLoading: false,
        error:
          err instanceof Error
            ? err.message
            : "Could not reach server. Please check your connection.",
      });
    }
  },

  setPendingMobile: (mobile) => set({ pendingMobile: mobile }),

  setSession: async (token, user) => {
    setApiAuthToken(token);
    await saveToken(token);
    set({
      token,
      user: normalizeUser(user as unknown as Record<string, unknown>),
      error: null,
    });
  },

  updateUser: (patch) => {
    const current = get().user;
    if (!current) return;
    set({ user: { ...current, ...patch } });
  },

  refreshUser: async () => {
    if (!get().token) return null;
    try {
      const me = await authService.me();
      const user = normalizeUser(me.user);
      set({ user });
      return user;
    } catch (err) {
      if (
        err instanceof MobileApiError &&
        (err.status === 401 || err.status === 403)
      ) {
        await deleteToken().catch(() => {});
        authService.clearSession();
        set({ token: null, user: null });
      }
      return null;
    }
  },

  logout: async () => {
    await deleteToken().catch(() => {});
    authService.clearSession();
    set({ token: null, user: null, pendingMobile: null, error: null });
  },

  clearError: () => set({ error: null }),
}));

// Register token reader once so every authenticated service request attaches the JWT
configureAuthTokenGetter(() => useAuthStore.getState().token);  