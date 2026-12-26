import { useEffect, useState } from 'react';
import { X, Download } from 'lucide-react';
import type { FileEntry } from '../types/fs';
import { formatFileKindLabel, formatFileSize, formatModifiedDate } from '../utils/fsUtils';

interface FilePreviewModalProps {
  entry: FileEntry | null;
  file: File | null;
  onClose: () => void;
}

const MAX_TEXT_PREVIEW_BYTES = 256 * 1024;

export function FilePreviewModal({ entry, file, onClose }: FilePreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textTruncated, setTextTruncated] = useState(false);

  const isTextLike = Boolean(
    entry &&
      (entry.kind === 'code' ||
        (entry.kind === 'document' &&
          entry.extension !== 'pdf' &&
          entry.extension !== 'docx' &&
          entry.extension !== 'doc' &&
          entry.extension !== 'xlsx' &&
          entry.extension !== 'xls' &&
          entry.extension !== 'pptx' &&
          entry.extension !== 'ppt')),
  );

  useEffect(() => {
    if (!entry || !file) {
      setObjectUrl(null);
      setTextContent(null);
      setTextTruncated(false);
      return;
    }

    const url = URL.createObjectURL(file);
    setObjectUrl(url);

    let cancelled = false;
    if (isTextLike) {
      const slice = file.slice(0, MAX_TEXT_PREVIEW_BYTES);
      setTextTruncated(file.size > MAX_TEXT_PREVIEW_BYTES);
      slice
        .text()
        .then((txt) => {
          if (!cancelled) setTextContent(txt);
        })
        .catch(() => {
          if (!cancelled) setTextContent('Unable to read file contents.');
        });
    } else {
      setTextContent(null);
      setTextTruncated(false);
    }

    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [entry, file, isTextLike]);

  useEffect(() => {
    if (!entry) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry, onClose]);

  if (!entry || !file) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="file-preview-title"
    >
      <div
        className="theme-surface flex max-h-[88vh] w-full max-w-[780px] flex-col overflow-hidden rounded-2xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-menu)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-3.5"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="min-w-0">
            <h2 id="file-preview-title" className="truncate text-[15px] font-semibold">
              {entry.name}
            </h2>
            <p className="mt-0.5 text-[12px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
              {formatFileKindLabel(entry.kind)} · {formatFileSize(entry.sizeBytes, entry.kind)} ·{' '}
              {formatModifiedDate(entry.modifiedAt)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {objectUrl && (
              <a
                href={objectUrl}
                download={entry.name}
                className="flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium transition-colors hover:bg-[var(--bg-sidebar-hover)]"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Save copy</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-sidebar-hover)]"
              style={{ color: 'var(--text-secondary)' }}
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          className={`fm-scroll flex min-h-[240px] flex-1 justify-center overflow-auto p-5 ${
            isTextLike ? 'items-start' : 'items-center'
          }`}
        >
          {entry.kind === 'image' && objectUrl && (
            <img
              src={objectUrl}
              alt={entry.name}
              className="max-h-[68vh] max-w-full rounded-lg object-contain shadow-md"
            />
          )}

          {entry.kind === 'video' && objectUrl && (
            <video
              src={objectUrl}
              controls
              className="max-h-[66vh] max-w-full rounded-lg bg-black"
            />
          )}

          {entry.kind === 'audio' && objectUrl && (
            <div className="w-full max-w-md text-center">
              <p className="mb-4 text-[14px] font-medium">{entry.name}</p>
              <audio src={objectUrl} controls className="w-full" />
            </div>
          )}

          {entry.extension === 'pdf' && objectUrl && (
            <iframe
              src={objectUrl}
              title={entry.name}
              className="h-[66vh] w-full rounded-lg border"
              style={{ borderColor: 'var(--border-subtle)' }}
            />
          )}

          {isTextLike && textContent !== null && (
            <div className="w-full self-stretch">
              {textTruncated && (
                <p
                  className="mb-2 text-[12px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Showing the first 256 KB of this file.
                </p>
              )}
              <pre
                className="overflow-x-auto whitespace-pre-wrap break-words rounded-xl border p-4 font-mono text-[12.5px] leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                {textContent}
              </pre>
            </div>
          )}

          {entry.kind !== 'image' &&
            entry.kind !== 'video' &&
            entry.kind !== 'audio' &&
            entry.extension !== 'pdf' &&
            !isTextLike && (
              <div className="max-w-sm text-center">
                <p className="text-[14px] font-medium">Preview unavailable for this file type</p>
                <p className="mt-1.5 text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                  Use Save copy above to open it with your desktop application.
                </p>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
