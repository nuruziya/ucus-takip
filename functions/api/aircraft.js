
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Nuru Ziya Suites | IST Flight Display</title>

<style>
*{box-sizing:border-box}

body{
 margin:0;
 background:#07111f;
 color:#f4f0e7;
 font-family:Arial,Helvetica,sans-serif
}

.wrap{max-width:1500px;margin:auto;padding:32px}

.top{
 display:flex;
 justify-content:space-between;
 align-items:center;
 border-bottom:1px solid #8d7547;
 padding-bottom:22px
}

.brand{
 font-size:clamp(24px,4vw,44px);
 letter-spacing:5px;
 color:#d8bd83
}

.sub{
 color:#aab5c4;
 letter-spacing:3px;
 font-size:13px;
 margin-top:8px
}

.airport{
 text-align:right;
 color:#d8bd83;
 font-size:24px
}

.clock{
 font-size:clamp(26px,4vw,48px);
 color:#fff;
 margin-top:8px;
 font-variant-numeric:tabular-nums
}

.intro{text-align:center;margin:34px 0 24px}

.intro h1{
 font-size:clamp(22px,3vw,36px);
 font-weight:400;
 letter-spacing:4px;
 margin:0
}

.intro p{
 color:#aab5c4;
 letter-spacing:2px
}

.grid{
 display:grid;
 grid-template-columns:1fr 1fr;
 gap:22px
}

.panel{
 background:#101e30;
 border:1px solid #34445a;
 border-top:3px solid #b89a61;
 padding:20px;
 min-width:0
}

.panel h2{
 font-size:19px;
 letter-spacing:3px;
 color:#d8bd83;
 margin:0 0 18px
}

.flight{
 padding:16px 0;
 border-bottom:1px solid #26364a
}

.flight:last-child{border-bottom:0}

.flight-top{
 display:flex;
 justify-content:space-between;
 gap:10px;
 align-items:center;
 margin-bottom:12px
}

.callsign{
 font-size:18px;
 font-weight:bold;
 color:#fff
}

.flight-type{
 font-size:11px;
 color:#9aa9ba
}

.distance{
 color:#d8bd83;
 font-size:12px
}

.details{
 display:grid;
 grid-template-columns:repeat(3,1fr);
 gap:8px;
 background:#0b1727;
 padding:12px;
 border-radius:4px
}

.detail-label{
 font-size:10px;
 color:#91a0b2;
 margin-bottom:5px
}

.detail-value{
 font-size:14px;
 color:#fff;
 font-weight:bold
}

.empty{
 padding:34px 4px;
 color:#9aa9ba;
 text-align:center
}

.status{
 color:#8bd3ad;
 font-size:12px;
 margin-top:14px;
 text-align:center
}

.foot{
 text-align:center;
 color:#8f9bad;
 font-size:11px;
 letter-spacing:1px;
 margin-top:26px;
 line-height:1.8
}

@media(max-width:700px){
 .wrap{padding:18px}
 .grid{grid-template-columns:1fr}
 .top{gap:12px}
 .brand{letter-spacing:2px}
 .panel{padding:14px}
}
</style>
</head>

<body>

<main class="wrap">

<header class="top">
 <div>
  <div class="brand">NURU ZIYA SUITES</div>
  <div class="sub">BEYOĞLU · ISTANBUL</div>
 </div>

 <div class="airport">
  IST
  <div class="clock" id="clock">--:--:--</div>
 </div>
</header>

<section class="intro">
 <h1>LIVE AIR TRAFFIC</h1>
 <p>ISTANBUL AIRPORT · LIVE AIRCRAFT INFORMATION</p>
</section>

<section class="grid">

 <article class="panel">
  <h2>APPROACHING AREA</h2>
  <div id="arrivals" class="empty">Loading aircraft...</div>
 </article>

 <article class="panel">
  <h2>LEAVING AREA</h2>
  <div id="departures" class="empty">Loading aircraft...</div>
 </article>

</section>

<div class="status" id="status">
 Connecting to OpenSky...
</div>

<footer class="foot">
 LIVE AIRCRAFT POSITIONS · OPENSKY NETWORK
 <br>
 APPROACHING AND DEPARTING ARE ESTIMATED FROM AIRCRAFT POSITION AND HEADING.
 <br>
 NOT AN OFFICIAL AIRPORT ARRIVALS OR DEPARTURES BOARD.
</footer>

</main>

<script>
const REFRESH_INTERVAL = 120000;

const safe = value =>
 String(value ?? "—").replace(/[&<>"']/g, c => ({
  "&":"&amp;",
  "<":"&lt;",
  ">":"&gt;",
  '"':"&quot;",
  "'":"&#39;"
 })[c]);

function flightRow(a){
 return `
 <div class="flight">
  <div class="flight-top">
   <span class="callsign">${safe(a.callsign)}</span>
   <span class="distance">${safe(a.distance)} KM</span>
  </div>

  <div class="details">
   <div>
    <div class="detail-label">ALTITUDE</div>
    <div class="detail-value">
     ${a.altitude == null ? "—" : safe(a.altitude) + " FT"}
    </div>
   </div>

   <div>
    <div class="detail-label">SPEED</div>
    <div class="detail-value">
     ${a.speed == null ? "—" : safe(a.speed) + " KT"}
    </div>
   </div>

   <div>
    <div class="detail-label">TRACK</div>
    <div class="detail-value">
     ${a.track == null ? "—" : safe(a.track) + "°"}
    </div>
   </div>
  </div>
 </div>`;
}

async function loadFlights(){
 const status = document.getElementById("status");

 try{
  const response = await fetch("/api/aircraft",{
   cache:"no-store",
   signal:AbortSignal.timeout(15000)
  });

  const data = await response.json();

  if(!response.ok || !data.success){
   throw new Error(data.message || data.error || "API error");
  }

  const arrivals = data.arrivals || [];
  const departures = data.departures || [];

  document.getElementById("arrivals").innerHTML =
   arrivals.length
    ? arrivals.slice(0,12).map(flightRow).join("")
    : '<div class="empty">No approaching aircraft detected.</div>';

  document.getElementById("departures").innerHTML =
   departures.length
    ? departures.slice(0,12).map(flightRow).join("")
    : '<div class="empty">No departing aircraft detected.</div>';

  status.textContent =
   "OpenSky live data · Updated " +
   new Date(data.updated).toLocaleTimeString("en-GB",{
    timeZone:"Europe/Istanbul"
   }) +
   " · " + data.total + " aircraft detected";

 }catch(error){
  status.textContent =
   "Live flight information unavailable. Retrying...";

  console.error(error);
 }
}

function updateClock(){
 document.getElementById("clock").textContent =
  new Intl.DateTimeFormat("en-GB",{
   timeZone:"Europe/Istanbul",
   hour:"2-digit",
   minute:"2-digit",
   second:"2-digit"
  }).format(new Date());
}

updateClock();
loadFlights();

setInterval(updateClock,1000);
setInterval(loadFlights,REFRESH_INTERVAL);
</script>

</body>
</html>

