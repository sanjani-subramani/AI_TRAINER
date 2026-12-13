import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ThemeProvider } from "@mui/material";
import { Topbar } from "./Topbar";
import { appTheme } from "../../../assets/styles/theme";
import { userStore } from "../../../stores/userStore";
import { authService } from "../../../services/auth/authService";

jest.mock("../../../services/auth/authService", () => ({
  authService: {
    logout: jest.fn(),
    resetPassword: jest.fn(),
    getProfile: jest.fn(),
  },
}));

const mockCompanyState = {
  companyName: "KCPL Company",
  companyLogoSrc: "test-logo.png",
};

jest.mock("../../../stores/companyStore", () => ({
  companyStore: {
    getState: () => mockCompanyState,
    subscribe: () => () => {},
  },
  defaultCompanyLogo: "default-logo.svg",
}));

describe("Topbar - Change Password", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    userStore.setProfile({ userName: "testuser", role: "ADMIN" });
  });

  it("opens change password modal when Change password button is clicked in user menu", async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider theme={appTheme}>
        <MemoryRouter initialEntries={["/dashboard"]}>
          <Topbar />
        </MemoryRouter>
      </ThemeProvider>
    );

    // Modal should not be open initially
    expect(screen.queryByText("Create a strong password.")).not.toBeInTheDocument();

    // Click user profile button to open menu
    const profileBtn = screen.getByRole("button", { name: "User profile" });
    await user.click(profileBtn);

    // Expect Change password button to be visible in the menu
    const changePassBtn = screen.getByRole("button", { name: "Change password" });
    expect(changePassBtn).toBeInTheDocument();

    // Click Change password button
    await user.click(changePassBtn);

    // Change Password Modal should now be open
    expect(screen.getByText("Create a strong password.")).toBeInTheDocument();
    expect(screen.getByText("Keep your personal info safe")).toBeInTheDocument();
    expect(screen.getByLabelText("New password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm New password")).toBeInTheDocument();
  });
});
