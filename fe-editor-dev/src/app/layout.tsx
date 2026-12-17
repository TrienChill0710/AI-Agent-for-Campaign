import type { Metadata } from 'next';
import { MIToastRegion } from '@/components/system/Toast/Toast';
import RootProvider from '@/providers/RootProvider';
import ThemeProvider from '@/providers/ThemeProvider';
import { getSession } from '@/utils/sever.util';
import '@/app/globals.css';

export const metadata: Metadata = {
  title: 'MakeIt',
  description: 'MakeIt',
};

export default async function RootLayout({ children }: { readonly children: React.ReactNode }) {
  const session = await getSession();

  return (
    <html>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject data-* attributes into <body> before React hydrates, causing a harmless mismatch warning. */}
      <body className={`antialiased`} suppressHydrationWarning>
        <ThemeProvider>
          <RootProvider session={session}>
            {children}
            <MIToastRegion />
          </RootProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
