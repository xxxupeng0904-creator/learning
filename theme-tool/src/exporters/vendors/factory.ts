import type { Animation, Layer, LockscreenConfig } from '../../types';
import { createMamlXml, validateMamlExport } from '../core/maml';
import {
  buildAndroidManifestXml,
  buildLockscreenManifestXml,
  buildRootMetadata,
  xmlHeader,
} from '../core/templates';
import type { VendorId, VendorRuleSet } from '../rules';
import type { ExportOutput, ExportPackageResult, PlatformExporter } from '../types';

type FactoryOptions = {
  id: VendorId;
  name: string;
  extension: string;
  rules: VendorRuleSet;
  lockscreenXmlPath: string;
  imageBasePath: string;
  lockscreenPackageName: string;
  additionalFiles?: Record<string, string>;
};

function lockscreenLayoutPath(vendor: VendorId): string {
  if (vendor === 'xiaomi') return 'lockscreen/main.xml';
  if (vendor === 'huawei' || vendor === 'honor') return 'lockscreen/layout/lockscreen_main.xml';
  return 'lockscreen/layout/main.xml';
}

function buildPackageFiles(
  vendor: VendorId,
  xml: string,
  lockscreenXmlPath: string,
  packageName: string,
  additionalFiles: Record<string, string>
) {
  const rootMeta = buildRootMetadata(vendor);
  const lockscreenManifestPath = 'lockscreen/manifest.xml';
  const lockscreenLayout = lockscreenLayoutPath(vendor);
  const files: Array<{ path: string; content: string; required: boolean }> = [];

  for (const [path, content] of Object.entries(rootMeta)) {
    files.push({ path, content, required: true });
  }

  files.push({
    path: lockscreenManifestPath,
    content: buildLockscreenManifestXml(vendor),
    required: true,
  });
  files.push({
    path: lockscreenLayout,
    content: xml,
    required: true,
  });
  files.push({
    path: lockscreenXmlPath,
    content: xml,
    required: true,
  });
  files.push({
    path: 'lockscreen/res/values/colors.xml',
    content: `${xmlHeader()}\n<resources>\n  <color name="lockscreen_text">#FFFFFFFF</color>\n</resources>`,
    required: true,
  });
  files.push({
    path: 'lockscreen/res/values/dimens.xml',
    content: `${xmlHeader()}\n<resources>\n  <dimen name="lockscreen_text_size">36sp</dimen>\n</resources>`,
    required: true,
  });
  files.push({
    path: 'lockscreen/AndroidManifest.xml',
    content: buildAndroidManifestXml(packageName),
    required: true,
  });
  files.push({
    path: 'lockscreen/res/drawable-xxhdpi/.keep',
    content: '',
    required: false,
  });

  for (const [path, content] of Object.entries(additionalFiles)) {
    files.push({ path, content, required: true });
  }

  return files;
}

export function createVendorExporter(options: FactoryOptions): PlatformExporter {
  return {
    id: options.id,
    name: options.name,
    fileExtension: options.extension,
    getRules() {
      return options.rules;
    },
    validate(layers: Layer[], animations: Animation[], config: LockscreenConfig) {
      return validateMamlExport(layers, animations, config);
    },
    generateXmlWithValidation(
      layers: Layer[],
      animations: Animation[],
      config: LockscreenConfig
    ): ExportOutput {
      const validation = validateMamlExport(layers, animations, config);
      const xml = createMamlXml(layers, animations, config);
      return { xml, validation };
    },
    generateXml(layers: Layer[], animations: Animation[], config: LockscreenConfig): string {
      return this.generateXmlWithValidation(layers, animations, config).xml;
    },
    buildPackage(layers: Layer[], animations: Animation[], config: LockscreenConfig): ExportPackageResult {
      const output = this.generateXmlWithValidation(layers, animations, config);
      const files = buildPackageFiles(
        options.id,
        output.xml,
        options.lockscreenXmlPath,
        options.lockscreenPackageName,
        options.additionalFiles ?? {}
      );
      return {
        files,
        validation: output.validation,
        suggestedFileName: `theme-${options.id}`,
        imageBasePath: options.imageBasePath,
      };
    },
  };
}
