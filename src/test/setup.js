import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

beforeEach(() => {
  if (typeof localStorage !== "undefined") {
    localStorage.clear();
    vi.stubGlobal("crypto", {
      randomUUID: () => "test-record-id"
    });
  }
});

afterEach(() => {
  if (typeof document !== "undefined") cleanup();
  vi.unstubAllGlobals();
});
