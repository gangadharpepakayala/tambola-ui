import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TambolaTicket } from "../components/TambolaTicket";
import type { TambolaTicketDTO } from "../types/game";

const mockTicket: TambolaTicketDTO = {
  id: "tkt_1",
  roomId: "rm_1",
  playerId: "ply_1",
  ticketNumber: 1,
  grid: [
    [1, null, 22, null, 41, null, 63, null, 81],
    [null, 12, null, 34, null, 55, 67, 74, null],
    [7, 19, null, 38, 49, null, null, null, 90],
  ],
  markedNumbers: [1],
  createdAt: new Date().toISOString(),
};

describe("TambolaTicket", () => {
  it("renders 15 numbers and allows toggling only called numbers", () => {
    const onToggle = vi.fn();
    render(
      <TambolaTicket
        ticket={mockTicket}
        calledNumbers={new Set([1, 22])}
        latestNumber={22}
        onToggleNumber={onToggle}
      />
    );

    expect(screen.getByText("Ticket #1")).toBeInTheDocument();
    expect(screen.getByText("1 / 15 marked")).toBeInTheDocument();

    // Uncalled number 41 should be disabled
    const btn41 = screen.getByRole("button", { name: "Ticket 1 number 41" });
    expect(btn41).toBeDisabled();

    // Already marked number 1 should be disabled (cannot unmark)
    const btn1 = screen.getByRole("button", { name: "Ticket 1 number 1" });
    expect(btn1).toBeDisabled();

    // Called unmarked number 22 should be enabled and trigger callback
    const btn22 = screen.getByRole("button", { name: "Ticket 1 number 22" });
    expect(btn22).not.toBeDisabled();
    fireEvent.click(btn22);
    expect(onToggle).toHaveBeenCalledWith("tkt_1", 22, true);
  });
});
