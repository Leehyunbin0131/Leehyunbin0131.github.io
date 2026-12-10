/**
 * "A-1 ink": a warm charcoal slab used for both light and dark modes.
 * Token colours are WCAG AA (>= 4.5:1) against #24201d.
 */
export const a1InkTheme = {
  name: "a1-ink",
  type: "dark" as const,
  colors: {
    "editor.background": "#24201d",
    "editor.foreground": "#f8efe3",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#a8998a" },
    },
    {
      scope: [
        "keyword",
        "storage",
        "storage.type",
        "storage.modifier",
        "meta.preprocessor",
        "punctuation.definition.directive",
        "entity.name.tag",
      ],
      settings: { foreground: "#ffc580" },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "variable.function",
        "entity.name.type",
        "entity.name.class",
        "support.type",
        "support.class",
        "entity.other.attribute-name",
      ],
      settings: { foreground: "#a9dcce" },
    },
    {
      scope: [
        "string",
        "constant.numeric",
        "constant.language",
        "constant.character",
        "constant.other",
        "support.constant",
      ],
      settings: { foreground: "#f4ae98" },
    },
    {
      scope: ["keyword.operator", "punctuation"],
      settings: { foreground: "#d9cbbb" },
    },
    {
      scope: ["variable", "variable.parameter"],
      settings: { foreground: "#f8efe3" },
    },
  ],
};
