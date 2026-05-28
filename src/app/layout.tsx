import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NeonCron - Advanced Cron Job Manager',
  description: 'Manage and execute your background tasks with style',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background antialiased relative overflow-x-hidden">
        {/* Background gradient flares */}
        <div className="absolute top-0 -left-1/4 w-[150%] h-96 bg-gradient-to-b from-primary/20 via-background to-background blur-[100px] -z-10 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-accent/20 rounded-full blur-[120px] -z-10 pointer-events-none" />
        {children}
      </body>
    </html>
  );
}
