import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const VoiceAssistant = ({ wakeWordDetected, setWakeWordDetected }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [conversation, setConversation] = useState([]);
  const [language, setLanguage] = useState('english');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastIntent, setLastIntent] = useState('');
  const [safetyWarning, setSafetyWarning] = useState('');
  const [requiresConfirmation, setRequiresConfirmation] = useState(false);
  const [sessionId, setSessionId] = useState('');
  
  const recognitionRef = useRef(null);
  const synthRef = useRef(null);

  // Initialize session on component mount
  useEffect(() => {
    initializeSession();
    initializeSpeechSynthesis();
  }, []);

  // Auto-start listening when wake word detected
  useEffect(() => {
    if (wakeWordDetected && !isListening) {
      startListening();
    }
  }, [wakeWordDetected, isListening]);

  const initializeSession = async () => {
    try {
      const response = await axios.post(`${BACKEND_URL}/api/chat/start`, null, {
        params: { farmer_id: 'farmer_001', language }
      });
      setSessionId(response.data.session_id);
    } catch (error) {
      console.error('Failed to initialize session:', error);
    }
  };

  const initializeSpeechSynthesis = () => {
    if ('speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    }
  };

  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech recognition not supported in this browser');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognition();
    
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = true;
    recognitionRef.current.lang = language === 'hindi' ? 'hi-IN' : 'en-US';

    recognitionRef.current.onstart = () => {
      setIsListening(true);
      setTranscript('');
    };

    recognitionRef.current.onresult = (event) => {
      const current = event.resultIndex;
      const transcriptText = event.results[current][0].transcript;
      setTranscript(transcriptText);

      if (event.results[current].isFinal) {
        processVoiceCommand(transcriptText);
      }
    };

    recognitionRef.current.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognitionRef.current.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  const processVoiceCommand = async (text) => {
    if (!text.trim()) return;

    setIsProcessing(true);
    
    try {
      // Add user message to conversation
      const userMessage = {
        id: Date.now().toString(),
        role: 'user',
        text: text,
        timestamp: new Date()
      };
      
      setConversation(prev => [...prev, userMessage]);

      // Process command via API
      const response = await axios.post(`${BACKEND_URL}/api/voice/process`, {
        text: text,
        language: language
      });

      const assistantMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: response.data.text,
        intent: response.data.intent,
        timestamp: new Date()
      };

      setConversation(prev => [...prev, assistantMessage]);
      setResponse(response.data.text);
      setLastIntent(response.data.intent);
      setRequiresConfirmation(response.data.requires_confirmation);
      setSafetyWarning(response.data.safety_warning || '');

      // Speak the response
      speakText(response.data.text);

    } catch (error) {
      console.error('Error processing voice command:', error);
      const errorMessage = language === 'hindi' 
        ? 'कुछ गलत हुआ है। कृपया पुनः प्रयास करें।'
        : 'Something went wrong. Please try again.';
      
      setResponse(errorMessage);
      speakText(errorMessage);
    }

    setIsProcessing(false);
    setTranscript('');
    
    // Reset wake word detection
    if (wakeWordDetected) {
      setWakeWordDetected(false);
    }
  };

  const speakText = (text) => {
    if (!synthRef.current || !text) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'hindi' ? 'hi-IN' : 'en-US';
    utterance.rate = 0.9;
    utterance.pitch = 1.0;

    // Try to find appropriate voice
    const voices = synthRef.current.getVoices();
    const preferredVoice = voices.find(voice => 
      voice.lang.startsWith(language === 'hindi' ? 'hi' : 'en')
    );
    
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    synthRef.current.speak(utterance);
  };

  const handleConfirmation = (confirmed) => {
    const confirmText = confirmed 
      ? (language === 'hindi' ? 'हाँ, जारी रखें' : 'Yes, proceed')
      : (language === 'hindi' ? 'नहीं, रद्द करें' : 'No, cancel');
    
    processVoiceCommand(`${confirmText} - ${lastIntent}`);
    setRequiresConfirmation(false);
    setSafetyWarning('');
  };

  const clearConversation = () => {
    setConversation([]);
    setResponse('');
    setTranscript('');
    setSafetyWarning('');
    setRequiresConfirmation(false);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="voice-assistant">
      <div className="voice-header">
        <div className="header-info">
          <h1>🎙️ IntelliSpray Voice Assistant</h1>
          <p className="header-subtitle">
            {language === 'hindi' 
              ? 'बोलकर अपनी कृषि का प्रबंधन करें'
              : 'Manage your farming with voice commands'
            }
          </p>
        </div>
        
        <div className="header-controls">
          <select 
            value={language} 
            onChange={(e) => setLanguage(e.target.value)}
            className="language-select"
          >
            <option value="english">🇺🇸 English</option>
            <option value="hindi">🇮🇳 हिंदी</option>
          </select>
          
          <button onClick={clearConversation} className="btn btn-outline">
            🗑️ Clear
          </button>
        </div>
      </div>

      {/* Wake word status */}
      {wakeWordDetected && (
        <div className="wake-word-status">
          <span className="wake-indicator">🟢</span>
          {language === 'hindi' 
            ? 'वॉइस असिस्टेंट सक्रिय - आप बोल सकते हैं'
            : 'Voice Assistant Active - You can speak now'
          }
        </div>
      )}

      {/* Safety Warning */}
      {safetyWarning && (
        <div className="safety-alert">
          <div className="alert-icon">⚠️</div>
          <div className="alert-content">
            <h4>Safety Warning</h4>
            <p>{safetyWarning}</p>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {requiresConfirmation && (
        <div className="confirmation-dialog">
          <div className="dialog-content">
            <h4>
              {language === 'hindi' 
                ? '⚠️ पुष्टि आवश्यक'
                : '⚠️ Confirmation Required'
              }
            </h4>
            <p>
              {language === 'hindi'
                ? 'यह ऑपरेशन खतरनाक हो सकता है। क्या आप जारी रखना चाहते हैं?'
                : 'This operation may be hazardous. Do you want to proceed?'
              }
            </p>
            <div className="dialog-actions">
              <button 
                onClick={() => handleConfirmation(true)} 
                className="btn btn-danger"
              >
                {language === 'hindi' ? '✓ हाँ' : '✓ Yes'}
              </button>
              <button 
                onClick={() => handleConfirmation(false)} 
                className="btn btn-outline"
              >
                {language === 'hindi' ? '✗ नहीं' : '✗ No'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Voice Controls */}
      <div className="voice-controls">
        <div className="voice-status">
          {isListening && (
            <div className="listening-indicator">
              <div className="voice-visualizer">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="voice-bar"></div>
                ))}
              </div>
              <span className="status-text">
                {language === 'hindi' ? 'सुन रहा हूं...' : 'Listening...'}
              </span>
            </div>
          )}
          
          {isProcessing && (
            <div className="processing-indicator">
              <div className="loading-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
              <span className="status-text">
                {language === 'hindi' ? 'प्रोसेसिंग...' : 'Processing...'}
              </span>
            </div>
          )}
          
          {transcript && (
            <div className="transcript-display">
              <span className="transcript-label">
                {language === 'hindi' ? 'आप बोले:' : 'You said:'}
              </span>
              <span className="transcript-text">"{transcript}"</span>
            </div>
          )}
        </div>

        <div className="control-buttons">
          <button
            onClick={isListening ? stopListening : startListening}
            className={`btn voice-btn ${isListening ? 'btn-danger' : 'btn-success'}`}
            disabled={isProcessing}
          >
            {isListening ? (
              <>🛑 {language === 'hindi' ? 'रोकें' : 'Stop'}</>
            ) : (
              <>🎙️ {language === 'hindi' ? 'सुनें' : 'Listen'}</>
            )}
          </button>
        </div>
      </div>

      {/* Conversation History */}
      <div className="conversation-container">
        <h3 className="conversation-title">
          {language === 'hindi' ? '💬 बातचीत' : '💬 Conversation'}
        </h3>
        
        <div className="conversation-history">
          {conversation.length === 0 ? (
            <div className="empty-conversation">
              <p>
                {language === 'hindi' 
                  ? 'अभी तक कोई बातचीत नहीं हुई है। "Hey Intelli" कहकर शुरू करें।'
                  : 'No conversation yet. Say "Hey Intelli" to get started.'
                }
              </p>
            </div>
          ) : (
            conversation.map((msg) => (
              <div key={msg.id} className={`message ${msg.role}`}>
                <div className="message-avatar">
                  {msg.role === 'user' ? '👨‍🌾' : '🤖'}
                </div>
                <div className="message-content">
                  <div className="message-text">{msg.text}</div>
                  <div className="message-meta">
                    {msg.intent && (
                      <span className="intent-tag">{msg.intent}</span>
                    )}
                    <span className="message-time">{formatTime(msg.timestamp)}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Quick Commands */}
      <div className="quick-commands">
        <h4>
          {language === 'hindi' ? '🚀 त्वरित कमांड' : '🚀 Quick Commands'}
        </h4>
        <div className="commands-grid">
          {language === 'hindi' ? [
            '"उत्तरी खेत को स्कैन करें"',
            '"गेहूं की आज की कीमत क्या है?"',
            '"2 एकड़ के लिए कितना कीटनाशक?"',
            '"मौसम की जांच करें"'
          ] : [
            '"Scan the north field"',
            '"What\'s the wheat price today?"',
            '"How much pesticide for 2 acres?"',
            '"Check weather conditions"'
          ].map((cmd, index) => (
            <button
              key={index}
              onClick={() => processVoiceCommand(cmd.replace(/"/g, ''))}
              className="command-btn"
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>

      <style jsx>{`
        .voice-assistant {
          max-width: 800px;
          margin: 0 auto;
          padding: 20px;
          min-height: 100vh;
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
        }

        .voice-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid rgba(0, 0, 0, 0.05);
        }

        .header-info h1 {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 2rem;
          font-weight: 600;
          color: #1f2937;
          margin-bottom: 8px;
        }

        .header-subtitle {
          color: #6b7280;
          font-size: 1rem;
        }

        .header-controls {
          display: flex;
          gap: 12px;
          align-items: center;
        }

        .language-select {
          padding: 8px 12px;
          border: 2px solid rgba(0, 0, 0, 0.1);
          border-radius: 8px;
          background: white;
          font-size: 14px;
          cursor: pointer;
        }

        .wake-word-status {
          background: rgba(34, 197, 94, 0.1);
          border: 1px solid #22c55e;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 20px;
          display: flex;
          align-items: center;
          gap: 12px;
          font-weight: 500;
          color: #059669;
        }

        .wake-indicator {
          font-size: 1.2rem;
          animation: pulse 2s infinite;
        }

        .safety-alert {
          background: rgba(249, 115, 22, 0.1);
          border: 1px solid #f59e0b;
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 20px;
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }

        .alert-icon {
          font-size: 1.5rem;
          flex-shrink: 0;
        }

        .alert-content h4 {
          color: #d97706;
          margin-bottom: 4px;
          font-weight: 600;
        }

        .confirmation-dialog {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .dialog-content {
          background: white;
          border-radius: 16px;
          padding: 30px;
          max-width: 400px;
          width: 90%;
          text-align: center;
        }

        .dialog-content h4 {
          color: #dc2626;
          margin-bottom: 16px;
          font-size: 1.25rem;
          font-weight: 600;
        }

        .dialog-actions {
          display: flex;
          gap: 12px;
          justify-content: center;
          margin-top: 20px;
        }

        .voice-controls {
          background: white;
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 30px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .voice-status {
          margin-bottom: 20px;
          min-height: 60px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .listening-indicator,
        .processing-indicator {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
        }

        .status-text {
          font-weight: 500;
          color: #374151;
        }

        .transcript-display {
          text-align: center;
          padding: 16px;
          background: #f8fafc;
          border-radius: 12px;
        }

        .transcript-label {
          color: #6b7280;
          font-size: 14px;
          display: block;
          margin-bottom: 8px;
        }

        .transcript-text {
          color: #1f2937;
          font-weight: 500;
          font-style: italic;
        }

        .control-buttons {
          display: flex;
          justify-content: center;
        }

        .voice-btn {
          padding: 16px 32px;
          font-size: 18px;
          border-radius: 50px;
          font-weight: 600;
          min-width: 140px;
        }

        .conversation-container {
          background: white;
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 30px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .conversation-title {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
          margin-bottom: 20px;
        }

        .conversation-history {
          max-height: 400px;
          overflow-y: auto;
        }

        .empty-conversation {
          text-align: center;
          padding: 40px 20px;
          color: #6b7280;
        }

        .message {
          display: flex;
          gap: 12px;
          margin-bottom: 16px;
          align-items: flex-start;
        }

        .message.user {
          flex-direction: row-reverse;
        }

        .message-avatar {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.2rem;
          flex-shrink: 0;
        }

        .message.user .message-avatar {
          background: #dbeafe;
        }

        .message.assistant .message-avatar {
          background: #ecfdf5;
        }

        .message-content {
          flex: 1;
          min-width: 0;
        }

        .message.user .message-content {
          text-align: right;
        }

        .message-text {
          background: #f8fafc;
          padding: 12px 16px;
          border-radius: 12px;
          margin-bottom: 6px;
          line-height: 1.5;
        }

        .message.user .message-text {
          background: #dbeafe;
          color: #1e40af;
        }

        .message.assistant .message-text {
          background: #ecfdf5;
          color: #059669;
        }

        .message-meta {
          display: flex;
          gap: 8px;
          align-items: center;
          font-size: 12px;
          color: #6b7280;
        }

        .message.user .message-meta {
          justify-content: flex-end;
        }

        .intent-tag {
          background: rgba(59, 130, 246, 0.1);
          color: #3b82f6;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 10px;
          font-weight: 500;
        }

        .quick-commands {
          background: white;
          border-radius: 16px;
          padding: 24px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .quick-commands h4 {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.1rem;
          font-weight: 600;
          color: #1f2937;
          margin-bottom: 16px;
        }

        .commands-grid {
          display: grid;
          gap: 8px;
        }

        .command-btn {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 12px 16px;
          text-align: left;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.2s ease;
          color: #374151;
        }

        .command-btn:hover {
          background: #e2e8f0;
          border-color: #3b82f6;
          color: #3b82f6;
        }

        @media (max-width: 768px) {
          .voice-assistant {
            padding: 15px;
          }

          .voice-header {
            flex-direction: column;
            gap: 16px;
            align-items: stretch;
          }

          .header-controls {
            justify-content: space-between;
          }

          .dialog-content {
            margin: 20px;
            padding: 24px;
          }

          .message {
            margin-bottom: 12px;
          }

          .message-avatar {
            width: 32px;
            height: 32px;
            font-size: 1rem;
          }
        }
      `}</style>
    </div>
  );
};

export default VoiceAssistant;