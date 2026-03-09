import { CheckCircle2, Database, FolderUp, Layers3, ScanSearch, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CORE_MODULES } from '../../constants/requirements';
import { buildZipFromFiles } from '../../core/io/uploadSource';
import { useStudioStore } from '../../stores/studioStore';
import type { VendorId } from '../../types/theme';
import { ExportConsolePanel } from '../components/ExportConsolePanel';
import { PackageResultPanel } from '../components/PackageResultPanel';
import { PreviewAutoPanel } from '../components/PreviewAutoPanel';
import { RuleInsightsPanel } from '../components/RuleInsightsPanel';
import { SmartIconPanel } from '../components/SmartIconPanel';
import { SystemAppModulesPanel } from '../components/SystemAppModulesPanel';
import { SystemUiThemePanel } from '../components/SystemUiThemePanel';
import { UploadRequirementsPanel } from '../components/UploadRequirementsPanel';
import { WorkspaceLayout } from '../layout/WorkspaceLayout';
import { GlassSection } from '../primitives/GlassSection';
import { StatusBadge } from '../primitives/StatusBadge';

const VENDORS: VendorId[] = ['xiaomi', 'huawei', 'honor', 'oppo', 'vivo'];

export function StudioPage() {
  const model = useStudioStore((state) => state.model);
  const selectedVendors = useStudioStore((state) => state.selectedVendors);
  const setMeta = useStudioStore((state) => state.setMeta);
  const toggleModule = useStudioStore((state) => state.toggleModule);
  const toggleVendor = useStudioStore((state) => state.toggleVendor);
  const analyzeSamples = useStudioStore((state) => state.analyzeSamples);
  const analysis = useStudioStore((state) => state.analysis);
  const selectedVersionByVendor = useStudioStore((state) => state.selectedVersionByVendor);
  const setSelectedVersion = useStudioStore((state) => state.setSelectedVersion);
  const outputs = useStudioStore((state) => state.outputs);
  const busy = useStudioStore((state) => state.busy);
  const report = useStudioStore((state) => state.report);
  const [activeStep, setActiveStep] = useState('meta');
  const sampleFolderInputRef = useRef<HTMLInputElement | null>(null);

  const steps = useMemo(() => [
    { id: 'meta', title: '基础信息', done: Boolean(model.title && model.author && model.version), icon: <Layers3 size={14} /> },
    { id: 'sample', title: '样本分析', done: Boolean(analysis), icon: <Database size={14} /> },
    { id: 'assets', title: '素材与图标', done: model.assets.length > 0 || model.smartIcons.length > 0, icon: <Upload size={14} /> },
    { id: 'export', title: '导出校验', done: outputs.length > 0, icon: <CheckCircle2 size={14} /> },
  ], [analysis, model.assets.length, model.author, model.smartIcons.length, model.title, model.version, outputs.length]);

  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>('[data-step]')];
    const onScroll = () => {
      let current = 'meta';
      for (const section of sections) {
        const top = section.getBoundingClientRect().top;
        if (top <= 180) {
          current = section.dataset.step || current;
        }
      }
      setActiveStep(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [analysis]);

  const jumpToStep = (id: string) => {
    const el = document.querySelector<HTMLElement>(`[data-step="${id}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveStep(id);
  };

  useEffect(() => {
    const updateVisibilityClass = () => {
      document.documentElement.classList.toggle('anim-paused', document.visibilityState !== 'visible');
    };
    updateVisibilityClass();
    document.addEventListener('visibilitychange', updateVisibilityClass);
    return () => document.removeEventListener('visibilitychange', updateVisibilityClass);
  }, []);

  useEffect(() => {
    if (!sampleFolderInputRef.current) return;
    sampleFolderInputRef.current.setAttribute('webkitdirectory', '');
    sampleFolderInputRef.current.setAttribute('directory', '');
  }, []);

  return (
    <div className={`studio-page liquid-root ${busy ? 'perf-busy' : ''}`}>
      <div className="lux-bg" aria-hidden>
        <span className="flow-orb orb-a" />
        <span className="flow-orb orb-b" />
      </div>
      <header className="hero">
        <div>
          <h1>五厂商主题打包器</h1>
          <p>一次配置，自动转换并导出华为 / 荣耀 / OPPO / vivo / 小米核心主题包</p>
        </div>
        <div className="hero-status">
          <StatusBadge tone={busy ? 'warning' : 'success'}>{busy ? '处理中' : '就绪'}</StatusBadge>
          {report && <StatusBadge tone={report.ok ? 'success' : 'warning'}>{report.ok ? '校验通过' : '存在告警'}</StatusBadge>}
        </div>
      </header>

      <WorkspaceLayout
        leftRail={
          <GlassSection title="流程导航" description="按步骤完成配置，右侧随时可导出。">
            <ul className="step-list">
              {steps.map((step) => (
                <li
                  key={step.id}
                  className={`step-item ${step.done ? 'done' : ''} ${activeStep === step.id ? 'active' : ''}`}
                  onClick={() => jumpToStep(step.id)}
                >
                  <span className="step-icon">{step.icon}</span>
                  <span>{step.title}</span>
                </li>
              ))}
            </ul>
            <div className="left-rail-tip">
              <ScanSearch size={14} />
              先上传样本，再补全素材与图标映射。
            </div>
          </GlassSection>
        }
        rightRail={<ExportConsolePanel />}
      >
        <div data-step="meta" id="step-meta">
          <GlassSection title="基础信息" description="先填写统一主题信息，再进行样本分析与导出。">
          <div className="meta-grid">
            <label>
              主题名称
              <input value={model.title} onChange={(e) => setMeta({ title: e.target.value })} />
            </label>
            <label>
              作者
              <input value={model.author} onChange={(e) => setMeta({ author: e.target.value })} />
            </label>
            <label>
              版本
              <input value={model.version} onChange={(e) => setMeta({ version: e.target.value })} />
            </label>
            <label>
              包标识
              <input value={model.packageId} onChange={(e) => setMeta({ packageId: e.target.value })} />
            </label>
          </div>
          <div className="chip-group">
            <span className="group-title">启用模块</span>
            {CORE_MODULES.map((module) => (
              <button
                key={module}
                className={`chip ${model.modules.includes(module) ? 'selected' : ''}`}
                onClick={() => toggleModule(module)}
              >
                {module}
              </button>
            ))}
          </div>
          <div className="chip-group">
            <span className="group-title">目标平台</span>
            {VENDORS.map((vendor) => (
              <button
                key={vendor}
                className={`chip ${selectedVendors.includes(vendor) ? 'selected' : ''}`}
                onClick={() => toggleVendor(vendor)}
              >
                {vendor}
              </button>
            ))}
          </div>
          </GlassSection>
        </div>

        <div data-step="sample" id="step-sample">
          <GlassSection
          title="样本包分析"
          description="上传样本合集 zip，系统自动归纳厂商版本和路径策略。"
          actions={
            <>
              <label className="button button-primary">
                <Upload size={14} />
                上传样本合集
                <input
                  hidden
                  type="file"
                  accept=".zip,.mtz,.hwt,.hnt,.theme,.itz"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    void analyzeSamples(file);
                    event.currentTarget.value = '';
                  }}
                />
              </label>
              <button className="button button-ghost" disabled={busy} onClick={() => sampleFolderInputRef.current?.click()}>
                <FolderUp size={14} />
                上传样本文件夹
              </button>
              <input
                hidden
                ref={sampleFolderInputRef}
                type="file"
                multiple
                onChange={async (event) => {
                  const files = [...(event.target.files ?? [])];
                  if (!files.length) return;
                  try {
                    const zipFile = await buildZipFromFiles(files, 'sample_folder_bundle.zip');
                    await analyzeSamples(zipFile);
                  } catch (error) {
                    console.error(error);
                  }
                  event.currentTarget.value = '';
                }}
              />
            </>
          }
        >
          {analysis ? (
            <div className="inline-status">
              <StatusBadge tone="success">已分析 {analysis.findings.length} 平台</StatusBadge>
              <StatusBadge>版本策略 {analysis.versionMappings.length}</StatusBadge>
            </div>
          ) : (
            <div className="empty-box">尚未上传样本</div>
          )}
          </GlassSection>
        </div>

        {analysis && (
          <div data-step="sample" id="step-mapping">
            <GlassSection title="版本映射选择（导出时生效）" description="每个平台选择一个样本版本策略用于自动转换。">
            <div className="meta-grid">
              {VENDORS.map((vendor) => {
                const mappings = analysis.versionMappings.filter((item) => item.vendor === vendor);
                return (
                  <label key={vendor}>
                    {vendor}
                    <select
                      value={selectedVersionByVendor[vendor] ?? ''}
                      onChange={(event) => setSelectedVersion(vendor, event.target.value)}
                    >
                      {mappings.map((mapping) => (
                        <option key={mapping.packageName} value={mapping.packageName}>
                          {mapping.versionKey} | {mapping.packageName}
                        </option>
                      ))}
                    </select>
                  </label>
                );
              })}
            </div>
            </GlassSection>
          </div>
        )}

        <div data-step="assets" id="step-assets">
          <UploadRequirementsPanel />
        </div>
        <PreviewAutoPanel />
        <SystemUiThemePanel />
        <SystemAppModulesPanel />
        <div data-step="assets" id="step-icons">
          <SmartIconPanel />
        </div>
        <RuleInsightsPanel />
        <div data-step="export" id="step-export">
          <PackageResultPanel />
        </div>
      </WorkspaceLayout>
    </div>
  );
}
