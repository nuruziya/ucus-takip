
export async function onRequest({ env }) {
  const key = env.AVIATIONSTACK_API_KEY;

  if (!key) {
    return Response.json(
      { error: "Missing AVIATIONSTACK_API_KEY secret" },
      { status: 500 }
    );
  }

  const base = "https://api.aviationstack.com/v1/timetable";

  async function getFlights(type) {
    const url = new URL(base);

    url.searchParams.set("access_key", key);
    url.searchParams.set("iataCode", "IST");
    url.searchParams.set("type", type);

    const response = await fetch(url.toString(), {
      headers: { "Accept": "application/json" },
      signal: AbortSignal.timeout(15000)
    });

    const result = await response.json();

    if (!response.ok || result.error) {
      throw new Error(
        result.error?.message || `Aviationstack error: ${response.status}`
      );
    }

    return Array.isArray(result.data) ? result.data : [];
  }

  try {
    const [arrivals, departures] = await Promise.all([
      getFlights("arrival"),
      getFlights("departure")
    ]);

    return Response.json(
      {
        airport: "IST",
        timezone: "Europe/Istanbul",
        updated: new Date().toISOString(),
        arrivals,
        departures
      },
      {
        headers: {
          "Cache-Control": "public, max-age=30"
        }
      }
    );

  } catch (error) {
    return Response.json(
      { error: "Flight information unavailable" },
      { status: 502 }
    );
  }
}
