import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { Cloud, Droplets, Wind, Thermometer, Loader2, Sparkles, MapPin, Search, ChevronDown, Check, X } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { INDIAN_STATES, KARNATAKA_DISTRICTS } from './locations';

function App() {
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentLocation, setCurrentLocation] = useState({ name: 'Davanagere', lat: 14.31, lon: 75.58 });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionError, setSuggestionError] = useState(null);
  const dropdownRef = useRef(null);

  const apiBase = 'https://ai-weather-forecasting-w0zh.onrender.com/api';
  
  const fetchWeather = async (locOrQuery) => {
    setLoading(true);
    setError(null);

    try {
      let url = `${apiBase}/weather`;

      if (typeof locOrQuery === 'string' && locOrQuery.trim()) {
        url += `?city=${encodeURIComponent(locOrQuery.trim())}`;
      } else if (locOrQuery && locOrQuery.lat != null && locOrQuery.lon != null) {
        url += `?city=${encodeURIComponent(locOrQuery.name || '')}&lat=${locOrQuery.lat}&lon=${locOrQuery.lon}`;
      }

      const response = await axios.get(url);
      setWeatherData(response.data);

      if (response.data?.location?.city) {
        setCurrentLocation({
          name: `${response.data.location.city}${response.data.location.country ? ', ' + response.data.location.country : ''}`,
          lat: response.data.location.lat,
          lon: response.data.location.lon,
        });
      }
    } catch (err) {
      console.error('Weather fetch error:', err);
      setError('Failed to fetch weather data. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(currentLocation);
  }, []);

  useEffect(() => {
    const query = searchTerm.trim();

    if (!query) {
      setSuggestions([]);
      setSuggestionError(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSuggestionLoading(true);
      setSuggestionError(null);

      try {
        const response = await axios.get(`${apiBase}/locations`, {
          params: { query },
        });
        const results = response.data.results || [];
        setSuggestions(results.map((item) => ({
          name: item.name,
          admin1: item.admin1,
          country: item.country,
          lat: item.latitude,
          lon: item.longitude,
        })));
      } catch (err) {
        console.error('Location suggestion error:', err);
        setSuggestionError('Unable to load location suggestions.');
        setSuggestions([]);
      } finally {
        setSuggestionLoading(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelectLocation = (loc) => {
    setCurrentLocation({ name: `${loc.name}${loc.country ? ', ' + loc.country : ''}`, lat: loc.lat, lon: loc.lon });
    setDropdownOpen(false);
    setSearchTerm(loc.name);
    setSuggestions([]);
    fetchWeather(loc);
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const query = searchTerm.trim();
    if (!query) return;
    setDropdownOpen(false);
    setSuggestions([]);
    fetchWeather(query);
  };

  const filteredDistricts = KARNATAKA_DISTRICTS.filter(loc =>
    loc.name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const filteredStates = INDIAN_STATES.filter(loc =>
    loc.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading && !weatherData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
      </div>
    );
  }

  const { location, weather, insights, forecast_confidence: forecastConfidence } = weatherData || {};
  const current = weather?.current_weather;
  const daily = weather?.daily;

  const getConfidenceColor = (level) => {
    if (level === 'High') return 'bg-emerald-400';
    if (level === 'Moderate') return 'bg-amber-400';
    return 'bg-rose-400';
  };
  
  // Format chart data
  const chartData = daily?.time?.map((time, index) => ({
    name: new Date(time).toLocaleDateString('en-US', { weekday: 'short' }),
    max: daily.temperature_2m_max[index],
    min: daily.temperature_2m_min[index],
  })).slice(0, 7) || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
              AI Weather Forecaster
            </h1>
            {location && (
              <p className="text-slate-400 mt-1 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                {location.city}, {location.country}
              </p>
            )}
          </div>

          {/* Location Selector Dropdown */}
          <div ref={dropdownRef} className="relative w-full md:w-80">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="w-full flex items-center justify-between gap-2 px-4 py-2.5 bg-white/10 border border-white/20 hover:bg-white/15 active:bg-white/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-50 placeholder-slate-400 backdrop-blur-md transition-all duration-200"
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <MapPin className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                <span className="truncate font-medium">{currentLocation?.name || 'Select Location'}</span>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-250 shrink-0 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-full bg-slate-900/95 border border-slate-700/50 rounded-2xl shadow-2xl backdrop-blur-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                {/* Search Input */}
                <form onSubmit={handleSearchSubmit} className="p-3 border-b border-white/10 relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search any city, state, or country..."
                    className="w-full pl-9 pr-8 py-1.5 bg-white/5 border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-slate-50 placeholder-slate-400"
                    autoFocus
                  />
                  <Search className="absolute left-6 top-5 w-4 h-4 text-slate-400" />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      type="button"
                      className="absolute right-6 top-5 text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </form>

                {/* Dropdown Scrollable List */}
                <div className="max-h-72 overflow-y-auto custom-scrollbar py-2">
                  {searchTerm.trim() ? (
                    <div>
                      <div className="px-4 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-400 bg-white/5 mb-1">
                        Live location suggestions
                      </div>
                      {suggestionLoading ? (
                        <div className="px-4 py-6 text-center text-sm text-slate-400">Loading suggestions...</div>
                      ) : suggestionError ? (
                        <div className="px-4 py-6 text-center text-sm text-red-300">{suggestionError}</div>
                      ) : suggestions.length > 0 ? (
                        suggestions.map((loc, idx) => {
                          const label = `${loc.name}${loc.admin1 ? ', ' + loc.admin1 : ''}${loc.country ? ', ' + loc.country : ''}`;
                          return (
                            <button
                              key={`${loc.name}-${idx}`}
                              onClick={() => handleSelectLocation({ name: label, lat: loc.lat, lon: loc.lon, country: loc.country })}
                              className="w-full text-left px-4 py-2 text-sm text-slate-300 hover:bg-white/5 transition-colors"
                            >
                              <span>{label}</span>
                            </button>
                          );
                        })
                      ) : (
                        <div className="px-4 py-6 text-center text-sm text-slate-500">
                          No matching locations found. Try another city, state, or country.
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Category: Karnataka Districts */}
                      {filteredDistricts.length > 0 && (
                        <div>
                          <div className="px-4 py-1 text-xs font-semibold uppercase tracking-wider text-emerald-400 bg-white/5 mb-1">
                            Karnataka Districts
                          </div>
                          {filteredDistricts.map((loc) => (
                            <button
                              key={loc.name}
                              onClick={() => handleSelectLocation(loc)}
                              className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between hover:bg-white/5 transition-colors ${
                                currentLocation?.name === loc.name ? 'text-blue-400 font-semibold bg-blue-500/10' : 'text-slate-300'
                              }`}
                            >
                              <span>{loc.name}</span>
                              {currentLocation?.name === loc.name && <Check className="w-4 h-4 text-blue-400" />}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Category: Indian States & UTs */}
                      {filteredStates.length > 0 && (
                        <div className={filteredDistricts.length > 0 ? 'mt-3' : ''}>
                          <div className="px-4 py-1 text-xs font-semibold uppercase tracking-wider text-blue-400 bg-white/5 mb-1">
                            Indian States & UTs
                          </div>
                          {filteredStates.map((loc) => (
                            <button
                              key={loc.name}
                              onClick={() => handleSelectLocation(loc)}
                              className={`w-full text-left px-4 py-2 text-sm flex items-center justify-between hover:bg-white/5 transition-colors ${
                                currentLocation?.name === loc.name ? 'text-blue-400 font-semibold bg-blue-500/10' : 'text-slate-300'
                              }`}
                            >
                              <span>{loc.name}</span>
                              {currentLocation?.name === loc.name && <Check className="w-4 h-4 text-blue-400" />}
                            </button>
                          ))}
                        </div>
                      )}

                      {filteredDistricts.length === 0 && filteredStates.length === 0 && (
                        <div className="px-4 py-6 text-center text-sm text-slate-500">
                          No locations found
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 p-4 rounded-2xl text-center text-red-200">
            {error}
          </div>
        )}

        {loading && weatherData ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
          </div>
        ) : weatherData ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Main Weather Card */}
            <div className="lg:col-span-1 bg-white/10 backdrop-blur-md border border-white/20 shadow-xl rounded-3xl p-8 relative overflow-hidden group hover:border-blue-500/50 transition-colors duration-500">
              <div className="absolute top-0 right-0 p-8 opacity-20 transform group-hover:scale-110 transition-transform duration-700">
                <Cloud className="w-32 h-32" />
              </div>
              <div className="relative z-10">
                <p className="text-lg font-medium text-blue-300 mb-2">Current Conditions</p>
                <div className="flex items-end gap-4 mb-8">
                  <span className="text-7xl font-bold tracking-tighter">{current?.temperature}°C</span>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                    <Wind className="w-6 h-6 text-emerald-400" />
                    <div>
                      <p className="text-sm text-slate-400">Wind Speed</p>
                      <p className="font-semibold">{current?.windspeed} km/h</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                    <Thermometer className="w-6 h-6 text-rose-400" />
                    <div>
                      <p className="text-sm text-slate-400">Wind Direction</p>
                      <p className="font-semibold">{current?.winddirection}°</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Insights & Chart */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* Forecast Confidence Card */}
              <div className="bg-white/10 backdrop-blur-md border border-white/20 shadow-xl rounded-3xl p-8 border-emerald-500/30">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-semibold">Forecast Confidence</h2>
                </div>
                {forecastConfidence ? (
                  <>
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <div>
                        <p className="text-sm text-slate-400">Confidence Level</p>
                        <p className="text-2xl font-semibold text-slate-100">{forecastConfidence.level}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-slate-400">Score</p>
                        <p className="text-2xl font-semibold text-slate-100">{forecastConfidence.score}%</p>
                      </div>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-700 overflow-hidden mb-4">
                      <div
                        className={`${getConfidenceColor(forecastConfidence.level)} h-full rounded-full`}
                        style={{ width: `${forecastConfidence.score}%` }}
                      />
                    </div>
                    <p className="text-slate-300 leading-relaxed">{forecastConfidence.reason}</p>
                  </>
                ) : (
                  <p className="text-slate-300">No confidence estimate available for this forecast.</p>
                )}
              </div>

              {/* AI Insights Card */}
              <div className="bg-white/10 backdrop-blur-md border border-white/20 shadow-xl rounded-3xl p-8 border-indigo-500/30">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-semibold">AI Generated Insights</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {insights && insights.map((insight, idx) => (
                    <div key={idx} className="p-4 rounded-2xl bg-gradient-to-br from-white/5 to-white/0 border border-white/10 hover:border-indigo-400/50 transition-colors">
                      <p className="text-slate-200 leading-relaxed">{insight}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Forecast Chart */}
              <div className="bg-white/10 backdrop-blur-md border border-white/20 shadow-xl rounded-3xl p-8">
                <h2 className="text-xl font-semibold mb-6 flex items-center gap-3">
                  <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                    <Droplets className="w-6 h-6" />
                  </span>
                  7-Day Temperature Forecast
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <XAxis dataKey="name" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#f8fafc' }}
                        itemStyle={{ color: '#f8fafc' }}
                      />
                      <Line type="monotone" dataKey="max" stroke="#f43f5e" strokeWidth={3} dot={{ fill: '#f43f5e', r: 4 }} name="Max Temp" />
                      <Line type="monotone" dataKey="min" stroke="#3b82f6" strokeWidth={3} dot={{ fill: '#3b82f6', r: 4 }} name="Min Temp" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default App;
