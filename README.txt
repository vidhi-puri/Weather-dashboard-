# Weather Dashboard

## Files
- `index.html` — page structure
- `style.css` — responsive dark-blue dashboard design
- `script.js` — city search, live weather, forecast, chart and alert logic

## Run it
1. Keep all three files in the same folder.
2. Open `index.html` in a browser. For best results, use a local web server (for example, VS Code Live Server).
3. Search a city in the search box and press Enter.

## Weather data
This project uses the free Open-Meteo Geocoding API and Forecast API. No API key is required.
The current conditions and seven-day forecast are fetched live. Visibility is shown as a fixed display value because the selected Open-Meteo response does not request a visibility field.

## Customization
Edit the colors and spacing in `style.css`. The weather condition icons and descriptions are mapped in `script.js`.
