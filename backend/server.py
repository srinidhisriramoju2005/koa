from fastapi import FastAPI, APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import io
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import numpy as np
import base64
from PIL import Image
import tensorflow as tf

# Import our ML modules
from src.models import KOAClassifier, create_mock_model
from src.preprocessing import ImagePreprocessor, create_mock_xray_image
from src.gradcam import GradCAM, create_gradcam_visualization

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="Knee Osteoarthritis Detection API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Global ML components
classifier = None
preprocessor = ImagePreprocessor()
gradcam = None

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Pydantic Models
class PredictionResult(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    predicted_class: int
    predicted_grade: str
    confidence: float
    probabilities: List[float]
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    gradcam_available: bool = False

class PredictionCreate(BaseModel):
    filename: str

class TrainingStatus(BaseModel):
    status: str
    progress: float
    message: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ModelInfo(BaseModel):
    model_loaded: bool
    model_type: str
    input_shape: List[int]
    num_classes: int
    total_params: Optional[int] = None

# KL Grade descriptions
KL_GRADES = {
    0: "Normal - No osteoarthritis",
    1: "Doubtful - Questionable joint space narrowing",
    2: "Minimal - Definite joint space narrowing with possible osteophytes",
    3: "Moderate - Multiple osteophytes, definite joint space narrowing",
    4: "Severe - Large osteophytes, severe joint space narrowing, bone deformity"
}

@app.on_event("startup")
async def startup_event():
    """Initialize ML components on startup"""
    global classifier, gradcam
    
    try:
        # Initialize classifier
        classifier = KOAClassifier()
        
        # Check if model exists, create mock if not
        model_path = "/app/backend/models/koa_model.keras"
        os.makedirs("/app/backend/models", exist_ok=True)
        
        if not os.path.exists(model_path):
            logger.info("Creating mock model for demonstration...")
            create_mock_model(model_path)
            # Also create some mock X-ray images
            os.makedirs("/app/backend/data/mock_xrays", exist_ok=True)
            for grade in range(5):
                create_mock_xray_image(f"/app/backend/data/mock_xrays/sample_kl_{grade}.jpg", grade)
        
        # Load the model
        classifier.load_model(model_path)
        
        # Initialize GradCAM
        if classifier.model is not None:
            gradcam = GradCAM(classifier.model)
            
        logger.info("ML components initialized successfully")
        
    except Exception as e:
        logger.error(f"Error initializing ML components: {str(e)}")

# API Routes
@api_router.get("/")
async def root():
    return {"message": "Knee Osteoarthritis Detection API", "version": "1.0.0"}

@api_router.get("/model/info", response_model=ModelInfo)
async def get_model_info():
    """Get information about the loaded model"""
    global classifier
    
    if classifier is None or classifier.model is None:
        return ModelInfo(
            model_loaded=False,
            model_type="None",
            input_shape=[],
            num_classes=0
        )
    
    return ModelInfo(
        model_loaded=True,
        model_type="CNN",
        input_shape=list(classifier.input_shape),
        num_classes=classifier.num_classes,
        total_params=classifier.model.count_params() if classifier.model else None
    )

@api_router.post("/predict", response_model=PredictionResult)
async def predict_koa(file: UploadFile = File(...)):
    """Predict KOA severity from uploaded X-ray image"""
    global classifier, preprocessor, gradcam
    
    if classifier is None or classifier.model is None:
        raise HTTPException(status_code=500, detail="Model not loaded")
    
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        # Read image file
        image_bytes = await file.read()
        
        # Preprocess image
        image = preprocessor.preprocess_image_from_bytes(image_bytes)
        
        # Make prediction
        predicted_class, confidence, probabilities = classifier.predict(image)
        
        # Create prediction result
        result = PredictionResult(
            filename=file.filename,
            predicted_class=predicted_class,
            predicted_grade=KL_GRADES[predicted_class],
            confidence=confidence,
            probabilities=probabilities,
            gradcam_available=gradcam is not None
        )
        
        # Store result in database
        await db.predictions.insert_one(result.dict())
        
        return result
        
    except Exception as e:
        logger.error(f"Error in prediction: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@api_router.post("/predict/gradcam")
async def get_gradcam_visualization(file: UploadFile = File(...), class_idx: Optional[int] = None):
    """Generate Grad-CAM visualization for uploaded image"""
    global classifier, preprocessor, gradcam
    
    if classifier is None or classifier.model is None:
        raise HTTPException(status_code=500, detail="Model not loaded")
    
    if gradcam is None:
        raise HTTPException(status_code=500, detail="Grad-CAM not initialized")
    
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        # Read and preprocess image
        image_bytes = await file.read()
        image = preprocessor.preprocess_image_from_bytes(image_bytes)
        
        # Generate Grad-CAM visualization
        heatmap, superimposed = create_gradcam_visualization(
            classifier.model, image, class_idx
        )
        
        # Convert images to base64 for JSON response
        def image_to_base64(img_array):
            # Ensure image is in uint8 format
            if img_array.max() <= 1.0:
                img_array = (img_array * 255).astype(np.uint8)
            
            # Convert to PIL Image
            pil_image = Image.fromarray(img_array)
            
            # Convert to base64
            buffer = io.BytesIO()
            pil_image.save(buffer, format='PNG')
            img_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
            return f"data:image/png;base64,{img_base64}"
        
        # Make prediction to get class info
        predicted_class, confidence, probabilities = classifier.predict(image)
        
        return {
            "filename": file.filename,
            "predicted_class": predicted_class,
            "predicted_grade": KL_GRADES[predicted_class],
            "confidence": confidence,
            "heatmap_base64": image_to_base64((heatmap * 255).astype(np.uint8)),
            "superimposed_base64": image_to_base64(superimposed),
            "original_base64": image_to_base64(image)
        }
        
    except Exception as e:
        logger.error(f"Error generating Grad-CAM: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Grad-CAM generation failed: {str(e)}")

@api_router.get("/predictions", response_model=List[PredictionResult])
async def get_prediction_history(limit: int = 50):
    """Get prediction history"""
    try:
        predictions = await db.predictions.find().sort("timestamp", -1).limit(limit).to_list(limit)
        return [PredictionResult(**pred) for pred in predictions]
    except Exception as e:
        logger.error(f"Error fetching predictions: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch predictions")

@api_router.delete("/predictions/{prediction_id}")
async def delete_prediction(prediction_id: str):
    """Delete a specific prediction"""
    try:
        result = await db.predictions.delete_one({"id": prediction_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Prediction not found")
        return {"message": "Prediction deleted successfully"}
    except Exception as e:
        logger.error(f"Error deleting prediction: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to delete prediction")

@api_router.get("/kl-grades")
async def get_kl_grade_info():
    """Get information about KL grading system"""
    return {
        "description": "Kellgren-Lawrence Grading System for Knee Osteoarthritis",
        "grades": KL_GRADES,
        "reference": "Kellgren, J.H. & Lawrence, J.S. Radiological assessment of osteo-arthrosis. Ann Rheum Dis 16, 494–502 (1957)."
    }

@api_router.post("/train/start")
async def start_training(background_tasks: BackgroundTasks):
    """Start model training (mock implementation for demonstration)"""
    # This is a mock implementation - in practice, you'd implement full training
    
    async def mock_training():
        """Mock training process"""
        training_status = {
            "status": "training",
            "progress": 0.0,
            "message": "Starting training...",
            "timestamp": datetime.now(timezone.utc)
        }
        await db.training_status.insert_one(training_status)
        
        # Simulate training progress
        for epoch in range(1, 11):
            progress = epoch / 10.0 * 100
            training_status = {
                "status": "training",
                "progress": progress,
                "message": f"Epoch {epoch}/10 - Loss: {0.5 - epoch * 0.03:.3f}, Accuracy: {0.6 + epoch * 0.03:.3f}",
                "timestamp": datetime.now(timezone.utc)
            }
            await db.training_status.insert_one(training_status)
        
        # Final status
        training_status = {
            "status": "completed",
            "progress": 100.0,
            "message": "Training completed successfully!",
            "timestamp": datetime.now(timezone.utc)
        }
        await db.training_status.insert_one(training_status)
    
    background_tasks.add_task(mock_training)
    return {"message": "Training started", "status": "initiated"}

@api_router.get("/train/status", response_model=TrainingStatus)
async def get_training_status():
    """Get latest training status"""
    try:
        latest_status = await db.training_status.find().sort("timestamp", -1).limit(1).to_list(1)
        if not latest_status:
            return TrainingStatus(
                status="idle",
                progress=0.0,
                message="No training in progress"
            )
        
        return TrainingStatus(**latest_status[0])
    except Exception as e:
        logger.error(f"Error fetching training status: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch training status")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()