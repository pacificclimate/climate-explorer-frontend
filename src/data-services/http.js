// Keep the data/status response used by data validators and graph error messages.
export default async function get(url, { params = {}, responseType } = {}) {
  const requestUrl = new URL(url, window.location.href);
  for (const [key, value] of Object.entries(params)) {
    if (value == null) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item != null) requestUrl.searchParams.append(`${key}[]`, item);
      }
    } else {
      requestUrl.searchParams.append(key, value);
    }
  }

  let response, text;
  try {
    response = await fetch(requestUrl.href, {
      headers: { Accept: "application/json, text/plain, */*" },
    });
    text = await response.text();
  } catch (cause) {
    const error = new Error("Network Error", { cause });
    error.request = requestUrl.href;
    throw error;
  }

  let data = text;
  if (responseType !== "text" && text) {
    try {
      data = JSON.parse(text);
    } catch {
      // Keep non-JSON responses for the existing data validators to explain.
    }
  }
  if (!response.ok) {
    const error = new Error(
      `Request failed with status code ${response.status}`,
    );
    error.response = { data, status: response.status };
    throw error;
  }
  return { data, status: response.status };
}
