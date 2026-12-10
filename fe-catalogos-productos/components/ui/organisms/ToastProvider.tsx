'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { UiTiming } from '@/common/constants';
import { Icon } from '../atoms/Icon';

const ToastContext = createContext<(message: string) => void>(() => {});

/** Aviso de éxito que se anuncia a lectores de pantalla y se cierra solo a los 4 segundos. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const notify = useCallback((message: string) => setToast({ id: Date.now(), message }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), UiTiming.ToastMs);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center md:inset-x-auto md:right-6 md:bottom-6"
      >
        {toast && (
          <span
            key={toast.id}
            className="inline-flex animate-toast items-center gap-2.5 rounded-control bg-ink px-4 py-3 text-[14.5px] font-[550] text-white shadow-float"
          >
            <Icon name="check" className="text-signal" />
            {toast.message}
          </span>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): (message: string) => void {
  return useContext(ToastContext);
}
