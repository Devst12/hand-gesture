import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Stage } from "../src/components/Stage";

describe("Stage", () => {
  it("renders the camera start screen with tools collapsed", () => {
    const markup = renderToStaticMarkup(createElement(Stage));

    expect(markup).toContain("Air Magic camera stage");
    expect(markup).toContain("Your stage is ready");
    expect(markup).toContain("Start camera");
    expect(markup).toContain("Performance and tracking");
    expect(markup).toContain("Run 4-mode benchmark");
    expect(markup).toContain('<details class="stage-tools-menu">');
    expect(markup).not.toContain('<details class="stage-tools-menu" open');
    expect(markup).toMatch(/<input type="checkbox"\/>Enable face and eye tracking/);
  });
});
