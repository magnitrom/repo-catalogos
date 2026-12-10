'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { cx } from '@/lib/format/class-names';
import { useSession } from '@/lib/session/SessionProvider';
import { Avatar } from '../atoms/Brand';
import { RoleBadge } from '../atoms/Chips';
import { Icon } from '../atoms/Icon';

/**
 * Menú de la cuenta. El botón ya dice quién es; el menú solo agrega lo que falta: el rol y
 * «Cerrar sesión». Cierra con Escape o al hacer clic fuera, y devuelve el foco al botón.
 */
export function UserMenu() {
  const { user, logout } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstItemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    firstItemRef.current?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;
  const [name, domain] = user.username.split('@');

  async function onLogout() {
    setBusy(true);
    await logout();
    router.replace('/login');
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Cuenta de ${user.username}`}
        onClick={() => setOpen((v) => !v)}
        className={cx(
          'focus-ring flex h-12 items-center gap-2.5 rounded-control border pr-2.5 pl-1.5 text-left transition-colors duration-150',
          open
            ? 'border-line bg-surface-2'
            : 'border-transparent hover:border-line hover:bg-surface-2',
        )}
      >
        <Avatar name={user.username} />
        <span className="hidden leading-[18px] sm:grid">
          <span className="text-sm font-[650]">{name}</span>
          {domain && <span className="text-[12.5px] text-muted">@{domain}</span>}
        </span>
        <Icon
          name="chevronDown"
          className={cx(
            'size-4 text-muted transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Cuenta"
          className="absolute top-[calc(100%+8px)] right-0 z-40 w-60 rounded-panel border border-line bg-surface p-1.5 shadow-float"
        >
          <p className="truncate px-2.5 pt-2 text-sm font-[650] sm:hidden">{user.username}</p>
          <div className="flex items-center justify-between gap-2.5 border-b border-line px-2.5 pt-2.5 pb-3 text-sm text-muted">
            <span>Rol</span>
            <RoleBadge role={user.role} />
          </div>
          <button
            ref={firstItemRef}
            type="button"
            role="menuitem"
            onClick={onLogout}
            disabled={busy}
            className="focus-ring mt-1.5 flex h-11 w-full items-center gap-2.5 rounded-control px-2.5 text-[15px] font-semibold hover:bg-surface-2 disabled:opacity-55"
          >
            <Icon name="logout" />
            {busy ? 'Cerrando sesión…' : 'Cerrar sesión'}
          </button>
        </div>
      )}
    </div>
  );
}
