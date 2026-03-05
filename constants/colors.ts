// Minimal black & white theme.
// We keep a single "accent" concept but make it grayscale so the whole UI feels consistent.
const accent = "#000000";
const accentDark = "#FFFFFF";

export default {
  accent,
  accentDark,
  light: {
    text: "#0F0F14",
    textSecondary: "#6B6B80",
    background: "#FFFFFF",
    card: "#FFFFFF",
    border: "#E6E6E6",
    tint: "#000000",
    tabIconDefault: "#7A7A7A",
    tabIconSelected: "#000000",
  },
  dark: {
    text: "#F0F0F8",
    textSecondary: "#9090A8",
    background: "#000000",
    card: "#0F0F0F",
    border: "#2A2A2A",
    tint: "#FFFFFF",
    tabIconDefault: "#9A9A9A",
    tabIconSelected: "#FFFFFF",
  },
};
