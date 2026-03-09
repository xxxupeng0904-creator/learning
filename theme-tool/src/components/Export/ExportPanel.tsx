import { useState, useCallback } from 'react';
import JSZip from 'jszip';
import { useEditorStore } from '../../stores/editorStore';
import { getExporter, orderedExporters } from '../../exporters/registry';
import { honorPreviewPlaceholderBlob } from '../../exporters/vendors/honor';
import { Download, Package, Settings, AlertTriangle, CheckCircle2 } from 'lucide-react';

export function ExportPanel() {
  const layers = useEditorStore((s) => s.layers);
  const animations = useEditorStore((s) => s.animations);
  const config = useEditorStore((s) => s.config);
  const setConfig = useEditorStore((s) => s.setConfig);
  const exportVendor = useEditorStore((s) => s.exportVendor);
  const setExportVendor = useEditorStore((s) => s.setExportVendor);
  const [exporting, setExporting] = useState(false);
  const [exportSummary, setExportSummary] = useState<{
    xmlIssues: number;
    requiredChecks: number;
    exportedImages: number;
    missingImages: number;
  } | null>(null);
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [directoryName, setDirectoryName] = useState<string | null>(null);

  const layerToBlob = useCallback(async (layer: (typeof layers)[number]): Promise<Blob | null> => {
    if (!layer.src || !layer.imageElement) return null;
    const imageEl = layer.imageElement;
    if (imageEl instanceof HTMLCanvasElement) {
      return await new Promise<Blob | null>((resolve) => {
        imageEl.toBlob((blob: Blob | null) => resolve(blob), 'image/png');
      });
    }
    if (layer.imageUrl) {
      try {
        const response = await fetch(layer.imageUrl);
        return await response.blob();
      } catch {
        return null;
      }
    }
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = imageEl.width || layer.w;
    tempCanvas.height = imageEl.height || layer.h;
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(imageEl, 0, 0);
    return await new Promise<Blob | null>((resolve) => {
      tempCanvas.toBlob((blob) => resolve(blob), 'image/png');
    });
  }, []);

  const saveBlob = useCallback(
    async (fileName: string, blob: Blob) => {
      if (directoryHandle) {
        const fileHandle = await directoryHandle.getFileHandle(fileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    [directoryHandle]
  );

  const exportOneVendor = useCallback(
    async (vendor: typeof exportVendor) => {
      const exporter = getExporter(vendor);
      const pack = exporter.buildPackage(layers, animations, config);
      if (!pack.validation.ok) {
        const firstError = pack.validation.issues.find((i) => i.severity === 'error');
        throw new Error(firstError?.message || 'XML 校验失败');
      }

      const zip = new JSZip();
      for (const file of pack.files) {
        if (file.path.endsWith('.jpg') && file.content === '') {
          continue;
        }
        zip.file(file.path, file.content);
      }

      let exportedImages = 0;
      let missingImages = 0;
      const exportedPaths = new Set(
        pack.files.filter((file) => !(file.path.endsWith('.jpg') && file.content === '')).map((f) => f.path)
      );
      const usedSrc = new Set<string>();
      const duplicateSrc = new Set<string>();
      for (const layer of layers) {
        if (!layer.src || layer.type !== 'image') continue;
        if (usedSrc.has(layer.src)) {
          duplicateSrc.add(layer.src);
          continue;
        }
        usedSrc.add(layer.src);
        const blob = await layerToBlob(layer);
        if (blob && blob.size > 0) {
          const imagePath = pack.imageBasePath + layer.src;
          zip.file(imagePath, blob);
          exportedPaths.add(imagePath);
          exportedImages += 1;
        } else {
          missingImages += 1;
        }
      }

      if (vendor === 'honor') {
        const previewPaths = [
          'preview/cover.jpg',
          'preview/icons_preview.jpg',
          'preview/lockscreen_preview.jpg',
          'preview/wallpaper_preview.jpg',
        ];
        for (const previewPath of previewPaths) {
          if (!exportedPaths.has(previewPath)) {
            zip.file(previewPath, honorPreviewPlaceholderBlob);
            exportedPaths.add(previewPath);
          }
        }
      }

      if (duplicateSrc.size > 0) {
        throw new Error(`存在重复图片文件名: ${Array.from(duplicateSrc).join(', ')}`);
      }
      if (missingImages > 0) {
        throw new Error(`有 ${missingImages} 个图层图片无法导出`);
      }

      const requiredEntries = [
        ...exporter.getRules().requiredRootFiles,
        ...exporter.getRules().commonModules,
      ].filter((rule) => rule.required);
      const missingRequired = requiredEntries.filter((entry) => {
        if (entry.path.endsWith('/')) {
          return !Array.from(exportedPaths).some((p) => p.startsWith(entry.path));
        }
        return !exportedPaths.has(entry.path);
      });
      if (missingRequired.length > 0) {
        throw new Error(`缺少必填路径: ${missingRequired.map((m) => m.path).join(', ')}`);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      await saveBlob(`${pack.suggestedFileName}${exporter.fileExtension}`, content);
      return {
        issues: pack.validation.issues.length,
        required: requiredEntries.length,
        exportedImages,
        missingImages,
      };
    },
    [layers, animations, config, layerToBlob, saveBlob]
  );

  const handleExport = useCallback(async () => {
    setExporting(true);
    setValidationMsg(null);
    try {
      const res = await exportOneVendor(exportVendor);
      setExportSummary({
        xmlIssues: res.issues,
        requiredChecks: res.required,
        exportedImages: res.exportedImages,
        missingImages: res.missingImages,
      });
    } catch (err) {
      console.error('Export failed:', err);
      setValidationMsg(err instanceof Error ? err.message : '未知错误');
      alert('导出失败: ' + (err instanceof Error ? err.message : '未知错误'));
    } finally {
      setExporting(false);
    }
  }, [exportOneVendor, exportVendor]);

  const handleExportAll = useCallback(async () => {
    setExporting(true);
    setValidationMsg(null);
    try {
      for (const exporter of orderedExporters) {
        await exportOneVendor(exporter.id);
      }
      setExportSummary((prev) => ({
        xmlIssues: prev?.xmlIssues ?? 0,
        requiredChecks: prev?.requiredChecks ?? 0,
        exportedImages: prev?.exportedImages ?? 0,
        missingImages: prev?.missingImages ?? 0,
      }));
    } catch (err) {
      console.error('Batch export failed:', err);
      setValidationMsg(err instanceof Error ? err.message : '未知错误');
      alert('批量导出失败: ' + (err instanceof Error ? err.message : '未知错误'));
    } finally {
      setExporting(false);
    }
  }, [exportOneVendor]);

  const pickDirectory = useCallback(async () => {
    const picker = window.showDirectoryPicker;
    if (!picker) {
      setValidationMsg('当前环境不支持目录选择，将使用浏览器下载。');
      return;
    }
    try {
      const handle = await picker();
      setDirectoryHandle(handle);
      setDirectoryName(handle.name);
    } catch {
      // User cancelled.
    }
  }, []);

  const selectedExporter = getExporter(exportVendor);
  const selectedRules = selectedExporter.getRules();

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2.5 border-b border-[var(--border)] bg-black/10">
        <h3 className="panel-title">
          导出设置
        </h3>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {/* Config */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Settings className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            <span className="text-xs font-semibold text-[var(--text-secondary)] uppercase">锁屏配置</span>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label className="text-xs text-[var(--text-secondary)] w-16 shrink-0">帧率</label>
              <select
                value={config.frameRate}
                onChange={(e) => setConfig({ frameRate: Number(e.target.value) })}
                className="flex-1 px-2 py-1 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
                  text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30"
              >
                <option value={15}>15 fps</option>
                <option value={30}>30 fps</option>
                <option value={60}>60 fps</option>
                <option value={120}>120 fps</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[var(--text-secondary)] w-16 shrink-0">屏幕宽度</label>
              <select
                value={config.screenWidth}
                onChange={(e) => setConfig({ screenWidth: Number(e.target.value) })}
                className="flex-1 px-2 py-1 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
                  text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30"
              >
                <option value={720}>720px</option>
                <option value={1080}>1080px</option>
                <option value={1440}>1440px</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[var(--text-secondary)] w-16 shrink-0">变量更新</label>
              <select
                value={config.useVariableUpdater || ''}
                onChange={(e) => setConfig({ useVariableUpdater: e.target.value || undefined })}
                className="flex-1 px-2 py-1 rounded-md bg-[var(--bg-primary)] border border-[var(--border)]
                  text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)]/30"
              >
                <option value="">无</option>
                <option value="DateTime.Second">每秒</option>
                <option value="DateTime.Minute">每分钟</option>
                <option value="DateTime.Hour">每小时</option>
                <option value="Battery">电池变化</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={config.useHardwareCanvas ?? false}
                onChange={(e) => setConfig({ useHardwareCanvas: e.target.checked })}
                className="accent-[var(--accent)] w-3 h-3"
              />
              硬件加速 (useHardwareCanvas)
            </label>
          </div>
        </div>

        {/* Platform */}
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <Package className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
            <span className="text-xs font-semibold text-[var(--text-secondary)] uppercase">目标平台</span>
          </div>
          <div className="space-y-1">
            {orderedExporters.map((exporter) => {
              const checked = exporter.id === exportVendor;
              return (
                <label
                  key={exporter.id}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-xs transition-colors ${
                    checked
                      ? 'bg-[var(--accent)]/12 border-[var(--accent)]/35 text-[var(--accent)]'
                      : 'bg-[var(--bg-primary)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <input
                    type="radio"
                    checked={checked}
                    onChange={() => setExportVendor(exporter.id)}
                    className="accent-[var(--accent)]"
                  />
                  {exporter.name}
                </label>
              );
            })}
          </div>
        </div>

        {/* Rule checklist */}
        <div className="text-xs text-[var(--text-secondary)] space-y-1.5">
          <p className="font-semibold text-[var(--text-primary)]">
            规则检查（{selectedRules.displayName}）
          </p>
          {selectedRules.requiredRootFiles.map((entry) => (
            <p key={entry.path}>[根目录必填] {entry.path}</p>
          ))}
          {selectedRules.commonModules.map((entry) => (
            <p key={entry.path}>[{entry.required ? '模块必填' : '模块可选'}] {entry.path}</p>
          ))}
        </div>

        {/* Stats */}
        <div className="text-xs text-[var(--text-secondary)] space-y-1">
          <p>图层数量: {layers.length}</p>
          <p>动画数量: {animations.length}</p>
        </div>
        {validationMsg && (
          <div className="flex items-start gap-1.5 p-2.5 rounded border border-red-500/30 bg-red-500/10 text-xs text-red-300">
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>{validationMsg}</span>
          </div>
        )}
        {exportSummary && (
          <div className="flex items-start gap-1.5 p-2.5 rounded border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span>
              导出完成：图片 {exportSummary.exportedImages} 张，缺失 {exportSummary.missingImages} 张，
              XML 校验 {exportSummary.xmlIssues} 条，必填检查 {exportSummary.requiredChecks} 项
            </span>
          </div>
        )}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={pickDirectory}
            className="w-full px-3 py-2 rounded-md border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5"
          >
            选择输出目录（可选）
          </button>
          <p className="text-[10px] text-[var(--text-secondary)]">
            {directoryName ? `当前目录：${directoryName}` : '未选择目录时将直接下载文件'}
          </p>
        </div>
      </div>

      {/* Export button */}
      <div className="p-3 border-t border-[var(--border)] space-y-2">
        <button
          onClick={handleExport}
          disabled={exporting || layers.length === 0}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl
            bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold
            shadow-[var(--shadow-md)] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {exporting ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              导出中...
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              导出 {selectedExporter.fileExtension} 主题包
            </>
          )}
        </button>
        <button
          onClick={handleExportAll}
          disabled={exporting || layers.length === 0}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl
            bg-[var(--bg-primary)] hover:bg-white/10 border border-[var(--border)] text-[var(--text-primary)] text-xs font-semibold
            disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          批量导出五厂商
        </button>
      </div>
    </div>
  );
}
