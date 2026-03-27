# # ================================================
# # FILE    : train_model.py
# # PURPOSE : Train ENSEMBLE model (3 models vote)
# #           15 features, confidence zones
# # RUN     : py train_model.py
# # OUTPUT  : model_lr.pkl, model_rf.pkl,
# #           model_xgb.pkl, scaler.pkl
# # ================================================

# import pandas as pd
# import numpy as np
# import joblib
# import warnings
# warnings.filterwarnings('ignore')

# from sklearn.model_selection  import train_test_split, cross_val_score
# from sklearn.preprocessing    import StandardScaler
# from sklearn.linear_model     import LogisticRegression
# from sklearn.ensemble         import RandomForestClassifier, VotingClassifier
# from sklearn.metrics          import (
#     accuracy_score, precision_score,
#     recall_score, f1_score,
#     roc_auc_score, confusion_matrix,
#     classification_report
# )

# try:
#     from xgboost import XGBClassifier
#     xgb_available = True
# except:
#     xgb_available = False

# try:
#     from imblearn.over_sampling import SMOTE
#     smote_available = True
# except:
#     smote_available = False

# print("=" * 65)
# print("   ENSEMBLE ML MODEL TRAINING")
# print("   15 Features + 3 Models Voting Together")
# print("=" * 65)

# # -----------------------------------------------
# # STEP 1: LOAD ENHANCED DATASET
# # -----------------------------------------------
# print("\n[1] Loading enhanced_dataset.csv ...")
# df = pd.read_csv('enhanced_dataset.csv')

# # Drop non-feature columns
# if 'Account_Type' in df.columns:
#     df = df.drop('Account_Type', axis=1)

# print(f"    Total rows   : {len(df)}")
# print(f"    Real (0)     : {(df['Labels']==0).sum()}")
# print(f"    Fake (1)     : {(df['Labels']==1).sum()}")
# print(f"    Features     : {len(df.columns)-1}")

# # -----------------------------------------------
# # STEP 2: FEATURES AND LABEL
# # All 15 features:
# # Original 10 from LIMFADD +
# # 5 derived features
# # -----------------------------------------------
# print("\n[2] Setting up features ...")
# feature_cols = [
#     # Original LIMFADD features
#     'Followers', 'Following', 'Following/Followers',
#     'Posts', 'Posts/Followers', 'Bio',
#     'Profile_Picture', 'External_Link',
#     'Mutual_Friends', 'Threads',
#     # Derived features (auto computed)
#     'presence_score', 'activity_score',
#     'suspicion_score', 'isolation_score',
#     'profile_completeness'
# ]

# X = df[feature_cols]
# y = df['Labels']

# print(f"    Features ({len(feature_cols)}):")
# for i, f in enumerate(feature_cols, 1):
#     tag = "(original)" if i <= 10 else "(derived) "
#     print(f"    {i:2}. {f:30} {tag}")

# # -----------------------------------------------
# # STEP 3: TRAIN / TEST SPLIT
# # -----------------------------------------------
# print("\n[3] Train/Test split 80% / 20% ...")
# X_train, X_test, y_train, y_test = train_test_split(
#     X, y, test_size=0.2, random_state=42, stratify=y
# )
# print(f"    Train : {X_train.shape[0]} rows")
# print(f"    Test  : {X_test.shape[0]} rows")

# # -----------------------------------------------
# # STEP 4: BALANCE CLASSES WITH SMOTE
# # -----------------------------------------------
# print("\n[4] Balancing classes ...")
# print(f"    BEFORE → Real:{(y_train==0).sum()} Fake:{(y_train==1).sum()}")
# if smote_available:
#     smote = SMOTE(random_state=42)
#     X_train, y_train = smote.fit_resample(X_train, y_train)
#     print(f"    AFTER  → Real:{(y_train==0).sum()} Fake:{(y_train==1).sum()} ✅")
# else:
#     print("    SMOTE not available - using class_weight=balanced")

