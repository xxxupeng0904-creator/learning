import JSZip from 'jszip';
import type {
  ModuleId,
  UnifiedThemeModel,
  ValidationIssue,
  ValidationReport,
  VendorId,
  VendorPackageOutput,
  VersionMapping,
} from '../../types/theme';
import { createRuleEngine, validateByRule } from '../rules/ruleEngine';
import { buildSmartIconTargets, resizeImageToSquarePng } from '../icons/iconIntelligence';
import { transformToVendorFiles } from '../transform/transformEngine';
import { validateStrictPack } from './strictValidation';

const EXT: Record<VendorId, string> = {
  xiaomi: '.mtz',
  huawei: '.hwt',
  honor: '.hnt',
  oppo: '.theme',
  vivo: '.itz',
};

export interface PackOptions {
  vendors: VendorId[];
  enabledModules: ModuleId[];
  mappingByVendor?: Partial<Record<VendorId, VersionMapping>>;
  packageAllowlistByVendor?: Partial<Record<VendorId, string[]>>;
}

async function addFileToZip(zip: JSZip, path: string, content: string | Blob) {
  if (typeof File !== 'undefined' && content instanceof File) {
    zip.file(path, await content.arrayBuffer());
    return;
  }
  if (typeof Blob !== 'undefined' && content instanceof Blob) {
    zip.file(path, await content.arrayBuffer());
    return;
  }
  zip.file(path, content);
}

async function applySmartIcons(
  files: Array<{ path: string; content: string | Blob }>,
  model: UnifiedThemeModel,
  vendor: VendorId,
  mapping?: VersionMapping
): Promise<{ files: Array<{ path: string; content: string | Blob }>; warnings: string[] }> {
  if (!model.smartIcons.length) return { files, warnings: [] };
  const next = [...files];
  const { targets, warnings } = buildSmartIconTargets(model.smartIcons, vendor, mapping, model.smartIconAppSelection);
  if (!targets.length) return { files: next, warnings };

  const appfilterEntries = new Set<string>();
  for (const target of targets) {
    const converted = await resizeImageToSquarePng(target.source.file, target.targetSize);
    for (const path of target.targetPaths) {
      next.push({ path, content: converted });
    }
    appfilterEntries.add(`<item component="ComponentInfo{${target.packageName}}" drawable="${target.packageName}" />`);
  }

  const appfilterPath = 'icons/appfilter.xml';
  const appfilterBody = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<resources>',
    ...[...appfilterEntries].sort().map((line) => `  ${line}`),
    '</resources>',
  ].join('\n');
  const index = next.findIndex((file) => file.path === appfilterPath);
  if (index >= 0) next[index] = { path: appfilterPath, content: appfilterBody };
  else next.push({ path: appfilterPath, content: appfilterBody });
  return { files: next, warnings };
}

async function buildVivoDistributionBlob(
  model: UnifiedThemeModel,
  files: Array<{ path: string; content: string | Blob }>,
  mapping?: VersionMapping
): Promise<{ blob: Blob; distributionEntries: string[] }> {
  const getAsset = (requirementId: string) => model.assets.find((asset) => asset.requirementId === requirementId)?.file;
  const extOf = (name: string, fallback: string) => {
    const ext = name.split('.').pop()?.toLowerCase();
    return ext && ext.length <= 5 ? ext : fallback;
  };

  // Build inner .itz first.
  const innerItz = new JSZip();
  for (const file of files) {
    await addFileToZip(innerItz, file.path, file.content);
  }
  const itzBlob = await innerItz.generateAsync({ type: 'blob' });

  // Build distribution layout: material.zip + preview.zip + ${title}.zip(3.0/1080P/*.itz)
  const material = new JSZip();
  const home = getAsset('wallpaper_home') ?? getAsset('lockscreen_bg') ?? getAsset('preview_cover');
  const lock = getAsset('wallpaper_lock') ?? getAsset('lockscreen_bg') ?? home;
  const icon = getAsset('icon_main') ?? home;
  if (lock) {
    const ext = extOf(lock.name, 'jpg');
    await addFileToZip(material, `custom/custom_1.${ext}`, lock);
  }
  if (home) {
    const ext = extOf(home.name, 'jpg');
    await addFileToZip(material, `launcher/background.${ext}`, home);
    await addFileToZip(material, `dialer/background.${ext}`, home);
    await addFileToZip(material, `message/background.${ext}`, home);
  }
  if (icon) {
    const ext = extOf(icon.name, 'png');
    await addFileToZip(material, `launcher/layer_icons.${ext}`, icon);
    await addFileToZip(material, `launcher/layer_icons_bottom.${ext}`, icon);
    await addFileToZip(material, `launcher/layer_statusbar.${ext}`, icon);
    await addFileToZip(material, `dialer/layer_dialpad.${ext}`, icon);
    await addFileToZip(material, `message/layer_textbox.${ext}`, icon);
  }
  material.file('material_meta.json', JSON.stringify({ generatedBy: 'five-vendor-theme-packer', version: model.version }, null, 2));
  const materialBlob = await material.generateAsync({ type: 'blob' });

  const preview = new JSZip();
  const cover = getAsset('preview_cover') ?? getAsset('lockscreen_bg') ?? getAsset('wallpaper_home');
  const previewResolutions = ['1080x1920', '1080x2160', '1080x2256', '1080x2280', '1080x2316', '1080x2340', '1080x2376', '1080x2400', '1080x2408', '1080x2460'];
  if (cover) {
    const ext = extOf(cover.name, 'jpg');
    for (const resolution of previewResolutions) {
      await addFileToZip(preview, `lockscreen/${resolution}/lockscreen_1.${ext}`, cover);
    }
  } else {
    preview.file('lockscreen/1080x2340/lockscreen_1.jpg', 'missing_preview_cover');
  }
  const previewBlob = await preview.generateAsync({ type: 'blob' });

  const themeLayer = new JSZip();
  const rootVersion = mapping?.versionKey.includes('4-6') ? '456' : '3.0';
  themeLayer.file(`${rootVersion}/1080P/${model.title}.itz`, await itzBlob.arrayBuffer());
  const themeLayerBlob = await themeLayer.generateAsync({ type: 'blob' });

  const outer = new JSZip();
  const distributionEntries: string[] = ['material.zip', 'preview.zip', `${model.title}.zip`];
  outer.file('material.zip', await materialBlob.arrayBuffer());
  outer.file('preview.zip', await previewBlob.arrayBuffer());
  outer.file(`${model.title}.zip`, await themeLayerBlob.arrayBuffer());
  const v2340 = getAsset('vivo_preview_video_2340');
  if (v2340) {
    await addFileToZip(outer, 'v-1080x2340.mp4', v2340);
    distributionEntries.push('v-1080x2340.mp4');
  }
  const v2460 = getAsset('vivo_preview_video_2460');
  if (v2460) {
    await addFileToZip(outer, 'v-1080x2460.mp4', v2460);
    distributionEntries.push('v-1080x2460.mp4');
  }
  const blob = await outer.generateAsync({ type: 'blob' });
  return { blob, distributionEntries };
}

