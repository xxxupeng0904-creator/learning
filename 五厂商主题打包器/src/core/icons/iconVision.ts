interface OcrResult {
  text?: string;
}

function tokenize(text: string): string[] {
  return text
    .split(/[\s,.;:|/\\()[\]{}<>!?'"`~@#$%^&*+=_-]+/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

export async function detectIconHintsByOcr(file: File): Promise<string[]> {
  if (typeof window === 'undefined') return [];
  try {
    const module = await import('tesseract.js');
    const recognize = (module as { recognize?: (image: Blob, lang?: string) => Promise<{ data?: OcrResult }> }).recognize;
    if (!recognize) return [];
    const result = await recognize(file, 'eng+chi_sim');
    const text = result?.data?.text ?? '';
    const hints = tokenize(text);
    // Keep signal words only to reduce noise from OCR artifacts.
    return hints.filter((hint) => hint.length >= 2).slice(0, 16);
  } catch {
    return [];
  }
}
