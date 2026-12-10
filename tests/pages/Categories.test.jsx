import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Categories from "../../src/pages/Categories.jsx";
import { CategoriesService } from "../../src/services/categories.service.js";
import { ToastProvider } from "../../src/components/Toast.jsx";
import { ConfirmProvider } from "../../src/components/ConfirmDialog.jsx";

vi.mock("../../src/services/categories.service.js", () => ({
  CategoriesService: {
    getAll: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

function renderWithProviders(ui) {
  return render(<ToastProvider><ConfirmProvider>{ui}</ConfirmProvider></ToastProvider>);
}

beforeEach(() => { vi.clearAllMocks(); });

describe("Categories page", () => {
  it("loads and lists categories from the service, not a direct api call", async () => {
    CategoriesService.getAll.mockResolvedValue([{ id: "1", name: "Phones", createdAt: "2026-01-01" }]);
    renderWithProviders(<Categories />);
    expect(await screen.findByText("Phones")).toBeInTheDocument();
    expect(CategoriesService.getAll).toHaveBeenCalledTimes(1);
  });

  it("creates a category through the service when the form is submitted", async () => {
    CategoriesService.getAll.mockResolvedValue([]);
    CategoriesService.create.mockResolvedValue({ id: "2", name: "Accessories" });
    renderWithProviders(<Categories />);
    await waitFor(() => expect(CategoriesService.getAll).toHaveBeenCalled());

    fireEvent.click(screen.getByText("Add Category"));
    fireEvent.change(screen.getAllByRole("textbox").at(-1), { target: { value: "Accessories" } });
    fireEvent.click(screen.getByText("Save"));

    await waitFor(() => expect(CategoriesService.create).toHaveBeenCalledWith({ name: "Accessories" }));
  });
});
