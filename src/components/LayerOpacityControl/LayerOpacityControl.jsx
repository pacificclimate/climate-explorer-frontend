import Icon from "../Icon/Icon";
import React, { cloneElement, createRef, PureComponent } from "react";
import PropTypes from "prop-types";
import { Button } from "react-bootstrap";

import _ from "lodash";

import InputRange from "react-input-range";

import StaticControl from "../StaticControl/StaticControl.jsx";

import "./LayerOpacityControl.css";

function LayerVisibilityButton({ visible, label, onClick, text }) {
  return (
    <Button
      className={text ? undefined : "layer-visibility-toggle"}
      variant="light"
      size="sm"
      aria-label={`${visible ? "Hide" : "Show"} ${label}`}
      onClick={onClick}
    >
      <Icon glyph={visible ? "eye-close" : "eye-open"} /> {text}
    </Button>
  );
}

export default class LayerOpacityControl extends PureComponent {
  static propTypes = {
    layerOpacity: PropTypes.object.isRequired,
    onChange: PropTypes.func.isRequired,
    mapSettings: PropTypes.element,
    autoscale: PropTypes.node,
  };

  constructor(props) {
    super(props);
    this.state = {
      activePanel: null,
      layerState: _.mapValues(props.layerOpacity, () => ({
        visible: true,
        prevOpacity: 0,
      })),
      allLayersVisible: true,
    };
  }

  layerButton = createRef();

  mapButton = createRef();

  toolbar = createRef();

  controlId = _.uniqueId("layer-opacity-");

  componentDidUpdate(_prevProps, prevState) {
    const open = Boolean(this.state.activePanel);
    if (open === Boolean(prevState.activePanel)) return;

    if (open) {
      // Leaflet controls can stop clicks from bubbling to the document.
      document.addEventListener("click", this.handleOutsideClick, true);
    } else {
      document.removeEventListener("click", this.handleOutsideClick, true);
    }
  }

  componentWillUnmount() {
    document.removeEventListener("click", this.handleOutsideClick, true);
  }

  togglePanel = (panel) =>
    this.setState(({ activePanel }) => ({
      activePanel: activePanel === panel ? null : panel,
    }));

  handleOutsideClick = (event) => {
    if (!this.toolbar.current.contains(event.target)) {
      this.setState({ activePanel: null });
    }
  };

  handleKeyDown = (event) => {
    const { activePanel } = this.state;
    if (event.key === "Escape" && activePanel) {
      event.stopPropagation();
      this.setState({ activePanel: null });
      const button =
        activePanel === "layers" ? this.layerButton : this.mapButton;
      button.current.focus();
    }
  };

  changeLayerVisibility = (layerType, visible) => {
    // Change specified layer's visibility.
    //
    // If `visible` has a Boolean value, change visibility accordingly.
    // Otherwise, toggle visibility.
    //
    // If no visibility change, do nothing.
    // If hiding layer, save its current opacity, then set its opacity to 0.
    // If showing layer, restore its saved opacity.
    //
    // Update the all-layers toggling state if we go to all hidden
    // or all visible.

    const nextVisible = _.isBoolean(visible)
      ? visible
      : !this.state.layerState[layerType].visible;
    const change = nextVisible !== this.state.layerState[layerType].visible;

    if (!change) {
      return;
    }

    const currentOpacity = this.props.layerOpacity[layerType];

    // Update layer opacity according to next visibility.
    this.props.onChange(
      layerType,
      nextVisible ? this.state.layerState[layerType].prevOpacity : 0,
    );

    // Update layer's visibility state: Set visibility flag to next visibility,
    // store current opacity for restoration later.

    this.setState((prevState) => {
      const layerState = {
        ...prevState.layerState,
        [layerType]: {
          visible: nextVisible,
          prevOpacity: currentOpacity,
        },
      };

      // If we're now showing all layers, change all-layers toggling accordingly
      if (_.every(layerState, "visible")) {
        return { layerState, allLayersVisible: true };
      }

      // If we're now hiding all layers, change all-layers toggling accordingly
      if (!_.some(layerState, "visible")) {
        return { layerState, allLayersVisible: false };
      }

      // Otherwise don't mess with the all-layers toggling state
      return { layerState };
    });
  };

