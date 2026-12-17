import React from "react";
import { Button } from "react-bootstrap";

import autoscaleIcon from "./autoscale.svg";

export default function NcWMSAutosetColorscaleControl({ onClick, disabled }) {
  return (
    <Button
      variant="light"
      size="sm"
      disabled={disabled}
      onClick={onClick}
      title="Autoscale map color scale to current view"
    >
      <img src={autoscaleIcon} width="20" height="20" alt="" /> Autoscale
    </Button>
  );
}
