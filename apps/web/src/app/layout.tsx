import type { Metadata } from 'next';
import { Golos_Text, Literata } from 'next/font/google';
import { Providers } from '@/components/providers';
import { SiteHeader } from '@/components/site-header';
import './globals.css';

// Both have Cyrillic, so Ukrainian titles and names don't fall back to a system font.
const golos = Golos_Text({ variable: '--font-golos', subsets: ['latin', 'cyrillic'] });
const literata = Literata({ variable: '--font-literata', subsets: ['latin', 'cyrillic'], axes: ['opsz'] });

export const metadata: Metadata = {
  title: { default: 'BookSwap', template: '%s · BookSwap' },
  description: 'Swap the books you have read for the ones you want to read next.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${golos.variable} ${literata.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Providers>
          <SiteHeader />
          <main className="flex flex-1 flex-col">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
