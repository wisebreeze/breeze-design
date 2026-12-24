/**
 * React adapter for the Breeze atomic style engine.
 *
 * API-compatible with @griffel/react's makeStyles / makeStaticStyles /
 * makeResetStyles / mergeClasses / shorthands, so existing components only
 * change their import path. The engine itself has no React dependency.
 */

import { createContext, useContext, useMemo, type ReactNode } from "react";
import {
  makeResetStyles as coreMakeResetStyles,
  makeStaticStyles as coreMakeStaticStyles,
  makeStyles as coreMakeStyles,
  mergeClasses as coreMergeClasses,
  getDefaultRenderer,
} from "./renderer.ts";
import { shorthands } from "./shorthands.ts";
import type {
  Direction,
  StyleObject,
  StyleRenderOptions,
  StyleRenderer,
  StylesBySlots,
} from "./types.ts";

export { shorthands } from "./shorthands.ts";
export { keyframes } from "./renderer.ts";
export { configureEngine, createDOMRenderer, createSSRRenderer, registerPrecompiledStyles } from "./renderer.ts";
export type { EngineConfig, DOMRendererOptions, StyleInsertionFactory } from "./renderer.ts";
export type { StyleObject, StylesBySlots, StyleRenderOptions, StyleRenderer, Direction } from "./types.ts";
/** Compatibility alias for Griffel's style type. */
export type GriffelStyle = StyleObject;

const RendererContext = createContext<StyleRenderer | null>(null);
const DirectionContext = createContext<Direction>("ltr");

/** Provide an explicit renderer (DOM, SSR or custom) to a React subtree. */
export function RendererProvider({
  renderer,
  children,
}: {
  renderer: StyleRenderer;
  children: ReactNode;
}) {
  return <RendererContext.Provider value={renderer}>{children}</RendererContext.Provider>;
}

/** Provide text direction for RTL style flipping. */
export function StyleDirectionProvider({
  dir,
  children,
}: {
  dir: Direction;
  children: ReactNode;
}) {
  return <DirectionContext.Provider value={dir}>{children}</DirectionContext.Provider>;
}

export function useStyleRenderer(): StyleRenderer {
  return useContext(RendererContext) ?? getDefaultRenderer();
}

/** Same signature as @griffel/react's makeStyles. */
export function makeStyles<Slots extends string | number>(
  styles: StylesBySlots<Slots>,
  factory?: Parameters<typeof coreMakeStyles>[1],
): (options?: StyleRenderOptions) => Record<Slots, string> {
  const sheet = coreMakeStyles(styles, factory);
  return function useStyles(): Record<Slots, string> {
    const renderer = useStyleRenderer();
    const dir = useContext(DirectionContext);
    return useMemo(() => sheet({ renderer, dir }), [renderer, dir]);
  };
}

export function makeResetStyles(
  styles: StyleObject,
): () => string {
  const sheet = coreMakeResetStyles(styles);
  return function useResetStyles(): string {
    const renderer = useStyleRenderer();
    const dir = useContext(DirectionContext);
    return useMemo(() => sheet({ renderer, dir }), [renderer, dir]);
  };
}

export function makeStaticStyles(
  styles: StyleObject | StyleObject[],
): string {
  return coreMakeStaticStyles(styles, { renderer: getDefaultRenderer() });
}

export function mergeClasses(
  ...values: Array<string | false | null | undefined>
): string {
  return coreMergeClasses(getDefaultRenderer(), ...values);
}
