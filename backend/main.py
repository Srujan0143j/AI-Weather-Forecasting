from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
import httpx
import uvicorn
import math

app = FastAPI(title="AI Weather Forecaster")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

async def get_location_from_ip(ip: str):
    # If testing locally, ip-api uses the requesting IP if no IP is provided
    # Let's hit the endpoint without IP to get the server's public IP location
    # Or pass the client IP if it's not localhost.
    url = f"http://ip-api.com/json/{ip if ip and ip != '127.0.0.1' else ''}"
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        if response.status_code == 200:
            data = response.json()
            if data.get("status") == "success":
                return {
                    "lat": data["lat"],
                    "lon": data["lon"],
                    "city": data["city"],
                    "country": data["country"]
                }
    # Fallback to New York or some default if it fails
    return {"lat": 40.7128, "lon": -74.0060, "city": "New York", "country": "USA"}

async def get_weather_data(lat: float, lon: float):
    # Use Open-Meteo for free weather data with a full 7-day forecast
    url = (
        f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
        f"&current_weather=true"
        f"&forecast_days=7"
        f"&hourly=temperature_2m,precipitation_probability,weathercode"
        f"&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,windspeed_10m_max"
        f"&timezone=auto"
    )
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(url)
        if response.status_code == 200:
            return response.json()
    return None


def generate_ai_insights(weather_data: dict) -> list:
    insights = []
    if not weather_data or "current_weather" not in weather_data:
        return ["Unable to generate insights due to missing data."]

    current = weather_data["current_weather"]
    temp = current.get("temperature", 0)
    wind_speed = current.get("windspeed", 0)
    
    if temp > 30:
        insights.append("High temperature detected. Hydration and sun protection are highly recommended.")
    elif temp < 10:
        insights.append("Cold weather conditions. Dressing in layers is advised.")
    else:
        insights.append("Mild temperatures expected today. Ideal conditions for outdoor activities.")
        
    if wind_speed > 20:
        insights.append("Strong winds present. Be cautious of flying debris and secure outdoor items.")
        
    daily = weather_data.get("daily", {})
    precip_prob = None
    precip_sum = None
    if "precipitation_probability_max" in daily and len(daily["precipitation_probability_max"]) > 0:
        precip_prob = daily["precipitation_probability_max"][0]
    if "precipitation_sum" in daily and len(daily["precipitation_sum"]) > 0:
        precip_sum = daily["precipitation_sum"][0]

    if precip_prob is not None:
        if precip_prob > 70:
            insights.append(f"Very high chance of precipitation ({precip_prob}%). Carry an umbrella and expect wet conditions.")
        elif precip_prob > 40:
            insights.append(f"Moderate precipitation probability ({precip_prob}%). Keep a rain jacket handy.")
        elif precip_prob > 0:
            insights.append(f"Light chance of precipitation ({precip_prob}%). Stay prepared for possible showers.")

    if precip_sum is not None and precip_sum > 0:
        insights.append(f"Expected rainfall today is {precip_sum} mm.")

    if "temperature_2m_max" in daily and len(daily["temperature_2m_max"]) >= 3:
        today_max = daily["temperature_2m_max"][0]
        tomorrow_max = daily["temperature_2m_max"][1]
        day_after_max = daily["temperature_2m_max"][2]
        
        if tomorrow_max > today_max and day_after_max > tomorrow_max:
            insights.append("AI Trend Analysis: A warming trend is identified over the next few days.")
        elif tomorrow_max < today_max and day_after_max < tomorrow_max:
            insights.append("AI Trend Analysis: A cooling trend is projected for the upcoming days.")
    
    return insights


