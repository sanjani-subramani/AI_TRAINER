import { render, screen } from "@testing-library/react";
import { Markdown } from "./Markdown";

describe("Markdown", () => {
  it("renders headings, lists, tables and bold text without raw HTML", () => {
    const text = [
      "# Title",
      "Some **bold** words.",
      "- first",
      "- second",
      "| Outcome | Sub-status |",
      "|---|---|",
      "| RNR | RNR |",
      "<script>alert(1)</script>",
    ].join("\n");
    const { container } = render(<Markdown text={text} />);
    expect(screen.getByText("Title")).toBeInTheDocument();
    expect(screen.getByText("bold").tagName).toBe("STRONG");
    expect(screen.getByText("second")).toBeInTheDocument();
    expect(screen.getByText("Sub-status")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
  });
});
