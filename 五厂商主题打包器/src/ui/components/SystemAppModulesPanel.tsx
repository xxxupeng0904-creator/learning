import { AppWindow } from 'lucide-react';
import { useStudioStore } from '../../stores/studioStore';
import { GlassSection } from '../primitives/GlassSection';
import { StatusBadge } from '../primitives/StatusBadge';

type AppModuleId = 'settings' | 'dialer' | 'messages' | 'gallery';

const MODULES: Array<{ id: AppModuleId; label: string; desc: string }> = [
  { id: 'settings', label: '设置', desc: 'com.android.settings' },
  { id: 'dialer', label: '电话', desc: 'com.android.dialer / incallui' },
  { id: 'messages', label: '短信', desc: 'com.android.mms' },
  { id: 'gallery', label: '相册', desc: 'com.android.gallery3d' },
];

export function SystemAppModulesPanel() {
  const model = useStudioStore((state) => state.model);
  const setMeta = useStudioStore((state) => state.setMeta);
  const enabledCount = Object.values(model.systemAppModules).filter(Boolean).length;

  const toggle = (id: AppModuleId) => {
    setMeta({
      systemAppModules: {
        ...model.systemAppModules,
        [id]: !model.systemAppModules[id],
      },
    });
  };

  return (
    <GlassSection title="系统应用覆盖包" description="按需开启设置/电话/短信/相册模块，导出时自动生成基础覆盖资源。">
      <div className="inline-status">
        <StatusBadge tone={enabledCount > 0 ? 'success' : 'warning'}>已启用 {enabledCount}/4</StatusBadge>
      </div>
      <div className="preview-plan-grid">
        {MODULES.map((item) => (
          <div key={item.id} className="preview-plan-card">
            <div className="preview-plan-head">
              <strong>{item.label}</strong>
              <StatusBadge tone={model.systemAppModules[item.id] ? 'success' : 'warning'}>
                {model.systemAppModules[item.id] ? '已启用' : '未启用'}
              </StatusBadge>
            </div>
            <p className="uploaded-tip">{item.desc}</p>
            <button className={`button ${model.systemAppModules[item.id] ? 'button-primary' : 'button-ghost'}`} onClick={() => toggle(item.id)}>
              <AppWindow size={14} />
              {model.systemAppModules[item.id] ? '关闭模块' : '启用模块'}
            </button>
          </div>
        ))}
      </div>
    </GlassSection>
  );
}
