import { Fragment, ReactNode } from 'react';
import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';

/**
 * Tiny Markdown renderer for lesson files (headings, paragraphs, bold/italic/code, bullet and numbered
 * lists, tables, blockquotes). Written in-house so no extra dependency is needed and no raw HTML is ever
 * injected (lesson files are uploaded by admins, so we never use dangerouslySetInnerHTML).
 */
function inline(text: string, key = 0): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = key * 1000;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith('**')) out.push(<strong key={i++}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('`')) out.push(<code key={i++} style={{ background: '#F3F4F8', padding: '0 4px', borderRadius: 4 }}>{tok.slice(1, -1)}</code>);
    else out.push(<em key={i++}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function Markdown({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length;
      const variant = (['h5', 'h5', 'h6', 'subtitle1'] as const)[level - 1];
      blocks.push(<Typography key={k++} variant={variant} sx={{ mt: 2, mb: 1, fontWeight: 700 }}>{inline(h[2], k)}</Typography>);
      i++;
      continue;
    }
    if (line.trim().startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      blocks.push(
        <Box key={k++} sx={{ overflowX: 'auto', my: 1 }}>
          <Table size="small">
            <TableHead>
              <TableRow>{head.map((c, j) => <TableCell key={j} sx={{ fontWeight: 700 }}>{inline(c, j)}</TableCell>)}</TableRow>
            </TableHead>
            <TableBody>
              {body.map((r, ri) => (
                <TableRow key={ri}>{r.map((c, j) => <TableCell key={j}>{inline(c, j)}</TableCell>)}</TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>,
      );
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ''));
        i++;
      }
      const Tag = ordered ? 'ol' : 'ul';
      blocks.push(
        <Tag key={k++} style={{ marginTop: 4, marginBottom: 8, paddingLeft: 24 }}>
          {items.map((it, j) => (
            <li key={j}><Typography variant="body1" component="span">{inline(it, j)}</Typography></li>
          ))}
        </Tag>,
      );
      continue;
    }
    if (line.startsWith('>')) {
      const q: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        q.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <Box key={k++} sx={{ borderLeft: '4px solid #FF4A00', bgcolor: '#FFF4EE', px: 2, py: 1, my: 1, borderRadius: 1 }}>
          <Typography>{inline(q.join(' '), k)}</Typography>
        </Box>,
      );
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\||>|\s*([-*]|\d+\.)\s)/.test(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    blocks.push(<Typography key={k++} sx={{ mb: 1.25 }}>{inline(para.join(' '), k)}</Typography>);
  }
  return <Fragment>{blocks}</Fragment>;
}
