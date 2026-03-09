import { AlertTriangle, FileArchive, Sparkles } from 'lucide-react';
import { useStudioStore } from '../../stores/studioStore';
import { GlassSection } from '../primitives/GlassSection';
import { StatusBadge } from '../primitives/StatusBadge';

export function RuleInsightsPanel() {
  const analysis = useStudioStore((state) => state.analysis);

  if (!analysis) {
    return (
      <GlassSection title="样本规则图谱" description="上传样本后，这里会生成结构差异、冲突与版本策略。">
        <div className="empty-box">
          <FileArchive size={18} />
          <span>尚未分析样本包</span>
        </div>
      </GlassSection>
    );
  }

  const conflictCount = analysis.vendorRules.reduce((acc, item) => acc + item.conflictNotes.length, 0);

  return (
    <GlassSection title="样本规则图谱" description="规则优先级：真实样本包 > 文档规则">
      <div className="inline-status">
        <StatusBadge>厂商覆盖 {analysis.findings.length}</StatusBadge>
        <StatusBadge tone={conflictCount > 0 ? 'warning' : 'success'}>冲突提示 {conflictCount}</StatusBadge>
        <StatusBadge>版本策略 {analysis.versionMappings.length}</StatusBadge>
      </div>
      <div className="rule-columns">
        <div className="panel-card">
          <h4 className="row-title">
            <Sparkles size={14} />
            解析发现
          </h4>
          {analysis.findings.map((finding) => (
            <div key={finding.vendor} className="finding-item">
              <strong>{finding.vendor}</strong>
              <span>条目：{finding.entryCount}</span>
              <span>模块：{finding.detectedModules.join(', ') || '无'}</span>
            </div>
          ))}
        </div>
        <div className="panel-card">
          <h4 className="row-title">
            <AlertTriangle size={14} />
            冲突提示
          </h4>
          {analysis.vendorRules.flatMap((rule) =>
            rule.conflictNotes.map((note, index) => (
              <div key={`${rule.vendor}-${index}`} className="finding-item">
                <strong>{rule.vendor}</strong>
                <span>{note}</span>
              </div>
            ))
          )}
        </div>
      </div>
      <details className="insight-detail" open>
        <summary>厂商 + 版本映射自动归纳</summary>
        <div className="panel-card">
        <h4 className="row-title">
          <Sparkles size={14} />
          版本详情
        </h4>
        {analysis.versionMappings.map((mapping) => (
          <div key={`${mapping.vendor}-${mapping.packageName}`} className="finding-item">
            <strong>
              {mapping.vendor} · {mapping.versionKey}
            </strong>
            <span>{mapping.packageName}</span>
            <span>
              lockscreen: {mapping.lockscreenStyle} | preview: {mapping.previewStyle} | zipDepth:{' '}
              {mapping.nestedZipDepth}
            </span>
            {mapping.moduleSuffixes.length > 0 && (
              <span>suffix: {mapping.moduleSuffixes.map((item) => `_${item}`).join(', ')}</span>
            )}
            {mapping.notes.map((note, index) => (
              <span key={index}>{note}</span>
            ))}
          </div>
        ))}
        </div>
      </details>
      <details className="insight-detail" open>
        <summary>图标官方 / 三方分布（样本归纳）</summary>
        <div className="panel-card">
        <h4 className="row-title">
          <Sparkles size={14} />
          图标分布详情
        </h4>
        {analysis.iconBreakdown.map((item) => (
          <div key={item.vendor} className="finding-item">
            <strong>{item.vendor}</strong>
            <span>
              官方: {item.officialCount} · 三方: {item.thirdPartyCount}
            </span>
            {item.sourceLayerNote && <span>{item.sourceLayerNote}</span>}
            {!!item.officialSamples.length && <span>官方示例: {item.officialSamples.join(', ')}</span>}
            {!!item.thirdPartySamples.length && <span>三方示例: {item.thirdPartySamples.join(', ')}</span>}
          </div>
        ))}
        </div>
      </details>
    </GlassSection>
  );
}
