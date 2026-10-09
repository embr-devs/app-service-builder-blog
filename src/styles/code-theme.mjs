export const codeTheme = Object.freeze({
  name: "builder-light",
  type: "light",
  colors: {
    "editor.background": "#ffffff",
    "editor.foreground": "#202636",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#626773" },
    },
    {
      scope: ["keyword", "storage", "constant.numeric", "constant.language"],
      settings: { foreground: "#6040aa" },
    },
    {
      scope: ["string", "entity.name.tag", "support.type.property-name", "meta.mapping.key"],
      settings: { foreground: "#30683d" },
    },
    {
      scope: ["entity.name.function", "support.function", "entity.name.type"],
      settings: { foreground: "#264f82" },
    },
  ],
});

export const codeDarkTheme = Object.freeze({
  name: "builder-dark",
  type: "dark",
  colors: {
    "editor.background": "#192231",
    "editor.foreground": "#e8ecf3",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "#acb5c6" },
    },
    {
      scope: ["keyword", "storage", "constant.numeric", "constant.language"],
      settings: { foreground: "#b99aff" },
    },
    {
      scope: ["string", "entity.name.tag", "support.type.property-name", "meta.mapping.key"],
      settings: { foreground: "#93d0a4" },
    },
    {
      scope: ["entity.name.function", "support.function", "entity.name.type"],
      settings: { foreground: "#9ec4f3" },
    },
  ],
});
