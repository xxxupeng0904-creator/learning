import { describe, expect, it } from 'vitest';
import { buildSmartIconTargets, inferSmartIconAppByHints, matchSmartIcon, vendorIconSize } from '../icons/iconIntelligence';
import type { UploadedSmartIcon, VersionMapping } from '../../types/theme';

function mockSmartIcon(id: string, label: string): UploadedSmartIcon {
  return {
    id,
    label,
    file: new Blob(['icon']) as unknown as File,
    objectUrl: `blob:${id}`,
  };
}

describe('iconIntelligence', () => {
  it('matches by filename and returns vendor target size', () => {
    const icon = mockSmartIcon('1', '58同城');
    const result = buildSmartIconTargets([icon], 'vivo');
    expect(result.warnings).toHaveLength(0);
    expect(result.targets).toHaveLength(1);
    expect(result.targets[0].packageName).toBe('com.wuba');
    expect(result.targets[0].targetSize).toBe(vendorIconSize('vivo'));
  });

  it('supports manual app override and vendor-specific paths', () => {
    const icon = mockSmartIcon('2', 'unknown_icon_name');
    const mapping: VersionMapping = {
      vendor: 'oppo',
      packageName: 'ColorOS15',
      versionKey: '15',
      lockscreenStyle: 'unknown',
      previewStyle: 'unknown',
      moduleSuffixes: ['v15'],
      nestedZipDepth: 0,
      notes: [],
    };
    const result = buildSmartIconTargets([icon], 'oppo', mapping, { '2': 'wechat' });
    expect(result.warnings).toHaveLength(0);
    expect(result.targets).toHaveLength(1);
    expect(result.targets[0].packageName).toBe('com.tencent.mm');
    expect(result.targets[0].targetPaths.some((path) => path.includes('fancy_icons'))).toBe(true);
    expect(result.targets[0].targetPaths.some((path) => path.includes('com.tencent.mmv15.png'))).toBe(true);
  });

  it('returns warnings for unrecognized icons', () => {
    const icon = mockSmartIcon('3', 'totally_random');
    const result = buildSmartIconTargets([icon], 'xiaomi');
    expect(result.targets).toHaveLength(0);
    expect(result.warnings).toHaveLength(1);
  });

  it('infers app from OCR hints and plain text aliases', () => {
    expect(matchSmartIcon('wechat_logo')?.appId).toBe('wechat');
    expect(inferSmartIconAppByHints(['这是一张支付宝图标'])?.id).toBe('alipay');
  });
});
