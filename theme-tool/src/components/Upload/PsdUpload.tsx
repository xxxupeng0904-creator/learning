import { useCallback, useState } from 'react';
import { Upload, FileImage, AlertCircle } from 'lucide-react';
import { parsePsdBuffer, convertToEditorLayers } from '../../utils/psdParser';
import { useEditorStore } from '../../stores/editorStore';

export function PsdUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const loadProject = useEditorStore((s) => s.loadProject);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setWarning(null);
      setLoading(true);

      try {
        if (!file.name.toLowerCase().endsWith('.psd')) {
          throw new Error('请上传 PSD 格式文件');
        }

        const buffer = await file.arrayBuffer();
        const { width, height, layers, warnings } = parsePsdBuffer(buffer);
        if (warnings.length > 0) {
          setWarning(warnings[0]);
        }

        if (layers.length === 0) {
          throw new Error('PSD 文件中没有找到可用的图层');
        }

        const editorLayers = convertToEditorLayers(layers);

        if (editorLayers.length === 0) {
          throw new Error('未能从 PSD 中提取到任何图层图片');
        }

        loadProject(editorLayers);
      } catch (err) {
        setError(err instanceof Error ? err.message : '解析 PSD 文件失败');
      } finally {
        setLoading(false);
      }
    },
    [loadProject]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleClick = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.psd';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) handleFile(file);
    };
    input.click();
  }, [handleFile]);

  return (
    <div className="flex items-center justify-center w-full h-full bg-[var(--bg-primary)]">
      <div
        className={`
          relative flex flex-col items-center justify-center
          w-[600px] h-[430px] rounded-3xl border-2 border-dashed
          cursor-pointer transition-all duration-200
          ${isDragging
            ? 'border-[var(--accent)] bg-[var(--accent)]/10 scale-[1.015] shadow-[var(--shadow-lg)]'
            : 'border-[var(--border)] glass-panel hover:border-[var(--accent)]/60 hover:bg-[var(--bg-panel)]'
          }
        `}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={handleClick}
      >
        {loading ? (
          <>
            <div className="w-12 h-12 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-[var(--text-primary)] text-lg font-semibold">正在解析 PSD 文件...</p>
            <p className="text-[var(--text-secondary)] text-sm mt-2">提取图层中，请稍候</p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-[var(--accent)]/14 border border-[var(--accent)]/20 mb-6">
              {isDragging ? (
                <FileImage className="w-10 h-10 text-[var(--accent)]" />
              ) : (
                <Upload className="w-10 h-10 text-[var(--accent)]" />
              )}
            </div>
            <p className="text-[var(--text-primary)] text-lg font-semibold mb-2">
              {isDragging ? '释放文件以上传' : '拖拽 PSD 文件到这里'}
            </p>
            <p className="text-[var(--text-secondary)] text-sm mb-1">
              或点击选择文件
            </p>
            <p className="text-[var(--text-secondary)] text-xs mt-4">
              建议尺寸：1080 × 2160 px
            </p>
          </>
        )}

        {error && (
          <div className="absolute bottom-6 left-6 right-6 flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="text-red-400 text-sm">{error}</span>
          </div>
        )}
        {!error && warning && (
          <div className="absolute bottom-6 left-6 right-6 flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-amber-300 text-sm">{warning}</span>
          </div>
        )}
      </div>
    </div>
  );
}
