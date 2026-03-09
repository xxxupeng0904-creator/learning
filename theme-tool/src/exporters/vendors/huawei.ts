import { createVendorExporter } from './factory';
import { huaweiRules } from '../rules';

export const huaweiExporter = createVendorExporter({
  id: 'huawei',
  name: '华为 HarmonyOS (.hwt)',
  extension: '.hwt',
  rules: huaweiRules,
  lockscreenXmlPath: 'lockscreen/layout/lockscreen_main.xml',
  imageBasePath: 'lockscreen/res/drawable-xxhdpi/',
  lockscreenPackageName: 'com.huawei.android.lockscreen',
});
