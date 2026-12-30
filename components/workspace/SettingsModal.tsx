"use client";

import Modal from "@/components/ui/Modal";
import { useAppStore } from "@/store/useAppStore";

const fontFamilies = [
  { label: "Book", value: "font-prose" },
  { label: "Serif", value: "font-serif" },
  { label: "Sans", value: "font-sans" },
  { label: "Mono", value: "font-mono" },
];

const fontSizes = [
  { label: "Small", value: "text-base" },
  { label: "Medium", value: "text-lg" },
  { label: "Large", value: "text-xl" },
  { label: "Extra Large", value: "text-2xl" },
];

const lineSpacings = [
  { label: "Tight", value: "leading-snug" },
  { label: "Normal", value: "leading-relaxed" },
  { label: "Loose", value: "leading-loose" },
];

const editorWidths = [
  { label: "Book page", value: "max-w-[70ch]" },
  { label: "Narrow", value: "max-w-3xl" },
  { label: "Medium", value: "max-w-4xl" },
  { label: "Wide", value: "max-w-5xl" },
];

function Choice({ title, options, value, onChange, showFont }: { title: string; options: { label: string; value: string }[]; value: string; onChange: (value: string) => void; showFont?: boolean }) {
  return (
    <div role="group" aria-label={title}>
      <span className="label">{title}</span>
      <div className="segment flex w-full">
        {options.map((o) => (
          <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={value === o.value} className={`flex-1 max-sm:px-1! ${showFont ? o.value : ""}`}>{o.label}</button>
        ))}
      </div>
    </div>
  );
}

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 text-[0.95rem]">
      {label}
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="switch" />
    </label>
  );
}

export default function SettingsModal() {
  const isOpen = useAppStore((s) => s.settingsOpen);
  const toggleSettings = useAppStore((s) => s.toggleSettings);
  const settings = useAppStore((s) => s.editorSettings);
  const update = useAppStore((s) => s.updateEditorSettings);
  const soundOn = useAppStore((s) => s.soundOn);
  const toggleSound = useAppStore((s) => s.toggleSound);
  if (!isOpen) return null;

  return (
    <Modal title="Workspace Settings" onClose={toggleSettings}>
      <div className="space-y-6">
        {/* The page as it will look in the Typewriter */}
        <div className="sheet-paper overflow-hidden rounded-sm px-6 py-4">
          <p className={`${settings.fontFamily} ${settings.fontSize} ${settings.lineSpacing} line-clamp-2`}>The lamp was still warm when she sat down, and the first line was already waiting for her.</p>
        </div>

        <Choice title="Editor Font Family" options={fontFamilies} value={settings.fontFamily} onChange={(fontFamily) => update({ fontFamily })} showFont />
        <Choice title="Editor Font Size" options={fontSizes} value={settings.fontSize} onChange={(fontSize) => update({ fontSize })} />
        <Choice title="Line Spacing" options={lineSpacings} value={settings.lineSpacing} onChange={(lineSpacing) => update({ lineSpacing })} />
        <Choice title="Editor Width" options={editorWidths} value={settings.editorWidth} onChange={(editorWidth) => update({ editorWidth })} />

        <div className="space-y-3.5 border-y border-border-color py-5">
          <Switch label="Typewriter Scroll Mode" checked={settings.typewriterScroll} onChange={(typewriterScroll) => update({ typewriterScroll })} />
          <Switch label="Show Auto-Save Indicator" checked={settings.showAutoSave} onChange={(showAutoSave) => update({ showAutoSave })} />
          <Switch label="Typing sounds" checked={soundOn} onChange={toggleSound} />
        </div>

        <label className="block">
          <span className="label">Session Word Goal</span>
          <input type="number" min={0} step={50} value={settings.sessionGoal} onChange={(e) => update({ sessionGoal: Math.max(0, parseInt(e.target.value) || 0) })} className="field" />
        </label>

        <label className="block">
          <span className="label flex justify-between">Focus Mode Dimming <output>{settings.focusIntensity}%</output></span>
          <input type="range" aria-label="Focus Mode Dimming" min="0" max="80" step="10" value={settings.focusIntensity} onChange={(e) => update({ focusIntensity: parseInt(e.target.value) })} className="h-7 w-full cursor-pointer accent-accent" />
          <span className="mt-1.5 block text-[0.8rem] text-muted">Adjust how much the surrounding paragraphs fade out when you enter Focus Mode.</span>
        </label>
      </div>
    </Modal>
  );
}
