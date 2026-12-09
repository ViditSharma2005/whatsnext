import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
export const metadata: Metadata = {
    title: 'Whats Next', description: 'The next coding contest, your entire week, and a little push to get started.',
    icons: {
        icon: '/favicon.webp',
    }
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}<Analytics /></body></html>; }
