import { FolderUp, UploadCloud, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ASSET_REQUIREMENTS } from '../../constants/requirements';
import { expandUploadSources } from '../../core/io/uploadSource';
import { useStudioStore } from '../../stores/studioStore';
import type { AssetRequirement } from '../../types/theme';
import { GlassSection } from '../primitives/GlassSection';
import { StatusBadge } from '../primitives/StatusBadge';

function extOf(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase();
  return ext ?? '';
}

function isAllowedForRequirement(fileName: string, requirement: AssetRequirement): boolean {
  return requirement.formats.includes(extOf(fileName));
}

function tryMatchRequirement(sourcePath: string): string | null {
  const path = sourcePath.toLowerCase();
  if (path.includes('v-1080x2340.mp4')) return 'vivo_preview_video_2340';
  if (path.includes('v-1080x2460.mp4')) return 'vivo_preview_video_2460';
  if (path.includes('cover') || path.includes('thumbnail')) return 'preview_cover';
  if (path.includes('com.android.settings') || path.includes('icon_main')) return 'icon_main';
  if (path.includes('lock_bg') || path.includes('lockscreen_bg')) return 'lockscreen_bg';
  if (path.includes('home_wallpaper') || path.includes('wallpaper_home') || path.includes('default_wallpaper')) return 'wallpaper_home';
  if (path.includes('lock_wallpaper') || path.includes('wallpaper_lock')) return 'wallpaper_lock';
  return null;
}

function RequirementCard({ item }: { item: AssetRequirement }) {
  const uploadAsset = useStudioStore((state) => state.uploadAsset);
  const removeAsset = useStudioStore((state) => state.removeAsset);
  const uploaded = useStudioStore((state) => state.model.assets.find((asset) => asset.requirementId === item.id));

  return (
    <div className="panel-card">
      <div className="requirement-header">
        <h4>{item.label}</h4>
        <span className={item.required ? 'tag required' : 'tag optional'}>{item.required ? '必填' : '可选'}</span>
      </div>
      <p className="muted">{item.pathHint}</p>
      <p className="muted">
        格式：{item.formats.join('/')} · 推荐：{item.recommendedResolution ?? '按设备'}
      </p>
      <div className="requirement-actions">
        <label className="button button-primary">
          <UploadCloud size={14} />
          {uploaded ? '替换文件' : '上传文件'}
          <input
            hidden
            type="file"
            accept={`${item.formats.map((fmt) => `.${fmt}`).join(',')},.zip`}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              if (file.name.toLowerCase().endsWith('.zip')) {
                const expanded = await expandUploadSources([file]);
                const candidate = expanded.find((entry) => isAllowedForRequirement(entry.file.name, item));
                if (candidate) uploadAsset(item.id, candidate.file);
                event.currentTarget.value = '';
                return;
              }
              uploadAsset(item.id, file);
              event.currentTarget.value = '';
            }}
          />
        </label>
        {uploaded && (
          <button className="button button-ghost" onClick={() => removeAsset(item.id)}>
            <Trash2 size={14} />
            移除
          </button>
        )}
      </div>
      {uploaded ? (
        <div className="uploaded-tip">
          <span>已上传：</span>
          <strong>{uploaded.file.name}</strong>
        </div>
      ) : (
        <div className="uploaded-tip warning">尚未上传</div>
      )}
    </div>
  );
}

export function UploadRequirementsPanel() {
  const uploadAsset = useStudioStore((state) => state.uploadAsset);
  const assets = useStudioStore((state) => state.model.assets);
  const uploadedIds = new Set(assets.map((item) => item.requirementId));
  const doneCount = ASSET_REQUIREMENTS.filter((item) => uploadedIds.has(item.id)).length;
  const requiredMissing = ASSET_REQUIREMENTS.filter((item) => item.required && !uploadedIds.has(item.id)).length;
  const [bulkMessage, setBulkMessage] = useState<string>('');
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const zipInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!folderInputRef.current) return;
    folderInputRef.current.setAttribute('webkitdirectory', '');
    folderInputRef.current.setAttribute('directory', '');
  }, []);

  const importBulk = async (files: File[]) => {
    if (!files.length) return;
    const expanded = await expandUploadSources(files);
    const matched = new Map<string, File>();
    for (const source of expanded) {
      const matchedId = tryMatchRequirement(source.sourcePath);
      if (!matchedId) continue;
      const requirement = ASSET_REQUIREMENTS.find((item) => item.id === matchedId);
      if (!requirement) continue;
      if (!isAllowedForRequirement(source.file.name, requirement)) continue;
      matched.set(matchedId, source.file);
    }
    for (const [id, file] of matched.entries()) {
      uploadAsset(id, file);
    }
    setBulkMessage(`已匹配导入 ${matched.size} 个素材（共扫描 ${expanded.length} 个文件）`);
  };

  const grouped = new Map<string, AssetRequirement[]>();
  for (const item of ASSET_REQUIREMENTS) {
    const list = grouped.get(item.module) ?? [];
    list.push(item);
    grouped.set(item.module, list);
  }

  return (
    <GlassSection title="素材上传位" description="按模块管理素材，优先显示必填缺失项，降低漏传风险。">
      <div className="inline-status">
        <StatusBadge tone={requiredMissing === 0 ? 'success' : 'warning'}>必填缺失 {requiredMissing}</StatusBadge>
        <StatusBadge>
          已上传 {doneCount}/{ASSET_REQUIREMENTS.length}
        </StatusBadge>
      </div>
      <div className="requirement-actions">
        <button className="button button-ghost" onClick={() => folderInputRef.current?.click()}>
          <FolderUp size={14} />
          上传文件夹（自动匹配）
        </button>
        <button className="button button-ghost" onClick={() => zipInputRef.current?.click()}>
          <UploadCloud size={14} />
          上传压缩包（自动匹配）
        </button>
        <input
          hidden
          ref={folderInputRef}
          type="file"
          multiple
          onChange={async (event) => {
            const files = [...(event.target.files ?? [])];
            await importBulk(files);
            event.currentTarget.value = '';
          }}
        />
        <input
          hidden
          ref={zipInputRef}
          type="file"
          accept=".zip"
          multiple
          onChange={async (event) => {
            const files = [...(event.target.files ?? [])];
            await importBulk(files);
            event.currentTarget.value = '';
          }}
        />
      </div>
      {!!bulkMessage && <div className="uploaded-tip">{bulkMessage}</div>}

      <div className="asset-module-list">
        {[...grouped.entries()].map(([module, requirements]) => {
          const sorted = [...requirements].sort((a, b) => Number(b.required) - Number(a.required));
          const moduleMissing = sorted.filter((item) => item.required && !uploadedIds.has(item.id)).length;
          return (
            <details key={module} className="asset-module" open>
              <summary>
                <strong>{module}</strong>
                <span>
                  必填缺失 {moduleMissing} · 已上传 {sorted.filter((item) => uploadedIds.has(item.id)).length}/{sorted.length}
                </span>
              </summary>
              <div className="grid-2">
                {sorted.map((item) => (
                  <RequirementCard key={item.id} item={item} />
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </GlassSection>
  );
}
