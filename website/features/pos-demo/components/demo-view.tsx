/**
 * Shared state of the demo page: which view is shown (usable register or 3D box)
 * and the demo language. The page header holds the view switch, the demo below
 * shows the chosen view, so both read the same state from this provider.
 *
 * @module
 */
"use client";

import { Box, Monitor } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { T } from "../i18n/translations";
import { DEMO_ROUTE_PENDING_CLASS } from "../lib/demo-route";
import { DEFAULT_LANG, type Lang } from "../types";
import { SegmentedSwitch } from "./segmented-switch";
import { useDemoRoute, writeDemoRoute } from "./use-demo-route";

/** Which view of the demo is shown: the usable register or the rotatable 3D box. */
type DemoView = "app" | "3d";

/** State shared between the view switch in the header and the demo. */
interface DemoViewState {
  /** The view currently shown: the one the page's URL stands for (its fragment), the register without one. */
  view: DemoView;
  /** Shows another view. */
  setView: (view: DemoView) => void;
  /** Current demo language, so the switch speaks the same language as the demo. */
  lang: Lang;
  /** Reports a language change from the demo. */
  setLang: (lang: Lang) => void;
}

const DemoViewContext = createContext<DemoViewState | null>(null);

/** Props for the {@link DemoViewProvider} component. */
interface DemoViewProviderProps {
  /** The page parts that share the view state (header and demo). */
  children: ReactNode;
}

/** Provides the shared view state to the demo page. */
export function DemoViewProvider({ children }: DemoViewProviderProps): ReactElement {
  // the view stands in the page's URL, so reloading the page shows it again (the 3D view writes there too
  // whether the tent is shown and walked through)
  const view: DemoView = useDemoRoute() === "app" ? "app" : "3d";
  const setView = useCallback((next: DemoView) => writeDemoRoute(next === "app" ? "app" : "box"), []);
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  // the page was built for the register; with another view in the URL it stayed hidden until now, where
  // the browser shows that view
  useEffect(() => document.documentElement.classList.remove(DEMO_ROUTE_PENDING_CLASS), []);
  const value = useMemo(() => ({ view, setView, lang, setLang }), [view, setView, lang]);
  return <DemoViewContext.Provider value={value}>{children}</DemoViewContext.Provider>;
}

/**
 * Reads the shared view state.
 *
 * @returns the view state of the surrounding {@link DemoViewProvider}
 */
export function useDemoView(): DemoViewState {
  const state = useContext(DemoViewContext);
  if (!state) throw new Error("useDemoView must be used inside a DemoViewProvider");
  return state;
}

/**
 * Switch between the register and the 3D view. On narrow screens only the
 * icons are shown; the label stays available as tooltip and for screen readers.
 */
export function DemoViewSwitch(): ReactElement {
  const { view, setView, lang } = useDemoView();
  const t = T[lang];
  const views = [
    { id: "app", label: t.viewApp, icon: Monitor },
    { id: "3d", label: t.view3d, icon: Box },
  ] as const;
  return <SegmentedSwitch options={views} value={view} onChange={setView} label={t.viewSwitch} compact />;
}