# # -----------------------------------------------
# # STEP 5: SCALE FEATURES
# # -----------------------------------------------
# print("\n[5] Scaling features ...")
# scaler     = StandardScaler()
# X_train_sc = scaler.fit_transform(X_train)
# X_test_sc  = scaler.transform(X_test)
# joblib.dump(scaler, 'scaler.pkl')
# print("    scaler.pkl saved ✅")

# # -----------------------------------------------
# # STEP 6: TRAIN ALL 3 MODELS
# # -----------------------------------------------
# print("\n[6] Training individual models ...")

# lr_model = LogisticRegression(
#     max_iter=2000, random_state=42,
#     class_weight='balanced', C=1.0
# )
# rf_model = RandomForestClassifier(
#     n_estimators=200, random_state=42,
#     class_weight='balanced',
#     max_depth=15, min_samples_split=5
# )

# models = {
#     'Logistic Regression': lr_model,
#     'Random Forest'      : rf_model,
# }

# if xgb_available:
#     xgb_model = XGBClassifier(
#         n_estimators=200, random_state=42,
#         eval_metric='logloss',
#         max_depth=8, learning_rate=0.1,
#         subsample=0.8
#     )
#     models['XGBoost'] = xgb_model

# results = {}
# for name, model in models.items():
#     print(f"\n    Training {name} ...")
#     model.fit(X_train_sc, y_train)

#     y_pred = model.predict(X_test_sc)
#     y_prob = model.predict_proba(X_test_sc)[:, 1]

#     acc  = accuracy_score (y_test, y_pred)
#     prec = precision_score(y_test, y_pred, zero_division=0)
#     rec  = recall_score   (y_test, y_pred, zero_division=0)
#     f1   = f1_score       (y_test, y_pred, zero_division=0)
#     auc  = roc_auc_score  (y_test, y_prob)

#     results[name] = {
#         'model': model, 'accuracy': acc,
#         'precision': prec, 'recall': rec,
#         'f1_score': f1, 'roc_auc': auc
#     }
#     print(f"    Accuracy  : {acc*100:.2f}%")
#     print(f"    F1 Score  : {f1*100:.2f}%")
#     print(f"    ROC AUC   : {auc*100:.2f}%")

# # -----------------------------------------------
# # STEP 7: ENSEMBLE VOTING CLASSIFIER
# # All 3 models vote together
# # -----------------------------------------------
# print("\n[7] Creating Ensemble Voting Classifier ...")

# if xgb_available:
#     estimators = [
#         ('lr',  lr_model),
#         ('rf',  rf_model),
#         ('xgb', xgb_model)
#     ]
# else:
#     estimators = [
#         ('lr', lr_model),
#         ('rf', rf_model)
#     ]

# # Soft voting = average probabilities (better than hard vote)
# ensemble = VotingClassifier(
#     estimators=estimators,
#     voting='soft'
# )
# ensemble.fit(X_train_sc, y_train)

# y_pred_ens = ensemble.predict(X_test_sc)
# y_prob_ens = ensemble.predict_proba(X_test_sc)[:, 1]

# ens_acc  = accuracy_score (y_test, y_pred_ens)
# ens_prec = precision_score(y_test, y_pred_ens, zero_division=0)
# ens_rec  = recall_score   (y_test, y_pred_ens, zero_division=0)
# ens_f1   = f1_score       (y_test, y_pred_ens, zero_division=0)
# ens_auc  = roc_auc_score  (y_test, y_prob_ens)

# print(f"    Ensemble Accuracy  : {ens_acc*100:.2f}%")
# print(f"    Ensemble Precision : {ens_prec*100:.2f}%")
# print(f"    Ensemble Recall    : {ens_rec*100:.2f}%")
# print(f"    Ensemble F1 Score  : {ens_f1*100:.2f}%")
# print(f"    Ensemble ROC AUC   : {ens_auc*100:.2f}%")

