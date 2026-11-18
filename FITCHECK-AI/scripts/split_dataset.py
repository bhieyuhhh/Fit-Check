
import pandas as pd
from pathlib import Path
from sklearn.model_selection import train_test_split

# ==========================================
# FIT CHECK DATASET SPLITTING
# ==========================================

INPUT_CSV = Path("dataset/processed/fitcheck_labels.csv")

OUTPUT_FOLDER = Path("dataset/processed/splits")
OUTPUT_FOLDER.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42

print("FIT CHECK DATASET SPLITTING")
print("=" * 45)

# Load prepared dataset
if not INPUT_CSV.exists():
    raise FileNotFoundError("fitcheck_labels.csv not found!")

df = pd.read_csv(INPUT_CSV)

if df.empty:
    raise ValueError("The prepared dataset is empty!")

print("Total images:", len(df))

# Check whether every clothing type has enough records
class_counts = df["clothing_type"].value_counts()

print("\nORIGINAL CLOTHING TYPE COUNTS:")
print(class_counts.to_string())

if class_counts.min() < 3:
    raise ValueError(
        "At least one clothing type has fewer than 3 images. "
        "Review the dataset before splitting."
    )

# Split 80% training and 20% temporary data
train_df, temp_df = train_test_split(
    df,
    test_size=0.20,
    random_state=RANDOM_STATE,
    stratify=df["clothing_type"]
)

# Split temporary data into 10% validation and 10% testing
val_df, test_df = train_test_split(
    temp_df,
    test_size=0.50,
    random_state=RANDOM_STATE,
    stratify=temp_df["clothing_type"]
)

# Save the three datasets
train_df.to_csv(OUTPUT_FOLDER / "train.csv", index=False)
val_df.to_csv(OUTPUT_FOLDER / "validation.csv", index=False)
test_df.to_csv(OUTPUT_FOLDER / "test.csv", index=False)

# Display results
print("\nDATASET SPLIT RESULTS")
print("-" * 45)

print("Training images:", len(train_df))
print("Validation images:", len(val_df))
print("Testing images:", len(test_df))

print("\nTRAINING CLOTHING COUNTS:")
print(train_df["clothing_type"].value_counts().to_string())

print("\nVALIDATION CLOTHING COUNTS:")
print(val_df["clothing_type"].value_counts().to_string())

print("\nTESTING CLOTHING COUNTS:")
print(test_df["clothing_type"].value_counts().to_string())

print("\nGENDER CATEGORY DISTRIBUTION:")
print(
    pd.concat({
        "Training": train_df["gender_category"].value_counts(),
        "Validation": val_df["gender_category"].value_counts(),
        "Testing": test_df["gender_category"].value_counts()
    }, axis=1).fillna(0).astype(int).to_string()
)

print("\nFILES SAVED:")
print(OUTPUT_FOLDER)

print("\nDATASET SPLITTING COMPLETE!")