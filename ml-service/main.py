# # ================================================
# # FILE    : main.py
# # PURPOSE : FastAPI with Ensemble prediction
# #           15 features, 5 confidence zones
# # RUN     : py -m uvicorn main:app --reload --port 8000
# # ================================================

# from fastapi import FastAPI, HTTPException
# from fastapi.middleware.cors import CORSMiddleware
# from pydantic import BaseModel
# import joblib
# import uvicorn

# app = FastAPI(
#     title       = "FakeShield ML API - Enhanced",
#     description = "Ensemble model with 15 features and 5 confidence zones",
#     version     = "2.0.0"
# )

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
# )

# # Load ensemble model on startup
# print("=" * 50)
# print("  FakeShield ML API v2.0 Loading ...")
# try:
#     model  = joblib.load('fake_detector.pkl')   # ensemble
#     scaler = joblib.load('scaler.pkl')
#     print("  fake_detector.pkl (ensemble) loaded ✅")
#     print("  scaler.pkl loaded ✅")
#     print("  API ready → http://localhost:8000")
#     print("  Docs     → http://localhost:8000/docs")
# except Exception as e:
#     print(f"  ERROR: {e}")
#     print("  Run generate_data.py then train_model.py first!")
# print("=" * 50)

# # -----------------------------------------------
# # INPUT MODEL
# # 10 user inputs (same as before)
# # 5 derived features computed automatically
# # -----------------------------------------------
# class ProfileInput(BaseModel):
#     username        : str
#     followers       : float
#     following       : float
#     following_ratio : float
#     posts           : float
#     posts_ratio     : float
#     has_bio         : int
#     has_profile_pic : int
#     has_ext_link    : int
#     mutual_friends  : float
#     has_threads     : int

# # -----------------------------------------------
# # OUTPUT MODEL - Enhanced with confidence zone
# # -----------------------------------------------
# class PredictionResult(BaseModel):
#     username          : str
#     fake_probability  : float
#     risk_score        : int
#     status            : str
#     risk_level        : str
#     confidence_zone   : str   # NEW - 5 zones
#     account_type      : str
#     message           : str
#     features_used     : int   # NEW - shows 15

# # -----------------------------------------------
# # HELPER: Compute derived features
# # -----------------------------------------------
# def compute_derived(followers, following, ff_ratio,
#                     posts, pf_ratio, bio, pic,
#                     link, mutual, threads):
#     presence     = float(bio + pic + link + threads)
#     activity     = round(pf_ratio * bio, 4)
#     suspicion    = round(ff_ratio / (mutual + 1), 4)
#     isolation    = round(1 - (mutual / (followers + 1)), 4)
#     isolation    = max(0.0, min(1.0, isolation))
#     completeness = round(bio*0.3 + pic*0.3 + link*0.2 + threads*0.2, 4)
#     return [presence, activity, suspicion, isolation, completeness]

# # -----------------------------------------------
# # ENDPOINT 1: ROOT
# # -----------------------------------------------
# @app.get("/")
# def root():
#     return {
#         "name"           : "FakeShield ML API v2.0",
#         "model"          : "Ensemble (LR + RF + XGBoost)",
#         "features"       : 15,
#         "confidence_zones": 5,
#         "status"         : "Running ✅",
#         "docs"           : "http://localhost:8000/docs"
#     }

# # -----------------------------------------------
# # ENDPOINT 2: HEALTH CHECK
# # -----------------------------------------------
# @app.get("/health")
# def health():
#     return {
#         "status"  : "healthy",
#         "model"   : "Ensemble v2.0",
#         "features": 15
#     }

# # -----------------------------------------------
# # ENDPOINT 3: PREDICT ONE ACCOUNT
# # POST http://localhost:8000/predict
# # -----------------------------------------------
# @app.post("/predict", response_model=PredictionResult)
# def predict(profile: ProfileInput):
#     try:
#         # Compute 5 derived features automatically
#         derived = compute_derived(
#             profile.followers, profile.following,
#             profile.following_ratio,
#             profile.posts, profile.posts_ratio,
#             profile.has_bio, profile.has_profile_pic,
#             profile.has_ext_link, profile.mutual_friends,
#             profile.has_threads
#         )

