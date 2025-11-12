import { useMemo } from 'react';
import { Footer } from './components/Footer';
import { UploadPanel } from './components/UploadPanel';
import styles from './App.module.css';

const DEFAULT_API_BASE_URL = 'http://localhost:4000';

const resolveApiBaseUrl = (envValue?: string): string => {
  if (envValue && envValue.trim().length > 0) {
    return envValue.trim().replace(/\/+$/, '');
  }

  return DEFAULT_API_BASE_URL;
};

function App(): JSX.Element {
  const apiBaseUrl = useMemo(() => resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL), []);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <h1>Huffman Compression Studio</h1>
          <p>Upload a document or image and download a compressed Huffman archive.</p>
        </div>
        <div className={styles.meta}>
          <span>API base: {apiBaseUrl}</span>
        </div>
      </header>

      <main className={styles.main}>
        <UploadPanel apiBaseUrl={apiBaseUrl} />
      </main>

      <Footer />
    </div>
  );
}

export default App;

