import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import App from "./App";

describe("App Component", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders the TrustLine brand heading and status card", () => {
    globalThis.fetch = vi.fn().mockReturnValue(new Promise(() => {})); // pending fetch
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 })).toBeDefined();
    expect(screen.getByText("System Status")).toBeDefined();
  });

  it("displays health information when fetch succeeds", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: "ok",
        service: "trustline",
        database: "connected",
      }),
    });

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText("connected")).toBeDefined();
    });
  });
});
