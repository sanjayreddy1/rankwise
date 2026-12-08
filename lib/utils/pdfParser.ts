import { inflateSync, unzipSync } from "node:zlib";

export interface ParsedResume {
  text: string;
  charCount: number;
  filename: string;
  isPdf: boolean;
}

/**
 * Unescapes standard PDF string literal escape sequences (PDF 1.7 spec §7.3.4.2).
 */
function unescapePdfString(str: string): string {
  return str
    .replace(/\\([0-7]{1,3})/g, (_, oct) =>
      String.fromCharCode(parseInt(oct, 8)),
    )
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\b/g, "\b")
    .replace(/\\f/g, "\f")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

/**
 * Decodes a hex-encoded PDF string, e.g. <48656c6c6f> -> "Hello".
 */
function decodeHexPdfString(hex: string): string {
  const clean = hex.replace(/\s+/g, "");
  let res = "";
  for (let i = 0; i < clean.length; i += 2) {
    const byte = clean.slice(i, i + 2);
    if (byte.length === 2) {
      const code = parseInt(byte, 16);
      if (!Number.isNaN(code) && code >= 32 && code <= 126) {
        res += String.fromCharCode(code);
      } else if (code === 10 || code === 13 || code === 9) {
        res += " ";
      }
    }
  }
  return res;
}

/**
 * Extracts human-readable text from decompressed PDF stream commands.
 */
function extractTextFromStreamCommands(content: string): string {
  const chunks: string[] = [];

  // 1. Text arrays in TJ operator: [ (Hello) -20 (world) ] TJ or [ <4865> <6c6c> ] TJ
  const tjArrayRegex = /\[((?:[^[\]\\]|\\.)*)\]\s*TJ/g;
  let match: RegExpExecArray | null;
  while ((match = tjArrayRegex.exec(content)) !== null) {
    const arrayBody = match[1];
    const tokenRegex =
      /\(((?:[^()\\]|\\.)*)\)|<([0-9a-fA-F]+)>|(-?\d+(?:\.\d+)?)/g;
    let tokenMatch: RegExpExecArray | null;
    let assembled = "";
    while ((tokenMatch = tokenRegex.exec(arrayBody)) !== null) {
      if (tokenMatch[1] !== undefined) {
        assembled += unescapePdfString(tokenMatch[1]);
      } else if (tokenMatch[2] !== undefined) {
        assembled += decodeHexPdfString(tokenMatch[2]);
      } else if (tokenMatch[3] !== undefined) {
        const num = parseFloat(tokenMatch[3]);
        if (num <= -10 && assembled.length > 0 && !assembled.endsWith(" ")) {
          assembled += " ";
        }
      }
    }
    if (assembled.trim().length > 0) {
      chunks.push(assembled.trim());
    }
  }

  // 2. Single text strings in Tj, ', or " operators: (Some text) Tj
  const singleTjRegex = /\(((?:[^()\\]|\\.)*)\)\s*(?:Tj|'|")/g;
  while ((match = singleTjRegex.exec(content)) !== null) {
    const unescaped = unescapePdfString(match[1]).trim();
    if (unescaped.length > 0) {
      chunks.push(unescaped);
    }
  }

  // 3. Hex string Tj: <48656c6c6f> Tj
  const hexTjRegex = /<([0-9a-fA-F]+)>\s*(?:Tj|'|")/g;
  while ((match = hexTjRegex.exec(content)) !== null) {
    const decoded = decodeHexPdfString(match[1]).trim();
    if (decoded.length > 0) {
      chunks.push(decoded);
    }
  }

  return chunks.join(" ");
}

/**
 * Robust, zero-dependency PDF text extractor using Node.js built-in zlib.
 * Decompresses FlateDecode text streams and decodes PDF Tj/TJ operators.
 */
export function extractTextFromPdf(buffer: Buffer): string {
  const streamStartStr = "stream";
  const streamEndStr = "endstream";
  const textPieces: string[] = [];

  let pos = 0;
  while (pos < buffer.length) {
    const startIdx = buffer.indexOf(streamStartStr, pos);
    if (startIdx === -1) break;

    // Skip 'stream' token and subsequent CRLF or LF
    let dataStart = startIdx + streamStartStr.length;
    if (buffer[dataStart] === 0x0d && buffer[dataStart + 1] === 0x0a) {
      dataStart += 2;
    } else if (buffer[dataStart] === 0x0a || buffer[dataStart] === 0x0d) {
      dataStart += 1;
    }

    const endIdx = buffer.indexOf(streamEndStr, dataStart);
    if (endIdx === -1) break;

    // Check preceding dictionary to see if stream is FlateDecode compressed
    const dictStart = Math.max(0, startIdx - 350);
    const dictStr = buffer.subarray(dictStart, startIdx).toString("latin1");
    const isFlate =
      dictStr.includes("/FlateDecode") || dictStr.includes("/Fl");

    const rawStream = buffer.subarray(dataStart, endIdx);
    let decompressed: Buffer | null = null;

    if (isFlate) {
      try {
        decompressed = inflateSync(rawStream);
      } catch {
        try {
          decompressed = unzipSync(rawStream);
        } catch {
          // Decompression failed; try next stream
        }
      }
    } else {
      decompressed = rawStream;
    }

    if (decompressed) {
      const streamContent = decompressed.toString("latin1");
      const extracted = extractTextFromStreamCommands(streamContent);
      if (extracted.length > 0) {
        textPieces.push(extracted);
      }
    }

    pos = endIdx + streamEndStr.length;
  }

  // Fallback: If no streams matched, check for uncompressed BT...ET blocks
  if (textPieces.length === 0) {
    const fullAscii = buffer.toString("latin1");
    const btRegex = /BT([\s\S]*?)ET/g;
    let btMatch: RegExpExecArray | null;
    while ((btMatch = btRegex.exec(fullAscii)) !== null) {
      const extracted = extractTextFromStreamCommands(btMatch[1]);
      if (extracted.length > 0) {
        textPieces.push(extracted);
      }
    }
  }

  // Normalize spaces, collapse excessive line breaks, clean up control chars
  const joined = textPieces.join("\n\n");
  return joined
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
}

/**
 * Universal resume parser for PDF, TXT, Markdown, and RTF documents.
 */
export function parseResumeBuffer(
  buffer: Buffer,
  filename = "resume.pdf",
): ParsedResume {
  const lower = filename.toLowerCase();
  const isPdf =
    lower.endsWith(".pdf") ||
    buffer.subarray(0, 5).toString("ascii").startsWith("%PDF-");

  let text = "";
  if (isPdf) {
    text = extractTextFromPdf(buffer);
  } else {
    // Plain text, Markdown, RTF, JSON, etc.
    const raw = buffer.toString("utf-8");
    if (lower.endsWith(".rtf")) {
      // Basic RTF strip
      text = raw
        .replace(/\\([a-z]{1,32})(-?\d+)? ?/gi, "")
        .replace(/[{}]/g, "")
        .trim();
    } else {
      text = raw.trim();
    }
  }

  return {
    text,
    charCount: text.length,
    filename,
    isPdf,
  };
}
