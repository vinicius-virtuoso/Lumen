import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => cleanup());

// jsdom has no layout, so these observers do not exist there; the charts and the select only need them not to throw.
class NoopObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
for (const name of ["ResizeObserver", "IntersectionObserver"] as const) {
  if (typeof globalThis[name] === "undefined") Object.defineProperty(globalThis, name, { value: NoopObserver, configurable: true });
}
