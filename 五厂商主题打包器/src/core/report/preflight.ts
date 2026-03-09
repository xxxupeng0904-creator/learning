import { ASSET_REQUIREMENTS } from '../../constants/requirements';
import { buildPreviewPlan } from '../preview/previewPlanner';
import { getSmartIconMatchByAppId, matchSmartIcon } from '../icons/iconIntelligence';
import type { AnalyzerReport, UnifiedThemeModel, ValidationReport, VendorId, VersionMapping } from '../../types/theme';

interface PreflightInput {
  model: UnifiedThemeModel;
  selectedVendors: VendorId[];
  analysis: AnalyzerReport | null;
  selectedVersionByVendor: Partial<Record<VendorId, string>>;
  report: ValidationReport | null;
}

function stepLabel(stepId?: string): string {
  if (!stepId) return '';
  if (stepId === 'step-sample') return '样本分析';
  if (stepId === 'step-assets') return '素材上传';
  if (stepId === 'step-icons') return '图标映射';
  if (stepId === 'step-export') return '导出控制台';
  if (stepId === 'step-meta') return '基础信息';
  return stepId;
}

function repairSuggestionByIssue(issue: NonNullable<ValidationReport['issues']>[number]): string {
  const target = issue.details?.slice(0, 3).join(', ') || '对应模块文件';
  switch (issue.code) {
    case 'root_required_missing':
      return `补齐根目录必填文件，重点检查：${target}`;
    case 'module_required_missing':
      return `补齐模块必填文件并重新导出，优先检查：${target}`;
    case 'manifest_missing_icons':
    case 'manifest_missing_wallpaper':
    case 'manifest_missing_lockscreen':
    case 'manifest_missing_systemui':
      return `补齐模块 AndroidManifest.xml（目标：${target}）后重试导出`;
    case 'allowlist_mismatch':
      return `确认包名是否确需投放；若需要，请加入“专属包名白名单例外”：${target}`;
    case 'exclusive_mismatch':
      return '存在厂商专属包名误投，需移除对应厂商目录后再导出';
    case 'encoding_bom':
      return `将文件转为 UTF-8 无 BOM：${target}`;
    case 'encoding_replacement_char':
      return `检查并修复乱码字符（\ufffd）文件：${target}`;
    case 'encoding_xml_header':
      return `为 XML 文件补充声明 <?xml version="1.0" encoding="utf-8"?>：${target}`;
    case 'illegal_path':
      return `清理非法路径（绝对路径/.. /反斜杠）：${target}`;
    case 'path_depth':
      return `建议降低路径层级，避免系统解析异常：${target}`;
    case 'vivo_distribution_missing':
    case 'vivo_distribution_entry_missing':
      return '检查 vivo 发行层输出策略与样本映射，确认 material.zip / preview.zip 完整';
    case 'module_suffix_strategy':
    case 'vivo_distribution_strategy':
      return '当前为兼容策略提示，可先导出到测试机验证，无误后再上架';
    case 'smart_icon_warning':
      return '回到图标映射步骤，处理未识别/厂商不适用项后再导出';
    case 'rule_note':
      return '回到样本分析，核对当前版本映射是否与目标厂商一致';
    default:
      return `根据问题描述修复后重试导出（建议先检查：${target}）`;
  }
}

function issuePriority(issue: NonNullable<ValidationReport['issues']>[number]): 'blocker' | 'high' | 'normal' {
  if (issue.severity === 'error') return 'blocker';
  if (
    issue.code === 'allowlist_mismatch' ||
    issue.code === 'exclusive_mismatch' ||
    issue.code === 'manifest_missing_icons' ||
    issue.code === 'manifest_missing_wallpaper' ||
    issue.code === 'manifest_missing_lockscreen' ||
    issue.code === 'manifest_missing_systemui'
  ) {
    return 'high';
  }
  return 'normal';
}

function priorityLabel(level: 'blocker' | 'high' | 'normal'): string {
  if (level === 'blocker') return '阻塞级';
  if (level === 'high') return '高优先';
  return '建议级';
}

