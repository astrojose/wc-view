// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FloatingComposer } from "./FloatingComposer.js";

describe("Collapsible review panel", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
    localStorage.clear();
  });

  it("preserves drafts and queued notes through collapse and expansion", () => {
    const submit = vi.fn(() => false);
    const composer = new FloatingComposer(submit);
    const prompt = document.querySelector<HTMLInputElement>("#composer-prompt");
    if (!prompt) throw new Error("Missing composer prompt");
    prompt.value = "Keep the introduction short";
    prompt.dispatchEvent(new Event("input"));
    const note = { id: "n1", blockId: "b1", quote: "Introduction", comment: "Clarify this" };
    composer.addNote(note);

    document.querySelector<HTMLButtonElement>('[aria-label="Collapse review panel"]')?.click();
    const panel = document.getElementById("review-panel");
    const launcher = document.querySelector<HTMLButtonElement>(".composer-launcher");
    expect(panel?.hidden).toBe(true);
    expect(launcher?.textContent).toContain("1 note");
    expect(launcher?.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(launcher);

    launcher?.click();
    expect(panel?.hidden).toBe(false);
    expect(document.activeElement).toBe(prompt);
    expect(prompt.value).toBe("Keep the introduction short");
    document.querySelector<HTMLButtonElement>("#submit-btn")?.click();
    expect(submit).toHaveBeenCalledWith("Keep the introduction short", [note]);
  });

  it("remembers independent Markdown and HTML preferences across instances", () => {
    const composer = new FloatingComposer();
    expect(document.getElementById("review-panel")?.hidden).toBe(false);
    document.querySelector<HTMLButtonElement>('[aria-label="Collapse review panel"]')?.click();
    composer.setDocumentFormat("html");
    expect(document.getElementById("review-panel")?.hidden).toBe(true);
    document.querySelector<HTMLButtonElement>(".composer-launcher")?.click();
    composer.setDocumentFormat("markdown");
    expect(document.getElementById("review-panel")?.hidden).toBe(true);

    document.body.innerHTML = "";
    const restored = new FloatingComposer();
    expect(document.getElementById("review-panel")?.hidden).toBe(true);
    restored.setDocumentFormat("html");
    expect(document.getElementById("review-panel")?.hidden).toBe(false);
  });

  it("shows notes and responses without opening the HTML panel", () => {
    const composer = new FloatingComposer();
    composer.setDocumentFormat("html");
    composer.addNote({ id: "n1", blockId: "b1", quote: "Flow", comment: "Add a branch" });
    composer.setBatchStatus("Updated the flow", "Response ready");
    composer.setDocumentFormat("html");
    expect(document.getElementById("review-panel")?.hidden).toBe(true);
    expect(document.querySelector(".composer-launcher")?.textContent).toContain("1 note");
    expect(document.querySelector(".review-attention")?.textContent).toBe("Response ready");

    composer.setBatchStatus("Ready for feedback.");
    expect(document.querySelector<HTMLElement>(".review-attention")?.hidden).toBe(true);
    composer.setUnreadCount(1);
    expect(document.querySelector(".review-attention")?.textContent).toBe("New reply");
    expect(document.getElementById("review-panel")?.hidden).toBe(true);
  });

  it("still toggles and keeps session preferences when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("Storage blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Storage blocked"); });
    const composer = new FloatingComposer();
    composer.setDocumentFormat("html");
    document.querySelector<HTMLButtonElement>(".composer-launcher")?.click();
    composer.setDocumentFormat("markdown");
    composer.setDocumentFormat("html");
    expect(document.getElementById("review-panel")?.hidden).toBe(false);
  });
});
