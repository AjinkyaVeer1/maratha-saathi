import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  ADMIN_TOKEN_KEY,
  apiClient,
  configureUnauthorizedHandler,
} from "../api/client";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthContextValue {
  user: AdminUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function clearStoredAdminSession() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem("ms_admin_email");
  localStorage.removeItem("ms_admin_name");
  localStorage.removeItem("ms_admin_role");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    clearStoredAdminSession();
    setUser(null);
  }, []);

  useEffect(() => {
    configureUnauthorizedHandler(() => {
      setUser(null);
    });
    return () => configureUnauthorizedHandler(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await apiClient.get<{ admin?: AdminUser }>("/admin/auth/me");
      setUser(res.data.admin ?? null);
    } catch {
      clearStoredAdminSession();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await apiClient.post<{ token: string; admin?: AdminUser }>(
      "/auth/admin/login",
      { email, password }
    );
    localStorage.setItem(ADMIN_TOKEN_KEY, res.data.token);
    if (res.data.admin) {
      localStorage.setItem("ms_admin_email", res.data.admin.email);
      localStorage.setItem("ms_admin_name", res.data.admin.name);
      localStorage.setItem("ms_admin_role", res.data.admin.role);
      setUser(res.data.admin);
    } else {
      await refreshUser();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}