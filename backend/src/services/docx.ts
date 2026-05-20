import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
  PageNumber,
  Footer,
  NumberFormat,
  convertInchesToTwip,
} from 'docx';
import * as fs from 'fs';
import * as path from 'path';
import { config } from '../config';
import logger from '../lib/logger';

interface ParsedRun {
  text: string;
  bold?: boolean;
  italics?: boolean;
}

function parseInline(text: string): TextRun[] {
  const runs: TextRun[] = [];
  const regex = /(\*\*(.+?)\*\*|__(.+?)__|\*(.+?)\*|_(.+?)_)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      runs.push(new TextRun({ text: text.slice(lastIndex, match.index), font: 'Arial', size: 22 }));
    }
    if (match[2] || match[3]) {
      runs.push(new TextRun({ text: match[2] || match[3], bold: true, font: 'Arial', size: 22 }));
    } else if (match[4] || match[5]) {
      runs.push(new TextRun({ text: match[4] || match[5], italics: true, font: 'Arial', size: 22 }));
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    runs.push(new TextRun({ text: text.slice(lastIndex), font: 'Arial', size: 22 }));
  }

  if (runs.length === 0) {
    runs.push(new TextRun({ text, font: 'Arial', size: 22 }));
  }

  return runs;
}

function parseTableRow(line: string): string[] {
  return line
    .split('|')
    .map((cell) => cell.trim())
    .filter((cell) => cell.length > 0);
}

function buildTable(headerRow: string[], bodyRows: string[][]): Table {
  const colCount = headerRow.length;
  const colWidth = Math.floor(9000 / colCount);

  const headerCells = headerRow.map(
    (cell) =>
      new TableCell({
        children: [
          new Paragraph({
            children: [new TextRun({ text: cell, bold: true, font: 'Arial', size: 22 })],
            alignment: AlignmentType.CENTER,
          }),
        ],
        shading: { fill: 'D9E1F2' },
        width: { size: colWidth, type: WidthType.DXA },
      })
  );

  const rows: TableRow[] = [new TableRow({ children: headerCells })];

  for (const row of bodyRows) {
    const cells = [];
    for (let i = 0; i < colCount; i++) {
      const cellText = row[i] || '';
      cells.push(
        new TableCell({
          children: [
            new Paragraph({
              children: parseInline(cellText),
            }),
          ],
          width: { size: colWidth, type: WidthType.DXA },
        })
      );
    }
    rows.push(new TableRow({ children: cells }));
  }

  return new Table({
    rows,
    width: { size: 9000, type: WidthType.DXA },
  });
}

function markdownToDocxChildren(markdown: string): (Paragraph | Table)[] {
  const children: (Paragraph | Table)[] = [];
  const lines = markdown.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // H1
    if (line.startsWith('# ')) {
      children.push(
        new Paragraph({
          text: line.slice(2).trim(),
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 240, after: 120 },
        })
      );
      i++;
      continue;
    }

    // H2
    if (line.startsWith('## ')) {
      children.push(
        new Paragraph({
          text: line.slice(3).trim(),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 200, after: 100 },
        })
      );
      i++;
      continue;
    }

    // H3
    if (line.startsWith('### ')) {
      children.push(
        new Paragraph({
          text: line.slice(4).trim(),
          heading: HeadingLevel.HEADING_3,
          spacing: { before: 160, after: 80 },
        })
      );
      i++;
      continue;
    }

    // Table detection
    if (line.startsWith('|') && i + 1 < lines.length && lines[i + 1].match(/^\|[\s\-|]+\|$/)) {
      const headerRow = parseTableRow(line);
      i += 2; // skip separator

      const bodyRows: string[][] = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        bodyRows.push(parseTableRow(lines[i]));
        i++;
      }

      children.push(buildTable(headerRow, bodyRows));
      children.push(new Paragraph({ text: '', spacing: { after: 120 } }));
      continue;
    }

    // Unordered list
    if (line.match(/^(\s*)([\*\-])\s+/)) {
      const content = line.replace(/^(\s*)([\*\-])\s+/, '');
      children.push(
        new Paragraph({
          children: parseInline(content),
          bullet: { level: 0 },
          spacing: { after: 60 },
        })
      );
      i++;
      continue;
    }

    // Ordered list
    const orderedMatch = line.match(/^(\d+)\.\s+(.+)/);
    if (orderedMatch) {
      children.push(
        new Paragraph({
          children: parseInline(orderedMatch[2]),
          numbering: { reference: 'default-numbering', level: 0 },
          spacing: { after: 60 },
        })
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (line.match(/^---+$/)) {
      children.push(new Paragraph({ text: '', spacing: { after: 120 } }));
      i++;
      continue;
    }

    // Empty line
    if (line.trim() === '') {
      children.push(new Paragraph({ text: '', spacing: { after: 80 } }));
      i++;
      continue;
    }

    // Regular paragraph
    children.push(
      new Paragraph({
        children: parseInline(line.trim()),
        spacing: { after: 120 },
      })
    );
    i++;
  }

  return children;
}

function buildDocxName(docType: string, client: string, date: Date): string {
  const typeMap: Record<string, string> = {
    CHARTER: 'Ustav',
    TZ: 'TZ',
    KP: 'KP',
    REPORT: 'Otchet',
    PROTOCOL: 'Protokol',
    NOTIFICATION: 'Uvedomlenie',
    COMBINED: 'Dokument',
  };

  const prefix = typeMap[docType] || docType;
  const cleanClient = client.replace(/[^\wЀ-ӿ]/g, '_').replace(/_+/g, '_').slice(0, 30);
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  return `${prefix}_${cleanClient}_${dateStr}.docx`;
}

export async function generateDocx(
  markdown: string,
  docType: string,
  client: string,
  projectId: string,
  taskId: string,
  executionId: string
): Promise<string> {
  const docChildren = markdownToDocxChildren(markdown);

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: 'default-numbering',
          levels: [
            {
              level: 0,
              format: NumberFormat.DECIMAL,
              text: '%1.',
              alignment: AlignmentType.START,
              style: {
                paragraph: {
                  indent: { left: convertInchesToTwip(0.5), hanging: convertInchesToTwip(0.25) },
                },
              },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(1),
              right: convertInchesToTwip(0.98),
              bottom: convertInchesToTwip(1),
              left: convertInchesToTwip(1.18),
            },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ children: [PageNumber.CURRENT], font: 'Arial', size: 20 }),
                  new TextRun({ text: ' / ', font: 'Arial', size: 20 }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], font: 'Arial', size: 20 }),
                ],
              }),
            ],
          }),
        },
        children: docChildren,
      },
    ],
  });

  const dirPath = path.join(config.filesDir, projectId, taskId);
  fs.mkdirSync(dirPath, { recursive: true });

  const fileName = buildDocxName(docType, client, new Date());
  const filePath = path.join(dirPath, `${executionId}.docx`);

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(filePath, buffer);

  logger.info(`DOCX created: ${filePath}`);
  return filePath;
}
