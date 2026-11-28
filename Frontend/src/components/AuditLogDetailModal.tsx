import { useEffect, useState } from 'react';
import { getAuditLogById } from '../api/auditLogs';
import { ApiError, isAbortError } from '../api/client';
import type { AuditLogItem, AuditLogMetadata } from '../types';

interface AuditLogDetailModalProps {
  logId: number | null;
  onClose: () => void;
}

function getMetadataField(metadata: AuditLogMetadata, key: string): string | null {
  if (!metadata || typeof metadata !== 'object') return null;
  const value = metadata[key];
  if (value === undefined || value === null || value === '') return null;
  return String(value);
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

function formatMetadataJson(metadata: AuditLogMetadata): string {
  if (metadata === null || metadata === undefined) return 'null';
  if (typeof metadata === 'string') return metadata;
  try {
    return JSON.stringify(metadata, null, 2);
  } catch {
    return String(metadata);
  }
}

export function AuditLogDetailModal({ logId, onClose }: AuditLogDetailModalProps) {
  const [item, setItem] = useState<AuditLogItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (logId === null) {
      setItem(null);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setItem(null);

    getAuditLogById(logId, controller.signal)
      .then((detail) => {
        setItem(detail);
      })
      .catch((err: unknown) => {
        if (isAbortError(err)) return;
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Gagal memuat detail catatan audit log.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [logId]);

  useEffect(() => {
    if (logId === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [logId, onClose]);

  if (logId === null) return null;

  const ipAddress = item ? getMetadataField(item.metadata, 'ip_address') : null;
  const userAgent = item ? getMetadataField(item.metadata, 'user_agent') : null;
  const role = item ? getMetadataField(item.metadata, 'role') : null;
  const result = item ? getMetadataField(item.metadata, 'result') : null;

  return (
    <div
      className="audit-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="audit-modal">
        <div className="audit-modal__header">
          <div>
            <span className="eyebrow">Detail Audit Log</span>
            <h3 id="audit-detail-title">Catatan #{logId}</h3>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={onClose}
            aria-label="Tutup modal detail"
          >
            ✕ Tutup
          </button>
        </div>

        <div className="audit-modal__body">
          {loading && (
            <div className="audit-state">
              <span className="spinner" aria-hidden="true" />
              <p>Mengambil detail dari GET /audit-logs/{logId}...</p>
            </div>
          )}

          {!loading && error && (
            <div className="audit-alert audit-alert--error" role="alert">
              <strong>Gagal memuat detail</strong>
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && item && (
            <>
              <dl className="audit-detail-grid">
                <div className="audit-detail-item">
                  <dt>ID Catatan</dt>
                  <dd>#{item.id}</dd>
                </div>
                <div className="audit-detail-item">
                  <dt>Waktu (createdAt)</dt>
                  <dd>{formatDateTime(item.createdAt)}</dd>
                </div>
                <div className="audit-detail-item">
                  <dt>Aksi (action)</dt>
                  <dd>
                    <span className={`audit-badge audit-badge--${item.action.toLowerCase().split('_')[0]}`}>
                      {item.action}
                    </span>
                  </dd>
                </div>
                <div className="audit-detail-item">
                  <dt>Target</dt>
                  <dd>
                    <code>{item.targetTable}</code> #{item.targetId}
                  </dd>
                </div>
                <div className="audit-detail-item">
                  <dt>Pengguna</dt>
                  <dd>
                    <strong>{item.userName}</strong> (ID #{item.userId})
                  </dd>
                </div>
                <div className="audit-detail-item">
                  <dt>Email Pengguna</dt>
                  <dd>{item.userEmail}</dd>
                </div>
                <div className="audit-detail-item">
                  <dt>IP Address</dt>
                  <dd>
                    <code>{ipAddress ?? '-'}</code>
                  </dd>
                </div>
                <div className="audit-detail-item">
                  <dt>Result / Role</dt>
                  <dd>
                    {result ? (
                      <span
                        className={`audit-pill ${result === 'success' ? 'audit-pill--ok' : 'audit-pill--fail'}`}
                      >
                        {result}
                      </span>
                    ) : (
                      '-'
                    )}
                    {role ? <span className="audit-pill audit-pill--role">{role}</span> : null}
                  </dd>
                </div>
              </dl>

              <div className="audit-detail-block">
                <div className="audit-detail-block__label">User-Agent</div>
                <div className="audit-ua-box">{userAgent ?? '-'}</div>
              </div>

              <div className="audit-detail-block">
                <div className="audit-detail-block__label">Metadata (JSON)</div>
                <pre className="audit-json-pre">{formatMetadataJson(item.metadata)}</pre>
              </div>
            </>
          )}
        </div>

        <div className="audit-modal__footer">
          <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
