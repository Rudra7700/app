import requests
import json
import sys
import time
from datetime import datetime
from typing import Dict, Any

class IntelliSprayAPITester:
    def __init__(self, base_url="https://farm-assistant-6.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.session_id = None
        self.farmer_id = f"test_farmer_{int(time.time())}"

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}: PASSED {details}")
        else:
            print(f"❌ {name}: FAILED {details}")

    def make_request(self, method: str, endpoint: str, data: Dict = None, params: Dict = None) -> tuple[bool, Dict]:
        """Make HTTP request to API"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=30)
            elif method == 'POST':
                if params:
                    # For endpoints that expect query parameters
                    response = requests.post(url, headers=headers, params=params, timeout=30)
                else:
                    # For endpoints that expect JSON body
                    response = requests.post(url, json=data, headers=headers, timeout=30)
            
            return response.status_code in [200, 201], response.json() if response.status_code in [200, 201] else {"error": response.text, "status_code": response.status_code}
        except Exception as e:
            return False, {"error": str(e)}

    def test_voice_command_processing(self):
        """Test voice command processing with different farming intents"""
        print("\n🎤 Testing Voice Command Processing...")
        
        test_commands = [
            {
                "text": "scan north field for diseases",
                "language": "english",
                "expected_intent": "scan_crop"
            },
            {
                "text": "spray pesticide on wheat field",
                "language": "english", 
                "expected_intent": "request_spray"
            },
            {
                "text": "plan drone mission for field survey",
                "language": "english",
                "expected_intent": "plan_mission"
            },
            {
                "text": "check weather conditions",
                "language": "english",
                "expected_intent": "weather_check"
            },
            {
                "text": "show mandi prices for wheat",
                "language": "english",
                "expected_intent": "show_mandi_price"
            },
            {
                "text": "फसल की जांच करें",  # Hindi: Check the crop
                "language": "hindi",
                "expected_intent": "scan_crop"
            }
        ]
        
        for cmd in test_commands:
            success, response = self.make_request('POST', 'voice/process', cmd)
            
            if success:
                intent_match = response.get('intent') == cmd['expected_intent']
                has_text = bool(response.get('text'))
                has_confidence = 'confidence' in response
                
                details = f"Intent: {response.get('intent')}, Confidence: {response.get('confidence'):.2f}"
                if response.get('requires_confirmation'):
                    details += ", Requires confirmation"
                if response.get('safety_warning'):
                    details += f", Safety warning: {response.get('safety_warning')}"
                
                self.log_test(f"Voice Command: '{cmd['text'][:30]}...'", 
                            success and intent_match and has_text and has_confidence, details)
            else:
                self.log_test(f"Voice Command: '{cmd['text'][:30]}...'", False, 
                            f"API Error: {response.get('error', 'Unknown error')}")

    def test_safety_system(self):
        """Test safety checks for hazardous operations"""
        print("\n🛡️ Testing Safety System...")
        
        # Test spray operation safety
        spray_command = {
            "text": "spray pesticide immediately",
            "language": "english"
        }
        
        success, response = self.make_request('POST', 'voice/process', spray_command)
        
        if success:
            requires_confirmation = response.get('requires_confirmation', False)
            has_safety_features = requires_confirmation or response.get('safety_warning')
            
            self.log_test("Spray Safety Check", has_safety_features,
                        f"Confirmation required: {requires_confirmation}, Warning: {response.get('safety_warning', 'None')}")
        else:
            self.log_test("Spray Safety Check", False, f"Error: {response.get('error')}")

        # Test drone command safety
        drone_data = {
            "drone_id": "test_drone_001",
            "command": "takeoff",
            "parameters": {"altitude": 50}
        }
        
        success, response = self.make_request('POST', 'drone/command', drone_data)
        
        if success:
            has_safety_check = 'safety_check' in response
            self.log_test("Drone Safety Check", has_safety_check,
                        f"Safety check performed: {has_safety_check}")
        else:
            # Safety failure is also a valid test result
            if "Safety check failed" in response.get('error', ''):
                self.log_test("Drone Safety Check", True, "Safety check correctly prevented unsafe operation")
            else:
                self.log_test("Drone Safety Check", False, f"Error: {response.get('error')}")

    def test_chat_functionality(self):
        """Test chat session management and persistence"""
        print("\n💬 Testing Chat Functionality...")
        
        # Start chat session
        success, response = self.make_request('POST', 'chat/start', 
                                            params={"farmer_id": self.farmer_id, "language": "english"})
        
        if success and 'session_id' in response:
            self.session_id = response['session_id']
            self.log_test("Start Chat Session", True, f"Session ID: {self.session_id}")
        else:
            self.log_test("Start Chat Session", False, f"Error: {response.get('error')}")
            return

        # Send chat messages
        test_messages = [
            "What's the weather like today?",
            "How should I prepare for spraying?",
            "Show me current mandi prices"
        ]
        
        for message in test_messages:
            success, response = self.make_request('POST', 'chat/send',
                                                params={"session_id": self.session_id, "message_text": message})
            
            if success:
                has_response = bool(response.get('text'))
                has_intent = bool(response.get('intent'))
                self.log_test(f"Chat Message: '{message[:20]}...'", has_response and has_intent,
                            f"Intent: {response.get('intent')}, Response length: {len(response.get('text', ''))}")
            else:
                self.log_test(f"Chat Message: '{message[:20]}...'", False, f"Error: {response.get('error')}")

        # Get chat history
        success, response = self.make_request('GET', f'chat/history/{self.session_id}')
        
        if success:
            messages = response.get('messages', [])
            expected_count = len(test_messages) * 2  # User + assistant messages
            self.log_test("Chat History", len(messages) >= expected_count,
                        f"Retrieved {len(messages)} messages (expected >= {expected_count})")
        else:
            self.log_test("Chat History", False, f"Error: {response.get('error')}")

    def test_farm_context_management(self):
        """Test farm context storage and retrieval"""
        print("\n🚜 Testing Farm Context Management...")
        
        # Update farm context
        context_data = {
            "farmer_id": self.farmer_id,
            "current_field": "North Field A",
            "current_crop": "wheat",
            "preferred_language": "english",
            "safety_preferences": {"require_confirmation": True}
        }
        
        success, response = self.make_request('POST', 'farm/context', context_data)
        self.log_test("Update Farm Context", success, f"Status: {response.get('status', 'unknown')}")
        
        # Get farm context
        success, response = self.make_request('GET', f'farm/context/{self.farmer_id}')
        
        if success:
            context_match = (response.get('current_field') == context_data['current_field'] and
                           response.get('current_crop') == context_data['current_crop'])
            self.log_test("Get Farm Context", context_match,
                        f"Field: {response.get('current_field')}, Crop: {response.get('current_crop')}")
        else:
            self.log_test("Get Farm Context", False, f"Error: {response.get('error')}")

    def test_drone_integration(self):
        """Test drone status and command functionality"""
        print("\n🚁 Testing Drone Integration...")
        
        # Get drone status
        drone_id = "test_drone_001"
        success, response = self.make_request('GET', f'drone/status/{drone_id}')
        
        if success:
            required_fields = ['drone_id', 'status', 'battery_level', 'location']
            has_all_fields = all(field in response for field in required_fields)
            self.log_test("Get Drone Status", has_all_fields,
                        f"Status: {response.get('status')}, Battery: {response.get('battery_level')}%")
        else:
            self.log_test("Get Drone Status", False, f"Error: {response.get('error')}")

    def test_weather_integration(self):
        """Test weather data retrieval"""
        print("\n🌤️ Testing Weather Integration...")
        
        success, response = self.make_request('GET', 'weather/current')
        
        if success:
            required_fields = ['temperature', 'humidity', 'wind_speed', 'wind_direction']
            has_all_fields = all(field in response for field in required_fields)
            self.log_test("Get Weather Data", has_all_fields,
                        f"Temp: {response.get('temperature')}°C, Wind: {response.get('wind_speed')} km/h")
        else:
            self.log_test("Get Weather Data", False, f"Error: {response.get('error')}")

    def test_marketplace_integration(self):
        """Test marketplace/mandi price functionality"""
        print("\n🏪 Testing Marketplace Integration...")
        
        success, response = self.make_request('GET', 'marketplace/prices')
        
        if success:
            prices = response.get('prices', [])
            has_prices = len(prices) > 0
            has_required_fields = all('crop' in price and 'price' in price for price in prices)
            
            self.log_test("Get Mandi Prices", has_prices and has_required_fields,
                        f"Retrieved {len(prices)} price entries")
            
            if prices:
                print(f"   Sample: {prices[0].get('crop')} - ₹{prices[0].get('price')}/{prices[0].get('unit')}")
        else:
            self.log_test("Get Mandi Prices", False, f"Error: {response.get('error')}")

    def test_multilingual_support(self):
        """Test multilingual (English + Hindi) support"""
        print("\n🌐 Testing Multilingual Support...")
        
        # Test Hindi voice command
        hindi_command = {
            "text": "मौसम की जानकारी दें",  # Give weather information
            "language": "hindi"
        }
        
        success, response = self.make_request('POST', 'voice/process', hindi_command)
        
        if success:
            has_response = bool(response.get('text'))
            self.log_test("Hindi Voice Command", has_response,
                        f"Intent: {response.get('intent')}, Response generated")
        else:
            self.log_test("Hindi Voice Command", False, f"Error: {response.get('error')}")

        # Test Hindi chat session
        success, response = self.make_request('POST', 'chat/start',
                                            {"farmer_id": f"{self.farmer_id}_hindi", "language": "hindi"})
        
        if success:
            hindi_session_id = response.get('session_id')
            
            # Send Hindi message
            success, response = self.make_request('POST', 'chat/send',
                                                {"session_id": hindi_session_id, "message_text": "फसल की देखभाल कैसे करें?"})
            
            self.log_test("Hindi Chat Message", success and bool(response.get('text')),
                        f"Response generated for Hindi query")
        else:
            self.log_test("Hindi Chat Session", False, f"Error: {response.get('error')}")

    def test_llm_integration(self):
        """Test LLM integration and contextual responses"""
        print("\n🤖 Testing LLM Integration...")
        
        # Test complex farming query that requires LLM reasoning
        complex_query = {
            "text": "My wheat crop has yellow spots and the weather is humid. What should I do?",
            "language": "english"
        }
        
        success, response = self.make_request('POST', 'voice/process', complex_query)
        
        if success:
            response_text = response.get('text', '')
            is_contextual = len(response_text) > 50  # Expect detailed response
            mentions_farming = any(word in response_text.lower() for word in ['crop', 'wheat', 'disease', 'treatment', 'spray'])
            
            self.log_test("LLM Contextual Response", is_contextual and mentions_farming,
                        f"Response length: {len(response_text)}, Farming context: {mentions_farming}")
        else:
            self.log_test("LLM Contextual Response", False, f"Error: {response.get('error')}")

    def test_error_handling(self):
        """Test API error handling"""
        print("\n⚠️ Testing Error Handling...")
        
        # Test invalid session ID
        success, response = self.make_request('GET', 'chat/history/invalid_session_id')
        expected_error = not success or response.get('status_code') == 404
        self.log_test("Invalid Session ID", expected_error, "Correctly handled invalid session")
        
        # Test invalid drone command
        invalid_drone_data = {
            "drone_id": "",
            "command": "invalid_command"
        }
        success, response = self.make_request('POST', 'drone/command', invalid_drone_data)
        # Either validation error or safety check failure is acceptable
        handles_error = not success or 'error' in response or 'Safety check failed' in str(response)
        self.log_test("Invalid Drone Command", handles_error, "Error handling working")

    def run_all_tests(self):
        """Run comprehensive test suite"""
        print("🚀 Starting IntelliSpray Voice Assistant API Tests")
        print(f"Testing endpoint: {self.base_url}")
        print("=" * 60)
        
        # Core functionality tests
        self.test_voice_command_processing()
        self.test_safety_system()
        self.test_chat_functionality()
        self.test_farm_context_management()
        
        # Integration tests
        self.test_drone_integration()
        self.test_weather_integration()
        self.test_marketplace_integration()
        
        # Advanced features
        self.test_multilingual_support()
        self.test_llm_integration()
        self.test_error_handling()
        
        # Print final results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed! IntelliSpray Voice Assistant API is working correctly.")
            return 0
        else:
            failed_tests = self.tests_run - self.tests_passed
            print(f"⚠️ {failed_tests} test(s) failed. Please check the issues above.")
            return 1

def main():
    tester = IntelliSprayAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())