
import tensorflow as tf
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "fitcheck_clothing_best.keras"
OUTPUT_PATH = BASE_DIR / "models" / "fitcheck_browser_savedmodel"

print("FIT CHECK - BROWSER INFERENCE MODEL")
print("=" * 45)

if not MODEL_PATH.exists():
    raise FileNotFoundError(f"Model not found: {MODEL_PATH}")

if OUTPUT_PATH.exists():
    raise FileExistsError(
        f"Output already exists: {OUTPUT_PATH}"
    )

print("Loading trained model...")

original_model = tf.keras.models.load_model(
    MODEL_PATH,
    compile=False
)

print("Building inference-only model...")

inputs = tf.keras.Input(
    shape=(224, 224, 3),
    name="image"
)

# Keep the original trained layers and weights.
x = original_model.get_layer("rescaling")(inputs)

x = original_model.get_layer(
    "mobilenetv2_1.00_224"
)(x, training=False)

x = original_model.get_layer(
    "global_average_pooling2d"
)(x)

x = original_model.get_layer("dropout")(x, training=False)

outputs = original_model.get_layer("dense")(x)

browser_model = tf.keras.Model(
    inputs=inputs,
    outputs=outputs,
    name="fitcheck_browser_model"
)

print("Testing inference model...")

test_input = tf.random.uniform(
    shape=(1, 224, 224, 3),
    minval=0,
    maxval=255
)

prediction = browser_model(test_input, training=False)

print("Output shape:", prediction.shape)
print("Prediction sum:", float(tf.reduce_sum(prediction[0])))

print("Exporting SavedModel...")

browser_model.export(
    str(OUTPUT_PATH),
    format="tf_saved_model"
)

print("\nBROWSER MODEL EXPORT SUCCESSFUL!")
print("Saved to:", OUTPUT_PATH)