'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BrandMark, Wordmark } from '../atoms/Brand';
import { Icon } from '../atoms/Icon';
import { Input } from '../atoms/Input';
import { UserMenu } from './UserMenu';

const PRODUCTS = '/products';

/**
 * Encabezado: buscador de productos y menú de la cuenta. En Productos el buscador filtra el
 * listado en vivo por `?q=`; desde otra sección, Enter lleva a Productos con el filtro (D-12).
 * La tecla «/» enfoca el buscador.
 */
export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const params = useSearchParams();
  const onProducts = pathname === PRODUCTS;
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const value = onProducts ? (params.get('q') ?? '') : draft;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing =
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
      if (e.key === '/' && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  function search(q: string) {
    const url = q.trim() ? `${PRODUCTS}?q=${encodeURIComponent(q)}` : PRODUCTS;
    if (onProducts) router.replace(url, { scroll: false });
    else router.push(url);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface px-4 md:px-10">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 md:h-16 md:flex-nowrap md:py-0">
        <Link
          href="/catalog"
          aria-label="Catálogo UPC, ir al catálogo"
          className="focus-ring inline-flex items-center gap-2 rounded-control md:hidden"
        >
          <BrandMark size={26} />
          <Wordmark className="text-[17px]" />
        </Link>
        <form
          role="search"
          className="relative order-last w-full md:order-none md:w-[460px]"
          onSubmit={(e) => {
            e.preventDefault();
            search(value);
          }}
        >
          <Icon name="search" className="absolute top-[11px] left-3 text-muted" />
          <Input
            ref={inputRef}
            type="search"
            aria-label="Buscar productos"
            placeholder="Buscar por descripción o UPC"
            value={value}
            onChange={(e) => (onProducts ? search(e.target.value) : setDraft(e.target.value))}
            className="h-10 bg-surface-2 pr-10 pl-10"
          />
          {!value && (
            <kbd
              aria-hidden="true"
              className="absolute top-[9px] right-2.5 hidden h-[22px] min-w-[22px] place-items-center rounded-tag border border-line-strong bg-surface px-1.5 font-sans text-xs font-semibold text-muted md:grid"
            >
              /
            </kbd>
          )}
        </form>
        <div className="ml-auto">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
