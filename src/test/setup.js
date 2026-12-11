import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("crypto", {
    randomUUID: () => "test-record-id"
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
