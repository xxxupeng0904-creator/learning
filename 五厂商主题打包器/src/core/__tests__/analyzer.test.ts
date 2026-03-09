import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { analyzeSamplePackage } from '../analyzer/sampleAnalyzer';

const SAMPLE_PATH = '/Users/haokan/Downloads/主题包等1内容.zip';
const SAMPLE_PATH_2 = '/Users/haokan/Downloads/主题包等1内容 (1).zip';

describe('sample analyzer', () => {
  it('extracts multi-vendor findings from provided sample package', async () => {
    const data = await readFile(SAMPLE_PATH);
    const file = new File([data], '主题包等1内容.zip');
    const report = await analyzeSamplePackage(file);
    const vendors = report.findings.map((item) => item.vendor);
    expect(vendors).toContain('xiaomi');
    expect(vendors).toContain('huawei');
    expect(vendors).toContain('honor');
    expect(vendors).toContain('oppo');
    expect(vendors).toContain('vivo');
    expect(report.versionMappings.length).toBeGreaterThan(0);
    expect(report.versionMappings.some((item) => item.vendor === 'oppo' && item.moduleSuffixes.length > 0)).toBe(
      true
    );
  }, 60000);

  it('extracts version mappings from second sample package', async () => {
    const data = await readFile(SAMPLE_PATH_2);
    const file = new File([data], '主题包等1内容 (1).zip');
    const report = await analyzeSamplePackage(file);
    expect(report.versionMappings.some((item) => item.vendor === 'xiaomi' && item.versionKey.includes('HyperOS'))).toBe(
      true
    );
    expect(report.versionMappings.some((item) => item.vendor === 'vivo' && item.nestedZipDepth > 0)).toBe(true);
  }, 30000);
});
