import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import RegisterSW from './register-sw';
export const metadata: Metadata = { title: 'PantryPal | Smart Grocery Manager', description: 'Shared pantry and grocery list manager', manifest: '/manifest.webmanifest' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><RegisterSW /><header className="bg-emerald-900 text-white px-5 py-4">
    <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
      <Link href="/" className="font-bold text-xl">🥬 PantryPal</Link>
      <nav className="flex gap-4 text-sm"><Link href="/">Dashboard</Link><Link href="/list">Grocery list</Link><Link href="/pantry">Pantry</Link><Link href="/recipes">Recipes</Link></nav>
    </div></header><main className="max-w-6xl mx-auto p-4 md:p-6">{children}</main>
    <footer className="text-center text-xs text-gray-500 py-8">Smart Grocery List & Inventory Manager · Portfolio demo</footer>
  </body></html>;
}
