import { Navigate, Route, Routes } from 'react-router-dom';
import { Guard, LoginPage, OverviewPage, RegistrationsPage, BadgesPage, ReportsPage } from './pages/admin';
import { EnrollPage } from './pages/enroll';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<EnrollPage />} />
      <Route path="/register" element={<EnrollPage />} />
      <Route path="/admin/login" element={<LoginPage />} />
      <Route path="/admin" element={<Guard title="Overview">{(admin) => <OverviewPage role={admin.role} />}</Guard>} />
      <Route path="/admin/registrations" element={<Guard title="Registrations">{() => <RegistrationsPage />}</Guard>} />
      <Route path="/admin/badges" element={<Guard title="Badge management">{() => <BadgesPage />}</Guard>} />
      <Route path="/admin/reports" element={<Guard title="Reports">{() => <ReportsPage />}</Guard>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
