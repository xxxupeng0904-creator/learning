import { createVendorExporter } from './factory';
import { xiaomiRules } from '../rules';

export const xiaomiExporter = createVendorExporter({
  id: 'xiaomi',
  name: '小米 MIUI/HyperOS (MAML)',
  extension: '.mtz',
  rules: xiaomiRules,
  lockscreenXmlPath: 'lockscreen/main.xml',
  imageBasePath: 'lockscreen/res/drawable-xxhdpi/',
  lockscreenPackageName: 'com.miui.maml.lockscreen',
});
