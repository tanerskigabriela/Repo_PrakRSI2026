import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, isAbortError } from '../api/client';
import { deleteStall, getStall } from '../api/stalls';
import { StallFormModal } from '../components/StallFormModal';
import { useAuth } from '../context/AuthContext';
import type { Stall } from '../types';
import { canDeleteStall, canEditStall } from '../utils/permissions';

interface FlashMessage {
  type: 'success' | 'error';
  message: string;
}

function Stars({ rating }: { rating: number }) {
  const filled = Math.max(0, Math.min(5, Math.round(rating)));

  return (
    <span className="stars" aria-label={`Rating ${rating.toFixed(1)} dari 5`}>
      {Array.from({ length: 5 }, (_, index) => (
        <span
          key={index}
          className={index < filled ? 'star star--on' : 'star'}
          aria-hidden="true"
        >
          ★
        </span>
      ))}
    </span>
  );
}

function DetailSkeleton() {
  return (
    <div className="detail-skeleton" aria-label="Memuat detail warung">
      <div className="skeleton skeleton--badge" />
      <div className="skeleton skeleton--detail-title" />
      <div className="skeleton skeleton--line" />
      <div className="skeleton skeleton--line skeleton--short" />
      <div className="detail-skeleton__grid">
        <div className="skeleton skeleton--panel" />
        <div className="skeleton skeleton--panel" />
      </div>
    </div>
  );
}

