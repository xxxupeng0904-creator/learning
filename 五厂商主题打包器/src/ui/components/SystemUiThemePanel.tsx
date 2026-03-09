import { Palette } from 'lucide-react';
import { useStudioStore } from '../../stores/studioStore';
import { GlassSection } from '../primitives/GlassSection';
import { StatusBadge } from '../primitives/StatusBadge';

export function SystemUiThemePanel() {
  const model = useStudioStore((state) => state.model);
  const setMeta = useStudioStore((state) => state.setMeta);

  const patchTheme = (patch: Partial<typeof model.systemUiTheme>) => {
    setMeta({
      systemUiTheme: {
        ...model.systemUiTheme,
        ...patch,
      },
    });
  };

  return (
    <GlassSection title="系统UI统一层" description="用语义色板统一状态栏、通知中心、控制中心基础风格。">
      <div className="inline-status">
        <StatusBadge tone={model.systemUiTheme.enabled ? 'success' : 'warning'}>
          {model.systemUiTheme.enabled ? '已启用' : '未启用'}
        </StatusBadge>
      </div>
      <div className="requirement-actions">
        <button className={`button ${model.systemUiTheme.enabled ? 'button-primary' : 'button-ghost'}`} onClick={() => patchTheme({ enabled: !model.systemUiTheme.enabled })}>
          <Palette size={14} />
          {model.systemUiTheme.enabled ? '关闭系统UI统一层' : '启用系统UI统一层'}
        </button>
      </div>
      <div className="meta-grid">
        <label>
          主色 primary
          <input value={model.systemUiTheme.primary} onChange={(e) => patchTheme({ primary: e.target.value })} />
        </label>
        <label>
          强调 accent
          <input value={model.systemUiTheme.accent} onChange={(e) => patchTheme({ accent: e.target.value })} />
        </label>
        <label>
          卡片 surface
          <input value={model.systemUiTheme.surface} onChange={(e) => patchTheme({ surface: e.target.value })} />
        </label>
        <label>
          文字 text
          <input value={model.systemUiTheme.text} onChange={(e) => patchTheme({ text: e.target.value })} />
        </label>
        <label>
          警告 warning
          <input value={model.systemUiTheme.warning} onChange={(e) => patchTheme({ warning: e.target.value })} />
        </label>
        <label>
          危险 danger
          <input value={model.systemUiTheme.danger} onChange={(e) => patchTheme({ danger: e.target.value })} />
        </label>
        <label>
          全局圆角
          <input
            type="number"
            min={0}
            max={48}
            value={model.systemUiTheme.cornerRadius}
            onChange={(e) => patchTheme({ cornerRadius: Math.max(0, Math.min(48, Number(e.target.value) || 0)) })}
          />
        </label>
        <label>
          卡片圆角
          <input
            type="number"
            min={0}
            max={48}
            value={model.systemUiTheme.tileRadius}
            onChange={(e) => patchTheme({ tileRadius: Math.max(0, Math.min(48, Number(e.target.value) || 0)) })}
          />
        </label>
        <label>
          文字字号
          <input
            type="number"
            min={10}
            max={24}
            value={model.systemUiTheme.textSize}
            onChange={(e) => patchTheme({ textSize: Math.max(10, Math.min(24, Number(e.target.value) || 14)) })}
          />
        </label>
      </div>
    </GlassSection>
  );
}
