// Root layout — wraps all pages with shared HTML shell and global styles.

import '../styles/globals.css';

export const metadata = {
  title: 'Mark25 Block Studio',
  description: 'Educational robotic-arm programming platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
