
export async function onRequest({ request, env }) {
  const key = env.FLYITALYADSB_KEY;

  if (!key) {
    return Response.json(
      { error: "Missing FLYITALYADSB_KEY secret" },
      { status: 500 }
    );
  }

  const url =
    "https://api.flyitalyadsb.com/v2/lat/41.27487/lon/28.73214/dist/80";

  try {
    const upstream = await fetch(url, {
      headers: {
        "X-Api-Key": key,
        "User-Agent": "NuruZiyaSuitesFlightDisplay/1.0"
      },
      signal: AbortSignal.timeout(8000)
    });

    const body = await upstream.text();

    return new Response(body, {
      status: upstream.status,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
        "access-control-allow-origin": "*"
      }
    });

  } catch (e) {
    const timeout = e.name === "TimeoutError";

    return Response.json(
      {
        error: timeout
          ? "Flight API timeout"
          : "Upstream flight data unavailable"
      },
      {
        status: timeout ? 504 : 502
      }
    );
  }
}

  }
}

