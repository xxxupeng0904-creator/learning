import type { VendorId } from '../rules';

function nowVersion(): string {
  const date = new Date();
  return `${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}`;
}

function randomId(prefix: string): string {
  return `${prefix}.${Math.random().toString(36).slice(2, 10)}`;
}

export function xmlHeader(): string {
  return '<?xml version="1.0" encoding="utf-8"?>';
}

export function buildRootMetadata(vendor: VendorId): Record<string, string> {
  const version = nowVersion();
  const id = randomId(`theme.${vendor}`);

  if (vendor === 'xiaomi') {
    return {
      'description.xml': `${xmlHeader()}
<Theme>
  <title>Generated Theme</title>
  <author>Theme Tool</author>
  <version>${version}</version>
</Theme>`,
      'manifest.json': JSON.stringify(
        {
          id,
          vendor: 'xiaomi',
          version,
          modules: ['lockscreen'],
          signed: false,
        },
        null,
        2
      ),
    };
  }

  if (vendor === 'vivo') {
    return {
      'theme.xml': `${xmlHeader()}
<theme>
  <id>${id}</id>
  <name>Generated Theme</name>
  <author>Theme Tool</author>
  <version>${version}</version>
</theme>`,
      'manifest.json': JSON.stringify(
        {
          id,
          vendor: 'vivo',
          version,
          modules: ['lockscreen'],
          signed: false,
        },
        null,
        2
      ),
    };
  }

  if (vendor === 'oppo') {
    return {
      'themeInfo.xml': `${xmlHeader()}
<ThemeInfo>
  <id>${id}</id>
  <name>Generated Theme</name>
  <author>Theme Tool</author>
  <version>${version}</version>
</ThemeInfo>`,
      'manifest.xml': `${xmlHeader()}
<manifest>
  <vendor>oppo</vendor>
  <version>${version}</version>
  <modules>
    <module name="lockscreen" />
  </modules>
</manifest>`,
    };
  }

  return {
    'description.xml': `${xmlHeader()}
<Theme>
  <name>Generated Theme</name>
  <author>Theme Tool</author>
  <version>${version}</version>
  <vendor>${vendor}</vendor>
  <modules>
    <module name="lockscreen" />
  </modules>
</Theme>`,
    'themeInfo.xml': `${xmlHeader()}
<ThemeInfo>
  <id>${id}</id>
  <type>lockscreen</type>
  <version>${version}</version>
</ThemeInfo>`,
  };
}

export function buildLockscreenManifestXml(vendor: VendorId): string {
  return `${xmlHeader()}
<manifest>
  <engine>${vendor === 'xiaomi' ? 'MAML' : 'LockscreenEngine'}</engine>
  <version>1</version>
  <entry>${vendor === 'xiaomi' ? 'main.xml' : 'layout/main.xml'}</entry>
</manifest>`;
}

export function buildAndroidManifestXml(packageName: string): string {
  return `${xmlHeader()}
<manifest package="${packageName}">
  <uses-sdk android:minSdkVersion="29" android:targetSdkVersion="35" />
</manifest>`;
}