# # -----------------------------------------------
# # STEP 8: COMPARISON TABLE
# # -----------------------------------------------
# print("\n" + "=" * 72)
# print(f"  {'Model':<25} {'Accuracy':>9} {'Precision':>10} {'Recall':>8} {'F1':>8} {'AUC':>8}")
# print("-" * 72)
# for name, res in results.items():
#     print(
#         f"  {name:<25}"
#         f"{res['accuracy']*100:>8.2f}%"
#         f"{res['precision']*100:>9.2f}%"
#         f"{res['recall']*100:>7.2f}%"
#         f"{res['f1_score']*100:>7.2f}%"
#         f"{res['roc_auc']*100:>7.2f}%"
#     )
# print(f"  {'ENSEMBLE (All 3 vote)':<25}"
#       f"{ens_acc*100:>8.2f}%"
#       f"{ens_prec*100:>9.2f}%"
#       f"{ens_rec*100:>7.2f}%"
#       f"{ens_f1*100:>7.2f}%"
#       f"{ens_auc*100:>7.2f}%  ← BEST")
# print("=" * 72)

# # -----------------------------------------------
# # STEP 9: CONFUSION MATRIX
# # -----------------------------------------------
# print("\n[9] Confusion Matrix (Ensemble) ...")
# cm = confusion_matrix(y_test, y_pred_ens)
# tn, fp, fn, tp = cm.ravel()
# print(f"    True  Real  correctly identified : {tn}")
# print(f"    True  Fake  correctly identified : {tp}")
# print(f"    False Positive (Real as Fake)    : {fp}  ← Reduced!")
# print(f"    False Negative (Fake as Real)    : {fn}  ← Reduced!")

# fpr = fp / (fp + tn) * 100
# fnr = fn / (fn + tp) * 100
# print(f"    False Positive Rate : {fpr:.2f}%")
# print(f"    False Negative Rate : {fnr:.2f}%")

# # -----------------------------------------------
# # STEP 10: SAVE ALL MODELS + ENSEMBLE
# # -----------------------------------------------
# print("\n[10] Saving all models ...")
# joblib.dump(lr_model,  'model_lr.pkl')
# joblib.dump(rf_model,  'model_rf.pkl')
# joblib.dump(ensemble,  'fake_detector.pkl')  # ensemble = main model
# if xgb_available:
#     joblib.dump(xgb_model, 'model_xgb.pkl')
#     print("     model_xgb.pkl saved ✅")

# print("     model_lr.pkl  saved ✅")
# print("     model_rf.pkl  saved ✅")
# print("     fake_detector.pkl saved (ensemble) ✅")
# print("     scaler.pkl    saved ✅")

# # -----------------------------------------------
# # STEP 11: TEST WITH SAMPLE PROFILES
# # -----------------------------------------------
# print("\n[11] Testing with sample profiles ...")

# loaded_model  = joblib.load('fake_detector.pkl')
# loaded_scaler = joblib.load('scaler.pkl')

# def compute_derived(followers, following, ff_ratio, posts,
#                     pf_ratio, bio, pic, link, mutual, threads):
#     presence     = float(bio + pic + link + threads)
#     activity     = round(pf_ratio * bio, 4)
#     suspicion    = round(ff_ratio / (mutual + 1), 4)
#     isolation    = round(1 - (mutual / (followers + 1)), 4)
#     isolation    = max(0, min(1, isolation))
#     completeness = round(bio*0.3 + pic*0.3 + link*0.2 + threads*0.2, 4)
#     return [presence, activity, suspicion, isolation, completeness]

# def predict_account(name, f, fo, fol_rat, p, p_rat, bio, pic, lnk, mut, thr):
#     derived  = compute_derived(f, fo, fol_rat, p, p_rat, bio, pic, lnk, mut, thr)
#     features = [[f, fo, fol_rat, p, p_rat, bio, pic, lnk, mut, thr] + derived]
#     scaled   = loaded_scaler.transform(features)
#     prob     = loaded_model.predict_proba(scaled)[0][1]
#     score    = int(prob * 100)