  toggleAllLayersVisiblility = () => {
    const nextVisible = !this.state.allLayersVisible;
    for (const layerType in this.props.layerOpacity) {
      this.changeLayerVisibility(layerType, nextVisible);
    }
    this.setState({
      allLayersVisible: nextVisible,
    });
  };

  render() {
    // Leaflet stacks the isoline legend above the raster legend.
    const layers = _.sortBy(
      Object.entries(this.props.layerOpacity),
      ([layerType]) => layerType !== "isoline",
    );
    const hasMultipleLayers = layers.length > 1;
    const layersOpen = this.state.activePanel === "layers";
    const mapOpen = this.state.activePanel === "map";
    const layersPanelId = `${this.controlId}-layers-panel`;
    const mapPanelId = `${this.controlId}-map-panel`;
    const layerVisibilityControls = layers.map(([layerType, opacity]) => {
      const visible = this.state.layerState[layerType].visible;
      const labelId = `${this.controlId}-${layerType}`;
      const opacityId = `${labelId}-opacity`;
      return (
        <div key={layerType} className="layer-controls">
          <div className="layer-row">
            <span className="layer-name" id={labelId}>
              {layerType}
            </span>
            <LayerVisibilityButton
              visible={visible}
              label={`${layerType} layer`}
              onClick={() => this.changeLayerVisibility(layerType)}
            />
          </div>
          {visible && (
            <div className="opacity">
              <span className="visually-hidden" id={opacityId}>
                opacity
              </span>
              <InputRange
                // step=0.0499 ensures can go up to 100%
                // presumed rounding error means 0.05 won't work
                minValue={0}
                maxValue={1}
                step={0.0499}
                ariaLabelledby={`${labelId} ${opacityId}`}
                value={opacity}
                onChange={this.props.onChange.bind(this, layerType)}
              />
            </div>
          )}
        </div>
      );
    });

    return (
      <StaticControl
        position="topright"
        style={{ background: "transparent", border: 0 }}
      >
        <div
          className="LayerOpacityControl"
          ref={this.toolbar}
          onKeyDown={this.handleKeyDown}
        >
          <Button
            className="map-tool-button"
            ref={this.layerButton}
            variant="light"
            title="Layer settings"
            aria-label="Layer settings"
            aria-expanded={layersOpen}
            aria-controls={layersOpen ? layersPanelId : undefined}
            onClick={() => this.togglePanel("layers")}
          >
            <Icon glyph="layers" />
          </Button>
          {layersOpen && (
            <div
              className="layer-controls-container map-popout"
              id={layersPanelId}
            >
              <div className="layer-controls-heading">
                <span>Layer settings</span>
                {!hasMultipleLayers && this.props.autoscale}
              </div>
              {hasMultipleLayers && (
                <div className="layer-actions">
                  <LayerVisibilityButton
                    visible={this.state.allLayersVisible}
                    label="all climate layers"
                    onClick={this.toggleAllLayersVisiblility}
                    text={this.state.allLayersVisible ? "Hide all" : "Show all"}
                  />
                  {this.props.autoscale}
                </div>
              )}
              {layerVisibilityControls}
            </div>
          )}
          {this.props.mapSettings && (
            <>
              <Button
                className="map-tool-button"
                ref={this.mapButton}
                variant="light"
                title="Map Settings"
                aria-label="Map Settings"
                aria-expanded={mapOpen}
                aria-controls={mapOpen ? mapPanelId : undefined}
                onClick={() => this.togglePanel("map")}
              >
                <Icon glyph="settings" />
              </Button>
              {cloneElement(this.props.mapSettings, {
                id: mapPanelId,
                show: mapOpen,
              })}
            </>
          )}
        </div>
      </StaticControl>
    );
  }
}
