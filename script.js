const $ = (id) => document.getElementById(id);
const weatherCodes = {
  0:["☀️","Clear sky"],1:["🌤️","Mainly clear"],2:["⛅","Partly cloudy"],3:["☁️","Overcast"],
  45:["🌫️","Foggy"],48:["🌫️","Rime fog"],51:["🌦️","Light drizzle"],53:["🌦️","Drizzle"],
  55:["🌧️","Heavy drizzle"],61:["🌧️","Light rain"],63:["🌧️","Moderate rain"],65:["🌧️","Heavy rain"],
  71:["🌨️","Light snow"],73:["🌨️","Snow"],75:["❄️","Heavy snow"],80:["🌦️","Rain showers"],
  81:["🌧️","Rain showers"],82:["⛈️","Heavy showers"],95:["⛈️","Thunderstorm"],96:["⛈️","Thunderstorm"],99:["⛈️","Thunderstorm"]
};
let currentPlace = {name:"Chandigarh", country:"India", latitude:30.7333, longitude:76.7794};
const dayNames = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function weatherInfo(code){ return weatherCodes[code] || ["🌤️","Variable conditions"]; }
function showToast(message){const t=$("toast");t.textContent=message;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600);}
function dateLabel(date){return new Date(date+"T12:00:00").toLocaleDateString("en-US",{weekday:"short"});}
function safeNumber(value){return Number.isFinite(value)?Math.round(value):"--";}

async function searchCity(name){
  if(!name.trim()) return;
  showToast("Searching for "+name+"...");
  try{
    const url=`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
    const response=await fetch(url);
    if(!response.ok) throw new Error("City search failed");
    const data=await response.json();
    if(!data.results?.length){showToast("City not found. Try another name.");return;}
    const place=data.results[0];
    currentPlace={name:place.name,country:place.country||"",latitude:place.latitude,longitude:place.longitude};
    await loadWeather();
  }catch(error){showToast("Could not search city. Check your connection.");console.error(error);}
}

async function loadWeather(){
  $("cityName").textContent=currentPlace.name;
  $("locationName").textContent=currentPlace.name;
  $("countryName").textContent=(currentPlace.country||"").toUpperCase();
  $("countryLabel").textContent=currentPlace.country||"";
  $("updatedAt").textContent="Updating live weather...";
  try{
    const url=`https://api.open-meteo.com/v1/forecast?latitude=${currentPlace.latitude}&longitude=${currentPlace.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max&forecast_days=7&timezone=auto`;
    const response=await fetch(url);
    if(!response.ok) throw new Error("Weather request failed");
    const data=await response.json();
    renderCurrent(data.current,data.daily);
    renderForecast(data.daily);
    renderChart(data.daily);
    renderAlert(data.daily);
    $("updatedAt").textContent="Last updated: "+new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
  }catch(error){$("updatedAt").textContent="Unable to load live data. Please try again.";showToast("Weather data unavailable.");console.error(error);}
}

function renderCurrent(current,daily){
  const [icon,label]=weatherInfo(current.weather_code);
  $("currentTemp").textContent=safeNumber(current.temperature_2m);
  $("conditionText").textContent=label;
  $("conditionIcon").textContent=icon;
  $("weatherArt").textContent=icon;
  $("humidity").textContent=safeNumber(current.relative_humidity_2m)+"%";
  $("wind").textContent=safeNumber(current.wind_speed_10m)+" km/h";
  $("visibility").textContent="10 km";
  $("uv").textContent=safeNumber(daily.uv_index_max?.[0]);
}

function renderForecast(daily){
  $("forecastGrid").innerHTML=daily.time.map((date,i)=>{
    const [icon]=weatherInfo(daily.weather_code[i]);
    return `<div class="day"><div class="day-name">${dateLabel(date)}</div><div class="day-icon">${icon}</div><div class="day-temp">${safeNumber(daily.temperature_2m_max[i])}° <span>/ ${safeNumber(daily.temperature_2m_min[i])}°</span></div></div>`;
  }).join("");
}

function renderChart(daily){
  const values=daily.temperature_2m_max.map(v=>Number(v));
  const width=760,height=190,left=42,right=15,top=25,bottom=34;
  const min=Math.floor((Math.min(...values)-2)/5)*5,max=Math.ceil((Math.max(...values)+2)/5)*5;
  const x=i=>left+i*(width-left-right)/(values.length-1);
  const y=v=>top+(max-v)/(max-min)*(height-top-bottom);
  const points=values.map((v,i)=>`${x(i)},${y(v)}`).join(" ");
  const area=`${left},${height-bottom} ${points} ${x(values.length-1)},${height-bottom}`;
  let grid="";
  [min,(min+max)/2,max].forEach(v=>{const yy=y(v);grid+=`<line x1="${left}" y1="${yy}" x2="${width-right}" y2="${yy}" stroke="#d5e2f7" stroke-width="1"/><text x="2" y="${yy+4}" fill="#172c62" font-size="13">${Math.round(v)}°</text>`;});
  let labels="";
  values.forEach((v,i)=>{labels+=`<line x1="${x(i)}" y1="${y(v)+8}" x2="${x(i)}" y2="${height-bottom}" stroke="#a9c9f6" stroke-width="1"/><circle cx="${x(i)}" cy="${y(v)}" r="6.5" fill="#0868f2"/><text x="${x(i)}" y="${y(v)-13}" text-anchor="middle" fill="#0a2059" font-size="14" font-weight="700">${Math.round(v)}°</text><text x="${x(i)}" y="${height-5}" text-anchor="middle" fill="#0a2059" font-size="13">${dateLabel(daily.time[i])}</text>`;});
  $("temperatureChart").innerHTML=`<defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1680ff" stop-opacity=".32"/><stop offset="100%" stop-color="#1680ff" stop-opacity=".04"/></linearGradient></defs>${grid}<polygon points="${area}" fill="url(#chartFill)"/><polyline points="${points}" fill="none" stroke="#0868f2" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${labels}`;
}

function renderAlert(daily){
  const probabilities=daily.precipitation_probability_max||[];
  const maxChance=Math.max(...probabilities);
  const index=probabilities.indexOf(maxChance);
  if(maxChance>=40){
    $("alertIcon").textContent="🌧️";
    $("alertTitle").textContent="Rain possible ("+maxChance+"%)";
    $("alertMessage").textContent="Expected "+dateLabel(daily.time[index])+". Consider carrying an umbrella.";
    $("weatherTip").textContent="Tip: Carry an umbrella if you are going out.";
  }else{
    $("alertIcon").textContent="🌤️";
    $("alertTitle").textContent="No major rain alert";
    $("alertMessage").textContent="Rain probability remains low over the next 7 days.";
    $("weatherTip").textContent="Tip: Stay hydrated and check the UV index outdoors.";
  }
}
$("searchForm").addEventListener("submit",e=>{e.preventDefault();searchCity($("cityInput").value);});
loadWeather();