def compute_forecast_confidence(weather_data: dict) -> dict:
    if not weather_data or "current_weather" not in weather_data or "daily" not in weather_data:
        return {
            "level": "Unknown",
            "score": 0,
            "reason": "Not enough data available to estimate forecast confidence."
        }

    current = weather_data["current_weather"]
    daily = weather_data["daily"]
    precip_prob = None
    temp_max = None
    temp_min = None

    if "precipitation_probability_max" in daily and len(daily["precipitation_probability_max"]) > 0:
        precip_prob = daily["precipitation_probability_max"][0]
    if "temperature_2m_max" in daily and len(daily["temperature_2m_max"]) > 0:
        temp_max = daily["temperature_2m_max"][0]
    if "temperature_2m_min" in daily and len(daily["temperature_2m_min"]) > 0:
        temp_min = daily["temperature_2m_min"][0]

    score = 80
    reasons = []

    if precip_prob is not None:
        if precip_prob > 70:
            score -= 30
            reasons.append("high precipitation probability")
        elif precip_prob > 40:
            score -= 15
            reasons.append("moderate precipitation probability")
        elif precip_prob > 10:
            score -= 5
            reasons.append("some precipitation chance")
        else:
            reasons.append("low precipitation probability")

    wind_speed = current.get("windspeed", 0)
    if wind_speed > 25:
        score -= 10
        reasons.append("strong wind")

    if temp_max is not None and temp_min is not None:
        temp_range = temp_max - temp_min
        if temp_range > 12:
            score -= 10
            reasons.append("large daily temperature swing")
        elif temp_range <= 5:
            score += 5
            reasons.append("stable daily temperatures")

    if score > 100:
        score = 100
    if score < 10:
        score = 10

    if score >= 75:
        level = "High"
        reason = "Conditions are stable and the forecast has stronger confidence."
    elif score >= 50:
        level = "Moderate"
        reason = "Forecast confidence is moderate; keep an eye on changing weather conditions."
    else:
        level = "Low"
        reason = "Forecast confidence is lower due to variable conditions; expect possible changes."

    if reasons:
        reason = f"{reason} Based on {', '.join(reasons)}."

    return {
        "level": level,
        "score": score,
        "reason": reason
    }

async def get_location_from_city(city_name: str):
    url = f"https://geocoding-api.open-meteo.com/v1/search?name={city_name}&count=1&language=en&format=json"
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        if response.status_code == 200:
            data = response.json()
            if "results" in data and len(data["results"]) > 0:
                result = data["results"][0]
                return {
                    "lat": result["latitude"],
                    "lon": result["longitude"],
                    "city": result["name"],
                    "country": result.get("country", "")
                }
    return None

@app.get("/api/locations")
async def search_locations(query: str = None):
    if not query:
        return {"results": []}

    url = f"https://geocoding-api.open-meteo.com/v1/search?name={query}&count=10&language=en&format=json"
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(url)
        if response.status_code == 200:
            data = response.json()
            results = []
            for item in data.get("results", []):
                results.append({
                    "name": item.get("name", ""),
                    "admin1": item.get("admin1", ""),
                    "country": item.get("country", ""),
                    "latitude": item.get("latitude"),
                    "longitude": item.get("longitude"),
                })
            return {"results": results}

    return {"results": []}

@app.get("/api/weather")
async def get_weather(request: Request, city: str = None, lat: float = None, lon: float = None):
    if lat is not None and lon is not None:
        location = {
            "lat": lat,
            "lon": lon,
            "city": city if city else "Selected Location",
            "country": ""
        }
    elif city:
        location = await get_location_from_city(city)
        if not location:
            # Fallback if city not found
            client_ip = request.client.host if request.client else None
            location = await get_location_from_ip(client_ip)
    else:
        # 1. Get client IP
        client_ip = request.client.host if request.client else None
        # 2. Get location based on IP
        location = await get_location_from_ip(client_ip)
    
    # 3. Get weather for location
    weather_data = await get_weather_data(location["lat"], location["lon"])
    
    # 4. Generate insights and confidence
    insights = generate_ai_insights(weather_data)
    confidence = compute_forecast_confidence(weather_data)
    
    return {
        "location": location,
        "weather": weather_data,
        "insights": insights,
        "forecast_confidence": confidence
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
