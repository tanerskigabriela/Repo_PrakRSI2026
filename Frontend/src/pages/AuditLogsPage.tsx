import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getAuditLogs } from '../api/auditLogs';
import { ApiError, isAbortError } from '../api/client';
import { AuditLogDetailModal } from '../components/AuditLogDetailModal';
import { useAuth } from '../context/AuthContext';
import type {
  ApiFieldError,
  AuditLogItem,
  AuditLogMetadata,
  AuditLogPagination,
} from '../types';
import { canViewAuditLogs } from '../utils/permissions';

interface FilterFormState {
  action: string;
  targetTable: string;
  targetId: string;
  userId: string;
  from: string;
  to: string;
  pageSize: number;
}

const INITIAL_FILTERS: FilterFormState = {
  action: '',
  targetTable: '',
  targetId: '',
  userId: '',
  from: '',
  to: '',
  pageSize: 20,
};

const ACTION_SUGGESTIONS = [
  'LOGIN',
  'LOGOUT',
  'CREATE_STALL',
  'UPDATE_STALL',
  'DELETE_STALL',
  'CREATE_REVIEW',
  'DELETE_REVIEW',
  'CREATE_MENU',
  'UPDATE_MENU',
  'DELETE_MENU',
];

const TARGET_TABLES = ['USERS', 'STALLS', 'REVIEWS', 'MENU_ITEMS', 'LIKES', 'FLAGS'];

