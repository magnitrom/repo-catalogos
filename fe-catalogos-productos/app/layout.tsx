import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { Archivo } from 'next/font/google';
import { DEFAULT_LOCALE, DISPLAY_TIME_ZONE } from '@/common/constants';
import { rootMetadata } from '@/common/i18n/metadata';
import messages from '@/common/i18n/messages/es.json';
import { LoadingOverlay } from '@/components/ui/organisms/LoadingOverlay';
import { ToastProvider } from '@/components/ui/organisms/ToastProvider';
import { ServicesProvider } from '@/lib/services/ServicesProvider';
import { SessionProvider } from '@/lib/session/SessionProvider';
import './globals.css';

// Variable con eje de ancho: los títulos usan font-stretch, el resto el ancho normal.
const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
});

export const generateMetadata = rootMetadata;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={DEFAULT_LOCALE} className={archivo.variable}>
      <body className="font-sans antialiased">
        <NextIntlClientProvider
          locale={DEFAULT_LOCALE}
          timeZone={DISPLAY_TIME_ZONE}
          messages={messages}
        >
          <ServicesProvider>
            <SessionProvider>
              <ToastProvider>{children}</ToastProvider>
            </SessionProvider>
            <LoadingOverlay />
          </ServicesProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
