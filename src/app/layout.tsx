import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/providers'
import { Toaster } from 'react-hot-toast'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'MutualFund Tracker - Track Your Indian Mutual Funds Portfolio',
  description: 'Track and manage your Indian mutual funds portfolio with real-time updates, profit/loss calculations, and comprehensive analytics. Build your wishlist and monitor performance.',
  keywords: 'mutual funds, india, portfolio tracker, investment, SIP, NAV, profit loss, financial planning',
  authors: [{ name: 'MutualFund Tracker' }],
  creator: 'MutualFund Tracker',
  publisher: 'MutualFund Tracker',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://mutualfundtracker.com',
    title: 'MutualFund Tracker - Track Your Indian Mutual Funds Portfolio',
    description: 'Track and manage your Indian mutual funds portfolio with real-time updates, profit/loss calculations, and comprehensive analytics.',
    siteName: 'MutualFund Tracker',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'MutualFund Tracker - Track Your Indian Mutual Funds Portfolio',
    description: 'Track and manage your Indian mutual funds portfolio with real-time updates, profit/loss calculations, and comprehensive analytics.',
    creator: '@mutualfundtracker',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#667eea" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="MutualFund Tracker" />
      </head>
      <body className={inter.className} suppressHydrationWarning={true}>
        <Providers>
          {children}
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                style: {
                  background: '#10B981',
                },
              },
              error: {
                duration: 5000,
                style: {
                  background: '#EF4444',
                },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}
