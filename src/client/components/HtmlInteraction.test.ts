// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DocCanvas } from "./DocCanvas.js";
import { FloatingComposer } from "./FloatingComposer.js";
import { AnnotationEditor } from "./AnnotationEditor.js";
import { extractAnchor, resolveAnchor } from "../anchoring.js";

describe("HTML interaction and annotation modes", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    localStorage.clear();
  });

  it("preserves native semantics and control actions in Interact mode", () => {
    const select = vi.fn();
    const decisions = vi.fn();
    const canvas = new DocCanvas();
    canvas.render('<section><h1>Demo</h1><button tabindex="2">Run</button><input type="checkbox" disabled></section>', undefined, undefined, select, decisions, "html");
    const action = vi.fn();
    const button = document.querySelector<HTMLButtonElement>("#doc-content button");
    button?.addEventListener("click", action);
    button?.click();
    expect(action).toHaveBeenCalledOnce();
    expect(select).not.toHaveBeenCalled();
    expect(decisions).not.toHaveBeenCalled();
    expect(document.querySelector("#doc-content h1")?.getAttribute("role")).toBeNull();
    expect(document.querySelector("#doc-content section")?.getAttribute("tabindex")).toBeNull();
    expect(document.querySelector<HTMLInputElement>("#doc-content input")?.disabled).toBe(true);
    expect(button?.getAttribute("tabindex")).toBe("2");
  });

  it("selects a nested button without running its handler, then restores interaction", () => {
    const select = vi.fn();
    const canvas = new DocCanvas();
    canvas.render('<section><button tabindex="2"><span>Run</span></button></section>', undefined, undefined, select, "html");
    const button = document.querySelector<HTMLButtonElement>("#doc-content button");
    const action = vi.fn();
    button?.addEventListener("click", action);
    canvas.setHtmlMode("annotate");
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    document.querySelector("#doc-content span")?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(action).not.toHaveBeenCalled();
    expect(select).toHaveBeenCalledWith(expect.objectContaining({ id: button?.dataset.blockId, text: "Run" }));
    canvas.setHtmlMode("interact");
    expect(button?.getAttribute("tabindex")).toBe("2");
    button?.click();
    expect(action).toHaveBeenCalledOnce();
    expect(select).toHaveBeenCalledOnce();
  });

  it("blocks native activation and text editing while allowing Tab navigation", () => {
    const select = vi.fn();
    const canvas = new DocCanvas();
    canvas.render('<a href="#destination">Go</a><details><summary>More</summary>Details</details><input placeholder="Email">', undefined, undefined, select, "html");
    canvas.setHtmlMode("annotate");
    for (const element of Array.from(document.querySelectorAll("#doc-content a, #doc-content summary, #doc-content input"))) {
      const click = new MouseEvent("click", { bubbles: true, cancelable: true });
      element.dispatchEvent(click);
      expect(click.defaultPrevented).toBe(true);
    }
    const input = document.querySelector("#doc-content input");
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    input?.dispatchEvent(space);
    expect(space.defaultPrevented).toBe(true);
    expect(select).toHaveBeenLastCalledWith(expect.objectContaining({ text: "Email" }));
    const edit = new InputEvent("beforeinput", { data: "x", bubbles: true, cancelable: true });
    input?.dispatchEvent(edit);
    expect(edit.defaultPrevented).toBe(true);
    const tab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    input?.dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(false);
  });

  it("retains annotation mode on a live HTML render without changing Markdown review", () => {
    const select = vi.fn();
    const canvas = new DocCanvas();
    canvas.setHtmlMode("annotate");
    canvas.render('<button>Updated</button>', undefined, undefined, select, "html");
    document.querySelector<HTMLButtonElement>("#doc-content button")?.click();
    expect(select).toHaveBeenCalledWith(expect.objectContaining({ text: "Updated" }));
    canvas.render("A Markdown paragraph", undefined, undefined, select, "markdown");
    document.querySelector<HTMLElement>("#doc-content p")?.click();
    expect(select).toHaveBeenLastCalledWith(expect.objectContaining({ text: "A Markdown paragraph" }));
  });

  it("keeps the mode selector independent from panel visibility", () => {
    const change = vi.fn();
    const composer = new FloatingComposer(undefined, undefined, undefined, undefined, change);
    composer.setDocumentFormat("html");
    const buttons = document.querySelectorAll<HTMLButtonElement>(".artifact-mode-switch button");
    buttons[1].click();
    expect(change).toHaveBeenLastCalledWith("annotate");
    expect(document.getElementById("review-panel")?.hidden).toBe(true);
    document.querySelector<HTMLButtonElement>(".composer-launcher")?.click();
    expect(buttons[1].getAttribute("aria-pressed")).toBe("true");
    expect(change).toHaveBeenCalledOnce();
    composer.setDocumentFormat("markdown");
    expect(document.querySelector<HTMLElement>(".artifact-mode-switch")?.hidden).toBe(true);
  });

  it("mounts the editor outside a native input and preserves its control anchor", () => {
    const root = document.createElement("article");
    root.innerHTML = '<input aria-label="Email"><input aria-label="Phone">';
    document.body.appendChild(root);
    const input = root.querySelectorAll("input")[1];
    const anchor = extractAnchor(input, root);
    expect(anchor.primary.exact).toBe("Phone");
    expect(resolveAnchor(anchor, root).element).toBe(input);
    const composer = new FloatingComposer();
    const editor = new AnnotationEditor();
    const save = vi.fn();
    editor.open({ id: "b2", kind: "paragraph", text: "Phone" }, input, save, () => {}, (popover) => composer.mountAbove(popover));
    expect(root.querySelector(".annotation-popover")).toBeNull();
    const comment = document.querySelector<HTMLTextAreaElement>("#annotation-comment-input");
    if (!comment) throw new Error("Missing comment field");
    comment.value = "Make this optional";
    document.querySelector<HTMLButtonElement>("#annotation-save-btn")?.click();
    expect(save).toHaveBeenCalledWith("Phone", "Make this optional");
    expect(input.children).toHaveLength(0);
  });

  it("uses the associated label when annotating a native radio input", () => {
    const select = vi.fn();
    const canvas = new DocCanvas();
    canvas.render('<label><input type="radio">Markdown documents</label>', undefined, undefined, select, "html");
    canvas.setHtmlMode("annotate");
    const input = document.querySelector<HTMLInputElement>("#doc-content input");
    const root = document.querySelector<HTMLElement>("#doc-content");
    if (!input || !root) throw new Error("Missing radio fixture");
    input.click();
    expect(select).toHaveBeenCalledWith(expect.objectContaining({ text: "Markdown documents" }));
    expect(resolveAnchor(extractAnchor(input, root), root).element).toBe(input);
  });
});
