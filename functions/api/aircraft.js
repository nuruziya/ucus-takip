
export async function onRequest({ env }) {
  const key = env.AVIATIONSTACK_API_KEY;

  if (!key) {
    return Response.json({
      error: "MISSING_API_KEY",
      message: "AVIATIONSTACK_API_KEY secret is missing."
    }, { status: 500 });
  }

  const base = "https://api.aviationstack.com/v1/timetable";

  async function getFlights(type) {
    const url = new URL(base);

    url.searchParams.set("access_key", key);
    url.searchParams.set("iataCode", "IST");
    url.searchParams.set("type", type);

    const response = await fetch(url.toString(), {
      headers: {
        "Accept": "application/json"
      },
      signal: AbortSignal.timeout(15000)
    });

    const text = await response.text();

    let result;

    try {
      result = JSON.parse(text);
    } catch {
      throw new Error(
        `Invalid API response. HTTP ${response.status}`
      );
    }

    if (!response.ok || result.error) {
      throw new Error(JSON.stringify({
        http_status: response.status,
        api_error: result.error || result
      }));
    }

    return Array.isArray(result.data) ? result.data : [];
  }

  try {
    const [arrivals, departures] = await Promise.all([
      getFlights("arrival"),
      getFlights("departure")
    ]);

    return Response.json({
      success: true,
      airport: "IST",
      timezone: "Europe/Istanbul",
      updated: new Date().toISOString(),
      arrivals,
      departures
    }, {
      headers: {
        "Cache-Control": "no-store"
      }
    });

  } catch (error) {
    return Response.json({
      success: false,
      error: "FLIGHT_DATA_ERROR",
      message: error.message || "Unknown error"
    }, {
      status: 502,
      headers: {
        "Cache-Control": "no-store"
      }
    });
  }
}

