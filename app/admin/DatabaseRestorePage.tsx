'use client';

import { useRef, useState } from 'react';
import {
  Upload,
  FileJson,
  Database,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';

type Preview = {
  application: string;
  backupVersion: number;
  exportedAt: string;
  exportedAtIndia: string;
  totalTables: number;
  totalRecords: number;
  counts: Record<string, number>;
};

export default function DatabaseRestorePage() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const reset = () => {
    setFile(null);
    setPreview(null);
    setConfirmation('');
    setError('');
    setSuccess('');

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const validateFile = async (selectedFile: File) => {
    setFile(selectedFile);
    setPreview(null);
    setConfirmation('');
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch('/api/admin/database/validate', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Validation failed.');
      }

      setPreview(result.preview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!file || !preview || confirmation !== 'RESTORE') {
      setError('Please complete all confirmation steps.');
      return;
    }

    const confirmed = window.confirm(
      'WARNING: This will replace ALL existing database records. Are you absolutely sure?'
    );

    if (!confirmed) return;

    setRestoring(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();

      formData.append('file', file);
      formData.append('confirmation', confirmation);

      const response = await fetch('/api/admin/database/restore', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Restore failed.');
      }

      setSuccess(`Database restored successfully! ${result.totalRecords} records imported.`);

      setPreview(null);
      setFile(null);
      setConfirmation('');

      if (inputRef.current) {
        inputRef.current.value = '';
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setRestoring(false);
    }
  };

  const formatDate = (value: string) => {
    if (!value) return 'Not available';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Invalid date'
      : date.toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
        });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3">
          {/* <div className="rounded-xl bg-purple-100 p-3 text-purple-700">
            <Database size={25} />
          </div> */}

          <div>
            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Database Restore</h1>
            <p className="text-sm text-gray-500">
              Restore your UpSkills database from a backup file.
            </p>
          </div>
        </div>
      </div>

      {/* Warning */}
      <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
        <AlertTriangle className="shrink-0 text-red-600" size={22} />

        <div>
          <h3 className="font-semibold text-red-800">Full Database Replace</h3>

          <p className="mt-1 text-sm text-red-700">
            This operation deletes existing records and imports the uploaded backup. Always create
            and verify an independent backup before proceeding.
          </p>
        </div>
      </div>

      {/* Upload */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-gray-900">Upload Database Backup</h2>

        <input
          ref={inputRef}
          type="file"
          accept=".txt,.json,application/json,text/plain"
          className="hidden"
          onChange={e => {
            const selected = e.target.files?.[0];

            if (selected) {
              validateFile(selected);
            }
          }}
        />

        {!file ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-purple-300 bg-purple-50 p-10 transition hover:bg-purple-100"
          >
            <Upload size={35} className="text-purple-600" />

            <span className="font-semibold text-gray-800">Choose Backup File</span>

            <span className="text-sm text-gray-500">
              Drag and drop is not enabled. Click to browse.
            </span>

            <span className="text-xs text-gray-500">TXT / JSON · Maximum 20 MB</span>
          </button>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <FileJson size={30} className="shrink-0 text-purple-600" />

              <div className="min-w-0">
                <p className="truncate font-medium text-gray-800">{file.name}</p>

                <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
            </div>

            <button
              type="button"
              onClick={reset}
              disabled={loading || restoring}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
            >
              <X size={19} />
            </button>
          </div>
        )}

        {loading && (
          <div className="mt-4 flex items-center gap-2 text-sm text-purple-700">
            <Loader2 className="animate-spin" size={18} />
            Validating backup file...
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Success */}
      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={20} />
          {success}
        </div>
      )}

      {/* Preview */}
      {preview && (
        <div className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-green-600" />

            <h2 className="font-semibold text-gray-900">Backup Validation Successful</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="Total Tables" value={preview.totalTables} />

            <Stat label="Total Records" value={preview.totalRecords} />

            <Stat label="Backup Version" value={preview.backupVersion} />

            <Stat label="Application" value={preview.application} />
          </div>

          <div>
            <h3 className="mb-2 font-semibold text-gray-800">Backup Information</h3>

            <p className="text-sm text-gray-500">Exported: {formatDate(preview.exportedAt)}</p>

            <p className="text-sm text-gray-500">India Time: {preview.exportedAtIndia}</p>
          </div>

          <div>
            <h3 className="mb-3 font-semibold text-gray-800">Table-wise Record Summary</h3>

            <div className="max-h-80 overflow-y-auto rounded-xl border border-gray-200">
              {Object.entries(preview.counts).map(([table, count]) => (
                <div
                  key={table}
                  className="flex justify-between border-b border-gray-100 px-4 py-3 text-sm last:border-0"
                >
                  <span className="text-gray-600">{table}</span>

                  <span className="font-semibold text-gray-900">
                    {count.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Confirmation */}
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <label className="mb-2 block text-sm font-semibold text-red-800">
              Type RESTORE to confirm full database replacement
            </label>

            <input
              type="text"
              value={confirmation}
              onChange={e => setConfirmation(e.target.value.toUpperCase())}
              placeholder="Type RESTORE"
              disabled={restoring}
              className="w-full rounded-lg border border-red-200 bg-white px-4 py-3 text-sm outline-none focus:border-red-500"
            />
          </div>

          <button
            type="button"
            onClick={handleRestore}
            disabled={restoring || loading || confirmation !== 'RESTORE'}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {restoring ? (
              <>
                <Loader2 className="animate-spin" size={19} />
                Restoring Database...
              </>
            ) : (
              <>
                <RefreshCw size={19} />
                Replace & Restore Database
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-gray-50 p-4">
      <p className="text-xs text-gray-500">{label}</p>

      <p className="mt-1 text-xl font-bold break-words text-gray-900">
        {typeof value === 'number' ? value.toLocaleString('en-IN') : value}
      </p>
    </div>
  );
}
