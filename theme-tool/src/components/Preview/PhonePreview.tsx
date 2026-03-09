import { useEffect, useRef } from 'react';
import { useEditorStore } from '../../stores/editorStore';
import { evaluateAnimation } from '../../utils/animation';

const PHONE_W = 270;
const PHONE_H = 540;
const CANVAS_W = 1080;
const CANVAS_H = 2160;

export function PhonePreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);

  const layers = useEditorStore((s) => s.layers);
  const animations = useEditorStore((s) => s.animations);
  const isPlaying = useEditorStore((s) => s.isPlaying);
  const setPlaybackTime = useEditorStore((s) => s.setPlaybackTime);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = PHONE_W * 2;
    canvas.height = PHONE_H * 2;

    const scale = (PHONE_W * 2) / CANVAS_W;

    function draw(time: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas!.width, canvas!.height);

      // Background
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, canvas!.width, canvas!.height);

      ctx.save();
      ctx.scale(scale, scale);

      const sortedLayers = [...layers].sort((a, b) => a.zIndex - b.zIndex);

      for (const layer of sortedLayers) {
        if (!layer.visible || !layer.imageElement) continue;

        ctx.save();

        // Apply animations
        let alpha = layer.alpha / 255;
        let offsetX = 0;
        let offsetY = 0;
        let rotation = layer.rotation;
        let scaleVal = 1;

        if (isPlaying) {
          const elapsed = time - startTimeRef.current;
          const layerAnims = animations.filter((a) => a.layerId === layer.id);
          for (const anim of layerAnims) {
            const result = evaluateAnimation(anim, elapsed);
            if (anim.type === 'AlphaAnimation' && result.value !== undefined) {
              alpha = result.value / 255;
            }
            if (anim.type === 'PositionAnimation') {
              offsetX = result.x ?? 0;
              offsetY = result.y ?? 0;
            }
            if (anim.type === 'RotationAnimation' && result.value !== undefined) {
              rotation = result.value;
            }
            if (anim.type === 'ScaleAnimation' && result.value !== undefined) {
              scaleVal = result.value;
            }
          }
        }

        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

        const cx = layer.x + layer.w / 2 + offsetX;
        const cy = layer.y + layer.h / 2 + offsetY;

        ctx.translate(cx, cy);
        if (rotation !== 0) ctx.rotate((rotation * Math.PI) / 180);
        if (scaleVal !== 1) ctx.scale(scaleVal, scaleVal);
        ctx.translate(-layer.w / 2, -layer.h / 2);

        ctx.drawImage(layer.imageElement, 0, 0, layer.w, layer.h);

        ctx.restore();
      }

      ctx.restore();

      // Draw time overlay for preview
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.font = `bold ${80 * scale}px system-ui`;
      ctx.textAlign = 'center';
      ctx.fillText(timeStr, canvas!.width / 2, 180 * scale);
      ctx.restore();
    }

    function animate(time: number) {
      if (startTimeRef.current === 0) startTimeRef.current = time;
      draw(time);
      if (isPlaying) {
        setPlaybackTime(time - startTimeRef.current);
      }
      animFrameRef.current = requestAnimationFrame(animate);
    }

    if (isPlaying) {
      startTimeRef.current = 0;
      animFrameRef.current = requestAnimationFrame(animate);
    } else {
      draw(0);
    }

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [layers, animations, isPlaying, setPlaybackTime]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-[10px] text-[var(--text-secondary)] uppercase font-medium">预览</div>
      <div
        className="relative rounded-[20px] overflow-hidden border-2 border-[var(--border)] bg-black"
        style={{ width: PHONE_W, height: PHONE_H }}
      >
        {/* Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-5 bg-black rounded-b-xl z-10" />
        <canvas
          ref={canvasRef}
          style={{ width: PHONE_W, height: PHONE_H }}
          className="block"
        />
        {layers.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-[var(--text-secondary)]">
            上传 PSD 后预览
          </div>
        )}
      </div>
    </div>
  );
}
