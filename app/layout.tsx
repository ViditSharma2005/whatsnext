import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
export const metadata: Metadata = {
    title: 'Whats Next', description: 'The next coding contest, your entire week, and a little push to get started.',
    icons: {
        icon: '/favicon.webp',
    }
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}<footer aria-label="Site version" className="site-version border-t border-[#41464c] px-4 py-3 text-center text-[10px] text-[#9ca6b0]">Version 2.1</footer><Analytics /></body></html>; }
