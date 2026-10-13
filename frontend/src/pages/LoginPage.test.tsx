import { describe, it, expect, vi, beforeEach, beforeAll } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LoginPage from "./LoginPage";
import ProtectedRoute from "../components/ProtectedRoute";
import { apiClient } from "../api/client";

const storage: Record<string, string> = {};
const mockLocalStorage = {
  getItem: (key: string) => storage[key] ?? null,
  setItem: (key: string, val: string) => {
    storage[key] = val;
  },
  removeItem: (key: string) => {
    delete storage[key];
  },
  clear: () => {
    Object.keys(storage).forEach((k) => delete storage[k]);
  },
};

beforeAll(() => {
  Object.defineProperty(globalThis, "localStorage", {
    value: mockLocalStorage,
    writable: true,
  });
});

describe("LoginPage Component", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockLocalStorage.clear();
  });

  it("renders the sign in form by default", () => {
    const { container } = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toBeDefined();
    expect(container.querySelector("#submit-button")?.textContent).toContain("Sign In");
    expect(screen.getByPlaceholderText("you@example.com")).toBeDefined();
    expect(screen.getByPlaceholderText("Enter your password")).toBeDefined();
    expect(screen.queryByPlaceholderText("Enter your name")).toBeNull();
  });

  it("switches to registration mode and displays the display name input", () => {
    const { container } = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    const registerTab = container.querySelector("#tab-register") as HTMLButtonElement;
    fireEvent.click(registerTab);

    expect(screen.getByPlaceholderText("Enter your name")).toBeDefined();
    expect(screen.getByPlaceholderText("Min. 8 characters")).toBeDefined();
    expect(container.querySelector("#submit-button")?.textContent).toContain("Create Account");
  });

  it("displays an error message when login fails", async () => {
    vi.spyOn(apiClient, "login").mockRejectedValue(new Error("Invalid credentials"));

    const { container } = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "test@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "WrongPassword123!" },
    });

    const submitBtn = container.querySelector("#submit-button") as HTMLButtonElement;
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Invalid credentials")).toBeDefined();
    });
  });

  it("logs in successfully and sets token in client", async () => {
    vi.spyOn(apiClient, "login").mockResolvedValue({
      access_token: "mock-token-xyz",
      token_type: "bearer",
    });

    const { container } = render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByPlaceholderText("you@example.com"), {
      target: { value: "test@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "Password123!" },
    });

    const submitBtn = container.querySelector("#submit-button") as HTMLButtonElement;
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(apiClient.getToken()).toBe("mock-token-xyz");
    });
  });
});

describe("ProtectedRoute Component", () => {
  beforeEach(() => {
    mockLocalStorage.clear();
  });

  it("redirects unauthenticated users to /login", () => {
    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Protected Content</div>} />
          </Route>
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Login Screen")).toBeDefined();
    expect(screen.queryByText("Protected Content")).toBeNull();
  });

  it("renders protected content when user is authenticated", () => {
    mockLocalStorage.setItem("trustline_token", "valid-token");

    render(
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Protected Content</div>} />
          </Route>
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Protected Content")).toBeDefined();
    expect(screen.queryByText("Login Screen")).toBeNull();
  });
});
