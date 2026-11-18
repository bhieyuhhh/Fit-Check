
import json
import sys
import numpy as np
import tensorflow as tf

from pathlib import Path
from PIL import Image

# PROJECT PATHS
PROJECT_DIR = Path(__file__).resolve().parents[1]

MODEL_PATH = PROJECT_DIR / "models" / "fitcheck_clothing_best.keras"
LABEL_PATH = PROJECT_DIR / "models" / "clothing_classes.json"

IMAGE_SIZE = (224, 224)

print("=" * 50)
print("FIT CHECK - CLOTHING IMAGE PREDICTION")
print("=" * 50)

# CHECK IMAGE ARGUMENT
if len(sys.argv) < 2:
    print("\nPlease provide an image path.")
    print('Example: python scripts/predict_image.py "test_images/pants.jpg"')
    sys.exit(1)

IMAGE_PATH = Path(sys.argv[1])

if not IMAGE_PATH.is_absolute():
    IMAGE_PATH = PROJECT_DIR / IMAGE_PATH

if not IMAGE_PATH.exists():
    print("\nERROR: Image file not found!")
    print("Path:", IMAGE_PATH)
    sys.exit(1)

if not MODEL_PATH.exists() or not LABEL_PATH.exists():
    print("\nERROR: Model or label file is missing!")
    sys.exit(1)

# LOAD MODEL AND LABELS
print("\nLoading trained model...")

model = tf.keras.models.load_model(MODEL_PATH)

with open(LABEL_PATH, "r") as file:
    class_names = json.load(file)

# LOAD AND PREPROCESS IMAGE
print("Loading image...")

try:
    image = Image.open(IMAGE_PATH).convert("RGB")
    image = image.resize(IMAGE_SIZE)

    image_array = np.array(image, dtype=np.float32)
    image_array = np.expand_dims(image_array, axis=0)

except Exception as error:
    print("\nERROR: Unable to load image.")
    print(error)
    sys.exit(1)

# PREDICT
print("\nAnalyzing clothing image...")

predictions = model.predict(image_array, verbose=0)[0]

# GET TOP 3 PREDICTIONS
top_indices = np.argsort(predictions)[::-1][:3]

print("\n" + "=" * 50)
print("PREDICTION RESULTS")
print("=" * 50)

for rank, index in enumerate(top_indices, start=1):
    clothing_type = class_names[index]
    confidence = predictions[index] * 100

    print(
        f"{rank}. {clothing_type}: {confidence:.2f}%"
    )

print("\nImage:", IMAGE_PATH.name)
print("\nPREDICTION COMPLETED!")
print("=" * 50)
