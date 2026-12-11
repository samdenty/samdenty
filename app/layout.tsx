import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { JetBrains_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import Script from 'next/script';
import App from '@/src/App';
import 'allo-font';
import './globals.css';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Sam Denty — Software Engineer',
  description:
    'Software engineer focused on runtimes, devtools and the seams between humans and machines.',
  metadataBase: new URL('https://samdenty.com'),
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'Sam Denty',
    images: [{ url: '/og.jpg', width: 2400, height: 1260, alt: 'Sam Denty — Software Engineer' }],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/og.jpg'],
  },
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={jetbrainsMono.variable} data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Apply the stored theme before first paint (mirrors src/theme.ts). */}
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark')t='dark';var r=document.documentElement;r.dataset.theme=t;r.style.colorScheme=t;}catch(e){}})();`,
          }}
        />
      </head>
      <body className="bg-canvas">
        <App />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
