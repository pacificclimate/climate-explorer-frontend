import { saveAs } from "../download";

it("starts a named download and releases the temporary URL afterward", () => {
  vi.useFakeTimers();
  const createObjectURL = vi.fn(() => "blob:test-download");
  const revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(function () {
      expect(this.download).toBe("selection.geojson");
      expect(this.href).toBe("blob:test-download");
      expect(this.isConnected).toBe(true);
    });
  try {
    const blob = new Blob(['{"type":"Feature"}']);
    saveAs(blob, "selection.geojson");
    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector("a[download]")).toBeNull();
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:test-download");
  } finally {
    click.mockRestore();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
