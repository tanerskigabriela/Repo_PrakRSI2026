import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { AuthShell } from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';

interface RegisterFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGeneralError('');

    const nextErrors: RegisterFieldErrors = {};
    const cleanName = name.trim();
    const cleanEmail = email.trim();

    if (cleanName.length < 3) {
      nextErrors.name = 'Nama minimal 3 karakter.';
    } else if (cleanName.length > 100) {
      nextErrors.name = 'Nama maksimal 100 karakter.';
    }

    if (!cleanEmail) {
      nextErrors.email = 'Email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Format email tidak valid.';
    } else if (cleanEmail.length > 150) {
      nextErrors.email = 'Email maksimal 150 karakter.';
    }

    if (password.length < 8) {
      nextErrors.password = 'Password minimal 8 karakter.';
    } else if (password.length > 72) {
      nextErrors.password = 'Password maksimal 72 karakter.';
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Konfirmasi password belum sama.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      await register({ name: cleanName, email: cleanEmail, password });
      navigate('/login', {
        replace: true,
        state: {
          registeredEmail: cleanEmail,
          message: 'Akun berhasil dibuat. Silakan masuk dengan akun barumu.',
        },
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setGeneralError(error.message);

        const serverErrors: RegisterFieldErrors = {};
        error.errors.forEach((fieldError) => {
          if (fieldError.field === 'name') serverErrors.name = fieldError.message;
          if (fieldError.field === 'email') serverErrors.email = fieldError.message;
          if (fieldError.field === 'password') serverErrors.password = fieldError.message;
        });
        setFieldErrors(serverErrors);
      } else {
        setGeneralError('Gagal mendaftar. Coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      kicker="Akun baru"
      title={
        <>
          Bergabung dengan <span>Kantin Kampus</span>
        </>
      }
      subtitle="Daftar sebagai pelanggan untuk mulai menjelajahi warung kantin."
    >
      {generalError && (
        <div className="alert alert--error" role="alert">
          {generalError}
        </div>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span className="field__label">Nama lengkap</span>
          <input
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setFieldErrors((current) => ({ ...current, name: undefined }));
              setGeneralError('');
            }}
            placeholder="Nama kamu"
            autoComplete="name"
            maxLength={100}
            aria-invalid={Boolean(fieldErrors.name)}
            disabled={submitting}
          />
          {fieldErrors.name ? (
            <span className="field__error">{fieldErrors.name}</span>
          ) : (
            <span className="field__hint">Minimal 3 karakter.</span>
          )}
        </label>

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
            maxLength={150}
            aria-invalid={Boolean(fieldErrors.email)}
            disabled={submitting}
          />
          {fieldErrors.email && <span className="field__error">{fieldErrors.email}</span>}
        </label>

        <div className="field-row">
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
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
                maxLength={72}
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

          <label className="field">
            <span className="field__label">Ulangi password</span>
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setFieldErrors((current) => ({
                  ...current,
                  confirmPassword: undefined,
                }));
                setGeneralError('');
              }}
              placeholder="Ketik ulang password"
              autoComplete="new-password"
              maxLength={72}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              disabled={submitting}
            />
            {fieldErrors.confirmPassword && (
              <span className="field__error">{fieldErrors.confirmPassword}</span>
            )}
          </label>
        </div>

        <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
          {submitting ? 'Membuat akun...' : 'Buat akun'}
        </button>
      </form>

      <p className="auth-switch">
        Sudah punya akun? <Link to="/login">Masuk di sini</Link>
      </p>

      <p className="auth-note">
        Akun baru otomatis mendapat peran <strong>pelanggan</strong>. Peran admin
        dan pemilik warung hanya dapat diberikan oleh administrator.
      </p>
    </AuthShell>
  );
}
