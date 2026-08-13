import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Assignment Management System',
  description: 'School assignment and submission management',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 min-h-screen">{children}</body>
    </html>
  );
}
