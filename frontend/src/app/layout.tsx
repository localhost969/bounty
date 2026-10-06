import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Bounty AI - Automated HTTP Traffic Analysis Pipeline',
  description: 'Eliminates manual copy-pasting of HTTP requests into LLMs by capturing real-time traffic, filtering noise, and enabling side-panel contextual analysis.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="h-screen w-screen overflow-hidden bg-background text-textPrimary">
        {children}
      </body>
    </html>
  );
}
