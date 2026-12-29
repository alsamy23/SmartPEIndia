import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  classifyContentError,
  contentSourceBanner,
  contentSourceLabel,
  contentSuccessMessage,
  guestTemplateNote,
  isUsableSkillProgression,
  resolveContentSourceInfo,
  tagContentSource,
  withContentSourceLine,
} from "../utils/contentSource.ts";
import {
  buildSkillProgressionFallback,
  buildTestPaperFallback,
} from "../services/toolFallbacks.ts";

describe("resolveContentSourceInfo", () => {
  it("preserves an explicit ai tag", () => {
    assert.deepEqual(resolveContentSourceInfo({ source: "ai" }), {
      source: "ai",
      fallbackReason: undefined,
      templateFillCount: undefined,
    });
  });

  it("preserves template tag, reason and fill count", () => {
    const info = resolveContentSourceInfo({
      source: "template",
      fallbackReason: "quota",
      templateFillCount: 3,
    });
    assert.equal(info.source, "template");
    assert.equal(info.fallbackReason, "quota");
    assert.equal(info.templateFillCount, 3);
  });

  it("never assumes untagged guest content is AI", () => {
    assert.deepEqual(resolveContentSourceInfo({}, { isGuest: true }), {
      source: "template",
      fallbackReason: "auth",
    });
    assert.deepEqual(resolveContentSourceInfo(null, { isGuest: true }), {
      source: "template",
      fallbackReason: "auth",
    });
  });

  it("labels untagged saved content template/unknown, not AI", () => {
    assert.deepEqual(resolveContentSourceInfo({ terms: [] }), {
      source: "template",
      fallbackReason: "unknown",
    });
    assert.equal(resolveContentSourceInfo(undefined).source, "template");
  });

  it("drops bogus reasons and fill counts from saved data", () => {
    const info = resolveContentSourceInfo({
      source: "template",
      fallbackReason: "definitely-ai-trust-me",
      templateFillCount: -2,
    });
    assert.equal(info.fallbackReason, undefined);
    assert.equal(info.templateFillCount, undefined);
  });
});

describe("contentSourceLabel", () => {
  it("labels AI content as AI-generated", () => {
    assert.equal(
      contentSourceLabel({ source: "ai" }, "test paper"),
      "AI-generated test paper"
    );
  });

  it("discloses template-filled items inside an AI result", () => {
    const label = contentSourceLabel(
      { source: "ai", templateFillCount: 4 },
      "question paper"
    );
    assert.match(label, /AI-generated question paper/);
    assert.match(label, /4 items filled from the template bank/);
  });

  it("labels guest template with the login reason", () => {
    const label = contentSourceLabel(
      { source: "template", fallbackReason: "auth" },
      "yearly plan"
    );
    assert.match(label, /Template yearly plan \(offline\/sample\)/);
    assert.match(label, /guest mode, login needed for AI/);
    assert.doesNotMatch(label, /^AI-generated/);
  });

  it("labels AI-unavailable template honestly", () => {
    for (const reason of ["quota", "network", "key", "blocked", "generic", "malformed"] as const) {
      const label = contentSourceLabel({ source: "template", fallbackReason: reason }, "theory content");
      assert.match(label, /Template theory content \(offline\/sample\) — AI unavailable/);
    }
  });

  it("labels manual and unknown templates without claiming AI", () => {
    assert.match(
      contentSourceLabel({ source: "template", fallbackReason: "manual" }, "parent letter"),
      /Template parent letter \(ready-made\) — not AI-generated/
    );
    assert.match(
      contentSourceLabel(undefined, "yearly plan"),
      /source not recorded, not labelled AI-generated/
    );
  });
});

