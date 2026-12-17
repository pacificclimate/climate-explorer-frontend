import React, { useEffect, useState } from "react";
import { GeoJSON, Pane } from "react-leaflet";

export const defaultEEZUrl = "/tiles/eez/eez_boundaries_canada_v12.geojson";

const attribution =
  '&copy; <a href="https://www.marineregions.org/">Flanders Marine Institute</a> ' +
  '(2023), <a href="https://doi.org/10.14284/632">World EEZ v12</a> (CC BY 4.0)';

const boundaryStyle = {
  color: "rgba(134, 161, 177, 0.4)",
  weight: 3,
  lineJoin: "round",
  lineCap: "round",
  fill: false,
};

export default function EEZLayer({ url = defaultEEZUrl }) {
  const [boundary, setBoundary] = useState(null);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) setBoundary({ url, data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.warn("Could not load Canadian EEZ boundaries:", error);
        }
      });
    return () => controller.abort();
  }, [url]);

  if (!url || boundary?.url !== url) return null;
  return (
    <Pane name="eez" style={{ zIndex: 250, pointerEvents: "none" }}>
      <GeoJSON
        key={url}
        data={boundary.data}
        style={boundaryStyle}
        className="eez-boundary"
        attribution={attribution}
        interactive={false}
        pmIgnore={true}
      />
    </Pane>
  );
}
