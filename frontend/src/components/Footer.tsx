import styles from './Footer.module.css';

export const Footer = (): JSX.Element => {
  return (
    <footer className={styles.footer}>
      <p>
        Built with React + Node.js Huffman compression.&nbsp;
        <span>Upload responsibly; files are not stored permanently.</span>
      </p>
    </footer>
  );
};

