import { test } from "node:test";
import assert from "node:assert/strict";
import { NAV_LINKS } from "../lib/nav.ts";
import { DHOLERA_PATH } from "../lib/seo/dholera.ts";

test("the menu's Dholera link is the TP scheme map page", () => {
  assert.ok(NAV_LINKS.some((l) => l.href === DHOLERA_PATH && l.label === "Dholera Maps"));
});