export async function buildVendorPackage(
  model: UnifiedThemeModel,
  vendor: VendorId,
  enabledModules: ModuleId[],
  mapping?: VersionMapping,
  packageAllowlist?: string[]
): Promise<{ output: VendorPackageOutput; issues: ValidationIssue[] }> {
  const transformed = transformToVendorFiles(model, vendor, mapping);
  const smartIconApplied = await applySmartIcons(transformed.files, model, vendor, mapping);
  const files = smartIconApplied.files;
  const includedPaths = files.map((file) => file.path);
  const engine = createRuleEngine();
  const issues = validateByRule(engine, vendor, includedPaths, enabledModules);
  if (mapping?.moduleSuffixes.length) {
    issues.push({
      severity: 'warning',
      vendor,
      message: `已应用模块后缀兼容策略: ${mapping.moduleSuffixes.map((item) => `_${item}`).join(', ')}`,
      code: 'module_suffix_strategy',
      stepId: 'step-sample',
    });
  }
  for (const warning of smartIconApplied.warnings) {
    issues.push({ severity: 'warning', vendor, message: warning, code: 'smart_icon_warning', stepId: 'step-icons' });
  }
  if (vendor === 'vivo' && (mapping?.nestedZipDepth ?? 0) > 0) {
    issues.push({
      severity: 'warning',
      vendor,
      message: `检测到发行链路深度 ${mapping?.nestedZipDepth}，已自动输出多层发行结构。`,
      code: 'vivo_distribution_strategy',
      stepId: 'step-sample',
    });
  }

  let blob: Blob;
  let fileName = `${model.title}_${vendor}${EXT[vendor]}`;
  let packFormat: VendorPackageOutput['packFormat'] = 'single';
  if (vendor === 'vivo' && (mapping?.nestedZipDepth ?? 0) > 0) {
    const dist = await buildVivoDistributionBlob(model, files, mapping);
    blob = dist.blob;
    fileName = `${model.title}_${vendor}_distribution.zip`;
    packFormat = 'vivo-distribution';
    includedPaths.push(...dist.distributionEntries.map((item) => `dist/${item}`));
  } else {
    const zip = new JSZip();
    for (const file of files) {
      await addFileToZip(zip, file.path, file.content);
    }
    blob = await zip.generateAsync({ type: 'blob' });
  }
  issues.push(
    ...validateStrictPack({
      vendor,
      files,
      includedPaths,
      enabledModules,
      packFormat,
      mapping,
      packageAllowlist,
    })
  );

  return {
    output: {
      vendor,
      fileName,
      blob,
      includedPaths,
      warnings: issues.filter((issue) => issue.severity === 'warning').map((issue) => issue.message),
      strategy: transformed.strategy,
      packFormat,
    },
    issues,
  };
}

export async function buildAllPackages(
  model: UnifiedThemeModel,
  options: PackOptions
): Promise<{ outputs: VendorPackageOutput[]; report: ValidationReport }> {
  const outputs: VendorPackageOutput[] = [];
  const allIssues: ValidationIssue[] = [];

  for (const vendor of options.vendors) {
    const mapping = options.mappingByVendor?.[vendor];
    const { output, issues } = await buildVendorPackage(
      model,
      vendor,
      options.enabledModules,
      mapping,
      options.packageAllowlistByVendor?.[vendor]
    );
    outputs.push(output);
    allIssues.push(...issues);
  }

  return {
    outputs,
    report: {
      ok: allIssues.every((issue) => issue.severity !== 'error'),
      issues: allIssues,
    },
  };
}
