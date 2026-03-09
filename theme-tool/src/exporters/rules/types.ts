export type VendorId = 'xiaomi' | 'huawei' | 'honor' | 'oppo' | 'vivo';

export interface RulePath {
  path: string;
  required: boolean;
  description: string;
}

export interface VendorRuleSet {
  vendor: VendorId;
  displayName: string;
  packageExtension: string;
  requiredRootFiles: RulePath[];
  commonModules: RulePath[];
}
