import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { AuthShell } from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';

interface LoginLocationState {
  registeredEmail?: string;
  message?: string;
}

interface LoginFieldErrors {
  email?: string;
  password?: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as LoginLocationState | null;

  const [email, setEmail] = useState(locationState?.registeredEmail ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [notice] = useState(locationState?.message ?? '');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGeneralError('');

    const nextErrors: LoginFieldErrors = {};
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      nextErrors.email = 'Email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Format email tidak valid.';
    }

    if (!password) {
      nextErrors.password = 'Password wajib diisi.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      await login({ email: cleanEmail, password });
      navigate('/stalls', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setGeneralError(error.message);

        const serverErrors: LoginFieldErrors = {};
        error.errors.forEach((fieldError) => {
          if (fieldError.field === 'email') serverErrors.email = fieldError.message;
          if (fieldError.field === 'password') serverErrors.password = fieldError.message;
        });
        setFieldErrors(serverErrors);
      } else {
        setGeneralError('Gagal masuk. Coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      kicker="Selamat datang kembali"
      title={
        <>
          Masuk ke <span>Kantin Kampus</span>
        </>
      }
      subtitle="Gunakan akun kampusmu untuk melihat dan mengelola warung kantin."
    >
      {notice && (
        <div className="alert alert--success" role="status">
          {notice}
        </div>
      )}

      {generalError && (
        <div className="alert alert--error" role="alert">
          {generalError}
        </div>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span className="field__label">Email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setFieldErrors((current) => ({ ...current, email: undefined }));
              setGeneralError('');
            }}
            placeholder="nama@kampus.ac.id"
            autoComplete="email"
            aria-invalid={Boolean(fieldErrors.email)}
            disabled={submitting}
          />
          {fieldErrors.email && <span className="field__error">{fieldErrors.email}</span>}
        </label>

        <label className="field">
          <span className="field__label">Password</span>
          <span className="field__control has-toggle">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setFieldErrors((current) => ({ ...current, password: undefined }));
                setGeneralError('');
              }}
              placeholder="Masukkan password"
              autoComplete="current-password"
              aria-invalid={Boolean(fieldErrors.password)}
              disabled={submitting}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((current) => !current)}
            >
              {showPassword ? 'Sembunyikan' : 'Lihat'}
            </button>
          </span>
          {fieldErrors.password && (
            <span className="field__error">{fieldErrors.password}</span>
          )}
        </label>

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? 'Memeriksa akun...' : 'Masuk'}
        </button>
      </form>

      <p className="auth-switch">
        Belum punya akun? <Link to="/register">Daftar sekarang</Link>
      </p>
    </AuthShell>
  );
}
