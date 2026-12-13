import { Box, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import PropTypes from "prop-types";
import { Fragment } from "react";

/**
 * Tiny Markdown renderer for lesson files (headings, paragraphs, bold/italic/code, lists, tables, quotes).
 * In-house so no extra dependency is needed, and no raw HTML is ever injected (lessons can be uploaded by
 * admins, so dangerouslySetInnerHTML is never used).
 */
const inline = (text, key = 0) => {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let i = key * 1000;
  let m = re.exec(text);
  while (m) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) out.push(<strong key={i++}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("`")) {
      out.push(
        <code key={i++} style={{ background: "#F3F4F8", padding: "0 4px", borderRadius: 4 }}>
          {tok.slice(1, -1)}
        </code>
      );
    } else out.push(<em key={i++}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
    m = re.exec(text);
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

const LIST_RX = /^\s*([-*]|\d+\.)\s+/;
const VARIANTS = ["subtitle1", "subtitle1", "subtitle2", "subtitle2"];

export const Markdown = ({ text = "" }) => {
  const lines = text.replace(/\r/g, "").replace(/<!--[\s\S]*?-->/g, "").split("\n");
  const blocks = [];
  let i = 0;
  let k = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      blocks.push(
        <Typography key={k++} variant={VARIANTS[h[1].length - 1]} sx={{ mt: 1.5, mb: 0.75, fontWeight: 700 }}>
          {inline(h[2], k)}
        </Typography>
      );
      i += 1;
      continue;
    }
    if (line.trim().startsWith("|")) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        i += 1;
      }
      const [head = [], ...body] = rows;
      blocks.push(
        <Box key={k++} sx={{ overflowX: "auto", my: 1 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                {head.map((c, j) => (
                  <TableCell key={j} sx={{ fontWeight: 700 }}>{inline(c, j)}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {body.map((r, ri) => (
                <TableRow key={ri}>
                  {r.map((c, j) => (
                    <TableCell key={j}>{inline(c, j)}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      );
      continue;
    }
    if (LIST_RX.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && LIST_RX.test(lines[i])) {
        items.push(lines[i].replace(LIST_RX, ""));
        i += 1;
      }
      const Tag = ordered ? "ol" : "ul";
      blocks.push(
        <Tag key={k++} style={{ marginTop: 4, marginBottom: 8, paddingLeft: 22 }}>
          {items.map((it, j) => (
            <li key={j}>
              <Typography variant="body2" component="span">{inline(it, j)}</Typography>
            </li>
          ))}
        </Tag>
      );
      continue;
    }
    if (line.startsWith(">")) {
      const q = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        q.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <Box key={k++} sx={{ borderLeft: "4px solid #FF4A00", bgcolor: "#FFF4EE", px: 2, py: 1, my: 1, borderRadius: 1 }}>
          <Typography variant="body2">{inline(q.join(" "), k)}</Typography>
        </Box>
      );
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\||>|\s*([-*]|\d+\.)\s)/.test(lines[i])) {
      para.push(lines[i]);
      i += 1;
    }
    blocks.push(
      <Typography key={k++} variant="body2" sx={{ mb: 1 }}>{inline(para.join(" "), k)}</Typography>
    );
  }
  return <Fragment>{blocks}</Fragment>;
};

Markdown.propTypes = { text: PropTypes.string };