describe("contentSourceBanner", () => {
  it("guest banner says guest, template, and login for AI", () => {
    const banner = contentSourceBanner(
      { source: "template", fallbackReason: "auth" },
      "skill progression"
    );
    assert.equal(banner.isTemplate, true);
    assert.match(banner.heading, /Template skill progression — not AI-generated/);
    assert.match(banner.detail, /guest \(not logged in\)/);
    assert.match(banner.detail, /Log in free/);
  });

  it("malformed banner explains incomplete AI/saved data", () => {
    const banner = contentSourceBanner(
      { source: "template", fallbackReason: "malformed" },
      "skill progression"
    );
    assert.equal(banner.isTemplate, true);
    assert.match(banner.detail, /incomplete or unreadable/);
    assert.match(banner.detail, /not AI-generated/);
  });

  it("AI banner discloses template fill", () => {
    const banner = contentSourceBanner(
      { source: "ai", templateFillCount: 1 },
      "question paper"
    );
    assert.equal(banner.isTemplate, false);
    assert.match(banner.detail, /1 item filled from the ready template bank/);
  });
});

describe("contentSuccessMessage", () => {
  it("only AI content may say AI-generated successfully", () => {
    assert.match(
      contentSuccessMessage({ source: "ai" }, "parent letter"),
      /AI-generated successfully/
    );
    for (const reason of ["auth", "quota", "network", "malformed", "manual", "unknown"] as const) {
      const msg = contentSuccessMessage({ source: "template", fallbackReason: reason }, "parent letter");
      assert.doesNotMatch(msg, /AI-generated successfully/);
      assert.match(msg, /[Tt]emplate parent letter/);
    }
  });

  it("guest success copy names guest mode", () => {
    assert.match(
      contentSuccessMessage({ source: "template", fallbackReason: "auth" }, "yearly plan"),
      /guest mode \(not logged in\)/
    );
  });
});

describe("withContentSourceLine (share/export text)", () => {
  it("prepends the label so it travels to WhatsApp/export", () => {
    const text = withContentSourceLine(
      "Dear Parent, ...",
      { source: "template", fallbackReason: "auth" },
      "parent letter"
    );
    assert.match(text, /^\[Template parent letter \(offline\/sample\)/);
    assert.match(text, /Dear Parent/);
  });

  it("is idempotent", () => {
    const once = withContentSourceLine("Body", { source: "ai" }, "test paper");
    assert.equal(withContentSourceLine(once, { source: "ai" }, "test paper"), once);
  });
});

describe("guestTemplateNote", () => {
  it("warns guests before generation", () => {
    const note = guestTemplateNote("theory content");
    assert.match(note, /Guest mode/);
    assert.match(note, /template\/sample theory content/);
    assert.match(note, /not AI-generated/);
  });
});

describe("classifyContentError", () => {
  it("classifies auth, quota and network by true cause", () => {
    assert.equal(classifyContentError({ code: "AUTH_REQUIRED", status: 401 }), "auth");
    assert.equal(classifyContentError({ status: 429, message: "quota" }), "quota");
    assert.equal(
      classifyContentError({ isNetworkError: true, message: "failed to fetch" }),
      "network"
    );
    assert.equal(classifyContentError(new Error("something odd")), "generic");
  });
});

describe("isUsableSkillProgression", () => {
  it("rejects empty/malformed progressions", () => {
    assert.equal(isUsableSkillProgression(null), false);
    assert.equal(isUsableSkillProgression({}), false);
    assert.equal(isUsableSkillProgression({ phases: [] }), false);
    assert.equal(isUsableSkillProgression({ phases: [{ phaseName: "", drills: [] }] }), false);
    assert.equal(isUsableSkillProgression({ phases: "nope" }), false);
  });

  it("accepts a progression with a named phase and drills", () => {
    assert.equal(
      isUsableSkillProgression({
        phases: [{ phaseName: "Phase 1", drills: ["Shadow drill"] }],
      }),
      true
    );
  });
});

describe("tagContentSource + fallback builders", () => {
  it("tags objects additively", () => {
    const tagged = tagContentSource({ title: "X" }, { source: "template", fallbackReason: "auth" });
    assert.equal(tagged.title, "X");
    assert.equal(tagged.source, "template");
  });

  it("template-bank builders self-label as template", () => {
    assert.equal(buildSkillProgressionFallback("Cricket", "Cover Drive").source, "template");
    assert.equal(buildTestPaperFallback("12", "Units", "Unit Test", "1.5 Hours", 35).source, "template");
    assert.equal(buildTestPaperFallback("12", "Units", "CBSE Sample Paper (2026-27)", "3 Hours", 70).source, "template");
  });
});
