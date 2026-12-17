import geo, { createZippedShapefile } from "../geo";
import shp from "shpjs";

const point = {
  type: "Feature",
  properties: { name: "Point <A> & B" },
  geometry: { type: "Point", coordinates: [-123, 49] },
};

it("round trips a zipped shapefile with its geometry and properties", async () => {
  const archive = await createZippedShapefile({
    type: "FeatureCollection",
    features: [point],
  });
  const result = await shp(archive.buffer);
  expect(result.features[0].properties).toEqual(point.properties);
  expect(result.features[0].geometry.type).toBe("Point");
  result.features[0].geometry.coordinates.forEach((value, index) =>
    expect(value).toBeCloseTo(point.geometry.coordinates[index], 10),
  );
});

it("exports KML geometry and escapes feature text", () => {
  geo.geojson(point);
  const document = new DOMParser().parseFromString(geo.toKML(), "text/xml");
  expect(document.querySelector("parsererror")).toBeNull();
  expect(document.querySelector("Placemark > name").textContent).toBe(
    point.properties.name,
  );
  expect(document.querySelector("Point > coordinates").textContent).toBe(
    "-123,49",
  );
});

it("exports GPX point geometry", () => {
  geo.geojson(point);
  const document = new DOMParser().parseFromString(geo.toGPX(), "text/xml");
  expect(document.querySelector("parsererror")).toBeNull();
  expect(document.querySelector("wpt").getAttribute("lon")).toBe("-123");
  expect(document.querySelector("wpt").getAttribute("lat")).toBe("49");
  expect(document.querySelector("wpt > name").textContent).toBe(
    point.properties.name,
  );
});

it("exports polygon rings as KML boundaries", () => {
  const polygon = {
    type: "Feature",
    properties: {},
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [-124, 48],
          [-123, 48],
          [-123, 49],
          [-124, 48],
        ],
      ],
    },
  };
  geo.geojson(polygon);
  const document = new DOMParser().parseFromString(geo.toKML(), "text/xml");
  expect(document.querySelector("parsererror")).toBeNull();
  expect(
    document.querySelector("outerBoundaryIs coordinates").textContent,
  ).toBe(
    polygon.geometry.coordinates[0].map((point) => point.join(",")).join(" "),
  );
  const gpx = new DOMParser().parseFromString(geo.toGPX(), "text/xml");
  expect(gpx.querySelector("parsererror")).toBeNull();
  expect(gpx.querySelectorAll("trkseg trkpt")).toHaveLength(4);
  expect(gpx.querySelector("trkpt").getAttribute("lon")).toBe("-124");
  expect(gpx.querySelector("trkpt").getAttribute("lat")).toBe("48");
});
