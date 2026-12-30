import { type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { BlogsProvider } from "./context/BlogsContext";
import { ContentProvider } from "./context/ContentContext";
import { CouponsProvider } from "./context/CouponsContext";
import { MembersProvider } from "./context/MembersContext";
import { NotificationsProvider } from "./context/NotificationsContext";
import { Blogs } from "./pages/Blogs";
import { ContentPages } from "./pages/ContentPages";
import { Coupons } from "./pages/Coupons";
import { Dashboard } from "./pages/Dashboard";
import { LiveActivity } from "./pages/LiveActivity";
import { LoginPage } from "./pages/LoginPage";
import { MemberDetail } from "./pages/MemberDetail";
import { Notifications } from "./pages/Notifications";
import { Payments } from "./pages/Payments";
import { Reports } from "./pages/Reports";
import { Subscriptions } from "./pages/Subscriptions";
import { Team } from "./pages/Team";
import { Users } from "./pages/Users";
import { VerificationQueue } from "./pages/VerificationQueue";

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return null;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <MembersProvider>
        <NotificationsProvider>
          <ContentProvider>
            <BlogsProvider>
              <CouponsProvider>
                <BrowserRouter>
                  <Routes>
                    <Route path="/" element={<Navigate to="/login" replace />} />
                    <Route path="/login" element={<LoginPage />} />

                    <Route
                      element={
                        <RequireAuth>
                          <Layout />
                        </RequireAuth>
                      }
                    >
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/members" element={<Users />} />
                      <Route
                        path="/members/:memberId"
                        element={<MemberDetail />}
                      />
                      <Route
                        path="/verification"
                        element={<VerificationQueue />}
                      />
                      <Route
                        path="/verification/:memberId"
                        element={<VerificationQueue />}
                      />
                      <Route path="/live-activity" element={<LiveActivity />} />
                      <Route
                        path="/subscriptions"
                        element={<Subscriptions />}
                      />
                      <Route path="/payments" element={<Payments />} />
                      <Route path="/reports" element={<Reports />} />
                      <Route path="/reports/:ticketId" element={<Reports />} />
                      <Route path="/teams" element={<Team mode="list" />} />
                      <Route path="/teams/new" element={<Team mode="new" />} />
                      <Route
                        path="/teams/:teamId"
                        element={<Team mode="detail" />}
                      />
                      
                      <Route
                        path="/notifications"
                        element={<Notifications mode="list" />}
                      />
                      <Route
                        path="/notifications/new"
                        element={<Notifications mode="new" />}
                      />
                      <Route
                        path="/notifications/:notificationId"
                        element={<Notifications mode="detail" />}
                      />
                      <Route
                        path="/content"
                        element={<ContentPages mode="list" />}
                      />
                      <Route
                        path="/content/new"
                        element={<ContentPages mode="new" />}
                      />
                      <Route
                        path="/content/:pageId"
                        element={<ContentPages mode="detail" />}
                      />
                      <Route path="/blogs" element={<Blogs mode="list" />} />
                      <Route path="/blogs/new" element={<Blogs mode="new" />} />
                      <Route
                        path="/blogs/:postId"
                        element={<Blogs mode="detail" />}
                      />
                      <Route
                        path="/coupons"
                        element={<Coupons mode="list" />}
                      />
                      <Route
                        path="/coupons/new"
                        element={<Coupons mode="new" />}
                      />
                      <Route
                        path="/coupons/:couponId"
                        element={<Coupons mode="detail" />}
                      />
                    </Route>

                    <Route path="*" element={<Navigate to="/login" replace />} />
                  </Routes>
                </BrowserRouter>
              </CouponsProvider>
            </BlogsProvider>
          </ContentProvider>
        </NotificationsProvider>
      </MembersProvider>
    </AuthProvider>
  );
}
