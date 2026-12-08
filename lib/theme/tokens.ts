/**
 * Shared color tokens for the AI Interview Coach.
 * Synchronized with styles/tokens.css for charts & JS components.
 */
export const COLORS = {
  sky: "#A8D7F7",
  skyLight: "#E1F1FD",
  navy: "#061B3D",
  navyDark: "#030D1E",
  navySurface: "#0E2B5E",
  volt: "#D4F400",
  emerald: "#10B981",
  rose: "#F43F5E",
  amber: "#F59E0B",
  indigo: "#6366F1",
  fontMain: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
} as const;

export const CSS_VARS = {
  sky: "--sky",
  navy: "--navy",
  volt: "--volt",
  surface: "--surface",
  bg: "--bg",
} as const;
