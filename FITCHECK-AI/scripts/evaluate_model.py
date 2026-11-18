
import json
import numpy as np
import pandas as pd
import tensorflow as tf
import matplotlib.pyplot as plt

from pathlib import Path
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    ConfusionMatrixDisplay
)

# FILE PATHS
MODEL_PATH = Path("models/fitcheck_clothing_best.keras")
LABEL_PATH = Path("models/clothing_classes.json")
TEST_PATH = Path("dataset/processed/splits/test.csv")

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 32

print("FIT CHECK MODEL EVALUATION")
print("=" * 50)

# LOAD MODEL AND LABELS
model = tf.keras.models.load_model(MODEL_PATH)

with open(LABEL_PATH, "r") as file:
    class_names = json.load(file)

test_df = pd.read_csv(TEST_PATH)

print("\nClothing classes:", class_names)
print("Test images:", len(test_df))

# LOAD TEST IMAGES
def load_image(image_path):
    image = tf.io.read_file(image_path)
    image = tf.io.decode_jpeg(image, channels=3)
    image = tf.image.resize(image, IMAGE_SIZE)
    image = tf.cast(image, tf.float32)
    return image

test_ds = tf.data.Dataset.from_tensor_slices(
    test_df["image_path"].astype(str).to_numpy()
)

test_ds = test_ds.map(
    load_image,
    num_parallel_calls=2
)

test_ds = test_ds.batch(BATCH_SIZE).prefetch(1)

# GET ACTUAL AND PREDICTED LABELS
print("\nPredicting test images...")

predictions = model.predict(test_ds)
predicted_labels = np.argmax(predictions, axis=1)

actual_labels = (
    test_df["clothing_type"]
    .map({name: index for index, name in enumerate(class_names)})
    .to_numpy()
)

# CLASSIFICATION REPORT
report = classification_report(
    actual_labels,
    predicted_labels,
    labels=np.arange(len(class_names)),
    target_names=class_names,
    zero_division=0
)

print("\nCLASSIFICATION REPORT")
print("=" * 50)
print(report)

# SAVE REPORT
output_folder = Path("evaluation")
output_folder.mkdir(exist_ok=True)

with open(output_folder / "classification_report.txt", "w") as file:
    file.write(report)

# CONFUSION MATRIX
matrix = confusion_matrix(
    actual_labels,
    predicted_labels,
    labels=np.arange(len(class_names))
)

display = ConfusionMatrixDisplay(
    confusion_matrix=matrix,
    display_labels=class_names
)

fig, ax = plt.subplots(figsize=(11, 9))

display.plot(
    ax=ax,
    cmap="Blues",
    xticks_rotation=45,
    values_format="d"
)

plt.title("FIT CHECK Clothing Classification")
plt.tight_layout()

plt.savefig(
    output_folder / "confusion_matrix.png",
    dpi=300
)

plt.close()

print("\nEVALUATION COMPLETED!")
print("Report:", output_folder / "classification_report.txt")
print("Confusion matrix:", output_folder / "confusion_matrix.png")