#     if prob >= 0.85:
#         status, risk, zone = "FAKE",        "HIGH",    "Confident Fake"
#     elif prob >= 0.60:
#         status, risk, zone = "LIKELY FAKE", "MEDIUM-HIGH", "Probable Fake"
#     elif prob >= 0.40:
#         status, risk, zone = "NEEDS REVIEW","UNCERTAIN",   "Human Review Needed"
#     elif prob >= 0.20:
#         status, risk, zone = "LIKELY REAL", "LOW",     "Probable Real"
#     else:
#         status, risk, zone = "REAL",        "VERY LOW","Confident Real"

#     print(f"\n    Profile   : {name}")
#     print(f"    Fake Prob : {prob*100:.1f}%  Score:{score}/100")
#     print(f"    Status    : {status}")
#     print(f"    Risk      : {risk}")
#     print(f"    Zone      : {zone}")

# # Test all types
# predict_account("Bot Account",
#     2,2757,1378.5,0,0,0,0,0,0,0)
# predict_account("Scam Account",
#     10,500,50.0,2,0.2,0,1,1,0,0)
# predict_account("Real Account",
#     6786,1782,0.26,1589,0.23,1,0,1,10,0)
# predict_account("New Real User (edge case)",
#     5,200,40.0,0,0,0,0,0,0,0)
# predict_account("Celebrity Real",
#     50000,500,0.01,3200,0.06,1,1,1,25,1)

# # -----------------------------------------------
# # FINAL SUMMARY
# # -----------------------------------------------
# print("\n" + "=" * 65)
# print("   TRAINING COMPLETE - SUMMARY")
# print("=" * 65)
# print(f"   Dataset        : LIMFADD + Synthetic Enhanced")
# print(f"   Total Records  : {len(df)}")
# print(f"   Features Used  : 15 (10 original + 5 derived)")
# print(f"   Models Trained : Logistic Regression + Random Forest + XGBoost")
# print(f"   Final Model    : ENSEMBLE (Soft Voting)")
# print(f"   Accuracy       : {ens_acc*100:.2f}%")
# print(f"   F1 Score       : {ens_f1*100:.2f}%")
# print(f"   ROC AUC        : {ens_auc*100:.2f}%")
# print(f"   False Pos Rate : {fpr:.2f}%  (Reduced!)")
# print(f"   Saved          : fake_detector.pkl (ensemble)")
# print("=" * 65)
# print("   CONFIDENCE ZONES:")
# print("   >= 85%  → FAKE          (Confident)")
# print("   60-84%  → LIKELY FAKE   (Probable)")
# print("   40-59%  → NEEDS REVIEW  (Human check)")
# print("   20-39%  → LIKELY REAL   (Probable)")
# print("   < 20%   → REAL          (Confident)")
# print("=" * 65)
# print("   NEXT -> py -m uvicorn main:app --reload --port 8000")
# print("=" * 65)
# ================================================================
# FILE    : train_model.py  (v3 - IMPROVED)
# FIXES   : False positive for real accounts
# MODELS  : 5 models + Ensemble Voting
# NEW     : Better synthetic data, 18 features, lower FPR
# RUN     : py train_model.py
# ================================================================

import pandas as pd
import numpy as np
import joblib
import warnings
warnings.filterwarnings('ignore')

from sklearn.model_selection  import train_test_split
from sklearn.preprocessing    import StandardScaler
from sklearn.ensemble         import (RandomForestClassifier,
                                      GradientBoostingClassifier,
                                      VotingClassifier)
from sklearn.linear_model     import LogisticRegression
from sklearn.neural_network   import MLPClassifier
from sklearn.metrics          import (accuracy_score, precision_score,
                                      recall_score, f1_score,
                                      roc_auc_score, confusion_matrix)

try:
    from xgboost import XGBClassifier
    xgb_ok = True
except: xgb_ok = False

try:
    from imblearn.over_sampling import SMOTE
    smote_ok = True
except: smote_ok = False

print("=" * 65)
print("   FAKESHIELD ML TRAINING v3")
print("   5 Models + Ensemble | Reduced False Positives")
print("=" * 65)

