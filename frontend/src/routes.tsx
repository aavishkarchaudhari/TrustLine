/**
 * Application router — maps URL paths to page components.
 *
 * Public routes:
 * - / (Landing Page with interactive demo)
 * - /login (Authentication)
 *
 * Protected routes:
 * - /dashboard (User Dashboard & Assessment History)
 * - /contacts (Trusted Contacts Registry)
 * - /assessments/new (Run New Fraud Assessment)
 * - /assessments/:id (Assessment Report & Verification Flow)
 */

import { createBrowserRouter } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import ContactsPage from "./pages/ContactsPage";
import NewAssessmentPage from "./pages/NewAssessmentPage";
import AssessmentResultPage from "./pages/AssessmentResultPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/dashboard",
        element: <DashboardPage />,
      },
      {
        path: "/contacts",
        element: <ContactsPage />,
      },
      {
        path: "/assessments/new",
        element: <NewAssessmentPage />,
      },
      {
        path: "/assessments/:id",
        element: <AssessmentResultPage />,
      },
    ],
  },
]);
