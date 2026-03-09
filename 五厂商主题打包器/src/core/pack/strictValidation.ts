import type { ModuleId, ValidationIssue, VendorId, VersionMapping } from '../../types/theme';

type PackFormat = 'single' | 'vivo-distribution';

interface FileLike {
  path: string;
  content: string | Blob;
}

const DEPTH_LIMIT: Record<VendorId, number> = {
  xiaomi: 6,
  huawei: 6,
  honor: 6,
  oppo: 7,
  vivo: 8,
};

function hasPath(paths: string[], expected: string): boolean {
  return paths.includes(expected);
}

function hasPrefix(paths: string[], prefix: string): boolean {
  return paths.some((item) => item.startsWith(prefix));
}

function addIssue(
  issues: ValidationIssue[],
  severity: ValidationIssue['severity'],
  vendor: VendorId,
  message: string,
  code?: string,
  details?: string[],
  stepId?: string
) {
  issues.push({ severity, vendor, message, code, details, stepId });
}

function validatePathStructure(vendor: VendorId, paths: string[], issues: ValidationIssue[]) {
  const depthLimit = DEPTH_LIMIT[vendor];
  for (const path of paths) {
    if (!path) continue;
    if (path.startsWith('/') || path.startsWith('./') || path.includes('..') || path.includes('\\')) {
      addIssue(issues, 'error', vendor, `结构异常: 发现非法路径 "${path}"（应为 zip 根目录相对路径）`, 'illegal_path', [path], 'step-export');
    }
    const depth = path.split('/').filter(Boolean).length;
    if (depth > depthLimit) {
      addIssue(issues, 'warning', vendor, `结构提示: 路径层级过深 "${path}"（${depth} 层，建议 ≤ ${depthLimit}）`, 'path_depth', [path], 'step-export');
    }
  }
}

function validateModuleManifests(vendor: VendorId, paths: string[], enabledModules: ModuleId[], issues: ValidationIssue[]) {
  if (enabledModules.includes('icons') && !hasPath(paths, 'icons/AndroidManifest.xml')) {
    addIssue(issues, 'warning', vendor, '模块清单缺失: icons/AndroidManifest.xml 未生成', 'manifest_missing_icons', ['icons/AndroidManifest.xml'], 'step-icons');
  }
  if (enabledModules.includes('wallpaper') && !hasPath(paths, 'wallpaper/AndroidManifest.xml')) {
    addIssue(issues, 'warning', vendor, '模块清单缺失: wallpaper/AndroidManifest.xml 未生成', 'manifest_missing_wallpaper', ['wallpaper/AndroidManifest.xml'], 'step-assets');
  }
  if (enabledModules.includes('lockscreen') && !hasPrefix(paths, 'lockscreen/AndroidManifest.xml') && !hasPrefix(paths, 'unlock/lockscreen/AndroidManifest.xml')) {
    addIssue(issues, 'warning', vendor, '模块清单缺失: lockscreen AndroidManifest.xml 未生成', 'manifest_missing_lockscreen', [], 'step-assets');
  }
  const systemUiBase = vendor === 'xiaomi' ? 'systemUI' : 'com.android.systemui';
  if (hasPrefix(paths, `${systemUiBase}/res/`) && !hasPath(paths, `${systemUiBase}/AndroidManifest.xml`)) {
    addIssue(issues, 'warning', vendor, `模块清单缺失: ${systemUiBase}/AndroidManifest.xml 未生成`, 'manifest_missing_systemui', [`${systemUiBase}/AndroidManifest.xml`], 'step-assets');
  }
}

function validateVendorExclusivePackages(vendor: VendorId, paths: string[], issues: ValidationIssue[]) {
  const packageRoots = new Set(
    paths
      .map((item) => item.split('/')[0] ?? '')
      .filter((item) => item.startsWith('com.') || item === 'launcher' || item === 'systemUI')
  );
  const entries = [...packageRoots];
  if (vendor === 'honor') {
    if (entries.some((item) => item.startsWith('com.huawei.'))) {
      addIssue(issues, 'error', vendor, '专属 app 误投: 荣耀包内出现华为专属包名（com.huawei.*）', 'exclusive_mismatch', ['com.huawei.*'], 'step-export');
    }
  }
  if (vendor === 'huawei') {
    if (entries.some((item) => item.startsWith('com.hihonor.'))) {
      addIssue(issues, 'error', vendor, '专属 app 误投: 华为包内出现荣耀专属包名（com.hihonor.*）', 'exclusive_mismatch', ['com.hihonor.*'], 'step-export');
    }
  }
  if (vendor === 'oppo') {
    if (entries.some((item) => item.startsWith('com.huawei.') || item.startsWith('com.hihonor.') || item.startsWith('com.vivo.'))) {
      addIssue(issues, 'warning', vendor, '专属 app 误投风险: OPPO 包内出现其他厂商系统包名', 'exclusive_mismatch', [], 'step-export');
    }
  }
  if (vendor === 'xiaomi') {
    if (entries.some((item) => item.startsWith('com.huawei.') || item.startsWith('com.hihonor.') || item.startsWith('com.vivo.'))) {
      addIssue(issues, 'warning', vendor, '专属 app 误投风险: 小米包内出现其他厂商系统包名', 'exclusive_mismatch', [], 'step-export');
    }
  }
}

