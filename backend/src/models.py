"""
ML Models for Knee Osteoarthritis Detection
"""
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
import numpy as np
import os
from typing import Tuple, List
import logging

logger = logging.getLogger(__name__)

class KOAClassifier:
    """Knee Osteoarthritis Classifier using CNN"""
    
    def __init__(self, input_shape=(224, 224, 3), num_classes=5):
        self.input_shape = input_shape
        self.num_classes = num_classes  # KL grades 0-4
        self.model = None
        
    def build_simple_cnn(self):
        """Build a simple CNN architecture for KOA classification"""
        model = keras.Sequential([
            # Input layer
            layers.Input(shape=self.input_shape),
            
            # First convolutional block
            layers.Conv2D(32, (3, 3), activation='relu', padding='same'),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.25),
            
            # Second convolutional block
            layers.Conv2D(64, (3, 3), activation='relu', padding='same'),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.25),
            
            # Third convolutional block
            layers.Conv2D(128, (3, 3), activation='relu', padding='same'),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.25),
            
            # Fourth convolutional block
            layers.Conv2D(256, (3, 3), activation='relu', padding='same'),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.25),
            
            # Global average pooling
            layers.GlobalAveragePooling2D(),
            
            # Dense layers
            layers.Dense(512, activation='relu'),
            layers.BatchNormalization(),
            layers.Dropout(0.5),
            layers.Dense(256, activation='relu'),
            layers.BatchNormalization(),
            layers.Dropout(0.5),
            
            # Output layer
            layers.Dense(self.num_classes, activation='softmax')
        ])
        
        self.model = model
        return model
    
    def build_resnet_like(self):
        """Build a ResNet-like architecture for better performance"""
        inputs = keras.Input(shape=self.input_shape)
        
        # Initial conv layer
        x = layers.Conv2D(64, 7, strides=2, padding='same')(inputs)
        x = layers.BatchNormalization()(x)
        x = layers.ReLU()(x)
        x = layers.MaxPooling2D(3, strides=2, padding='same')(x)
        
        # Residual blocks
        def residual_block(x, filters, stride=1):
            shortcut = x
            
            # First conv
            x = layers.Conv2D(filters, 3, strides=stride, padding='same')(x)
            x = layers.BatchNormalization()(x)
            x = layers.ReLU()(x)
            
            # Second conv
            x = layers.Conv2D(filters, 3, strides=1, padding='same')(x)
            x = layers.BatchNormalization()(x)
            
            # Adjust shortcut if needed
            if stride != 1 or shortcut.shape[-1] != filters:
                shortcut = layers.Conv2D(filters, 1, strides=stride, padding='same')(shortcut)
                shortcut = layers.BatchNormalization()(shortcut)
            
            x = layers.Add()([x, shortcut])
            x = layers.ReLU()(x)
            return x
        
        # Build residual blocks
        x = residual_block(x, 64)
        x = residual_block(x, 64)
        x = residual_block(x, 128, stride=2)
        x = residual_block(x, 128)
        x = residual_block(x, 256, stride=2)
        x = residual_block(x, 256)
        x = residual_block(x, 512, stride=2)
        x = residual_block(x, 512)
        
        # Global pooling and classification
        x = layers.GlobalAveragePooling2D()(x)
        x = layers.Dropout(0.5)(x)
        outputs = layers.Dense(self.num_classes, activation='softmax')(x)
        
        self.model = keras.Model(inputs, outputs)
        return self.model
    
    def compile_model(self, learning_rate=0.001):
        """Compile the model with appropriate loss and metrics"""
        if self.model is None:
            raise ValueError("Model not built yet. Call build_simple_cnn() or build_resnet_like() first.")
            
        self.model.compile(
            optimizer=keras.optimizers.Adam(learning_rate=learning_rate),
            loss='categorical_crossentropy',
            metrics=['accuracy', 'precision', 'recall']
        )
        
    def predict(self, image: np.ndarray) -> Tuple[int, float, List[float]]:
        """
        Predict KL grade for a single image
        
        Args:
            image: Preprocessed image array of shape (224, 224, 3)
            
        Returns:
            Tuple of (predicted_class, confidence, all_probabilities)
        """
        if self.model is None:
            raise ValueError("Model not loaded. Load a model first.")
            
        # Ensure image has batch dimension
        if len(image.shape) == 3:
            image = np.expand_dims(image, axis=0)
            
        # Make prediction
        predictions = self.model.predict(image, verbose=0)
        probabilities = predictions[0].tolist()
        
        predicted_class = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class])
        
        return int(predicted_class), confidence, probabilities
    
    def save_model(self, filepath: str):
        """Save the trained model"""
        if self.model is None:
            raise ValueError("No model to save")
        self.model.save(filepath)
        logger.info(f"Model saved to {filepath}")
    
    def load_model(self, filepath: str):
        """Load a pre-trained model"""
        if os.path.exists(filepath):
            self.model = keras.models.load_model(filepath)
            logger.info(f"Model loaded from {filepath}")
        else:
            logger.warning(f"Model file not found at {filepath}")
            
    def get_model_summary(self) -> str:
        """Get model architecture summary"""
        if self.model is None:
            return "No model built yet"
        
        import io
        stream = io.StringIO()
        self.model.summary(print_fn=lambda x: stream.write(x + '\n'))
        return stream.getvalue()

def create_mock_model(model_path: str):
    """Create and save a mock trained model for testing"""
    classifier = KOAClassifier()
    classifier.build_simple_cnn()
    classifier.compile_model()
    
    # Create some dummy training data
    dummy_x = np.random.random((10, 224, 224, 3))
    dummy_y = keras.utils.to_categorical(np.random.randint(0, 5, 10), 5)
    
    # Train for 1 epoch just to have weights
    classifier.model.fit(dummy_x, dummy_y, epochs=1, verbose=0)
    
    # Save the model
    classifier.save_model(model_path)
    return classifier