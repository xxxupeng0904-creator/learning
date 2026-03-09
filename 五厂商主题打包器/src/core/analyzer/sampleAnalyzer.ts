import { BASE_VENDOR_RULES } from '../../constants/requirements';
import type { AnalyzerFinding, AnalyzerReport, IconBreakdown, VendorId, VendorRule, VersionMapping } from '../../types/theme';
import { flattenBundlePaths, parseZipRecursively } from '../io/zipUtils';

function detectVendorByPath(path: string): VendorId | null {
  const lower = path.toLowerCase();
  if (lower.includes('/xiaomi/') || lower.endsWith('.mtz')) return 'xiaomi';
  if (lower.includes('/huawei/') || lower.endsWith('.hwt')) return 'huawei';
  if (lower.includes('/honor/') || lower.endsWith('.hnt')) return 'honor';
  if (lower.includes('/oppo/') || lower.endsWith('.theme')) return 'oppo';
  if (lower.includes('/vivo/') || lower.endsWith('.itz')) return 'vivo';
  return null;
}

function collectModules(paths: string[]): string[] {
  const modules = new Set<string>();
  paths.forEach((path) => {
    if (path.includes('icons/')) modules.add('icons');
    if (path.includes('unlock/') || path.includes('lockscreen/')) modules.add('lockscreen');
    if (path.includes('wallpaper/')) modules.add('wallpaper');
    if (path.includes('preview/') || path.includes('picture/res/')) modules.add('preview');
  });
  return [...modules];
}

function extractPackageName(path: string): string | null {
  const segments = path.split('>');
  const candidates: string[] = [];
  for (const segment of segments) {
    const trimmed = segment.trim();
    if (/\.(mtz|hwt|hnt|theme|itz|zip)$/i.test(trimmed)) {
      const parts = trimmed.split('/');
      const candidate = parts[parts.length - 1];
      if (candidate) candidates.push(candidate);
    }
  }
  if (!candidates.length) return null;
  const nonZip = candidates.filter((item) => !item.toLowerCase().endsWith('.zip'));
  return (nonZip[nonZip.length - 1] ?? candidates[candidates.length - 1]) || null;
}

function inferVersionKey(vendor: VendorId, packageName: string): string {
  if (vendor === 'xiaomi') {
    if (packageName.includes('澎湃OS3')) return 'HyperOS3';
    if (packageName.includes('澎湃OS')) return 'HyperOS';
  }
  if (vendor === 'oppo' || vendor === 'huawei') {
    const hit = packageName.match(/内销\.(\d+)\./);
    if (hit) return hit[1];
  }
  if (vendor === 'honor') {
    const hit = packageName.match(/内销\.(\d+)\./);
    if (hit) return `MagicOS-${hit[1]}`;
  }
  if (vendor === 'vivo') {
    if (packageName.includes('3.0')) return 'OriginOS3';
    if (packageName.includes('456')) return 'OriginOS4-6';
  }
  if (packageName.includes('小主题')) return 'small-theme';
  return 'unknown';
}

function inferLockscreenStyle(paths: string[]): VersionMapping['lockscreenStyle'] {
  const hasUnlock = paths.some((path) => path.includes('/unlock/'));
  const hasLockscreen = paths.some((path) => path.includes('/lockscreen/'));
  if (hasUnlock && hasLockscreen) return 'mixed';
  if (hasUnlock) return 'unlock';
  if (hasLockscreen) return 'lockscreen';
  return 'unknown';
}

function inferPreviewStyle(paths: string[]): VersionMapping['previewStyle'] {
  const hasPreview = paths.some((path) => path.includes('/preview/'));
  const hasPictureRes = paths.some((path) => path.includes('/picture/res/'));
  if (hasPreview && hasPictureRes) return 'mixed';
  if (hasPreview) return 'preview';
  if (hasPictureRes) return 'picture_res';
  return 'unknown';
}

function extractModuleSuffixes(paths: string[]): string[] {
  const suffixes = new Set<string>();
  paths.forEach((path) => {
    const parts = path.split('/');
    parts.forEach((part) => {
      const m = part.match(/_(\d{3})$/);
      if (m) suffixes.add(m[1]);
    });
  });
  return [...suffixes].sort();
}

