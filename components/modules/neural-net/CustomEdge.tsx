"use client";

import { useState, useRef, useEffect } from "react";
import { BaseEdge, EdgeLabelRenderer, EdgeProps, Position, getBezierPath, useInternalNode, useReactFlow, type InternalNode } from "@xyflow/react";
import { useDoubleTap } from "@/lib/hooks/useDoubleTap";
import { useAppStore } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";

const SIDES: Record<string, Position> = { top: Position.Top, bottom: Position.Bottom, left: Position.Left, right: Position.Right };

/** The socket in the middle of one side. Without a chosen side it is the one that faces the other card. */
function socket(node: InternalNode, other: InternalNode, handle?: string | null) {
  const { x, y } = node.internals.positionAbsolute;
  const w = node.measured.width ?? 0, h = node.measured.height ?? 0;
  const dx = other.internals.positionAbsolute.x + (other.measured.width ?? 0) / 2 - (x + w / 2);
  const dy = other.internals.positionAbsolute.y + (other.measured.height ?? 0) / 2 - (y + h / 2);
  const position = SIDES[handle ?? ""] ?? (Math.abs(dy) * w >= Math.abs(dx) * h ? (dy > 0 ? Position.Bottom : Position.Top) : dx > 0 ? Position.Right : Position.Left);
  return {
    position,
    x: position === Position.Left ? x : position === Position.Right ? x + w : x + w / 2,
    y: position === Position.Top ? y : position === Position.Bottom ? y + h : y + h / 2,
  };
}

export default function CustomEdge(props: EdgeProps) {
  const from = useInternalNode(props.source);
  const to = useInternalNode(props.target);
  if (!from || !to) return null;
  const start = socket(from, to, props.sourceHandleId), end = socket(to, from, props.targetHandleId);
  return <Cable {...props} sourceX={start.x} sourceY={start.y} sourcePosition={start.position} targetX={end.x} targetY={end.y} targetPosition={end.position} />;
}

