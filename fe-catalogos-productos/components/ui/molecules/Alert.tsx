import type { ReactNode } from 'react';
import { cx } from '@/lib/format/class-names';
import { Icon } from '../atoms/Icon';
import type { IconName } from '../atoms/Icon';

type Tone = 'danger' | 'warn' | 'info';

const TONES: Record<Tone, { box: string; icon: string; name: IconName }> = {
  danger: {
    box: 'bg-danger-soft border-danger-line text-danger-ink',
    icon: 'text-danger',
    name: 'alert',
  },
  warn: { box: 'bg-warn-soft border-warn-line text-warn-ink', icon: 'text-warn', name: 'alert' },
  info: { box: 'bg-info-soft border-line text-ink', icon: 'text-ink', name: 'lock' },
};

interface AlertProps {
  tone: Tone;
  title?: string;
  children?: ReactNode;
  /** Código de seguimiento de la API (`requestId`), para buscarlo en el log (ADR-008). */
  requestId?: string;
}

export function Alert({ tone, title, children, requestId }: AlertProps) {
  const t = TONES[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cx(
        'flex gap-2.5 rounded-control border px-3.5 py-3 text-[14.5px] leading-[21px]',
        t.box,
      )}
    >
      <Icon name={t.name} className={cx('mt-0.5', t.icon)} />
      <div>
        {title && <strong className="block">{title}</strong>}
        {children}
        {requestId && (
          <p className="mt-1.5 text-[13px] opacity-85">
            Código de seguimiento <span className="tabular-nums">{requestId}</span>
          </p>
        )}
      </div>
    </div>
  );
}
