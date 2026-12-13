import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { AADHAAR_TYPE, SelectAadhaarTypeSection } from "./SelectAadhaarTypeSection";

jest.mock("../../../services/aadhaar/aadhaarService", () => ({
  aadhaarService: {
    extractAadhaarMetadata: jest.fn(),
  },
}));

jest.mock("./aadhaarImageHelpers", () => ({
  combineFrontBackImages: jest.fn(),
  fileToBase64: jest.fn(async () => "data:image/jpeg;base64,abc"),
}));

import { aadhaarService } from "../../../services/aadhaar/aadhaarService";

describe("SelectAadhaarTypeSection", () => {
  beforeAll(() => {
    global.URL.createObjectURL = jest.fn(() => "blob:aadhaar-preview");
    global.URL.revokeObjectURL = jest.fn();
  });

  const renderModal = (props = {}) =>
    render(
      <SelectAadhaarTypeSection
        open
        onClose={jest.fn()}
        onSkip={jest.fn()}
        onVerified={jest.fn()}
        {...props}
      />
    );

  it("does not show the Aadhaar type prompt when closed", () => {
    render(
      <SelectAadhaarTypeSection
        open={false}
        onClose={jest.fn()}
        onSkip={jest.fn()}
        onVerified={jest.fn()}
      />
    );

    expect(screen.queryByText("Select the type of Aadhaar you have")).not.toBeInTheDocument();
  });

  it("keeps Proceed disabled until an Aadhaar type is selected", () => {
    renderModal();

    const proceedButton = screen.getByRole("button", { name: /proceed/i });
    expect(proceedButton).toBeDisabled();

    fireEvent.click(screen.getByText("I have the full-size Aadhaar card"));

    expect(proceedButton).toBeEnabled();
  });

  it("opens the upload step instead of leaving the popup when Proceed is clicked", () => {
    const onVerified = jest.fn();
    renderModal({ onVerified });

    fireEvent.click(screen.getByText("I have the full-size Aadhaar card"));
    fireEvent.click(screen.getByRole("button", { name: /proceed/i }));

    expect(screen.getByText("Upload your Aadhaar")).toBeInTheDocument();
    expect(onVerified).not.toHaveBeenCalled();
    expect(aadhaarService.extractAadhaarMetadata).not.toHaveBeenCalled();
  });

  it("keeps upload Proceed disabled until a full-size document is selected", () => {
    renderModal();

    fireEvent.click(screen.getByText("I have the full-size Aadhaar card"));
    fireEvent.click(screen.getByRole("button", { name: /proceed/i }));

    expect(screen.getByRole("button", { name: /proceed/i })).toBeDisabled();
  });

  it("verifies the uploaded Aadhaar and then calls onVerified", async () => {
    const onVerified = jest.fn();
    const onClose = jest.fn();
    aadhaarService.extractAadhaarMetadata.mockResolvedValue({
      aadhaar_number: "123412341234",
      name: "Priya",
    });

    renderModal({ onVerified, onClose, phoneNumber: "9876543210" });

    fireEvent.click(screen.getByText("I have the full-size Aadhaar card"));
    fireEvent.click(screen.getByRole("button", { name: /proceed/i }));

    const file = new File(["aadhaar"], "aadhaar.png", { type: "image/png" });
    fireEvent.change(document.getElementById("full-aadhaar-upload"), {
      target: { files: [file] },
    });

    fireEvent.click(screen.getByRole("button", { name: /proceed/i }));

    await waitFor(() => {
      expect(onVerified).toHaveBeenCalledWith({
        aadhaarType: AADHAAR_TYPE.FULL,
        ocrMetadata: { aadhaar_number: "123412341234", name: "Priya" },
        aadhaarPhoto: "data:image/jpeg;base64,abc",
        aadhaarFileName: "aadhaar.png",
      });
    });
    expect(aadhaarService.extractAadhaarMetadata).toHaveBeenCalledWith(file, {
      phoneNumber: "9876543210",
    });
    expect(onClose).toHaveBeenCalled();
  });

  it("returns to upload with an error when Aadhaar verification fails", async () => {
    aadhaarService.extractAadhaarMetadata.mockRejectedValue(
      new Error("Failed to verify Aadhaar. Please try again.")
    );

    renderModal();

    fireEvent.click(screen.getByText("I have the full-size Aadhaar card"));
    fireEvent.click(screen.getByRole("button", { name: /proceed/i }));

    const file = new File(["aadhaar"], "aadhaar.png", { type: "image/png" });
    fireEvent.change(document.getElementById("full-aadhaar-upload"), {
      target: { files: [file] },
    });
    fireEvent.click(screen.getByRole("button", { name: /proceed/i }));

    expect(
      await screen.findByText("Failed to verify Aadhaar. Please try again.")
    ).toBeInTheDocument();
    expect(screen.getByText("Upload your Aadhaar")).toBeInTheDocument();
  });

  it("shows an error and rejects files larger than 10MB", () => {
    renderModal();

    fireEvent.click(screen.getByText("I have the full-size Aadhaar card"));
    fireEvent.click(screen.getByRole("button", { name: /proceed/i }));

    const oversizedFile = new File(["a".repeat(100)], "large_aadhaar.png", { type: "image/png" });
    Object.defineProperty(oversizedFile, "size", { value: 11 * 1024 * 1024 });

    fireEvent.change(document.getElementById("full-aadhaar-upload"), {
      target: { files: [oversizedFile] },
    });

    expect(
      screen.getByText(
        'File "large_aadhaar.png" exceeds the maximum allowed size of 10MB. Please choose a smaller file.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /proceed/i })).toBeDisabled();
  });

  it("calls onSkip when Skip for now is clicked", () => {
    const onSkip = jest.fn();
    renderModal({ onSkip });

    fireEvent.click(screen.getByText("Skip for now"));
    expect(onSkip).toHaveBeenCalled();
  });

  it("calls onClose from the close button without verifying", () => {
    const onClose = jest.fn();
    const onVerified = jest.fn();
    renderModal({ onClose, onVerified });

    fireEvent.click(screen.getByRole("button", { name: /close/i }));
    expect(onClose).toHaveBeenCalled();
    expect(onVerified).not.toHaveBeenCalled();
  });
});
