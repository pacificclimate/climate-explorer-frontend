import Icon from "../Icon/Icon";
import React from "react";
import { Button } from "react-bootstrap";

export default function GeoloaderButton(props) {
  return (
    <Button
      className="map-tool-button"
      variant="light"
      onClick={props.open}
      title={props.title}
      aria-label={props.title}
    >
      <Icon glyph="open-file" />
    </Button>
  );
}
