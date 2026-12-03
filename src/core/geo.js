import _ from "lodash";
import { saveAs } from "../utils/download";
import { parse, stringify } from "wellknown";
import { toKML, toGPX } from "./geo-xml";
import shp from "shpjs";
import write from "@mapbox/shp-write/src/write";
import JSZip from "jszip";
import geojson from "@mapbox/shp-write/src/geojson";
import prj from "@mapbox/shp-write/src/prj";

export function createZippedShapefile(gj, options) {
  // Alternate to function `zip` in `shp-write/src/zip`, but with option to
  // store files in root of zipped shapefile.
  //
  // All behaviour is the same as the original function, with the exception
  // of that related to `options.folder`.
  //
  //  - When undefined, shapefiles are placed in the root folder.
  //    This is different from the original behaviour. There is no
  //    default subfolder name.
  //
  //  - When defined (a string), shapefiles are placed in a subfolder so
  //    named. This is the same as the original behaviour.

  const zip = new JSZip(),
    folder = options && options.folder,
    layers = folder ? zip.folder(folder) : zip;

  [geojson.point(gj), geojson.line(gj), geojson.polygon(gj)].forEach(
    function (l) {
      if (_.flattenDeep(l.geometries).length > 0) {
        write(
          // field definitions
          l.properties,
          // geometry type
          l.type,
          // geometries
          l.geometries,
          function (err, files) {
            const lType = l.type;
            const optType =
              options && options.types && options.types[lType.toLowerCase()];
            const fileName = optType || lType;
            layers.file(fileName + ".shp", files.shp.buffer, { binary: true });
            layers.file(fileName + ".shx", files.shx.buffer, { binary: true });
            layers.file(fileName + ".dbf", files.dbf.buffer, { binary: true });
            layers.file(fileName + ".prj", prj);
          },
        );
      }
    },
  );

  return zip.generateAsync({ compression: "STORE", type: "uint8array" });
}

function saveZippedShapefile(gj, options) {
  // Alternate to function `download` in `shp-write`, but with option to
  // store files in root of zipped shapefile. See `createZippedShapefile`.
  return createZippedShapefile(gj, options).then((content) =>
    saveAs(new Blob([content], { type: "application/zip" }), "feature.zip"),
  );
}

var g = {
  /* feature stored as geojson object */
  feature: undefined,

  geojson: function (s) {
    this.feature = s;
    return this;
  },

  toGeoJSONobj: function () {
    return this.feature;
  },

  toGeoJSONstr: function () {
    return JSON.stringify(this.feature);
  },

  wkt: function (w) {
    this.feature = parse(w);
    return this;
  },

  toWKT: function () {
    return this.feature ? stringify(this.feature) : undefined;
  },

  toKML: function () {
    return toKML(this.feature);
  },

  toGPX: function () {
    return toGPX(this.feature);
  },

  toFeatureCollection: function () {
    return {
      type: "FeatureCollection",
      features: [this.feature],
    };
  },

  save: function (format) {
    switch (format) {
      case "wkt":
        saveAs(
          new Blob([this.toWKT()], { type: "text/plain;charset=utf-8" }),
          "feature.wkt",
        );
        break;

      case "geojson":
        saveAs(
          new Blob([this.toGeoJSONstr()], { type: "text/plain;charset=utf-8" }),
          "feature.geojson",
        );
        break;

      case "kml":
        saveAs(
          new Blob([this.toKML()], { type: "text/plain;charset=utf-8" }),
          "feature.kml",
        );
        break;

      case "gpx":
        saveAs(
          new Blob([this.toGPX()], { type: "text/plain;charset=utf-8" }),
          "feature.gpx",
        );
        break;

      case "shp":
        return saveZippedShapefile(
          this.toFeatureCollection(this.toGeoJSONobj()),
        );

      default:
        break;
    }
  },

  loadTextFormat: function (file, success) {
    var reader = new FileReader();
    reader.onload = function (evt) {
      success(JSON.parse(evt.target.result));
    };
    reader.readAsText(file);
  },

  loadShapefile: function (file, success) {
    /*
    https://www.npmjs.com/package/shpjs
    */

    var reader = new FileReader();
    reader.onload = function (evt) {
      shp(evt.target.result).then(function (geojson) {
        success(geojson);
      });
    };

    reader.readAsArrayBuffer(file);
  },

  load: function (file, success, fail) {
    /* All load functions must call `success` handler with a GeoJSON feature */
    var ext = file.name.split(".")[1];

    if (_.includes(["geojson", "json"], ext)) {
      this.loadTextFormat(file, success);
    } else if (ext === "zip") {
      this.loadShapefile(file, success);
    } else {
      fail();
    }
  },
};

export default g;
