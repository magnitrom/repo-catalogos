import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import type { LoadReportData } from '../application/load-report.port';
import { JsonLoadReport } from './json-load-report';

describe('JsonLoadReport', () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'load-report-'));
  });

  afterEach(() => rm(directory, { recursive: true, force: true }));

  it('escribe el reporte con un nombre válido en Windows (sin dos puntos)', async () => {
    const report = { generatedAt: '2026-12-09T12:00:00Z', summary: {}, rows: [] };
    const path = await new JsonLoadReport(join(directory, 'reports')).write(
      report as unknown as LoadReportData,
    );

    expect(basename(path)).toBe('load-2026-12-09T120000Z.json');
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual(report);
  });
});
