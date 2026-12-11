import { Navigate, useNavigate } from 'react-router-dom';
import AuthForm from '../components/AuthForm.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  if (user) return <Navigate to="/events" replace />;

  async function handleRegister(details) {
    await register(details);
    navigate('/login', {
      replace: true,
      state: { email: details.email, notice: 'Account created. Sign in to continue.' },
    });
  }

  return (
    <AuthLayout title="Create your account" description="Join Encore to book tickets and keep your bookings in one place.">
      <AuthForm mode="register" onSubmit={handleRegister} initializing={loading} />
    </AuthLayout>
  );
}
