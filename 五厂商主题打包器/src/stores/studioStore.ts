import { create } from 'zustand';
import { ASSET_REQUIREMENTS, CORE_MODULES } from '../constants/requirements';
import { analyzeSamplePackage } from '../core/analyzer/sampleAnalyzer';
import { inferSmartIconAppByHints } from '../core/icons/iconIntelligence';
import { detectIconHintsByOcr } from '../core/icons/iconVision';
import { buildAllPackages } from '../core/pack/packEngine';
import type {
  AnalyzerReport,
  ModuleId,
  UnifiedThemeModel,
  UploadedAsset,
  UploadedSmartIcon,
  ValidationReport,
  VendorId,
  VendorPackageOutput,
  VersionMapping,
} from '../types/theme';

interface StudioState {
  model: UnifiedThemeModel;
  selectedVendors: VendorId[];
  analysis: AnalyzerReport | null;
  selectedVersionByVendor: Partial<Record<VendorId, string>>;
  outputs: VendorPackageOutput[];
  report: ValidationReport | null;
  busy: boolean;
  error?: string;
  setMeta: (patch: Partial<UnifiedThemeModel>) => void;
  toggleModule: (module: ModuleId) => void;
  toggleVendor: (vendor: VendorId) => void;
  uploadAsset: (requirementId: string, file: File) => void;
  removeAsset: (requirementId: string) => void;
  uploadSmartIcons: (files: File[]) => void;
  removeSmartIcon: (id: string) => void;
  clearSmartIcons: () => void;
  setSmartIconAppSelection: (id: string, appId?: string) => void;
  autoMapSmartIconsByVision: (options?: { onlyIds?: string[]; limit?: number }) => Promise<void>;
  analyzeSamples: (file: File) => Promise<void>;
  setSelectedVersion: (vendor: VendorId, packageName: string) => void;
  packAll: () => Promise<void>;
}

const initialModel: UnifiedThemeModel = {
  title: '未命名主题',
  author: '主题作者',
  version: '1.0.0',
  packageId: 'com.haokan.theme',
  modules: [...CORE_MODULES],
  assets: [],
  smartIcons: [],
  smartIconAppSelection: {},
  packageAllowlistOverrides: {},
  systemUiTheme: {
    enabled: false,
    primary: '#6ca4ff',
    accent: '#7c85ff',
    surface: '#1d2a4b',
    text: '#f1f6ff',
    warning: '#efb45e',
    danger: '#e17482',
    cornerRadius: 18,
    tileRadius: 16,
    textSize: 14,
  },
  systemAppModules: {
    settings: false,
    dialer: false,
    messages: false,
    gallery: false,
  },
};

function revokeAssetUrl(asset?: UploadedAsset) {
  if (asset?.objectUrl) URL.revokeObjectURL(asset.objectUrl);
}

function revokeSmartIconUrl(asset?: UploadedSmartIcon) {
  if (asset?.objectUrl) URL.revokeObjectURL(asset.objectUrl);
}

