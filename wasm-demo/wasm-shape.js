// Compares native OpenType shaping with HarfRust's WebAssembly shaper.
//
// The editable #ot-text sample is rendered by the browser straight from the
// OpenType font. Each edit is mirrored into #wasm-text (the same text set in
// the WASM-shaper font) and re-shaped into an SVG in #wasm-display. The
// checkbox toggles between the raw font and the shaped SVG, so the difference
// made by the embedded shaper is visible.

import initWasm, { render_svg } from "./harfrust-wasm-pkg/harfrust_wasm_demo.js";

const FONT_URL = "/wasm-demo/NotoNastaliq-Wasm.ttf";
const SVG_NS = "http://www.w3.org/2000/svg";

let wasmReady = null;
let fontPromise = null;
let wasmEnabled = true;
let renderToken = 0;
let frame = 0;
let started = false;

let otText;
let wasmText;
let wasmDisplay;
let toggle;

function ensureWasm() {
  wasmReady ??= initWasm();
  return wasmReady;
}

function loadFont() {
  fontPromise ??= fetch(FONT_URL)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`could not fetch ${FONT_URL} (${response.status})`);
      }
      return response.arrayBuffer();
    })
    .then((buffer) => new Uint8Array(buffer))
    .catch((error) => {
      fontPromise = null;
      throw error;
    });
  return fontPromise;
}

function createSvg(text, result) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", result.viewBox);
  svg.setAttribute("width", result.width);
  svg.setAttribute("height", result.height);
  svg.setAttribute("preserveAspectRatio", "xMinYMid meet");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", text);
  svg.classList.add("wasm-shape");

  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", result.d);
  path.setAttribute("fill", "currentColor");
  svg.appendChild(path);
  return svg;
}

function applyVisibility() {
  const svg = wasmDisplay.querySelector("svg");
  const showSvg = wasmEnabled && svg !== null;
  wasmText.style.display = showSvg ? "none" : "";
  wasmText.setAttribute("aria-hidden", showSvg ? "true" : "false");
  if (svg) {
    svg.style.display = wasmEnabled ? "block" : "none";
    svg.setAttribute("aria-hidden", wasmEnabled ? "false" : "true");
  }
}

async function render() {
  const token = ++renderToken;
  const text = (otText.textContent || "").trim();
  const size = Number.parseFloat(getComputedStyle(otText).fontSize) || 40;
  const direction = (otText.getAttribute("dir") || "rtl").toLowerCase();

  // Keep the unshaped fallback in sync, even when the toggle is off.
  wasmText.textContent = text;
  wasmText.style.fontSize = `${size}px`;

  if (!text) {
    wasmDisplay.replaceChildren();
    applyVisibility();
    return;
  }

  const [, font] = await Promise.all([ensureWasm(), loadFont()]);
  if (token !== renderToken) {
    return;
  }

  const result = JSON.parse(
    render_svg(
      font,
      text,
      size,
      new Uint8Array(0),
      new Float32Array(0),
      direction,
    ),
  );
  if (token !== renderToken) {
    return;
  }

  wasmDisplay.replaceChildren(createSvg(text, result));
  applyVisibility();
}

function showError(error) {
  console.error("[wasm-shape]", error);
  renderToken += 1;
  const message = document.createElement("pre");
  message.className = "wasm-error";
  message.textContent = `Could not shape the text: ${error}`;
  wasmDisplay.replaceChildren(message);
  applyVisibility();
}

// Coalesces rapid typing into at most one render per animation frame.
function scheduleRender() {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    render().catch(showError);
  });
}

export function setWasmRendering(enabled) {
  wasmEnabled = Boolean(enabled);
  if (toggle) {
    toggle.checked = wasmEnabled;
  }
  applyVisibility();
}

export function initWasmDemo() {
  if (started) {
    return;
  }
  started = true;

  otText = document.getElementById("ot-text");
  wasmText = document.getElementById("wasm-text");
  wasmDisplay = document.getElementById("wasm-display");
  toggle = document.getElementById("wasm-switch");
  if (!otText || !wasmText || !wasmDisplay) {
    return;
  }

  otText.addEventListener("input", scheduleRender);
  otText.addEventListener("keydown", (event) => {
    // Keep the sample a single phrase rather than allowing new lines.
    if (event.key === "Enter") {
      event.preventDefault();
    }
  });

  if (toggle) {
    toggle.checked = wasmEnabled;
    toggle.addEventListener("change", () => setWasmRendering(toggle.checked));
  }

  scheduleRender();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initWasmDemo);
} else {
  initWasmDemo();
}
