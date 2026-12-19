
const AIRPORT = {
  lat: 41.27487,
  lon: 28.73214
};

const API_URL = "https://opensky-network.org/api/states/all";

function distanceKm(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) *
    Math.cos(lat2 * rad) *
    Math.sin(dLon / 2) ** 2;

  return 6371 * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}

function bearingTo(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;

  const y =
    Math.sin((lon2 - lon1) * rad) *
    Math.cos(lat2 * rad);

  const x =
    Math.cos(lat1 * rad) *
    Math.sin(lat2 * rad) -
    Math.sin(lat1 * rad) *
    Math.cos(lat2 * rad) *
    Math.cos((lon2 - lon1) * rad);

  return (
    Math.atan2(y, x) * 180 / Math.PI + 360
  ) % 360;
}

function angleDifference(a, b) {
  return Math.abs(((a - b + 540) % 360) - 180);
}

export async function onRequest() {
  try {
    const params = new URLSearchParams({
      lamin: "41.0",
      lomin: "28.0",
      lamax: "41.7",
      lomax: "29.4"
    });

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      25000
    );

    let response;

    try {
      response = await fetch(
        API_URL + "?" + params.toString(),
        {
          method: "GET",
          headers: {
            Accept: "application/json"
          },
          signal: controller.signal
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      return Response.json({
        success: false,
        error: "OPENSKY_API_ERROR",
        status: response.status,
        message: "OpenSky returned an error."
      }, {
        status: 502,
        headers: {
          "Cache-Control": "no-store"
        }
      });
    }

    const data = await response.json();
    const states = Array.isArray(data.states)
      ? data.states
      : [];

    const aircraft = states
      .filter(a =>
        a[1] &&
        a[5] != null &&
        a[6] != null &&
        a[8] === false &&
        a[10] != null
      )
      .map(a => {
        const lat = Number(a[6]);
        const lon = Number(a[5]);
        const track = Number(a[10]);

        const distance = distanceKm(
          AIRPORT.lat,
          AIRPORT.lon,
          lat,
          lon
        );

        const bearing = bearingTo(
          AIRPORT.lat,
          AIRPORT.lon,
          lat,
          lon
        );

        const difference = angleDifference(
          track,
          bearing
        );

        return {
          callsign: String(a[1]).trim(),
          country: a[2] || "Unknown",
          altitude: a[7] == null
            ? null
            : Math.round(Number(a[7]) * 3.28084),
          speed: a[9] == null
            ? null
            : Math.round(Number(a[9]) * 1.94384),
          track: Math.round(track),
          distance: Math.round(distance),
          direction: difference > 90
            ? "APPROACHING"
            : "DEPARTING"
        };
      })
      .filter(a => a.distance <= 80);

    const arrivals = aircraft
      .filter(a => a.direction === "APPROACHING")
      .sort((a, b) => a.distance - b.distance);

    const departures = aircraft
      .filter(a => a.direction === "DEPARTING")
      .sort((a, b) => a.distance - b.distance);

    return Response.json({
      success: true,
      airport: "IST",
      updated: new Date().toISOString(),
      total: aircraft.length,
      arrivals,
      departures
    }, {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=60"
      }
    });

  } catch (error) {
    return Response.json({
      success: false,
      error: "FLIGHT_DATA_ERROR",
      message: error.name === "AbortError"
        ? "OpenSky connection timed out."
        : error.message
    }, {
      status: 502,
      headers: {
        "Cache-Control": "no-store"
      }
    });
  }
}
