import { describe, expect, it } from "vitest";
import { product, variant } from "@/test/fixtures";
import {
  defaultVariant,
  numericId,
  optionValueStates,
  resolveVariant,
  selectedOptionsToSearch,
  selectionToSearch,
} from "./variants";

const table = product({ handle: "teak-wood-dining-table" });
const walnutTable = product({
  handle: "walnut-dining-table-with-sculpted-base",
  title: "Walnut Dining Table with Sculpted Base",
});
const params = (qs: string) => new URLSearchParams(qs);

const twoOptions = product({
  handle: "sofa",
  options: [
    { name: "Fabric", values: ["Linen", "Boucle"] },
    { name: "Size", values: ["Two seat", "Three seat"] },
  ],
  variants: [
    variant("s1", { Fabric: "Linen", Size: "Two seat" }),
    variant("s2", { Fabric: "Linen", Size: "Three seat" }, 100, false),
    variant("s3", { Fabric: "Boucle", Size: "Two seat" }),
  ],
});

describe("resolveVariant", () => {
  it("falls back to the first available variant", () => {
    expect(resolveVariant(table, params(""))?.title).toBe("White Oak");
    // ...unless the title names a finish: "Walnut Dining Table" opens on Walnut.
    expect(resolveVariant(walnutTable, params(""))?.title).toBe("Walnut");
    expect(resolveVariant(walnutTable, params("wood-finish=white-oak"))?.title).toBe("White Oak");
    expect(defaultVariant(twoOptions)?.id).toContain("s1");
  });

  it("reads option slugs from the URL", () => {
    expect(resolveVariant(table, params("wood-finish=walnut"))?.title).toBe("Walnut");
    expect(resolveVariant(table, params("wood-finish=Ebonized%20Ash"))?.title).toBe("Ebonized Ash");
  });

  it("accepts Shopify-style ?variant= ids, numeric or gid", () => {
    expect(resolveVariant(table, params("variant=teak-wood-dining-table-2"))?.title).toBe("Walnut");
    expect(
      resolveVariant(
        table,
        params(`variant=${encodeURIComponent("gid://shopify/ProductVariant/teak-wood-dining-table-3")}`),
      )?.title,
    ).toBe("Ebonized Ash");
  });

  it("ignores unknown values and impossible combinations", () => {
    expect(resolveVariant(table, params("wood-finish=teak"))?.title).toBe("White Oak");
    // Boucle + Three seat doesn't exist: keep the default.
    expect(resolveVariant(twoOptions, params("fabric=boucle&size=three-seat"))?.id).toContain("s1");
    // A partial selection keeps the default for the other option.
    expect(resolveVariant(twoOptions, params("fabric=boucle"))?.id).toContain("s3");
  });
});

describe("URL building", () => {
  it("writes one slug per multi-value option", () => {
    const walnut = table.variants[1]!;
    expect(selectionToSearch(table, walnut.selectedOptions)).toBe("?wood-finish=walnut");
    const single = product({ handle: "x", options: [{ name: "Title", values: ["Default Title"] }] });
    expect(selectionToSearch(single, [{ name: "Title", value: "Default Title" }])).toBe("");
  });

  it("builds cart line links and skips Default Title", () => {
    expect(selectedOptionsToSearch([{ name: "Leg Finish", value: "Brushed Brass" }])).toBe("?leg-finish=brushed-brass");
    expect(selectedOptionsToSearch([{ name: "Title", value: "Default Title" }])).toBe("");
  });

  it("extracts numeric ids", () => {
    expect(numericId("gid://shopify/ProductVariant/24641")).toBe("24641");
  });
});

describe("optionValueStates", () => {
  it("marks values that exist and are buyable from the current selection", () => {
    const states = optionValueStates(twoOptions, { Fabric: "Linen", Size: "Two seat" }, "Size");
    expect(states).toEqual([
      { value: "Two seat", exists: true, available: true },
      { value: "Three seat", exists: true, available: false },
    ]);
    const boucle = optionValueStates(twoOptions, { Fabric: "Boucle", Size: "Two seat" }, "Size");
    expect(boucle[1]).toEqual({ value: "Three seat", exists: false, available: false });
  });
});

describe("defaultVariant names", () => {
  const variant = (id: string, value: string) => ({
    id,
    title: value,
    availableForSale: true,
    sku: null,
    price: { amount: 100, currencyCode: "USD" },
    compareAtPrice: null,
    selectedOptions: [{ name: "Wood Finish", value }],
  });
  const variants = [variant("1", "White Oak"), variant("2", "Walnut"), variant("3", "Ebonized Ash")];

  it("opens on the finish the title names", () => {
    expect(defaultVariant({ title: "Walnut Dining Table with Sculpted Base", variants })?.id).toBe("2");
  });

  it("falls back to the first variant in stock when the title names none", () => {
    expect(defaultVariant({ title: "Teak Wood Dining Table", variants })?.id).toBe("1");
  });
});
