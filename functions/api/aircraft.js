
const API_URL =
  "https://api.adsb.lol/v2/point/41.27487/28.73214/80";

export async function onRequest() {
  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    20000
  );

  try {
    const response = await fetch(API_URL, {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "User-Agent": "NuruZiyaSuitesFlightDisplay/1.0"
      },
      signal: controller.signal
    });

    if (!response.ok) {
      return Response.json({
        success: false,
        error: "AIRCRAFT_SOURCE_ERROR",
        status: response.status,
        message: "ADS-B data provider unavailable."
      }, {
        status: 502,
        headers: {
          "Cache-Control": "no-store"
        }
      });
    }

    const data = await response.json();

    if (!Array.isArray(data.ac)) {
      throw new Error("Invalid aircraft data");
    }

    return Response.json(data, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=20"
      }
    });

  } catch (error) {
    return Response.json({
      success: false,
      error: "FLIGHT_DATA_ERROR",
      message: error.name === "AbortError"
        ? "Aircraft data request timed out."
        : error.message
    }, {
      status: 502,
      headers: {
        "Cache-Control": "no-store"
      }
    });

  } finally {
    clearTimeout(timeout);
  }
}


