import { describe, expect, it } from "vitest";
import { validateImageFile } from "@/lib/storage";

const file = (type: string, bytes: number) => new File([new Uint8Array(bytes)], "foto", { type });

describe("image upload rules", () => {
  it("accepts JPG, PNG, WEBP and GIF up to 5 MB", () => {
    expect(validateImageFile(file("image/jpeg", 10))).toBeNull();
    expect(validateImageFile(file("image/png", 5 * 1024 * 1024))).toBeNull();
    expect(validateImageFile(file("image/webp", 10))).toBeNull();
    expect(validateImageFile(file("image/gif", 10))).toBeNull();
  });

  it("refuses other formats", () => {
    expect(validateImageFile(file("image/svg+xml", 10))).toMatch(/Formato inválido/);
    expect(validateImageFile(file("application/pdf", 10))).toMatch(/Formato inválido/);
  });

  it("refuses images over 5 MB", () => {
    expect(validateImageFile(file("image/png", 5 * 1024 * 1024 + 1))).toMatch(/5 MB/);
  });
});
