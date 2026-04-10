"""
Grad-CAM implementation for model explainability
Generates heatmaps showing which regions of the image influenced the prediction
"""
import numpy as np
import tensorflow as tf
import cv2
from pathlib import Path
import matplotlib.pyplot as plt
import io
import base64


class GradCAM:
    """
    Gradient-weighted Class Activation Mapping for CNN visualization
    """

    def __init__(self, model, layer_name: str = None):
        """
        Initialize GradCAM

        Args:
            model: Keras model
            layer_name: Name of the convolutional layer to use for visualization
                       If None, uses the last conv layer
        """
        self.model = model
        self.layer_name = layer_name or self._find_last_conv_layer()

        # Create gradient model
        self.grad_model = tf.keras.models.Model(
            inputs=[self.model.inputs],
            outputs=[
                self.model.get_layer(self.layer_name).output,
                self.model.output
            ]
        )

    def _is_conv_layer(self, layer) -> bool:
        """Check whether a layer is convolutional."""
        return isinstance(
            layer,
            (
                tf.keras.layers.Conv1D,
                tf.keras.layers.Conv2D,
                tf.keras.layers.Conv3D,
                tf.keras.layers.SeparableConv1D,
                tf.keras.layers.SeparableConv2D,
                tf.keras.layers.DepthwiseConv2D,
            ),
        )

    def _iter_layers_reverse(self, model):
        """Yield layers in reverse order, recursively traversing nested models."""
        for layer in reversed(model.layers):
            if isinstance(layer, tf.keras.Model):
                yield from self._iter_layers_reverse(layer)
            else:
                yield layer

    def _find_last_conv_layer(self) -> str:
        """Find the name of the last convolutional layer, including nested models."""
        for layer in self._iter_layers_reverse(self.model):
            if self._is_conv_layer(layer) or 'conv' in layer.name.lower():
                return layer.name
        raise ValueError("Could not find a convolutional layer in the model")

    def generate_heatmap(self, image: np.ndarray, class_idx: int = None) -> np.ndarray:
        """
        Generate Grad-CAM heatmap for an image

        Args:
            image: Preprocessed image array (1, H, W, C)
            class_idx: Class index to visualize. If None, uses predicted class

        Returns:
            Heatmap array (H, W)
        """
        # Ensure image has batch dimension
        if len(image.shape) == 3:
            image = np.expand_dims(image, axis=0)

        # Get gradient and activations
        with tf.GradientTape() as tape:
            conv_output, predictions = self.grad_model(image)
            if class_idx is None:
                class_idx = tf.argmax(predictions[0])
            class_output = predictions[:, class_idx]

        # Compute gradients
        grads = tape.gradient(class_output, conv_output)

        # Global average pooling of gradients
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        # Weight the feature maps by the gradients
        conv_output = conv_output[0]
        heatmap = conv_output @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap)

        # Normalize heatmap
        heatmap = tf.maximum(heatmap, 0) / (tf.math.reduce_max(heatmap) + 1e-10)

        return heatmap.numpy()

    def overlay_heatmap(
        self,
        image: np.ndarray,
        heatmap: np.ndarray,
        alpha: float = 0.4,
        colormap: int = cv2.COLORMAP_JET
    ) -> np.ndarray:
        """
        Overlay heatmap on the original image

        Args:
            image: Original image (H, W, C) in RGB format [0, 255]
            heatmap: Grad-CAM heatmap
            alpha: Transparency of the heatmap overlay
            colormap: OpenCV colormap to use

        Returns:
            Superimposed image (H, W, C) in RGB format
        """
        # Resize heatmap to match image size
        heatmap_resized = cv2.resize(heatmap, (image.shape[1], image.shape[0]))

        # Convert heatmap to colormap
        heatmap_colored = cv2.applyColorMap(
            np.uint8(255 * heatmap_resized),
            colormap
        )
        heatmap_colored = cv2.cvtColor(heatmap_colored, cv2.COLOR_BGR2RGB)

        # Ensure image is in correct format
        if image.max() <= 1.0:
            image = (image * 255).astype(np.uint8)


        # Superimpose
        superimposed = cv2.addWeighted(image, 1 - alpha, heatmap_colored, alpha, 0)

        return superimposed

    def visualize(
        self,
        image: np.ndarray,
        class_idx: int = None,
        save_path: str = None
    ) -> tuple:
        """
        Generate and visualize Grad-CAM for an image

        Args:
            image: Preprocessed image (preprocessed for model, with batch dim)
            class_idx: Class to visualize
            save_path: Path to save visualization

        Returns:
            (heatmap, superimposed_image, base64_encoded_image)
        """
        # Generate heatmap
        heatmap = self.generate_heatmap(image, class_idx)

        # Get original image for visualization
        # Reverse preprocessing
        if len(image.shape) == 4:
            vis_image = image[0].copy()
        else:
            vis_image = image.copy()

        # Rescale to [0, 255] for visualization
        vis_image = ((vis_image - vis_image.min()) /
                     (vis_image.max() - vis_image.min()) * 255).astype(np.uint8)

        # Create overlay
        superimposed = self.overlay_heatmap(vis_image, heatmap)

        # Encode to base64 for API response
        _, buffer = cv2.imencode('.png', cv2.cvtColor(superimposed, cv2.COLOR_RGB2BGR))
        base64_image = base64.b64encode(buffer).decode('utf-8')

        # Save if path provided
        if save_path:
            self._save_visualization(vis_image, heatmap, superimposed, save_path)

        return heatmap, superimposed, base64_image

    def _save_visualization(
        self,
        original: np.ndarray,
        heatmap: np.ndarray,
        superimposed: np.ndarray,
        save_path: str
    ):
        """Save visualization to file"""
        fig, axes = plt.subplots(1, 3, figsize=(15, 5))

        axes[0].imshow(original)
        axes[0].set_title('Original Image')
        axes[0].axis('off')

        axes[1].imshow(heatmap, cmap='jet')
        axes[1].set_title('Grad-CAM Heatmap')
        axes[1].axis('off')

        axes[2].imshow(superimposed)
        axes[2].set_title('Superimposed')
        axes[2].axis('off')

        plt.tight_layout()
        plt.savefig(save_path, dpi=150, bbox_inches='tight')
        plt.close()


def generate_gradcam_explanation(
    model,
    image: np.ndarray,
    class_idx: int = None,
    layer_name: str = None
) -> dict:
    """
    High-level function to generate Grad-CAM explanation

    Args:
        model: Trained Keras model
        image: Preprocessed image
        class_idx: Class to explain
        layer_name: Conv layer to use

    Returns:
        Dictionary with heatmap and base64 encoded visualization
    """
    gradcam = GradCAM(model, layer_name)
    heatmap, superimposed, base64_img = gradcam.visualize(image, class_idx)

    return {
        'heatmap': heatmap.tolist(),
        'visualization': base64_img,
        'explanation': 'Highlighted regions indicate areas that most influenced the model prediction'
    }