export interface PreflightCheckItem {
  severity: 'error' | 'warning' | 'info';
  key: string;
  message: string;
  suggestion: string;
}

export function buildPreflightChecks(input: PreflightInput): PreflightCheckItem[] {
  const { model, selectedVendors, analysis, selectedVersionByVendor } = input;
  const checks: PreflightCheckItem[] = [];
  const requiredIds = ASSET_REQUIREMENTS.filter((item) => item.required).map((item) => item.id);
  const uploadedIds = new Set(model.assets.map((item) => item.requirementId));
  const missingRequired = requiredIds.filter((id) => !uploadedIds.has(id));

  if (!selectedVendors.length) {
    checks.push({
      severity: 'error',
      key: 'vendors',
      message: '未选择导出平台',
      suggestion: '在基础信息面板至少选择 1 个目标平台。',
    });
  }
  if (!analysis) {
    checks.push({
      severity: 'error',
      key: 'sample',
      message: '未完成样本分析',
      suggestion: '先上传样本包或样本文件夹，生成版本映射后再导出。',
    });
  }
  if (missingRequired.length) {
    checks.push({
      severity: 'error',
      key: 'required_assets',
      message: `缺少 ${missingRequired.length} 项必填素材`,
      suggestion: '在素材上传位补齐全部必填项。',
    });
  }
  for (const vendor of selectedVendors) {
    if (!analysis) break;
    const selected = selectedVersionByVendor[vendor];
    if (!selected) {
      checks.push({
        severity: 'warning',
        key: `mapping_${vendor}`,
        message: `${vendor} 未选择版本策略`,
        suggestion: '在版本映射选择区为该厂商指定样本版本。',
      });
    }
  }
  const unresolvedIcons = model.smartIcons.filter((item) => {
    const selected = model.smartIconAppSelection[item.id];
    return !selected && !matchSmartIcon(item.label);
  });
  if (unresolvedIcons.length) {
    checks.push({
      severity: 'warning',
      key: 'icons_unresolved',
      message: `有 ${unresolvedIcons.length} 个图标未识别`,
      suggestion: '先执行智能识图，再对剩余图标手动指定应用。',
    });
  }
  const duplicateLabels = Object.entries(
    model.smartIcons.reduce<Record<string, number>>((acc, item) => {
      acc[item.label] = (acc[item.label] ?? 0) + 1;
      return acc;
    }, {})
  ).filter(([, count]) => count > 1);
  if (duplicateLabels.length) {
    checks.push({
      severity: 'warning',
      key: 'icons_duplicate_labels',
      message: `发现 ${duplicateLabels.length} 组重复图标名`,
      suggestion: '确认重复文件是否需要保留，避免导出时被后者覆盖。',
    });
  }
  if (!model.title.trim() || !model.author.trim() || !model.version.trim()) {
    checks.push({
      severity: 'warning',
      key: 'meta_basic',
      message: '主题基础信息不完整',
      suggestion: '补全主题名称、作者、版本号。',
    });
  }
  if (!/^[a-zA-Z][\w.]+$/.test(model.packageId)) {
    checks.push({
      severity: 'warning',
      key: 'package_id',
      message: '包标识格式不规范',
      suggestion: '建议使用反域名格式，例如 com.example.theme。',
    });
  }
  const overrideEntries = Object.entries(model.packageAllowlistOverrides);
  let invalidOverride = 0;
  for (const [, roots] of overrideEntries) {
    for (const root of roots ?? []) {
      const val = root.trim().toLowerCase();
      if (!val) continue;
      if (!/^com\.[a-z0-9_.]+$/.test(val)) invalidOverride += 1;
    }
  }
  if (invalidOverride > 0) {
    checks.push({
      severity: 'warning',
      key: 'allowlist_override_invalid',
      message: `白名单例外包名有 ${invalidOverride} 项格式不规范`,
      suggestion: '例外包名请按 com.xxx.yyy 格式填写，多个值用逗号分隔。',
    });
  }
  if (model.systemAppModules.settings || model.systemAppModules.dialer || model.systemAppModules.messages || model.systemAppModules.gallery) {
    checks.push({
      severity: 'info',
      key: 'system_app_enabled',
      message: '已启用系统应用覆盖模块',
      suggestion: '导出后优先抽检设置/电话/短信/相册资源是否符合目标机型。',
    });
  }
  return checks;
}

