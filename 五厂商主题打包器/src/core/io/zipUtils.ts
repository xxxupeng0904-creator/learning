import JSZip from 'jszip';

export interface FlatZipEntry {
  path: string;
  depth: number;
}

export interface ParsedZipBundle {
  fileName: string;
  entries: FlatZipEntry[];
  nested: ParsedZipBundle[];
}

function isZipLike(path: string): boolean {
  const lower = path.toLowerCase();
  return lower.endsWith('.zip') || lower.endsWith('.mtz') || lower.endsWith('.hwt') || lower.endsWith('.hnt') || lower.endsWith('.theme') || lower.endsWith('.itz');
}

export async function parseZipRecursively(fileName: string, data: Blob | ArrayBuffer, maxDepth = 4): Promise<ParsedZipBundle> {
  const buffer = data instanceof Blob ? await data.arrayBuffer() : data;
  const zip = await JSZip.loadAsync(buffer);
  const entries: FlatZipEntry[] = [];
  const nested: ParsedZipBundle[] = [];

  const jobs: Array<Promise<void>> = [];
  Object.values(zip.files).forEach((entry) => {
    if (entry.dir) return;
    entries.push({ path: entry.name, depth: 0 });
    if (!isZipLike(entry.name) || maxDepth <= 0) return;
    jobs.push(
      entry.async('arraybuffer').then(async (nestedBuffer) => {
        try {
          const parsed = await parseZipRecursively(entry.name, nestedBuffer, maxDepth - 1);
          nested.push(parsed);
        } catch {
          // Ignore malformed nested archives.
        }
      })
    );
  });

  await Promise.all(jobs);
  return { fileName, entries, nested };
}

export function flattenBundlePaths(bundle: ParsedZipBundle, prefix = ''): string[] {
  const currentPrefix = prefix ? `${prefix}${bundle.fileName}>` : `${bundle.fileName}>`;
  const own = bundle.entries.map((item) => `${currentPrefix}${item.path}`);
  const children = bundle.nested.flatMap((child) => flattenBundlePaths(child, currentPrefix));
  return [...own, ...children];
}
