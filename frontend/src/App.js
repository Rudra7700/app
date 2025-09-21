import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './App.css';
import VoiceAssistant from './components/VoiceAssistant';
import Dashboard from './components/Dashboard';
import Landing from './components/Landing';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

function App() {
  const [isListening, setIsListening] = useState(false);
  const [wakeWordDetected, setWakeWordDetected] = useState(false);
  const recognitionRef = useRef(null);

  // Wake word detection setup
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        
        // Wake word detection ("hey intelli" or Hindi equivalent)
        if (transcript.includes('hey intelli') || transcript.includes('इंटेली') || transcript.includes('intelli')) {
          setWakeWordDetected(true);
          setIsListening(false);
          
          // Auto-reset wake word after 30 seconds
          setTimeout(() => setWakeWordDetected(false), 30000);
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Start/stop wake word listening
  const toggleWakeWordListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route 
            path="/voice" 
            element={
              <VoiceAssistant 
                wakeWordDetected={wakeWordDetected}
                setWakeWordDetected={setWakeWordDetected}
              />
            } 
          />
          <Route 
            path="/dashboard" 
            element={
              <Dashboard 
                wakeWordDetected={wakeWordDetected}
                setWakeWordDetected={setWakeWordDetected}
              />
            } 
          />
        </Routes>
        
        {/* Global wake word control */}
        <div className="wake-word-control">
          <button
            onClick={toggleWakeWordListening}
            className={`wake-btn ${isListening ? 'listening' : ''}`}
            title="Toggle wake word detection"
          >
            {isListening ? '🎙️ Listening...' : '🔇 Start Listening'}
          </button>
          
          {wakeWordDetected && (
            <div className="wake-word-indicator">
              🟢 Wake word detected! Voice assistant ready
            </div>
          )}
        </div>
      </BrowserRouter>
    </div>
  );
}

export default App;