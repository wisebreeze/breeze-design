/**
 * Griffel-compatible shorthand helpers.
 *
 * These expand a CSS shorthand into longhand declarations so consumers get
 * atomic classes. Raw CSS shorthands are also accepted directly by the
 * compiler — unlike Griffel, this engine does not require callers to route
 * every shorthand through this module.
 */

import type { StyleObject, StylePrimitive } from "./types.ts";

type Value = StylePrimitive;

const SIDES = ["Top", "Right", "Bottom", "Left"] as const;
const LINE_STYLES = [
  "none",
  "hidden",
  "dotted",
  "dashed",
  "solid",
  "double",
  "groove",
  "ridge",
  "inset",
  "outset",
];

function isBorderStyle(value: unknown): value is string {
  return typeof value === "string" && LINE_STYLES.includes(value);
}

function generateStyles(
  property: string,
  suffix: string,
  ...values: Value[]
): StyleObject {
  const [first, second = first, third = first, fourth = second] = values;
  const resolved = [first, second, third, fourth];
  const styles: StyleObject = {};
  for (let i = 0; i < SIDES.length; i++) {
    const value = resolved[i];
    if (value !== undefined && value !== null) {
      styles[`${property}${SIDES[i]}${suffix}`] = value;
    }
  }
  return styles;
}

function borderSide(
  side: (typeof SIDES)[number],
  ...values: Value[]
): StyleObject {
  const prefix = `border${side}`;
  const [first, second, third] = values;
  if (isBorderStyle(first)) {
    return {
      [`${prefix}Style`]: first,
      ...(second !== undefined && { [`${prefix}Width`]: second }),
      ...(third !== undefined && { [`${prefix}Color`]: third }),
    };
  }
  return {
    [`${prefix}Width`]: first,
    ...(second !== undefined && { [`${prefix}Style`]: second }),
    ...(third !== undefined && { [`${prefix}Color`]: third }),
  };
}

export function border(...values: Value[]): StyleObject {
  if (isBorderStyle(values[0])) {
    return {
      ...borderStyle(values[0]),
      ...(values[1] !== undefined && borderWidth(values[1])),
      ...(values[2] !== undefined && borderColor(values[2])),
    };
  }
  return {
    ...borderWidth(values[0]),
    ...(values[1] !== undefined && borderStyle(values[1])),
    ...(values[2] !== undefined && borderColor(values[2])),
  };
}

export const borderTop = (...values: Value[]) => borderSide("Top", ...values);
export const borderRight = (...values: Value[]) => borderSide("Right", ...values);
export const borderBottom = (...values: Value[]) => borderSide("Bottom", ...values);
export const borderLeft = (...values: Value[]) => borderSide("Left", ...values);

export const borderColor = (...values: Value[]) =>
  generateStyles("border", "Color", ...values);
export const borderStyle = (...values: Value[]) =>
  generateStyles("border", "Style", ...values);
export const borderWidth = (...values: Value[]) =>
  generateStyles("border", "Width", ...values);

export function borderRadius(
  value1: Value,
  value2: Value = value1,
  value3: Value = value1,
  value4: Value = value2,
): StyleObject {
  return {
    borderTopLeftRadius: value1,
    borderTopRightRadius: value2,
    borderBottomRightRadius: value3,
    borderBottomLeftRadius: value4,
  };
}

export function padding(...values: Value[]): StyleObject {
  return generateStyles("padding", "", ...values);
}
export function margin(...values: Value[]): StyleObject {
  return generateStyles("margin", "", ...values);
}
export function paddingBlock(start: Value, end: Value = start): StyleObject {
  return { paddingBlockStart: start, paddingBlockEnd: end };
}
export function paddingInline(start: Value, end: Value = start): StyleObject {
  return { paddingInlineStart: start, paddingInlineEnd: end };
}
export function marginBlock(start: Value, end: Value = start): StyleObject {
  return { marginBlockStart: start, marginBlockEnd: end };
}
export function marginInline(start: Value, end: Value = start): StyleObject {
  return { marginInlineStart: start, marginInlineEnd: end };
}

export function gap(columnGap: Value, rowGap: Value = columnGap): StyleObject {
  return { columnGap, rowGap };
}

export function inset(...values: Value[]): StyleObject {
  const [first, second = first, third = first, fourth = second] = values;
  return { top: first, right: second, bottom: third, left: fourth };
}

export function overflow(x: Value, y: Value = x): StyleObject {
  return { overflowX: x, overflowY: y };
}

export function outline(
  width: Value,
  style?: Value,
  color?: Value,
): StyleObject {
  return {
    outlineWidth: width,
    ...(style !== undefined && { outlineStyle: style }),
    ...(color !== undefined && { outlineColor: color }),
  };
}

