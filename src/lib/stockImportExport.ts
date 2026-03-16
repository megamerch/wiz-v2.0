import * as XLSX from 'xlsx';
import type { StockItem } from '../types';

export interface ImportResult {
  rows: Partial<StockItem>[];
  errors: string[];
  inserted: number;
  updated: number;
}

const COLUMNS = [
  { key: 'name',           label: 'Name *',              required: true  },
  { key: 'sku',            label: 'SKU',                 required: false },
  { key: 'category',      label: 'Category',            required: false },
  { key: 'brand',         label: 'Brand',               required: false },
  { key: 'colour',        label: 'Colour',              required: false },
  { key: 'size',          label: 'Size',                required: false },
  { key: 'description',   label: 'Description',         required: false },
  { key: 'quantity',      label: 'Quantity',            required: false },
  { key: 'min_quantity',  label: 'Min Quantity (Alert)',required: false },
  { key: 'unit',          label: 'Unit',                required: false },
  { key: 'unit_cost',     label: 'Unit Cost (GBP)',     required: false },
  { key: 'location',      label: 'Location',            required: false },
  { key: 'supplier',      label: 'Supplier',            required: false },
  { key: 'notes',         label: 'Notes',               required: false },
  { key: 'is_active',     label: 'Active (TRUE/FALSE)', required: false },
];

const VALID_CATEGORIES = [
  'general', 'garments', 'inks', 'threads', 'transfer-media',
  'packaging', 'labels', 'equipment', 'consumables', 'promotional',
];

const VALID_UNITS = ['pcs', 'rolls', 'boxes', 'kg', 'litres', 'metres', 'sheets', 'sets', 'pairs'];

