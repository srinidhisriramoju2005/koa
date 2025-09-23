#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Knee Osteoarthritis Detection System
Tests all API endpoints including prediction, Grad-CAM, history, and training functionality
"""

import requests
import sys
import os
import json
from datetime import datetime
from pathlib import Path

class KOAAPITester:
    def __init__(self, base_url="https://kl-grade-predictor.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = requests.get(f"{self.api_url}/", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Message: {data.get('message', 'N/A')}"
            self.log_test("API Root Endpoint", success, details)
            return success
        except Exception as e:
            self.log_test("API Root Endpoint", False, str(e))
            return False

    def test_model_info(self):
        """Test model info endpoint"""
        try:
            response = requests.get(f"{self.api_url}/model/info", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                model_loaded = data.get('model_loaded', False)
                model_type = data.get('model_type', 'Unknown')
                details += f", Model Loaded: {model_loaded}, Type: {model_type}"
                
                # Check required fields
                required_fields = ['model_loaded', 'model_type', 'input_shape', 'num_classes']
                missing_fields = [field for field in required_fields if field not in data]
                if missing_fields:
                    success = False
                    details += f", Missing fields: {missing_fields}"
                    
            self.log_test("Model Info Endpoint", success, details)
            return success, response.json() if success else {}
        except Exception as e:
            self.log_test("Model Info Endpoint", False, str(e))
            return False, {}

    def test_kl_grades_info(self):
        """Test KL grades information endpoint"""
        try:
            response = requests.get(f"{self.api_url}/kl-grades", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                grades = data.get('grades', {})
                expected_grades = ['0', '1', '2', '3', '4']
                found_grades = [str(k) for k in grades.keys()]
                
                if all(grade in found_grades for grade in expected_grades):
                    details += f", All KL grades present: {len(grades)} grades"
                else:
                    success = False
                    details += f", Missing grades. Found: {found_grades}"
                    
            self.log_test("KL Grades Info Endpoint", success, details)
            return success
        except Exception as e:
            self.log_test("KL Grades Info Endpoint", False, str(e))
            return False

    def test_prediction_with_mock_image(self):
        """Test prediction endpoint with mock X-ray image"""
        try:
            # Use one of the mock X-ray images
            mock_image_path = "/app/backend/data/mock_xrays/sample_kl_2.jpg"
            
            if not os.path.exists(mock_image_path):
                self.log_test("Prediction with Mock Image", False, f"Mock image not found: {mock_image_path}")
                return False, None
            
            with open(mock_image_path, 'rb') as f:
                files = {'file': ('sample_kl_2.jpg', f, 'image/jpeg')}
                response = requests.post(f"{self.api_url}/predict", files=files, timeout=30)
            
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            prediction_data = None
            
            if success:
                prediction_data = response.json()
                predicted_class = prediction_data.get('predicted_class')
                confidence = prediction_data.get('confidence')
                details += f", Predicted Class: {predicted_class}, Confidence: {confidence:.3f}"
                
                # Validate response structure
                required_fields = ['id', 'filename', 'predicted_class', 'predicted_grade', 'confidence', 'probabilities']
                missing_fields = [field for field in required_fields if field not in prediction_data]
                if missing_fields:
                    success = False
                    details += f", Missing fields: {missing_fields}"
            else:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"
                    
            self.log_test("Prediction with Mock Image", success, details)
            return success, prediction_data
        except Exception as e:
            self.log_test("Prediction with Mock Image", False, str(e))
            return False, None

    def test_gradcam_visualization(self):
        """Test Grad-CAM visualization endpoint"""
        try:
            mock_image_path = "/app/backend/data/mock_xrays/sample_kl_3.jpg"
            
            if not os.path.exists(mock_image_path):
                self.log_test("Grad-CAM Visualization", False, f"Mock image not found: {mock_image_path}")
                return False
            
            with open(mock_image_path, 'rb') as f:
                files = {'file': ('sample_kl_3.jpg', f, 'image/jpeg')}
                response = requests.post(f"{self.api_url}/predict/gradcam", files=files, timeout=30)
            
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                has_heatmap = 'heatmap_base64' in data
                has_superimposed = 'superimposed_base64' in data
                has_original = 'original_base64' in data
                
                details += f", Heatmap: {has_heatmap}, Superimposed: {has_superimposed}, Original: {has_original}"
                
                if not all([has_heatmap, has_superimposed, has_original]):
                    success = False
                    details += " - Missing visualization data"
            else:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"
                    
            self.log_test("Grad-CAM Visualization", success, details)
            return success
        except Exception as e:
            self.log_test("Grad-CAM Visualization", False, str(e))
            return False

    def test_prediction_history(self):
        """Test prediction history endpoint"""
        try:
            response = requests.get(f"{self.api_url}/predictions", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                predictions = response.json()
                details += f", Found {len(predictions)} predictions"
                
                # If we have predictions, validate structure
                if predictions:
                    first_pred = predictions[0]
                    required_fields = ['id', 'filename', 'predicted_class', 'timestamp']
                    missing_fields = [field for field in required_fields if field not in first_pred]
                    if missing_fields:
                        success = False
                        details += f", Missing fields in prediction: {missing_fields}"
            else:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"
                    
            self.log_test("Prediction History", success, details)
            return success, response.json() if success else []
        except Exception as e:
            self.log_test("Prediction History", False, str(e))
            return False, []

    def test_training_start(self):
        """Test training start endpoint"""
        try:
            response = requests.post(f"{self.api_url}/train/start", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                message = data.get('message', '')
                status = data.get('status', '')
                details += f", Message: {message}, Status: {status}"
            else:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"
                    
            self.log_test("Training Start", success, details)
            return success
        except Exception as e:
            self.log_test("Training Start", False, str(e))
            return False

    def test_training_status(self):
        """Test training status endpoint"""
        try:
            response = requests.get(f"{self.api_url}/train/status", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                status = data.get('status', 'unknown')
                progress = data.get('progress', 0)
                message = data.get('message', '')
                details += f", Status: {status}, Progress: {progress}%, Message: {message[:50]}"
                
                # Validate required fields
                required_fields = ['status', 'progress', 'message']
                missing_fields = [field for field in required_fields if field not in data]
                if missing_fields:
                    success = False
                    details += f", Missing fields: {missing_fields}"
            else:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"
                    
            self.log_test("Training Status", success, details)
            return success
        except Exception as e:
            self.log_test("Training Status", False, str(e))
            return False

    def test_invalid_file_upload(self):
        """Test prediction with invalid file type"""
        try:
            # Create a text file to test invalid file type
            invalid_content = b"This is not an image file"
            files = {'file': ('test.txt', invalid_content, 'text/plain')}
            
            response = requests.post(f"{self.api_url}/predict", files=files, timeout=10)
            
            # Should return 400 for invalid file type
            success = response.status_code == 400
            details = f"Status: {response.status_code}"
            
            if response.status_code == 400:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += ", Got expected 400 error"
            else:
                details += " - Expected 400 for invalid file type"
                
            self.log_test("Invalid File Upload Handling", success, details)
            return success
        except Exception as e:
            self.log_test("Invalid File Upload Handling", False, str(e))
            return False

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting Knee Osteoarthritis Detection API Tests")
        print(f"📍 Testing API at: {self.api_url}")
        print("=" * 60)
        
        # Test basic connectivity
        if not self.test_api_root():
            print("❌ API root test failed - stopping further tests")
            return self.generate_report()
        
        # Test model endpoints
        model_success, model_info = self.test_model_info()
        self.test_kl_grades_info()
        
        # Test prediction functionality
        pred_success, pred_data = self.test_prediction_with_mock_image()
        
        # Test Grad-CAM (only if model is loaded)
        if model_success and model_info.get('model_loaded', False):
            self.test_gradcam_visualization()
        else:
            print("⚠️  Skipping Grad-CAM test - model not loaded")
        
        # Test history and training
        self.test_prediction_history()
        self.test_training_start()
        
        # Wait a moment for training to start, then check status
        import time
        time.sleep(2)
        self.test_training_status()
        
        # Test error handling
        self.test_invalid_file_upload()
        
        return self.generate_report()

    def generate_report(self):
        """Generate final test report"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {success_rate:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} test(s) failed")
            
            # Show failed tests
            failed_tests = [result for result in self.test_results if not result['success']]
            if failed_tests:
                print("\n❌ Failed Tests:")
                for test in failed_tests:
                    print(f"  - {test['test']}: {test['details']}")
            
            return 1

def main():
    """Main test execution"""
    tester = KOAAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())