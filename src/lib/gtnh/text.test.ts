import { describe, expect, it } from "vitest";
import { cleanNeiText } from "./text";

describe("cleanNeiText", () => {
  it("removes NEI formatting spans without dropping their text", () => {
    expect(cleanNeiText('<span class="fmt-2 fmt-l">Kuba&#39;s Green Tea</span>')).toBe("Kuba's Green Tea");
  });

  it("decodes numeric and named entities", () => {
    expect(cleanNeiText("&#178;&#179;⁸Pu &quot;Enderios&quot;")).toBe("²³⁸Pu \"Enderios\"");
  });

  it("normalizes line breaks and surrounding whitespace", () => {
    expect(cleanNeiText("  Molten<br>Steel  ")).toBe("Molten Steel");
  });

  it("does not recursively decode entities", () => {
    expect(cleanNeiText("&amp;lt;")).toBe("&lt;");
  });

  it("leaves unknown or invalid entities intact", () => {
    expect(cleanNeiText("&unknown; &#99999999;")).toBe("&unknown; &#99999999;");
  });
});
