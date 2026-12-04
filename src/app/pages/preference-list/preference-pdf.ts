import type { jsPDF } from 'jspdf';

import { CollegeListRequest } from '../../core/college-api.models';
import { PreferenceRow } from './preference-list.model';

/* A4 portrait, millimetres. */
const PAGE_MARGIN = 16;
const FOOTER_Y = 285;
const CELL_PAD = 3;
const BODY_FONT_SIZE = 9;
const SUB_FONT_SIZE = 7;
/** Extra bottom padding in College / Your Marks cells for the tag or margin line drawn under the text. */
const SUB_LINE_SPACE = 5;

const COL = { pref: 0, code: 1, college: 2, cutoff: 3, marks: 4 } as const;

interface Palette {
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderSubtle: string;
  surfaceMuted: string;
  success: string;
}

/**
 * Builds the preference list PDF and downloads it. jsPDF is imported on demand so it
 * stays out of the initial bundle.
 */
export async function downloadPreferencePdf(criteria: CollegeListRequest, rows: PreferenceRow[]): Promise<void> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const colors = readPalette();
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - PAGE_MARGIN * 2;

  let y = drawHeader(doc, criteria, colors, pageWidth);
  y = drawDetails(doc, criteria, colors, y, contentWidth);

  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(colors.textSecondary);
  const summary =
    `${rows.length} ${rows.length === 1 ? 'college' : 'colleges'} you qualify for, ordered from highest cutoff ` +
    'to lowest. Enter them in this order in your CAP option form.';
  const summaryLines = doc.splitTextToSize(summary, contentWidth);
  doc.text(summaryLines, PAGE_MARGIN, y + 9);
  y += 9 + summaryLines.length * 4 + 2;

  autoTable(doc, {
    startY: y,
    margin: { top: PAGE_MARGIN, bottom: 20, left: PAGE_MARGIN, right: PAGE_MARGIN },
    head: [['Pref', 'Choice Code', 'College', 'Cutoff', 'Your Marks']],
    body: rows.map(row => [
      String(row.prefNo),
      row.choiceCode,
      row.collegeName,
      `${row.cutoff.toFixed(2)}%`,
      `${criteria.perc.toFixed(2)}%`
    ]),
    theme: 'plain',
    // Keep each college on one page; a split row would also lose its tag/margin line below.
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize: BODY_FONT_SIZE,
      textColor: colors.text,
      cellPadding: CELL_PAD,
      valign: 'top',
      lineColor: colors.borderSubtle,
      lineWidth: { bottom: 0.2 }
    },
    headStyles: {
      fillColor: colors.surfaceMuted,
      textColor: colors.textSecondary,
      fontSize: 7.5,
      fontStyle: 'bold',
      valign: 'middle',
      lineWidth: 0
    },
    columnStyles: {
      [COL.pref]: { cellWidth: 13, halign: 'center', fontStyle: 'bold' },
      [COL.code]: { cellWidth: 25 },
      [COL.college]: { cellWidth: 'auto' },
      [COL.cutoff]: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
      [COL.marks]: { cellWidth: 26, halign: 'right', fontStyle: 'bold', textColor: colors.success }
    },
    didParseCell: data => {
      if (data.section === 'head') {
        data.cell.text = data.cell.text.map(text => text.toUpperCase());
        if (data.column.index === COL.pref) data.cell.styles.halign = 'center';
        if (data.column.index === COL.cutoff || data.column.index === COL.marks) data.cell.styles.halign = 'right';
      } else if (data.column.index === COL.college || data.column.index === COL.marks) {
        data.cell.styles.cellPadding = { top: CELL_PAD, right: CELL_PAD, bottom: CELL_PAD + SUB_LINE_SPACE, left: CELL_PAD };
      }
    },
    // Second, smaller line under the main text: the status and quota tags and the margin above the cutoff.
    didDrawCell: data => {
      if (data.section !== 'body') return;
      const row = rows[data.row.index];
      if (!row) return;
      const { cell } = data;
      const lineHeight = (BODY_FONT_SIZE / doc.internal.scaleFactor) * doc.getLineHeightFactor();
      const subY = cell.y + CELL_PAD + cell.text.length * lineHeight + 3;

      if (data.column.index === COL.college) {
        const statusWidth = drawTag(doc, row.statusLabel, cell.x + CELL_PAD, subY, colors);
        drawTag(doc, row.quotaLabel, cell.x + CELL_PAD + statusWidth + 1.5, subY, colors);
      } else if (data.column.index === COL.marks) {
        doc.setFont('helvetica', 'normal').setFontSize(SUB_FONT_SIZE).setTextColor(colors.success);
        doc.text(`+${row.margin.toFixed(2)} above cutoff`, cell.x + cell.width - CELL_PAD, subY, { align: 'right' });
      }
    }
  });

  drawFooters(doc, colors, pageWidth);
  doc.save(fileName(criteria));
}

