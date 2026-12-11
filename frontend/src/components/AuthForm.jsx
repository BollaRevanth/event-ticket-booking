import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, LoaderCircle, ShieldCheck, UserRound } from 'lucide-react';

const nameField = { name: 'name', label: 'Full name', autoComplete: 'name', placeholder: 'Jane Smith' };
const emailField = { name: 'email', label: 'Email address', autoComplete: 'email', placeholder: 'you@example.com' };
const demoAccounts = [
  { label: 'Fill Demo User', email: 'user@example.com', password: 'DemoUser123!', Icon: UserRound },
  { label: 'Fill Demo Admin', email: 'admin@example.com', password: 'DemoAdmin123!', Icon: ShieldCheck },
];

function validate(values, registering) {
  const errors = {};
  if (registering && !values.name) errors.name = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = 'Enter a valid email address.';
  if (!values.password) {
    errors.password = 'Enter your password.';
  } else if (registering && values.password.length < 8) {
    errors.password = 'Use at least 8 characters.';
  } else if (new TextEncoder().encode(values.password).length > 72) {
    errors.password = 'Use a shorter password. The limit is 72 bytes.';
  }
  return errors;
}

function AuthField({ field, value, error, registering, showPassword, togglePassword, onChange }) {
  const { name, label, autoComplete, placeholder } = field;
  const password = name === 'password';
  const type = password ? (showPassword ? 'text' : 'password') : name === 'email' ? 'email' : 'text';
  const hint = password && registering && !error;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-semibold" htmlFor={name}>{label}</label>
      <div className="relative">
        <input
          className={'auth-input ' + (password ? 'pr-12' : '')}
          id={name}
          name={name}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? name + '-error' : hint ? 'password-hint' : undefined}
          required
        />
        {password && (
          <button
            className="focus-ring absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-md text-muted hover:text-ink"
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={togglePassword}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && <p id={name + '-error'} className="mt-1.5 text-sm text-danger">{error}</p>}
      {hint && <p id="password-hint" className="mt-1.5 text-sm text-muted">Use at least 8 characters.</p>}
    </div>
  );
}

export default function AuthForm({ mode, onSubmit, initializing, initialEmail = '', notice }) {
  const registering = mode === 'register';
  const [values, setValues] = useState({ name: '', email: initialEmail, password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const fields = [
    ...(registering ? [nameField] : []),
    emailField,
    {
      name: 'password', label: 'Password',
      autoComplete: registering ? 'new-password' : 'current-password', placeholder: 'Enter your password',
    },
  ];

  function handleChange({ target: { name, value } }) {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
    setServerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (pending || initializing) return;

    const details = {
      ...(registering && { name: values.name.trim() }),
      email: values.email.trim(),
      password: values.password,
    };
    const validation = validate(details, registering);
    setErrors(validation);
    setServerError('');
    const firstInvalidField = Object.keys(validation)[0];
    if (firstInvalidField) {
      event.currentTarget.elements.namedItem(firstInvalidField)?.focus();
      return;
    }

    setPending(true);
    try {
      await onSubmit(details);
    } catch (error) {
      setServerError(error.message);
    } finally {
      setPending(false);
    }
  }

  function fillDemo(email, password) {
    setValues((previous) => ({ ...previous, email, password }));
    setErrors({});
    setServerError('');
    setShowPassword(false);
  }

  return (
    <>
      <form className="mt-7 grid gap-4" onSubmit={handleSubmit} noValidate aria-busy={pending}>
        {notice && !serverError && <p className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900" role="status">{notice}</p>}
        {serverError && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger" role="alert">{serverError}</p>}
        <fieldset className="grid min-w-0 gap-4 disabled:opacity-70" disabled={pending}>
          {fields.map((field) => (
            <AuthField
              key={field.name}
              field={field}
              value={values[field.name]}
              error={errors[field.name]}
              registering={registering}
              showPassword={showPassword}
              togglePassword={() => setShowPassword((shown) => !shown)}
              onChange={handleChange}
            />
          ))}
        </fieldset>
        <button className="button button-primary mt-1 w-full" type="submit" disabled={pending || initializing}>
          {pending ? (
            <>
              <LoaderCircle className="animate-spin" size={17} aria-hidden="true" />
              {registering ? 'Creating account…' : 'Signing in…'}
            </>
          ) : (
            <>
              {registering ? 'Create account' : 'Sign in'}
              <ArrowRight size={17} aria-hidden="true" />
            </>
          )}
        </button>
      </form>
      {!registering && (
        <section className="mt-7 rounded-2xl border border-line bg-panel px-4 py-4 sm:px-5" aria-labelledby="demo-title">
          <h2 id="demo-title" className="text-sm font-bold">Try a demo account</h2>
          <p className="mt-1 text-[0.82rem] text-muted">Fill in a seeded account, then sign in to explore.</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {demoAccounts.map(({ label, email, password, Icon }) => (
              <button
                key={email}
                className="button button-secondary min-h-0 px-2 py-2.5 text-xs sm:text-sm"
                type="button"
                disabled={pending}
                onClick={() => fillDemo(email, password)}
              >
                <Icon size={15} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
