import "./core/lodash.mixins";

// include our default config properties
import "../public/config.js";

// Keep map tests offline; EEZ tests supply their own URLs and responses.
window.env.REACT_APP_EEZ_GEOJSON_URL = "";

// core/util preloads runtime options as a module side effect. Keep unit tests
// offline and leave its cache empty unless a test supplies options explicitly.
vi.mock("./data-services/public.js", () => ({
  getVariableOptions: () => new Promise(() => {}),
}));

window.SVGPathElement = function () {};

// React act() should flush updates in jsdom tests.
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
