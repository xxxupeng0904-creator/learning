import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, PlayCircle } from 'lucide-react';
import { ASSET_REQUIREMENTS } from '../../constants/requirements';
import { buildPreflightChecks, buildPreflightMarkdown } from '../../core/report/preflight';
import { getSmartIconMatchByAppId, matchSmartIcon } from '../../core/icons/iconIntelligence';
import { useStudioStore } from '../../stores/studioStore';
import type { VendorId } from '../../types/theme';
import { GlassSection } from '../primitives/GlassSection';
import { StatusBadge } from '../primitives/StatusBadge';

function issueGroup(message: string): 'structure' | 'naming' | 'missing' | 'other' {
  if (message.includes('缺失') || message.includes('尚未上传')) return 'missing';
  if (message.includes('命名') || message.includes('映射') || message.includes('包名')) return 'naming';
  if (message.includes('结构') || message.includes('路径') || message.includes('zip')) return 'structure';
  return 'other';
}

function stepLabel(stepId?: string): string {
  if (!stepId) return '导出控制台';
  if (stepId === 'step-sample') return '样本分析';
  if (stepId === 'step-assets') return '素材上传';
  if (stepId === 'step-icons') return '图标映射';
  if (stepId === 'step-meta') return '基础信息';
  return '导出控制台';
}

function issueSuggestion(code?: string, details?: string[]): string {
  const target = details?.slice(0, 2).join(', ') || '相关配置';
  switch (code) {
    case 'allowlist_mismatch':
      return `确认后可加入白名单例外：${target}`;
    case 'encoding_bom':
      return `改为 UTF-8 无 BOM：${target}`;
    case 'encoding_xml_header':
      return `补齐 XML UTF-8 头声明：${target}`;
    case 'manifest_missing_icons':
    case 'manifest_missing_wallpaper':
    case 'manifest_missing_lockscreen':
    case 'manifest_missing_systemui':
      return `补齐模块清单文件：${target}`;
    case 'module_required_missing':
    case 'root_required_missing':
      return '补齐必填文件后重新导出';
    default:
      return '按提示修复后重新导出';
  }
}

