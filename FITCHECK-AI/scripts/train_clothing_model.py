
import json
import numpy as np
import pandas as pd
import tensorflow as tf

from pathlib import Path
from sklearn.utils.class_weight import compute_class_weight

# ==========================================
# FIT CHECK CLOTHING CLASSIFICATION MODEL
# ==========================================

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 16
EPOCHS = 10
SEED = 42

SPLIT_PATH = Path("dataset/processed/splits")
MODEL_PATH = Path("models")
MODEL_PATH.mkdir(parents=True, exist_ok=True)

print("FIT CHECK AI MODEL TRAINING")
print("=" * 50)

# Load CSV files
train_df = pd.read_csv(SPLIT_PATH / "train.csv")
val_df = pd.read_csv(SPLIT_PATH / "validation.csv")
test_df = pd.read_csv(SPLIT_PATH / "test.csv")

# Define clothing labels
class_names = sorted(train_df["clothing_type"].unique())
class_to_index = {
    name: index for index, name in enumerate(class_names)
}

print("\nCLOTHING CLASSES:")
print(class_names)

# Convert labels into numerical values
train_labels = train_df["clothing_type"].map(class_to_index).to_numpy()
val_labels = val_df["clothing_type"].map(class_to_index).to_numpy()
test_labels = test_df["clothing_type"].map(class_to_index).to_numpy()

# Image loading function
def load_image(image_path, label):
    image = tf.io.read_file(image_path)
    image = tf.io.decode_jpeg(image, channels=3)
    image = tf.image.resize(image, IMAGE_SIZE)
    image = tf.cast(image, tf.float32)

    return image, label

# Create TensorFlow datasets
def create_dataset(dataframe, labels, training=False):
    dataset = tf.data.Dataset.from_tensor_slices(
        (dataframe["image_path"].astype(str).to_numpy(), labels)
    )

    if training:
        dataset = dataset.shuffle(
            buffer_size=len(dataframe),
            seed=SEED
        )

    dataset = dataset.map(
        load_image,
        num_parallel_calls=2
    )

    dataset = dataset.batch(BATCH_SIZE)
    dataset = dataset.prefetch(1)
    
    return dataset

train_ds = create_dataset(train_df, train_labels, training=True)
val_ds = create_dataset(val_df, val_labels)
test_ds = create_dataset(test_df, test_labels)

# Calculate class weights to help with imbalanced categories
weights = compute_class_weight(
    class_weight="balanced",
    classes=np.arange(len(class_names)),
    y=train_labels
)

class_weights = {
    index: float(weight)
    for index, weight in enumerate(weights)
}

print("\nCLASS WEIGHTS:")
print(class_weights)

# Data augmentation
augmentation = tf.keras.Sequential([
    tf.keras.layers.RandomFlip("horizontal"),
    tf.keras.layers.RandomRotation(0.05),
    tf.keras.layers.RandomZoom(0.10)
])

# Load pretrained MobileNetV2
base_model = tf.keras.applications.MobileNetV2(
    input_shape=(224, 224, 3),
    include_top=False,
    weights="imagenet"
)

# Freeze pretrained layers initially
base_model.trainable = False

# Build FIT CHECK model
inputs = tf.keras.Input(shape=(224, 224, 3))

x = augmentation(inputs)
x = tf.keras.layers.Rescaling(
    scale=1.0 / 127.5,
    offset=-1
)(x)

x = base_model(x, training=False)
x = tf.keras.layers.GlobalAveragePooling2D()(x)
x = tf.keras.layers.Dropout(0.3)(x)

outputs = tf.keras.layers.Dense(
    len(class_names),
    activation="softmax"
)(x)

model = tf.keras.Model(inputs, outputs)

model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=0.001),
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()

# Training callbacks
callbacks = [
    tf.keras.callbacks.BackupAndRestore(
        backup_dir=str(MODEL_PATH / "training_backup")
    ),  

    tf.keras.callbacks.ModelCheckpoint(
        filepath=str(MODEL_PATH / "fitcheck_clothing_best.keras"),
        monitor="val_loss",
        save_best_only=True
    ),

    tf.keras.callbacks.EarlyStopping(
        monitor="val_loss",
        patience=3,
        restore_best_weights=True
    ),

    tf.keras.callbacks.ReduceLROnPlateau(
        monitor="val_loss",
        factor=0.2,
        patience=2,
        min_lr=0.00001
    )
]

# Train model
print("\nSTARTING TRAINING...")

history = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=EPOCHS,
    class_weight=class_weights,
    callbacks=callbacks
)

# Load best model
best_model = tf.keras.models.load_model(
    MODEL_PATH / "fitcheck_clothing_best.keras"
)

# Evaluate using unseen test images
print("\nTESTING MODEL...")

test_loss, test_accuracy = best_model.evaluate(test_ds)

print("\nFINAL TEST RESULTS")
print("=" * 50)
print(f"Test Loss: {test_loss:.4f}")
print(f"Test Accuracy: {test_accuracy * 100:.2f}%")

# Save class labels for later predictions
with open(MODEL_PATH / "clothing_classes.json", "w") as file:
    json.dump(class_names, file, indent=4)

print("\nMODEL SAVED SUCCESSFULLY!")
print("Model:", MODEL_PATH / "fitcheck_clothing_best.keras")
print("Labels:", MODEL_PATH / "clothing_classes.json")
