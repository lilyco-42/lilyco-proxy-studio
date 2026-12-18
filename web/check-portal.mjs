import { readFileSync, readdirSync } from "node:fs";
import ts from "typescript";

// Portal UI copy, including accessible names, belongs in the bilingual TOML files.
for (const path of readdirSync("src/portal", { recursive: true })) {
  if (!path.endsWith(".tsx")) continue;
  const file = ts.createSourceFile(
    path,
    readFileSync("src/portal/" + path, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  function visit(node) {
    const label =
      ts.isJsxAttribute(node) &&
      ["aria-label", "alt", "title", "placeholder"].includes(
        node.name.getText(file),
      )
        ? node.initializer
        : undefined;
    const text = ts.isJsxText(node)
      ? node.text
      : label && ts.isStringLiteral(label)
        ? label.text
        : "";
    if (
      /\p{L}/u.test(text) &&
      ![
        "Lilyco",
        "© Lilyco ·",
        "← Lilyco ·",
        "https://example.invalid/sub/•••",
      ].includes(text.trim())
    ) {
      throw Error(
        `Move visible text into portal translations: ${path}:${file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1} ${text.trim()}`,
      );
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
}
