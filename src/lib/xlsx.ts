import ExcelJS from 'exceljs';
import { z } from 'zod';

export const xlsxTemplateSchema = z.object({
  sheetName: z.string().min(1).max(31),
  columns: z.array(z.string().min(1)).min(1),
  rows: z.array(z.array(z.union([z.string(), z.number(), z.boolean(), z.null()]))).default([]),
});

export type XlsxTemplatePayload = z.infer<typeof xlsxTemplateSchema>;

export interface XlsxDryRunResult {
  valid: boolean;
  sheetName: string;
  columnCount: number;
  rowCount: number;
  errors: string[];
}

export function validateXlsxDryRun(input: unknown): XlsxDryRunResult {
  const parsed = xlsxTemplateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      valid: false,
      sheetName: '',
      columnCount: 0,
      rowCount: 0,
      errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }

  const errors: string[] = [];
  const expectedCols = parsed.data.columns.length;
  parsed.data.rows.forEach((row, idx) => {
    if (row.length !== expectedCols) {
      errors.push(`Row ${idx + 1}: expected ${expectedCols} cells, got ${row.length}.`);
    }
  });

  return {
    valid: errors.length === 0,
    sheetName: parsed.data.sheetName,
    columnCount: expectedCols,
    rowCount: parsed.data.rows.length,
    errors,
  };
}

export async function generateXlsxBuffer(payload: XlsxTemplatePayload): Promise<Buffer> {
  const dryRun = validateXlsxDryRun(payload);
  if (!dryRun.valid) {
    throw new Error(`XLSX_DRY_RUN_FAILED: ${dryRun.errors.join('; ')}`);
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'DERBY — PT Global Service Indonesia';
  const sheet = workbook.addWorksheet(payload.sheetName);

  sheet.addRow(payload.columns);
  for (const row of payload.rows) {
    sheet.addRow(row);
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

export async function parseXlsxBuffer(buffer: Buffer): Promise<XlsxTemplatePayload> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error('EMPTY_WORKBOOK: No worksheet found.');
  }

  const rawRows: Array<Array<string | number | boolean | null>> = [];
  sheet.eachRow((row) => {
    const vals = (row.values as Array<unknown>).slice(1).map((cell) => {
      if (cell === null || cell === undefined) return null;
      if (typeof cell === 'string' || typeof cell === 'number' || typeof cell === 'boolean') {
        return cell;
      }
      return String(cell);
    });
    rawRows.push(vals);
  });

  const [header = [], ...body] = rawRows;
  return {
    sheetName: sheet.name,
    columns: header.map((h) => String(h ?? '')),
    rows: body,
  };
}
