
const TOKEN_URL =
  "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token";

const API_URL = "https://opensky-network.org/api/states/all";

const AIRPORT = {
  lat: 41.27487,
  lon: 28.73214
};

const RADIUS = 80;

let cachedToken = null;
let tokenExpiresAt = 0;

async function getToken(env) {
  if (
    cachedToken &&
    Date.now() < tokenExpiresAt
  ) {
    return cachedToken;
  }

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: env.OPENSKY_CLIENT_ID,
      client_secret: env.OPENSKY_CLIENT_SECRET
    })
  });

  if (!response.ok) {
    throw new Error("OpenSky authentication failed: " + response.status);
  }

  const data = await response.json();

  cachedToken = data.access_token;
  tokenExpiresAt =
    Date.now() + ((data.expires_in || 1800) - 60) * 1000;

  return cachedToken;
}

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

export async function onRequest({ env }) {
  try {
    if (
      !env.OPENSKY_CLIENT_ID ||
      !env.OPENSKY_CLIENT_SECRET
    ) {
      return Response.json({
        success: false,
        error: "MISSING_OPENSKY_SECRETS"
      }, { status: 500 });
    }

    const token = await getToken(env);

    const box = {
      lamin: AIRPORT.lat - 0.65,
      lomin: AIRPORT.lon - 0.85,
      lamax: AIRPORT.lat + 0.65,
      lomax: AIRPORT.lon + 0.85
    };

    const params = new URLSearchParams({
      lamin: box.lamin,
      lomin: box.lomin,
      lamax: box.lamax,
      lomax: box.lomax
    });

    const response = await fetch(
      API_URL + "?" + params.toString(),
      {
        headers: {
          Authorization: "Bearer " + token
        }
      }
    );

    if (!response.ok) {
      return Response.json({
        success: false,
        error: "OPENSKY_API_ERROR",
        status: response.status
      }, {
        status: response.status,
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
        !a[8] &&
        a[10] != null
      )
      .map(a => {
        const lat = a[6];
        const lon = a[5];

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

        const track = a[10];

        const difference = angleDifference(
          track,
          bearing
        );

        const approaching = difference > 90;

        return {
          callsign: a[1].trim(),
          country: a[2],
          latitude: lat,
          longitude: lon,
          altitude: a[7] == null
            ? null
            : Math.round(a[7] * 3.28084),
          speed: a[9] == null
            ? null
            : Math.round(a[9] * 1.94384),
          track: Math.round(track),
          distance: Math.round(distance),
          direction: approaching
            ? "APPROACHING"
            : "DEPARTING",
          lastContact: a[4]
        };
      })
      .filter(a => a.distance <= RADIUS);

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
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=30"
      }
    });

  } catch (error) {
    return Response.json({
      success: false,
      error: "FLIGHT_DATA_ERROR",
      message: error.message
    }, { status: 502 });
  }
}