const isWidth = (value: unknown): boolean =>
  (typeof value === "string" &&
    /(\d+(\w+|%))/.test(value)) ||
  value === "content" ||
  value === "fit-content" ||
  value === "max-content" ||
  value === "min-content";

export function flex(...values: Value[]): StyleObject {
  const [a, b, c] = values;
  if (values.length === 1) {
    if (a === "initial") return { flexGrow: 0, flexShrink: 1, flexBasis: "auto" };
    if (a === "auto") return { flexGrow: 1, flexShrink: 1, flexBasis: "auto" };
    if (a === "none") return { flexGrow: 0, flexShrink: 0, flexBasis: "auto" };
    if (typeof a === "number") return { flexGrow: a, flexShrink: 1, flexBasis: 0 };
    if (isWidth(a)) return { flexGrow: 1, flexShrink: 1, flexBasis: a };
  }
  if (values.length === 2) {
    if (typeof b === "number") return { flexGrow: a, flexShrink: b, flexBasis: 0 };
    if (isWidth(b)) return { flexGrow: a, flexShrink: 1, flexBasis: b };
  }
  if (
    values.length === 3 &&
    typeof a === "number" &&
    typeof b === "number" &&
    (c === "auto" || isWidth(c))
  ) {
    return { flexGrow: a, flexShrink: b, flexBasis: c };
  }
  return {};
}

const GRID_GLOBAL = /^-moz-initial$|^auto$|^initial$|^inherit$|^revert$|^unset$|^span \d+$|^\d.*/;
const isCustomIdent = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[a-zA-Z0-9\-_\\#;]+$/.test(value) &&
  !GRID_GLOBAL.test(value);

export function gridArea(...values: Value[]): StyleObject {
  if (values.some((v) => typeof v === "string" && /var\(.*\)/i.test(v))) {
    return {};
  }
  const [rowStart, columnStart, rowEnd, columnEnd] = values;
  const r1 = rowStart ?? "auto";
  const c1 = columnStart ?? (isCustomIdent(r1) ? r1 : "auto");
  const r2 = rowEnd ?? (isCustomIdent(r1) ? r1 : "auto");
  const c2 = columnEnd ?? (isCustomIdent(c1) ? c1 : "auto");
  return {
    gridRowStart: r1,
    gridColumnStart: c1,
    gridRowEnd: r2,
    gridColumnEnd: c2,
  };
}

const DECORATION_STYLES = ["dashed", "dotted", "double", "solid", "wavy"];
export function textDecoration(value: Value, ...rest: Value[]): StyleObject {
  if (rest.length === 0) {
    return typeof value === "string" && DECORATION_STYLES.includes(value)
      ? { textDecorationStyle: value }
      : { textDecorationLine: value };
  }
  const [style, color, thickness] = rest;
  return {
    textDecorationLine: value,
    ...(style !== undefined && { textDecorationStyle: style }),
    ...(color !== undefined && { textDecorationColor: color }),
    ...(thickness !== undefined && { textDecorationThickness: thickness }),
  };
}

const TRANSITION_GLOBAL = ["-moz-initial", "inherit", "initial", "revert", "unset"];
type TransitionTuple = [Value, Value?, Value?, Value?];

export function transition(...values: Value[] | [TransitionTuple[]]): StyleObject {
  if (values.length === 1 && typeof values[0] === "string" && TRANSITION_GLOBAL.includes(values[0])) {
    return {
      transitionDelay: values[0],
      transitionDuration: values[0],
      transitionProperty: values[0],
      transitionTimingFunction: values[0],
    };
  }
  const list: TransitionTuple[] =
    values.length === 1 && Array.isArray(values[0])
      ? (values[0] as TransitionTuple[])
      : [values as TransitionTuple];
  const props: string[] = [];
  const durations: string[] = [];
  const delays: string[] = [];
  const timings: string[] = [];
  for (const [property, duration = "0s", delay = "0s", timing = "ease"] of list) {
    props.push(String(property));
    durations.push(String(duration));
    delays.push(String(delay));
    timings.push(String(timing));
  }
  return {
    transitionProperty: props.join(", "),
    transitionDuration: durations.join(", "),
    transitionDelay: delays.join(", "),
    transitionTimingFunction: timings.join(", "),
  };
}

export const shorthands = {
  border,
  borderTop,
  borderRight,
  borderBottom,
  borderLeft,
  borderColor,
  borderStyle,
  borderWidth,
  borderRadius,
  padding,
  paddingBlock,
  paddingInline,
  margin,
  marginBlock,
  marginInline,
  gap,
  inset,
  outline,
  flex,
  gridArea,
  overflow,
  textDecoration,
  transition,
};
