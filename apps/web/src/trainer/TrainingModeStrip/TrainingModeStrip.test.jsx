import { render, screen } from "@testing-library/react";
import { TrainingModeStrip } from "./TrainingModeStrip";

describe("TrainingModeStrip", () => {
  it("shows the training-mode warning", () => {
    render(<TrainingModeStrip />);
    expect(screen.getByText("TRAINING MODE — practice data, not the real CRM")).toBeInTheDocument();
  });
});
