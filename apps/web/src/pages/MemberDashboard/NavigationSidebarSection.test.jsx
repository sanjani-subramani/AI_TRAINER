import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import NavigationSidebarSection from "./NavigationSidebarSection";

describe("NavigationSidebarSection", () => {
  it("renders navigation items", () => {
    render(<NavigationSidebarSection />);

    expect(screen.getByText("Operation")).toBeInTheDocument();
    expect(screen.getByText("MENU")).toBeInTheDocument();
    
    // Test that tooltips/labels exist (using aria-labels from parent Tooltips indirectly, 
    // but the component renders ListItemButton, let's verify buttons render)
    const listItems = screen.getAllByRole("button");
    // Operation button + 4 menu items = 5 (Wait, the favorite icon at bottom is also a button)
    expect(listItems.length).toBeGreaterThanOrEqual(4);
  });

  it("allows selecting a menu item", () => {
    render(<NavigationSidebarSection />);
    
    // The items don't have direct text, but they have icons.
    // They are rendered as ListItemButton. We can find them by their index or role.
    const menuButtons = screen.getAllByRole("button").filter(
        (btn) => btn.className.includes("MuiListItemButton")
    );
    
    // Initially the first one is selected
    expect(menuButtons[0]).toHaveClass("Mui-selected");
    expect(menuButtons[1]).not.toHaveClass("Mui-selected");

    // Click the second one
    fireEvent.click(menuButtons[1]);

    // Now the second one should be selected
    expect(menuButtons[0]).not.toHaveClass("Mui-selected");
    expect(menuButtons[1]).toHaveClass("Mui-selected");
  });
});
