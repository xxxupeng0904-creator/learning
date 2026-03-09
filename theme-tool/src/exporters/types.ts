import type { Layer, Animation, LockscreenConfig } from '../types';
import type { VendorRuleSet } from './rules/types';
import type { VendorId } from './rules/types';

export interface ExportValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  layerId?: string;
  layerName?: string;
}

export interface ExportValidationResult {
  ok: boolean;
  issues: ExportValidationIssue[];
}

export interface ExportOutput {
  xml: string;
  validation: ExportValidationResult;
}

export interface ExportPackageFile {
  path: string;
  content: string | Blob;
  required: boolean;
}

export interface ExportPackageResult {
  files: ExportPackageFile[];
  validation: ExportValidationResult;
  suggestedFileName: string;
  imageBasePath: string;
}

export interface PlatformExporter {
  id: VendorId;
  name: string;
  generateXml(layers: Layer[], animations: Animation[], config: LockscreenConfig): string;
  generateXmlWithValidation(layers: Layer[], animations: Animation[], config: LockscreenConfig): ExportOutput;
  validate(layers: Layer[], animations: Animation[], config: LockscreenConfig): ExportValidationResult;
  buildPackage(layers: Layer[], animations: Animation[], config: LockscreenConfig): ExportPackageResult;
  getRules(): VendorRuleSet;
  fileExtension: string;
}
