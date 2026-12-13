import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

type ImageCropperProps = {
  file: File;
  title: string;
  aspect: number;
  round?: boolean;
  outputWidth: number;
  onCancel: () => void;
  onSave: (dataUrl: string) => void;
};

export function ImageCropper({ file, title, aspect, round, outputWidth, onCancel, onSave }: ImageCropperProps) {
  const [src, setSrc] = useState("");
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const frameRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const frameW = frameRef.current?.clientWidth || 320;
  const frameH = frameW / aspect;
  const baseScale = natural.w ? Math.max(frameW / natural.w, frameH / natural.h) : 1;
  const scale = baseScale * zoom;
  const imgW = natural.w * scale;
  const imgH = natural.h * scale;
  const clamp = (x: number, y: number, z = zoom) => {
    const s = baseScale * z;
    const maxX = Math.max(0, (natural.w * s - frameW) / 2);
    const maxY = Math.max(0, (natural.h * s - frameH) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, x)), y: Math.min(maxY, Math.max(-maxY, y)) };
  };
  const pos = clamp(offset.x, offset.y);

  const onPointerDown = (e: ReactPointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const z = Math.min(4, Math.max(1, pinch.current.zoom * (dist / pinch.current.dist)));
      setZoom(z);
      setOffset((o) => clamp(o.x, o.y, z));
    } else {
      setOffset((o) => clamp(o.x + e.clientX - prev.x, o.y + e.clientY - prev.y));
    }
  };
  const endPointer = (e: ReactPointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const save = () => {
    const img = new Image();
    img.onload = () => {
      const outH = Math.round(outputWidth / aspect);
      const canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const ratio = outputWidth / frameW;
      ctx.drawImage(img, (frameW / 2 - imgW / 2 + pos.x) * ratio, (frameH / 2 - imgH / 2 + pos.y) * ratio, imgW * ratio, imgH * ratio);
      onSave(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.src = src;
  };

  return (
    <div className="sk-overlay" style={{ zIndex: 10050 }}>
      <div className="sk-modal" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <h2 style={{ marginTop: 8 }}>{title}</h2>
        <p className="sk-muted">Trascina la foto con il dito per spostarla. Pizzica con due dita o usa la barra per ingrandirla.</p>
        <div
          ref={frameRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          style={{
            position: "relative", width: "100%", aspectRatio: String(aspect), overflow: "hidden",
            borderRadius: round ? "50%" : 18, maxWidth: round ? 300 : undefined, margin: "0 auto",
            background: "#f6dbe6", touchAction: "none", cursor: "grab",
          }}
        >
          {src && (
            <img
              src={src}
              alt=""
              draggable={false}
              onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              style={{
                position: "absolute", left: "50%", top: "50%", width: imgW || "100%", height: imgH || "auto",
                maxWidth: "none", transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`,
                userSelect: "none", pointerEvents: "none",
              }}
            />
          )}
        </div>
        <label style={{ display: "grid", gap: 6 }}>
          Ingrandisci
          <input type="range" min={1} max={4} step={0.01} value={zoom} aria-label="Ingrandisci"
            onChange={(e) => { const z = Number(e.target.value); setZoom(z); setOffset((o) => clamp(o.x, o.y, z)); }} />
        </label>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" className="sk-add-pill" style={{ flex: 1, padding: 14 }} onClick={onCancel}>Annulla</button>
          <button type="button" className="sk-btn-main" style={{ flex: 1 }} onClick={save}>Salva</button>
        </div>
      </div>
    </div>
  );
}
