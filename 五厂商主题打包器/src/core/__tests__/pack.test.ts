import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { buildAllPackages } from '../pack/packEngine';
import type { UnifiedThemeModel } from '../../types/theme';

function fakeFile(name: string, content = 'x'): File {
  return new File([content], name, { type: 'image/jpeg' });
}

const model: UnifiedThemeModel = {
  title: '测试主题',
  author: 'tester',
  version: '1.0.0',
  packageId: 'com.test.theme',
  modules: ['preview', 'icons', 'lockscreen', 'wallpaper'],
  assets: [
    { requirementId: 'preview_cover', file: fakeFile('cover.jpg'), objectUrl: 'blob:cover' },
    { requirementId: 'icon_main', file: fakeFile('icon.png'), objectUrl: 'blob:icon' },
    { requirementId: 'lockscreen_bg', file: fakeFile('lock.jpg'), objectUrl: 'blob:lock' },
    { requirementId: 'wallpaper_home', file: fakeFile('home.jpg'), objectUrl: 'blob:home' },
  ],
  smartIcons: [],
  smartIconAppSelection: {},
  packageAllowlistOverrides: {},
  systemUiTheme: {
    enabled: false,
    primary: '#6ca4ff',
    accent: '#7c85ff',
    surface: '#1d2a4b',
    text: '#f1f6ff',
    warning: '#efb45e',
    danger: '#e17482',
    cornerRadius: 18,
    tileRadius: 16,
    textSize: 14,
  },
  systemAppModules: {
    settings: false,
    dialer: false,
    messages: false,
    gallery: false,
  },
};

describe('pack engine', () => {
  it('builds packages for all vendors in one shot', async () => {
    const { outputs, report } = await buildAllPackages(model, {
      vendors: ['xiaomi', 'huawei', 'honor', 'oppo', 'vivo'],
      enabledModules: model.modules,
    });
    expect(outputs).toHaveLength(5);
    expect(report.issues.length).toBeGreaterThan(0);
    expect(outputs.every((item) => item.includedPaths.length > 0)).toBe(true);
  });

  it('builds vivo distribution package when nested mapping exists', async () => {
    const { outputs } = await buildAllPackages(model, {
      vendors: ['vivo'],
      enabledModules: model.modules,
      mappingByVendor: {
        vivo: {
          vendor: 'vivo',
          packageName: 'sample-vivo.zip',
          versionKey: 'OriginOS3',
          lockscreenStyle: 'lockscreen',
          previewStyle: 'preview',
          moduleSuffixes: [],
          nestedZipDepth: 2,
          notes: [],
        },
      },
    });
    expect(outputs).toHaveLength(1);
    expect(outputs[0].packFormat).toBe('vivo-distribution');
    expect(outputs[0].fileName.endsWith('_distribution.zip')).toBe(true);
    const zip = await JSZip.loadAsync(await outputs[0].blob.arrayBuffer());
    expect(Object.keys(zip.files)).toContain('material.zip');
    expect(Object.keys(zip.files)).toContain('preview.zip');
    expect(Object.keys(zip.files)).toContain(`${model.title}.zip`);
  });

  it('emits allowlist mismatch issues with package details', async () => {
    const customModel: UnifiedThemeModel = {
      ...model,
      systemAppModules: {
        ...model.systemAppModules,
        gallery: true,
      },
    };
    const { report } = await buildAllPackages(customModel, {
      vendors: ['honor'],
      enabledModules: customModel.modules,
      packageAllowlistByVendor: {
        honor: ['com.hihonor.settings'],
      },
    });
    const mismatch = report.issues.find((item) => item.code === 'allowlist_mismatch' && item.vendor === 'honor');
    expect(mismatch).toBeDefined();
    expect(mismatch?.details?.includes('com.hihonor.gallery')).toBe(true);
  });
});
