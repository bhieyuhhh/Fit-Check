
from pathlib import Path
import tensorflow as tf

# FIT CHECK model export
BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "fitcheck_clothing_best.keras"

OUTPUT_PATH = BASE_DIR / "models" / "fitcheck_tfjs_export"

print("FIT CHECK - BROWSER MODEL EXPORT")
print("=" * 45)

# Check that the original model exists
if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

# Avoid overwriting an existing export
if OUTPUT_PATH.exists():
    raise FileExistsError(
        f"Export folder already exists: {OUTPUT_PATH}\n"
        "Please check the folder before running again."
    )

# Load your trained model without its training optimizer
print("Loading trained model...")

model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

# Export a separate copy for browser conversion
print("Exporting model as TensorFlow SavedModel...")

model.export(
    str(OUTPUT_PATH),
    format="tf_saved_model"
)

print("\nEXPORT SUCCESSFUL!")
print("Original model:", MODEL_PATH)
print("Browser export:", OUTPUT_PATH)