# ────────────────────────────────────────────────────
# STEP 1: LOAD ORIGINAL LIMFADD DATASET
# ────────────────────────────────────────────────────
print("\n[1] Loading LIMFADD.csv ...")
df = None
for enc in ['utf-8','latin1','cp1252']:
    try:
        df = pd.read_csv('LIMFADD.csv', encoding=enc, on_bad_lines='skip')
        print(f"    Loaded ({enc}) — {df.shape[0]} rows")
        break
    except: continue

if df is None:
    print("    ERROR: Cannot load LIMFADD.csv"); exit()

df.columns = df.columns.str.strip().str.replace(' ','_')
df['Following/Followers'] = pd.to_numeric(df['Following/Followers'], errors='coerce').fillna(0)
df['Posts/Followers']     = pd.to_numeric(df['Posts/Followers'],     errors='coerce').fillna(0)

def enc_yn(v): return 1 if str(v).strip().lower()=='yes' else 0
for col in ['Bio','Profile_Picture','External_Link','Threads']:
    df[col] = df[col].apply(enc_yn)

df['Account_Type'] = df['Labels'].str.strip()
df['Labels']       = df['Labels'].apply(lambda x: 0 if str(x).strip().lower()=='real' else 1)
df = df.drop_duplicates().reset_index(drop=True)
print(f"    Real(0): {(df['Labels']==0).sum()}  Fake(1): {(df['Labels']==1).sum()}")

# ────────────────────────────────────────────────────
# STEP 2: GENERATE DIVERSE SYNTHETIC DATA
# KEY FIX: Adds normal real users with low followers
#          so model does not flag them as fake
# ────────────────────────────────────────────────────
print("\n[2] Generating diverse synthetic training data ...")
np.random.seed(42)
rows = []
base_cols = ['Followers','Following','Following/Followers','Posts',
             'Posts/Followers','Bio','Profile_Picture','External_Link',
             'Mutual_Friends','Threads','Labels','Account_Type']

def make(n, label, atype, p):
    for _ in range(n):
        f  = max(0, int(np.random.normal(p['fm'], p['fs'])))
        fo = max(0, int(np.random.normal(p['om'], p['os'])))
        po = max(0, int(np.random.normal(p['pm'], p['ps'])))
        m  = max(0, int(np.random.normal(p['mm'], p['ms'])))
        bio  = np.random.choice(p['bio'])
        pic  = np.random.choice(p['pic'])
        link = np.random.choice(p['link'])
        thr  = np.random.choice(p['thr'])
        rows.append([f, fo, round(fo/(f+1),4), po, round(po/(f+1),4),
                     bio, pic, link, m, thr, label, atype])

# ── REAL accounts (diverse range) ──
# Typical user: 300-1000 followers
make(800, 0, 'Real',    {'fm':600,'fs':300,'om':450,'os':200,'pm':180,'ps':120,'mm':12,'ms':8,'bio':[0,1,1],'pic':[0,1,1,1],'link':[0,1],'thr':[0,1]})
# Active user: 1k-5k followers
make(600, 0, 'Real',    {'fm':2500,'fs':1200,'om':900,'os':400,'pm':600,'ps':300,'mm':20,'ms':12,'bio':[1,1,0],'pic':[1],'link':[0,1],'thr':[0,1]})
# Brand new accounts (low followers, looks suspicious but real)
make(600, 0, 'NewReal', {'fm':40,'fs':25,'om':80,'os':50,'pm':12,'ps':10,'mm':4,'ms':3,'bio':[0,0,1],'pic':[0,1,1],'link':[0],'thr':[0]})
# Power users / influencers
make(400, 0, 'Real',    {'fm':12000,'fs':5000,'om':1600,'os':800,'pm':2200,'ps':1000,'mm':28,'ms':18,'bio':[1],'pic':[1],'link':[1],'thr':[0,1]})
# Business accounts
make(300, 0, 'Real',    {'fm':3000,'fs':1500,'om':500,'os':200,'pm':1000,'ps':500,'mm':10,'ms':6,'bio':[1],'pic':[1],'link':[1],'thr':[0,1]})

