import { useEditorStore } from '../stores/editorStore';
import {
  MousePointer2, Hand, ZoomIn, ZoomOut, Undo2, Redo2,
  RotateCcw, Type, Clock, Plus
} from 'lucide-react';

export function Toolbar() {
  const mode = useEditorStore((s) => s.mode);
  const view = useEditorStore((s) => s.view);
  const setMode = useEditorStore((s) => s.setMode);
  const setZoom = useEditorStore((s) => s.setZoom);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const reset = useEditorStore((s) => s.reset);
  const historyIndex = useEditorStore((s) => s.historyIndex);
  const history = useEditorStore((s) => s.history);
  const addLayer = useEditorStore((s) => s.addLayer);
  const layers = useEditorStore((s) => s.layers);
  const pushHistory = useEditorStore((s) => s.pushHistory);

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const handleAddText = () => {
    addLayer({
      id: Math.random().toString(36).substring(2, 10),
      name: 'text_' + (layers.filter(l => l.type === 'text').length + 1),
      type: 'text',
      x: 540,
      y: 800,
      w: 200,
      h: 50,
      rotation: 0,
      alpha: 255,
      visible: true,
      locked: false,
      zIndex: layers.length,
      text: 'Hello',
      fontSize: 48,
      color: '#ffffff',
      align: 'center',
    });
    pushHistory('Add text');
  };

  const handleAddDateTime = () => {
    addLayer({
      id: Math.random().toString(36).substring(2, 10),
      name: 'datetime_' + (layers.filter(l => l.type === 'datetime').length + 1),
      type: 'datetime',
      x: 540,
      y: 400,
      w: 400,
      h: 200,
      rotation: 0,
      alpha: 255,
      visible: true,
      locked: false,
      zIndex: layers.length,
      fontSize: 180,
      color: '#ffffff',
      fontFamily: 'mitype-light',
      format: 'HH:mm',
      formatExp: "ifelse(#time_format,'HH:mm','hh:mm')",
      align: 'center',
      alignV: 'center',
    });
    pushHistory('Add DateTime');
  };

  return (
    <div className="flex items-center gap-1 px-3 h-11 bg-[var(--bg-overlay)] border-b border-[var(--border)] shadow-[var(--shadow-md)]">
      {/* Mode tools */}
      <div className="flex items-center gap-0.5 mr-2">
        <ToolButton
          icon={MousePointer2}
          active={mode === 'select'}
          onClick={() => setMode('select')}
          title="选择工具 (V)"
        />
        <ToolButton
          icon={Hand}
          active={mode === 'pan'}
          onClick={() => setMode('pan')}
          title="平移工具 (H)"
        />
      </div>

      <Divider />

      {/* Zoom */}
      <div className="flex items-center gap-0.5 mx-2">
        <ToolButton
          icon={ZoomOut}
          onClick={() => setZoom(view.zoom / 1.2)}
          title="缩小"
        />
        <span className="text-[10px] text-[var(--text-secondary)] w-10 text-center font-semibold">
          {Math.round(view.zoom * 100)}%
        </span>
        <ToolButton
          icon={ZoomIn}
          onClick={() => setZoom(view.zoom * 1.2)}
          title="放大"
        />
      </div>

      <Divider />

      {/* History */}
      <div className="flex items-center gap-0.5 mx-2">
        <ToolButton icon={Undo2} onClick={undo} disabled={!canUndo} title="撤销 (Ctrl+Z)" />
        <ToolButton icon={Redo2} onClick={redo} disabled={!canRedo} title="重做 (Ctrl+Shift+Z)" />
      </div>

      <Divider />

      {/* Add elements */}
      <div className="flex items-center gap-0.5 mx-2">
        <ToolButton icon={Type} onClick={handleAddText} title="添加文字" />
        <ToolButton icon={Clock} onClick={handleAddDateTime} title="添加时间" />
      </div>

      <div className="flex-1" />

      {/* Reset */}
      <ToolButton
        icon={RotateCcw}
        onClick={() => {
          if (confirm('确定要重置项目吗？所有未保存的更改将丢失。')) {
            reset();
          }
        }}
        title="重置项目"
      />
    </div>
  );
}

function ToolButton({
  icon: Icon,
  active,
  disabled,
  onClick,
  title,
}: {
  icon: React.ComponentType<{ className?: string }>;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  title: string;
}) {
  return (
    <button
      className={`p-1.5 rounded-md transition-all duration-150
        ${active
          ? 'bg-[var(--accent)]/20 text-[var(--accent)] shadow-[inset_0_0_0_1px_rgba(109,124,255,0.35)]'
          : disabled
            ? 'text-[var(--text-secondary)]/30 cursor-not-allowed'
            : 'text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]'
        }`}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      <Icon className="w-4 h-4" />
    </button>
  );
}

function Divider() {
  return <div className="w-px h-5 bg-[var(--border)]/80 mx-1" />;
}