function isCommonPackageRoot(root: string): boolean {
  return (
    root.startsWith('com.android.') ||
    root.startsWith('com.google.') ||
    root.startsWith('com.qualcomm.') ||
    root.startsWith('com.mediatek.')
  );
}

function validatePackageAllowlist(vendor: VendorId, paths: string[], packageAllowlist: string[] | undefined, issues: ValidationIssue[]) {
  if (!packageAllowlist?.length) return;
  const allow = new Set(packageAllowlist.map((item) => item.toLowerCase()));
  const packageRoots = new Set(
    paths
      .map((item) => item.split('/')[0] ?? '')
      .filter((item) => item.startsWith('com.'))
      .map((item) => item.toLowerCase())
  );
  const nonWhitelisted = [...packageRoots].filter((root) => !allow.has(root) && !isCommonPackageRoot(root));
  if (nonWhitelisted.length) {
    addIssue(
      issues,
      'warning',
      vendor,
      `专属 app 误投风险: 检测到非样本白名单包名 ${nonWhitelisted.slice(0, 6).join(', ')}`,
      'allowlist_mismatch',
      nonWhitelisted,
      'step-export'
    );
  }
}

function validateTextEncoding(vendor: VendorId, files: FileLike[], issues: ValidationIssue[]) {
  for (const file of files) {
    if (typeof file.content !== 'string') continue;
    const lower = file.path.toLowerCase();
    if (!lower.endsWith('.xml') && !lower.endsWith('.json')) continue;
    const text = file.content;
    if (text.charCodeAt(0) === 0xfeff) {
      addIssue(issues, 'error', vendor, `编码异常: ${file.path} 含 BOM，请使用 UTF-8 无 BOM`, 'encoding_bom', [file.path], 'step-export');
    }
    if (text.includes('\ufffd')) {
      addIssue(issues, 'warning', vendor, `编码风险: ${file.path} 包含异常替换字符（可能存在乱码）`, 'encoding_replacement_char', [file.path], 'step-export');
    }
    if (lower.endsWith('.xml') && !/encoding=["']utf-8["']/i.test(text.slice(0, 120))) {
      addIssue(issues, 'warning', vendor, `编码提示: ${file.path} XML 头未显式声明 UTF-8`, 'encoding_xml_header', [file.path], 'step-export');
    }
  }
}

function validateVivoDistribution(
  vendor: VendorId,
  includedPaths: string[],
  packFormat: PackFormat,
  mapping: VersionMapping | undefined,
  issues: ValidationIssue[]
) {
  if (vendor !== 'vivo') return;
  if (mapping && mapping.nestedZipDepth > 0 && packFormat !== 'vivo-distribution') {
    addIssue(issues, 'error', vendor, '结构异常: 检测到多层发行映射，但未输出 vivo distribution 包', 'vivo_distribution_missing', [], 'step-sample');
    return;
  }
  if (packFormat !== 'vivo-distribution') return;
  for (const entry of ['dist/material.zip', 'dist/preview.zip']) {
    if (!hasPath(includedPaths, entry)) {
      addIssue(issues, 'error', vendor, `结构异常: vivo 发行层缺少 ${entry.replace('dist/', '')}`, 'vivo_distribution_entry_missing', [entry], 'step-export');
    }
  }
}

export function validateStrictPack(params: {
  vendor: VendorId;
  files: FileLike[];
  includedPaths: string[];
  enabledModules: ModuleId[];
  packFormat: PackFormat;
  mapping?: VersionMapping;
  packageAllowlist?: string[];
}): ValidationIssue[] {
  const { vendor, files, includedPaths, enabledModules, packFormat, mapping, packageAllowlist } = params;
  const issues: ValidationIssue[] = [];
  validatePathStructure(vendor, includedPaths, issues);
  validateModuleManifests(vendor, includedPaths, enabledModules, issues);
  validateVendorExclusivePackages(vendor, includedPaths, issues);
  validatePackageAllowlist(vendor, includedPaths, packageAllowlist, issues);
  validateTextEncoding(vendor, files, issues);
  validateVivoDistribution(vendor, includedPaths, packFormat, mapping, issues);
  return issues;
}
