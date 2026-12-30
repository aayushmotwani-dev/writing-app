"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAppStore } from "@/store/useAppStore";
import Icon from "./Icon";

/** The message at the bottom of the screen, with Undo after something was deleted. */
export default function Notice() {
  const notice = useAppStore((s) => s.notice);
  const setNotice = useAppStore((s) => s.setNotice);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.undo ? 9000 : 4000);
    return () => clearTimeout(timer);
  }, [notice, setNotice]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-5 z-[120] flex justify-center px-4">
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.text}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="pointer-events-auto flex max-w-full items-center gap-2 rounded-full bg-foreground py-1.5 pl-5 pr-1.5 text-sm text-background shadow-2xl"
          >
            <span className="truncate py-1.5">{notice.text}</span>
            {notice.undo && (
              <button onClick={() => { notice.undo!(); setNotice(null); }} className="cursor-pointer rounded-full bg-background px-3.5 py-1.5 font-semibold text-foreground">
                Undo
              </button>
            )}
            <button onClick={() => setNotice(null)} aria-label="Close message" className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full opacity-70 hover:opacity-100">
              <Icon name="close" size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