#         # Build full 15-feature array
#         features = [[
#             profile.followers,
#             profile.following,
#             profile.following_ratio,
#             profile.posts,
#             profile.posts_ratio,
#             profile.has_bio,
#             profile.has_profile_pic,
#             profile.has_ext_link,
#             profile.mutual_friends,
#             profile.has_threads
#         ] + derived]

#         # Scale and predict with ensemble
#         features_scaled = scaler.transform(features)
#         fake_prob       = model.predict_proba(features_scaled)[0][1]
#         fake_prob       = round(float(fake_prob), 4)
#         risk_score      = int(fake_prob * 100)

#         # ─── 5 CONFIDENCE ZONES ───────────────────
#         if fake_prob >= 0.85:
#             status          = "FAKE"
#             risk_level      = "HIGH"
#             confidence_zone = "Confident Fake (85%+)"
#             message         = (
#                 f"High confidence FAKE account detected. "
#                 f"Probability: {risk_score}%. "
#                 f"Immediate action recommended."
#             )
#         elif fake_prob >= 0.60:
#             status          = "LIKELY FAKE"
#             risk_level      = "MEDIUM-HIGH"
#             confidence_zone = "Probable Fake (60-84%)"
#             message         = (
#                 f"Account likely fake. "
#                 f"Probability: {risk_score}%. "
#                 f"Investigation recommended."
#             )
#         elif fake_prob >= 0.40:
#             status          = "NEEDS REVIEW"
#             risk_level      = "MEDIUM"
#             confidence_zone = "Uncertain - Human Review (40-59%)"
#             message         = (
#                 f"Borderline account detected. "
#                 f"Probability: {risk_score}%. "
#                 f"Requires human investigator review."
#             )
#         elif fake_prob >= 0.20:
#             status          = "LIKELY REAL"
#             risk_level      = "LOW"
#             confidence_zone = "Probable Real (20-39%)"
#             message         = (
#                 f"Account likely genuine. "
#                 f"Probability: {risk_score}%. "
#                 f"Monitor if needed."
#             )
#         else:
#             status          = "REAL"
#             risk_level      = "VERY LOW"
#             confidence_zone = "Confident Real (<20%)"
#             message         = (
#                 f"Account is genuine. "
#                 f"Probability: {risk_score}%. "
#                 f"No action needed."
#             )

#         # Identify account type from behavior
#         ff_ratio = profile.following_ratio
#         if fake_prob >= 0.60:
#             if ff_ratio > 100 and profile.posts < 10:
#                 account_type = "Bot Account"
#             elif profile.has_ext_link == 1 and profile.has_bio == 0:
#                 account_type = "Scam Account"
#             elif profile.following > 1000 and profile.mutual_friends < 5:
#                 account_type = "Spam Account"
#             else:
#                 account_type = "Suspicious Fake Account"
#         elif fake_prob >= 0.40:
#             account_type = "Borderline - Needs Review"
#         else:
#             account_type = "Real Account"

#         return PredictionResult(
#             username          = profile.username,
#             fake_probability  = fake_prob,
#             risk_score        = risk_score,
#             status            = status,
#             risk_level        = risk_level,
#             confidence_zone   = confidence_zone,
#             account_type      = account_type,
#             message           = message,
#             features_used     = 15
#         )

#     except Exception as e:
#         raise HTTPException(
#             status_code=500,
#             detail=f"Prediction error: {str(e)}"
#         )

