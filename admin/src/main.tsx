import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles/admin.css";
import "./styles/members.css";
import "./styles/login.css";
import "./styles/live-activity.css";
import "./styles/reports.css";
import "./styles/verification.css";
import "./styles/subscriptions.css";
import "./styles/payments.css";
import "./styles/team.css";
import "./styles/notifications.css";
import "./styles/content-pages.css";
import "./styles/blogs.css";
import "./styles/coupons.css";
import "./styles/MemberDetail.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);