export function buildPreflightMarkdown(input: PreflightInput): string {
  const { model, selectedVendors, analysis, selectedVersionByVendor, report } = input;
  const requiredIds = ASSET_REQUIREMENTS.filter((item) => item.required).map((item) => item.id);
  const uploadedIds = new Set(model.assets.map((item) => item.requirementId));
  const missingRequired = requiredIds.filter((id) => !uploadedIds.has(id));

  const unresolvedIcons = model.smartIcons.filter((item) => {
    const selected = model.smartIconAppSelection[item.id];
    return !selected && !matchSmartIcon(item.label);
  });

  const vendorLimited = model.smartIcons
    .map((item) => {
      const selected = model.smartIconAppSelection[item.id];
      const mapping = selected ? getSmartIconMatchByAppId(selected) : matchSmartIcon(item.label);
      if (!mapping) return null;
      const missing = selectedVendors.filter((vendor) => !mapping.packageNames[vendor]);
      if (!missing.length) return null;
      return { label: item.label, missing };
    })
    .filter(Boolean) as Array<{ label: string; missing: VendorId[] }>;

  const mappingByVendor: Partial<Record<VendorId, VersionMapping>> = {};
  if (analysis) {
    for (const vendor of selectedVendors) {
      const selectedPackage = selectedVersionByVendor[vendor];
      const mapping = analysis.versionMappings.find((item) => item.vendor === vendor && item.packageName === selectedPackage);
      if (mapping) mappingByVendor[vendor] = mapping;
    }
  }
  const previewPlan = buildPreviewPlan(model, selectedVendors, mappingByVendor);
  const previewReady = previewPlan.filter((item) => item.sourceRequirementId).length;
  const checks = buildPreflightChecks(input);
  const errors = checks.filter((item) => item.severity === 'error');
  const warnings = checks.filter((item) => item.severity === 'warning');

  const lines: string[] = [];
  lines.push('# 五厂商打包前自检报告');
  lines.push('');
  lines.push(`- 生成时间: ${new Date().toLocaleString()}`);
  lines.push(`- 主题名称: ${model.title}`);
  lines.push(`- 目标平台: ${selectedVendors.join(', ') || '无'}`);
  lines.push('');
  lines.push('## 总体状态');
  lines.push('');
  lines.push(`- 必填素材缺失: ${missingRequired.length}`);
  lines.push(`- 图标未识别: ${unresolvedIcons.length}`);
  lines.push(`- 图标厂商不适用: ${vendorLimited.length}`);
  lines.push(`- 预览可生成: ${previewReady}/${previewPlan.length}`);
  lines.push(`- 白名单例外包名: ${Object.values(model.packageAllowlistOverrides).reduce((sum, list) => sum + (list?.length ?? 0), 0)}`);
  lines.push(`- 最后导出校验: ${report ? (report.ok ? '通过' : `存在 ${report.issues.length} 条告警/错误`) : '尚未执行导出校验'}`);
  lines.push(`- 严格自检错误: ${errors.length}`);
  lines.push(`- 严格自检警告: ${warnings.length}`);
  lines.push('');

  lines.push('## 严格自检规则');
  lines.push('');
  if (!checks.length) {
    lines.push('- 无问题');
  } else {
    for (const check of checks) {
      lines.push(`- [${check.severity}] ${check.message}`);
      lines.push(`  - 建议：${check.suggestion}`);
    }
  }
  lines.push('');
  lines.push('## 专属包名白名单例外');
  lines.push('');
  const overrideVendors = Object.entries(model.packageAllowlistOverrides).filter(([, list]) => (list?.length ?? 0) > 0);
  if (!overrideVendors.length) {
    lines.push('- 无');
  } else {
    for (const [vendor, list] of overrideVendors) {
      lines.push(`- ${vendor}: ${(list ?? []).join(', ')}`);
    }
  }
  lines.push('');

  lines.push('## 导出引擎校验问题');
  lines.push('');
  if (!report) {
    lines.push('- 尚未执行导出，暂无产物级校验结果');
  } else if (!report.issues.length) {
    lines.push('- 无');
  } else {
    for (const issue of report.issues.slice(0, 80)) {
      lines.push(`- [${issue.severity}] ${issue.vendor ?? 'global'}: ${issue.message}`);
      if (issue.stepId) lines.push(`  - 处理入口：${stepLabel(issue.stepId)}`);
    }
  }
  lines.push('');
  lines.push('## 问题优先级分布');
  lines.push('');
  if (!report?.issues.length) {
    lines.push('- 无');
  } else {
    const blocker = report.issues.filter((item) => issuePriority(item) === 'blocker').length;
    const high = report.issues.filter((item) => issuePriority(item) === 'high').length;
    const normal = report.issues.filter((item) => issuePriority(item) === 'normal').length;
    lines.push(`- 阻塞级: ${blocker}`);
    lines.push(`- 高优先: ${high}`);
    lines.push(`- 建议级: ${normal}`);
  }
  lines.push('');
  lines.push('## 可执行修复清单（文件级）');
  lines.push('');
  if (!report?.issues.length) {
    lines.push('- 无');
  } else {
    const sorted = [...report.issues].sort((a, b) => {
      const order = { blocker: 0, high: 1, normal: 2 } as const;
      const ap = issuePriority(a);
      const bp = issuePriority(b);
      return order[ap] - order[bp];
    });
    for (const issue of sorted.slice(0, 80)) {
      lines.push(`- [${priorityLabel(issuePriority(issue))}] [${issue.severity}] ${issue.vendor ?? 'global'}: ${issue.message}`);
      lines.push(`  - 入口：${stepLabel(issue.stepId)}`);
      lines.push(`  - 建议：${repairSuggestionByIssue(issue)}`);
      if (issue.details?.length) {
        lines.push(`  - 关联文件/包名：${issue.details.slice(0, 6).join(', ')}`);
      }
    }
  }
  lines.push('');

  lines.push('## 必填素材缺失明细');
  lines.push('');
  if (!missingRequired.length) lines.push('- 无');
  else {
    for (const id of missingRequired) {
      const req = ASSET_REQUIREMENTS.find((item) => item.id === id);
      lines.push(`- ${id}${req ? ` (${req.label})` : ''}`);
    }
  }
  lines.push('');

  lines.push('## 图标状态');
  lines.push('');
  lines.push(`- 未识别样本: ${unresolvedIcons.slice(0, 30).map((item) => item.label).join(' / ') || '无'}`);
  lines.push(`- 厂商不适用样本: ${vendorLimited.slice(0, 30).map((item) => `${item.label} -> ${item.missing.join(',')}`).join(' / ') || '无'}`);
  lines.push('');

  lines.push('## 预览图生成计划');
  lines.push('');
  for (const plan of previewPlan) {
    const source = plan.sourceRequirementId ? `${plan.sourceRequirementId}${plan.sourceFileName ? `(${plan.sourceFileName})` : ''}` : '缺失';
    lines.push(`- ${plan.vendor} | ${plan.key} -> ${plan.outputPath} | 来源: ${source}${plan.fallbackUsed ? ' | 回退' : ''}`);
  }
  lines.push('');

  lines.push('## 版本映射');
  lines.push('');
  if (!analysis) {
    lines.push('- 未上传样本');
  } else {
    for (const vendor of selectedVendors) {
      const selected = selectedVersionByVendor[vendor];
      lines.push(`- ${vendor}: ${selected ?? '未选择'}`);
    }
  }
  lines.push('');
  lines.push('## 系统应用覆盖模块');
  lines.push('');
  const appModules = model.systemAppModules;
  lines.push(`- settings: ${appModules.settings ? '启用' : '关闭'}`);
  lines.push(`- dialer: ${appModules.dialer ? '启用' : '关闭'}`);
  lines.push(`- messages: ${appModules.messages ? '启用' : '关闭'}`);
  lines.push(`- gallery: ${appModules.gallery ? '启用' : '关闭'}`);

  return lines.join('\n');
}