function issuePriority(issue: { severity: 'error' | 'warning'; code?: string }): 'blocker' | 'high' | 'normal' {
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

export function ExportConsolePanel() {
  const model = useStudioStore((state) => state.model);
  const setMeta = useStudioStore((state) => state.setMeta);
  const selectedVendors = useStudioStore((state) => state.selectedVendors);
  const report = useStudioStore((state) => state.report);
  const busy = useStudioStore((state) => state.busy);
  const packAll = useStudioStore((state) => state.packAll);
  const analysis = useStudioStore((state) => state.analysis);
  const selectedVersionByVendor = useStudioStore((state) => state.selectedVersionByVendor);

  const requiredIds = ASSET_REQUIREMENTS.filter((item) => item.required).map((item) => item.id);
  const uploadedIds = new Set(model.assets.map((item) => item.requirementId));
  const missingRequiredCount = requiredIds.filter((id) => !uploadedIds.has(id)).length;

  const unresolvedSmartIcons = model.smartIcons.filter((item) => {
    const selected = model.smartIconAppSelection[item.id];
    return !selected && !matchSmartIcon(item.label);
  }).length;
  const vendorLimitedIcons = model.smartIcons.filter((item) => {
    const selected = model.smartIconAppSelection[item.id];
    const mapping = selected ? getSmartIconMatchByAppId(selected) : matchSmartIcon(item.label);
    if (!mapping) return false;
    return selectedVendors.some((vendor) => !mapping.packageNames[vendor]);
  }).length;

  const groupedWarnings = { structure: 0, naming: 0, missing: 0, other: 0 };
  for (const issue of report?.issues ?? []) {
    if (issue.severity !== 'warning') continue;
    groupedWarnings[issueGroup(issue.message)] += 1;
  }

  const canExport = selectedVendors.length > 0 && missingRequiredCount === 0;
  const allowlistMismatchByVendor = useMemo(() => {
    const map = new Map<VendorId, string[]>();
    for (const issue of report?.issues ?? []) {
      if (issue.code !== 'allowlist_mismatch' || !issue.vendor) continue;
      const collected = new Set(map.get(issue.vendor) ?? []);
      for (const item of issue.details ?? []) {
        if (item.trim()) collected.add(item.trim().toLowerCase());
      }
      if (!issue.details?.length) {
        const tail = issue.message.split('包名').slice(1).join('包名').trim();
        tail
          .split(',')
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean)
          .forEach((item) => collected.add(item));
      }
      map.set(issue.vendor, [...collected].sort());
    }
    return map;
  }, [report]);
  const strictChecks = buildPreflightChecks({
    model,
    selectedVendors,
    analysis,
    selectedVersionByVendor,
    report,
  });
  const strictErrorCount = strictChecks.filter((item) => item.severity === 'error').length;
  const strictWarningCount = strictChecks.filter((item) => item.severity === 'warning').length;
  const prioritizedIssues = useMemo(() => {
    const list = [...(report?.issues ?? [])];
    const order = { blocker: 0, high: 1, normal: 2 } as const;
    return list.sort((a, b) => order[issuePriority(a)] - order[issuePriority(b)]);
  }, [report]);
  const blockerCount = prioritizedIssues.filter((item) => issuePriority(item) === 'blocker').length;
  const highCount = prioritizedIssues.filter((item) => issuePriority(item) === 'high').length;
  const normalCount = prioritizedIssues.filter((item) => issuePriority(item) === 'normal').length;
  const blockers = [
    !analysis ? { label: '先上传样本包', stepId: 'step-sample' } : null,
    missingRequiredCount > 0 ? { label: `补齐必填素材 (${missingRequiredCount})`, stepId: 'step-assets' } : null,
    unresolvedSmartIcons > 0 ? { label: `处理待确认图标 (${unresolvedSmartIcons})`, stepId: 'step-icons' } : null,
  ].filter(Boolean) as Array<{ label: string; stepId: string }>;

  const jumpTo = (stepId: string) => {
    const el = document.getElementById(stepId);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const updateAllowlistOverride = (vendor: VendorId, raw: string) => {
    const list = raw
      .split(/[,\n]/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    setMeta({
      packageAllowlistOverrides: {
        ...model.packageAllowlistOverrides,
        [vendor]: [...new Set(list)],
      },
    });
  };

  const appendAllowlistOverride = (vendor: VendorId, packages: string[]) => {
    const prev = model.packageAllowlistOverrides[vendor] ?? [];
    const merged = [...new Set([...prev, ...packages].map((item) => item.trim().toLowerCase()).filter(Boolean))];
    setMeta({
      packageAllowlistOverrides: {
        ...model.packageAllowlistOverrides,
        [vendor]: merged,
      },
    });
  };

  const downloadPreflight = () => {
    const markdown = buildPreflightMarkdown({
      model,
      selectedVendors,
      analysis,
      selectedVersionByVendor,
      report,
    });
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    anchor.href = url;
    anchor.download = `preflight-report-${stamp}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <GlassSection
      title="导出控制台"
      description="固定展示当前可导出状态、阻塞项和风险提示。"
      className="export-console"
    >
      <div className="console-grid">
        <div className="console-item">
          <span>目标平台</span>
          <strong>{selectedVendors.length}</strong>
        </div>
        <div className="console-item">
          <span>必填素材缺失</span>
          <strong>{missingRequiredCount}</strong>
        </div>
        <div className="console-item">
          <span>图标待确认</span>
          <strong>{unresolvedSmartIcons}</strong>
        </div>
      </div>
      <div className="console-grid" style={{ marginTop: 8 }}>
        <div className="console-item">
          <span>图标厂商不适用</span>
          <strong>{vendorLimitedIcons}</strong>
        </div>
        <div className="console-item">
          <span>样本分析</span>
          <strong>{analysis ? '已完成' : '未完成'}</strong>
        </div>
        <div className="console-item">
          <span>导出自检</span>
          <strong>{canExport ? '通过' : '阻塞'}</strong>
        </div>
      </div>
      <div className="console-grid" style={{ marginTop: 8 }}>
        <div className="console-item">
          <span>阻塞级</span>
          <strong>{blockerCount}</strong>
        </div>
        <div className="console-item">
          <span>高优先</span>
          <strong>{highCount}</strong>
        </div>
        <div className="console-item">
          <span>建议级</span>
          <strong>{normalCount}</strong>
        </div>
      </div>
      <div className="console-grid" style={{ marginTop: 8 }}>
        <div className="console-item">
          <span>严格规则错误</span>
          <strong>{strictErrorCount}</strong>
        </div>
        <div className="console-item">
          <span>严格规则警告</span>
          <strong>{strictWarningCount}</strong>
        </div>
        <div className="console-item">
          <span>严格自检</span>
          <strong>{strictErrorCount === 0 ? '通过' : '阻塞'}</strong>
        </div>
      </div>

      <div className="console-status-row">
        <StatusBadge tone={canExport ? 'success' : 'warning'}>{canExport ? '可导出' : '需补全必填素材'}</StatusBadge>
        {report ? (
          <StatusBadge tone={report.ok ? 'success' : 'warning'}>
            {report.ok ? '校验通过' : `告警/错误 ${report.issues.length}`}
          </StatusBadge>
        ) : (
          <StatusBadge>尚未导出</StatusBadge>
        )}
      </div>

      <div className="warning-groups">
        <div>结构: {groupedWarnings.structure}</div>
        <div>命名: {groupedWarnings.naming}</div>
        <div>缺失: {groupedWarnings.missing}</div>
        <div>其他: {groupedWarnings.other}</div>
      </div>
      {!!blockers.length && (
        <div className="blocker-list">
          {blockers.map((item) => (
            <button key={item.label} className="button button-ghost mini" onClick={() => jumpTo(item.stepId)}>
              {item.label}
            </button>
          ))}
        </div>
      )}
      <div className="console-checklist">
        <div className={analysis ? 'ok' : 'bad'}>{analysis ? '✓' : '✕'} 样本已上传并完成分析</div>
        <div className={missingRequiredCount === 0 ? 'ok' : 'bad'}>
          {missingRequiredCount === 0 ? '✓' : '✕'} 必填素材完整
        </div>
        <div className={unresolvedSmartIcons === 0 ? 'ok' : 'bad'}>
          {unresolvedSmartIcons === 0 ? '✓' : '✕'} 图标未识别项已处理
        </div>
        <div className={selectedVendors.length > 0 ? 'ok' : 'bad'}>
          {selectedVendors.length > 0 ? '✓' : '✕'} 目标平台已选择
        </div>
      </div>
      {!!strictChecks.length && (
        <div className="console-checklist">
          {strictChecks.slice(0, 6).map((item) => (
            <div key={item.key} className={item.severity === 'error' ? 'bad' : item.severity === 'warning' ? 'warn' : 'ok'}>
              [{item.severity}] {item.message} · {item.suggestion}
            </div>
          ))}
        </div>
      )}
      {!!prioritizedIssues.length && (
        <div className="allowlist-mismatch-list">
          {prioritizedIssues.slice(0, 8).map((issue, idx) => (
            <div key={`${issue.code ?? 'issue'}-${idx}`} className="allowlist-mismatch-item">
              <div>
                <strong>[{priorityLabel(issuePriority(issue))}] [{issue.severity}] {issue.vendor ?? 'global'}</strong>
                <p>{issue.message}</p>
                <p className="muted">{issueSuggestion(issue.code, issue.details)}</p>
                {!!issue.details?.length && <p className="muted">关联项：{issue.details.slice(0, 4).join(', ')}</p>}
              </div>
              <button className="button button-ghost mini" onClick={() => jumpTo(issue.stepId ?? 'step-export')}>
                去{stepLabel(issue.stepId)}
              </button>
            </div>
          ))}
        </div>
      )}
      {!!allowlistMismatchByVendor.size && (
        <div className="allowlist-mismatch-list">
          {[...allowlistMismatchByVendor.entries()].map(([vendor, packages]) => (
            <div key={vendor} className="allowlist-mismatch-item">
              <div>
                <strong>{vendor}</strong>
                <p>{packages.join(', ')}</p>
              </div>
              <button className="button button-ghost mini" onClick={() => appendAllowlistOverride(vendor, packages)}>
                加入该厂商例外
              </button>
            </div>
          ))}
        </div>
      )}
      {!!analysis && (
        <details className="insight-detail">
          <summary>专属包名白名单例外（可选）</summary>
          <div className="meta-grid" style={{ gridTemplateColumns: 'repeat(1, minmax(0, 1fr))', marginTop: 8 }}>
            {selectedVendors.map((vendor) => {
              const sampleCount = analysis.vendorPackageRoots?.[vendor]?.length ?? 0;
              const value = (model.packageAllowlistOverrides[vendor] ?? []).join(', ');
              return (
                <label key={vendor}>
                  {vendor}（样本白名单 {sampleCount} 项）
                  <input
                    value={value}
                    placeholder="例如：com.hihonor.settings, com.hihonor.gallery"
                    onChange={(e) => updateAllowlistOverride(vendor, e.target.value)}
                  />
                </label>
              );
            })}
          </div>
          <p className="muted">仅用于放行样本中未出现但你确认要投放的系统包名，多个包名用逗号分隔。</p>
        </details>
      )}
      <button className="button button-ghost large" onClick={downloadPreflight}>
        生成自检报告（.md）
      </button>

      <button className="button button-primary large" onClick={() => void packAll()} disabled={busy || !selectedVendors.length}>
        <PlayCircle size={16} />
        {busy ? '处理中...' : '一键打包五厂商'}
      </button>

      {report && (
        <div className={`status ${report.ok ? 'success' : 'warning'}`}>
          {report.ok ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
          {report.ok ? '当前配置导出稳定' : '仍有风险项，建议先查看下方模块详情'}
        </div>
      )}
    </GlassSection>
  );
}
