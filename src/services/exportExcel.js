import ExcelJS from 'exceljs';

const NAVY = 'FF0B1F4B';
const LIGHT = 'FFDBEAFE';
const BORDER = { style: 'thin', color: { argb: 'FFCBD5E1' } };
const borders = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };

const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const sheetName = (label, used) => {
  let name = label.replace(/[\[\]:*?/\\]/g, '').slice(0, 31) || 'Sheet';
  let i = 2;
  while (used.has(name)) name = `${name.slice(0, 28)}-${i++}`;
  used.add(name);
  return name;
};

// Excel runs text that starts with = + - @ as a formula. Prefix those so researcher-entered text can never execute.
const safeText = (v) => (typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

const widthFor = (f) => (f.type === 'textarea' ? 40 : f.type === 'date' ? 14 : f.type === 'number' || f.type === 'year' ? 12 : f.key === 'title' || /name|Name/.test(f.key) ? 40 : 24);

/**
 * Builds a workbook for one section: one worksheet per category, one row per record.
 * records: lean Record docs with `user` populated ({ name }).
 */
export async function buildSectionWorkbook(section, records, categoryKeys) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Research Activity Tracker';
  wb.created = new Date();

  const used = new Set();
  const categories = section.categories.filter((c) => !categoryKeys || categoryKeys.includes(c.key));

  for (const cat of categories) {
    const title = cat.key === 'default' ? section.label : cat.label;
    const ws = wb.addWorksheet(sheetName(title, used), {
      views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }],
    });

    ws.columns = [
      { header: 'م', key: '_i', width: 6 },
      { header: 'الباحث', key: '_user', width: 26 },
      { header: 'القسم', key: '_dept', width: 30 },
      { header: 'الشهر', key: '_period', width: 18 },
      ...cat.fields.map((f) => ({ header: f.label, key: f.key, width: widthFor(f) })),
    ];

    const rows = records.filter((r) => r.category === cat.key);
    rows.forEach((r, idx) => {
      const row = {
        _i: idx + 1,
        _user: safeText(r.user?.name || ''),
        _dept: safeText(r.department?.nameAr || r.department?.name || ''),
        _period: `${MONTHS_AR[r.month - 1]} ${r.year}`,
      };
      for (const f of cat.fields) {
        const v = r.data?.[f.key];
        row[f.key] = v === undefined || v === null ? '' : safeText(v);
      }
      const added = ws.addRow(row);
      cat.fields.forEach((f, i) => {
        if (f.type === 'date') added.getCell(5 + i).numFmt = 'yyyy-mm-dd';
      });
    });

    const header = ws.getRow(1);
    header.height = 32;
    header.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = borders;
    });

    ws.eachRow((row, n) => {
      if (n === 1) return;
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.alignment = { vertical: 'middle', horizontal: 'right', wrapText: true };
        cell.border = borders;
        if (n % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFF' } };
      });
    });
    ws.getColumn(1).alignment = { horizontal: 'center', vertical: 'middle' };
    ws.getRow(1).getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };

    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: ws.columns.length } };
    void LIGHT;
  }

  return wb;
}
