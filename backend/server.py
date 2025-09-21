from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Literal
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# LLM Integration
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models for Voice Assistant
class VoiceCommand(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    text: str
    language: str = "english"
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VoiceResponse(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    text: str
    audio_url: Optional[str] = None
    intent: Optional[str] = None
    confidence: float = 0.0
    requires_confirmation: bool = False
    safety_warning: Optional[str] = None

class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    role: Literal["user", "assistant"]
    text: str
    intent: Optional[str] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    farmer_id: str
    language: str = "english"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_active: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FarmContext(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    farmer_id: str
    current_field: Optional[str] = None
    current_crop: Optional[str] = None
    last_scan_results: Optional[Dict] = None
    preferred_language: str = "english"
    safety_preferences: Dict = Field(default_factory=dict)

class DroneStatus(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    drone_id: str
    status: Literal["idle", "scanning", "spraying", "returning", "charging", "maintenance"]
    battery_level: int
    location: Dict[str, float]
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WeatherData(BaseModel):
    temperature: float
    humidity: float
    wind_speed: float
    wind_direction: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Intent Classification System with improved keyword matching
FARMING_INTENTS = {
    "scan_crop": ["scan", "check crop", "examine", "inspect", "disease", "health", "स्कैन", "जांच", "फसल"],
    "request_spray": ["spray", "treatment", "pesticide apply", "control pest", "छिड़काव", "स्प्रे"],
    "plan_mission": ["plan", "mission", "flight", "map field", "survey", "योजना", "मिशन"],
    "book_drone": ["book drone", "schedule", "reserve", "ड्रोन बुक"],
    "show_mandi_price": ["mandi price", "market price", "rate", "cost", "what price", "मंडी भाव", "कीमत"],
    "list_crop_sale": ["sell crop", "list for sale", "crop market", "बेचना", "बिक्री"],
    "buy_pesticide": ["buy", "purchase", "order pesticide", "chemical", "खरीदना", "कीटनाशक"],
    "dose_calculator": ["dose", "calculate", "how much pesticide", "quantity", "मात्रा", "कितना"],
    "check_logs": ["log", "history", "record", "past", "previous", "इतिहास"],
    "ask_expert": ["expert", "help", "advice", "consultant", "guidance", "सलाह", "मदद"],
    "weather_check": ["weather", "temperature", "wind", "humidity", "conditions", "मौसम"],
    "safety_check": ["safe", "safety", "danger", "risk", "hazard", "सुरक्षा"]
}

# Safety checks for farming operations
async def perform_safety_check(operation: str, context: Dict) -> Dict:
    """Perform safety checks for farming operations"""
    safety_result = {
        "safe": True,
        "warnings": [],
        "requirements": []
    }
    
    # Simulate weather checks
    weather = await get_simulated_weather()
    
    if operation == "spray":
        if weather["wind_speed"] > 10:
            safety_result["safe"] = False
            safety_result["warnings"].append(f"Wind speed too high: {weather['wind_speed']} km/h (max 10 km/h)")
        
        if weather["humidity"] < 30:
            safety_result["warnings"].append("Low humidity may reduce effectiveness")
        
        safety_result["requirements"].extend([
            "Wear protective equipment (mask, gloves)",
            "Ensure no people/animals in spray zone",
            "Confirm Pre-Harvest Interval (PHI) compliance"
        ])
    
    elif operation == "drone_takeoff":
        if weather["wind_speed"] > 15:
            safety_result["safe"] = False
            safety_result["warnings"].append(f"Wind speed too high for drone: {weather['wind_speed']} km/h")
        
        safety_result["requirements"].extend([
            "Check battery level (minimum 30%)",
            "Verify GPS signal strength",
            "Clear airspace of obstacles"
        ])
    
    return safety_result

async def get_simulated_weather() -> Dict:
    """Get simulated weather data"""
    return {
        "temperature": 28.5,
        "humidity": 65,
        "wind_speed": 8.2,
        "wind_direction": "NE"
    }

async def classify_intent(text: str) -> tuple[str, float]:
    """Improved intent classification with phrase matching and priority"""
    text_lower = text.lower()
    best_intent = "general_query"
    best_score = 0.0
    
    # Priority order for overlapping keywords
    intent_priority = [
        "show_mandi_price",  # Higher priority for price queries
        "list_crop_sale", 
        "scan_crop",
        "request_spray",
        "plan_mission",
        "book_drone",
        "buy_pesticide",
        "dose_calculator",
        "weather_check",
        "safety_check",
        "check_logs",
        "ask_expert"
    ]
    
    intent_scores = {}
    
    # Calculate scores for all intents
    for intent, keywords in FARMING_INTENTS.items():
        score = 0
        for keyword in keywords:
            if keyword in text_lower:
                # Give higher score for longer phrase matches
                score += len(keyword.split())
        
        if score > 0:
            intent_scores[intent] = score
    
    # Apply priority ordering for ties
    for intent in intent_priority:
        if intent in intent_scores and intent_scores[intent] > best_score:
            best_score = intent_scores[intent]
            best_intent = intent
    
    # Improved confidence calculation
    if best_score > 0:
        confidence = min(best_score / 2.0, 1.0)
        # Boost confidence for multi-word phrase matches
        if best_score >= 2:
            confidence = min(confidence + 0.2, 1.0)
    else:
        confidence = 0.1
    
    return best_intent, confidence

async def generate_farming_response(text: str, intent: str, language: str = "english") -> str:
    """Generate contextual farming responses using LLM"""
    
    system_message = f"""You are an AI voice assistant for farmers called IntelliSpray Voice. You help with crop management, drone operations, pesticide application, and marketplace activities.

Current context:
- Language: {language}
- Detected intent: {intent}
- User input: {text}

Guidelines:
1. Be concise and practical for voice interaction
2. Always prioritize safety for pesticide and drone operations
3. Provide specific, actionable advice
4. Ask for confirmation before hazardous operations
5. Support both English and Hindi responses
6. Include relevant agricultural context

Respond naturally as if speaking to a farmer."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"farming_{intent}_{uuid.uuid4()}",
            system_message=system_message
        ).with_model("openai", "gpt-4o")
        
        user_message = UserMessage(text=f"Intent: {intent}. User said: {text}")
        response = await chat.send_message(user_message)
        return response.strip()
    except Exception as e:
        logging.error(f"LLM Error: {e}")
        return generate_fallback_response(intent, language)

def generate_fallback_response(intent: str, language: str = "english") -> str:
    """Fallback responses when LLM is unavailable"""
    fallbacks = {
        "english": {
            "scan_crop": "Starting crop scan. Please ensure drone is ready and field is clear.",
            "request_spray": "Initiating spray sequence. Safety check required first.",
            "plan_mission": "Planning drone mission. Please specify field boundaries.",
            "weather_check": "Current weather looks suitable for farming operations.",
            "general_query": "I'm here to help with your farming needs. What would you like to do?"
        },
        "hindi": {
            "scan_crop": "फसल स्कैन शुरू कर रहे हैं। कृपया सुनिश्चित करें कि ड्रोन तैयार है।",
            "request_spray": "स्प्रे शुरू कर रहे हैं। पहले सुरक्षा जांच आवश्यक है।",
            "plan_mission": "ड्रोन मिशन की योजना बना रहे हैं। कृपया क्षेत्र बताएं।",
            "weather_check": "मौसम कृषि कार्यों के लिए उपयुक्त लग रहा है।",
            "general_query": "मैं आपकी कृषि आवश्यकताओं में मदद करने के लिए यहाँ हूँ।"
        }
    }
    
    lang = language.lower()
    if lang not in fallbacks:
        lang = "english"
    
    return fallbacks[lang].get(intent, fallbacks[lang]["general_query"])

# API Routes
@api_router.post("/voice/process", response_model=VoiceResponse)
async def process_voice_command(command: VoiceCommand):
    """Process voice command and return structured response"""
    
    # Classify intent
    intent, confidence = await classify_intent(command.text)
    
    # Check if operation requires safety confirmation
    requires_confirmation = intent in ["request_spray", "book_drone", "plan_mission"]
    safety_warning = None
    
    if requires_confirmation:
        safety_check = await perform_safety_check(
            "spray" if intent == "request_spray" else "drone_takeoff",
            {}
        )
        if not safety_check["safe"]:
            safety_warning = "; ".join(safety_check["warnings"])
    
    # Generate response
    response_text = await generate_farming_response(command.text, intent, command.language)
    
    # Store command in database
    command_dict = command.dict()
    command_dict["timestamp"] = command_dict["timestamp"].isoformat()
    await db.voice_commands.insert_one(command_dict)
    
    return VoiceResponse(
        text=response_text,
        intent=intent,
        confidence=confidence,
        requires_confirmation=requires_confirmation,
        safety_warning=safety_warning
    )

@api_router.post("/chat/start")
async def start_chat_session(farmer_id: str, language: str = "english"):
    """Start a new chat session"""
    session = ChatSession(farmer_id=farmer_id, language=language)
    session_dict = session.dict()
    session_dict["created_at"] = session_dict["created_at"].isoformat()
    session_dict["last_active"] = session_dict["last_active"].isoformat()
    
    await db.chat_sessions.insert_one(session_dict)
    return {"session_id": session.id}

@api_router.post("/chat/send", response_model=ChatMessage)
async def send_chat_message(session_id: str, message_text: str):
    """Send message to chat session"""
    
    # Get session
    session = await db.chat_sessions.find_one({"id": session_id})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Classify intent and generate response
    intent, confidence = await classify_intent(message_text)
    response_text = await generate_farming_response(message_text, intent, session["language"])
    
    # Store user message
    user_msg = ChatMessage(
        session_id=session_id,
        role="user",
        text=message_text,
        intent=intent
    )
    user_dict = user_msg.dict()
    user_dict["timestamp"] = user_dict["timestamp"].isoformat()
    await db.chat_messages.insert_one(user_dict)
    
    # Store assistant response
    assistant_msg = ChatMessage(
        session_id=session_id,
        role="assistant",
        text=response_text
    )
    assistant_dict = assistant_msg.dict()
    assistant_dict["timestamp"] = assistant_dict["timestamp"].isoformat()
    await db.chat_messages.insert_one(assistant_dict)
    
    # Update session last active
    await db.chat_sessions.update_one(
        {"id": session_id},
        {"$set": {"last_active": datetime.now(timezone.utc).isoformat()}}
    )
    
    return assistant_msg

@api_router.get("/chat/history/{session_id}")
async def get_chat_history(session_id: str):
    """Get chat history for session"""
    messages = await db.chat_messages.find(
        {"session_id": session_id}
    ).sort("timestamp", 1).to_list(length=100)
    
    # Clean up MongoDB ObjectId from messages
    for message in messages:
        if "_id" in message:
            del message["_id"]
    
    return {"messages": messages}

@api_router.post("/farm/context")
async def update_farm_context(context: FarmContext):
    """Update farmer's context"""
    context_dict = context.dict()
    await db.farm_contexts.replace_one(
        {"farmer_id": context.farmer_id},
        context_dict,
        upsert=True
    )
    return {"status": "updated"}

@api_router.get("/farm/context/{farmer_id}")
async def get_farm_context(farmer_id: str):
    """Get farmer's context"""
    context = await db.farm_contexts.find_one({"farmer_id": farmer_id})
    if not context:
        # Create default context
        default_context = FarmContext(farmer_id=farmer_id)
        context_dict = default_context.dict()
        await db.farm_contexts.insert_one(context_dict)
        # Remove MongoDB ObjectId from response
        if "_id" in context_dict:
            del context_dict["_id"]
        return context_dict
    
    # Remove MongoDB ObjectId from response
    if "_id" in context:
        del context["_id"]
    return context

# Simulated IoT/Drone endpoints
@api_router.get("/drone/status/{drone_id}")
async def get_drone_status(drone_id: str):
    """Get simulated drone status"""
    return DroneStatus(
        drone_id=drone_id,
        status="idle",
        battery_level=85,
        location={"lat": 28.7041, "lng": 77.1025}
    ).dict()

@api_router.post("/drone/command")
async def send_drone_command(drone_id: str, command: str, parameters: Dict = None):
    """Send command to simulated drone"""
    
    # Perform safety check
    safety_check = await perform_safety_check("drone_takeoff", parameters or {})
    
    if not safety_check["safe"]:
        raise HTTPException(
            status_code=400,
            detail=f"Safety check failed: {'; '.join(safety_check['warnings'])}"
        )
    
    return {
        "status": "command_sent",
        "drone_id": drone_id,
        "command": command,
        "safety_check": safety_check
    }

@api_router.get("/weather/current")
async def get_current_weather():
    """Get current weather data"""
    weather = await get_simulated_weather()
    return WeatherData(**weather).dict()

@api_router.get("/marketplace/prices")
async def get_mandi_prices():
    """Get simulated mandi prices"""
    return {
        "prices": [
            {"crop": "wheat", "price": 2100, "unit": "per_quintal", "location": "Mandi Samiti, Delhi"},
            {"crop": "rice", "price": 1950, "unit": "per_quintal", "location": "Mandi Samiti, Delhi"},
            {"crop": "maize", "price": 1800, "unit": "per_quintal", "location": "Mandi Samiti, Delhi"},
            {"crop": "cotton", "price": 5500, "unit": "per_quintal", "location": "Mandi Samiti, Punjab"}
        ],
        "last_updated": datetime.now(timezone.utc).isoformat()
    }

# WebSocket for real-time voice interaction
@api_router.websocket("/voice/stream")
async def voice_stream_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time voice processing"""
    await websocket.accept()
    session_id = str(uuid.uuid4())
    
    try:
        while True:
            # Receive voice command
            data = await websocket.receive_text()
            command_data = json.loads(data)
            
            # Process command
            command = VoiceCommand(**command_data)
            response = await process_voice_command(command)
            
            # Send response
            await websocket.send_text(json.dumps({
                "type": "voice_response",
                "data": response.dict()
            }))
            
    except WebSocketDisconnect:
        logging.info(f"Voice stream disconnected: {session_id}")

# Include router in app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)