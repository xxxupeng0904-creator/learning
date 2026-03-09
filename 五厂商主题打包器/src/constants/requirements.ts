import type { AssetRequirement, ModuleId, RuleFileEntry, VendorId, VendorRule } from '../types/theme';

export const CORE_MODULES: ModuleId[] = ['preview', 'icons', 'lockscreen', 'wallpaper'];

export const ASSET_REQUIREMENTS: AssetRequirement[] = [
  {
    id: 'preview_cover',
    module: 'preview',
    label: '主题封面图',
    pathHint: 'preview/cover.jpg or picture/res/.../thumbnail.jpg',
    fileType: 'image',
    required: true,
    recommendedResolution: '1080x2340 或 1080x2400',
    formats: ['jpg', 'jpeg', 'png'],
  },
  {
    id: 'icon_main',
    module: 'icons',
    label: '主图标（示例）',
    pathHint: 'icons/com.android.settings.png',
    fileType: 'image',
    required: true,
    recommendedResolution: '192x192',
    formats: ['png', 'webp'],
  },
  {
    id: 'lockscreen_bg',
    module: 'lockscreen',
    label: '锁屏背景图',
    pathHint: 'lockscreen/.../lock_bg.jpg',
    fileType: 'image',
    required: true,
    recommendedResolution: '1080x2340+',
    formats: ['jpg', 'jpeg', 'png'],
  },
  {
    id: 'wallpaper_home',
    module: 'wallpaper',
    label: '桌面壁纸',
    pathHint: 'wallpaper/home_wallpaper.jpg',
    fileType: 'image',
    required: true,
    recommendedResolution: '1080x2340+',
    formats: ['jpg', 'jpeg', 'png'],
  },
  {
    id: 'wallpaper_lock',
    module: 'wallpaper',
    label: '锁屏壁纸',
    pathHint: 'wallpaper/lock_wallpaper.jpg',
    fileType: 'image',
    required: false,
    recommendedResolution: '1080x2340+',
    formats: ['jpg', 'jpeg', 'png'],
  },
  {
    id: 'vivo_preview_video_2340',
    module: 'preview',
    label: 'vivo 预览视频 1080x2340',
    pathHint: 'v-1080x2340.mp4',
    fileType: 'video',
    required: false,
    recommendedResolution: '1080x2340',
    formats: ['mp4'],
    notes: '用于 vivo 外层发行包根目录视频素材',
  },
  {
    id: 'vivo_preview_video_2460',
    module: 'preview',
    label: 'vivo 预览视频 1080x2460',
    pathHint: 'v-1080x2460.mp4',
    fileType: 'video',
    required: false,
    recommendedResolution: '1080x2460',
    formats: ['mp4'],
    notes: '用于 vivo 外层发行包根目录视频素材',
  },
];

function req(path: string, source: 'doc' | 'sample', notes?: string): RuleFileEntry {
  return { path, required: true, source, notes };
}

function opt(path: string, source: 'doc' | 'sample', notes?: string): RuleFileEntry {
  return { path, required: false, source, notes };
}

export const BASE_VENDOR_RULES: Record<VendorId, VendorRule> = {
  xiaomi: {
    vendor: 'xiaomi',
    versionLabel: 'HyperOS 3',
    rootFiles: [req('description.xml', 'sample'), opt('manifest.json', 'doc')],
    moduleFiles: {
      preview: [opt('preview/cover.jpg', 'doc')],
      icons: [req('icons/', 'sample')],
      lockscreen: [req('lockscreen/', 'sample')],
      wallpaper: [req('wallpaper/default_wallpaper.jpg', 'sample')],
    },
    conflictNotes: ['样本显示 root 含 framework-miui-res 与 framework-res，V1核心模块不阻塞该差异。'],
  },
  huawei: {
    vendor: 'huawei',
    versionLabel: 'HarmonyOS 5-6',
    rootFiles: [req('description.xml', 'sample'), opt('themeInfo.xml', 'doc')],
    moduleFiles: {
      preview: [req('preview/cover.jpg', 'sample')],
      icons: [req('icons/', 'sample')],
      lockscreen: [req('unlock/', 'sample', '样本优先使用 unlock 主目录')],
      wallpaper: [req('wallpaper/', 'sample')],
    },
    conflictNotes: ['文档中 lockscreen 目录与样本 unlock 目录冲突，V1按样本生成 unlock。'],
  },
  honor: {
    vendor: 'honor',
    versionLabel: 'MagicOS 10',
    rootFiles: [req('description.xml', 'sample'), opt('themeInfo.xml', 'doc')],
    moduleFiles: {
      preview: [req('preview/cover.jpg', 'sample')],
      icons: [req('icons/', 'sample')],
      lockscreen: [req('unlock/', 'sample')],
      wallpaper: [req('wallpaper/', 'sample')],
    },
    conflictNotes: ['荣耀样本与华为近似，但 launcher 包名差异后续通过扩展模块处理。'],
  },
  oppo: {
    vendor: 'oppo',
    versionLabel: 'ColorOS 12-16',
    rootFiles: [req('themeInfo.xml', 'sample'), opt('manifest.xml', 'doc')],
    moduleFiles: {
      preview: [req('picture/res/drawable-xxhdpi/preview_lock.jpg', 'sample')],
      icons: [req('icons/', 'sample')],
      lockscreen: [req('lockscreen/lockstyle', 'sample')],
      wallpaper: [opt('picture/res/drawable-xxhdpi/thumbnail.jpg', 'sample')],
    },
    conflictNotes: ['样本预览使用 picture/res 体系，不同于文档 preview 目录。'],
  },
  vivo: {
    vendor: 'vivo',
    versionLabel: 'OriginOS 3-5',
    rootFiles: [req('description.xml', 'sample'), opt('manifest.json', 'doc')],
    moduleFiles: {
      preview: [req('preview.zip', 'sample', '发行层必含 preview.zip')],
      icons: [req('icons/', 'sample')],
      lockscreen: [opt('lockscreen/', 'doc'), req('3.0/1080P/*.itz', 'sample')],
      wallpaper: [opt('material.zip', 'sample')],
    },
    conflictNotes: ['vivo 真实交付存在多层 zip，需先标准化解包再转换。'],
  },
};