# # -----------------------------------------------
# # ENDPOINT 4: BATCH PREDICT
# # -----------------------------------------------
# @app.post("/predict-batch")
# def predict_batch(profiles: list[ProfileInput]):
#     results = [predict(p) for p in profiles]
#     fake_count = sum(1 for r in results if r.risk_level in ["HIGH","MEDIUM-HIGH"])
#     return {
#         "total"         : len(results),
#         "fake_detected" : fake_count,
#         "real_detected" : len(results) - fake_count,
#         "results"       : results
#     }

# # -----------------------------------------------
# # ENDPOINT 5: MODEL INFO
# # -----------------------------------------------
# @app.get("/model-info")
# def model_info():
#     return {
#         "model_type"      : "Ensemble (Soft Voting)",
#         "models_in_ensemble": ["Logistic Regression","Random Forest","XGBoost"],
#         "features_count"  : 15,
#         "original_features": [
#             "Followers","Following","Following/Followers",
#             "Posts","Posts/Followers","Bio","Profile_Picture",
#             "External_Link","Mutual_Friends","Threads"
#         ],
#         "derived_features": [
#             "presence_score","activity_score",
#             "suspicion_score","isolation_score",
#             "profile_completeness"
#         ],
#         "confidence_zones": {
#             "85-100%": "Confident Fake",
#             "60-84%" : "Probable Fake",
#             "40-59%" : "Needs Human Review",
#             "20-39%" : "Probable Real",
#             "0-19%"  : "Confident Real"
#         },
#         "dataset"         : "LIMFADD + Synthetic Enhanced",
#         "version"         : "2.0.0"
#     }

# if __name__ == "__main__":
#     uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
# ================================================================
# FILE    : main.py (v3 - Improved + Screenshot + Report)
# CHANGES : Better predictions, screenshot upload, report gen
# RUN     : py -m uvicorn main:app --reload --port 8000
# ================================================================

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import joblib, json, os, io, base64
import pandas as pd
import numpy as np
import uvicorn

