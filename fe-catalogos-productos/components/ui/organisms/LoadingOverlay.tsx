'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { UiTiming } from '@/common/constants';
import { useHoldActivity, usePendingActivity } from '@/hooks/useActivity';
import { Spinner } from '../atoms/Spinner';

type DocumentWithTransition = Document & { activeViewTransition?: ViewTransition | null };

/** `:active-view-transition` donde exista; en un navegador sin él, nunca hay transición activa. */
function matchesActiveTransition(): boolean {
  try {
    return document.documentElement.matches(':active-view-transition');
  } catch {
    return false;
  }
}

/**
 * Ejecuta `run` cuando no haya una transición entre pantallas en curso; `waited` dice si hubo que
 * esperar a una. Usa `document.activeViewTransition` y, si el navegador no lo expone, consulta
 * `:active-view-transition` en cada cuadro. Devuelve la función que cancela la espera.
 */
function afterViewTransition(run: (waited: boolean) => void): () => void {
  let cancelled = false;
  let frame = 0;
  let waited = false;
  const check = () => {
    if (cancelled) return;
    const active = (document as DocumentWithTransition).activeViewTransition;
    if (active) {
      waited = true;
      active.finished.then(check, check);
    } else if (matchesActiveTransition()) {
      waited = true;
      frame = requestAnimationFrame(check);
    } else {
      run(waited);
    }
  };
  check();
  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
  };
}

/**
 * Spinner central de toda la aplicación. Aparece mientras haya trabajo en curso (peticiones o una
 * ruta que carga) que dure más de `SpinnerDelayMs`, se queda al menos `SpinnerMinMs` para no
 * destellar y espera `SpinnerHideGraceMs` antes de irse, por si llega otra petición encadenada.
 * Es un popover manual: vive en la capa superior, así cubre también los diálogos abiertos, y
 * bloquea los clics mientras está visible para evitar envíos dobles.
 *
 * No se abre durante una transición entre pantallas: la transición se pinta por encima de la capa
 * superior, el esqueleto que entra taparía el spinner y el velo caería de golpe al terminar. La
 * transición ya señala el cambio; si al acabar sigue habiendo trabajo, se espera otra vez el
 * retardo, así lo que llega justo después no destella.
 */
export function LoadingOverlay() {
  const t = useTranslations('common');
  const busy = usePendingActivity() > 0;
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (busy === visible) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopWaiting: (() => void) | undefined;
    const show = () => {
      shownAt.current = Date.now();
      setVisible(true);
    };
    if (busy) {
      timer = setTimeout(() => {
        stopWaiting = afterViewTransition((waited) => {
          if (waited) timer = setTimeout(show, UiTiming.SpinnerDelayMs);
          else show();
        });
      }, UiTiming.SpinnerDelayMs);
    } else {
      const rest = UiTiming.SpinnerMinMs - (Date.now() - shownAt.current);
      timer = setTimeout(() => setVisible(false), Math.max(UiTiming.SpinnerHideGraceMs, rest));
    }
    return () => {
      clearTimeout(timer);
      stopWaiting?.();
    };
  }, [busy, visible]);

  useEffect(() => {
    const overlay = ref.current;
    if (!overlay || typeof overlay.showPopover !== 'function') return;
    const open = overlay.matches(':popover-open');
    if (visible && !open) overlay.showPopover();
    if (!visible && open) overlay.hidePopover();
  }, [visible]);

  return (
    <>
      <div ref={ref} popover="manual" aria-hidden="true" className="loading-overlay">
        <div className="flex animate-pop items-center gap-3 rounded-panel bg-ink py-3.5 pr-5 pl-4 text-[15px] font-[650] text-white shadow-float">
          <Spinner />
          {t('loading')}
        </div>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {visible ? t('loading') : ''}
      </p>
    </>
  );
}

/**
 * Pantalla de carga de una ruta o del marco: no pinta nada propio, solo cuenta como trabajo en
 * curso para que aparezca el spinner central.
 */
export function RouteLoading({ label }: { label?: string }) {
  const t = useTranslations('common');
  useHoldActivity();
  return <div role="status" aria-label={label ?? t('loading')} className="min-h-[50dvh]" />;
}