function inferNestedZipDepth(paths: string[]): number {
  let maxDepth = 0;
  paths.forEach((path) => {
    const depth = (path.match(/\.zip>/gi) ?? []).length;
    if (depth > maxDepth) maxDepth = depth;
  });
  return maxDepth;
}

function isLikelyPackageName(value: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9_.]+$/.test(value) && value.includes('.');
}

function extractIconPackageName(path: string): string | null {
  const normalized = path.replace(/\\/g, '/').replace(/>/g, '/');
  const parts = normalized.split('/');
  const lower = normalized.toLowerCase();

  // OPPO / Xiaomi often use icons/fancy_icons/<pkg>/<pkg>.png
  const fancyIndex = parts.findIndex((item) => item.toLowerCase() === 'fancy_icons');
  if (fancyIndex >= 0 && parts[fancyIndex + 1] && isLikelyPackageName(parts[fancyIndex + 1])) {
    return parts[fancyIndex + 1];
  }

  // Common: icons/<pkg>.png
  const fileName = parts[parts.length - 1] ?? '';
  if (lower.includes('/icons/') && /\.(png|jpg|jpeg|webp)$/i.test(fileName)) {
    const base = fileName.replace(/\.[^.]+$/, '');
    if (isLikelyPackageName(base)) return base;
  }
  return null;
}

function isOfficialPackage(vendor: VendorId, packageName: string): boolean {
  const pkg = packageName.toLowerCase();
  if (pkg === 'android' || pkg.startsWith('com.android.')) return true;
  if (vendor === 'huawei') return pkg.startsWith('com.huawei.');
  if (vendor === 'honor') return pkg.startsWith('com.hihonor.') || pkg.startsWith('com.honor.');
  if (vendor === 'oppo') {
    return (
      pkg.startsWith('com.oppo.') ||
      pkg.startsWith('com.oplus.') ||
      pkg.startsWith('com.coloros.') ||
      pkg.startsWith('com.heytap.') ||
      pkg.startsWith('com.nearme.')
    );
  }
  if (vendor === 'vivo') return pkg.startsWith('com.vivo.') || pkg.startsWith('com.bbk.');
  if (vendor === 'xiaomi') return pkg.startsWith('com.miui.') || pkg.startsWith('com.xiaomi.');
  return false;
}

