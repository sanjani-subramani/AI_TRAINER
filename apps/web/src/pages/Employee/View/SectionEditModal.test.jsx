import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { SectionEditModal } from "./SectionEditModal";

const sampleAddressFields = [
  { key: "doorNo", label: "Door No.", required: true },
  { key: "address", label: "Address", required: true },
  { key: "landmark", label: "Landmark", required: true },
  { key: "city", label: "City", required: true },
  { key: "pincode", label: "Pin code", numeric: true, required: true },
  { key: "district", label: "District", required: true },
  { key: "state", label: "State", required: true },
  { key: "country", label: "Country", required: true },
];

describe("SectionEditModal Address Validation", () => {
  it("does not render visual asterisk (*) on input labels", () => {
    render(
      <SectionEditModal
        open={true}
        title="Add Temporary address"
        fields={sampleAddressFields}
        initialValues={{}}
        onClose={jest.fn()}
        onSave={jest.fn()}
      />
    );

    sampleAddressFields.forEach((field) => {
      const elements = screen.getAllByText(field.label);
      expect(elements.length).toBeGreaterThan(0);
      elements.forEach((el) => {
        expect(el.textContent).not.toContain("*");
      });
    });
  });

  it("validates all required fields on Save when empty and prevents onSave", async () => {
    const handleSave = jest.fn();
    render(
      <SectionEditModal
        open={true}
        title="Add Temporary address"
        fields={sampleAddressFields}
        initialValues={{}}
        onClose={jest.fn()}
        onSave={handleSave}
      />
    );

    const saveButton = screen.getByRole("button", { name: /save/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText("Door No. is required")).toBeInTheDocument();
      expect(screen.getByText("Address is required")).toBeInTheDocument();
      expect(screen.getByText("Landmark is required")).toBeInTheDocument();
      expect(screen.getByText("City is required")).toBeInTheDocument();
      expect(screen.getByText("Pin code is required")).toBeInTheDocument();
      expect(screen.getByText("District is required")).toBeInTheDocument();
      expect(screen.getByText("State is required")).toBeInTheDocument();
      expect(screen.getByText("Country is required")).toBeInTheDocument();
    });

    expect(handleSave).not.toHaveBeenCalled();
  });

  it("shows pin code 6 digits error when pincode is less than 6 digits", async () => {
    const handleSave = jest.fn();
    render(
      <SectionEditModal
        open={true}
        title="Add Temporary address"
        fields={sampleAddressFields}
        initialValues={{
          doorNo: "12",
          address: "Main St",
          landmark: "Near Park",
          city: "Chennai",
          pincode: "6000",
          district: "Chennai",
          state: "Tamil Nadu",
          country: "India",
        }}
        onClose={jest.fn()}
        onSave={handleSave}
      />
    );

    const saveButton = screen.getByRole("button", { name: /save/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText("Pin code must be 6 digits")).toBeInTheDocument();
    });

    expect(handleSave).not.toHaveBeenCalled();
  });

  it("clears the error when user types into the field", async () => {
    render(
      <SectionEditModal
        open={true}
        title="Add Temporary address"
        fields={sampleAddressFields}
        initialValues={{}}
        onClose={jest.fn()}
        onSave={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(() => {
      expect(screen.getByText("Door No. is required")).toBeInTheDocument();
    });

    const doorNoInput = screen.getByLabelText("Door No.");
    fireEvent.change(doorNoInput, { target: { value: "101" } });

    await waitFor(() => {
      expect(screen.queryByText("Door No. is required")).not.toBeInTheDocument();
    });
  });

  it("successfully calls onSave when all required fields are valid", async () => {
    const handleSave = jest.fn().mockResolvedValueOnce();
    const handleClose = jest.fn();

    render(
      <SectionEditModal
        open={true}
        title="Add Temporary address"
        fields={sampleAddressFields}
        initialValues={{
          doorNo: "12",
          address: "Main St",
          landmark: "Near Park",
          city: "Chennai",
          pincode: "600001",
          district: "Chennai",
          state: "Tamil Nadu",
          country: "India",
        }}
        onClose={handleClose}
        onSave={handleSave}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    await waitFor(() => {
      expect(handleSave).toHaveBeenCalledWith({
        doorNo: "12",
        address: "Main St",
        landmark: "Near Park",
        city: "Chennai",
        pincode: "600001",
        district: "Chennai",
        state: "Tamil Nadu",
        country: "India",
      });
      expect(handleClose).toHaveBeenCalled();
    });
  });
});

describe("SectionEditModal personal information fields", () => {
  const fields = [
    {
      key: "gender",
      label: "Gender",
      type: "select",
      options: [
        { value: "Male", label: "Male" },
        { value: "Female", label: "Female" },
      ],
    },
    { key: "aadhaarNumber", label: "Aadhaar number", numeric: true, exactLength: 12 },
  ];

  it("preselects a select option when the stored value differs only in case", () => {
    render(
      <SectionEditModal
        open={true}
        title="Edit personal information"
        fields={fields}
        initialValues={{ gender: "MALE", aadhaarNumber: "219783883882" }}
        onClose={jest.fn()}
        onSave={jest.fn()}
      />
    );

    expect(screen.getByRole("combobox")).toHaveTextContent("Male");
    expect(screen.getByLabelText("Aadhaar number")).toHaveValue("219783883882");
  });

  it("requires Aadhaar number to be 12 digits", async () => {
    const handleSave = jest.fn();
    render(
      <SectionEditModal
        open={true}
        title="Edit personal information"
        fields={fields}
        initialValues={{ gender: "Male", aadhaarNumber: "21978" }}
        onClose={jest.fn()}
        onSave={handleSave}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /save/i }));

    expect(await screen.findByText("Aadhaar number must be 12 digits")).toBeInTheDocument();
    expect(handleSave).not.toHaveBeenCalled();
  });
});
