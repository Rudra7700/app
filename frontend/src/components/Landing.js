import React from 'react';
import { Link } from 'react-router-dom';

const Landing = () => {
  return (
    <div className="landing-page">
      {/* Hero Section */}
      <div className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">
            <span>🚁 Powered by AI</span>
          </div>
          
          <h1 className="hero-title">
            IntelliSpray Voice
            <span className="gradient-text">AI Assistant</span>
          </h1>
          
          <p className="hero-subtitle">
            Revolutionizing farming with intelligent voice control. 
            Manage crops, control drones, and get expert advice - all through natural conversation 
            in English and Hindi.
          </p>
          
          <div className="hero-actions">
            <Link to="/voice" className="btn btn-primary btn-lg">
              🎙️ Start Voice Assistant
            </Link>
            <Link to="/dashboard" className="btn btn-outline btn-lg">
              📊 View Dashboard
            </Link>
          </div>
          
          <div className="hero-features">
            <div className="feature-item">
              <span className="feature-icon">🗣️</span>
              <span>Voice Control</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🛡️</span>
              <span>Safety First</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">🌐</span>
              <span>Multilingual</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">📱</span>
              <span>Offline Ready</span>
            </div>
          </div>
        </div>
        
        <div className="hero-visual">
          <div className="drone-animation">
            🚁
          </div>
          <div className="farm-bg">🌾</div>
        </div>
      </div>
      
      {/* Features Section */}
      <div className="features-section">
        <div className="container">
          <h2 className="section-title">Core Capabilities</h2>
          
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-header">
                <span className="feature-icon-lg">🔍</span>
                <h3>Crop Scanning</h3>
              </div>
              <p>Voice-controlled drone scanning for disease detection and health monitoring</p>
              <div className="feature-commands">
                <code>"Hey Intelli, scan the north field"</code>
              </div>
            </div>
            
            <div className="feature-card">
              <div className="feature-header">
                <span className="feature-icon-lg">💨</span>
                <h3>Smart Spraying</h3>
              </div>
              <p>Safety-first pesticide application with environmental checks and confirmations</p>
              <div className="feature-commands">
                <code>"Spray targeted pesticide on infected zone"</code>
              </div>
            </div>
            
            <div className="feature-card">
              <div className="feature-header">
                <span className="feature-icon-lg">🗺️</span>
                <h3>Mission Planning</h3>
              </div>
              <p>Intelligent drone mission planning with flight path optimization</p>
              <div className="feature-commands">
                <code>"Plan drone mission to map south field"</code>
              </div>
            </div>
            
            <div className="feature-card">
              <div className="feature-header">
                <span className="feature-icon-lg">💰</span>
                <h3>Market Intelligence</h3>
              </div>
              <p>Real-time mandi prices and marketplace operations via voice</p>
              <div className="feature-commands">
                <code>"What's the wheat price today?"</code>
              </div>
            </div>
            
            <div className="feature-card">
              <div className="feature-header">
                <span className="feature-icon-lg">🧮</span>
                <h3>Dose Calculator</h3>
              </div>
              <p>Automated pesticide dosage calculation with safety guidelines</p>
              <div className="feature-commands">
                <code>"How much pesticide for 2 acres?"</code>
              </div>
            </div>
            
            <div className="feature-card">
              <div className="feature-header">
                <span className="feature-icon-lg">👨‍🌾</span>
                <h3>Expert Advice</h3>
              </div>
              <p>AI-powered agricultural guidance and troubleshooting support</p>
              <div className="feature-commands">
                <code>"मेरी फसल में कीट लग गए हैं"</code>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Safety Section */}
      <div className="safety-section">
        <div className="container">
          <div className="safety-content">
            <div className="safety-text">
              <h2>Safety-First Design</h2>
              <p className="safety-subtitle">
                Every operation prioritizes farmer safety and environmental protection
              </p>
              
              <div className="safety-features">
                <div className="safety-item">
                  <span className="safety-icon">✓</span>
                  <div>
                    <strong>Environmental Checks</strong>
                    <p>Wind speed, humidity, and weather validation before operations</p>
                  </div>
                </div>
                
                <div className="safety-item">
                  <span className="safety-icon">✓</span>
                  <div>
                    <strong>Explicit Confirmations</strong>
                    <p>Voice confirmation required for all hazardous operations</p>
                  </div>
                </div>
                
                <div className="safety-item">
                  <span className="safety-icon">✓</span>
                  <div>
                    <strong>Regulatory Compliance</strong>
                    <p>Automatic PHI checks and pesticide approval validation</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="safety-visual">
              <div className="safety-badge">
                <span className="safety-badge-text">🛡️ Safety Certified</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* CTA Section */}
      <div className="cta-section">
        <div className="container">
          <h2>Ready to Transform Your Farming?</h2>
          <p>Start using voice commands to manage your crops, control drones, and boost productivity</p>
          
          <div className="cta-actions">
            <Link to="/voice" className="btn btn-primary btn-xl">
              🎙️ Launch Voice Assistant
            </Link>
          </div>
        </div>
      </div>
      
      <style jsx>{`
        .landing-page {
          min-height: 100vh;
        }
        
        .hero-section {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 5%;
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #f0fdf4 100%);
          position: relative;
          overflow: hidden;
        }
        
        .hero-content {
          flex: 1;
          max-width: 600px;
          z-index: 2;
        }
        
        .hero-badge {
          display: inline-block;
          background: rgba(59, 130, 246, 0.1);
          color: #3b82f6;
          padding: 8px 16px;
          border-radius: 25px;
          font-size: 14px;
          font-weight: 500;
          margin-bottom: 24px;
          border: 1px solid rgba(59, 130, 246, 0.2);
        }
        
        .hero-title {
          font-family: 'Space Grotesk', sans-serif;
          font-size: clamp(2.5rem, 5vw, 4rem);
          font-weight: 700;
          line-height: 1.1;
          margin-bottom: 20px;
          color: #1f2937;
        }
        
        .gradient-text {
          background: linear-gradient(135deg, #3b82f6 0%, #059669 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          display: block;
        }
        
        .hero-subtitle {
          font-size: 1.25rem;
          color: #6b7280;
          margin-bottom: 32px;
          line-height: 1.6;
        }
        
        .hero-actions {
          display: flex;
          gap: 16px;
          margin-bottom: 40px;
          flex-wrap: wrap;
        }
        
        .btn-lg {
          padding: 16px 32px;
          font-size: 16px;
        }
        
        .btn-xl {
          padding: 20px 40px;
          font-size: 18px;
        }
        
        .hero-features {
          display: flex;
          gap: 24px;
          flex-wrap: wrap;
        }
        
        .feature-item {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
          font-weight: 500;
          color: #374151;
        }
        
        .feature-icon {
          font-size: 16px;
        }
        
        .hero-visual {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          min-height: 400px;
        }
        
        .drone-animation {
          font-size: 8rem;
          animation: float 6s ease-in-out infinite;
          z-index: 2;
        }
        
        .farm-bg {
          position: absolute;
          font-size: 12rem;
          opacity: 0.1;
          animation: sway 8s ease-in-out infinite;
        }
        
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33% { transform: translateY(-20px) rotate(5deg); }
          66% { transform: translateY(10px) rotate(-3deg); }
        }
        
        @keyframes sway {
          0%, 100% { transform: rotate(-2deg); }
          50% { transform: rotate(2deg); }
        }
        
        .features-section {
          padding: 80px 0;
          background: white;
        }
        
        .container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 20px;
        }
        
        .section-title {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 2.5rem;
          font-weight: 600;
          text-align: center;
          margin-bottom: 60px;
          color: #1f2937;
        }
        
        .features-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
          gap: 30px;
        }
        
        .feature-card {
          background: rgba(255, 255, 255, 0.9);
          border-radius: 20px;
          padding: 30px;
          border: 1px solid rgba(0, 0, 0, 0.05);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .feature-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
        }
        
        .feature-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 16px;
        }
        
        .feature-icon-lg {
          font-size: 2.5rem;
        }
        
        .feature-header h3 {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
        }
        
        .feature-card p {
          color: #6b7280;
          margin-bottom: 16px;
          line-height: 1.6;
        }
        
        .feature-commands {
          background: #f8fafc;
          padding: 12px;
          border-radius: 8px;
          border-left: 4px solid #3b82f6;
        }
        
        .feature-commands code {
          font-family: 'Fira Code', monospace;
          font-size: 14px;
          color: #3b82f6;
          font-weight: 500;
        }
        
        .safety-section {
          padding: 80px 0;
          background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%);
        }
        
        .safety-content {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 60px;
          align-items: center;
        }
        
        .safety-subtitle {
          font-size: 1.25rem;
          color: #6b7280;
          margin-bottom: 40px;
        }
        
        .safety-features {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        
        .safety-item {
          display: flex;
          gap: 16px;
          align-items: flex-start;
        }
        
        .safety-icon {
          width: 24px;
          height: 24px;
          background: #059669;
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          font-weight: 600;
          flex-shrink: 0;
        }
        
        .safety-visual {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .safety-badge {
          background: rgba(5, 150, 105, 0.1);
          border: 2px solid #059669;
          border-radius: 20px;
          padding: 40px;
          text-align: center;
        }
        
        .safety-badge-text {
          font-size: 1.5rem;
          font-weight: 600;
          color: #059669;
        }
        
        .cta-section {
          padding: 80px 0;
          background: linear-gradient(135deg, #1f2937 0%, #374151 100%);
          color: white;
          text-align: center;
        }
        
        .cta-section h2 {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 2.5rem;
          font-weight: 600;
          margin-bottom: 20px;
        }
        
        .cta-section p {
          font-size: 1.25rem;
          color: #d1d5db;
          margin-bottom: 40px;
        }
        
        .cta-actions {
          display: flex;
          justify-content: center;
        }
        
        @media (max-width: 768px) {
          .hero-section {
            flex-direction: column;
            text-align: center;
            padding: 40px 20px;
          }
          
          .safety-content {
            grid-template-columns: 1fr;
            gap: 40px;
            text-align: center;
          }
          
          .features-grid {
            grid-template-columns: 1fr;
          }
          
          .hero-actions {
            justify-content: center;
          }
        }
      `}</style>
    </div>
  );
};

export default Landing;