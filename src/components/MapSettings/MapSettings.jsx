import PropTypes from "prop-types";
import React from "react";
import _ from "lodash";

import DataSpecSelector from "../DataSpecSelector/DataSpecSelector";
import DataDisplayControls from "./DataDisplayControls.jsx";
import TimeLinkButton from "./TimeLinkButton.jsx";
import "./MapSettings.css";

const layerPropTypes = PropTypes.shape({
  times: PropTypes.object,
  timeIdx: PropTypes.string,
  palette: PropTypes.string,
  range: PropTypes.object,
  logscale: PropTypes.string,
  onChangeTime: PropTypes.func.isRequired,
  onChangePalette: PropTypes.func.isRequired,
  onChangeScale: PropTypes.func.isRequired,
});

// TODO: https://github.com/pacificclimate/climate-explorer-frontend/issues/118
export default class MapSettings extends React.Component {
  static propTypes = {
    id: PropTypes.string,
    show: PropTypes.bool,
    meta: PropTypes.array.isRequired,

    dataSpec: PropTypes.string, // current dataSpec (run + period) selection, encoded as JSON string
    onDataSpecChange: PropTypes.func.isRequired, // callback, arg is enocded JSON string

    raster: layerPropTypes.isRequired,

    hasComparand: PropTypes.bool,
    timesLinkable: PropTypes.bool,
    isoline: layerPropTypes,
  };

  constructor(props) {
    super(props);

    this.state = {
      linkTimes: this.props.timesLinkable,
    };
  }

  toggleLinkTimes = () => {
    const toggledlinkTimes = !this.state.linkTimes;
    if (toggledlinkTimes) {
      this.props.isoline.onChangeTime(this.props.raster.timeIdx);
    }
    this.setState({ linkTimes: toggledlinkTimes });
  };

  handleChangeVariableTime = (time) => {
    this.props.raster.onChangeTime(time);
    if (this.state.linkTimes) {
      this.props.isoline.onChangeTime(time);
    }
  };

  handleChangeComparandTime = (time) => {
    if (!this.state.linkTimes) {
      this.props.isoline.onChangeTime(time);
    }
  };

  render() {
    const { id, show, meta, dataSpec, onDataSpecChange, hasComparand } =
      this.props;
    if (!show) return null;
    const headingId = `${id}-heading`;

    return (
      <section
        id={id}
        className={`map-popout map-settings-panel${hasComparand ? " map-settings-compare" : ""}`}
        aria-labelledby={headingId}
      >
        <div className="map-settings-heading">
          <h2 id={headingId}>Map Settings</h2>
          {hasComparand && (
            <TimeLinkButton
              timesLinkable={this.props.timesLinkable}
              linkTimes={this.state.linkTimes}
              onClick={this.toggleLinkTimes}
            />
          )}
        </div>
        <DataSpecSelector
          meta={meta}
          value={dataSpec}
          onChange={onDataSpecChange}
        />
        <div className="map-settings-layers">
          <div>
            <h3>Raster</h3>
            <DataDisplayControls
              name="Raster"
              {..._.omit(this.props.raster, "onChangeTime")}
              onChangeTime={this.handleChangeVariableTime}
            />
          </div>
          {hasComparand && (
            <div>
              <h3>Isolines</h3>
              <DataDisplayControls
                name="Isoline"
                timeLinked={this.state.linkTimes}
                {..._.omit(this.props.isoline, "onChangeTime")}
                onChangeTime={this.handleChangeComparandTime}
              />
            </div>
          )}
        </div>
      </section>
    );
  }
}
