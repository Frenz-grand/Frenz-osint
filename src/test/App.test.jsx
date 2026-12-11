import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App.jsx";

async function openModule(name) {
  const buttons = screen.getAllByRole("button", { name: new RegExp(name, "i") });
  await userEvent.click(buttons[0]);
}

describe("FRENZ GRAND OSINT module workflows", () => {
  it("UNYI rejects unsafe URL schemes and accepts HTTPS sources", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("UNYI");

    await user.type(screen.getByLabelText("Kaynak URL'si"), "javascript:alert(1)");
    await user.click(screen.getByRole("button", { name: /Kaynağı kaydet/i }));
    expect(screen.getByText(/Yalnızca HTTP veya HTTPS/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText("Kaynak URL'si"));
    await user.type(screen.getByLabelText("Kaynak URL'si"), "https://example.org");
    await user.type(screen.getByLabelText("Bulgu / not"), "Official public documentation");
    await user.click(screen.getByRole("button", { name: /Kaynağı kaydet/i }));

    expect(screen.getByText("example.org")).toBeInTheDocument();
    expect(screen.getByText("Official public documentation")).toBeInTheDocument();
  });

  it("UNYI records survive an app remount through localStorage", async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await openModule("UNYI");
    await user.type(screen.getByLabelText("Kaynak URL'si"), "https://example.org");
    await user.click(screen.getByRole("button", { name: /Kaynağı kaydet/i }));
    expect(screen.getByText("example.org")).toBeInTheDocument();

    first.unmount();
    render(<App />);
    await openModule("UNYI");
    expect(screen.getByText("example.org")).toBeInTheDocument();
  });

  it("Blindspot Finder reports six unchecked checks and then all complete", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("Blindspot Finder");

    expect(screen.getByText("6")).toBeInTheDocument();
    const checks = screen.getAllByRole("checkbox");
    expect(checks).toHaveLength(6);
    for (const check of checks) await user.click(check);
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.getByText("6/6")).toBeInTheDocument();
  });

  it("Auto Investigation creates a six-step plan for an entered subject", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("Auto Investigation");

    await user.type(screen.getByLabelText("Araştırma konusu"), "FRENZ SOFTWARE");
    await user.click(screen.getByRole("button", { name: /Plan oluştur/i }));
    expect(screen.getByText("FRENZ SOFTWARE")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    expect(screen.getByText(/otomatik gezinme veya veri toplama henüz etkin değil/i)).toBeInTheDocument();
  });

  it("Username Search requires authorization confirmation before enabling links", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("Username Search");

    await user.type(screen.getByLabelText("Kullanıcı adı"), "frenz_official");
    const githubAnchor = screen.getByText("GitHub").closest("a");
    expect(githubAnchor).not.toHaveAttribute("href");

    await user.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("link", { name: /GitHub/i })).toHaveAttribute(
      "href",
      "https://github.com/frenz_official"
    );
    expect(screen.getAllByRole("link")).toHaveLength(7);
  });

  it("FRENZ Core parses rows into category and status summaries", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("FRENZ Core");

    await user.type(
      screen.getByLabelText("Kayıtlar"),
      "Domain | İncelendi | Resmî site\nRapor | Bekliyor | Yıllık rapor"
    );
    expect(screen.getByText("Domain")).toBeInTheDocument();
    expect(screen.getByText("Rapor")).toBeInTheDocument();
    expect(screen.getByText("İncelendi")).toBeInTheDocument();
    expect(screen.getByText("Bekliyor")).toBeInTheDocument();
  });
});