export function StallDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const stallId = Number(id);
  const validId = Number.isInteger(stallId) && stallId > 0;

  const [stall, setStall] = useState<Stall | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [flash, setFlash] = useState<FlashMessage | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!validId) {
      setLoading(false);
      setErrorStatus(404);
      setErrorMessage('ID warung tidak valid.');
      return;
    }

    const controller = new AbortController();

    setLoading(true);
    setErrorStatus(null);
    setErrorMessage('');

    getStall(stallId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setStall(data);
      })
      .catch((requestError: unknown) => {
        if (isAbortError(requestError)) return;

        if (requestError instanceof ApiError) {
          setErrorStatus(requestError.status);
          setErrorMessage(requestError.message);
        } else {
          setErrorStatus(0);
          setErrorMessage('Gagal memuat detail warung. Coba lagi.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [stallId, validId, reloadKey]);

  useEffect(() => {
    if (!flash) return;

    const timer = window.setTimeout(() => setFlash(null), 5000);
    return () => window.clearTimeout(timer);
  }, [flash]);

  useEffect(() => {
    if (!stall) return;

    document.title = `${stall.name} — Kantin Kampus`;

    return () => {
      document.title = 'Kantin Kampus — Direktori Warung';
    };
  }, [stall]);

  const showEdit = stall ? canEditStall(user, stall) : false;
  const showDelete = canDeleteStall(user);
  const notFound = errorStatus === 404;

  const handleSaved = (saved: Stall) => {
    setStall(saved);
    setFormOpen(false);
    setFlash({
      type: 'success',
      message: `Warung "${saved.name}" berhasil diperbarui.`,
    });
  };

  const handleDelete = async () => {
    if (!stall) return;

    const confirmed = window.confirm(
      `Hapus warung "${stall.name}"? Tindakan ini tidak dapat dibatalkan.`,
    );

    if (!confirmed) return;

    setDeleting(true);
    setFlash(null);

    try {
      await deleteStall(stall.id);
      navigate('/stalls', {
        replace: true,
        state: { flash: `Warung "${stall.name}" berhasil dihapus.` },
      });
    } catch (deleteError) {
      setFlash({
        type: 'error',
        message:
          deleteError instanceof ApiError
            ? deleteError.message
            : 'Gagal menghapus warung. Coba lagi.',
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="detail-page">
      <div className="container">
        <Link to="/stalls" className="back-link">
          <span aria-hidden="true">←</span> Kembali ke daftar warung
        </Link>

        {flash && (
          <div
            className={`alert alert--${flash.type}`}
            role={flash.type === 'error' ? 'alert' : 'status'}
          >
            <span>{flash.message}</span>
            <button
              type="button"
              className="alert__close"
              onClick={() => setFlash(null)}
              aria-label="Tutup notifikasi"
            >
              ×
            </button>
          </div>
        )}

        {loading ? (
          <DetailSkeleton />
        ) : notFound ? (
          <div className="state-card state-card--empty">
            <div className="state-card__icon" aria-hidden="true">
              🧭
            </div>
            <div>
              <h2>Warung tidak ditemukan</h2>
              <p>
                {errorMessage && errorMessage !== 'Warung tidak ditemukan'
                  ? errorMessage
                  : 'Warung yang kamu cari tidak tersedia atau sudah dihapus.'}
              </p>
              <Link to="/stalls" className="btn btn--primary btn--sm">
                Kembali ke daftar
              </Link>
            </div>
          </div>
        ) : errorStatus !== null ? (
          <div className="state-card state-card--error" role="alert">
            <div className="state-card__icon" aria-hidden="true">
              !
            </div>
            <div>
              <h2>Gagal memuat detail warung</h2>
              <p>{errorMessage}</p>
            </div>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Coba lagi
            </button>
          </div>
        ) : stall ? (
          <>
            <article className="detail-hero">
              <div className="detail-hero__content">
                <div className="detail-badges">
                  <span className="category-badge">{stall.category ?? 'Lainnya'}</span>
                  {stall.isPopular && (
                    <span className="badge badge--popular">★ Warung populer</span>
                  )}
                </div>

                <h1>{stall.name}</h1>

                <p className="detail-location">
                  <span aria-hidden="true">📍</span>{' '}
                  {stall.location ?? 'Lokasi belum diisi'}
                </p>

                <p className="detail-description">
                  {stall.description ??
                    'Pemilik warung belum menambahkan deskripsi untuk warung ini.'}
                </p>

                <div className="detail-actions">
                  {showEdit && (
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => setFormOpen(true)}
                    >
                      Edit warung
                    </button>
                  )}
                  {showDelete && (
                    <button
                      type="button"
                      className="btn btn--danger-ghost"
                      onClick={handleDelete}
                      disabled={deleting}
                    >
                      {deleting ? 'Menghapus...' : 'Hapus warung'}
                    </button>
                  )}
                  <Link to="/stalls" className="btn btn--secondary">
                    Kembali ke daftar
                  </Link>
                </div>
              </div>

              <aside className="detail-rating-card">
                <span className="detail-rating-card__label">Rating rata-rata</span>
                <strong className="rating-big">{stall.avgRating.toFixed(1)}</strong>
                <Stars rating={stall.avgRating} />
                <span className="detail-rating-card__count">
                  dari {stall.reviewCount} ulasan
                </span>

                <div className="detail-rating-card__divider" />

                <span className="detail-rating-card__meta">ID Warung</span>
                <strong className="detail-rating-card__id">#{stall.id}</strong>
              </aside>
            </article>

            <div className="detail-grid">
              <section className="panel">
                <h2>Informasi warung</h2>
                <dl className="info-list">
                  <div>
                    <dt>Kategori</dt>
                    <dd>{stall.category ?? 'Belum diisi'}</dd>
                  </div>
                  <div>
                    <dt>Lokasi</dt>
                    <dd>{stall.location ?? 'Belum diisi'}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>{stall.isPopular ? 'Warung populer' : 'Warung reguler'}</dd>
                  </div>
                  <div>
                    <dt>Pemilik</dt>
                    <dd>Mitra #{stall.ownerId}</dd>
                  </div>
                  <div>
                    <dt>Jumlah ulasan</dt>
                    <dd>{stall.reviewCount} ulasan</dd>
                  </div>
                </dl>
              </section>

              <section className="panel">
                <h2>Tentang warung</h2>
                <p className="panel__text">
                  {stall.description ??
                    'Belum ada deskripsi. Pemilik warung dapat menambahkan deskripsi melalui form edit.'}
                </p>
                <div className="detail-note">
                  <span aria-hidden="true">i</span>
                  <p>
                    Data ditampilkan langsung dari REST API kantin. Rating dan jumlah
                    ulasan dihitung oleh backend dari ulasan pengguna.
                  </p>
                </div>
              </section>
            </div>
          </>
        ) : null}
      </div>

      <StallFormModal
        open={formOpen}
        mode="edit"
        stall={stall}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
