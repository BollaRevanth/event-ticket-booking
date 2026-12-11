import { CalendarDays, LayoutDashboard, Ticket } from 'lucide-react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import { AdminRoute, ProtectedRoute } from './components/RouteGuards.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

export default function App() {
  return (
    <AuthProvider>
      <Navbar />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/events" element={<PlaceholderPage title="Events" Icon={CalendarDays} description="Event listings will appear here." />} />
          <Route path="/bookings" element={<PlaceholderPage title="My Bookings" Icon={Ticket} description="Your booked tickets will appear here." />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<PlaceholderPage title="Admin Dashboard" Icon={LayoutDashboard} description="Event management will be available here." />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/events" replace />} />
      </Routes>
    </AuthProvider>
  );
}