function formatDateTime(iso: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function getMetaSummary(metadata: AuditLogMetadata): { ip: string | null; result: string | null } {
  if (!metadata || typeof metadata !== 'object') return { ip: null, result: null };
  const ip = metadata.ip_address ? String(metadata.ip_address) : null;
  const result = metadata.result ? String(metadata.result) : null;
  return { ip, result };
}

function actionBadgeTone(action: string): string {
  const upper = action.toUpperCase();
  if (upper === 'LOGIN' || upper === 'LOGOUT') return 'auth';
  if (upper.startsWith('CREATE')) return 'create';
  if (upper.startsWith('UPDATE')) return 'update';
  if (upper.startsWith('DELETE')) return 'delete';
  return 'default';
}

export function AuditLogsPage() {
  const { user, status } = useAuth();
  const isAdmin = canViewAuditLogs(user);

  const [draft, setDraft] = useState<FilterFormState>(INITIAL_FILTERS);
  const [applied, setApplied] = useState<FilterFormState>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AuditLogItem[]>([]);
  const [pagination, setPagination] = useState<AuditLogPagination>({
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ApiFieldError[]>([]);

  const [selectedLogId, setSelectedLogId] = useState<number | null>(null);

  const fetchLogs = useCallback(
    (signal?: AbortSignal) => {
      if (!isAdmin) return;

      setLoading(true);
      setError(null);
      setFieldErrors([]);

      getAuditLogs(
        {
          page,
          pageSize: applied.pageSize,
          action: applied.action || undefined,
          targetTable: applied.targetTable || undefined,
          targetId: applied.targetId || undefined,
          userId: applied.userId || undefined,
          from: applied.from || undefined,
          to: applied.to || undefined,
        },
        signal,
      )
        .then((data) => {
          setItems(data.items);
          setPagination(data.pagination);
        })
        .catch((err: unknown) => {
          if (isAbortError(err)) return;
          if (err instanceof ApiError) {
            setError(err.message);
            setFieldErrors(err.errors);
          } else {
            setError('Gagal memuat data audit log.');
          }
        })
        .finally(() => {
          if (!signal?.aborted) {
            setLoading(false);
          }
        });
    },
    [isAdmin, page, applied],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchLogs(controller.signal);
    return () => controller.abort();
  }, [fetchLogs]);

  const handleApplyFilters = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setApplied({
      ...draft,
      action: draft.action.trim(),
      targetTable: draft.targetTable.trim(),
      targetId: draft.targetId.trim(),
      userId: draft.userId.trim(),
    });
  };

  const handleResetFilters = () => {
    setDraft(INITIAL_FILTERS);
    setApplied(INITIAL_FILTERS);
    setPage(1);
  };

  if (status === 'guest' || !user) {
    return (
      <section className="container audit-page">
        <div className="audit-guard-card">
          <span className="eyebrow">Akses Terbatas</span>
          <h1>Login sebagai Admin diperlukan</h1>
          <p>
            Halaman Audit Log hanya dapat diakses oleh pengguna dengan role <strong>admin</strong>.
          </p>
          <div className="audit-guard-card__actions">
            <Link to="/login" className="btn btn--primary">
              Masuk Sekarang
            </Link>
            <Link to="/stalls" className="btn btn--secondary">
              Kembali ke Daftar Warung
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="container audit-page">
        <div className="audit-guard-card">
          <span className="eyebrow">403 · Forbidden</span>
          <h1>Akses Ditolak</h1>
          <p>
            Akun kamu (<strong>{user.email}</strong> · role <code>{user.role}</code>) tidak
            memiliki izin untuk melihat Audit Log. Hanya role <strong>admin</strong> yang dapat
            mengakses halaman ini.
          </p>
          <div className="audit-guard-card__actions">
            <Link to="/stalls" className="btn btn--primary">
              Kembali ke Daftar Warung
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const totalPages = pagination.totalPages;
  const hasPrev = pagination.page > 1;
  const hasNext = pagination.page < totalPages;

  return (
    <section className="container audit-page">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Administrasi · Append-Only Trail</span>
          <h2>Audit Log Aktivitas</h2>
        </div>
        <span className="result-count">
          {pagination.total} catatan ditemukan
        </span>
      </div>

      {/* Filter Panel */}
      <form className="audit-filter-card" onSubmit={handleApplyFilters}>
        <div className="audit-filter-grid">
          <label className="audit-field">
            <span>Action</span>
            <input
              type="text"
              list="audit-action-list"
              placeholder="LOGIN, LOGOUT, CREATE_STALL..."
              maxLength={50}
              value={draft.action}
              onChange={(e) => setDraft((prev) => ({ ...prev, action: e.target.value }))}
            />
            <datalist id="audit-action-list">
              {ACTION_SUGGESTIONS.map((act) => (
                <option key={act} value={act} />
              ))}
            </datalist>
          </label>

          <label className="audit-field">
            <span>Target Table</span>
            <select
              value={draft.targetTable}
              onChange={(e) => setDraft((prev) => ({ ...prev, targetTable: e.target.value }))}
            >
              <option value="">Semua Tabel</option>
              {TARGET_TABLES.map((tbl) => (
                <option key={tbl} value={tbl}>
                  {tbl}
                </option>
              ))}
            </select>
          </label>

          <label className="audit-field">
            <span>Target ID</span>
            <input
              type="number"
              min={1}
              step={1}
              placeholder="Contoh: 1"
              value={draft.targetId}
              onChange={(e) => setDraft((prev) => ({ ...prev, targetId: e.target.value }))}
            />
          </label>

          <label className="audit-field">
            <span>User ID</span>
            <input
              type="number"
              min={1}
              step={1}
              placeholder="Contoh: 1"
              value={draft.userId}
              onChange={(e) => setDraft((prev) => ({ ...prev, userId: e.target.value }))}
            />
          </label>

          <label className="audit-field">
            <span>Dari Tanggal (from)</span>
            <input
              type="date"
              value={draft.from}
              onChange={(e) => setDraft((prev) => ({ ...prev, from: e.target.value }))}
            />
          </label>

          <label className="audit-field">
            <span>Sampai Tanggal (to)</span>
            <input
              type="date"
              value={draft.to}
              onChange={(e) => setDraft((prev) => ({ ...prev, to: e.target.value }))}
            />
          </label>

          <label className="audit-field">
            <span>Per Halaman</span>
            <select
              value={draft.pageSize}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, pageSize: Number(e.target.value) }))
              }
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </label>
        </div>

        <div className="audit-filter-actions">
          <button type="submit" className="btn btn--primary btn--sm">
            Terapkan Filter
          </button>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={handleResetFilters}
          >
            Reset Filter
          </button>
        </div>
      </form>

      {/* Error banner */}
      {error && (
        <div className="audit-alert audit-alert--error" role="alert">
          <strong>{error}</strong>
          {fieldErrors.length > 0 && (
            <ul className="audit-alert__list">
              {fieldErrors.map((fe, idx) => (
                <li key={`${fe.field}-${idx}`}>
                  <code>{fe.field}</code>: {fe.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Table */}
      <div className="audit-table-card">
        {loading ? (
          <div className="audit-state">
            <span className="spinner" aria-hidden="true" />
            <p>Memuat catatan audit log...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="audit-state">
            <p>Tidak ada catatan audit log yang cocok dengan filter saat ini.</p>
          </div>
        ) : (
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Waktu</th>
                  <th>Pengguna</th>
                  <th>Aksi</th>
                  <th>Target</th>
                  <th>IP / Status</th>
                  <th className="audit-table__actions-col">Detail</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const meta = getMetaSummary(item.metadata);
                  return (
                    <tr key={item.id}>
                      <td>
                        <code>#{item.id}</code>
                      </td>
                      <td className="audit-nowrap">{formatDateTime(item.createdAt)}</td>
                      <td>
                        <div className="audit-user-cell">
                          <strong>{item.userName}</strong>
                          <span>
                            {item.userEmail} · ID #{item.userId}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`audit-badge audit-badge--${actionBadgeTone(item.action)}`}>
                          {item.action}
                        </span>
                      </td>
                      <td className="audit-nowrap">
                        <code>{item.targetTable}</code> #{item.targetId}
                      </td>
                      <td>
                        <div className="audit-meta-cell">
                          {meta.ip && <code>{meta.ip}</code>}
                          {meta.result && (
                            <span
                              className={`audit-pill ${
                                meta.result === 'success' ? 'audit-pill--ok' : 'audit-pill--fail'
                              }`}
                            >
                              {meta.result}
                            </span>
                          )}
                          {!meta.ip && !meta.result && <span className="audit-muted">-</span>}
                        </div>
                      </td>
                      <td className="audit-table__actions-col">
                        <button
                          type="button"
                          className="btn btn--secondary btn--tiny"
                          onClick={() => setSelectedLogId(item.id)}
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="audit-pagination">
          <span className="audit-pagination__info">
            Halaman <strong>{totalPages === 0 ? 0 : pagination.page}</strong> dari{' '}
            <strong>{totalPages}</strong> · Total <strong>{pagination.total}</strong> catatan
          </span>
          <div className="audit-pagination__controls">
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={!hasPrev || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← Sebelumnya
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={!hasNext || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Berikutnya →
            </button>
          </div>
        </div>
      </div>

      {/* Modal Detail (memanggil GET /audit-logs/:id) */}
      <AuditLogDetailModal logId={selectedLogId} onClose={() => setSelectedLogId(null)} />
    </section>
  );
}