function Cable({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  source,
  selected,
}: EdgeProps) {
  const { screenToFlowPosition } = useReactFlow();
  
  const bookId = data?.bookId as string;
  
  // Read edge properties from global store to bypass React Flow's stale edge array during dragging
  const storeEdge = useAppStore((s) => s.books.find((b) => b.id === bookId)?.neuralEdges?.find((e) => e.id === id));
  
  const initialLabel = storeEdge?.label || (data?.label as string) || "";
  const savedControlPoint = storeEdge?.controlPoint || (data?.controlPoint as { x: number; y: number } | undefined);
  
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(initialLabel);
  const [prevInitialLabel, setPrevInitialLabel] = useState(initialLabel);
  const [activeControlPoint, setActiveControlPoint] = useState<{x: number, y: number} | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  if (initialLabel !== prevInitialLabel) {
    setLabel(initialLabel);
    setPrevInitialLabel(initialLabel);
  }

  useEffect(() => {
    return () => { cleanupRef.current?.(); };
  }, []);

  const updateEdgeLabel = useAppStore((s) => s.updateEdgeLabel);
  const removeFromNet = useAppStore((s) => s.removeFromNet);
  // A cable has the colour of the card it starts from
  const color = useAppStore((s) => s.books.find((b) => b.id === bookId)?.neuralNodes.find((n) => n.id === source)?.color) ?? "#888888";
  const updateEdgeControlPoint = useAppStore((s) => s.updateEdgeControlPoint);

  const handleLabelTap = useDoubleTap(() => setIsEditing(true));

  const handleBlur = () => {
    setIsEditing(false);
    if (label !== initialLabel) {
      updateEdgeLabel(bookId, id, label.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleBlur();
    } else if (e.key === "Escape") {
      setLabel(initialLabel);
      setIsEditing(false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isEditing) return;
    
    // Stop canvas panning
    e.stopPropagation();

    // A tap also moves the finger a little, so bend the line only after a real drag
    let dragged = false;
    const startX = e.clientX;
    const startY = e.clientY;

    // Start Dragging
    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (!dragged && Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < 5) return;
      dragged = true;
      const flowPos = screenToFlowPosition({ x: moveEvent.clientX, y: moveEvent.clientY });
      setActiveControlPoint(flowPos);
    };

    const stopListening = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      cleanupRef.current = null;
    };

    const handlePointerCancel = () => {
      stopListening();
      setActiveControlPoint(null);
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      stopListening();
      if (!dragged) return;

      const finalPos = screenToFlowPosition({ x: upEvent.clientX, y: upEvent.clientY });
      setActiveControlPoint(null);
      updateEdgeControlPoint(bookId, id, finalPos);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    cleanupRef.current = stopListening;
  };

  // Determine the curve shape
  const cp = activeControlPoint || savedControlPoint;
  
  let finalEdgePath = "";
  let finalLabelX = 0;
  let finalLabelY = 0;

  if (cp) {
    // Custom Quadratic Bezier: M start Q controlPoint end
    finalEdgePath = `M ${sourceX} ${sourceY} Q ${cp.x} ${cp.y} ${targetX} ${targetY}`;
    // Midpoint of quadratic bezier at t=0.5
    finalLabelX = 0.25 * sourceX + 0.5 * cp.x + 0.25 * targetX;
    finalLabelY = 0.25 * sourceY + 0.5 * cp.y + 0.25 * targetY;
  } else {
    // Fallback standard curve
    const [path, lx, ly] = getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition });
    finalEdgePath = path;
    finalLabelX = lx;
    finalLabelY = ly;
  }

  // Draw a subtle "guide line" from source -> cp -> target when dragging to look like a physics engine
  const isDragging = activeControlPoint !== null;

  return (
    <>
      {/* A patch cable: shadow, rubber, a line of light, and a plug at both ends */}
      <path d={finalEdgePath} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={7} strokeLinecap="round" transform="translate(2 5)" style={{ filter: "blur(3px)" }} />
      <BaseEdge path={finalEdgePath} style={{ stroke: `color-mix(in srgb, ${color} 82%, black)`, strokeWidth: isDragging || selected ? 7 : 5, strokeLinecap: "round", transition: isDragging ? "none" : "stroke-width 0.2s" }} />
      <path d={finalEdgePath} fill="none" stroke="rgba(255,255,255,0.42)" strokeWidth={1.2} strokeLinecap="round" transform="translate(-0.8 -1)" pointerEvents="none" />
      {[[sourceX, sourceY], [targetX, targetY]].map(([x, y], i) => (
        <g key={i} pointerEvents="none"><circle cx={x} cy={y} r={8} fill="#2a2621" stroke="#d2a658" strokeWidth={2.5} /><circle cx={x} cy={y} r={3.2} fill={color} /></g>
      ))}

      {/* Invisible wider path for grabbing the wire anywhere */}
      <path
        d={finalEdgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={30}
        className="nopan"
        onPointerDown={handlePointerDown}
        style={{ cursor: isDragging ? 'grabbing' : 'grab', pointerEvents: 'stroke', touchAction: 'none' }}
      />
      
      {/* Ghost Physics Lines while dragging */}
      {isDragging && cp && (
        <path
          d={`M ${sourceX} ${sourceY} L ${cp.x} ${cp.y} L ${targetX} ${targetY}`}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="1"
          strokeDasharray="4 4"
          className="opacity-40"
        />
      )}

      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${finalLabelX}px, ${finalLabelY}px)`,
            pointerEvents: "all",
            touchAction: "none",
            zIndex: isEditing ? 1100 : 1001, // above the cards, or a cable behind one could not be named
          }}
          className="nodrag nopan group flex items-center"
        >
          <div
            onPointerDown={handlePointerDown}
            title="Drag to bend the cable"
            className={`slip relative flex items-center gap-0.5 rounded-full! text-[0.8rem] font-medium transition-transform ${isDragging ? "scale-110 ring-2 ring-accent" : ""} ${isEditing ? "rounded-xl! p-2" : "p-0.5"}`}
            style={{ cursor: isEditing ? "text" : isDragging ? "grabbing" : "grab" }}
          >
            {isEditing ? (
              <div className="flex flex-col items-center gap-1.5">
                <input
                  autoFocus
                  aria-label="Name of the connection"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  onBlur={handleBlur}
                  onKeyDown={handleKeyDown}
                  className="w-44! text-center text-sm"
                  placeholder="label..."
                />
                <div className="flex gap-1" onMouseDown={(e) => e.preventDefault()}>
                  {["Conflict", "Ally", "Theme"].map((name) => (
                    <button key={name} onClick={(e) => { e.stopPropagation(); updateEdgeLabel(bookId, id, name); setIsEditing(false); }} className="cursor-pointer rounded-md bg-[#3c280a]/12 px-2 py-1 hover:bg-[#3c280a]/25">{name}</button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {label && <span onClick={handleLabelTap} className="select-none pl-2.5">{label}</span>}
                <button onPointerDown={(e) => e.stopPropagation()} onClick={() => setIsEditing(true)} className={`icon-btn h-6 w-6 rounded-full! pointer-coarse:h-8 pointer-coarse:w-8 ${label ? "opacity-0 focus-visible:opacity-100 group-hover:opacity-100 touch-visible" : ""}`} aria-label={label ? `Rename connection ${label}` : "Name this connection"} title={label ? "Rename" : "Name this connection"}><Icon name="pen" size={12} /></button>
                {/* Beside the label, so the pen does not move away under the pointer */}
                {!isDragging && (
                  <button onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); removeFromNet(bookId, [], [id]); }} className="slip absolute left-full top-1/2 hidden h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full! group-hover:flex group-focus-within:flex pointer-coarse:flex pointer-coarse:h-9 pointer-coarse:w-9" aria-label="Delete Connection" title="Delete Connection"><Icon name="close" size={12} /></button>
                )}
              </>
            )}
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
