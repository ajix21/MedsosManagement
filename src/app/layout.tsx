import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/toaster'
import { ThemeProvider } from 'next-themes'

if (typeof window === 'undefined') {
  import('@/lib/cron').then(({ initCron }) => initCron())
}

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Buzz — Social Media Manager',
  description: 'Kelola posting media sosial via Buffer API',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark" enableSystem={false}>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
