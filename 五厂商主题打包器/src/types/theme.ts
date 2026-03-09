export type VendorId = 'xiaomi' | 'huawei' | 'honor' | 'oppo' | 'vivo';

export type ModuleId = 'preview' | 'icons' | 'lockscreen' | 'wallpaper';

export type FileTypeHint = 'image' | 'video' | 'xml' | 'json' | 'other';

export interface AssetRequirement {
  id: string;
  module: ModuleId;
  label: string;
  pathHint: string;
  fileType: FileTypeHint;
  required: boolean;
  recommendedResolution?: string;
  formats: string[];
  notes?: string;
}

export interface UploadedAsset {
  requirementId: string;
  file: File;
  objectUrl: string;
}

export interface UploadedSmartIcon {
  id: string;
  file: File;
  objectUrl: string;
  label: string;
}

export interface SystemUiThemeConfig {
  enabled: boolean;
  primary: string;
  accent: string;
  surface: string;
  text: string;
  warning: string;
  danger: string;
  cornerRadius: number;
  tileRadius: number;
  textSize: number;
}

export interface SystemAppModuleConfig {
  settings: boolean;
  dialer: boolean;
  messages: boolean;
  gallery: boolean;
}

export interface UnifiedThemeModel {
  title: string;
  author: string;
  version: string;
  packageId: string;
  modules: ModuleId[];
  assets: UploadedAsset[];
  smartIcons: UploadedSmartIcon[];
  smartIconAppSelection: Record<string, string>;
  packageAllowlistOverrides: Partial<Record<VendorId, string[]>>;
  systemUiTheme: SystemUiThemeConfig;
  systemAppModules: SystemAppModuleConfig;
}

export interface RuleFileEntry {
  path: string;
  required: boolean;
  source: 'doc' | 'sample';
  notes?: string;
}

export interface VendorRule {
  vendor: VendorId;
  versionLabel: string;
  rootFiles: RuleFileEntry[];
  moduleFiles: Record<ModuleId, RuleFileEntry[]>;
  conflictNotes: string[];
}

export interface AnalyzerFinding {
  vendor: VendorId;
  packageName: string;
  entryCount: number;
  detectedModules: string[];
  notablePaths: string[];
}

export interface VersionMapping {
  vendor: VendorId;
  packageName: string;
  versionKey: string;
  lockscreenStyle: 'unlock' | 'lockscreen' | 'mixed' | 'unknown';
  previewStyle: 'preview' | 'picture_res' | 'mixed' | 'unknown';
  moduleSuffixes: string[];
  nestedZipDepth: number;
  notes: string[];
}

export interface AnalyzerReport {
  findings: AnalyzerFinding[];
  vendorRules: VendorRule[];
  versionMappings: VersionMapping[];
  iconBreakdown: IconBreakdown[];
  vendorPackageRoots: Partial<Record<VendorId, string[]>>;
}

export interface IconBreakdown {
  vendor: VendorId;
  officialCount: number;
  thirdPartyCount: number;
  officialSamples: string[];
  thirdPartySamples: string[];
  sourceLayerNote?: string;
}

export interface VendorPackageOutput {
  vendor: VendorId;
  fileName: string;
  blob: Blob;
  includedPaths: string[];
  warnings: string[];
  strategy?: string;
  packFormat?: 'single' | 'vivo-distribution';
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  vendor?: VendorId;
  message: string;
  code?: string;
  details?: string[];
  stepId?: string;
}

export interface ValidationReport {
  ok: boolean;
  issues: ValidationIssue[];
}
