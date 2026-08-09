import type { Metadata } from 'next';
import { Manrope, Inter } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import './globals.css';

// Real Next.js has next/font for optimized, self-hosted font loading --
// this replaces the runtime Google Fonts <style>@import trick the artifacts
// used, which was only necessary because artifacts can't use next/font.
const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  weight: ['500', '600', '700', '800'],
});
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Insight AI \u2014 Your Personal AI Data Scientist',
  description: 'Upload a dataset and get automated cleaning, EDA, and AI-generated insights in minutes.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${manrope.variable} ${inter.variable}`}>
        <body className="font-sans antialiased">{children}</body>
      </html>
    </ClerkProvider>
  );
}
