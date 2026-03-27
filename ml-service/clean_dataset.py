# ================================================
# FILE    : clean_dataset.py
# DATASET : LIMFADD (Instagram Fake Account)
# SOURCE  : https://www.tapadhirdas.com/das-lab/datasets/limfadd
# RUN     : py clean_dataset.py
# OUTPUT  : cleaned_dataset.csv
# ================================================

import pandas as pd
import numpy as np
import warnings
warnings.filterwarnings('ignore')

print("=" * 60)
print("   LIMFADD DATASET CLEANING")
print("   Instagram Fake Account Detection")
print("=" * 60)

# -----------------------------------------------
# DATASET INFO:
# 15,000 records - 4 equal classes:
#   Real : 3750  genuine accounts
#   Bot  : 3750  automated bot accounts
#   Scam : 3750  scam/phishing accounts
#   Spam : 3750  spam accounts
#
# COLUMNS:
#   Followers, Following, Following/Followers,
#   Posts, Posts/Followers, Bio, Profile Picture,
#   External Link, Mutual Friends, Threads, Labels
# -----------------------------------------------

# STEP 1: LOAD DATASET
print("\n[1] Loading LIMFADD.csv ...")
df = None
for enc in ['utf-8', 'latin1', 'cp1252', 'iso-8859-1']:
    try:
        df = pd.read_csv('LIMFADD.csv', encoding=enc, on_bad_lines='skip')
        print(f"    Encoding used : {enc} OK")
        break
    except:
        continue

if df is None:
    print("    ERROR: Cannot load LIMFADD.csv")
    print("    Download from: https://www.tapadhirdas.com/das-lab/datasets/limfadd")
    exit()

print(f"    Total Rows    : {df.shape[0]}")
print(f"    Total Columns : {df.shape[1]}")
print(f"    Class Counts  : {df['Labels'].value_counts().to_dict()}")

# STEP 2: FIX COLUMN NAMES
print("\n[2] Fixing column names ...")
df.columns = df.columns.str.strip().str.replace(' ', '_')
print(f"    Columns : {df.columns.tolist()}")

# STEP 3: CONVERT STRING TO NUMERIC
print("\n[3] Converting string to numeric ...")
df['Following/Followers'] = pd.to_numeric(df['Following/Followers'], errors='coerce')
df['Posts/Followers']     = pd.to_numeric(df['Posts/Followers'],     errors='coerce')
print("    Done")

# STEP 4: FIX MISSING VALUES
print("\n[4] Handling missing values ...")
print(f"    Missing BEFORE : {df.isnull().sum().sum()}")
df['Following/Followers'] = df['Following/Followers'].fillna(df['Following/Followers'].median())
df['Posts/Followers']     = df['Posts/Followers'].fillna(df['Posts/Followers'].median())
print(f"    Missing AFTER  : {df.isnull().sum().sum()}")

# STEP 5: ENCODE YES/NO COLUMNS
print("\n[5] Encoding Yes/No columns ...")
def encode_yes_no(value):
    return 1 if str(value).strip().lower() == 'yes' else 0

for col in ['Bio', 'Profile_Picture', 'External_Link', 'Threads']:
    df[col] = df[col].apply(encode_yes_no)
    print(f"    {col} -> 0 or 1")

# STEP 6: ENCODE LABELS
# Binary: Real=0, Bot/Scam/Spam=1
print("\n[6] Encoding Labels ...")
print(f"    Original : {df['Labels'].value_counts().to_dict()}")
df['Account_Type'] = df['Labels'].str.strip()
df['Labels'] = df['Labels'].apply(
    lambda x: 0 if str(x).strip().lower() == 'real' else 1
)
print(f"    Real (0) : {(df['Labels']==0).sum()}")
print(f"    Fake (1) : {(df['Labels']==1).sum()}")

# STEP 7: REMOVE DUPLICATES
print("\n[7] Removing duplicates ...")
before = len(df)
df = df.drop_duplicates().reset_index(drop=True)
print(f"    Removed : {before - len(df)} rows")

# STEP 8: CAP OUTLIERS
print("\n[8] Capping outliers ...")
for col in ['Followers','Following','Following/Followers','Posts','Posts/Followers','Mutual_Friends']:
    Q1=df[col].quantile(0.25); Q3=df[col].quantile(0.75); IQR=Q3-Q1
    df[col]=df[col].clip(lower=Q1-1.5*IQR, upper=Q3+1.5*IQR)
    print(f"    {col} capped")

# STEP 9: SAVE
print("\n[9] Saving cleaned_dataset.csv ...")
df.to_csv('cleaned_dataset.csv', index=False)

print("\n" + "=" * 60)
print("   CLEANING COMPLETE - SUMMARY")
print("=" * 60)
print(f"   Dataset    : LIMFADD Instagram")
print(f"   Total Rows : {len(df)}")
print(f"   Real (0)   : {(df['Labels']==0).sum()}")
print(f"   Fake (1)   : {(df['Labels']==1).sum()}")
print(f"     Bot      : {(df['Account_Type']=='Bot').sum()}")
print(f"     Scam     : {(df['Account_Type']=='Scam').sum()}")
print(f"     Spam     : {(df['Account_Type']=='Spam').sum()}")
print(f"   Missing    : {df.isnull().sum().sum()}")
print(f"   Saved      : cleaned_dataset.csv")
print("=" * 60)
print("   NEXT -> py train_model.py")
print("=" * 60)
