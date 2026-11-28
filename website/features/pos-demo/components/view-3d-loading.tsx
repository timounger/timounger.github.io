/**
 * Loading screen of the 3D view: shown while its code is fetched and while
 * the scene is built, until the first picture is drawn; then it fades out.
 * Kept apart from the 3D code, so the page can show it before three.js has loaded.
 *
 * @module
 */
"use client";

import { Loader2 } from "lucide-react";
import { type ReactElement } from "react";
import { T } from "../i18n/translations";
import { useDemoView } from "./demo-view";
import { VIEW_3D_SIZE } from "./view-3d-size";

/** Props for the {@link View3DLoading} component. */
interface View3DLoadingProps {
  /** What is shown (in the demo's language). */
  label: string;
  /** Fade it out: the 3D view has drawn its first picture. */
  done?: boolean;
}

/**
 * Covers the 3D view with a spinner and a short text, in the view's own colors.
 *
 * @returns the loading screen
 */
export function View3DLoading({ label, done = false }: View3DLoadingProps): ReactElement {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={done}
      className={`absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-slate-200 to-white text-slate-600 transition-opacity duration-500 dark:from-slate-800 dark:to-slate-950 dark:text-slate-300 ${
        done ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <Loader2 size={36} className="animate-spin text-brand-600 dark:text-brand-400" aria-hidden />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

/**
 * The 3D view's place on the page while its code is still being fetched.
 *
 * @returns the loading screen at the 3D view's size
 */
export function View3DPlaceholder(): ReactElement {
  const { lang } = useDemoView();
  return (
    <div className={`${VIEW_3D_SIZE} relative overflow-hidden rounded-2xl`}>
      <View3DLoading label={T[lang].view3dLoading} />
    </div>
  );
}
