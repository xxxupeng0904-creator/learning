import { ScanSearch, Search, Sparkles, Trash2, UploadCloud } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { expandUploadSources } from '../../core/io/uploadSource';
import { getSmartIconMatchByAppId, matchSmartIcon, SMART_ICON_APP_OPTIONS, vendorIconSize } from '../../core/icons/iconIntelligence';
import { useStudioStore } from '../../stores/studioStore';
import { GlassSection } from '../primitives/GlassSection';
import { StatusBadge } from '../primitives/StatusBadge';

const VENDORS = ['huawei', 'honor', 'oppo', 'vivo', 'xiaomi'] as const;
type FilterType = 'all' | 'matched' | 'unmatched' | 'manual';

export function SmartIconPanel() {
  const [keyword, setKeyword] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [loadedIds, setLoadedIds] = useState<Record<string, boolean>>({});
  const smartIcons = useStudioStore((state) => state.model.smartIcons);
  const uploadSmartIcons = useStudioStore((state) => state.uploadSmartIcons);
  const removeSmartIcon = useStudioStore((state) => state.removeSmartIcon);
  const clearSmartIcons = useStudioStore((state) => state.clearSmartIcons);
  const smartIconAppSelection = useStudioStore((state) => state.model.smartIconAppSelection);
  const setSmartIconAppSelection = useStudioStore((state) => state.setSmartIconAppSelection);
  const autoMapSmartIconsByVision = useStudioStore((state) => state.autoMapSmartIconsByVision);
  const selectedVendors = useStudioStore((state) => state.selectedVendors);
  const busy = useStudioStore((state) => state.busy);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [autoMapTip, setAutoMapTip] = useState('');

  useEffect(() => {
    if (!folderInputRef.current) return;
    folderInputRef.current.setAttribute('webkitdirectory', '');
    folderInputRef.current.setAttribute('directory', '');
  }, []);

  const importSmartIcons = async (files: File[]) => {
    const expanded = await expandUploadSources(files);
    const iconFiles = expanded
      .map((item) => item.file)
      .filter((file) => ['png', 'jpg', 'jpeg', 'webp'].includes(file.name.split('.').pop()?.toLowerCase() ?? ''));
    if (!iconFiles.length) return;
    const uploadedLabels = new Set(iconFiles.map((file) => file.name.replace(/\.[^.]+$/, '')));
    uploadSmartIcons(iconFiles);
    const autoLimit = iconFiles.length > 120 ? 8 : iconFiles.length > 60 ? 12 : 24;
    setAutoMapTip(`已导入 ${iconFiles.length} 个图标，正在自动识图（首批${autoLimit}个）...`);
    const current = useStudioStore.getState().model.smartIcons;
    const importedIds = current.filter((item) => uploadedLabels.has(item.label)).map((item) => item.id);
    await autoMapSmartIconsByVision({ onlyIds: importedIds, limit: autoLimit });
    setAutoMapTip(`已导入 ${iconFiles.length} 个图标，首批自动识图完成（${autoLimit}个）；其余可点“智能识图识别”继续。`);
  };

  const rows = useMemo(() => {
    return smartIcons
      .map((item) => {
        const selectedAppId = smartIconAppSelection[item.id];
        const autoMatched = matchSmartIcon(item.label);
        const mapping = selectedAppId ? getSmartIconMatchByAppId(selectedAppId) : autoMatched;
        const missingVendors = mapping
          ? selectedVendors.filter((vendor) => !mapping.packageNames[vendor])
          : [...selectedVendors];
        const status = !mapping ? 'unmatched' : missingVendors.length > 0 ? 'limited' : 'matched';
        const source =
          selectedAppId && selectedAppId !== autoMatched?.appId
            ? '手动指定'
            : selectedAppId
              ? '自动识别(OCR/文件名)'
              : autoMatched
                ? '文件名识别'
                : '未识别';
        return { item, selectedAppId, mapping, status, source, missingVendors };
      })
      .filter((row) => {
        if (filter === 'matched' && row.status !== 'matched') return false;
        if (filter === 'unmatched' && row.status !== 'unmatched') return false;
        if (filter === 'manual' && !(row.selectedAppId && row.source === '手动指定')) return false;
        if (!keyword.trim()) return true;
        const q = keyword.trim().toLowerCase();
        return row.item.label.toLowerCase().includes(q) || row.mapping?.appId.toLowerCase().includes(q);
      });
  }, [filter, keyword, selectedVendors, smartIconAppSelection, smartIcons]);

  const unresolved = rows.filter((row) => row.status === 'unmatched').length;
  const vendorLimited = rows.filter((row) => row.status === 'limited').length;

  return (
    <GlassSection title="图标智能映射" description="批量上传、自动识别、手动兜底，统一生成五平台命名与尺寸。">
      <div className="inline-status">
        <StatusBadge tone={unresolved === 0 ? 'success' : 'warning'}>待确认 {unresolved}</StatusBadge>
        <StatusBadge tone={vendorLimited === 0 ? 'success' : 'warning'}>厂商不适用 {vendorLimited}</StatusBadge>
        <StatusBadge>总图标 {smartIcons.length}</StatusBadge>
      </div>

      <div className="requirement-actions">
        <label className="button button-primary">
          <UploadCloud size={14} />
          批量上传图标
          <input
            hidden
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.zip"
            multiple
            onChange={async (event) => {
              const files = [...(event.target.files ?? [])];
              if (!files.length) return;
              await importSmartIcons(files);
              event.currentTarget.value = '';
            }}
          />
        </label>
        <button className="button button-ghost" onClick={() => folderInputRef.current?.click()}>
          <UploadCloud size={14} />
          上传图标文件夹
        </button>
        <input
          hidden
          ref={folderInputRef}
          type="file"
          multiple
          onChange={async (event) => {
            const files = [...(event.target.files ?? [])];
            if (!files.length) return;
            await importSmartIcons(files);
            event.currentTarget.value = '';
          }}
        />
        {!!smartIcons.length && (
          <button className="button button-ghost" onClick={() => void autoMapSmartIconsByVision()} disabled={busy}>
            <Sparkles size={14} />
            {busy ? '识别中...' : '智能识图识别'}
          </button>
        )}
        {!!smartIcons.length && (
          <button className="button button-ghost" onClick={clearSmartIcons}>
            <Trash2 size={14} />
            清空
          </button>
        )}
      </div>
      <div className="toolbar-row">
        <label className="search-box">
          <Search size={14} />
          <input placeholder="搜索图标名 / appId" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </label>
        <div className="filter-chip-row">
          {(['all', 'matched', 'unmatched', 'manual'] as FilterType[]).map((item) => (
            <button key={item} className={`chip ${filter === item ? 'selected' : ''}`} onClick={() => setFilter(item)}>
              {item}
            </button>
          ))}
        </div>
      </div>
      {!!autoMapTip && <div className="uploaded-tip">{autoMapTip}</div>}

      {!smartIcons.length ? (
        <div className="empty-box">
          <ScanSearch size={14} />
          上传后会显示识别结果（应用ID、五厂商包名、导出尺寸）。
        </div>
      ) : (
        <div className="icon-list">
          {rows.map(({ item, selectedAppId, mapping, source, status, missingVendors }) => {
            return (
              <div className="icon-row" key={item.id}>
                <div className="icon-row-head">
                  <div className="icon-ident">
                    <div className={`icon-thumb ${loadedIds[item.id] ? 'ready' : ''}`}>
                      {!loadedIds[item.id] && <div className="icon-skeleton" />}
                      <img
                        src={item.objectUrl}
                        alt={item.label}
                        loading="lazy"
                        decoding="async"
                        onLoad={() => setLoadedIds((prev) => ({ ...prev, [item.id]: true }))}
                      />
                    </div>
                    <strong>{item.label}</strong>
                  </div>
                  <div className="icon-tags">
                    <StatusBadge tone={status === 'matched' ? 'success' : 'warning'}>
                      {status === 'unmatched' ? '未识别' : status === 'limited' ? '部分平台适用' : '已匹配'}
                    </StatusBadge>
                    <StatusBadge>{source}</StatusBadge>
                  </div>
                  <button className="button button-ghost mini" onClick={() => removeSmartIcon(item.id)}>
                    <Trash2 size={12} />
                    删除
                  </button>
                </div>
                <label className="icon-manual-map">
                  手动指定应用（未识别时可选）：
                  <select
                    value={selectedAppId ?? ''}
                    onChange={(event) => setSmartIconAppSelection(item.id, event.target.value || undefined)}
                  >
                    <option value="">自动识别</option>
                    {SMART_ICON_APP_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                {mapping ? (
                  <div className="icon-mapping-grid">
                    {VENDORS.map((vendor) => (
                      <span key={vendor}>
                        {vendor}: {mapping.packageNames[vendor] ?? '-'} ({vendorIconSize(vendor)}px)
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="uploaded-tip warning">未匹配：建议将文件名改为应用名（如 微信 / 58同城 / 支付宝）</p>
                )}
                {status === 'limited' && (
                  <p className="uploaded-tip warning">
                    当前目标平台中以下厂商无映射，将自动跳过：{missingVendors.join(' / ')}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </GlassSection>
  );
}
