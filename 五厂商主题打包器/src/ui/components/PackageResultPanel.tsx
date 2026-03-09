import { AlertCircle, CheckCircle2, Download } from 'lucide-react';
import { useStudioStore } from '../../stores/studioStore';
import { GlassSection } from '../primitives/GlassSection';

async function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function PackageResultPanel() {
  const outputs = useStudioStore((state) => state.outputs);
  const report = useStudioStore((state) => state.report);
  const busy = useStudioStore((state) => state.busy);
  const error = useStudioStore((state) => state.error);

  return (
    <GlassSection title="导出结果" description="展示每个平台产物、策略和风险提示。">
      {error && (
        <div className="status error">
          <AlertCircle size={14} />
          {error}
        </div>
      )}
      {report && (
        <div className={`status ${report.ok ? 'success' : 'warning'}`}>
          {report.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {report.ok ? '全部平台校验通过' : `存在 ${report.issues.length} 条警告/错误`}
        </div>
      )}
      <div className="result-list">
        {outputs.map((output) => (
          <div className="result-item" key={output.vendor}>
            <div>
              <strong>{output.vendor.toUpperCase()}</strong>
              <p>{output.fileName}</p>
              {output.packFormat && <small>format: {output.packFormat}</small>}
              {output.strategy && <small>strategy: {output.strategy}</small>}
              {!!output.warnings.length && (
                <small>
                  warnings: {output.warnings.length}（{output.warnings.slice(0, 2).join(' / ')}
                  {output.warnings.length > 2 ? ' ...' : ''}）
                </small>
              )}
            </div>
            <button className="button button-primary" onClick={() => downloadBlob(output.fileName, output.blob)}>
              <Download size={14} />
              下载
            </button>
          </div>
        ))}
        {!outputs.length && !busy && <div className="empty-box">还没有导出结果</div>}
        {busy && <div className="empty-box">处理中...</div>}
      </div>
    </GlassSection>
  );
}
