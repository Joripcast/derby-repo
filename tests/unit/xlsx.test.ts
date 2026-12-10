import { describe, expect, it } from 'vitest';
import { generateXlsxBuffer, parseXlsxBuffer, validateXlsxDryRun } from '@/lib/xlsx';

describe('Native .xlsx Generation & Dry-Run Validation', () => {
  it('passes Dry-Run and round-trips workbook data cleanly', async () => {
    const payload = {
      sheetName: 'CohortReadiness',
      columns: ['InternName', 'Division', 'Track', 'ReadinessPct'],
      rows: [
        ['Bima Nugroho', 'ITDT', 'MBKM', 100],
        ['Ayu Lestari', 'HCGA', 'GSI_REGULER', 67],
      ],
    };

    const dryRun = validateXlsxDryRun(payload);
    expect(dryRun.valid).toBe(true);
    expect(dryRun.rowCount).toBe(2);

    const buffer = await generateXlsxBuffer(payload);
    expect(buffer.byteLength).toBeGreaterThan(100);

    const parsed = await parseXlsxBuffer(buffer);
    expect(parsed.sheetName).toBe('CohortReadiness');
    expect(parsed.columns).toEqual(payload.columns);
    expect(parsed.rows).toEqual(payload.rows);
  });

  it('catches mismatched column counts during Dry-Run', () => {
    const dryRun = validateXlsxDryRun({
      sheetName: 'InvalidSheet',
      columns: ['ColA', 'ColB'],
      rows: [['OnlyOneCell']],
    });
    expect(dryRun.valid).toBe(false);
    expect(dryRun.errors[0]).toContain('Row 1');
  });
});
