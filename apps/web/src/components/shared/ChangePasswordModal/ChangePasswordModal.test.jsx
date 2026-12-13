import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChangePasswordModal } from "./ChangePasswordModal";
import { authService } from "../../../services/auth/authService";
import { userStore } from "../../../stores/userStore";

jest.mock("../../../services/auth/authService", () => ({
  authService: {
    resetPassword: jest.fn(),
    getProfile: jest.fn(),
  },
}));

describe("ChangePasswordModal", () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    userStore.setProfile({ userName: "testuser", role: "ADMIN" });
  });

  it("does not render dialog content when open is false", () => {
    render(<ChangePasswordModal open={false} onClose={mockOnClose} />);
    expect(screen.queryByText("Create a strong password.")).not.toBeInTheDocument();
  });

  it("renders dialog with title, inputs, button, and help text when open is true", () => {
    render(<ChangePasswordModal open={true} onClose={mockOnClose} />);

    expect(screen.getByText("Create a strong password.")).toBeInTheDocument();
    expect(screen.getByText("Keep your personal info safe")).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm New password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Change password" })
    ).toBeInTheDocument();
    expect(screen.getByText(/080-23571795/)).toBeInTheDocument();
  });

  it("toggles password visibility for both fields", async () => {
    const user = userEvent.setup();
    render(<ChangePasswordModal open={true} onClose={mockOnClose} />);

    const newPassInput = screen.getByLabelText("New password");
    const confirmPassInput = screen.getByLabelText("Confirm New password");

    expect(newPassInput).toHaveAttribute("type", "password");
    expect(confirmPassInput).toHaveAttribute("type", "password");

    const toggleNewPass = screen.getByRole("button", { name: "show new password" });
    await user.click(toggleNewPass);
    expect(newPassInput).toHaveAttribute("type", "text");

    const toggleConfirmPass = screen.getByRole("button", {
      name: "show confirm password",
    });
    await user.click(toggleConfirmPass);
    expect(confirmPassInput).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "hide new password" }));
    expect(newPassInput).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: "hide confirm password" }));
    expect(confirmPassInput).toHaveAttribute("type", "password");
  });

  it("shows error when submitting with empty new password", async () => {
    const user = userEvent.setup();
    render(<ChangePasswordModal open={true} onClose={mockOnClose} />);

    const submitBtn = screen.getByRole("button", { name: "Change password" });
    await user.click(submitBtn);

    expect(screen.getByText("Password is required.")).toBeInTheDocument();
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it("shows error when confirming password is empty", async () => {
    const user = userEvent.setup();
    render(<ChangePasswordModal open={true} onClose={mockOnClose} />);

    await user.type(screen.getByLabelText("New password"), "Secret123!");
    await user.click(screen.getByRole("button", { name: "Change password" }));

    expect(screen.getByText("Please confirm your password.")).toBeInTheDocument();
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it("shows error when passwords do not match", async () => {
    const user = userEvent.setup();
    render(<ChangePasswordModal open={true} onClose={mockOnClose} />);

    await user.type(screen.getByLabelText("New password"), "Secret123!");
    await user.type(screen.getByLabelText("Confirm New password"), "Different123!");
    await user.click(screen.getByRole("button", { name: "Change password" }));

    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it("shows complexity error when password does not meet requirements", async () => {
    const user = userEvent.setup();
    render(<ChangePasswordModal open={true} onClose={mockOnClose} />);

    // Missing uppercase, number, special char
    await user.type(screen.getByLabelText("New password"), "simplepass");
    await user.type(screen.getByLabelText("Confirm New password"), "simplepass");
    await user.click(screen.getByRole("button", { name: "Change password" }));

    expect(
      screen.getByText(
        "Password must be at least 8 characters long, and contain an uppercase letter, a lowercase letter, a number, and a special character."
      )
    ).toBeInTheDocument();
    expect(authService.resetPassword).not.toHaveBeenCalled();
  });

  it("successfully resets password and shows success message", async () => {
    const user = userEvent.setup();
    authService.resetPassword.mockResolvedValueOnce({ success: true });

    render(<ChangePasswordModal open={true} onClose={mockOnClose} />);

    await user.type(screen.getByLabelText("New password"), "ValidPass123@");
    await user.type(screen.getByLabelText("Confirm New password"), "ValidPass123@");
    await user.click(screen.getByRole("button", { name: "Change password" }));

    expect(authService.resetPassword).toHaveBeenCalledWith("testuser", "ValidPass123@");

    await waitFor(() => {
      expect(
        screen.getByText("Password changed successfully.")
      ).toBeInTheDocument();
    });
  });

  it("handles api failure and shows error message", async () => {
    const user = userEvent.setup();
    authService.resetPassword.mockRejectedValueOnce(new Error("Network error"));

    render(<ChangePasswordModal open={true} onClose={mockOnClose} />);

    await user.type(screen.getByLabelText("New password"), "ValidPass123@");
    await user.type(screen.getByLabelText("Confirm New password"), "ValidPass123@");
    await user.click(screen.getByRole("button", { name: "Change password" }));

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });
  });

  it("calls onClose when close icon button is clicked", async () => {
    const user = userEvent.setup();
    render(<ChangePasswordModal open={true} onClose={mockOnClose} />);

    const closeBtn = screen.getByRole("button", { name: "close" });
    await user.click(closeBtn);

    expect(mockOnClose).toHaveBeenCalled();
  });
});