function buildIconBreakdown(groupedByVendor: Map<VendorId, string[]>): IconBreakdown[] {
  const result: IconBreakdown[] = [];
  groupedByVendor.forEach((paths, vendor) => {
    const iconPackages = new Set<string>();
    const hasDirectIcons = paths.some((path) => /(?:^|>)icons\//i.test(path));
    const hasNestedItzIcons = paths.some((path) => /\.itz>icons\//i.test(path));
    for (const path of paths) {
      const pkg = extractIconPackageName(path);
      if (pkg) iconPackages.add(pkg);
    }
    const official = [...iconPackages].filter((pkg) => isOfficialPackage(vendor, pkg)).sort();
    const thirdParty = [...iconPackages].filter((pkg) => !isOfficialPackage(vendor, pkg)).sort();
    let sourceLayerNote: string | undefined;
    if (vendor === 'vivo' && hasNestedItzIcons) {
      sourceLayerNote = '外层发行包未直接暴露 icons，图标来自内层 .itz。';
    } else if (!hasDirectIcons && hasNestedItzIcons) {
      sourceLayerNote = '图标主要来自内层主题包。';
    }
    result.push({
      vendor,
      officialCount: official.length,
      thirdPartyCount: thirdParty.length,
      officialSamples: official.slice(0, 12),
      thirdPartySamples: thirdParty.slice(0, 12),
      sourceLayerNote,
    });
  });
  return result.sort((a, b) => a.vendor.localeCompare(b.vendor));
}

function buildRuleFromFinding(vendor: VendorId, paths: string[]): VendorRule {
  const base = BASE_VENDOR_RULES[vendor];
  const conflictNotes = [...base.conflictNotes];
  if (vendor === 'huawei' || vendor === 'honor') {
    const hasUnlock = paths.some((path) => path.includes('unlock/'));
    const hasLockscreen = paths.some((path) => path.includes('lockscreen/'));
    if (hasUnlock && hasLockscreen) {
      conflictNotes.push('同包同时出现 unlock 与 lockscreen，建议按版本配置切换。');
    }
  }
  if (vendor === 'oppo') {
    const hasPicturePreview = paths.some((path) => path.includes('picture/res/'));
    if (hasPicturePreview) {
      conflictNotes.push('检测到 picture/res 预览体系，导出时优先按样本路径落盘。');
    }
  }
  return {
    ...base,
    conflictNotes,
  };
}

function buildVersionMappings(groupedByVendor: Map<VendorId, string[]>): VersionMapping[] {
  const mappings: VersionMapping[] = [];
  groupedByVendor.forEach((paths, vendor) => {
    const byPackage = new Map<string, string[]>();
    paths.forEach((path) => {
      const packageName = extractPackageName(path) ?? `${vendor}-unknown`;
      const list = byPackage.get(packageName) ?? [];
      list.push(path);
      byPackage.set(packageName, list);
    });

    byPackage.forEach((packagePaths, packageName) => {
      const versionKey = inferVersionKey(vendor, packageName);
      const lockscreenStyle = inferLockscreenStyle(packagePaths);
      const previewStyle = inferPreviewStyle(packagePaths);
      const moduleSuffixes = extractModuleSuffixes(packagePaths);
      const nestedZipDepth = inferNestedZipDepth(packagePaths);
      const notes: string[] = [];

      if (moduleSuffixes.length > 0) {
        notes.push(`检测到模块后缀: ${moduleSuffixes.map((item) => `_${item}`).join(', ')}`);
      }
      if (vendor === 'vivo' && nestedZipDepth > 0) {
        notes.push(`检测到多层发行链路: zip 嵌套深度 ${nestedZipDepth}`);
      }
      if (lockscreenStyle === 'mixed') {
        notes.push('同版本检测到 unlock/lockscreen 双形态');
      }
      if (previewStyle === 'mixed') {
        notes.push('同版本检测到 preview 与 picture/res 双形态');
      }

      mappings.push({
        vendor,
        packageName,
        versionKey,
        lockscreenStyle,
        previewStyle,
        moduleSuffixes,
        nestedZipDepth,
        notes,
      });
    });
  });
  return mappings.sort((a, b) => `${a.vendor}:${a.packageName}`.localeCompare(`${b.vendor}:${b.packageName}`));
}

function collectVendorPackageRoots(groupedByVendor: Map<VendorId, string[]>): Partial<Record<VendorId, string[]>> {
  const result: Partial<Record<VendorId, string[]>> = {};
  groupedByVendor.forEach((paths, vendor) => {
    const roots = new Set<string>();
    for (const path of paths) {
      const normalized = path.replace(/>/g, '/').replace(/\\/g, '/');
      const seg = normalized.split('/').find((item) => item.startsWith('com.'));
      if (seg) roots.add(seg.toLowerCase());
    }
    result[vendor] = [...roots].sort();
  });
  return result;
}

export async function analyzeSamplePackage(file: File): Promise<AnalyzerReport> {
  const parsed = await parseZipRecursively(file.name, file);
  const allPaths = flattenBundlePaths(parsed);

  const grouped = new Map<VendorId, string[]>();
  allPaths.forEach((path) => {
    const vendor = detectVendorByPath(path);
    if (!vendor) return;
    const list = grouped.get(vendor) ?? [];
    list.push(path);
    grouped.set(vendor, list);
  });

  const findings: AnalyzerFinding[] = [];
  const vendorRules: VendorRule[] = [];
  grouped.forEach((paths, vendor) => {
    const modules = collectModules(paths);
    findings.push({
      vendor,
      packageName: file.name,
      entryCount: paths.length,
      detectedModules: modules,
      notablePaths: paths.slice(0, 25),
    });
    vendorRules.push(buildRuleFromFinding(vendor, paths));
  });

  const versionMappings = buildVersionMappings(grouped);
  const iconBreakdown = buildIconBreakdown(grouped);
  const vendorPackageRoots = collectVendorPackageRoots(grouped);
  return { findings, vendorRules, versionMappings, iconBreakdown, vendorPackageRoots };
}
