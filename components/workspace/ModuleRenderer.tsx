"use client";

import { useCallback, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useMounted } from "@/lib/hooks/useMounted";
import { useAppStore, type ModuleType } from "@/store/useAppStore";

import Sandbox from "@/components/modules/Sandbox";
import NeuralNet from "@/components/modules/NeuralNet";
import Blueprint from "@/components/modules/Blueprint";
import Typewriter from "@/components/modules/Typewriter";
import EditorsDesk from "@/components/modules/EditorsDesk";
import Lookbook from "@/components/modules/Lookbook";
import Timeline from "@/components/modules/Timeline";

const modules: Record<ModuleType, React.ComponentType> = {
  sandbox: Sandbox,
  "neural-net": NeuralNet,
  blueprint: Blueprint,
  typewriter: Typewriter,
  "editors-desk": EditorsDesk,
  lookbook: Lookbook,
  timeline: Timeline,
};

export default function ModuleRenderer() {
  const { bookId } = useParams<{ bookId: string }>();
  const session = useRef<{ id: string; baseline: number } | null>(null);
  const sessionWords = useCallback((count: number) => {
    if (session.current?.id !== bookId) {
      session.current = { id: bookId, baseline: count };
    }
    return Math.max(0, count - session.current.baseline);
  }, [bookId]);
  const mounted = useMounted();
  const activeModule = useAppStore((s) => s.activeModule);
  const activeBookId = useAppStore((s) => s.activeBookId);
  const bookExists = useAppStore((s) => s.books.some((b) => b.id === bookId));
  const { user, loading, syncStatus } = useAuth();
  const ActiveComponent = modules[activeModule];

  const waitingForCloud = loading || (user !== null && (syncStatus === "syncing" || syncStatus === "idle"));

  if (!mounted || activeBookId !== bookId || (!bookExists && waitingForCloud)) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!bookExists) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="font-serif text-lg text-foreground/60">This manuscript is not on this device</p>
        <Link href="/" className="mt-3 text-sm text-accent hover:underline">
          Back to Library
        </Link>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto overflow-x-hidden">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeModule}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="h-full"
        >
          {activeModule === "typewriter"
            ? <Typewriter key={bookId} sessionWords={sessionWords} />
            : <ActiveComponent />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
