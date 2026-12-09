import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'WhenDown',
  description: 'Find a date that works for the whole group.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="min-h-screen">
          <header className="border-b border-border">
            <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
              <a href="/" className="font-medium text-base">WhenDown</a>
              <nav className="text-sm text-fg-muted">
                <a href="/auth/login" className="hover:text-fg">Sign in</a>
              </nav>
            </div>
          </header>
          <main className="max-w-3xl mx-auto px-4 py-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
