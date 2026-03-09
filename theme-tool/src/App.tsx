import { useState, useEffect, useCallback, useRef } from 'react';
import { useEditorStore } from './stores/editorStore';
import { PsdUpload } from './components/Upload/PsdUpload';
import { EditorCanvas } from './components/Canvas/EditorCanvas';
import { LayerPanel } from './components/Panels/LayerPanel/LayerPanel';
import { PropPanel } from './components/Panels/PropPanel/PropPanel';
import { AnimPanel } from './components/Panels/AnimPanel/AnimPanel';
import { XmlEditor } from './components/CodeEditor/XmlEditor';
import { ExportPanel } from './components/Export/ExportPanel';
import { PhonePreview } from './components/Preview/PhonePreview';
import { EditablePhonePreview } from './components/Preview/EditablePhonePreview';
import { Toolbar } from './components/Toolbar';
import {
  Layers, Sliders, Sparkles, Code2, Download, Eye,
  ChevronLeft, ChevronRight, Smartphone
} from 'lucide-react';

type RightTab = 'props' | 'anim' | 'code' | 'export';

const RIGHT_TABS: { id: RightTab; label: string; icon: typeof Sliders }[] = [
  { id: 'props', label: '属性', icon: Sliders },
  { id: 'anim', label: '动画', icon: Sparkles },
  { id: 'code', label: '代码', icon: Code2 },
  { id: 'export', label: '导出', icon: Download },
];

function App() {
  const isLoaded = useEditorStore((s) => s.isLoaded);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const setIsPlaying = useEditorStore((s) => s.setIsPlaying);
  const setPlaybackTime = useEditorStore((s) => s.setPlaybackTime);

  const [rightTab, setRightTab] = useState<RightTab>('props');
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewEditable, setPreviewEditable] = useState(true);

  // Animation playback loop
  const animRef = useRef<number>(0);
  const startRef = useRef<number>(0);

  useEffect(() => {
    if (isPlaying) {
      startRef.current = performance.now();
      const tick = () => {
        const elapsed = performance.now() - startRef.current;
        setPlaybackTime(elapsed);
        animRef.current = requestAnimationFrame(tick);
      };
      animRef.current = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(animRef.current);
    }
  }, [isPlaying, setPlaybackTime]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      }
      if (e.key === ' ') {
        e.preventDefault();
        if (isPlaying) {
          setIsPlaying(false);
        } else {
          setPlaybackTime(0);
          setIsPlaying(true);
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo, isPlaying, setIsPlaying, setPlaybackTime]);

  if (!isLoaded) {
    return <PsdUpload />;
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Top toolbar */}
      <Toolbar />

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left panel - Layer list */}
        <div
          className={`flex flex-col border-r border-[var(--border)] bg-[var(--bg-overlay)] transition-all duration-200
            ${leftCollapsed ? 'w-0 overflow-hidden' : 'w-64'}`}
        >
          <LayerPanel />
        </div>

        {/* Left panel toggle */}
        <button
          className="flex items-center justify-center w-4 bg-[var(--bg-overlay)] border-r border-[var(--border)]
            text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]
            transition-colors"
          onClick={() => setLeftCollapsed(!leftCollapsed)}
        >
          {leftCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>

        {/* Center - Canvas */}
        <div className="flex flex-1 overflow-hidden">
          <EditorCanvas />

          {/* Phone preview overlay */}
          {showPreview && (
            <div className="w-[300px] shrink-0 border-l border-[var(--border)] bg-[var(--bg-overlay)] p-3 overflow-y-auto flex flex-col items-center gap-3">
              <div className="flex items-center justify-between w-full">
                <span className="text-xs font-medium text-[var(--text-primary)]">手机预览</span>
                <div className="flex rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--bg-primary)]">
                  <button
                    type="button"
                    className={`px-2.5 py-1.5 text-[10px] transition-colors ${!previewEditable ? 'bg-[var(--accent)]/20 text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                    onClick={() => setPreviewEditable(false)}
                  >
                    只读
                  </button>
                  <button
                    type="button"
                    className={`px-2.5 py-1.5 text-[10px] transition-colors ${previewEditable ? 'bg-[var(--accent)]/20 text-[var(--accent)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}
                    onClick={() => setPreviewEditable(true)}
                  >
                    可编辑
                  </button>
                </div>
              </div>
              {previewEditable ? <EditablePhonePreview /> : <PhonePreview />}
            </div>
          )}
        </div>

        {/* Right panel toggle */}
        <button
          className="flex items-center justify-center w-4 bg-[var(--bg-overlay)] border-l border-[var(--border)]
            text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]
            transition-colors"
          onClick={() => setRightCollapsed(!rightCollapsed)}
        >
          {rightCollapsed ? <ChevronLeft className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>

        {/* Right panel */}
        <div
          className={`flex flex-col border-l border-[var(--border)] bg-[var(--bg-overlay)] transition-all duration-200
            ${rightCollapsed ? 'w-0 overflow-hidden' : 'w-80'}`}
        >
          {/* Tabs */}
          <div className="flex border-b border-[var(--border)] bg-black/10">
            {RIGHT_TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-semibold
                  transition-colors border-b-2
                  ${rightTab === id
                    ? 'text-[var(--accent)] border-[var(--accent)] bg-[var(--accent)]/10'
                    : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:bg-white/5'
                  }`}
                onClick={() => setRightTab(id)}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-hidden">
            {rightTab === 'props' && <PropPanel />}
            {rightTab === 'anim' && <AnimPanel />}
            {rightTab === 'code' && <XmlEditor />}
            {rightTab === 'export' && <ExportPanel />}
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="flex items-center justify-between px-3 h-8 bg-[var(--bg-overlay)] border-t border-[var(--border)]">
        <div className="flex items-center gap-3">
          <span className="text-[10px] text-[var(--text-secondary)]">
            锁屏主题制作工具
          </span>
          <span className="text-[10px] text-[var(--text-secondary)]/50">
            1080 × 2160
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] transition-colors
              ${showPreview
                ? 'text-[var(--accent)] bg-[var(--accent)]/10'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/5'
              }`}
            onClick={() => setShowPreview(!showPreview)}
          >
            <Smartphone className="w-3 h-3" />
            预览
          </button>
          {isPlaying && (
            <span className="text-[10px] text-[var(--accent)] animate-pulse">
              ● 播放中
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
