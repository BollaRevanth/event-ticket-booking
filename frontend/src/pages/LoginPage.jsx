import { Navigate, useLocation } from 'react-router-dom';
import AuthForm from '../components/AuthForm.jsx';
import AuthLayout from '../components/AuthLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const { state } = useLocation();

  if (user) return <Navigate to={state?.from || '/events'} replace />;

  return (
    <AuthLayout title="Welcome back" description="Sign in to book tickets and manage your reservations.">
      <AuthForm mode="login" onSubmit={login} initializing={loading} initialEmail={state?.email} notice={state?.notice} />
    </AuthLayout>
  );
}
