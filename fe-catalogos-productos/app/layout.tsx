import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Archivo } from 'next/font/google';
import { ToastProvider } from '@/components/ui/organisms/ToastProvider';
import { SessionProvider } from '@/lib/session/SessionProvider';
import './globals.css';

// Variable con eje de ancho: los títulos usan font-stretch, el resto el ancho normal.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Catálogo UPC',
  description: 'Consulta y administra los productos del catálogo.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={archivo.variable}>
      <body className="font-sans antialiased">
        <SessionProvider>
          <ToastProvider>{children}</ToastProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
