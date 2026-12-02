import '@fontsource-variable/fraunces/full.css';
import '@fontsource/kalam/400.css';
import '@fontsource/kalam/700.css';
import '@fontsource/yatra-one/400.css';
import './globals.css';

export const metadata = {
  title: '13 din tere bin',
  description: 'A tiny game for two. One card a day.',
  appleWebApp: { capable: true, title: '13 din', statusBarStyle: 'default' },
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
  themeColor: '#f4ead4',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