# ── FAKE accounts ──
# Classic bots: very high following, almost no followers/posts
make(900, 1, 'Bot',  {'fm':15,'fs':10,'om':3500,'os':1500,'pm':1,'ps':2,'mm':0,'ms':0,'bio':[0,0,0,1],'pic':[0,0,1],'link':[0],'thr':[0]})
# Scam: external link + no bio
make(700, 1, 'Scam', {'fm':80,'fs':60,'om':700,'os':350,'pm':4,'ps':4,'mm':0,'ms':1,'bio':[0,1],'pic':[0,1,1],'link':[1,1,0],'thr':[0]})
# Spam: many following, few posts
make(700, 1, 'Spam', {'fm':250,'fs':150,'om':2200,'os':900,'pm':8,'ps':6,'mm':1,'ms':2,'bio':[0,1],'pic':[1,1,0],'link':[1,0],'thr':[0,1]})

df_s = pd.DataFrame(rows, columns=base_cols)
df_full = pd.concat([df[base_cols], df_s], ignore_index=True).drop_duplicates().reset_index(drop=True)
print(f"    Original  : {len(df)} rows")
print(f"    Synthetic : {len(df_s)} rows")
print(f"    Total     : {len(df_full)} rows")
print(f"    Real(0)   : {(df_full['Labels']==0).sum()}")
print(f"    Fake(1)   : {(df_full['Labels']==1).sum()}")

# ────────────────────────────────────────────────────
# STEP 3: FEATURE ENGINEERING (18 features)
# ────────────────────────────────────────────────────
print("\n[3] Engineering 18 features ...")

def add_features(d):
    d = d.copy()
    # Profile completeness (0-4)
    d['profile_completeness'] = d['Bio'] + d['Profile_Picture'] + d['External_Link'] + d['Threads']
    # Engagement quality
    d['engagement_score']   = (d['Posts/Followers'] * d['Profile_Picture']).round(6)
    # Suspicious ratio: high following vs low mutual = bot
    d['suspicious_ratio']   = (d['Following/Followers'] / (d['Mutual_Friends'] + 1)).round(6)
    # Activity relative to following
    d['activity_score']     = (d['Posts'] / (d['Following'] + 1)).round(6)
    # Credibility: followers/following × completeness
    d['credibility_score']  = ((d['Followers'] / (d['Following'] + 1)) * (d['profile_completeness'] + 1)).round(6)
    # Follower density: mutual friends relative to followers
    d['follower_density']   = (d['Mutual_Friends'] / (d['Followers'] + 1)).round(6)
    # Post per follower
    d['post_per_follower']  = (d['Posts'] / (d['Followers'] + 1)).round(6)
    # Network quality: mutual × bio × pic
    d['network_quality']    = (d['Mutual_Friends'] * d['Bio'] * d['Profile_Picture']).round(6)
    return d

df_full = add_features(df_full)

FEAT_COLS = [
    'Followers', 'Following', 'Following/Followers',
    'Posts', 'Posts/Followers',
    'Bio', 'Profile_Picture', 'External_Link',
    'Mutual_Friends', 'Threads',
    'profile_completeness', 'engagement_score',
    'suspicious_ratio', 'activity_score',
    'credibility_score', 'follower_density',
    'post_per_follower', 'network_quality',
]

print(f"    Total features : {len(FEAT_COLS)}")
print(f"    Original : 10  |  Engineered : 8  |  Total : 18")
joblib.dump(FEAT_COLS, 'feat_cols.pkl')

# ────────────────────────────────────────────────────
# STEP 4: TRAIN / TEST SPLIT
# ────────────────────────────────────────────────────
print("\n[4] Splitting 80/20 ...")
X = df_full[FEAT_COLS]
y = df_full['Labels']
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"    Train: {len(X_train)}  Test: {len(X_test)}")

