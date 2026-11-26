import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DesignSystemPage from "./page";

describe("interactive design system", () => {
  it("renders the product's actual semantic tokens and components", () => {
    render(<DesignSystemPage />);
    expect(screen.getByRole("heading", { name: /Clarity is a system/ })).toBeInTheDocument();
    expect(screen.getByText("--teal")).toBeInTheDocument();
    expect(screen.getByText("Operations requiring attention")).toBeInTheDocument();
  });

  it("switches the selected status variant", async () => {
    const user = userEvent.setup();
    render(<DesignSystemPage />);
    const high = screen.getByText("Important recovery work").closest("button");
    expect(high).not.toBeNull();
    expect(high).toHaveAttribute("aria-pressed", "false");
    await user.click(high!);
    expect(high).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText('tone="high"')).toBeInTheDocument();
  });

  it("provides local feedback without invoking the action API", async () => {
    const user = userEvent.setup();
    render(<DesignSystemPage />);
    await user.type(screen.getByRole("textbox", { name: /Merchant name/ }), "Kajo Kitchen");
    await user.click(screen.getByRole("button", { name: /Confirm action/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Preview saved for Kajo Kitchen.");
  });
});
