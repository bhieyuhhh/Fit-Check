
import pandas as pd
from pathlib import Path

DATASET_PATH = Path("dataset/raw/fashion-product-images-small")
CSV_PATH = DATASET_PATH / "styles.csv"
IMAGE_PATH = DATASET_PATH / "images"

print("FIT CHECK DATASET INSPECTION")
print("=" * 40)

if not CSV_PATH.exists():
    print("ERROR: styles.csv not found!")
    raise SystemExit

df = pd.read_csv(CSV_PATH, encoding="latin1", on_bad_lines="skip")

print("\nTOTAL RECORDS:")
print(len(df))

print("\nAVAILABLE COLUMNS:")
print(df.columns.tolist())

print("\nFIRST 10 RECORDS:")
print(df.head(10).to_string())

for column in ["gender", "masterCategory", "subCategory",
               "articleType", "usage", "season"]:
    if column in df.columns:
        print(f"\nCATEGORY COUNTS: {column}")
        print(df[column].value_counts().to_string())

if IMAGE_PATH.exists():
    image_count = len(list(IMAGE_PATH.glob("*.jpg")))
    print("\nIMAGE COUNT:")
    print(image_count)
else:
    print("\nWARNING: Images folder not found!")

print("\nINSPECTION COMPLETE!")