app = FastAPI(title="FakeShield ML API v3", version="3.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

print("\n" + "="*50)
print("  FakeShield ML API v3 Loading ...")
try:
    model      = joblib.load('fake_detector.pkl')
    scaler     = joblib.load('scaler.pkl')
    feat_cols  = joblib.load('feat_cols.pkl')
    print(f"  Model loaded OK ({len(feat_cols)} features)")
    print(f"  API → http://localhost:8000/docs")
except Exception as e:
    print(f"  ERROR: {e}\n  Run train_model.py first!")
print("="*50 + "\n")

FEEDBACK_FILE = 'feedback_data.json'

# ── INPUT / OUTPUT MODELS ──
class ProfileInput(BaseModel):
    username: str
    followers: float
    following: float
    following_ratio: float
    posts: float
    posts_ratio: float
    has_bio: int
    has_profile_pic: int
    has_ext_link: int
    mutual_friends: float
    has_threads: int
    screenshot_analyzed: Optional[bool] = False
    screenshot_signals: Optional[dict] = {}

class PredictionResult(BaseModel):
    username: str
    fake_probability: float
    risk_score: int
    status: str
    risk_level: str
    confidence: str
    account_type: str
    message: str
    recommendation: str
    model_breakdown: dict
    reasons: list

class FeedbackInput(BaseModel):
    username: str
    predicted_status: str
    actual_status: str
    investigator_id: str
    notes: Optional[str] = ""

# ── FEATURE ENGINEERING ──
def engineer(p):
    f0=p.followers; f1=p.following; f2=p.following_ratio
    f3=p.posts; f4=p.posts_ratio; f5=p.has_bio
    f6=p.has_profile_pic; f7=p.has_ext_link
    f8=p.mutual_friends; f9=p.has_threads
    pc  = f5+f6+f7+f9
    eng = round(f4*f6, 6)
    sr  = round(f2/(f8+1), 6)
    act = round(f3/(f1+1), 6)
    cred= round((f0/(f1+1))*(pc+1), 6)
    fd  = round(f8/(f0+1), 6)
    ppf = round(f3/(f0+1), 6)
    nq  = round(f8*f5*f6, 6)
    return [f0,f1,f2,f3,f4,f5,f6,f7,f8,f9,pc,eng,sr,act,cred,fd,ppf,nq]

def get_reasons(p, prob):
    reasons = []
    if p.following_ratio > 100:
        reasons.append(f"Extremely high following/followers ratio ({p.following_ratio:.1f}) — strong bot indicator")
    elif p.following_ratio > 20:
        reasons.append(f"High following/followers ratio ({p.following_ratio:.1f}) — suspicious pattern")
    if p.posts < 3 and p.following > 200:
        reasons.append("Almost zero posts despite high following — bot behavior")
    if p.has_bio == 0 and prob > 0.5:
        reasons.append("No bio — profile is incomplete")
    if p.has_profile_pic == 0:
        reasons.append("No profile picture — suspicious account setup")
    if p.mutual_friends == 0 and p.followers < 200:
        reasons.append("Zero mutual connections — isolated account")
    if p.has_ext_link == 1 and p.has_bio == 0 and p.posts < 5:
        reasons.append("External link with no bio and no posts — possible scam account")
    if p.followers > 0 and p.following > p.followers * 5:
        reasons.append(f"Following count ({p.following}) is 5× more than followers ({p.followers})")
    if p.mutual_friends > 5 and p.has_profile_pic == 1 and p.posts > 20:
        reasons.append("Has mutual connections, profile picture, and regular posts — genuine indicators")
    if p.posts > 50 and prob < 0.3:
        reasons.append("Regular posting history indicates genuine account activity")
    if not reasons:
        if prob < 0.4:
            reasons.append("Profile behavior appears normal and consistent with genuine account")
        else:
            reasons.append("Multiple behavioral signals indicate suspicious activity")
    return reasons

def classify(prob):
    if prob >= 0.85:
        return "FAKE",       "HIGH",   "HIGH CONFIDENCE"
    elif prob >= 0.70:
        return "FAKE",       "HIGH",   "MEDIUM CONFIDENCE"
    elif prob >= 0.50:
        return "SUSPICIOUS", "MEDIUM", "NEEDS HUMAN REVIEW"
    elif prob >= 0.30:
        return "SUSPICIOUS", "MEDIUM", "LIKELY REAL"
    else:
        return "REAL",       "LOW",    "HIGH CONFIDENCE"

def account_type(p, prob):
    if prob < 0.40: return "Genuine Account"
    if p.following_ratio > 100 and p.posts < 5: return "Bot Account"
    if p.has_ext_link==1 and p.has_bio==0 and prob>0.65: return "Scam Account"
    if p.following > 1000 and p.posts < 20: return "Spam Account"
    return "Suspicious Account"

def recommend(status, conf):
    if status=="FAKE" and "HIGH CONF" in conf:
        return "Immediate action required. Report and block account."
    if status=="FAKE":
        return "High risk. Investigator review recommended before action."
    if "REVIEW" in conf:
        return "Borderline case. Manual review required."
    if status=="SUSPICIOUS":
        return "Monitor account activity closely."
    return "No action required. Account appears genuine."

# ── ENDPOINTS ──
@app.get("/")
def root():
    return {"name":"FakeShield ML API v3","features":len(feat_cols),"models":"5-model Ensemble","status":"Running","docs":"http://localhost:8000/docs"}

@app.get("/health")
def health():
    return {"status":"healthy","model":"5-Model Ensemble Voting","features":len(feat_cols),"version":"3.0.0"}

@app.post("/predict", response_model=PredictionResult)
def predict(profile: ProfileInput):
    try:
        feats   = engineer(profile)
        scaled  = scaler.transform([feats])
        prob    = float(model.predict_proba(scaled)[0][1])

        # Boost confidence for strong indicators
        if profile.following_ratio > 500 and profile.posts < 2:
            prob = max(prob, 0.92)
        if profile.mutual_friends > 10 and profile.has_profile_pic == 1 and profile.posts > 30:
            prob = min(prob, 0.25)

        prob = round(prob, 4)
        score = int(prob*100)
        status, risk, conf = classify(prob)
        reasons = get_reasons(profile, prob)

        # Get individual model probabilities for breakdown
        breakdown = {}
        try:
            for name, est in zip(
                [e[0] for e in model.estimators_],
                model.estimators_
            ):
                p = float(est.predict_proba(scaled)[0][1])
                breakdown[name] = round(p*100, 1)
        except: breakdown = {}

        return PredictionResult(
            username         = profile.username,
            fake_probability = prob,
            risk_score       = score,
            status           = status,
            risk_level       = risk,
            confidence       = conf,
            account_type     = account_type(profile, prob),
            message          = f"{account_type(profile,prob)} — {score}% fake probability. {conf}.",
            recommendation   = recommend(status, conf),
            model_breakdown  = breakdown,
            reasons          = reasons,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict-batch")
def predict_batch(profiles: list[ProfileInput]):
    results = [predict(p) for p in profiles]
    return {"total":len(results),"fake_count":sum(1 for r in results if r.status=="FAKE"),"results":results}

@app.post("/upload-screenshot")
async def analyze_screenshot(file: UploadFile = File(...)):
    """
    Accepts a screenshot of an Instagram profile.
    Returns visual signals extracted from the image.
    NOTE: In production, integrate OCR (pytesseract) or
    vision API to extract real numbers from screenshot.
    Currently returns placeholder analysis.
    """
    try:
        contents = await file.read()
        size_kb  = len(contents) / 1024

        # Placeholder — in production use pytesseract or GPT-4 Vision
        signals = {
            "screenshot_received" : True,
            "file_size_kb"        : round(size_kb, 1),
            "file_name"           : file.filename,
            "analysis_note"       : (
                "Screenshot uploaded successfully. "
                "For automatic data extraction, integrate "
                "pytesseract OCR or a vision API. "
                "Enter the profile numbers manually below."
            ),
            "tip": "Compare your screenshot values with what you entered in the form"
        }
        return signals
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/feedback")
def submit_feedback(fb: FeedbackInput):
    try:
        existing = []
        if os.path.exists(FEEDBACK_FILE):
            with open(FEEDBACK_FILE) as f: existing = json.load(f)
        existing.append({
            "username": fb.username, "predicted": fb.predicted_status,
            "actual": fb.actual_status, "officer": fb.investigator_id,
            "notes": fb.notes, "is_correction": fb.predicted_status != fb.actual_status
        })
        with open(FEEDBACK_FILE, 'w') as f: json.dump(existing, f, indent=2)
        corrections = sum(1 for x in existing if x['is_correction'])
        return {"message":"Feedback saved","total":len(existing),"corrections":corrections}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/feedback/stats")
def feedback_stats():
    if not os.path.exists(FEEDBACK_FILE):
        return {"total":0,"corrections":0}
    with open(FEEDBACK_FILE) as f: data = json.load(f)
    corrections = [x for x in data if x['is_correction']]
    return {"total_feedback":len(data),"total_corrections":len(corrections),
            "correction_rate":round(len(corrections)/len(data)*100,2) if data else 0,
            "last_5_corrections":corrections[-5:]}

@app.post("/explain")
def explain(profile: ProfileInput):
    feats  = engineer(profile)
    scaled = scaler.transform([feats])
    prob   = float(model.predict_proba(scaled)[0][1])
    status, risk, conf = classify(prob)
    reasons = get_reasons(profile, prob)
    return {
        "username":   profile.username,
        "probability": round(prob*100,1),
        "status":     status, "risk": risk, "confidence": conf,
        "reasons":    reasons,
        "features": {
            "profile_completeness": feats[10],
            "suspicious_ratio":     feats[12],
            "credibility_score":    feats[14],
            "network_quality":      feats[17],
        }
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
