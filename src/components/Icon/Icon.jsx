import React, { forwardRef } from "react";
import {
  BsInfoCircleFill,
  BsGearFill,
  BsLayersFill,
  BsUpload,
  BsDownload,
  BsArrowLeftRight,
  BsEyeFill,
  BsEyeSlashFill,
  BsCircleHalf,
} from "react-icons/bs";

const glyphs = {
  "info-sign": BsInfoCircleFill,
  settings: BsGearFill,
  layers: BsLayersFill,
  "open-file": BsUpload,
  "save-file": BsDownload,
  transfer: BsArrowLeftRight,
  "eye-open": BsEyeFill,
  "eye-close": BsEyeSlashFill,
  adjust: BsCircleHalf,
};

const Icon = forwardRef(function Icon(
  { glyph, className = "", ...props },
  ref,
) {
  const Glyph = glyphs[glyph];
  return (
    <span ref={ref} className={`pcic-icon ${className}`} {...props}>
      {Glyph && <Glyph aria-hidden="true" />}
    </span>
  );
});
export default Icon;
