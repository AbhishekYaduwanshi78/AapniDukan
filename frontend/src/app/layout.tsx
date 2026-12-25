import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '@/styles/globals.css';
import { Providers } from './providers';
import { Layout } from '@/components/layout/Layout';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: {
    default: 'AapniDukan - Har Zaroorat, Ek Dukan',
    template: '%s | AapniDukan',
  },
  description: 'India\'s trusted online shopping destination. Shop mobiles, electronics, fashion, home & kitchen, and more with great deals and fast delivery.',
  keywords: ['online shopping', 'ecommerce', 'mobiles', 'electronics', 'fashion', 'home decor', 'India'],
  authors: [{ name: 'AapniDukan' }],
  creator: 'AapniDukan',
  publisher: 'AapniDukan',
  robots: 'noindex, nofollow',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://aapnidukan.com',
    siteName: 'AapniDukan',
    title: 'AapniDukan - Har Zaroorat, Ek Dukan',
    description: 'India\'s trusted online shopping destination.',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'AapniDukan',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AapniDukan',
    description: 'India\'s trusted online shopping destination.',
    images: ['/og-image.jpg'],
  },
  verification: {
    google: 'google-site-verification-code',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} font-sans antialiased`}>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
      </head>
      <body className="bg-white text-gray-900">
        <Providers>
          <Suspense fallback={<div>Loading...</div>}><Layout>{children}</Layout></Suspense>
        </Providers>
      </body>
    </html>
  );
}