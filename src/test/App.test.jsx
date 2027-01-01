import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App.jsx";

async function openModule(name) {
  const buttons = screen.getAllByRole("button", { name: new RegExp(name, "i") });
  await userEvent.click(buttons[0]);
}
async function returnToOverview() {
  const buttons = screen.getAllByRole("button", { name: /Genel bakış/i });
  await userEvent.click(buttons[0]);
}

describe("FRENZ GRAND OSINT unified module workflows", () => {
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

  it("shared UNYI records survive an app remount", async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await openModule("UNYI");
    await user.type(screen.getByLabelText("Kaynak URL'si"), "https://example.org");
    await user.click(screen.getByRole("button", { name: /Kaynağı kaydet/i }));
    first.unmount();
    render(<App />);
    await openModule("FRENZ Core");
    expect(screen.getByText("example.org")).toBeInTheDocument();
  });

  it("Blindspot Finder saves gap reports to the shared workspace", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("Blindspot Finder");
    expect(screen.getByText("6")).toBeInTheDocument();
    const checks = screen.getAllByRole("checkbox");
    expect(checks).toHaveLength(6);
    for (const check of checks) await user.click(check);
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.getByText("6/6")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Araştırma özeti"), "Authorized project review");
    await user.click(screen.getByRole("button", { name: /Boşluk raporunu kaydet/i }));
    await returnToOverview();
    await openModule("FRENZ Core");
    expect(screen.getByText("Araştırma boşluğu değerlendirmesi")).toBeInTheDocument();
  });

  it("Auto Investigation creates a tracked seven-step plan", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("Auto Investigation");
    await user.type(screen.getByLabelText("Araştırma konusu"), "FRENZ SOFTWARE");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Plan oluştur/i }));
    expect(screen.getByText("FRENZ SOFTWARE")).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(8);
    expect(screen.getByText(/Wikipedia, Crossref, OpenAlex, Hacker News, Stack Exchange, GDELT News ve arXiv/i)).toBeInTheDocument();
  });

  it("Username Search requires authorization before enabling candidate links", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("Username Search");
    await user.type(screen.getByLabelText("Kullanıcı adı"), "frenz_official");
    const githubAnchor = screen.getByText("GitHub").closest("a");
    expect(githubAnchor).not.toHaveAttribute("href");
    await user.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("link", { name: /GitHub/i })).toHaveAttribute("href", "https://github.com/frenz_official");
    expect(screen.getAllByRole("link")).toHaveLength(7);
  });

  it("Username Search adds an authorized manual-check record to FRENZ Core", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("Username Search");
    await user.type(screen.getByLabelText("Kullanıcı adı"), "frenz_brand");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Kontrol kaydını ortak alana ekle/i }));
    await returnToOverview();
    await openModule("FRENZ Core");
    expect(screen.getByText("frenz_brand")).toBeInTheDocument();
  });

  it("FRENZ Core filters and exports unified module records", async () => {
    const user = userEvent.setup();
    render(<App />);
    await openModule("UNYI");
    await user.type(screen.getByLabelText("Kaynak URL'si"), "https://docs.example.org");
    await user.click(screen.getByRole("button", { name: /Kaynağı kaydet/i }));
    await returnToOverview();
    await openModule("FRENZ Core");
    expect(screen.getByText("docs.example.org")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /JSON dışa aktar/i })).toBeEnabled();
    await user.selectOptions(screen.getByLabelText("Modüle göre filtrele"), "Blindspot Finder");
    expect(screen.getByText(/Bu filtrede kayıt yok/i)).toBeInTheDocument();
  });
});
