import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { ApiError } from '../api/client';
import { createStall, updateStall } from '../api/stalls';
import type { Stall, StallInput } from '../types';

type FieldName = 'name' | 'category' | 'location' | 'description';
type FieldErrors = Partial<Record<FieldName, string>>;

interface StallFormValues {
  name: string;
  category: string;
  location: string;
  description: string;
}

interface StallFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  stall: Stall | null;
  onClose: () => void;
  onSaved: (stall: Stall, mode: 'create' | 'edit') => void;
}

const EMPTY_FORM: StallFormValues = {
  name: '',
  category: '',
  location: '',
  description: '',
};

function toFormValues(stall: Stall | null): StallFormValues {
  if (!stall) return EMPTY_FORM;

  return {
    name: stall.name,
    category: stall.category ?? '',
    location: stall.location ?? '',
    description: stall.description ?? '',
  };
}

export function StallFormModal({
  open,
  mode,
  stall,
  onClose,
  onSaved,
}: StallFormModalProps) {
  const [values, setValues] = useState<StallFormValues>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    setValues(toFormValues(stall));
    setFieldErrors({});
    setGeneralError('');
    setSubmitting(false);

    const focusTimer = window.setTimeout(() => nameInputRef.current?.focus(), 80);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, stall]);

  if (!open) return null;

  const updateField = (field: FieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setGeneralError('');
  };

  const validate = (): boolean => {
    const nextErrors: FieldErrors = {};
    const name = values.name.trim();
    const category = values.category.trim();
    const location = values.location.trim();
    const description = values.description.trim();

    if (name.length < 3) {
      nextErrors.name = 'Nama warung minimal 3 karakter.';
    } else if (name.length > 100) {
      nextErrors.name = 'Nama warung maksimal 100 karakter.';
    }

    if (category.length > 50) {
      nextErrors.category = 'Kategori maksimal 50 karakter.';
    }

    if (location.length > 100) {
      nextErrors.location = 'Lokasi maksimal 100 karakter.';
    }

    if (description.length > 1000) {
      nextErrors.description = 'Deskripsi maksimal 1000 karakter.';
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setGeneralError('');

    if (!validate()) return;

    const payload: StallInput = {
      name: values.name.trim(),
      category: values.category.trim() || null,
      location: values.location.trim() || null,
      description: values.description.trim() || null,
    };

    setSubmitting(true);

    try {
      const saved =
        mode === 'edit' && stall
          ? await updateStall(stall.id, payload)
          : await createStall(payload);

      onSaved(saved, mode);
    } catch (error) {
      if (error instanceof ApiError) {
        setGeneralError(error.message);

        const nextErrors: FieldErrors = {};
        error.errors.forEach((fieldError) => {
          if (
            fieldError.field === 'name' ||
            fieldError.field === 'category' ||
            fieldError.field === 'location' ||
            fieldError.field === 'description'
          ) {
            nextErrors[fieldError.field] = fieldError.message;
          }
        });
        setFieldErrors(nextErrors);
      } else {
        setGeneralError('Terjadi kesalahan tak terduga. Coba lagi.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stall-form-title"
      >
        <div className="modal__header">
          <div>
            <h2 id="stall-form-title">
              {mode === 'edit' ? 'Ubah warung' : 'Tambah warung baru'}
            </h2>
            <p>
              {mode === 'edit'
                ? 'Perbarui informasi warung, lalu simpan perubahan.'
                : 'Isi informasi dasar warung yang akan ditampilkan di daftar.'}
            </p>
          </div>
          <button
            type="button"
            className="modal__close"
            aria-label="Tutup form"
            onClick={onClose}
            disabled={submitting}
          >
            ×
          </button>
        </div>

        <form className="modal__form" onSubmit={handleSubmit} noValidate>
          {generalError && (
            <div className="alert alert--error" role="alert">
              {generalError}
            </div>
          )}

          <label className="field">
            <span className="field__label">
              Nama warung <span className="required">*</span>
            </span>
            <input
              ref={nameInputRef}
              type="text"
              value={values.name}
              onChange={(event) => updateField('name', event.target.value)}
              placeholder="Contoh: Warung Bu Tini"
              maxLength={100}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'stall-name-error' : undefined}
              disabled={submitting}
            />
            {fieldErrors.name ? (
              <span className="field__error" id="stall-name-error">
                {fieldErrors.name}
              </span>
            ) : (
              <span className="field__hint">Minimal 3 karakter, maksimal 100.</span>
            )}
          </label>

          <div className="field-row">
            <label className="field">
              <span className="field__label">Kategori</span>
              <input
                type="text"
                value={values.category}
                onChange={(event) => updateField('category', event.target.value)}
                placeholder="Nasi, Mie, Minuman..."
                maxLength={50}
                aria-invalid={Boolean(fieldErrors.category)}
                disabled={submitting}
              />
              {fieldErrors.category && (
                <span className="field__error">{fieldErrors.category}</span>
              )}
            </label>

            <label className="field">
              <span className="field__label">Lokasi</span>
              <input
                type="text"
                value={values.location}
                onChange={(event) => updateField('location', event.target.value)}
                placeholder="Contoh: Kantin FKIP"
                maxLength={100}
                aria-invalid={Boolean(fieldErrors.location)}
                disabled={submitting}
              />
              {fieldErrors.location && (
                <span className="field__error">{fieldErrors.location}</span>
              )}
            </label>
          </div>

          <label className="field">
            <span className="field__label">Deskripsi</span>
            <textarea
              value={values.description}
              onChange={(event) => updateField('description', event.target.value)}
              placeholder="Ceritakan menu andalan atau suasana warung..."
              rows={4}
              maxLength={1000}
              aria-invalid={Boolean(fieldErrors.description)}
              disabled={submitting}
            />
            <span className="field__hint field__hint--split">
              <span>Opsional, maksimal 1000 karakter.</span>
              <span>{values.description.length}/1000</span>
            </span>
            {fieldErrors.description && (
              <span className="field__error">{fieldErrors.description}</span>
            )}
          </label>

          <div className="modal__footer">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Batal
            </button>
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting
                ? 'Menyimpan...'
                : mode === 'edit'
                  ? 'Simpan perubahan'
                  : 'Tambah warung'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
