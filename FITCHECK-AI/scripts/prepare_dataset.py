
import pandas as pd
from pathlib import Path

# ==========================================
# FIT CHECK DATASET PREPARATION
# ==========================================

BASE_PATH = Path("dataset/raw/fashion-product-images-small")
CSV_PATH = BASE_PATH / "styles.csv"
IMAGE_FOLDER = BASE_PATH / "images"

OUTPUT_FOLDER = Path("dataset/processed")
OUTPUT_FOLDER.mkdir(parents=True, exist_ok=True)

OUTPUT_CSV = OUTPUT_FOLDER / "fitcheck_labels.csv"

# Map Kaggle article types to FIT CHECK clothing types
CLOTHING_MAP = {
    "Shirts": "Shirt",
    "Tshirts": "T-shirt",
    "Tops": "Top",
    "Longsleeve": "Longsleeve",

    "Jeans": "Pants",
    "Trousers": "Pants",
    "Track Pants": "Pants",
    "Leggings": "Pants",
    "Capris": "Pants",
    "Jeggings": "Pants",
    "Lounge Pants": "Pants",

    "Shorts": "Shorts",
    "Lounge Shorts": "Shorts",

    "Skirts": "Skirt",
    "Dresses": "Dress",

    "Jackets": "Jacket",
    "Rain Jacket": "Jacket",
    "Blazers": "Jacket"
}

# Map Kaggle gender labels
GENDER_MAP = {
    "Men": "Male",
    "Boys": "Male",
    "Women": "Female",
    "Girls": "Female",
    "Unisex": "Unisex"
}

print("FIT CHECK DATASET PREPARATION")
print("=" * 45)

# Check source files
if not CSV_PATH.exists():
    raise FileNotFoundError(f"CSV not found: {CSV_PATH}")

if not IMAGE_FOLDER.exists():
    raise FileNotFoundError(f"Images folder not found: {IMAGE_FOLDER}")

# Read Kaggle CSV
df = pd.read_csv(CSV_PATH, encoding="latin1", on_bad_lines="skip")

print("Original records:", len(df))

# Keep clothing products only
df = df[df["masterCategory"] == "Apparel"].copy()

# Keep only selected clothing types
df = df[df["articleType"].isin(CLOTHING_MAP.keys())].copy()

# Convert Kaggle labels to FIT CHECK labels
df["clothing_type"] = df["articleType"].map(CLOTHING_MAP)
df["gender_category"] = df["gender"].map(GENDER_MAP)

# Remove unsupported gender labels
df = df.dropna(subset=["clothing_type", "gender_category"])

# Check whether corresponding images exist
df["image_path"] = df["id"].astype(str).apply(
    lambda image_id: str(IMAGE_FOLDER / f"{image_id}.jpg")
)

df["image_exists"] = df["image_path"].apply(
    lambda path: Path(path).exists()
)

# Keep records with existing images
df = df[df["image_exists"]].copy()

# Select final columns
final_df = df[
    ["id", "image_path", "clothing_type", "gender_category"]
].copy()

# Save prepared labels
final_df.to_csv(OUTPUT_CSV, index=False)

# Display results
print("\nPREPARATION RESULTS")
print("-" * 45)

print("Total usable images:", len(final_df))

print("\nCLOTHING TYPE COUNTS:")
print(final_df["clothing_type"].value_counts().to_string())

print("\nGENDER CATEGORY COUNTS:")
print(final_df["gender_category"].value_counts().to_string())

print("\nCLOTHING TYPE + GENDER COUNTS:")
print(
    final_df.groupby(
        ["clothing_type", "gender_category"]
    ).size().to_string()
)

print("\nOUTPUT FILE:")
print(OUTPUT_CSV)

print("\nDATASET PREPARATION COMPLETE!")