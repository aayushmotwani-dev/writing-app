"use client";

import { useState } from "react";
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import { useDoubleTap } from "@/lib/hooks/useDoubleTap";
import { useAppStore } from "@/store/useAppStore";
import Icon from "@/components/ui/Icon";

const SIDES = [
  { id: "top", position: Position.Top, area: "!h-4 !w-full !top-0", jack: "left-1/2 top-0" },
  { id: "bottom", position: Position.Bottom, area: "!h-4 !w-full !bottom-0", jack: "left-1/2 top-full" },
  { id: "left", position: Position.Left, area: "!h-full !w-4 !left-0", jack: "left-0 top-1/2" },
  { id: "right", position: Position.Right, area: "!h-full !w-4 !right-0", jack: "left-full top-1/2" },
];

interface CustomNodeData {
  label: string;
  color: string;
  bookId: string;
  imageUrl?: string;
  description?: string;
  [key: string]: unknown;
}

type CustomNodeType = Node<CustomNodeData, 'custom'>;

export default function CustomNode({ id, data, selected }: NodeProps<CustomNodeType>) {
  const [isEditing, setIsEditing] = useState(false);
  const [editLabel, setEditLabel] = useState(data.label);
  const [isEditingImage, setIsEditingImage] = useState(false);
  const [brokenImage, setBrokenImage] = useState<string | null>(null);
  const [editImageUrl, setEditImageUrl] = useState(data.imageUrl || "");
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [editDesc, setEditDesc] = useState(data.description || "");
  const [showColorPicker, setShowColorPicker] = useState(false);
  
  const handleNameTap = useDoubleTap(() => setIsEditing(true));
  const handleDescTap = useDoubleTap(() => setIsEditingDesc(true));
  // On touch screens the buttons belong to the card you tapped, so they cannot be hit by accident
  const tools = selected ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:pointer-events-none pointer-coarse:opacity-0!";

  const bookId = data.bookId;
  const color = data.color;
  const imageUrl = data.imageUrl;
  const description = data.description;

  const renameNode = useAppStore((s) => s.renameNode);
  const removeFromNet = useAppStore((s) => s.removeFromNet);
  const updateNodeImage = useAppStore((s) => s.updateNodeImage);
  const updateNodeColor = useAppStore((s) => s.updateNodeColor);
  const updateNodeDescription = useAppStore((s) => s.updateNodeDescription);

  const colors = ["#f59e0b", "#8b5cf6", "#10b981", "#ef4444", "#3b82f6", "#ec4899", "#6366f1", "#14b8a6", "#64748b", "#f43f5e"];

  const [prevData, setPrevData] = useState({ label: data.label, imageUrl: data.imageUrl, description: data.description });

  if (data.label !== prevData.label || data.imageUrl !== prevData.imageUrl || data.description !== prevData.description) {
    setEditLabel(data.label);
    setEditImageUrl(data.imageUrl || "");
    setEditDesc(data.description || "");
    setPrevData({ label: data.label, imageUrl: data.imageUrl, description: data.description });
  }

  const handleRenameSubmit = () => {
    if (editLabel.trim() && editLabel !== data.label) {
      renameNode(bookId, id, editLabel.trim());
    } else {
      setEditLabel(data.label);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleRenameSubmit();
    else if (e.key === "Escape") {
      setEditLabel(data.label);
      setIsEditing(false);
    }
  };

  const handleImageSubmit = () => {
    if (editImageUrl.trim() !== (imageUrl || "")) {
      updateNodeImage(bookId, id, editImageUrl.trim());
    }
    setIsEditingImage(false);
  };

  const handleDescSubmit = () => {
    if (editDesc.trim() !== (description || "")) {
      updateNodeDescription(bookId, id, editDesc.trim());
    }
    setIsEditingDesc(false);
  };

  const colorIndex = colors.indexOf(color);

  return (
    <div className="group relative w-56">
      {/* A line can start anywhere on an edge. The sockets show where it will sit. */}
      {SIDES.map(({ id: side, position, area }) => (
        <Handle key={side} type="source" id={side} position={position} className={`!z-10 !rounded-none !border-0 !bg-transparent transition-colors hover:!bg-accent/35 ${area}`} />
      ))}
      {SIDES.map(({ id: side, jack }) => (
        <span key={side} aria-hidden="true" className={`pointer-events-none absolute z-10 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#c99c4c] bg-[#1b1815] shadow ${jack}`} />
      ))}

      {/* Tools of the card */}
      <div className={`nodrag absolute -top-11 right-0 z-50 pb-2 transition-opacity ${tools}`}>
        <div className="panel flex p-0.5">
          <button onClick={() => setIsEditing(true)} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10" aria-label={`Rename ${data.label}`} title="Rename"><Icon name="pen" size={15} /></button>
          <button onClick={() => setIsEditingImage(true)} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10" aria-label={imageUrl ? "Change Image" : "Add Image"} title={imageUrl ? "Change Image" : "Add Image"}><Icon name="image" size={15} /></button>
          <button onClick={() => removeFromNet(bookId, [id], [])} className="icon-btn pointer-coarse:h-10 pointer-coarse:w-10" aria-label={`Delete ${data.label}`} title="Delete Node"><Icon name="trash" size={15} /></button>
        </div>
      </div>

      <div className={`panel relative transition-shadow ${selected ? "ring-2 ring-accent" : ""}`}>
        {isEditingImage ? (
          <div className="p-2.5 pb-0">
            <input
              autoFocus
              type="url"
              aria-label="Image URL"
              placeholder="Paste Image URL"
              value={editImageUrl}
              onChange={(e) => setEditImageUrl(e.target.value)}
              onBlur={handleImageSubmit}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleImageSubmit();
                else if (e.key === "Escape") { setEditImageUrl(imageUrl || ""); setIsEditingImage(false); }
              }}
              className="field nodrag nopan px-2.5! py-1.5! text-sm!"
            />
          </div>
        ) : imageUrl && imageUrl === brokenImage ? (
          <p className="px-3.5 pt-3 text-sm text-muted">This picture cannot be loaded.</p>
        ) : imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" draggable={false} onError={() => setBrokenImage(imageUrl)} className="h-28 w-full rounded-t-2xl object-cover" />
        ) : null}

        <div className="p-3.5">
          <div className="flex items-center gap-2.5" onClick={handleNameTap}>
            {/* The lamp shows and changes the colour of the card */}
            <button onClick={(e) => { e.stopPropagation(); setShowColorPicker(!showColorPicker); }} aria-label="Colour" aria-expanded={showColorPicker} title="Colour"
              className="nodrag relative h-4 w-4 shrink-0 cursor-pointer rounded-full border-2 border-[#c99c4c] after:absolute after:-inset-3" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }} />
            {isEditing ? (
              <input
                autoFocus
                aria-label="Name"
                value={editLabel}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setEditLabel(e.target.value)}
                onBlur={handleRenameSubmit}
                onKeyDown={handleKeyDown}
                className="field nodrag nopan px-2! py-1! font-semibold"
              />
            ) : (
              <span className="min-w-0 select-none break-words font-semibold leading-snug">{data.label}</span>
            )}
          </div>

          {showColorPicker && (
            <div className="nodrag mt-3 grid grid-cols-5 justify-items-center gap-2">
              {colors.map((c, i) => (
                <button key={c} onClick={() => { updateNodeColor(bookId, id, c); setShowColorPicker(false); }} aria-label={`Colour ${i + 1}`} aria-pressed={i === colorIndex}
                  className="h-6 w-6 cursor-pointer rounded-full ring-foreground ring-offset-2 ring-offset-surface transition-transform hover:scale-110 aria-pressed:ring-2 pointer-coarse:h-8 pointer-coarse:w-8" style={{ backgroundColor: c }} />
              ))}
            </div>
          )}

          <div onClick={handleDescTap} className="mt-2">
            {isEditingDesc ? (
              <textarea
                autoFocus
                aria-label="Notes"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                onBlur={handleDescSubmit}
                onKeyDown={(e) => {
                  if (e.key === "Escape") { setEditDesc(description || ""); setIsEditingDesc(false); }
                }}
                placeholder="Description..."
                className="field nodrag nopan nowheel resize-none px-2! py-1.5! text-sm!"
                rows={4}
              />
            ) : (
              <p className="select-none text-sm leading-snug text-muted">{description || "Double-click to add notes..."}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
