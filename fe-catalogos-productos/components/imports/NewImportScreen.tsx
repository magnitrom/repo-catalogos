'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { AppRoute, appPath } from '@/common/constants';
import { Button, ButtonLink } from '@/components/ui/atoms/Button';
import { Icon } from '@/components/ui/atoms/Icon';
import { Alert } from '@/components/ui/molecules/Alert';
import { PageHeader } from '@/components/ui/molecules/PageHeader';
import { useToast } from '@/components/ui/organisms/ToastProvider';
import { isMappingValid, suggestMapping } from '@/core/imports/domain/import-field';
import type { ColumnMapping } from '@/core/imports/domain/import-field';
import { checkFileMeta, readImportFile } from '@/core/imports/domain/import-file';
import type { ImportFile } from '@/core/imports/domain/import-file';
import { useDescribeError } from '@/hooks/useDescribeError';
import type { ErrorDescription } from '@/hooks/useDescribeError';
import { useServices } from '@/lib/services/ServicesProvider';
import { FileStep } from './FileStep';
import type { FileProblem } from './FileStep';
import { IMPORT_STEPS, ImportStepper } from './ImportStepper';
import type { ImportStep } from './ImportStepper';
import { MappingStep } from './MappingStep';
import { ReviewStep } from './ReviewStep';

/**
 * Nueva carga masiva en tres pasos: archivo, columnas y revisión. El archivo se lee en el
 * navegador solo para proponer el mapeo y mostrar una muestra; se sube tal cual y las reglas de
 * cada fila las aplica la API.
 */
export function NewImportScreen() {
  const t = useTranslations('imports');
  const router = useRouter();
  const notify = useToast();
  const describeError = useDescribeError();
  const { imports } = useServices();
  const headingRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<ImportStep>('file');
  const [file, setFile] = useState<ImportFile | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [problem, setProblem] = useState<FileProblem | null>(null);
  const [reading, setReading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<ErrorDescription | null>(null);

  const goTo = (next: ImportStep) => {
    setStep(next);
    setStartError(null);
    // El foco vuelve al inicio del paso para que el lector de pantalla anuncie el cambio.
    headingRef.current?.focus();
  };

  const pick = async (picked: File) => {
    setProblem(null);
    const meta = checkFileMeta(picked.name, picked.size);
    if (meta) {
      setProblem(meta);
      return;
    }
    setReading(true);
    try {
      const result = readImportFile(picked.name, picked.size, await picked.text());
      if (!result.ok) {
        setProblem(result.problem);
        return;
      }
      setFile(result.file);
      setMapping(suggestMapping(result.file.headers));
    } catch {
      setProblem('unreadable');
    } finally {
      setReading(false);
    }
  };

  const start = async () => {
    if (!file || !mapping) return;
    setStarting(true);
    setStartError(null);
    try {
      const batch = await imports.startImport(file, mapping);
      notify(t('upload.started'));
      router.push(appPath.importBatch(batch.id));
    } catch (error) {
      setStartError(describeError(error));
      setStarting(false);
    }
  };

  const index = IMPORT_STEPS.indexOf(step);
  const canContinue =
    step === 'file'
      ? Boolean(file)
      : step === 'mapping'
        ? Boolean(mapping && isMappingValid(mapping))
        : true;

  return (
    <>
      <PageHeader
        title={t('upload.title')}
        lede={t('upload.lede')}
        crumbs={[{ label: t('title'), href: AppRoute.Imports }, { label: t('upload.title') }]}
      />

      <ImportStepper current={step} onStep={goTo} />

      <div ref={headingRef} tabIndex={-1} className="outline-none">
        <div key={step} className="animate-reveal">
          {step === 'file' && (
            <FileStep
              file={file}
              problem={problem}
              reading={reading}
              onPick={pick}
              onClear={() => {
                setFile(null);
                setMapping(null);
                setProblem(null);
              }}
            />
          )}
          {step === 'mapping' && file && mapping && (
            <MappingStep file={file} mapping={mapping} onChange={setMapping} />
          )}
          {step === 'review' && file && mapping && <ReviewStep file={file} mapping={mapping} />}
        </div>
      </div>

      {startError && (
        <div className="mt-5">
          <Alert tone="danger" title={t('upload.startFailed')} requestId={startError.requestId}>
            {startError.message}
          </Alert>
        </div>
      )}

      <div className="sticky bottom-0 z-10 -mx-4 mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper/95 px-4 py-3.5 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
        <ButtonLink href={AppRoute.Imports} variant="ghost">
          {t('upload.cancel')}
        </ButtonLink>
        <div className="flex items-center gap-2.5">
          {step === 'mapping' && !canContinue && (
            <p className="hidden text-sm text-danger md:block">{t('upload.mappingBlocked')}</p>
          )}
          {index > 0 && (
            <Button
              variant="secondary"
              onClick={() => goTo(IMPORT_STEPS[index - 1] ?? 'file')}
              disabled={starting}
            >
              <Icon name="chevronLeft" />
              {t('upload.back')}
            </Button>
          )}
          {step === 'review' ? (
            <Button onClick={start} disabled={starting}>
              <Icon name="upload" />
              {starting ? t('upload.starting') : t('upload.start')}
            </Button>
          ) : (
            <Button
              onClick={() => goTo(IMPORT_STEPS[index + 1] ?? 'review')}
              disabled={!canContinue}
            >
              {t('upload.next')}
              <Icon name="chevron" />
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
