# ================================================
# FILE    : generate_data.py
# PURPOSE : Generate enhanced synthetic dataset
#           with 5 extra derived features
# RUN     : py generate_data.py
# OUTPUT  : enhanced_dataset.csv
# ================================================

import pandas as pd
import numpy as np
import warnings
warnings.filterwarnings('ignore')

np.random.seed(42)

print("=" * 60)
print("   GENERATING ENHANCED SYNTHETIC DATASET")
print("=" * 60)

# -----------------------------------------------
# STEP 1: LOAD ORIGINAL LIMFADD
# -----------------------------------------------
print("\n[1] Loading LIMFADD.csv ...")
df = None
for enc in ['utf-8', 'latin1', 'cp1252']:
    try:
        df = pd.read_csv('LIMFADD.csv', encoding=enc, on_bad_lines='skip')
        print(f"    Loaded with {enc}")
        break
    except:
        continue

df.columns = df.columns.str.strip().str.replace(' ', '_')
df['Following/Followers'] = pd.to_numeric(df['Following/Followers'], errors='coerce').fillna(0)
df['Posts/Followers']     = pd.to_numeric(df['Posts/Followers'],     errors='coerce').fillna(0)

def enc_yn(v): return 1 if str(v).strip().lower() == 'yes' else 0
for col in ['Bio','Profile_Picture','External_Link','Threads']:
    df[col] = df[col].apply(enc_yn)

df['Account_Type'] = df['Labels'].str.strip()
df['Labels']       = df['Labels'].apply(lambda x: 0 if str(x).strip().lower()=='real' else 1)
df = df.drop_duplicates().reset_index(drop=True)

print(f"    LIMFADD rows : {len(df)}")

# -----------------------------------------------
# STEP 2: ADD DERIVED FEATURES TO LIMFADD
# These are computed from existing features
# No new user input needed!
# -----------------------------------------------
print("\n[2] Adding derived features to LIMFADD ...")

# Feature 11: presence_score (0-4 scale)
# How complete is the profile?
df['presence_score'] = (
    df['Bio'] + df['Profile_Picture'] +
    df['External_Link'] + df['Threads']
).astype(float)

# Feature 12: activity_score
# Active profile = posts + bio
df['activity_score'] = (df['Posts/Followers'] * df['Bio']).round(4)

# Feature 13: suspicion_score
# High following ratio with no mutual friends = suspicious
df['suspicion_score'] = (
    df['Following/Followers'] / (df['Mutual_Friends'] + 1)
).round(4)

# Feature 14: isolation_score
# No mutual friends relative to followers = isolated = fake
df['isolation_score'] = (
    1 - (df['Mutual_Friends'] / (df['Followers'] + 1))
).clip(0, 1).round(4)

# Feature 15: profile_completeness
# Weighted score of all profile fields
df['profile_completeness'] = (
    (df['Bio'] * 0.3) +
    (df['Profile_Picture'] * 0.3) +
    (df['External_Link'] * 0.2) +
    (df['Threads'] * 0.2)
).round(4)

print(f"    Added 5 derived features ✅")
print(f"    Total features now : 15")

# -----------------------------------------------
# STEP 3: GENERATE SYNTHETIC DATA
# 5000 extra records per class
# -----------------------------------------------
print("\n[3] Generating synthetic data ...")

