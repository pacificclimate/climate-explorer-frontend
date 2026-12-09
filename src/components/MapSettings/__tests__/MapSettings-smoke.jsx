import React from "react";
import { render } from "../../../test_support/render";
import MapSettings from "../MapSettings";
import { noop } from "lodash";
import { meta, times } from "../../../test_support/data";

describe("with one variable", () => {
  it("shows the controls only while the panel is open", () => {
    const container = document.createElement("div");
    const settings = (show) => (
      <MapSettings
        id="map-settings"
        show={show}
        meta={meta}
        dataSpec="r1i1p1 1961-1990"
        onDataSpecChange={noop}
        raster={{
          times,
          timeIdx: Object.keys(times)[0],
          palette: "seq-Blues",
          range: { min: -23 },
          logscale: "false",
          onChangeTime: noop,
          onChangePalette: noop,
          onChangeScale: noop,
        }}
        hasComparand={false}
        timesLinkable={false}
      />
    );
    render(settings(false), container);
    expect(container.querySelector("section")).toBeNull();
    render(settings(true), container);
    expect(container.querySelector("h2").textContent).toBe("Map Settings");
    expect(container.textContent).toContain("Raster");
  });
});
