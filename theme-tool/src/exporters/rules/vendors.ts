import type { VendorRuleSet } from './types';

export const xiaomiRules: VendorRuleSet = {
  vendor: 'xiaomi',
  displayName: '小米 HyperOS 3',
  packageExtension: '.mtz',
  requiredRootFiles: [
    { path: 'description.xml', required: true, description: '主题元数据配置' },
    { path: 'manifest.json', required: true, description: '主题模块清单' },
  ],
  commonModules: [
    { path: 'lockscreen/manifest.xml', required: true, description: '锁屏引擎配置' },
    { path: 'lockscreen/main.xml', required: true, description: '锁屏入口布局' },
    { path: 'lockscreen/AndroidManifest.xml', required: true, description: '锁屏模块清单' },
    { path: 'lockscreen/res/drawable-xxhdpi/', required: true, description: '锁屏图片资源目录' },
  ],
};

export const huaweiRules: VendorRuleSet = {
  vendor: 'huawei',
  displayName: '华为 HarmonyOS 5-6',
  packageExtension: '.hwt',
  requiredRootFiles: [
    { path: 'description.xml', required: true, description: '主题元数据配置' },
    { path: 'themeInfo.xml', required: true, description: '主题身份标识' },
  ],
  commonModules: [
    { path: 'lockscreen/manifest.xml', required: true, description: '锁屏引擎配置' },
    { path: 'lockscreen/layout/lockscreen_main.xml', required: true, description: '锁屏主布局' },
    { path: 'lockscreen/AndroidManifest.xml', required: true, description: '锁屏模块清单' },
  ],
};

export const honorRules: VendorRuleSet = {
  vendor: 'honor',
  displayName: '荣耀 MagicOS 10',
  packageExtension: '.hnt',
  requiredRootFiles: [
    { path: 'description.xml', required: true, description: '主题元数据配置' },
    { path: 'themeInfo.xml', required: true, description: '主题身份标识' },
  ],
  commonModules: [
    { path: 'preview/cover.jpg', required: true, description: '主题封面图' },
    { path: 'preview/icons_preview.jpg', required: true, description: '图标预览图' },
    { path: 'preview/lockscreen_preview.jpg', required: true, description: '锁屏预览图' },
    { path: 'preview/wallpaper_preview.jpg', required: true, description: '壁纸预览图' },
    { path: 'lockscreen/manifest.xml', required: true, description: '锁屏引擎配置' },
    { path: 'lockscreen/layout/lockscreen_main.xml', required: true, description: '锁屏主布局' },
  ],
};

export const oppoRules: VendorRuleSet = {
  vendor: 'oppo',
  displayName: 'OPPO ColorOS 15',
  packageExtension: '.theme',
  requiredRootFiles: [
    { path: 'themeInfo.xml', required: true, description: '主题核心身份配置' },
    { path: 'manifest.xml', required: true, description: '主题权限与资源清单' },
  ],
  commonModules: [
    { path: 'lockscreen/manifest.xml', required: true, description: '锁屏引擎配置' },
    { path: 'lockscreen/layout/main.xml', required: true, description: '锁屏主布局' },
    { path: 'lockscreen/AndroidManifest.xml', required: true, description: '锁屏模块清单' },
  ],
};

export const vivoRules: VendorRuleSet = {
  vendor: 'vivo',
  displayName: 'vivo OriginOS 5',
  packageExtension: '.itz',
  requiredRootFiles: [
    { path: 'theme.xml', required: true, description: '主题核心配置' },
    { path: 'manifest.json', required: true, description: '主题元数据清单' },
  ],
  commonModules: [
    { path: 'lockscreen/manifest.xml', required: true, description: '锁屏引擎配置' },
    { path: 'lockscreen/layout/main.xml', required: true, description: '锁屏主布局' },
    { path: 'lockscreen/AndroidManifest.xml', required: true, description: '锁屏模块清单' },
  ],
};
