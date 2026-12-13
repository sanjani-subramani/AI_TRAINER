import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { PersonalDocumentUploadsSection } from "./PersonalDocumentUploadsSection";

describe("PersonalDocumentUploadsSection", () => {
  it("renders Profile photo and Signature upload buttons", () => {
    render(<PersonalDocumentUploadsSection />);

    expect(screen.getByRole("button", { name: /profile photo/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /signature/i })).toBeInTheDocument();
  });

  it("renders with icon error when required field is empty on save", () => {
    const { container } = render(
      <PersonalDocumentUploadsSection
        errors={{
          profilePhoto: { isError: true, message: "" },
        }}
      />,
    );

    // No error text displayed for empty required field
    expect(screen.queryByText(/is required/i)).not.toBeInTheDocument();

    // AttachFileIcon and Avatar have error color/border
    const attachIcons = container.querySelectorAll('[data-testid="AttachFileIcon"]');
    expect(attachIcons.length).toBeGreaterThan(0);
  });

  it("displays error message and highlights less than 5mb when file exceeds 5MB", () => {
    render(
      <PersonalDocumentUploadsSection
        errors={{
          profilePhoto: { isError: true, message: "File size exceeds 5MB limit" },
        }}
      />,
    );

    expect(screen.getByText("File size exceeds 5MB limit")).toBeInTheDocument();
  });

  it("shows the uploaded profile photo and signature when only fileUrl is present (loaded from an existing member, no local previewUrl)", () => {
    const { container } = render(
      <PersonalDocumentUploadsSection
        uploadedFiles={{
          profilePhoto: { fileUrl: "https://example.com/photo.jpg" },
          signature: { fileUrl: "https://example.com/signature.jpg" },
        }}
      />,
    );

    expect(container.querySelector('img[src="https://example.com/photo.jpg"]')).toBeInTheDocument();
    expect(container.querySelector('img[src="https://example.com/signature.jpg"]')).toBeInTheDocument();
  });
});
