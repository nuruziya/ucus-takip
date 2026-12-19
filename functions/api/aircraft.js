
const API_URL = "https://api.adsb.lol/v2/point/41.27487/28.73214/80";

export async function onRequest() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(API_URL, {
      headers: { Accept: "application/json" },
      signal: controller.signal
    });

    if (!response.ok) {
      return Response.json({
        success: false,
        error: "AIRCRAFT_SOURCE_ERROR",
        status: response.status
      }, { status: 502 });
    }

    const data = await response.json();

    return Response.json({
      success: true,
      airport: "IST",
      updated: new Date().toISOString(),
      total: Array.isArray(data.ac) ? data.ac.length : 0,
      ac: Array.isArray(data.ac) ? data.ac : []
    }, {
      headers: {
        "Cache-Control": "public, max-age=20"
      }
    });

  } catch (error) {
    return Response.json({
      success: false,
      error: "FLIGHT_DATA_ERROR",
      message: error.name === "AbortError"
        ? "Connection timeout"
        : error.message
    }, { status: 502 });

  } finally {
    clearTimeout(timeout);
  }
}



