import type { ModuleId, UnifiedThemeModel, VendorId, VersionMapping } from '../../types/theme';

export interface GeneratedFile {
  path: string;
  content: string | Blob;
}

export interface TransformResult {
  files: GeneratedFile[];
  strategy: string;
}

function xmlHeader(): string {
  return '<?xml version="1.0" encoding="utf-8"?>';
}

function sanitizeHex(input: string, fallback: string): string {
  const value = input.trim();
  const full = /^#?[0-9a-fA-F]{6}$/;
  if (!full.test(value)) return fallback;
  return value.startsWith('#') ? value : `#${value}`;
}

function darkenHex(hex: string, ratio = 0.18): string {
  const n = sanitizeHex(hex, '#1f2a44').replace('#', '');
  const r = Math.max(0, Math.round(parseInt(n.slice(0, 2), 16) * (1 - ratio)));
  const g = Math.max(0, Math.round(parseInt(n.slice(2, 4), 16) * (1 - ratio)));
  const b = Math.max(0, Math.round(parseInt(n.slice(4, 6), 16) * (1 - ratio)));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function sanitizeNumber(input: number, fallback: number, min: number, max: number): number {
  if (!Number.isFinite(input)) return fallback;
  return Math.max(min, Math.min(max, Math.round(input)));
}

function safeFileName(name: string): string {
  return name.replace(/[^\w\-.]+/g, '_');
}

function findAsset(model: UnifiedThemeModel, id: string): File | undefined {
  return model.assets.find((asset) => asset.requirementId === id)?.file;
}

function rootFiles(vendor: VendorId, model: UnifiedThemeModel): GeneratedFile[] {
  if (vendor === 'xiaomi') {
    return [
      {
        path: 'description.xml',
        content: `${xmlHeader()}\n<Theme><title>${model.title}</title><author>${model.author}</author><version>${model.version}</version></Theme>`,
      },
    ];
  }
  if (vendor === 'oppo') {
    return [
      {
        path: 'themeInfo.xml',
        content: `${xmlHeader()}\n<ThemeInfo><name>${model.title}</name><author>${model.author}</author><version>${model.version}</version></ThemeInfo>`,
      },
      {
        path: 'manifest.xml',
        content: `${xmlHeader()}\n<manifest><modules><module name="core" /></modules></manifest>`,
      },
    ];
  }
  if (vendor === 'vivo') {
    return [
      {
        path: 'description.xml',
        content: `${xmlHeader()}\n<theme><name>${model.title}</name><author>${model.author}</author><version>${model.version}</version></theme>`,
      },
    ];
  }
  return [
    {
      path: 'description.xml',
      content: `${xmlHeader()}\n<Theme><name>${model.title}</name><author>${model.author}</author><version>${model.version}</version></Theme>`,
    },
  ];
}

function previewPath(vendor: VendorId, inputName: string, mapping?: VersionMapping): string {
  const name = safeFileName(inputName);
  if (vendor === 'oppo' && mapping?.previewStyle === 'picture_res') {
    if (name.includes('icons_preview')) return 'picture/res/drawable-xxhdpi/preview_icons.jpg';
    if (name.includes('wallpaper_preview')) return 'picture/res/drawable-xxhdpi/preview_home.jpg';
    if (name.includes('cover')) return 'picture/res/drawable-xxhdpi/thumbnail.jpg';
    return 'picture/res/drawable-xxhdpi/preview_lock.jpg';
  }
  if (vendor === 'oppo') return `preview/${name}`;
  return `preview/${name}`;
}

function lockscreenBase(vendor: VendorId, mapping?: VersionMapping): string {
  if ((vendor === 'huawei' || vendor === 'honor') && mapping?.lockscreenStyle === 'lockscreen') {
    return 'lockscreen';
  }
  if (vendor === 'huawei' || vendor === 'honor') return 'unlock/lockscreen';
  if (vendor === 'oppo') return 'lockscreen/lockstyle';
  return 'lockscreen';
}

function detectStrategy(vendor: VendorId, mapping?: VersionMapping): string {
  if (!mapping) return `${vendor}:default`;
  return `${vendor}:${mapping.versionKey}:lock=${mapping.lockscreenStyle}:preview=${mapping.previewStyle}:zipDepth=${mapping.nestedZipDepth}`;
}

function appendSystemUiThemeFiles(files: GeneratedFile[], model: UnifiedThemeModel, vendor: VendorId) {
  if (!model.systemUiTheme.enabled) return;
  const primary = sanitizeHex(model.systemUiTheme.primary, '#6ca4ff');
  const accent = sanitizeHex(model.systemUiTheme.accent, '#7c85ff');
  const surface = sanitizeHex(model.systemUiTheme.surface, '#1d2a4b');
  const text = sanitizeHex(model.systemUiTheme.text, '#f1f6ff');
  const warning = sanitizeHex(model.systemUiTheme.warning, '#efb45e');
  const danger = sanitizeHex(model.systemUiTheme.danger, '#e17482');
  const cornerRadius = sanitizeNumber(model.systemUiTheme.cornerRadius, 18, 0, 48);
  const tileRadius = sanitizeNumber(model.systemUiTheme.tileRadius, 16, 0, 48);
  const textSize = sanitizeNumber(model.systemUiTheme.textSize, 14, 10, 24);

  const base = vendor === 'xiaomi' ? 'systemUI' : 'com.android.systemui';
  const dayXml = [
    xmlHeader(),
    '<resources>',
    `  <color name="theme_primary">${primary}</color>`,
    `  <color name="theme_accent">${accent}</color>`,
    `  <color name="theme_surface">${surface}</color>`,
    `  <color name="theme_text">${text}</color>`,
    `  <color name="theme_warning">${warning}</color>`,
    `  <color name="theme_danger">${danger}</color>`,
    '</resources>',
  ].join('\n');
  const nightXml = [
    xmlHeader(),
    '<resources>',
    `  <color name="theme_primary">${darkenHex(primary, 0.24)}</color>`,
    `  <color name="theme_accent">${darkenHex(accent, 0.24)}</color>`,
    `  <color name="theme_surface">${darkenHex(surface, 0.22)}</color>`,
    `  <color name="theme_text">${text}</color>`,
    `  <color name="theme_warning">${warning}</color>`,
    `  <color name="theme_danger">${danger}</color>`,
    '</resources>',
  ].join('\n');

  const dimensXml = [
    xmlHeader(),
    '<resources>',
    `  <dimen name="theme_corner_radius">${cornerRadius}dp</dimen>`,
    `  <dimen name="theme_tile_corner_radius">${tileRadius}dp</dimen>`,
    `  <dimen name="theme_text_size">${textSize}sp</dimen>`,
    '</resources>',
  ].join('\n');

  const stylesXml = [
    xmlHeader(),
    '<resources>',
    '  <style name="Theme.SystemUi.Unified">',
    `    <item name="colorPrimary">${primary}</item>`,
    `    <item name="colorAccent">${accent}</item>`,
    `    <item name="android:textColor">${text}</item>`,
    '  </style>',
    '</resources>',
  ].join('\n');

  files.push({ path: `${base}/res/values/colors.xml`, content: dayXml });
  files.push({ path: `${base}/res/values-night/colors.xml`, content: nightXml });
  files.push({ path: `${base}/res/values/dimens.xml`, content: dimensXml });
  files.push({ path: `${base}/res/values/styles.xml`, content: stylesXml });
  files.push({
    path: `${base}/AndroidManifest.xml`,
    content: `${xmlHeader()}\n<manifest><package>${base}</package><version>1</version></manifest>`,
  });
}

function systemAppPackageName(vendor: VendorId, module: 'settings' | 'dialer' | 'messages' | 'gallery'): string {
  if (module === 'settings') return 'com.android.settings';
  if (module === 'messages') return 'com.android.mms';
  if (module === 'gallery') {
    if (vendor === 'huawei') return 'com.huawei.gallery';
    if (vendor === 'honor') return 'com.hihonor.gallery';
    return 'com.android.gallery3d';
  }
  if (vendor === 'oppo') return 'com.android.incallui';
  if (vendor === 'xiaomi') return 'com.android.incallui';
  return 'com.android.incallui';
}

function appendSystemAppModuleFiles(files: GeneratedFile[], model: UnifiedThemeModel, vendor: VendorId) {
  const enabled = model.systemAppModules;
  const modules: Array<'settings' | 'dialer' | 'messages' | 'gallery'> = ['settings', 'dialer', 'messages', 'gallery'];
  for (const module of modules) {
    if (!enabled[module]) continue;
    const pkg = systemAppPackageName(vendor, module);
    const primary = sanitizeHex(model.systemUiTheme.primary, '#6ca4ff');
    const surface = sanitizeHex(model.systemUiTheme.surface, '#1d2a4b');
    const text = sanitizeHex(model.systemUiTheme.text, '#f1f6ff');
    const colorsXml = [
      xmlHeader(),
      '<resources>',
      `  <color name="module_primary">${primary}</color>`,
      `  <color name="module_surface">${surface}</color>`,
      `  <color name="module_text">${text}</color>`,
      '</resources>',
    ].join('\n');
    const stylesXml = [
      xmlHeader(),
      '<resources>',
      `  <style name="Theme.${pkg}.Overlay">`,
      '    <item name="android:windowBackground">@color/module_surface</item>',
      '    <item name="android:textColor">@color/module_text</item>',
      '  </style>',
      '</resources>',
    ].join('\n');
    const manifestXml = [
      xmlHeader(),
      '<manifest>',
      `  <package>${pkg}</package>`,
      '  <version>1</version>',
      '</manifest>',
    ].join('\n');
    files.push({ path: `${pkg}/res/values/colors.xml`, content: colorsXml });
    files.push({ path: `${pkg}/res/values/styles.xml`, content: stylesXml });
    files.push({ path: `${pkg}/AndroidManifest.xml`, content: manifestXml });
  }
}

function appendOppoSuffixMirrors(files: GeneratedFile[], mapping?: VersionMapping) {
  if (!mapping?.moduleSuffixes.length) return;
  const suffix = mapping.moduleSuffixes[0];
  const mirrored: GeneratedFile[] = [];
  for (const file of files) {
    if (file.path.startsWith('icons/')) {
      mirrored.push({ path: file.path.replace(/^icons\//, `icons_${suffix}/`), content: file.content });
    }
    if (file.path.startsWith('lockscreen/')) {
      mirrored.push({ path: file.path.replace(/^lockscreen\//, `lockscreen_${suffix}/`), content: file.content });
    }
    if (file.path.startsWith('wallpaper/')) {
      mirrored.push({ path: file.path.replace(/^wallpaper\//, `wallpaper_${suffix}/`), content: file.content });
    }
    if (file.path.startsWith('picture/')) {
      mirrored.push({ path: file.path.replace(/^picture\//, `picture_${suffix}/`), content: file.content });
    }
  }
  files.push(...mirrored);
}

export function transformToVendorFiles(
  model: UnifiedThemeModel,
  vendor: VendorId,
  mapping?: VersionMapping
): TransformResult {
  const files: GeneratedFile[] = [...rootFiles(vendor, model)];
  const strategy = detectStrategy(vendor, mapping);

  const enabled = new Set<ModuleId>(model.modules);
  if (enabled.has('preview')) {
    const cover = findAsset(model, 'preview_cover') ?? findAsset(model, 'wallpaper_home') ?? findAsset(model, 'lockscreen_bg');
    const iconPreview = findAsset(model, 'icon_main');
    const wallpaperPreview = findAsset(model, 'wallpaper_home') ?? findAsset(model, 'lockscreen_bg');
    const lockscreenPreview = findAsset(model, 'lockscreen_bg') ?? findAsset(model, 'wallpaper_home');
    if (cover) files.push({ path: previewPath(vendor, 'cover.jpg', mapping), content: cover });
    if (iconPreview) files.push({ path: previewPath(vendor, 'icons_preview.jpg', mapping), content: iconPreview });
    if (wallpaperPreview) files.push({ path: previewPath(vendor, 'wallpaper_preview.jpg', mapping), content: wallpaperPreview });
    if (lockscreenPreview) files.push({ path: previewPath(vendor, 'lockscreen_preview.jpg', mapping), content: lockscreenPreview });
  }
  if (enabled.has('icons')) {
    const icon = findAsset(model, 'icon_main');
    if (icon) {
      files.push({ path: `icons/com.android.settings.${icon.name.split('.').pop() ?? 'png'}`, content: icon });
      // OPPO versions may include suffixed module naming, keep a mirrored icon to increase compatibility.
      if (vendor === 'oppo' && mapping?.moduleSuffixes.length) {
        const suffix = mapping.moduleSuffixes[0];
        files.push({
          path: `icons/com.android.settings_${suffix}.${icon.name.split('.').pop() ?? 'png'}`,
          content: icon,
        });
      }
    }
    files.push({
      path: 'icons/appfilter.xml',
      content: `${xmlHeader()}\n<resources><item component="ComponentInfo{com.android.settings/com.android.settings.Settings}" drawable="com.android.settings" /></resources>`,
    });
    files.push({
      path: 'icons/AndroidManifest.xml',
      content: `${xmlHeader()}\n<manifest><package>icons</package><version>1</version></manifest>`,
    });
  }
  if (enabled.has('lockscreen')) {
    const lockBase = lockscreenBase(vendor, mapping);
    const bg = findAsset(model, 'lockscreen_bg');
    files.push({
      path: `${lockBase}/manifest.xml`,
      content: `${xmlHeader()}\n<manifest><version>1</version><name>${model.title}</name></manifest>`,
    });
    files.push({
      path: `${lockBase}/AndroidManifest.xml`,
      content: `${xmlHeader()}\n<manifest><package>${lockBase.replace(/\//g, '.')}</package><version>1</version></manifest>`,
    });
    if (bg) files.push({ path: `${lockBase}/lock_bg.${bg.name.split('.').pop() ?? 'jpg'}`, content: bg });
  }
  if (enabled.has('wallpaper')) {
    const home = findAsset(model, 'wallpaper_home');
    const lock = findAsset(model, 'wallpaper_lock');
    if (home) files.push({ path: 'wallpaper/home_wallpaper.jpg', content: home });
    if (lock) files.push({ path: 'wallpaper/lock_wallpaper.jpg', content: lock });
    files.push({
      path: vendor === 'oppo' ? 'wallpaper/wallpaper_config.xml' : 'wallpaper/wallpaper_info.xml',
      content: `${xmlHeader()}\n<wallpaper><type>static</type></wallpaper>`,
    });
    files.push({
      path: 'wallpaper/AndroidManifest.xml',
      content: `${xmlHeader()}\n<manifest><package>wallpaper</package><version>1</version></manifest>`,
    });
  }

  if (vendor === 'oppo') {
    appendOppoSuffixMirrors(files, mapping);
  }
  appendSystemUiThemeFiles(files, model, vendor);
  appendSystemAppModuleFiles(files, model, vendor);

  return { files, strategy };
}
