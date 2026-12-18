import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NumberBoard } from "../components/NumberBoard";

describe("NumberBoard", () => {
  it("renders all 90 numbers and highlights called count", () => {
    render(
      <NumberBoard
        calledNumbers={[
          { number: 5, sequenceNumber: 1, calledAt: "2026-01-01T00:00:00Z" },
          { number: 88, sequenceNumber: 2, calledAt: "2026-01-01T00:00:05Z" },
        ]}
        latestNumber={88}
      />
    );

    expect(screen.getByText("2 / 90")).toBeInTheDocument();
    expect(screen.getByTestId("board-num-1")).toBeInTheDocument();
    expect(screen.getByTestId("board-num-90")).toBeInTheDocument();
    expect(screen.getByTestId("board-num-88").className).toContain("from-amber-400");
  });
});
