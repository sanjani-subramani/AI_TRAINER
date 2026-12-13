import React from "react";
import { act, render, screen } from "@testing-library/react";
import { useDebounce } from "./useDebounce";

const DebounceProbe = ({ value, delay }) => {
  const debouncedValue = useDebounce(value, delay);
  return <span data-testid="debounced-value">{debouncedValue}</span>;
};

describe("useDebounce", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("updates the debounced value after the configured delay", () => {
    const { rerender } = render(<DebounceProbe value="first" delay={300} />);

    expect(screen.getByTestId("debounced-value")).toHaveTextContent("first");

    rerender(<DebounceProbe value="second" delay={300} />);
    expect(screen.getByTestId("debounced-value")).toHaveTextContent("first");

    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(screen.getByTestId("debounced-value")).toHaveTextContent("second");
  });

  it("cleans up pending timers on unmount (lifecycle cleanup)", () => {
    const clearTimeoutSpy = jest.spyOn(window, "clearTimeout");

    const { unmount } = render(<DebounceProbe value="value" delay={500} />);

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });
});
