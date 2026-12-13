import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "./Button";

describe("Button", () => {
  it("renders a button with its label", () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole("button", { name: /save/i })).toBeInTheDocument();
  });

  it("uses props and state correctly", async () => {
    const user = userEvent.setup();

    const StatefulButton = ({ initialCount = 0 }) => {
      const [count, setCount] = React.useState(initialCount);

      return (
        <Button
          onClick={() => setCount((currentCount) => currentCount + 1)}
          disabled={count >= 3}
        >
          Count: {count}
        </Button>
      );
    };

    render(<StatefulButton initialCount={2} />);

    const button = screen.getByRole("button", { name: /count: 2/i });
    expect(button).toBeEnabled();

    await user.click(button);

    expect(screen.getByRole("button", { name: /count: 3/i })).toBeDisabled();
  });

  it("handles click events", async () => {
    const user = userEvent.setup();
    const onClick = jest.fn();

    render(<Button onClick={onClick}>Submit</Button>);

    await user.click(screen.getByRole("button", { name: /submit/i }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
