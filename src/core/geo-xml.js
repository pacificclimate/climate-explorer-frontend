function features(value) {
  if (value.type === "FeatureCollection") return value.features;
  return value.type === "Feature"
    ? [value]
    : [{ type: "Feature", properties: {}, geometry: value }];
}

function xmlDocument(namespace, name) {
  const doc = document.implementation.createDocument(namespace, name);
  const root = doc.documentElement;
  function add(parent, tag, text, attributes = {}) {
    const node = doc.createElementNS(namespace, tag);
    if (text != null) node.textContent = String(text);
    for (const [key, value] of Object.entries(attributes)) {
      node.setAttribute(key, String(value));
    }
    parent.appendChild(node);
    return node;
  }
  return {
    root,
    add,
    serialize: () =>
      '<?xml version="1.0" encoding="UTF-8"?>' +
      new XMLSerializer().serializeToString(doc),
  };
}

export function toKML(value) {
  const { root, add, serialize } = xmlDocument(
    "http://www.opengis.net/kml/2.2",
    "kml",
  );
  const container = add(root, "Document");
  function geometry(parent, shape) {
    if (!shape) return;
    const { type, coordinates } = shape;
    const node = add(
      parent,
      type.startsWith("Multi") || type === "GeometryCollection"
        ? "MultiGeometry"
        : type,
    );
    if (type === "Point" || type === "LineString") {
      const points = type === "Point" ? [coordinates] : coordinates;
      add(
        node,
        "coordinates",
        points.map((point) => point.join(",")).join(" "),
      );
    } else if (type === "Polygon") {
      coordinates.forEach((ring, index) => {
        const boundary = add(
          node,
          index ? "innerBoundaryIs" : "outerBoundaryIs",
        );
        add(
          add(boundary, "LinearRing"),
          "coordinates",
          ring.map((point) => point.join(",")).join(" "),
        );
      });
    } else if (type === "GeometryCollection") {
      shape.geometries.forEach((child) => geometry(node, child));
    } else {
      coordinates.forEach((child) =>
        geometry(node, { type: type.slice(5), coordinates: child }),
      );
    }
  }
  for (const feature of features(value)) {
    if (!feature.geometry) continue;
    const placemark = add(container, "Placemark");
    const properties = feature.properties || {};
    for (const key of ["name", "description"]) {
      if (properties[key] != null) add(placemark, key, properties[key]);
    }
    if (properties.timestamp != null) {
      add(add(placemark, "TimeStamp"), "when", properties.timestamp);
    }
    const extras = Object.entries(properties).filter(
      ([key]) => !["name", "description"].includes(key),
    );
    if (extras.length) {
      const data = add(placemark, "ExtendedData");
      for (const [key, value] of extras) {
        add(
          add(data, "Data", null, { name: key }),
          "value",
          typeof value === "object" ? JSON.stringify(value) : value,
        );
      }
    }
    geometry(placemark, feature.geometry);
  }
  return serialize();
}

export function toGPX(value) {
  const { root, add, serialize } = xmlDocument(
    "http://www.topografix.com/GPX/1/1",
    "gpx",
  );
  root.setAttribute("version", "1.1");
  root.setAttribute("creator", "PCIC Climate Explorer");
  function point(parent, tag, coordinates) {
    const node = add(parent, tag, null, {
      lat: coordinates[1],
      lon: coordinates[0],
    });
    if (coordinates[2] != null) add(node, "ele", coordinates[2]);
    return node;
  }
  function describe(node, properties) {
    const props = properties.tags || properties;
    add(node, "name", props.name || props.ref || props.id || "");
    add(
      node,
      "desc",
      Object.entries(props)
        .filter(([, value]) => typeof value !== "object")
        .map(([key, value]) => `${key}=${value}`)
        .join("\n"),
    );
  }
  function geometry(shape, properties) {
    if (!shape) return;
    const { type, coordinates } = shape;
    if (type === "GeometryCollection") {
      shape.geometries.forEach((child) => geometry(child, properties));
    } else if (type === "Point" || type === "MultiPoint") {
      for (const coordinate of type === "Point" ? [coordinates] : coordinates) {
        describe(point(root, "wpt", coordinate), properties);
      }
    } else {
      const segments =
        type === "LineString"
          ? [coordinates]
          : type === "MultiPolygon"
            ? coordinates.flat()
            : coordinates;
      const track = add(root, "trk");
      describe(track, properties);
      for (const segment of segments) {
        const node = add(track, "trkseg");
        for (const coordinate of segment) point(node, "trkpt", coordinate);
      }
    }
  }
  for (const feature of features(value))
    geometry(feature.geometry, feature.properties || {});
  // GPX places waypoints before tracks, including mixed geometry collections.
  for (const node of [...root.children].filter(
    (node) => node.localName === "wpt",
  )) {
    root.insertBefore(node, root.querySelector("trk"));
  }
  return serialize();
}
