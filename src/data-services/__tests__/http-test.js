import get from "../http";
import { errorMessage } from "../../components/graphs/graph-helpers";

afterEach(() => vi.unstubAllGlobals());

it("encodes backend and WMS parameters without losing existing URL parameters", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response('{"min":0,"max":12}'));
  vi.stubGlobal("fetch", fetch);
  expect(
    await get("/wms?service=WMS", {
      params: {
        layers: "file/path.nc/tasmax",
        area: "POINT(-123 49)",
        time: 0,
        empty: "",
        missing: null,
        undefined: undefined,
        values: [1, 2],
      },
    }),
  ).toEqual({ data: { min: 0, max: 12 }, status: 200 });
  const url = new URL(fetch.mock.calls[0][0]);
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    service: "WMS",
    layers: "file/path.nc/tasmax",
    area: "POINT(-123 49)",
    time: "0",
    empty: "",
  });
  expect(url.searchParams.has("missing")).toBe(false);
  expect(url.searchParams.has("undefined")).toBe(false);
  expect(url.searchParams.getAll("values[]")).toEqual(["1", "2"]);
});

it("leaves requested text unparsed, including text that looks like JSON", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response('{"value":1}')),
  );
  expect((await get("/options", { responseType: "text" })).data).toBe(
    '{"value":1}',
  );
});

it("preserves invalid JSON for the data validators", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("No data")));
  expect((await get("/data")).data).toBe("No data");
});

it("reports HTTP failures using the existing graph error message", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("Unavailable", { status: 503 })),
  );
  const error = await get("/data").catch((error) => error);
  expect(error.response).toEqual({ status: 503, data: "Unavailable" });
  expect(errorMessage(error)).toBe("Error: 503 received from data server.");
});

it("distinguishes a network failure from an HTTP response", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
  );
  const error = await get("/data").catch((error) => error);
  expect(error.response).toBeUndefined();
  expect(errorMessage(error)).toBe(
    "Error: no response received from data server.",
  );
});
