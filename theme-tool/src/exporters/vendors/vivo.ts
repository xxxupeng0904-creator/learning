import { createVendorExporter } from './factory';
import { vivoRules } from '../rules';

export const vivoExporter = createVendorExporter({
  id: 'vivo',
  name: 'vivo OriginOS (.itz)',
  extension: '.itz',
  rules: vivoRules,
  lockscreenXmlPath: 'lockscreen/layout/main.xml',
  imageBasePath: 'lockscreen/res/drawable-xxhdpi/',
  lockscreenPackageName: 'com.vivo.lockscreen',
});
