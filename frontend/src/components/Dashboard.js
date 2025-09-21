import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const Dashboard = ({ wakeWordDetected, setWakeWordDetected }) => {
  const [farmContext, setFarmContext] = useState(null);
  const [droneStatus, setDroneStatus] = useState(null);
  const [weatherData, setWeatherData] = useState(null);
  const [mandiPrices, setMandiPrices] = useState([]);
  const [recentCommands, setRecentCommands] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
    
    // Refresh data every 30 seconds
    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      const [contextRes, droneRes, weatherRes, pricesRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/farm/context/farmer_001`),
        axios.get(`${BACKEND_URL}/api/drone/status/drone_001`),
        axios.get(`${BACKEND_URL}/api/weather/current`),
        axios.get(`${BACKEND_URL}/api/marketplace/prices`)
      ]);

      setFarmContext(contextRes.data);
      setDroneStatus(droneRes.data);
      setWeatherData(weatherRes.data);
      setMandiPrices(pricesRes.data.prices);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendDroneCommand = async (command) => {
    try {
      await axios.post(`${BACKEND_URL}/api/drone/command`, null, {
        params: { 
          drone_id: 'drone_001', 
          command,
          parameters: { field_id: 'field_001' }
        }
      });
      
      // Refresh drone status after command
      setTimeout(loadDashboardData, 1000);
      
    } catch (error) {
      alert(`Command failed: ${error.response?.data?.detail || error.message}`);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'idle': return '#22c55e';
      case 'scanning': return '#3b82f6';
      case 'spraying': return '#f59e0b';
      case 'charging': return '#8b5cf6';
      case 'maintenance': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getWeatherCondition = (temp, humidity, windSpeed) => {
    if (windSpeed > 15) return { text: 'High Wind', color: '#ef4444' };
    if (windSpeed > 10) return { text: 'Moderate Wind', color: '#f59e0b' };
    if (humidity < 30) return { text: 'Low Humidity', color: '#f59e0b' };
    return { text: 'Suitable', color: '#22c55e' };
  };

  if (loading) {
    return (
      <div className="dashboard loading-state">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const weatherCondition = weatherData ? getWeatherCondition(
    weatherData.temperature, 
    weatherData.humidity, 
    weatherData.wind_speed
  ) : { text: 'Unknown', color: '#6b7280' };

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <h1>🚁 IntelliSpray Dashboard</h1>
          <p className="header-subtitle">Farm Management & Voice Control Center</p>
        </div>
        
        <div className="header-actions">
          <Link to="/voice" className="btn btn-primary">
            🎙️ Voice Assistant
          </Link>
          <Link to="/" className="btn btn-outline">
            🏠 Home
          </Link>
        </div>
      </div>

      {/* Wake Word Status */}
      {wakeWordDetected && (
        <div className="wake-word-banner">
          <span className="wake-icon">🟢</span>
          <span>Voice Assistant Ready - You can give voice commands now</span>
          <button onClick={() => setWakeWordDetected(false)} className="close-btn">×</button>
        </div>
      )}

      {/* Main Dashboard Grid */}
      <div className="dashboard-grid">
        
        {/* Drone Status Card */}
        <div className="dashboard-card drone-card">
          <div className="card-header">
            <h3>🚁 Drone Status</h3>
            <div 
              className="status-dot" 
              style={{ backgroundColor: getStatusColor(droneStatus?.status) }}
            ></div>
          </div>
          
          <div className="drone-info">
            <div className="drone-metric">
              <span className="metric-label">Status</span>
              <span className="metric-value status-badge" style={{ 
                backgroundColor: `${getStatusColor(droneStatus?.status)}20`,
                color: getStatusColor(droneStatus?.status)
              }}>
                {droneStatus?.status || 'Unknown'}
              </span>
            </div>
            
            <div className="drone-metric">
              <span className="metric-label">Battery</span>
              <div className="battery-display">
                <div 
                  className="battery-fill" 
                  style={{ 
                    width: `${droneStatus?.battery_level || 0}%`,
                    backgroundColor: droneStatus?.battery_level > 30 ? '#22c55e' : '#ef4444'
                  }}
                ></div>
                <span className="battery-text">{droneStatus?.battery_level || 0}%</span>
              </div>
            </div>
            
            <div className="drone-metric">
              <span className="metric-label">Location</span>
              <span className="metric-value">
                {droneStatus?.location ? 
                  `${droneStatus.location.lat.toFixed(4)}, ${droneStatus.location.lng.toFixed(4)}` 
                  : 'Unknown'
                }
              </span>
            </div>
          </div>

          <div className="drone-controls">
            <button 
              onClick={() => sendDroneCommand('scan')}
              className="btn btn-primary btn-sm"
              disabled={droneStatus?.status !== 'idle'}
            >
              📸 Scan Field
            </button>
            <button 
              onClick={() => sendDroneCommand('return')}
              className="btn btn-outline btn-sm"
              disabled={droneStatus?.status === 'idle'}
            >
              🏠 Return Home
            </button>
          </div>
        </div>

        {/* Weather Card */}
        <div className="dashboard-card weather-card">
          <div className="card-header">
            <h3>🌤️ Weather Conditions</h3>
            <div 
              className="condition-badge"
              style={{ 
                backgroundColor: `${weatherCondition.color}20`,
                color: weatherCondition.color 
              }}
            >
              {weatherCondition.text}
            </div>
          </div>
          
          <div className="weather-metrics">
            <div className="weather-item">
              <span className="weather-icon">🌡️</span>
              <div className="weather-info">
                <span className="weather-label">Temperature</span>
                <span className="weather-value">{weatherData?.temperature || 0}°C</span>
              </div>
            </div>
            
            <div className="weather-item">
              <span className="weather-icon">💧</span>
              <div className="weather-info">
                <span className="weather-label">Humidity</span>
                <span className="weather-value">{weatherData?.humidity || 0}%</span>
              </div>
            </div>
            
            <div className="weather-item">
              <span className="weather-icon">💨</span>
              <div className="weather-info">
                <span className="weather-label">Wind Speed</span>
                <span className="weather-value">{weatherData?.wind_speed || 0} km/h</span>
              </div>
            </div>
          </div>
        </div>

        {/* Farm Context Card */}
        <div className="dashboard-card farm-card">
          <div className="card-header">
            <h3>🌾 Farm Context</h3>
          </div>
          
          <div className="farm-info">
            <div className="farm-item">
              <span className="farm-label">Current Field</span>
              <span className="farm-value">{farmContext?.current_field || 'Not selected'}</span>
            </div>
            
            <div className="farm-item">
              <span className="farm-label">Current Crop</span>
              <span className="farm-value">{farmContext?.current_crop || 'Not specified'}</span>
            </div>
            
            <div className="farm-item">
              <span className="farm-label">Language</span>
              <span className="farm-value">
                {farmContext?.preferred_language === 'hindi' ? '🇮🇳 Hindi' : '🇺🇸 English'}
              </span>
            </div>
            
            <div className="farm-item">
              <span className="farm-label">Last Scan</span>
              <span className="farm-value">
                {farmContext?.last_scan_results ? 
                  'Available' : 
                  'No recent scans'
                }
              </span>
            </div>
          </div>
        </div>

        {/* Market Prices Card */}
        <div className="dashboard-card market-card">
          <div className="card-header">
            <h3>📈 Mandi Prices</h3>
            <button onClick={loadDashboardData} className="refresh-btn">🔄</button>
          </div>
          
          <div className="prices-list">
            {mandiPrices.slice(0, 4).map((price, index) => (
              <div key={index} className="price-item">
                <div className="price-crop">
                  <span className="crop-name">{price.crop}</span>
                  <span className="crop-location">{price.location}</span>
                </div>
                <div className="price-value">₹{price.price}/{price.unit.replace('_', ' ')}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions Card */}
        <div className="dashboard-card actions-card">
          <div className="card-header">
            <h3>⚡ Quick Actions</h3>
          </div>
          
          <div className="quick-actions">
            <Link to="/voice" className="action-btn">
              <span className="action-icon">🎙️</span>
              <span className="action-text">Voice Commands</span>
            </Link>
            
            <button 
              onClick={() => sendDroneCommand('scan')}
              className="action-btn"
              disabled={droneStatus?.status !== 'idle'}
            >
              <span className="action-icon">📸</span>
              <span className="action-text">Scan Field</span>
            </button>
            
            <button className="action-btn">
              <span className="action-icon">📊</span>
              <span className="action-text">View Reports</span>
            </button>
            
            <button className="action-btn">
              <span className="action-icon">⚙️</span>
              <span className="action-text">Settings</span>
            </button>
          </div>
        </div>

        {/* Voice Commands Help */}
        <div className="dashboard-card help-card">
          <div className="card-header">
            <h3>💬 Voice Commands</h3>
          </div>
          
          <div className="commands-help">
            <p className="help-intro">Say "Hey Intelli" followed by:</p>
            <ul className="commands-list">
              <li>"Scan the north field"</li>
              <li>"Check weather conditions"</li>
              <li>"What's the wheat price today?"</li>
              <li>"How much pesticide for 2 acres?"</li>
              <li>"Plan drone mission for field 1"</li>
            </ul>
          </div>
        </div>
      </div>

      <style jsx>{`
        .dashboard {
          min-height: 100vh;
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
          padding: 20px;
        }

        .loading-state {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .loading-spinner {
          text-align: center;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #e2e8f0;
          border-top: 4px solid #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 16px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .dashboard-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid rgba(0, 0, 0, 0.05);
        }

        .header-content h1 {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 2.5rem;
          font-weight: 700;
          color: #1f2937;
          margin-bottom: 8px;
        }

        .header-subtitle {
          color: #6b7280;
          font-size: 1.1rem;
        }

        .header-actions {
          display: flex;
          gap: 12px;
        }

        .wake-word-banner {
          background: linear-gradient(135deg, #22c55e, #16a34a);
          color: white;
          padding: 16px 24px;
          border-radius: 12px;
          margin-bottom: 24px;
          display: flex;
          align-items: center;
          gap: 12px;
          font-weight: 500;
        }

        .wake-icon {
          font-size: 1.2rem;
          animation: pulse 2s infinite;
        }

        .close-btn {
          background: none;
          border: none;
          color: white;
          font-size: 1.5rem;
          cursor: pointer;
          margin-left: auto;
          padding: 0;
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: background-color 0.2s;
        }

        .close-btn:hover {
          background: rgba(255, 255, 255, 0.2);
        }

        .dashboard-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 24px;
        }

        .dashboard-card {
          background: rgba(255, 255, 255, 0.95);
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
          backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.2);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .dashboard-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          padding-bottom: 12px;
          border-bottom: 1px solid rgba(0, 0, 0, 0.06);
        }

        .card-header h3 {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.2rem;
          font-weight: 600;
          color: #1f2937;
          margin: 0;
        }

        .status-dot {
          width: 12px;
          height: 12px;
          border-radius: 50%;
        }

        .condition-badge, .status-badge {
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 500;
        }

        .refresh-btn {
          background: none;
          border: none;
          font-size: 1.2rem;
          cursor: pointer;
          padding: 4px;
          border-radius: 50%;
          transition: background-color 0.2s;
        }

        .refresh-btn:hover {
          background: rgba(0, 0, 0, 0.05);
        }

        /* Drone Card Specific Styles */
        .drone-info {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-bottom: 20px;
        }

        .drone-metric {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .metric-label {
          font-size: 14px;
          color: #6b7280;
          font-weight: 500;
        }

        .metric-value {
          font-size: 14px;
          font-weight: 600;
          color: #1f2937;
        }

        .battery-display {
          position: relative;
          width: 80px;
          height: 20px;
          background: #e5e7eb;
          border-radius: 10px;
          overflow: hidden;
        }

        .battery-fill {
          height: 100%;
          transition: width 0.3s ease;
        }

        .battery-text {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 600;
          color: white;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
        }

        .drone-controls {
          display: flex;
          gap: 8px;
        }

        .btn-sm {
          padding: 8px 16px;
          font-size: 13px;
        }

        /* Weather Card Specific Styles */
        .weather-metrics {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .weather-item {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .weather-icon {
          font-size: 1.5rem;
          width: 32px;
          text-align: center;
        }

        .weather-info {
          flex: 1;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .weather-label {
          font-size: 14px;
          color: #6b7280;
        }

        .weather-value {
          font-size: 16px;
          font-weight: 600;
          color: #1f2937;
        }

        /* Farm Card Specific Styles */
        .farm-info {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .farm-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 0;
        }

        .farm-label {
          font-size: 14px;
          color: #6b7280;
          font-weight: 500;
        }

        .farm-value {
          font-size: 14px;
          font-weight: 600;
          color: #1f2937;
        }

        /* Market Card Specific Styles */
        .prices-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .price-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px;
          background: #f8fafc;
          border-radius: 8px;
        }

        .price-crop {
          display: flex;
          flex-direction: column;
        }

        .crop-name {
          font-weight: 600;
          color: #1f2937;
          text-transform: capitalize;
        }

        .crop-location {
          font-size: 12px;
          color: #6b7280;
        }

        .price-value {
          font-weight: 600;
          color: #059669;
        }

        /* Actions Card Specific Styles */
        .quick-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        .action-btn {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
          text-decoration: none;
          color: inherit;
        }

        .action-btn:hover:not(:disabled) {
          background: #e2e8f0;
          border-color: #3b82f6;
          color: #3b82f6;
        }

        .action-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .action-icon {
          font-size: 1.5rem;
        }

        .action-text {
          font-size: 12px;
          font-weight: 500;
          text-align: center;
        }

        /* Help Card Specific Styles */
        .help-intro {
          color: #6b7280;
          margin-bottom: 12px;
          font-size: 14px;
        }

        .commands-list {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .commands-list li {
          padding: 8px 12px;
          background: #f8fafc;
          border-radius: 6px;
          margin-bottom: 6px;
          font-family: 'Fira Code', monospace;
          font-size: 13px;
          color: #374151;
          border-left: 3px solid #3b82f6;
        }

        @media (max-width: 768px) {
          .dashboard {
            padding: 15px;
          }

          .dashboard-header {
            flex-direction: column;
            gap: 16px;
            align-items: stretch;
          }

          .header-actions {
            justify-content: center;
          }

          .dashboard-grid {
            grid-template-columns: 1fr;
          }

          .quick-actions {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;