def gen_synthetic(account_type, n=5000):
    rows = []
    np.random.seed(hash(account_type) % 999999)

    for _ in range(n):
        if account_type == 'Real':
            followers   = np.random.randint(100, 50000)
            following   = np.random.randint(50,  min(followers * 2, 5000))
            posts       = np.random.randint(10,  5000)
            mutual      = np.random.randint(5,   min(followers // 2, 500))
            bio         = np.random.choice([0, 1], p=[0.1, 0.9])
            pic         = np.random.choice([0, 1], p=[0.05, 0.95])
            link        = np.random.choice([0, 1], p=[0.4, 0.6])
            threads     = np.random.choice([0, 1], p=[0.5, 0.5])
            label       = 0

        elif account_type == 'Bot':
            followers   = np.random.randint(1, 100)
            following   = np.random.randint(1000, 10000)
            posts       = np.random.randint(0, 10)
            mutual      = np.random.randint(0, 3)
            bio         = np.random.choice([0, 1], p=[0.85, 0.15])
            pic         = np.random.choice([0, 1], p=[0.7, 0.3])
            link        = np.random.choice([0, 1], p=[0.8, 0.2])
            threads     = np.random.choice([0, 1], p=[0.95, 0.05])
            label       = 1

        elif account_type == 'Scam':
            followers   = np.random.randint(5, 500)
            following   = np.random.randint(200, 3000)
            posts       = np.random.randint(1, 50)
            mutual      = np.random.randint(0, 5)
            bio         = np.random.choice([0, 1], p=[0.3, 0.7])
            pic         = np.random.choice([0, 1], p=[0.2, 0.8])
            link        = np.random.choice([0, 1], p=[0.1, 0.9])
            threads     = np.random.choice([0, 1], p=[0.9, 0.1])
            label       = 1

        elif account_type == 'Spam':
            followers   = np.random.randint(50, 2000)
            following   = np.random.randint(500, 8000)
            posts       = np.random.randint(5, 200)
            mutual      = np.random.randint(0, 10)
            bio         = np.random.choice([0, 1], p=[0.4, 0.6])
            pic         = np.random.choice([0, 1], p=[0.3, 0.7])
            link        = np.random.choice([0, 1], p=[0.3, 0.7])
            threads     = np.random.choice([0, 1], p=[0.8, 0.2])
            label       = 1

        ff_ratio = round(following / (followers + 1), 4)
        pf_ratio = round(posts    / (followers + 1), 4)

        # Derived features
        presence    = float(bio + pic + link + threads)
        activity    = round(pf_ratio * bio, 4)
        suspicion   = round(ff_ratio / (mutual + 1), 4)
        isolation   = round(1 - (mutual / (followers + 1)), 4)
        isolation   = max(0, min(1, isolation))
        completeness= round(bio*0.3 + pic*0.3 + link*0.2 + threads*0.2, 4)

        rows.append({
            'Followers'            : followers,
            'Following'            : following,
            'Following/Followers'  : ff_ratio,
            'Posts'                : posts,
            'Posts/Followers'      : pf_ratio,
            'Bio'                  : bio,
            'Profile_Picture'      : pic,
            'External_Link'        : link,
            'Mutual_Friends'       : mutual,
            'Threads'              : threads,
            'presence_score'       : presence,
            'activity_score'       : activity,
            'suspicion_score'      : suspicion,
            'isolation_score'      : isolation,
            'profile_completeness' : completeness,
            'Account_Type'         : account_type,
            'Labels'               : label
        })
    return rows

all_synthetic = []
for atype in ['Real', 'Bot', 'Scam', 'Spam']:
    rows = gen_synthetic(atype, 5000)
    all_synthetic.extend(rows)
    print(f"    {atype}: 5000 synthetic records generated ✅")

syn_df = pd.DataFrame(all_synthetic)

# -----------------------------------------------
# STEP 4: COMBINE LIMFADD + SYNTHETIC
# -----------------------------------------------
print("\n[4] Combining LIMFADD + Synthetic ...")

# Ensure LIMFADD has same columns
limfadd_cols = [
    'Followers','Following','Following/Followers',
    'Posts','Posts/Followers','Bio','Profile_Picture',
    'External_Link','Mutual_Friends','Threads',
    'presence_score','activity_score','suspicion_score',
    'isolation_score','profile_completeness','Account_Type','Labels'
]
df_combined = pd.concat(
    [df[limfadd_cols], syn_df[limfadd_cols]],
    ignore_index=True
)
df_combined = df_combined.drop_duplicates().reset_index(drop=True)

print(f"    LIMFADD records   : {len(df)}")
print(f"    Synthetic records : {len(syn_df)}")
print(f"    Combined total    : {len(df_combined)}")
print(f"    Real (0)          : {(df_combined['Labels']==0).sum()}")
print(f"    Fake (1)          : {(df_combined['Labels']==1).sum()}")

# -----------------------------------------------
# STEP 5: CAP OUTLIERS
# -----------------------------------------------
print("\n[5] Capping outliers ...")
for col in ['Followers','Following','Following/Followers',
            'Posts','Posts/Followers','Mutual_Friends',
            'suspicion_score']:
    Q1  = df_combined[col].quantile(0.25)
    Q3  = df_combined[col].quantile(0.75)
    IQR = Q3 - Q1
    df_combined[col] = df_combined[col].clip(
        lower=Q1-1.5*IQR, upper=Q3+1.5*IQR
    )
print("    Done ✅")

# -----------------------------------------------
# STEP 6: SAVE
# -----------------------------------------------
print("\n[6] Saving enhanced_dataset.csv ...")
df_combined.to_csv('enhanced_dataset.csv', index=False)

print("\n" + "=" * 60)
print("   GENERATION COMPLETE")
print("=" * 60)
print(f"   Total Records  : {len(df_combined)}")
print(f"   Total Features : 15")
print(f"   Real (0)       : {(df_combined['Labels']==0).sum()}")
print(f"   Fake (1)       : {(df_combined['Labels']==1).sum()}")
print(f"   Saved          : enhanced_dataset.csv")
print("=" * 60)
print("   NEXT -> py train_model.py")
print("=" * 60)
