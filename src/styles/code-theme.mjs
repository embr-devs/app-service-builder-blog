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