function buildCsvContent(rows: string[][]): string {
  return rows
    .map((row) =>
      row.map((cell) => {
        const str = String(cell ?? '');
        return str.includes(',') || str.includes('"') || str.includes('\n')
          ? `"${str.replace(/"/g, '""')}"`
          : str;
      }).join(',')
    )
    .join('\r\n');
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportStockTemplate() {
  const header = COLUMNS.map((c) => c.label);
  const example = [
    'White T-Shirt Large', 'SKU-001', 'garments', 'Gildan', 'White', 'L',
    'Gildan 64000 White L', '50', '10', 'pcs', '3.50', 'Shelf A1', 'Gildan UK',
    'Re-order from supplier', 'TRUE',
  ];
  const csv = buildCsvContent([header, example]);
  triggerDownload(csv, 'stock_template.csv', 'text/csv;charset=utf-8;');
}

export function exportStockData(items: StockItem[]) {
  const header = COLUMNS.map((c) => c.label);
  const rows = items.map((item) =>
    COLUMNS.map((col) => {
      const val = item[col.key as keyof StockItem];
      if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
      return val ?? '';
    })
  );
  const csv = buildCsvContent([header, ...rows]);
  triggerDownload(csv, `stock_export_${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
}

function normaliseHeader(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\s*\*$/, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const HEADER_MAP: Record<string, keyof StockItem> = {
  name: 'name',
  sku: 'sku',
  category: 'category',
  brand: 'brand',
  manufacturer: 'brand',
  colour: 'colour',
  color: 'colour',
  colour_color: 'colour',
  size: 'size',
  variant: 'size',
  description: 'description',
  quantity: 'quantity',
  qty: 'quantity',
  min_quantity: 'min_quantity',
  min_qty: 'min_quantity',
  min_quantity_alert: 'min_quantity',
  unit: 'unit',
  unit_cost_gbp: 'unit_cost',
  unit_cost: 'unit_cost',
  cost: 'unit_cost',
  price: 'unit_cost',
  location: 'location',
  supplier: 'supplier',
  notes: 'notes',
  active_true_false: 'is_active',
  active: 'is_active',
  is_active: 'is_active',
  status: 'is_active',
};

function parseRow(
  rawRow: Record<string, unknown>,
  colMap: Record<string, keyof StockItem>,
  rowIndex: number
): { row: Partial<StockItem> | null; error: string | null } {
  const mapped: Partial<StockItem> = {};

  for (const [rawKey, fieldKey] of Object.entries(colMap)) {
    const rawVal = rawRow[rawKey];
    if (rawVal === undefined || rawVal === null || rawVal === '') continue;

    const str = String(rawVal).trim();

    switch (fieldKey) {
      case 'quantity':
      case 'min_quantity': {
        const n = parseInt(str, 10);
        if (isNaN(n)) { break; }
        (mapped as Record<string, unknown>)[fieldKey] = Math.max(0, n);
        break;
      }
      case 'unit_cost': {
        const f = parseFloat(str.replace(/[£$,]/g, ''));
        if (!isNaN(f)) mapped.unit_cost = Math.max(0, f);
        break;
      }
      case 'is_active':
        mapped.is_active = !['false', '0', 'no', 'inactive'].includes(str.toLowerCase());
        break;
      case 'category': {
        const lc = str.toLowerCase();
        mapped.category = VALID_CATEGORIES.includes(lc) ? lc : 'general';
        break;
      }
      case 'unit': {
        const lc = str.toLowerCase();
        mapped.unit = VALID_UNITS.includes(lc) ? lc : 'pcs';
        break;
      }
      default:
        (mapped as Record<string, unknown>)[fieldKey] = str;
    }
  }

  if (!mapped.name || mapped.name.trim() === '') {
    return { row: null, error: `Row ${rowIndex + 2}: missing required field "Name"` };
  }

  if (mapped.quantity === undefined) mapped.quantity = 0;
  if (mapped.min_quantity === undefined) mapped.min_quantity = 0;
  if (mapped.unit_cost === undefined) mapped.unit_cost = 0;
  if (mapped.is_active === undefined) mapped.is_active = true;
  if (!mapped.category) mapped.category = 'general';
  if (!mapped.unit) mapped.unit = 'pcs';
  if (!mapped.sku) mapped.sku = '';
  if (!mapped.brand) mapped.brand = '';
  if (!mapped.colour) mapped.colour = '';
  if (!mapped.size) mapped.size = '';
  if (!mapped.description) mapped.description = '';
  if (!mapped.location) mapped.location = '';
  if (!mapped.supplier) mapped.supplier = '';
  if (!mapped.notes) mapped.notes = '';

  return { row: mapped, error: null };
}

export async function parseStockImport(file: File): Promise<ImportResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw: Record<string, unknown>[] = XLSX.utils.sheet_to_json(ws, { defval: '' });

        if (raw.length === 0) {
          resolve({ rows: [], errors: ['File is empty or has no data rows.'], inserted: 0, updated: 0 });
          return;
        }

        const sampleKeys = Object.keys(raw[0]);
        const colMap: Record<string, keyof StockItem> = {};
        const unmapped: string[] = [];

        for (const rawKey of sampleKeys) {
          const norm = normaliseHeader(rawKey);
          if (HEADER_MAP[norm]) {
            colMap[rawKey] = HEADER_MAP[norm];
          } else {
            unmapped.push(rawKey);
          }
        }

        if (!Object.values(colMap).includes('name')) {
          resolve({
            rows: [],
            errors: [`Could not find a "Name" column. Found columns: ${sampleKeys.join(', ')}`],
            inserted: 0,
            updated: 0,
          });
          return;
        }

        const rows: Partial<StockItem>[] = [];
        const errors: string[] = [];

        if (unmapped.length > 0) {
          errors.push(`Ignored unrecognised columns: ${unmapped.join(', ')}`);
        }

        raw.forEach((rawRow, i) => {
          const { row, error } = parseRow(rawRow, colMap, i);
          if (error) errors.push(error);
          else if (row) rows.push(row);
        });

        resolve({ rows, errors, inserted: 0, updated: 0 });
      } catch (err) {
        resolve({ rows: [], errors: [`Failed to parse file: ${String(err)}`], inserted: 0, updated: 0 });
      }
    };
    reader.readAsArrayBuffer(file);
  });
}
