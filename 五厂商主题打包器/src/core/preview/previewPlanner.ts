import type { UnifiedThemeModel, VendorId, VersionMapping } from '../../types/theme';

export interface PreviewPlanItem {
  vendor: VendorId;
  key: 'cover' | 'icons' | 'wallpaper' | 'lockscreen';
  outputPath: string;
  sourceRequirementId?: string;
  sourceFileName?: string;
  fallbackUsed: boolean;
}

function outputPathFor(
  vendor: VendorId,
  key: PreviewPlanItem['key'],
  mapping?: VersionMapping
): string {
  if (vendor === 'oppo' && mapping?.previewStyle === 'picture_res') {
    if (key === 'cover') return 'picture/res/drawable-xxhdpi/thumbnail.jpg';
    if (key === 'icons') return 'picture/res/drawable-xxhdpi/preview_icons.jpg';
    if (key === 'wallpaper') return 'picture/res/drawable-xxhdpi/preview_home.jpg';
    return 'picture/res/drawable-xxhdpi/preview_lock.jpg';
  }
  if (key === 'cover') return 'preview/cover.jpg';
  if (key === 'icons') return 'preview/icons_preview.jpg';
  if (key === 'wallpaper') return 'preview/wallpaper_preview.jpg';
  return 'preview/lockscreen_preview.jpg';
}

function pickAsset(
  model: UnifiedThemeModel,
  requirementChain: string[]
): { requirementId?: string; fileName?: string; fallbackUsed: boolean } {
  for (let i = 0; i < requirementChain.length; i += 1) {
    const requirementId = requirementChain[i];
    const asset = model.assets.find((item) => item.requirementId === requirementId);
    if (asset) {
      return {
        requirementId,
        fileName: asset.file.name,
        fallbackUsed: i > 0,
      };
    }
  }
  return { fallbackUsed: false };
}

export function buildPreviewPlan(
  model: UnifiedThemeModel,
  vendors: VendorId[],
  mappingByVendor: Partial<Record<VendorId, VersionMapping>>
): PreviewPlanItem[] {
  const plans: PreviewPlanItem[] = [];
  for (const vendor of vendors) {
    const mapping = mappingByVendor[vendor];
    const cover = pickAsset(model, ['preview_cover', 'wallpaper_home', 'lockscreen_bg']);
    const icons = pickAsset(model, ['icon_main']);
    const wallpaper = pickAsset(model, ['wallpaper_home', 'lockscreen_bg']);
    const lockscreen = pickAsset(model, ['lockscreen_bg', 'wallpaper_home']);
    const set: Array<{ key: PreviewPlanItem['key']; source: ReturnType<typeof pickAsset> }> = [
      { key: 'cover', source: cover },
      { key: 'icons', source: icons },
      { key: 'wallpaper', source: wallpaper },
      { key: 'lockscreen', source: lockscreen },
    ];
    for (const item of set) {
      plans.push({
        vendor,
        key: item.key,
        outputPath: outputPathFor(vendor, item.key, mapping),
        sourceRequirementId: item.source.requirementId,
        sourceFileName: item.source.fileName,
        fallbackUsed: item.source.fallbackUsed,
      });
    }
  }
  return plans;
}
