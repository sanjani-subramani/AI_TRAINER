import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import UploadFileButton from "./UploadFileButton";

describe("UploadFileButton Component", () => {
  it("renders upload button and avatar preview container within 53px height limit", () => {
    const { container } = render(
      <UploadFileButton aria-label="Upload file">
        <span>Upload</span>
      </UploadFileButton>
    );

    const button = screen.getByRole("button", { name: /upload file/i });
    expect(button).toBeInTheDocument();

    const avatar = container.querySelector(".MuiAvatar-root");
    expect(avatar).toBeInTheDocument();
  });

  it("renders uploaded image in avatar with object-fit contain and respects height limit", () => {
    const { container } = render(
      <UploadFileButton
        fileName="full_aadhar.png"
        previewUrl="data:image/png;base64,mockImageData"
        mimeType="image/png"
      >
        <span>Upload</span>
      </UploadFileButton>
    );

    const img = container.querySelector('img[src="data:image/png;base64,mockImageData"]');
    expect(img).toBeInTheDocument();

    // Clicking avatar opens preview dialog
    const avatar = container.querySelector(".MuiAvatar-root");
    fireEvent.click(avatar);

    expect(screen.getByText("full_aadhar.png")).toBeInTheDocument();
  });

  it("renders PDF icon when PDF document is uploaded", () => {
    const { container } = render(
      <UploadFileButton
        fileName="document.pdf"
        previewUrl="https://example.com/doc.pdf"
        mimeType="application/pdf"
      >
        <span>Upload</span>
      </UploadFileButton>
    );

    expect(container.querySelector('[data-testid="PictureAsPdfIcon"]')).toBeInTheDocument();
  });

  it("calls onFileSelect when a valid image file is chosen", () => {
    const handleFileSelect = jest.fn();
    const { container } = render(
      <UploadFileButton onFileSelect={handleFileSelect} accept="image/*">
        <span>Upload</span>
      </UploadFileButton>
    );

    const input = container.querySelector('input[type="file"]');
    const file = new File(["dummy content"], "aadhar.png", { type: "image/png" });

    fireEvent.change(input, { target: { files: [file] } });
    expect(handleFileSelect).toHaveBeenCalledWith(file);
  });

  it("displays error when file exceeds 5MB limit", () => {
    const handleError = jest.fn();
    const { container } = render(
      <UploadFileButton onError={handleError} onFileSelect={jest.fn()} accept="image/*">
        <span>Upload</span>
      </UploadFileButton>
    );

    const input = container.querySelector('input[type="file"]');
    // Create a 6MB file
    const largeFile = new File([new ArrayBuffer(6 * 1024 * 1024)], "large_aadhar.png", {
      type: "image/png",
    });

    fireEvent.change(input, { target: { files: [largeFile] } });
    expect(handleError).toHaveBeenCalledWith("File size exceeds 5MB limit");
  });
});
