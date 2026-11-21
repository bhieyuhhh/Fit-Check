
import os
import json
import numpy as np
import tensorflow as tf

from io import BytesIO
from PIL import Image
from pathlib import Path

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware


# PROJECT PATHS
BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "fitcheck_clothing_best.keras"
CLASS_PATH = BASE_DIR / "models" / "clothing_classes.json"


# LOAD TRAINED MODEL
model = tf.keras.models.load_model(MODEL_PATH)

with open(CLASS_PATH, "r") as file:
    class_data = json.load(file)

# Supports either a list or a dictionary of class names
if isinstance(class_data, dict):
    if "classes" in class_data:
        class_names = class_data["classes"]
    else:
        class_names = list(class_data.keys())
else:
    class_names = class_data


# CREATE FASTAPI APP
app = FastAPI(title="FIT CHECK AI API")


# ALLOW WEBSITE CONNECTIONS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:8765",
        "http://127.0.0.1:8765",
        "https://tryfitcheck.lol",
        "https://www.tryfitcheck.lol"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# HOME / HEALTH CHECK
@app.get("/")
def home():
    return {
        "message": "FIT CHECK AI API is running!",
        "model": "MobileNetV2",
        "classes": class_names
    }


# IMAGE PREDICTION
@app.post("/predict")
async def predict_image(image: UploadFile = File(...)):

    allowed_types = ["image/jpeg", "image/png", "image/webp"]

    if image.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPG, PNG, or WEBP image."
        )

    try:
        image_bytes = await image.read()

        if len(image_bytes) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Image must be 10 MB or smaller."
            )

        img = Image.open(BytesIO(image_bytes)).convert("RGB")
        img = img.resize((224, 224))

        image_array = np.array(img, dtype=np.float32)
        image_array = np.expand_dims(image_array, axis=0)

        predictions = model.predict(image_array, verbose=0)[0]

        top_indices = np.argsort(predictions)[::-1][:3]

        results = []

        for index in top_indices:
            results.append({
                "category": class_names[int(index)],
                "confidence": round(float(predictions[index]) * 100, 2)
            })

        return {
            "success": True,
            "prediction": results[0],
            "top_predictions": results
        }

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(error)}"
        )
