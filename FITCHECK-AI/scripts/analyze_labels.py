
import pandas as pd
from pathlib import Path

CSV_PATH = Path("dataset/processed/fitcheck_labels.csv")

df = pd.read_csv(CSV_PATH)

print("FIT CHECK LABEL ANALYSIS")
print("=" * 50)

# Count each clothing type and gender combination
cross_table = pd.crosstab(
    df["clothing_type"],
    df["gender_category"],
    margins=True
)

print("\nCLOTHING TYPE VS GENDER:")
print(cross_table.to_string())

# Calculate percentages
print("\nGENDER DISTRIBUTION PER CLOTHING TYPE (%):")

percentage_table = pd.crosstab(
    df["clothing_type"],
    df["gender_category"],
    normalize="index"
) * 100

print(percentage_table.round(2).to_string())

# Check missing labels
print("\nMISSING VALUES:")
print(df[["clothing_type", "gender_category"]].isnull().sum())

print("\nANALYSIS COMPLETE!")
