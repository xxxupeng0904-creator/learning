import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { getExporter } from '../registry';
import { minimalAnimations, minimalConfig, minimalLayers } from '../fixtures/minimal';

describe('zip layout', () => {
  it('writes vendor package files into zip root without parent directory', async () => {
    const exporter = getExporter('xiaomi');
    const pack = exporter.buildPackage(minimalLayers, minimalAnimations, minimalConfig);
    const zip = new JSZip();
    for (const file of pack.files) {
      zip.file(file.path, file.content);
    }
    const blob = await zip.generateAsync({ type: 'uint8array' });
    const loaded = await JSZip.loadAsync(blob);
    const paths = Object.keys(loaded.files);
    expect(paths.some((path) => path.startsWith('theme-'))).toBe(false);
    expect(paths).toContain('description.xml');
    expect(paths).toContain('lockscreen/main.xml');
  });
});