/** Brand line, title and course/place subtitle. Returns the y below the divider. */
function drawHeader(doc: jsPDF, criteria: CollegeListRequest, colors: Palette, pageWidth: number): number {
  const right = pageWidth - PAGE_MARGIN;
  const generatedOn = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  doc.setFont('helvetica', 'bold').setFontSize(13).setTextColor(colors.text);
  doc.text('CutoffIQ', PAGE_MARGIN, 20);
  doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(colors.textMuted);
  doc.text(`Generated on ${generatedOn}`, right, 20, { align: 'right' });

  doc.setFont('helvetica', 'bold').setFontSize(19).setTextColor(colors.text);
  doc.text('CAP Preference List', PAGE_MARGIN, 33);
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(colors.textMuted);
  doc.text(`${criteria.courseName} · ${criteria.place}`, PAGE_MARGIN, 40);

  doc.setDrawColor(colors.border).setLineWidth(0.3);
  doc.line(PAGE_MARGIN, 45, right, 45);
  return 45;
}

/** "Student details" section: a shaded box with the submitted form values in a 4-column grid. */
function drawDetails(doc: jsPDF, criteria: CollegeListRequest, colors: Palette, top: number, width: number): number {
  const rows: { label: string; value: string; span?: number }[][] = [
    [
      { label: '12th Std Percentage', value: `${criteria.perc.toFixed(2)}%` },
      { label: 'Course', value: criteria.courseName },
      { label: 'Place', value: criteria.place },
      { label: 'Category', value: criteria.normalizedCategory }
    ],
    [
      { label: 'Gender', value: criteria.gender },
      { label: 'Quota', value: criteria.quota },
      { label: 'College Status', value: criteria.status, span: 2 }
    ]
  ];

  const pad = 5;
  const colWidth = (width - pad * 2) / 4;
  const valueLineHeight = 4.4;
  let y = top + 9;

  doc.setFont('helvetica', 'bold').setFontSize(7.5).setTextColor(colors.textMuted);
  doc.text('STUDENT DETAILS', PAGE_MARGIN, y, { charSpace: 0.3 });

  // Wrap values first so the box can be sized before drawing on top of it.
  doc.setFont('helvetica', 'bold').setFontSize(10);
  const laidOut = rows.map(row =>
    row.map(item => ({ ...item, lines: doc.splitTextToSize(item.value, colWidth * (item.span ?? 1) - 4) as string[] }))
  );
  const rowHeights = laidOut.map(row => 5 + Math.max(...row.map(item => item.lines.length)) * valueLineHeight);
  const rowGap = 4;
  const boxTop = y + 3;
  const boxHeight = pad * 2 + rowHeights.reduce((sum, h) => sum + h, 0) + rowGap * (rows.length - 1);

  doc.setFillColor(colors.surfaceMuted);
  doc.roundedRect(PAGE_MARGIN, boxTop, width, boxHeight, 2, 2, 'F');

  y = boxTop + pad;
  laidOut.forEach((row, rowIndex) => {
    let x = PAGE_MARGIN + pad;
    for (const item of row) {
      doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(colors.textMuted);
      doc.text(item.label, x, y + 2.5);
      doc.setFont('helvetica', 'bold').setFontSize(10).setTextColor(colors.text);
      doc.text(item.lines, x, y + 7.5, { lineHeightFactor: 1.25 });
      x += colWidth * (item.span ?? 1);
    }
    y += rowHeights[rowIndex] + rowGap;
  });

  return boxTop + boxHeight;
}

/** Small outlined pill, matching the tags in the app. `baseline` is the text baseline. Returns its width. */
function drawTag(doc: jsPDF, label: string, x: number, baseline: number, colors: Palette): number {
  doc.setFont('helvetica', 'bold').setFontSize(SUB_FONT_SIZE);
  const width = doc.getTextWidth(label) + 4;
  doc.setFillColor(colors.surfaceMuted).setDrawColor(colors.border).setLineWidth(0.2);
  doc.roundedRect(x, baseline - 2.9, width, 4, 2, 2, 'FD');
  doc.setTextColor(colors.textSecondary);
  doc.text(label, x + 2, baseline);
  return width;
}

function drawFooters(doc: jsPDF, colors: Palette, pageWidth: number): void {
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    doc.setDrawColor(colors.borderSubtle).setLineWidth(0.2);
    doc.line(PAGE_MARGIN, FOOTER_Y - 5, pageWidth - PAGE_MARGIN, FOOTER_Y - 5);
    doc.setFont('helvetica', 'normal').setFontSize(7.5).setTextColor(colors.textMuted);
    doc.text('Based on previous CAP round cutoffs. Actual cutoffs may vary.', PAGE_MARGIN, FOOTER_Y);
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - PAGE_MARGIN, FOOTER_Y, { align: 'right' });
  }
}

function fileName(criteria: CollegeListRequest): string {
  const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `cutoffiq-preference-list-${slug(criteria.courseName)}-${slug(criteria.place)}.pdf`;
}

/** Reads the app's design tokens so the PDF uses the same colors as the UI. */
function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement);
  const token = (name: string) => {
    const value = styles.getPropertyValue(name).trim();
    return /^#[0-9a-f]{6}$/i.test(value) ? value : '#111111';
  };
  return {
    text: token('--color-text'),
    textSecondary: token('--color-text-secondary'),
    textMuted: token('--color-text-muted'),
    border: token('--color-border'),
    borderSubtle: token('--color-border-subtle'),
    surfaceMuted: token('--color-surface-muted'),
    success: token('--color-success-text'),
  };
}
