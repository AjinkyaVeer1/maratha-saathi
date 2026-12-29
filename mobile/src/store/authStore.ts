import { create } from "zustand";
import { authService, type AuthUser } from "../services/auth.service";
import { configureAuthTokenGetter, setApiAuthToken } from "../services/api";
import {
  deleteToken,
  getToken,
  saveToken,
} from "../utils/secureStorage"; // Match export names in your existing secureStorage.ts

function normalizeUser(raw: Record<string, unknown>): AuthUser {
  const onboardingRaw = raw.onboardingCompleted ?? raw.onboarding_completed;
  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? ""),
    mobile: String(raw.mobile ?? ""),
    plan: (raw.plan as AuthUser["plan"]) ?? "Free",
    verificationStatus:
      ((raw.verificationStatus ?? raw.verification_status) as AuthUser["verificationStatus"]) ??
      "Not Submitted",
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
    } catch {
      await deleteToken().catch(() => {});
      authService.clearSession();
      set({ token: null, user: null, hydrated: true, isLoading: false });
    }
  },

  setPendingMobile: (mobile) => set({ pendingMobile: mobile }),

  setSession: async (token, user) => {
    setApiAuthToken(token);
    await saveToken(token);
    set({ token, user: normalizeUser(user as unknown as Record<string, unknown>), error: null });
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
    } catch {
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