"""
Grad-CAM implementation for model explainability
"""
import tensorflow as tf
import numpy as np
import cv2
from typing import Tuple, Optional
import logging

logger = logging.getLogger(__name__)

class GradCAM:
    """Gradient-weighted Class Activation Mapping for CNN explainability"""
    
    def __init__(self, model: tf.keras.Model, layer_name: Optional[str] = None):
        self.model = model
        self.layer_name = layer_name or self._find_target_layer()
        
    def _find_target_layer(self) -> str:
        """
        Automatically find the last convolutional layer
        
        Returns:
            Name of the target layer
        """
        for layer in reversed(self.model.layers):
            if isinstance(layer, tf.keras.layers.Conv2D):
                return layer.name
        
        # Fallback to the last layer before global pooling
        for i, layer in enumerate(reversed(self.model.layers)):
            if isinstance(layer, (tf.keras.layers.GlobalAveragePooling2D, 
                                 tf.keras.layers.GlobalMaxPooling2D,
                                 tf.keras.layers.Flatten)):
                if i + 1 < len(self.model.layers):
                    return self.model.layers[-(i + 2)].name
        
        # Final fallback
        return self.model.layers[-4].name if len(self.model.layers) > 4 else self.model.layers[-1].name
    
    def generate_heatmap(self, image: np.ndarray, class_idx: Optional[int] = None) -> np.ndarray:
        """
        Generate Grad-CAM heatmap for the given image
        
        Args:
            image: Preprocessed input image (batch_size, height, width, channels)
            class_idx: Target class index. If None, uses predicted class
            
        Returns:
            Heatmap array of shape (height, width)
        """
        try:
            # Ensure image has batch dimension
            if len(image.shape) == 3:
                image = np.expand_dims(image, axis=0)
            
            # Create a model that outputs both predictions and target layer activations
            grad_model = tf.keras.Model(
                inputs=self.model.input,
                outputs=[
                    self.model.get_layer(self.layer_name).output,
                    self.model.output
                ]
            )
            
            # Calculate gradients
            with tf.GradientTape() as tape:
                conv_outputs, predictions = grad_model(image)
                
                # If no class specified, use predicted class
                if class_idx is None:
                    class_idx = tf.argmax(predictions[0])
                
                # Get the score for target class
                class_score = predictions[:, class_idx]
            
            # Calculate gradients of class score with respect to conv layer output
            gradients = tape.gradient(class_score, conv_outputs)
            
            # Pool gradients over spatial dimensions
            pooled_gradients = tf.reduce_mean(gradients, axis=(0, 1, 2))
            
            # Weight conv outputs by gradients
            conv_outputs = conv_outputs[0]  # Remove batch dimension
            
            # Multiply each feature map by its gradient weight
            for i in range(pooled_gradients.shape[0]):
                conv_outputs = conv_outputs[:, :, i] * pooled_gradients[i]
            
            # Average over all feature maps
            heatmap = tf.reduce_mean(conv_outputs, axis=-1)
            
            # Normalize heatmap
            heatmap = tf.maximum(heatmap, 0)  # ReLU
            heatmap = heatmap / tf.reduce_max(heatmap)  # Normalize to [0, 1]
            
            return heatmap.numpy()
            
        except Exception as e:
            logger.error(f"Error generating Grad-CAM heatmap: {str(e)}")
            # Return empty heatmap on error
            return np.zeros((image.shape[1], image.shape[2]))
    
    def create_superimposed_visualization(self, 
                                        original_image: np.ndarray, 
                                        heatmap: np.ndarray,
                                        alpha: float = 0.6) -> np.ndarray:
        """
        Create visualization by superimposing heatmap on original image
        
        Args:
            original_image: Original image (0-1 normalized)
            heatmap: Grad-CAM heatmap (0-1 normalized)
            alpha: Transparency of heatmap overlay
            
        Returns:
            Superimposed visualization
        """
        # Resize heatmap to match image size
        heatmap_resized = cv2.resize(heatmap, (original_image.shape[1], original_image.shape[0]))
        
        # Convert heatmap to RGB colormap
        heatmap_colored = cv2.applyColorMap(
            (heatmap_resized * 255).astype(np.uint8), 
            cv2.COLORMAP_JET
        )
        heatmap_colored = cv2.cvtColor(heatmap_colored, cv2.COLOR_BGR2RGB)
        heatmap_colored = heatmap_colored.astype(np.float32) / 255.0
        
        # Convert original image to proper format
        if original_image.max() <= 1.0:
            original_image = original_image.copy()
        else:
            original_image = original_image / 255.0
        
        # Ensure both images have same shape
        if len(original_image.shape) == 3 and original_image.shape[2] == 3:
            # RGB image
            pass
        elif len(original_image.shape) == 2:
            # Grayscale image - convert to RGB
            original_image = np.stack([original_image] * 3, axis=-1)
        elif len(original_image.shape) == 3 and original_image.shape[2] == 1:
            # Single channel image - convert to RGB
            original_image = np.repeat(original_image, 3, axis=-1)
        
        # Create superimposed image
        superimposed = original_image * (1 - alpha) + heatmap_colored * alpha
        
        # Ensure values are in [0, 1] range
        superimposed = np.clip(superimposed, 0, 1)
        
        return superimposed
    
    def get_top_activations(self, heatmap: np.ndarray, top_k: int = 5) -> list:
        """
        Get coordinates of top-k most activated regions
        
        Args:
            heatmap: Grad-CAM heatmap
            top_k: Number of top regions to return
            
        Returns:
            List of (x, y, activation_value) tuples
        """
        # Find top activations
        flat_indices = np.argpartition(heatmap.ravel(), -top_k)[-top_k:]
        top_coordinates = []
        
        for idx in flat_indices:
            y, x = np.unravel_index(idx, heatmap.shape)
            activation_value = heatmap[y, x]
            top_coordinates.append((int(x), int(y), float(activation_value)))
        
        # Sort by activation value (descending)
        top_coordinates.sort(key=lambda x: x[2], reverse=True)
        
        return top_coordinates

def create_gradcam_visualization(model: tf.keras.Model, 
                               image: np.ndarray,
                               class_idx: Optional[int] = None,
                               layer_name: Optional[str] = None) -> Tuple[np.ndarray, np.ndarray]:
    """
    Convenience function to create Grad-CAM visualization
    
    Args:
        model: Trained Keras model
        image: Input image
        class_idx: Target class for visualization
        layer_name: Target layer name
        
    Returns:
        Tuple of (heatmap, superimposed_image)
    """
    gradcam = GradCAM(model, layer_name)
    heatmap = gradcam.generate_heatmap(image, class_idx)
    
    # Remove batch dimension if present
    vis_image = image[0] if len(image.shape) == 4 else image
    
    superimposed = gradcam.create_superimposed_visualization(vis_image, heatmap)
    
    return heatmap, superimposed