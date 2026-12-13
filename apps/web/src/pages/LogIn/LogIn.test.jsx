import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginView } from "./LogIn";
import { authService } from "../../services/auth/authService";

const mockNavigate = jest.fn();

jest.setTimeout(15000); // Increase timeout for slower userEvents in parallel runs

jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

const mockCompanyState = { companyName: "Kodachadri chits pvt ltd", companyLogoSrc: "test-logo.png" };

jest.mock("../../stores/companyStore", () => ({
  companyStore: {
    getState: () => mockCompanyState,
    subscribe: () => () => {},
  },
  defaultCompanyLogo: "default-logo.svg",
}));

jest.mock("../../services/auth/authService", () => ({
  authService: {
    login: jest.fn(),
  },
}));

describe("LoginView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the login form with expected controls", () => {
    render(<LoginView />);

    expect(screen.getByText(/high secured login/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/user id/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^login$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /show visibility/i })).toBeInTheDocument();
  });

  it("toggles password visibility when the visibility button is clicked", async () => {
    const user = userEvent.setup();
    render(<LoginView />);

    const passwordInput = screen.getByLabelText(/password/i);
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggleButton = screen.getByRole("button", { name: /show visibility/i });
    await user.click(toggleButton);

    expect(passwordInput).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: /hide visibility/i })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /hide visibility/i }));
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  it("updates state from input events and submits credentials", async () => {
    const user = userEvent.setup();
    authService.login.mockResolvedValue({ token: "abc-123", role: "ADMIN" });

    render(<LoginView />);

    const usernameInput = screen.getByLabelText(/user id/i);
    const passwordInput = screen.getByLabelText(/password/i);

    await user.type(usernameInput, "qa.user");
    await user.type(passwordInput, "secret");

    expect(usernameInput).toHaveValue("qa.user");
    expect(passwordInput).toHaveValue("secret");

    await user.click(screen.getByRole("button", { name: /^login$/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith("qa.user", "secret");
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard", { replace: true });
    });
  });

  it("navigates to /execution when logging in with CRM_DIALER role", async () => {
    const user = userEvent.setup();
    authService.login.mockResolvedValue({ token: "dialer-token", role: "CRM_DIALER", userName: "john.dialer" });

    render(<LoginView />);

    await user.type(screen.getByLabelText(/user id/i), "john.dialer");
    await user.type(screen.getByLabelText(/password/i), "password123");

    await user.click(screen.getByRole("button", { name: /^login$/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith("john.dialer", "password123");
      expect(mockNavigate).toHaveBeenCalledWith("/execution", { replace: true });
    });
  });

  it("navigates to /execution when logging in with the legacy USER role", async () => {
    const user = userEvent.setup();
    authService.login.mockResolvedValue({ token: "user-token", role: "USER", userName: "trainee1" });

    render(<LoginView />);

    await user.type(screen.getByLabelText(/user id/i), "trainee1");
    await user.type(screen.getByLabelText(/password/i), "practice-pass");

    await user.click(screen.getByRole("button", { name: /^login$/i }));

    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith("trainee1", "practice-pass");
      expect(mockNavigate).toHaveBeenCalledWith("/execution", { replace: true });
    });
  });

  it("prevents duplicate submit while request is in-flight", async () => {
    const user = userEvent.setup();

    let resolveLogin;
    const pendingLogin = new Promise((resolve) => {
      resolveLogin = resolve;
    });

    authService.login.mockReturnValue(pendingLogin);

    render(<LoginView />);

    await user.type(screen.getByLabelText(/user id/i), "qa.user");
    await user.type(screen.getByLabelText(/password/i), "secret");

    const submitButton = screen.getByRole("button", { name: /^login$/i });

    await user.click(submitButton);
    expect(screen.getByRole("button", { name: /logging in/i })).toBeDisabled();

    fireEvent.submit(screen.getByRole("button", { name: /logging in/i }).closest("form"));
    expect(authService.login).toHaveBeenCalledTimes(1);

    resolveLogin({ token: "abc-123", role: "ADMIN" });

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith("/dashboard", { replace: true });
    });
  });

  it("shows an api error message and restores submit state", async () => {
    const user = userEvent.setup();

    authService.login.mockRejectedValue(new Error("Invalid credentials"));

    render(<LoginView />);

    await user.type(screen.getByLabelText(/user id/i), "qa.user");
    await user.type(screen.getByLabelText(/password/i), "wrong-pass");

    await user.click(screen.getByRole("button", { name: /^login$/i }));

    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^login$/i })).toBeEnabled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("clears previous error messages on a new login attempt", async () => {
    const user = userEvent.setup();

    // The first login fails immediately
    authService.login.mockRejectedValueOnce(new Error("Invalid credentials"));

    // The second login is frozen in a pending state so we can check the UI
    const pendingLogin = new Promise(() => {});
    authService.login.mockReturnValueOnce(pendingLogin);

    render(<LoginView />);

    await user.type(screen.getByLabelText(/user id/i), "qa.user");
    await user.type(screen.getByLabelText(/password/i), "wrong-pass");

    // First attempt: causes the error to appear
    await user.click(screen.getByRole("button", { name: /^login$/i }));
    expect(await screen.findByText(/invalid credentials/i)).toBeInTheDocument();

    // Second attempt: clicks Log In again
    await user.click(screen.getByRole("button", { name: /^login$/i }));

    // Verify the error message was immediately cleared off the screen
    expect(screen.queryByText(/invalid credentials/i)).not.toBeInTheDocument();
  });

  it("renders the footer and static links", () => {
    render(<LoginView />);
    
    expect(screen.getByText(/forgot password/i)).toBeInTheDocument();
    expect(screen.getByText(/copyright© 2023 kcpl/i)).toBeInTheDocument();
    expect(screen.getByText(/disclaimer/i)).toBeInTheDocument();
    expect(screen.getByText(/privacy policy/i)).toBeInTheDocument();
  });
});
