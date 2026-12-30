"use client";

import { useEffect, useRef } from "react";
import Icon from "./Icon";

/** A sheet over the page. The browser keeps the focus inside and closes it with Escape. */
export default function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      style={wide ? { width: "min(46rem, calc(100vw - 2rem))" } : undefined}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-border-color py-3 pl-6 pr-3">
          <h2 className="font-serif text-xl font-medium">{title}</h2>
          <button type="button" onClick={onClose} className="icon-btn pointer-coarse:h-11 pointer-coarse:w-11" aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto p-6">{children}</div>
      </div>
    </dialog>
  );
}
