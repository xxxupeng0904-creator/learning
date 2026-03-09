import JSZip from 'jszip';

export interface UploadSourceFile {
  file: File;
  sourcePath: string;
}

function normalizeFileName(path: string): string {
  const parts = path.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

function shouldIgnorePath(path: string): boolean {
  const normalized = path.replace(/\\/g, '/');
  const name = normalizeFileName(normalized);
  return (
    normalized.startsWith('__MACOSX/') ||
    name.startsWith('._') ||
    name === '.ds_store'
  );
}

function scoreReadableName(name: string): number {
  let score = 0;
  for (const char of name) {
    const code = char.charCodeAt(0);
    if ((code >= 0x4e00 && code <= 0x9fff) || (code >= 0x30 && code <= 0x39) || (code >= 0x41 && code <= 0x5a) || (code >= 0x61 && code <= 0x7a)) {
      score += 2;
      continue;
    }
    if ('._- '.includes(char)) {
      score += 1;
      continue;
    }
    if (code < 128) {
      score += 0;
      continue;
    }
    score -= 1;
  }
  return score;
}

function tryDecodeLegacyName(name: string): string {
  const candidates = new Set<string>([name]);
  try {
    const unescaped = decodeURIComponent(name);
    candidates.add(unescaped);
  } catch {
    // ignore
  }

  // Fallback: attempt reinterpretation when name looks mojibake and bytes are representable.
  const bytes = Array.from(name).map((char) => char.charCodeAt(0)).filter((code) => code <= 0xff);
  if (bytes.length === name.length && typeof TextDecoder !== 'undefined') {
    for (const enc of ['utf-8', 'gbk', 'big5']) {
      try {
        const decoded = new TextDecoder(enc).decode(new Uint8Array(bytes));
        candidates.add(decoded);
      } catch {
        // ignore
      }
    }
  }

  let best = name;
  let bestScore = scoreReadableName(name);
  for (const candidate of candidates) {
    const score = scoreReadableName(candidate);
    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

export async function buildZipFromFiles(inputs: File[], outputName = 'samples_bundle.zip'): Promise<File> {
  const zip = new JSZip();
  let count = 0;
  for (const input of inputs) {
    const relative = (input as File & { webkitRelativePath?: string }).webkitRelativePath || input.name;
    if (!relative || shouldIgnorePath(relative)) continue;
    zip.file(relative.replace(/\\/g, '/'), await input.arrayBuffer());
    count += 1;
  }
  if (!count) {
    throw new Error('文件夹中没有可用文件。');
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  return new File([blob], outputName, { type: 'application/zip' });
}

export async function expandUploadSources(inputs: File[]): Promise<UploadSourceFile[]> {
  const outputs: UploadSourceFile[] = [];
  for (const input of inputs) {
    const lower = input.name.toLowerCase();
    if (lower.endsWith('.zip')) {
      const zip = await JSZip.loadAsync(input);
      for (const entry of Object.values(zip.files)) {
        if (entry.dir) continue;
        if (shouldIgnorePath(entry.name)) continue;
        const decodedPath = tryDecodeLegacyName(entry.name);
        const sourcePath = decodedPath;
        const name = normalizeFileName(decodedPath);
        const blob = await entry.async('blob');
        const file = new File([blob], name, { type: blob.type || 'application/octet-stream' });
        outputs.push({ file, sourcePath });
      }
      continue;
    }
    const sourcePath = (input as File & { webkitRelativePath?: string }).webkitRelativePath || input.name;
    if (shouldIgnorePath(sourcePath)) continue;
    outputs.push({ file: input, sourcePath });
  }
  return outputs;
}
