"""
Image preprocessing utilities for X-ray images
"""
import cv2
import numpy as np
from PIL import Image
import tensorflow as tf
from typing import Tuple, Optional
import logging
import io

logger = logging.getLogger(__name__)

class ImagePreprocessor:
    """Handle image preprocessing for X-ray images"""
    
    def __init__(self, target_size: Tuple[int, int] = (224, 224)):
        self.target_size = target_size
        
    def preprocess_image(self, image_path: str) -> np.ndarray:
        """
        Preprocess a single X-ray image
        
        Args:
            image_path: Path to the image file
            
        Returns:
            Preprocessed image array of shape (224, 224, 3)
        """
        try:
            # Load image
            image = Image.open(image_path)
            
            # Convert to RGB if not already
            if image.mode != 'RGB':
                image = image.convert('RGB')
            
            # Resize image
            image = image.resize(self.target_size, Image.Resampling.LANCZOS)
            
            # Convert to numpy array
            image_array = np.array(image, dtype=np.float32)
            
            # Normalize pixel values to [0, 1]
            image_array = image_array / 255.0
            
            # Apply histogram equalization for better contrast
            image_array = self._enhance_contrast(image_array)
            
            return image_array
            
        except Exception as e:
            logger.error(f"Error preprocessing image {image_path}: {str(e)}")
            raise
    
    def preprocess_image_from_bytes(self, image_bytes: bytes) -> np.ndarray:
        """
        Preprocess image from bytes (for uploaded files)
        
        Args:
            image_bytes: Raw image bytes
            
        Returns:
            Preprocessed image array
        """
        try:
            # Convert bytes to PIL Image
            image = Image.open(io.BytesIO(image_bytes))
            
            # Convert to RGB if not already
            if image.mode != 'RGB':
                image = image.convert('RGB')
            
            # Resize image
            image = image.resize(self.target_size, Image.Resampling.LANCZOS)
            
            # Convert to numpy array
            image_array = np.array(image, dtype=np.float32)
            
            # Normalize pixel values to [0, 1]
            image_array = image_array / 255.0
            
            # Apply histogram equalization for better contrast
            image_array = self._enhance_contrast(image_array)
            
            return image_array
            
        except Exception as e:
            logger.error(f"Error preprocessing image from bytes: {str(e)}")
            raise
    
    def _enhance_contrast(self, image: np.ndarray) -> np.ndarray:
        """
        Apply histogram equalization to enhance contrast
        
        Args:
            image: Input image array
            
        Returns:
            Enhanced image array
        """
        # Convert to uint8 for OpenCV processing
        image_uint8 = (image * 255).astype(np.uint8)
        
        # Apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        
        # Process each channel
        enhanced_channels = []
        for i in range(image_uint8.shape[2]):
            enhanced = clahe.apply(image_uint8[:, :, i])
            enhanced_channels.append(enhanced)
        
        # Combine channels and convert back to float32
        enhanced_image = np.stack(enhanced_channels, axis=2).astype(np.float32) / 255.0
        
        return enhanced_image
    
    def create_data_augmentation(self) -> tf.keras.Sequential:
        """
        Create data augmentation pipeline for training
        
        Returns:
            TensorFlow Sequential model for data augmentation
        """
        return tf.keras.Sequential([
            tf.keras.layers.RandomRotation(0.1),  # Rotate by up to 10 degrees
            tf.keras.layers.RandomZoom(0.1),      # Zoom by up to 10%
            tf.keras.layers.RandomFlip("horizontal"),  # Horizontal flip
            tf.keras.layers.RandomContrast(0.1),  # Adjust contrast
            tf.keras.layers.RandomBrightness(0.1)  # Adjust brightness
        ])
    
    def batch_preprocess(self, image_paths: list) -> np.ndarray:
        """
        Preprocess a batch of images
        
        Args:
            image_paths: List of image file paths
            
        Returns:
            Batch of preprocessed images
        """
        batch_images = []
        
        for path in image_paths:
            try:
                image = self.preprocess_image(path)
                batch_images.append(image)
            except Exception as e:
                logger.warning(f"Skipping image {path} due to error: {str(e)}")
                continue
        
        return np.array(batch_images) if batch_images else np.array([])

def create_mock_xray_image(save_path: str, kl_grade: int = 0):
    """
    Create a mock X-ray image for testing purposes
    
    Args:
        save_path: Where to save the mock image
        kl_grade: KL grade to simulate (0-4)
    """
    # Create a synthetic X-ray-like image
    image = np.random.randint(50, 200, (224, 224, 3), dtype=np.uint8)
    
    # Add some structure that might resemble bone/joint
    center_x, center_y = 112, 112
    
    # Create circular joint-like structure
    y, x = np.ogrid[:224, :224]
    mask = (x - center_x)**2 + (y - center_y)**2 <= 40**2
    
    # Simulate different severity levels
    if kl_grade == 0:  # Normal
        image[mask] = np.random.randint(180, 220, (np.sum(mask), 3))
    elif kl_grade == 1:  # Doubtful
        image[mask] = np.random.randint(160, 200, (np.sum(mask), 3))
    elif kl_grade == 2:  # Minimal
        image[mask] = np.random.randint(140, 180, (np.sum(mask), 3))
        # Add some noise for joint space narrowing
        noise_mask = (x - center_x)**2 + (y - center_y)**2 <= 20**2
        image[noise_mask] = np.random.randint(100, 140, (np.sum(noise_mask), 3))
    elif kl_grade == 3:  # Moderate
        image[mask] = np.random.randint(120, 160, (np.sum(mask), 3))
        # More severe changes
        severe_mask = (x - center_x)**2 + (y - center_y)**2 <= 25**2
        image[severe_mask] = np.random.randint(80, 120, (np.sum(severe_mask), 3))
    elif kl_grade == 4:  # Severe
        image[mask] = np.random.randint(100, 140, (np.sum(mask), 3))
        # Very severe changes
        severe_mask = (x - center_x)**2 + (y - center_y)**2 <= 30**2
        image[severe_mask] = np.random.randint(60, 100, (np.sum(severe_mask), 3))
    
    # Convert to PIL Image and save
    pil_image = Image.fromarray(image.astype(np.uint8))
    pil_image.save(save_path)
    logger.info(f"Mock X-ray image created: {save_path} (KL grade: {kl_grade})")