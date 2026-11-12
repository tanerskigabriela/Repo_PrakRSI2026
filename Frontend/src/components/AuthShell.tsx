import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

interface AuthShellProps {
  kicker: string;
  title: ReactNode;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ kicker, title, subtitle, children }: AuthShellProps) {
  return (
    <div className="auth-layout">
      <aside className="auth-aside">
        <Link to="/stalls" className="brand brand--light">
          <span className="brand__mark" aria-hidden="true">
            K
          </span>
          <span className="brand__text">
            <strong>Kantin</strong>
            <span>Kampus</span>
          </span>
        </Link>

        <div className="auth-aside__content">
          <p className="eyebrow eyebrow--light">{kicker}</p>
          <h2>
            Satu tempat untuk <span>semua rasa</span> di kantin kampus.
          </h2>
          <p>
            Temukan warung, lihat detailnya, dan kelola data warung sesuai peran
            kamu. Semua terhubung langsung ke REST API kampus.
          </p>

          <ul className="auth-features">
            <li>
              <span className="auth-features__check" aria-hidden="true">
                ✓
              </span>
              <span>Daftar warung lengkap dengan rating dan ulasan.</span>
            </li>
            <li>
              <span className="auth-features__check" aria-hidden="true">
                ✓
              </span>
              <span>Admin dan pemilik warung bisa menambah serta mengubah data.</span>
            </li>
            <li>
              <span className="auth-features__check" aria-hidden="true">
                ✓
              </span>
              <span>Login aman memakai JWT yang disimpan di localStorage.</span>
            </li>
          </ul>
        </div>

        <p className="auth-aside__footer">
          Tugas 4 · Frontend React &amp; TypeScript · Fetch API
        </p>
      </aside>

      <main className="auth-main">
        <div className="auth-main__top">
          <Link to="/stalls" className="auth-back">
            <span aria-hidden="true">←</span> Lihat daftar warung
          </Link>
        </div>

        <section className="auth-card">
          <p className="eyebrow">{kicker}</p>
          <h1>{title}</h1>
          <p className="auth-card__subtitle">{subtitle}</p>
          {children}
        </section>
      </main>
    </div>
  );
}
