import { createVendorExporter } from './factory';
import { honorRules } from '../rules';

export const honorExporter = createVendorExporter({
  id: 'honor',
  name: '荣耀 MagicOS (.hnt)',
  extension: '.hnt',
  rules: honorRules,
  lockscreenXmlPath: 'lockscreen/layout/lockscreen_main.xml',
  imageBasePath: 'lockscreen/res/drawable-xxhdpi/',
  lockscreenPackageName: 'com.hihonor.android.lockscreen',
  additionalFiles: {
    // 荣耀要求 preview 目录存在，这里提供占位图避免结构缺失。
    'preview/cover.jpg': '',
    'preview/icons_preview.jpg': '',
    'preview/lockscreen_preview.jpg': '',
    'preview/wallpaper_preview.jpg': '',
  },
});

export const honorPreviewPlaceholderBlob = new Blob(['placeholder'], { type: 'image/jpeg' });