# ────────────────────────────────────────────────────
# STEP 5: SCALE
# ────────────────────────────────────────────────────
print("\n[5] Scaling features ...")
scaler   = StandardScaler()
X_tr_sc  = scaler.fit_transform(X_train)
X_te_sc  = scaler.transform(X_test)
joblib.dump(scaler, 'scaler.pkl')

# ────────────────────────────────────────────────────
# STEP 6: DEFINE 5 MODELS
# ────────────────────────────────────────────────────
print("\n[6] Defining 5 ML models ...")
rf  = RandomForestClassifier(n_estimators=300, random_state=42, class_weight='balanced', max_depth=20)
gb  = GradientBoostingClassifier(n_estimators=200, random_state=42, learning_rate=0.05, max_depth=5)
nn  = MLPClassifier(hidden_layer_sizes=(128,64,32), max_iter=500, random_state=42, early_stopping=True)
lr  = LogisticRegression(max_iter=1000, random_state=42, class_weight='balanced')

model_dict = {'Random Forest': rf, 'Gradient Boost': gb, 'Neural Network': nn, 'Logistic Reg': lr}
if xgb_ok:
    xgb = XGBClassifier(n_estimators=300, random_state=42, eval_metric='logloss', max_depth=7, learning_rate=0.05)
    model_dict['XGBoost'] = xgb

print(f"    Models: {list(model_dict.keys())}")

# ────────────────────────────────────────────────────
# STEP 7: TRAIN AND EVALUATE
# ────────────────────────────────────────────────────
print("\n[7] Training all models ...")
results = {}
for name, model in model_dict.items():
    print(f"    [{name}] training...")
    model.fit(X_tr_sc, y_train)
    yp    = model.predict(X_te_sc)
    yprob = model.predict_proba(X_te_sc)[:,1]
    acc   = accuracy_score(y_test, yp)
    prec  = precision_score(y_test, yp, zero_division=0)
    rec   = recall_score(y_test, yp, zero_division=0)
    f1    = f1_score(y_test, yp, zero_division=0)
    auc   = roc_auc_score(y_test, yprob)
    results[name] = {'model': model, 'acc': acc, 'prec': prec, 'rec': rec, 'f1': f1, 'auc': auc}
    print(f"         Acc:{acc*100:.2f}%  Prec:{prec*100:.2f}%  Rec:{rec*100:.2f}%  F1:{f1*100:.2f}%  AUC:{auc*100:.2f}%")

# ────────────────────────────────────────────────────
# STEP 8: ENSEMBLE VOTING
# ────────────────────────────────────────────────────
print("\n[8] Training Ensemble Voting Classifier ...")
ests = [(n, r['model']) for n,r in results.items()]
weights = [3, 3, 2, 1] + ([2] if xgb_ok else [])
ensemble = VotingClassifier(estimators=ests, voting='soft', weights=weights)
ensemble.fit(X_tr_sc, y_train)

yp_e    = ensemble.predict(X_te_sc)
yprob_e = ensemble.predict_proba(X_te_sc)[:,1]
acc_e   = accuracy_score(y_test, yp_e)
f1_e    = f1_score(y_test, yp_e)
auc_e   = roc_auc_score(y_test, yprob_e)
cm      = confusion_matrix(y_test, yp_e)
tn,fp,fn,tp = cm.ravel()

print(f"    Ensemble Accuracy  : {acc_e*100:.2f}%")
print(f"    Ensemble F1 Score  : {f1_e*100:.2f}%")
print(f"    Ensemble ROC AUC   : {auc_e*100:.2f}%")
print(f"    False Positive Rate: {fp/(fp+tn)*100:.2f}% ← Real→Fake errors")
print(f"    False Negative Rate: {fn/(fn+tp)*100:.2f}% ← Fake→Real missed")

