import { BASE_VENDOR_RULES } from '../../constants/requirements';
import type { ModuleId, ValidationIssue, VendorId, VendorRule } from '../../types/theme';

export interface RuleEngineState {
  rules: Record<VendorId, VendorRule>;
}

export function createRuleEngine(customRules: VendorRule[] = []): RuleEngineState {
  const rules: Record<VendorId, VendorRule> = { ...BASE_VENDOR_RULES };
  customRules.forEach((rule) => {
    rules[rule.vendor] = rule;
  });
  return { rules };
}

export function getVendorRule(engine: RuleEngineState, vendor: VendorId): VendorRule {
  return engine.rules[vendor];
}

export function validateByRule(
  engine: RuleEngineState,
  vendor: VendorId,
  generatedPaths: string[],
  enabledModules: ModuleId[]
): ValidationIssue[] {
  const rule = getVendorRule(engine, vendor);
  const issues: ValidationIssue[] = [];
  const hasPath = (path: string) =>
    path.endsWith('/')
      ? generatedPaths.some((generated) => generated.startsWith(path))
      : generatedPaths.includes(path);

  rule.rootFiles.forEach((entry) => {
    if (entry.required && !hasPath(entry.path)) {
      issues.push({
        severity: 'error',
        vendor,
        message: `缺少根目录必填项: ${entry.path}`,
        code: 'root_required_missing',
        stepId: 'step-assets',
      });
    }
  });

  enabledModules.forEach((moduleId) => {
    const moduleRules = rule.moduleFiles[moduleId] ?? [];
    moduleRules.forEach((entry) => {
      if (entry.required && !hasPath(entry.path)) {
        issues.push({
          severity: 'error',
          vendor,
          message: `模块 ${moduleId} 缺少必填项: ${entry.path}`,
          code: 'module_required_missing',
          stepId: moduleId === 'icons' ? 'step-icons' : 'step-assets',
        });
      }
    });
  });

  rule.conflictNotes.forEach((note) => {
    issues.push({
      severity: 'warning',
      vendor,
      message: `规则提示: ${note}`,
      code: 'rule_note',
      stepId: 'step-sample',
    });
  });

  return issues;
}
