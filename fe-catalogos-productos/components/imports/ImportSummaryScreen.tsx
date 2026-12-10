'use client';

import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AppRoute } from '@/common/constants';
import { ImportStatus, Permission } from '@/common/enums';
import { formatUtc } from '@/common/utils';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { Skeleton } from '@/components/ui/atoms/Brand';
import { Icon } from '@/components/ui/atoms/Icon';
import { Alert } from '@/components/ui/molecules/Alert';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { ErrorState } from '@/components/ui/molecules/States';
import type { ImportProgress, ImportSummary } from '@/core/imports/domain/import-batch';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { useImportSummary } from '@/hooks/useImports';
import { useServices } from '@/lib/services/ServicesProvider';
import { useSession } from '@/lib/session/SessionProvider';
import { ImportRowsSection } from './ImportRowsSection';
import { StatusChip, formatCount } from './ImportBits';
import { SummaryOverview } from './SummaryOverview';

/** Avance de una carga en proceso. La barra es determinada: se sabe cuántas filas faltan. */
function ProcessingPanel({ progress }: { progress: ImportProgress | null }) {
  const t = useTranslations('imports.summary');
  const share =
    progress && progress.totalRows > 0 ? progress.processedRows / progress.totalRows : 0;
  return (
    <section className="animate-reveal rounded-panel border border-line bg-surface p-6">
      <h2 className="text-[17px] font-bold">{t('processingTitle')}</h2>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={progress?.totalRows ?? 0}
        aria-valuenow={progress?.processedRows ?? 0}
        aria-label={t('processingTitle')}
        className="mt-4 h-2.5 overflow-hidden rounded-full bg-line"
      >
        <span
          className="block h-full rounded-full bg-ink transition-[width] duration-700 ease-out"
          style={{ width: `${Math.max(3, share * 100)}%` }}
        />
      </div>
      <p className="mt-3 text-sm text-muted tabular-nums" aria-live="polite">
        {progress
          ? t('processingBody', {
              processed: formatCount(progress.processedRows),
              total: formatCount(progress.totalRows),
            })
          : t('processingStart')}
      </p>
    </section>
  );
}

function SummarySkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-4">
      <div className="rounded-panel border border-line bg-surface p-5">
        <Skeleton className="w-40" />
        <Skeleton className="mt-5 h-4 w-full" />
        <div className="mt-6 grid grid-cols-2 gap-6 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-48 rounded-panel" />
        <Skeleton className="h-48 rounded-panel" />
      </div>
    </div>
  );
}

const seconds = (s: ImportSummary) =>
  s.finishedAt
    ? Math.max(1, Math.round((Date.parse(s.finishedAt) - Date.parse(s.startedAt)) / 1000))
    : 0;

/** Descarga el reporte completo (JSON) que arma la API. */
function useDownloadReport(id: number) {
  const { imports } = useServices();
  const describeError = useDescribeError();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorDescription | null>(null);
  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const report = await imports.downloadImportReport(id);
      const url = URL.createObjectURL(new Blob([report.content], { type: report.mediaType }));
      const link = document.createElement('a');
      link.href = url;
      link.download = report.fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  };
  return { download, busy, error };
}

/**
 * Resumen de una carga: avance mientras se procesa, motivo si falló y, al terminar, las cifras y el
 * detalle fila por fila.
 */
export function ImportSummaryScreen() {
  const t = useTranslations('imports');
  const { can } = useSession();
  const { id: param } = useParams<{ id: string }>();
  const id = Number(param);
  const summary = useImportSummary(id);
  const report = useDownloadReport(id);
  const data = summary.data;
  const completed = data?.status === ImportStatus.Completed;

  const crumbs = [
    { label: t('title'), href: AppRoute.Imports },
    { label: t('summary.crumb', { id }) },
  ];

  if (summary.status === 'error') {
    return (
      <>
        <PageHeader title={t('summary.crumb', { id })} crumbs={crumbs} />
        <ErrorState
          error={summary.error}
          title={t('summary.loadFailed')}
          onRetry={summary.reload}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title={
          data ? (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="break-all">{data.fileName}</span>
              <StatusChip batch={data} />
            </span>
          ) : (
            t('summary.crumb', { id })
          )
        }
        lede={
          data &&
          t(completed ? 'summary.bylineDone' : 'summary.byline', {
            user: data.uploadedBy,
            date: formatUtc(data.startedAt),
            source: t(`source.${data.source}`).toLowerCase(),
            seconds: seconds(data),
          })
        }
        actions={
          <>
            {completed && (
              <Button variant="secondary" onClick={report.download} disabled={report.busy}>
                <Icon name="download" />
                {report.busy ? t('summary.downloading') : t('summary.download')}
              </Button>
            )}
            {can(Permission.ImportsCreate) && (
              <ButtonLink href={AppRoute.NewImport} variant={completed ? 'primary' : 'secondary'}>
                <Icon name="upload" />
                {t('new')}
              </ButtonLink>
            )}
          </>
        }
      />

      {report.error && (
        <div className="mb-4">
          <Alert
            tone="danger"
            title={t('summary.downloadFailed')}
            requestId={report.error.requestId}
          >
            {report.error.message}
          </Alert>
        </div>
      )}

      {!data ? (
        <SummarySkeleton />
      ) : data.status === ImportStatus.Processing ? (
        <ProcessingPanel progress={summary.progress} />
      ) : data.status === ImportStatus.Failed ? (
        <Alert tone="danger" title={t('summary.failedTitle')}>
          {data.failure}
        </Alert>
      ) : (
        <div className="animate-reveal">
          <SummaryOverview summary={data} />
          <ImportRowsSection summary={data} />
        </div>
      )}
    </>
  );
}
