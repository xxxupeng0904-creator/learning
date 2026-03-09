import { Image } from 'lucide-react';
import { buildPreviewPlan } from '../../core/preview/previewPlanner';
import { useStudioStore } from '../../stores/studioStore';
import type { VendorId, VersionMapping } from '../../types/theme';
import { GlassSection } from '../primitives/GlassSection';
import { StatusBadge } from '../primitives/StatusBadge';

const LABELS: Record<'cover' | 'icons' | 'wallpaper' | 'lockscreen', string> = {
  cover: '封面',
  icons: '图标预览',
  wallpaper: '壁纸预览',
  lockscreen: '锁屏预览',
};

export function PreviewAutoPanel() {
  const model = useStudioStore((state) => state.model);
  const selectedVendors = useStudioStore((state) => state.selectedVendors);
  const analysis = useStudioStore((state) => state.analysis);
  const selectedVersionByVendor = useStudioStore((state) => state.selectedVersionByVendor);

  const mappingByVendor: Partial<Record<VendorId, VersionMapping>> = {};
  if (analysis) {
    for (const vendor of selectedVendors) {
      const packageName = selectedVersionByVendor[vendor];
      const mapping = analysis.versionMappings.find((item) => item.vendor === vendor && item.packageName === packageName);
      if (mapping) mappingByVendor[vendor] = mapping;
    }
  }
  const plans = buildPreviewPlan(model, selectedVendors, mappingByVendor);
  const readyCount = plans.filter((item) => item.sourceRequirementId).length;
  const fallbackCount = plans.filter((item) => item.fallbackUsed).length;
  const assetByRequirement = new Map(model.assets.map((item) => [item.requirementId, item]));

  return (
    <GlassSection title="预览图自动生成" description="导出前预览各平台 preview 输出路径、素材来源与回退策略。">
      <div className="inline-status">
        <StatusBadge tone={readyCount === plans.length ? 'success' : 'warning'}>可生成 {readyCount}/{plans.length}</StatusBadge>
        <StatusBadge tone={fallbackCount === 0 ? 'success' : 'warning'}>回退策略命中 {fallbackCount}</StatusBadge>
      </div>
      <div className="preview-plan-grid">
        {plans.map((item) => (
          <div key={`${item.vendor}-${item.key}`} className="preview-plan-card">
            <div className="preview-plan-head">
              <strong>{item.vendor}</strong>
              <StatusBadge tone={item.sourceRequirementId ? 'success' : 'warning'}>{LABELS[item.key]}</StatusBadge>
            </div>
            <div className="preview-plan-row">
              <Image size={13} />
              <span>{item.outputPath}</span>
            </div>
            {item.sourceRequirementId ? (
              <>
                <p className="uploaded-tip">
                  来源：{item.sourceRequirementId} · {item.sourceFileName}
                  {item.fallbackUsed ? '（回退）' : ''}
                </p>
                {assetByRequirement.get(item.sourceRequirementId)?.objectUrl && (
                  <div className="preview-thumb">
                    <img
                      src={assetByRequirement.get(item.sourceRequirementId)?.objectUrl}
                      alt={`${item.vendor}-${item.key}`}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                )}
              </>
            ) : (
              <p className="uploaded-tip warning">缺少可用素材，当前项将无法自动生成</p>
            )}
          </div>
        ))}
      </div>
    </GlassSection>
  );
}
