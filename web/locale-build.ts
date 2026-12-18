import { readFileSync } from "node:fs";
import { parse } from "smol-toml";

export function dictionary(path: URL) {
  const data = parse(readFileSync(path, "utf8"));
  function shape(locale: unknown) {
    if (!locale || typeof locale !== "object" || Array.isArray(locale))
      throw Error("Missing locale");
    return JSON.stringify(
      Object.entries(locale)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => {
          const entries = Array.isArray(value) ? value : [value];
          if (
            !entries.length ||
            entries.some((item) => typeof item !== "string" || !item.trim())
          )
            throw Error("Invalid translation " + key);
          const placeholders = entries.map((text) =>
            (String(text).match(/\{[a-zA-Z_]\w*\}/g) ?? []).sort(),
          );
          return [key, Array.isArray(value) ? entries.length : "text", placeholders];
        }),
    );
  }
  if (shape(data.zh) !== shape(data.en))
    throw Error("Language keys, list lengths or placeholders differ");
  return JSON.stringify(data);
}
