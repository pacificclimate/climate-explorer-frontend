import React, { act } from "react";
import L from "../../../core/leaflet";
import { render } from "../../../test_support/render";
import DataMap from "../../DataMap/DataMap";
import { defaultEEZUrl } from "../EEZLayer";

const boundary = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: [
          [-123, 49],
          [-124, 50],
        ],
      },
    },
  ],
};
const response = (data = boundary) => ({ ok: true, json: async () => data });
let dataMap;
const onSetArea = vi.fn();
const view = () => (
  <DataMap
    onSetArea={onSetArea}
    ref={(instance) => {
      dataMap = instance;
    }}
  />
);
const groups = () => {
  const layers = [];
  dataMap.map.eachLayer((layer) => {
    if (layer instanceof L.GeoJSON) layers.push(layer);
  });
  return layers;
};

afterEach(() => {
  window.env.REACT_APP_EEZ_GEOJSON_URL = "";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("renders attributed boundaries outside Geoman editing without refetching on updates", async () => {
  const fetch = vi.fn().mockResolvedValue(response());
  vi.stubGlobal("fetch", fetch);
  window.env.REACT_APP_EEZ_GEOJSON_URL = undefined;
  let container;
  await act(async () => {
    container = render(view());
  });
  const layer = groups()[0].getLayers()[0];
  expect(layer.getLatLngs()[0]).toMatchObject({ lat: 49, lng: -123 });
  expect(layer.options).toMatchObject({
    interactive: false,
    pmIgnore: true,
    fill: false,
  });
  expect(layer.pm).toBeUndefined();
  const { map } = dataMap;
  expect(Number(map.getPane("eez").style.zIndex)).toBeLessThan(
    Number(map.getPane("climate").style.zIndex),
  );
  expect(
    container.querySelector(".leaflet-control-attribution").textContent,
  ).toContain("World EEZ v12");
  act(() => {
    map.setZoom(2);
    render(view(), container);
  });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0][0]).toBe(defaultEEZUrl);
});

it("leaves the base map usable if the boundary request fails", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 404 }));
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  window.env.REACT_APP_EEZ_GEOJSON_URL = "/missing.geojson";
  let container;
  await act(async () => {
    container = render(view());
  });
  expect(groups()).toHaveLength(0);
  expect(container.querySelector(".leaflet-control-zoom")).not.toBeNull();
  expect(warn).toHaveBeenCalledWith(
    "Could not load Canadian EEZ boundaries:",
    expect.any(Error),
  );
});
