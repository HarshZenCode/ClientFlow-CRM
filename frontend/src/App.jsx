import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import AppLayout from './components/layout/AppLayout.jsx';
import PublicLayout from './components/public/PublicLayout.jsx';
import LandingPage from './features/landing/LandingPage.jsx';
import FeaturesPage from './features/public/FeaturesPage.jsx';
import AboutPage from './features/public/AboutPage.jsx';
import ContactPage from './features/public/ContactPage.jsx';
import PrivacyPage from './features/public/PrivacyPage.jsx';
import TermsPage from './features/public/TermsPage.jsx';
import NotFoundPage from './features/public/NotFoundPage.jsx';
import LoginPage from './features/auth/LoginPage.jsx';
import DashboardPage from './features/dashboard/DashboardPage.jsx';
import LeadsPage from './features/leads/LeadsPage.jsx';
import LeadDetailPage from './features/leads/LeadDetailPage.jsx';
import CustomersPage from './features/customers/CustomersPage.jsx';
import CustomerDetailPage from './features/customers/CustomerDetailPage.jsx';
import CompaniesPage from './features/companies/CompaniesPage.jsx';
import CompanyDetailPage from './features/companies/CompanyDetailPage.jsx';
import DealsPage from './features/deals/DealsPage.jsx';
import TasksPage from './features/tasks/TasksPage.jsx';
import ActivitiesPage from './features/activities/ActivitiesPage.jsx';
import ReportsPage from './features/reports/ReportsPage.jsx';
import TeamPage from './features/settings/TeamPage.jsx';
import SettingsPage from './features/settings/SettingsPage.jsx';
import AdminDashboardPage from './features/admin/AdminDashboardPage.jsx';
import InquiriesPage from './features/admin/InquiriesPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public website */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
      </Route>

      {/* Sign in (no public sign-up; accounts are created by an administrator) */}
      <Route path="/login" element={<LoginPage />} />

      {/* Signed-in workspace */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="leads" element={<LeadsPage />} />
          <Route path="leads/:id" element={<LeadDetailPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/:id" element={<CustomerDetailPage />} />
          <Route path="companies" element={<CompaniesPage />} />
          <Route path="companies/:id" element={<CompanyDetailPage />} />
          <Route path="deals" element={<DealsPage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="activities" element={<ActivitiesPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="team" element={<TeamPage />} />
          </Route>
          <Route element={<ProtectedRoute adminOnly />}>
            <Route path="admin" element={<AdminDashboardPage />} />
            <Route path="admin/inquiries" element={<InquiriesPage />} />
          </Route>
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
