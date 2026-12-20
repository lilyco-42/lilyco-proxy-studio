import { parse } from "smol-toml";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const policy = parse(
  readFileSync(
    new URL("../../config/resource-account.toml", import.meta.url),
    "utf8",
  ),
);
const generated = new URL("./generated/", import.meta.url);
mkdirSync(generated, { recursive: true });
writeFileSync(new URL("account.json", generated), JSON.stringify(policy));
const limits = parse(
  readFileSync(
    new URL("../../config/password-auth.toml", import.meta.url),
    "utf8",
  ),
);
writeFileSync(new URL("password.json", generated), JSON.stringify(limits));
const email = parse(
  readFileSync(
    new URL("../../config/email-auth.toml", import.meta.url),
    "utf8",
  ),
);
writeFileSync(new URL("email.json", generated), JSON.stringify(email));