export const useStudioStore = create<StudioState>((set, get) => ({
  model: initialModel,
  selectedVendors: ['xiaomi', 'huawei', 'honor', 'oppo', 'vivo'],
  analysis: null,
  selectedVersionByVendor: {},
  outputs: [],
  report: null,
  busy: false,
  setMeta: (patch) => set((state) => ({ model: { ...state.model, ...patch } })),
  toggleModule: (module) =>
    set((state) => {
      const has = state.model.modules.includes(module);
      return {
        model: {
          ...state.model,
          modules: has ? state.model.modules.filter((item) => item !== module) : [...state.model.modules, module],
        },
      };
    }),
  toggleVendor: (vendor) =>
    set((state) => ({
      selectedVendors: state.selectedVendors.includes(vendor)
        ? state.selectedVendors.filter((item) => item !== vendor)
        : [...state.selectedVendors, vendor],
    })),
  uploadAsset: (requirementId, file) =>
    set((state) => {
      const prev = state.model.assets.find((asset) => asset.requirementId === requirementId);
      revokeAssetUrl(prev);
      const rest = state.model.assets.filter((asset) => asset.requirementId !== requirementId);
      const uploaded: UploadedAsset = { requirementId, file, objectUrl: URL.createObjectURL(file) };
      return { model: { ...state.model, assets: [...rest, uploaded] } };
    }),
  removeAsset: (requirementId) =>
    set((state) => {
      const prev = state.model.assets.find((asset) => asset.requirementId === requirementId);
      revokeAssetUrl(prev);
      return { model: { ...state.model, assets: state.model.assets.filter((asset) => asset.requirementId !== requirementId) } };
    }),
  uploadSmartIcons: (files) =>
    set((state) => {
      const existingByLabel = new Map(state.model.smartIcons.map((item) => [item.label, item]));
      const next = [...state.model.smartIcons];
      for (const file of files) {
        const label = file.name.replace(/\.[^.]+$/, '');
        const prev = existingByLabel.get(label);
        if (prev) {
          revokeSmartIconUrl(prev);
          const idx = next.findIndex((item) => item.id === prev.id);
          if (idx >= 0) {
            next[idx] = {
              id: prev.id,
              file,
              objectUrl: URL.createObjectURL(file),
              label,
            };
          }
          continue;
        }
        next.push({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          file,
          objectUrl: URL.createObjectURL(file),
          label,
        });
      }
      const validIds = new Set(next.map((item) => item.id));
      const smartIconAppSelection = Object.fromEntries(
        Object.entries(state.model.smartIconAppSelection).filter(([id]) => validIds.has(id))
      );
      return { model: { ...state.model, smartIcons: next, smartIconAppSelection } };
    }),
  removeSmartIcon: (id) =>
    set((state) => {
      const prev = state.model.smartIcons.find((item) => item.id === id);
      revokeSmartIconUrl(prev);
      const nextSelection = { ...state.model.smartIconAppSelection };
      delete nextSelection[id];
      return {
        model: {
          ...state.model,
          smartIcons: state.model.smartIcons.filter((item) => item.id !== id),
          smartIconAppSelection: nextSelection,
        },
      };
    }),
  clearSmartIcons: () =>
    set((state) => {
      state.model.smartIcons.forEach((item) => revokeSmartIconUrl(item));
      return { model: { ...state.model, smartIcons: [], smartIconAppSelection: {} } };
    }),
  setSmartIconAppSelection: (id, appId) =>
    set((state) => {
      const next = { ...state.model.smartIconAppSelection };
      if (!appId) {
        delete next[id];
      } else {
        next[id] = appId;
      }
      return { model: { ...state.model, smartIconAppSelection: next } };
    }),
  autoMapSmartIconsByVision: async (options) => {
    set({ busy: true, error: undefined });
    try {
      const { model } = get();
      const nextSelection = { ...model.smartIconAppSelection };
      const allow = options?.onlyIds ? new Set(options.onlyIds) : null;
      const candidates = model.smartIcons.filter((item) => !allow || allow.has(item.id));
      const limit = Math.max(1, options?.limit ?? candidates.length);
      let scanned = 0;
      for (const item of candidates) {
        if (scanned >= limit) break;
        if (nextSelection[item.id]) continue;
        const byName = inferSmartIconAppByHints([item.label]);
        if (byName) {
          nextSelection[item.id] = byName.id;
          continue;
        }
        const hints = await detectIconHintsByOcr(item.file);
        const inferred = inferSmartIconAppByHints([item.label, ...hints]);
        if (inferred) {
          nextSelection[item.id] = inferred.id;
        }
        scanned += 1;
      }
      set((state) => ({ model: { ...state.model, smartIconAppSelection: nextSelection }, busy: false }));
    } catch {
      set({ busy: false, error: '智能识图失败，请稍后重试或手动指定应用。' });
    }
  },
  analyzeSamples: async (file) => {
    set({ busy: true, error: undefined });
    try {
      const analysis = await analyzeSamplePackage(file);
      const selectedVersionByVendor: Partial<Record<VendorId, string>> = {};
      (['xiaomi', 'huawei', 'honor', 'oppo', 'vivo'] as VendorId[]).forEach((vendor) => {
        const mappings = analysis.versionMappings.filter((item) => item.vendor === vendor);
        if (mappings.length > 0) {
          selectedVersionByVendor[vendor] = mappings[0].packageName;
        }
      });
      set({ analysis, selectedVersionByVendor, busy: false });
    } catch (error) {
      set({ busy: false, error: error instanceof Error ? error.message : '样本分析失败' });
    }
  },
  setSelectedVersion: (vendor, packageName) =>
    set((state) => ({
      selectedVersionByVendor: {
        ...state.selectedVersionByVendor,
        [vendor]: packageName,
      },
    })),
  packAll: async () => {
    set({ busy: true, error: undefined });
    try {
      const { model, selectedVendors, analysis, selectedVersionByVendor } = get();
      const mappingByVendor: Partial<Record<VendorId, VersionMapping>> = {};
      if (analysis) {
        selectedVendors.forEach((vendor) => {
          const selectedPackageName = selectedVersionByVendor[vendor];
          const mapping = analysis.versionMappings.find(
            (item) => item.vendor === vendor && item.packageName === selectedPackageName
          );
          if (mapping) mappingByVendor[vendor] = mapping;
        });
      }
      const { outputs, report } = await buildAllPackages(model, {
        vendors: selectedVendors,
        enabledModules: model.modules,
        mappingByVendor,
        packageAllowlistByVendor: selectedVendors.reduce<Partial<Record<VendorId, string[]>>>((acc, vendor) => {
          const base = analysis?.vendorPackageRoots?.[vendor] ?? [];
          const extra = model.packageAllowlistOverrides[vendor] ?? [];
          const merged = [...new Set([...base, ...extra].map((item) => item.trim().toLowerCase()).filter(Boolean))];
          acc[vendor] = merged;
          return acc;
        }, {}),
      });
      set({ outputs, report, busy: false });
    } catch (error) {
      set({ busy: false, error: error instanceof Error ? error.message : '打包失败' });
    }
  },
}));

export function getRequirementStatus(requirementId: string, assets: UploadedAsset[]) {
  const requirement = ASSET_REQUIREMENTS.find((item) => item.id === requirementId);
  const uploaded = assets.find((asset) => asset.requirementId === requirementId);
  return {
    requirement,
    uploaded,
    done: Boolean(uploaded),
  };
}
