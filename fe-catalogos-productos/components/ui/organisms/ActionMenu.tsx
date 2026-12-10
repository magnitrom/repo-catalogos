'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState } from 'react';
import { cx } from '@/common/utils';
import { Button } from '../atoms/Button';
import { Icon } from '../atoms/Icon';
import { Tooltip } from '../atoms/Tooltip';
import type { IconName } from '../atoms/Icon';

export interface ActionItem {
  label: string;
  icon: IconName;
  onSelect: () => void;
  /** Acción que quita acceso o borra: texto rojo. */
  destructive?: boolean;
}

/**
 * Acciones de una fila detrás de un botón «Más acciones». Navegable con flechas, cierra con
 * Escape o al hacer clic fuera, y devuelve el foco al botón.
 */
export function ActionMenu({ name, items }: { name: string; items: ActionItem[] }) {
  const t = useTranslations('common');
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[0]?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const focusables = itemRefs.current.filter(Boolean) as HTMLButtonElement[];
    const index = focusables.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      focusables[(index + step + focusables.length) % focusables.length]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  }

  if (items.length === 0) return null;

  return (
    <div ref={rootRef} className="relative inline-block text-left" onKeyDown={onKeyDown}>
      <Tooltip label={t('actions')} align="end">
        <Button
          ref={buttonRef}
          variant="row"
          iconOnly
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-label={t('moreActions', { name })}
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name="more" />
        </Button>
      </Tooltip>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t('moreActions', { name })}
          className="absolute top-[calc(100%+4px)] right-0 z-40 w-60 origin-top-right animate-pop rounded-panel border border-line bg-surface p-1.5 shadow-float"
        >
          {items.map((item, i) => (
            <button
              key={item.label}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={cx(
                'focus-ring flex h-11 w-full items-center gap-2.5 rounded-control px-2.5 text-left text-[15px] font-semibold',
                item.destructive ? 'text-danger hover:bg-danger-soft' : 'hover:bg-surface-2',
              )}
            >
              <Icon name={item.icon} />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
