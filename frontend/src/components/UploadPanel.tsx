import { useCallback, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { CompressionSummary } from '../types/api';
import styles from './UploadPanel.module.css';

interface UploadPanelProps {
  apiBaseUrl: string;
}

interface UploadState {
  file: File | null;
  status: 'idle' | 'uploading' | 'success' | 'error';
  error?: string;
  summary?: CompressionSummary;
}

const INITIAL_STATE: UploadState = {
  file: null,
  status: 'idle',
};

export const UploadPanel = ({ apiBaseUrl }: UploadPanelProps): JSX.Element => {
  const [state, setState] = useState<UploadState>(INITIAL_STATE);
  const formRef = useRef<HTMLFormElement>(null);

  const compressionGain = useMemo(() => {
    if (!state.summary) {
      return null;
    }

    const { originalSize, compressedSize } = state.summary;

    if (originalSize === 0) {
      return '-';
    }

    const ratio = compressedSize / originalSize;

    if (ratio >= 1) {
      return 'No savings';
    }

    return `${((1 - ratio) * 100).toFixed(2)}% saved`;
  }, [state.summary]);

  const formatBytes = useCallback((value: number) => {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = value;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex += 1;
    }

    return `${size.toFixed(size >= 10 ? 0 : 2)} ${units[unitIndex]}`;
  }, []);

  const handleFileChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const [selected] = event.target.files ?? [];
    setState((prev) => ({
      ...prev,
      file: selected ?? null,
      status: 'idle',
      error: undefined,
      summary: undefined,
    }));
  }, []);

  const reset = useCallback(() => {
    setState(INITIAL_STATE);
    formRef.current?.reset();
  }, []);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();

      if (!state.file) {
        setState((prev) => ({
          ...prev,
          status: 'error',
          error: 'Please select a file to compress.',
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        status: 'uploading',
        error: undefined,
        summary: undefined,
      }));

      try {
        const formData = new FormData();
        formData.append('file', state.file);

        const response = await fetch(`${apiBaseUrl}/api/compression/compress`, {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => null);
          const errorMessage =
            payload?.error ??
            `${response.status} ${response.statusText || 'Unexpected error during upload.'}`;

          throw new Error(errorMessage);
        }

        const summary = (await response.json()) as CompressionSummary;

        setState((prev) => ({
          ...prev,
          status: 'success',
          summary,
        }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          status: 'error',
          error: error instanceof Error ? error.message : 'Failed to upload file.',
        }));
      }
    },
    [apiBaseUrl, state.file],
  );

  return (
    <section className={styles.container}>
      <form className={styles.form} ref={formRef} onSubmit={handleSubmit}>
        <label className={styles.fileInput}>
          <span>Select a file to compress</span>
          <input
            type="file"
            name="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.gif,.bmp,.tiff,.txt"
            onChange={handleFileChange}
            disabled={state.status === 'uploading'}
          />
        </label>

        {state.file && (
          <div className={styles.fileDetails}>
            <strong>{state.file.name}</strong>
            <span>{formatBytes(state.file.size)}</span>
          </div>
        )}

        <div className={styles.actions}>
          <button
            type="submit"
            className={styles.primaryButton}
            disabled={state.status === 'uploading'}
          >
            {state.status === 'uploading' ? 'Compressing…' : 'Compress file'}
          </button>

          <button type="button" className={styles.secondaryButton} onClick={reset}>
            Reset
          </button>
        </div>

        {state.status === 'error' && state.error && (
          <p className={styles.errorMessage}>{state.error}</p>
        )}
      </form>

      {state.status === 'success' && state.summary && (
        <article className={styles.summary}>
          <h2>Compression summary</h2>
          <dl>
            <div>
              <dt>Original file</dt>
              <dd>{state.summary.originalName}</dd>
            </div>
            <div>
              <dt>Original size</dt>
              <dd>{formatBytes(state.summary.originalSize)}</dd>
            </div>
            <div>
              <dt>Compressed size</dt>
              <dd>{formatBytes(state.summary.compressedSize)}</dd>
            </div>
            <div>
              <dt>Bit length</dt>
              <dd>
                {state.summary.compressedBitLength.toLocaleString()} bits (from{' '}
                {state.summary.originalBitLength.toLocaleString()})
              </dd>
            </div>
            <div>
              <dt>Compression ratio</dt>
              <dd>{state.summary.compressionRatio}</dd>
            </div>
            <div>
              <dt>Gain</dt>
              <dd>{compressionGain}</dd>
            </div>
          </dl>

          <a
            className={styles.downloadLink}
            href={`${apiBaseUrl}${state.summary.downloadUrl}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Download compressed file
          </a>
        </article>
      )}
    </section>
  );
};

