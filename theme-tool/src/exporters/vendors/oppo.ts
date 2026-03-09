import { createVendorExporter } from './factory';
import { oppoRules } from '../rules';

export const oppoExporter = createVendorExporter({
  id: 'oppo',
  name: 'OPPO ColorOS (.theme)',
  extension: '.theme',
  rules: oppoRules,
  lockscreenXmlPath: 'lockscreen/layout/main.xml',
  imageBasePath: 'lockscreen/res/drawable-xxhdpi/',
  lockscreenPackageName: 'com.oppo.lockscreen',
});