# ────────────────────────────────────────────────────
# STEP 9: COMPARISON TABLE
# ────────────────────────────────────────────────────
print("\n" + "=" * 70)
print(f"  {'Model':<20} {'Accuracy':>9} {'Precision':>10} {'F1':>8} {'AUC':>8}")
print("-" * 70)
for name, res in results.items():
    print(f"  {name:<20}{res['acc']*100:>8.2f}%{res['prec']*100:>9.2f}%{res['f1']*100:>7.2f}%{res['auc']*100:>7.2f}%")
print(f"  {'ENSEMBLE (FINAL)':<20}{acc_e*100:>8.2f}%{'—':>9}{f1_e*100:>7.2f}%{auc_e*100:>7.2f}%  ✅")
print("=" * 70)

# ────────────────────────────────────────────────────
# STEP 10: SAVE
# ────────────────────────────────────────────────────
print("\n[10] Saving model ...")
joblib.dump(ensemble, 'fake_detector.pkl')
print("     fake_detector.pkl ✅")
print("     scaler.pkl ✅")
print("     feat_cols.pkl ✅")

# ────────────────────────────────────────────────────
# STEP 11: TEST WITH REAL WORLD PROFILES
# ────────────────────────────────────────────────────
print("\n[11] Testing with real world profiles ...")

def predict(features_10, label):
    row = pd.DataFrame([features_10], columns=FEAT_COLS[:10])
    row = add_features(row)
    sc  = scaler.transform(row[FEAT_COLS])
    prob = ensemble.predict_proba(sc)[0][1]
    pct  = round(prob*100, 1)
    if   prob >= 0.70: status,risk = "FAKE",       "HIGH"
    elif prob >= 0.45: status,risk = "SUSPICIOUS", "MEDIUM"
    else:              status,risk = "REAL",        "LOW"
    icon = "❌" if status=="FAKE" else ("⚠️" if status=="SUSPICIOUS" else "✅")
    print(f"    {icon} {label[:42]:42} → {pct:5.1f}% {status} ({risk})")

tests = [
    ("Bot (2f, 2757fo, 0p, 0m)",              [2,    2757,  1378.5, 0,    0,    0, 0, 0, 0,  0]),
    ("Scam (10f, 500fo, 2p, ext link)",        [10,   500,   50.0,  2,    0.2,  0, 1, 1, 0,  0]),
    ("Spam (150f, 3000fo, 5p, 1m)",            [150,  3000,  20.0,  5,    0.03, 0, 1, 1, 1,  0]),
    ("Typical Real (800f, 500fo, 200p, 8m)",   [800,  500,   0.625, 200,  0.25, 1, 1, 0, 8,  0]),
    ("New Real User (50f, 100fo, 10p, 3m)",    [50,   100,   2.0,   10,   0.2,  0, 1, 0, 3,  0]),
    ("Student (400f, 350fo, 80p, 15m)",        [400,  350,   0.875, 80,   0.2,  1, 1, 0, 15, 0]),
    ("Influencer (15k f, 1.5k fo, 2k p)",      [15000,1500,  0.1,   2000, 0.13, 1, 1, 1, 25, 1]),
    ("Business (3k f, 500fo, 1k p, link)",     [3000, 500,   0.167, 1000, 0.33, 1, 1, 1, 10, 1]),
]

print()
for label, feats in tests:
    predict(feats, label)

print("\n" + "=" * 65)
print("   TRAINING COMPLETE v3")
print("=" * 65)
print(f"   Dataset     : LIMFADD + Diverse Synthetic")
print(f"   Total Rows  : {len(df_full):,}")
print(f"   Features    : {len(FEAT_COLS)} (was 10, now 18)")
print(f"   Models      : 5 ({', '.join(model_dict.keys())})")
print(f"   Ensemble    : Weighted Soft Voting")
print(f"   Accuracy    : {acc_e*100:.2f}%")
print(f"   F1 Score    : {f1_e*100:.2f}%")
print(f"   ROC AUC     : {auc_e*100:.2f}%")
print(f"   FP Rate     : {fp/(fp+tn)*100:.2f}% (Real accounts safe)")
print("=" * 65)
print("   NEXT → py -m uvicorn main:app --reload --port 8000")
print("=" * 65)
