import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Stage } from "../src/components/Stage";

describe("Stage", () => {
  it("renders the Phase 1 camera controls", () => {
    const markup = renderToStaticMarkup(createElement(Stage));

    expect(markup).toContain("Air Magic camera stage");
    expect(markup).toContain("Your stage is ready");
    expect(markup).toContain("Start camera");
  });
});
