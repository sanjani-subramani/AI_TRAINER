import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AppHeaderSection from "./AppHeaderSection";

jest.mock("../../services/company/companyService", () => ({
  companyService: {
    getCompanyConfig: jest.fn().mockResolvedValue({}),
  },
}));

jest.mock("../../services/file/fileService", () => ({
  fileService: {
    getSignedUrl: jest.fn().mockResolvedValue(""),
  },
}));

describe("AppHeaderSection", () => {
  it("renders the header with company and user information", () => {
    render(<AppHeaderSection />);

    // Company Name
    expect(screen.getByText(/Kodachadri chits pvt ltd/i)).toBeInTheDocument();
    
    // User Name
    expect(screen.getByText(/Visvesvaraya Madh/i)).toBeInTheDocument();
    
    // Static Time
    expect(screen.getByText(/11.20.00, 20\/11\/2023/i)).toBeInTheDocument();
  });

  it("opens and closes the profile menu", async () => {
    render(<AppHeaderSection />);

    // Menu should be closed initially (the MenuItem text shouldn't be in a visible menu)
    // Wait, the MenuItem contains the username which is also in the header, 
    // so let's look for the menu element itself.
    const profileButton = screen.getByText(/Visvesvaraya Madh/i).closest('[role="button"]');
    expect(profileButton).toBeInTheDocument();

    // Click to open menu
    fireEvent.click(profileButton);

    // Verify menu is open (expanded state changes to true)
    expect(profileButton).toHaveAttribute("aria-expanded", "true");

    // Click the username inside the menu to close it
    // We use getAllByText because the username is rendered both in the header and in the menu
    const menuItems = screen.getAllByText(/Visvesvaraya Madh/i);
    const menuItemInMenu = menuItems.find(el => el.closest('[role="menu"]'));
    expect(menuItemInMenu).toBeInTheDocument();

    fireEvent.click(menuItemInMenu);

    // Verify menu closes
    await waitFor(() => {
      expect(profileButton).not.toHaveAttribute("aria-expanded", "true");
    });
  });

  it("handles keyboard events for profile menu", () => {
    render(<AppHeaderSection />);
    const profileButton = screen.getByText(/Visvesvaraya Madh/i).closest('[role="button"]');

    // Open via Enter
    fireEvent.keyDown(profileButton, { key: "Enter", code: "Enter" });
    expect(profileButton).toHaveAttribute("aria-expanded", "true");
  });
});
