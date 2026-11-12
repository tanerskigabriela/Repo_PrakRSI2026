import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError, isAbortError } from '../api/client';
import { deleteStall, listStalls } from '../api/stalls';
import { StallFormModal } from '../components/StallFormModal';
import { useAuth } from '../context/AuthContext';
import type { PageMeta, Stall } from '../types';
import {
  canCreateStall,
  canDeleteStall,
  canEditStall,
} from '../utils/permissions';

const PAGE_SIZE = 6;

const CATEGORY_OPTIONS = [
  'Kwetiau',
  'Nasi',
  'Bakso',
  'Mie',
  'Minuman',
  'Western',
  'Sate',
  'Soto',
];

interface FlashMessage {
  type: 'success' | 'error';
  message: string;
}

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function StallSkeleton() {
  return (
    <article className="stall-card stall-card--skeleton" aria-hidden="true">
      <div className="skeleton skeleton--badge" />
      <div className="skeleton skeleton--title" />
      <div className="skeleton skeleton--line" />
      <div className="skeleton skeleton--line skeleton--short" />
      <div className="skeleton skeleton--line" />
      <div className="skeleton skeleton--footer" />
    </article>
  );
}

export function StallsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [stalls, setStalls] = useState<Stall[]>([]);
  const [meta, setMeta] = useState<PageMeta>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [flash, setFlash] = useState<FlashMessage | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingStall, setEditingStall] = useState<Stall | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const totalPages = Math.max(1, Math.ceil(meta.total / PAGE_SIZE));
  const hasFilters = Boolean(search || category);
  const canCreate = canCreateStall(user);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError('');

    listStalls(
      {
        search: search || undefined,
        category: category || undefined,
        page,
        limit: PAGE_SIZE,
      },
      controller.signal,
    )
      .then((response) => {
        if (controller.signal.aborted) return;

        setStalls(response.data);
        setMeta(response.meta);

        if (response.data.length === 0 && response.meta.total > 0 && page > 1) {
          setPage((current) => Math.max(1, current - 1));
        }
      })
      .catch((requestError: unknown) => {
        if (isAbortError(requestError)) return;

        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'Gagal memuat daftar warung. Coba lagi.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [search, category, page, reloadKey]);

  useEffect(() => {
    if (!flash) return;

    const timer = window.setTimeout(() => setFlash(null), 5000);
    return () => window.clearTimeout(timer);
  }, [flash]);

  useEffect(() => {
    const state = location.state as { flash?: string } | null;

    if (state?.flash) {
      setFlash({ type: 'success', message: state.flash });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  const openCreateForm = () => {
    setEditingStall(null);
    setFormOpen(true);
  };

  const openEditForm = (stall: Stall) => {
    setEditingStall(stall);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingStall(null);
  };

  const handleSaved = (saved: Stall, mode: 'create' | 'edit') => {
    closeForm();
    setFlash({
      type: 'success',
      message:
        mode === 'create'
          ? `Warung "${saved.name}" berhasil ditambahkan.`
          : `Warung "${saved.name}" berhasil diperbarui.`,
    });

    if (mode === 'create') setPage(1);
    setReloadKey((current) => current + 1);
  };

  const handleDelete = async (stall: Stall) => {
    const confirmed = window.confirm(
      `Hapus warung "${stall.name}"? Tindakan ini tidak dapat dibatalkan.`,
    );

    if (!confirmed) return;

    setDeletingId(stall.id);
    setFlash(null);

    try {
      await deleteStall(stall.id);
      setFlash({
        type: 'success',
        message: `Warung "${stall.name}" berhasil dihapus.`,
      });
      setReloadKey((current) => current + 1);
    } catch (deleteError) {
      setFlash({
        type: 'error',
        message:
          deleteError instanceof ApiError
            ? deleteError.message
            : 'Gagal menghapus warung. Coba lagi.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategory('');
    setPage(1);
  };

  const changeCategory = (value: string) => {
    setCategory(value);
    setPage(1);
  };

  const retry = () => setReloadKey((current) => current + 1);

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__content">
            <p className="eyebrow">Kantin kampus, tanpa ribet</p>
            <h1>
              Lapar? Temukan <span>warung favoritmu</span> di sini.
            </h1>
            <p className="hero__description">
              Jelajahi warung kantin kampus, lihat rating dan ulasan, lalu temukan
              tempat makan yang paling cocok untuk hari ini.
            </p>

            <div className="hero__actions">
              <a href="#daftar-warung" className="btn btn--primary">
                Jelajahi warung
              </a>
              {canCreate && (
                <button type="button" className="btn btn--secondary" onClick={openCreateForm}>
                  <span aria-hidden="true">+</span> Tambah warung
                </button>
              )}
            </div>

            <div className="hero__stats">
              <div>
                <strong>{loading ? '—' : meta.total}</strong>
                <span>warung terdaftar</span>
              </div>
              <div>
                <strong>4</strong>
                <span>peran pengguna</span>
              </div>
              <div>
                <strong>100%</strong>
                <span>Fetch API</span>
              </div>
            </div>
          </div>

          <div className="hero__art" aria-hidden="true">
            <div className="hero__ring" />
            <div className="hero__plate">🍜</div>
            <div className="hero__badge hero__badge--top">
              <span className="hero__badge-icon">★</span>
              <span>
                <strong>Rating terbaik</strong>
                <small>Dari ulasan mahasiswa</small>
              </span>
            </div>
            <div className="hero__badge hero__badge--bottom">
              <span className="hero__badge-icon">🍽️</span>
              <span>
                <strong>Banyak pilihan</strong>
                <small>Nasi, mie, bakso, minuman</small>
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="daftar-warung">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Direktori kantin</p>
              <h2>Daftar warung</h2>
            </div>
            <span className="result-count">
              {loading ? 'Memuat data...' : `${meta.total} warung ditemukan`}
            </span>
          </div>

          <div className="toolbar">
            <div className="search-field">
              <SearchIcon />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nama warung..."
                aria-label="Cari warung berdasarkan nama"
              />
              {searchInput && (
                <button
                  type="button"
                  className="search-field__clear"
                  onClick={() => {
                    setSearchInput('');
                    setSearch('');
                    setPage(1);
                  }}
                  aria-label="Hapus pencarian"
                >
                  ×
                </button>
              )}
            </div>

            <label className="filter-wrap">
              <span className="sr-only">Filter kategori</span>
              <select
                value={category}
                onChange={(event) => changeCategory(event.target.value)}
                className="filter-select"
              >
                <option value="">Semua kategori</option>
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            {hasFilters && (
              <button type="button" className="btn btn--ghost" onClick={resetFilters}>
                Reset filter
              </button>
            )}
          </div>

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

          {error ? (
            <div className="state-card state-card--error" role="alert">
              <div className="state-card__icon" aria-hidden="true">
                !
              </div>
              <div>
                <h3>Gagal memuat daftar warung</h3>
                <p>{error}</p>
              </div>
              <button type="button" className="btn btn--secondary btn--sm" onClick={retry}>
                Coba lagi
              </button>
            </div>
          ) : loading ? (
            <div className="stall-grid" aria-label="Memuat daftar warung">
              {Array.from({ length: PAGE_SIZE }, (_, index) => (
                <StallSkeleton key={index} />
              ))}
            </div>
          ) : stalls.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon" aria-hidden="true">
                🍽️
              </div>
              <h3>{hasFilters ? 'Tidak ada warung yang cocok' : 'Belum ada warung'}</h3>
              <p>
                {hasFilters
                  ? 'Coba kata kunci lain atau hapus filter yang sedang aktif.'
                  : 'Daftar warung masih kosong. Tambahkan warung pertama untuk memulai.'}
              </p>
              {hasFilters ? (
                <button type="button" className="btn btn--secondary" onClick={resetFilters}>
                  Hapus filter
                </button>
              ) : canCreate ? (
                <button type="button" className="btn btn--primary" onClick={openCreateForm}>
                  Tambah warung pertama
                </button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="stall-grid">
                {stalls.map((stall) => {
                  const showEdit = canEditStall(user, stall);
                  const showDelete = canDeleteStall(user);
                  const isDeleting = deletingId === stall.id;

                  return (
                    <article className="stall-card" key={stall.id}>
                      <Link to={`/stalls/${stall.id}`} className="stall-card__main">
                        <div className="stall-card__top">
                          <span className="category-badge">
                            {stall.category ?? 'Lainnya'}
                          </span>
                          {stall.isPopular && (
                            <span className="badge badge--popular">★ Populer</span>
                          )}
                        </div>

                        <h3>{stall.name}</h3>
                        <p className="stall-card__location">
                          <span aria-hidden="true">📍</span>{' '}
                          {stall.location ?? 'Lokasi belum diisi'}
                        </p>
                        <p className="stall-card__description">
                          {stall.description ?? 'Belum ada deskripsi untuk warung ini.'}
                        </p>

                        <div className="stall-card__meta">
                          <span className="rating">
                            ★ {stall.avgRating.toFixed(1)}
                            <small> · {stall.reviewCount} ulasan</small>
                          </span>
                          <span className="stall-card__link">Lihat detail →</span>
                        </div>
                      </Link>

                      {(showEdit || showDelete) && (
                        <div className="stall-card__actions">
                          {showEdit && (
                            <button
                              type="button"
                              className="btn btn--secondary btn--tiny"
                              onClick={() => openEditForm(stall)}
                            >
                              Edit
                            </button>
                          )}
                          {showDelete && (
                            <button
                              type="button"
                              className="btn btn--danger-ghost btn--tiny"
                              onClick={() => handleDelete(stall)}
                              disabled={isDeleting}
                            >
                              {isDeleting ? 'Menghapus...' : 'Hapus'}
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              <nav className="pagination" aria-label="Navigasi halaman">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={page <= 1 || loading}
                >
                  ← Sebelumnya
                </button>
                <span>
                  Halaman <strong>{page}</strong> dari <strong>{totalPages}</strong>
                </span>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  disabled={page >= totalPages || loading}
                >
                  Berikutnya →
                </button>
              </nav>
            </>
          )}
        </div>
      </section>

      <StallFormModal
        open={formOpen}
        mode={editingStall ? 'edit' : 'create'}
        stall={editingStall}
        onClose={closeForm}
        onSaved={handleSaved}
      />
    </>
  );
}
