/**
 * Message catalogs live as real JSON files a translator can open and edit:
 *   src/i18n/messages/en.json  — source locale (English/Hinglish copy)
 *   src/i18n/messages/hi.json  — Hindi (Devanagari)
 * Add a locale by dropping `<locale>.json` beside them and registering it in src/i18n/index.ts.
 * Every key in `en` must exist in each other locale — tests/i18n.test.ts enforces it.
 */
import enCatalog from "./messages/en.json";
import hiCatalog from "./messages/hi.json";

export type Messages = Record<string, string>;

const asMessages = (catalog: Record<string, unknown>): Messages => {
  const messages: Messages = {};
  for (const [key, value] of Object.entries(catalog)) {
    if (typeof value === "string") messages[key] = value;
  }
  return messages;
};

export const en: Messages = asMessages(enCatalog);
export const hi: Messages = asMessages(hiCatalog);
