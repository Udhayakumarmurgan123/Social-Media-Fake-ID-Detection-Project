import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API    = 'http://localhost:8080';
const ML_API = 'http://localhost:8000';

// ══════════════════════════════════════════════════════
// MULTI-FEATURE REAL-TIME ANALYSIS ENGINE
// Analyzes ALL features simultaneously as user types
// Based on research: follower ratio, profile completeness,
// account age, username pattern, interaction rates
// ══════════════════════════════════════════════════════
function analyzeAllFeatures(form) {
  const followers = parseFloat(form.followers)     || 0;
  const following = parseFloat(form.following)     || 0;
  const posts     = parseFloat(form.posts)         || 0;
  const mutual    = parseFloat(form.mutualFriends) || 0;
  const bio       = form.hasBio        ? 1 : 0;
  const pic       = form.hasProfilePic ? 1 : 0;
  const link      = form.hasExtLink    ? 1 : 0;
  const threads   = form.hasThreads    ? 1 : 0;
  const username  = (form.username || '').toLowerCase();

  const ratio       = following / (followers + 1);
  const postRatio   = posts     / (followers + 1);
  const completeness = bio + pic + link + threads;

  // ── Feature 1: Follower/Following Ratio ──
  const f1_ratio = {
    name  : 'Follower / Following Ratio',
    value : ratio.toFixed(2),
    score : ratio > 500 ? 95 : ratio > 200 ? 85 : ratio > 100 ? 70
          : ratio > 50  ? 50 : ratio > 20  ? 30 : ratio > 5   ? 10 : 5,
    signal: ratio > 100 ? 'Bot Signal'   : ratio > 20 ? 'Elevated'  : 'Normal',
    level : ratio > 100 ? 'danger'       : ratio > 20 ? 'warning'   : 'success',
    desc  : ratio > 100
      ? `Ratio ${ratio.toFixed(1)} — extremely high, classic bot behavior`
      : ratio > 20
      ? `Ratio ${ratio.toFixed(1)} — elevated, worth investigating`
      : `Ratio ${ratio.toFixed(2)} — within normal range`,
  };

  // ── Feature 2: Profile Completeness ──
  const f2_complete = {
    name  : 'Profile Completeness',
    value : `${completeness}/4`,
    score : completeness === 0 ? 80 : completeness === 1 ? 50
          : completeness === 2 ? 25 : completeness === 3 ? 10 : 5,
    signal: completeness === 0 ? 'Incomplete' : completeness <= 1 ? 'Minimal'
          : completeness <= 2 ? 'Partial'     : 'Complete',
    level : completeness === 0 ? 'danger'     : completeness <= 1 ? 'warning'
          : completeness <= 2 ? 'warning'     : 'success',
    desc  : completeness === 0
      ? 'No bio, photo, link or threads — typical bot setup'
      : completeness >= 3
      ? 'Well-completed profile — genuine user indicator'
      : `Only ${completeness} of 4 profile signals present`,
  };

  // ── Feature 3: Post Activity / Interaction Rate ──
  const f3_posts = {
    name  : 'Post Activity Rate',
    value : posts === 0 ? 'Zero posts' : `${posts} posts`,
    score : posts === 0 && ratio > 50 ? 85 : posts === 0 ? 30
          : posts < 5   ? 40           : posts < 20  ? 20
          : posts > 100 ? 5            : 15,
    signal: posts === 0 ? 'No Activity' : posts < 5 ? 'Very Low'
          : posts < 20  ? 'Low'         : posts > 100 ? 'Active' : 'Moderate',
    level : posts === 0 && ratio > 50 ? 'danger'
          : posts === 0  ? 'warning'
          : posts < 5    ? 'warning'
          : posts > 100  ? 'success' : 'warning',
    desc  : posts === 0
      ? 'No posts — bots rarely post original content'
      : posts > 100
      ? `${posts} posts — active posting history, genuine indicator`
      : `${posts} posts — low activity for an established account`,
  };

  // ── Feature 4: Mutual Friends Network ──
  const f4_mutual = {
    name  : 'Mutual Connection Network',
    value : mutual === 0 ? 'None' : `${mutual} mutual`,
    score : mutual === 0 && followers < 100 ? 60
          : mutual === 0 ? 20   : mutual < 3  ? 30
          : mutual < 10  ? 10   : 5,
    signal: mutual === 0 ? 'Isolated' : mutual < 5 ? 'Minimal' : 'Connected',
    level : mutual === 0 && followers < 100 ? 'danger'
          : mutual === 0 ? 'warning' : mutual < 5 ? 'warning' : 'success',
    desc  : mutual === 0
      ? 'No mutual connections — bot accounts have no real network'
      : mutual > 10
      ? `${mutual} mutual friends — well-connected real user`
      : `${mutual} mutual connections — limited network`,
  };

  // ── Feature 5: Username Pattern Analysis ──
  const botKeywords = ['bot','fake','spam','scam','follow','crypto','free',
                       'giveaway','win','promo','earn','hack','official2'];
  const hasBotWord   = botKeywords.some(k => username.includes(k));
  const hasRandom    = /^[a-z]{2,5}\d{5,}$/.test(username);
  const digitCount   = (username.match(/\d/g) || []).length;
  const digitRatio   = username.length > 0 ? digitCount / username.length : 0;
  const underscores  = (username.match(/_/g) || []).length;
  const usernameLen  = username.length;

  let usernameScore = 5;
  if (hasBotWord)      usernameScore += 40;
  if (hasRandom)       usernameScore += 30;
  if (digitRatio > 0.5) usernameScore += 20;
  if (underscores > 2) usernameScore += 10;
  if (usernameLen > 20) usernameScore += 10;

  const usernameSignal = hasBotWord ? 'Bot Keyword'
    : hasRandom     ? 'Auto-Generated'
    : digitRatio > 0.4 ? 'Suspicious'
    : 'Normal';

  const f5_username = {
    name  : 'Username Pattern',
    value : username ? `@${username}` : 'Not entered',
    score : Math.min(usernameScore, 95),
    signal: usernameSignal,
    level : hasBotWord || hasRandom ? 'danger'
          : digitRatio > 0.4 ? 'warning' : 'success',
    desc  : hasBotWord
      ? `Contains bot keyword — "${botKeywords.find(k => username.includes(k))}"`
      : hasRandom
      ? 'Auto-generated pattern detected (letters + many numbers)'
      : digitRatio > 0.4
      ? `${Math.round(digitRatio*100)}% digits in username — unusual`
      : 'Username appears natural and human-generated',
  };

  // ── Feature 6: Profile Picture ──
  const f6_pic = {
    name  : 'Profile Picture',
    value : pic ? 'Present' : 'Missing',
    score : pic ? 5 : 40,
    signal: pic ? 'Has Photo' : 'No Photo',
    level : pic ? 'success' : 'danger',
    desc  : pic
      ? 'Has profile picture — real users typically have photos'
      : 'No profile picture — bot accounts often skip this',
  };

  // ── Feature 7: Bio Description ──
  const f7_bio = {
    name  : 'Bio Description',
    value : bio ? 'Present' : 'Missing',
    score : bio ? 5 : 35,
    signal: bio ? 'Has Bio' : 'No Bio',
    level : bio ? 'success' : 'warning',
    desc  : bio
      ? 'Has bio description — real users personalize their profile'
      : 'No bio — bots rarely write personal descriptions',
  };

  // ── Feature 8: External Link Pattern ──
  const f8_link = {
    name  : 'External Link',
    value : link ? (bio ? 'Present + Bio' : 'Link, No Bio') : 'None',
    score : link && !bio && posts < 5 ? 60 : link && bio ? 5 : link ? 20 : 10,
    signal: link && !bio && posts < 5 ? 'Scam Pattern'
          : link && bio ? 'Normal'
          : link ? 'Suspicious' : 'No Link',
    level : link && !bio && posts < 5 ? 'danger'
          : link && bio ? 'success'
          : link ? 'warning' : 'success',
    desc  : link && !bio && posts < 5
      ? 'External link with no bio and no posts — classic scam pattern'
      : link && bio
      ? 'External link with bio — normal for business/creator accounts'
      : link
      ? 'Has external link but no bio — slightly suspicious'
      : 'No external link — typical for regular personal accounts',
  };

  // ── Compute overall fake score ──
  const weights   = [0.25, 0.15, 0.12, 0.12, 0.14, 0.10, 0.07, 0.05];
  const scores    = [f1_ratio.score, f2_complete.score, f3_posts.score,
                     f4_mutual.score, f5_username.score, f6_pic.score,
                     f7_bio.score, f8_link.score];
  const weighted  = scores.reduce((s, sc, i) => s + sc * weights[i], 0);
  const totalProb = Math.min(Math.max(weighted, 0), 100) / 100;

  let status, riskLevel, accountType;
  if (totalProb >= 0.60) {
    status      = 'FAKE';
    riskLevel   = 'HIGH';
    accountType = f1_ratio.score > 70 ? 'Bot Account'
                : f8_link.score > 50  ? 'Scam Account'
                : f5_username.score > 50 ? 'Spam Account'
                : 'Fake Account';
  } else if (totalProb >= 0.35) {
    status      = 'SUSPICIOUS';
    riskLevel   = 'MEDIUM';
    accountType = 'Suspicious Account';
  } else {
    status      = 'REAL';
    riskLevel   = 'LOW';
    accountType = 'Genuine Account';
  }

  return {
    features    : [f1_ratio, f2_complete, f3_posts, f4_mutual, f5_username, f6_pic, f7_bio, f8_link],
    totalProb,
    status,
    riskLevel,
    accountType,
    weightedScore: Math.round(totalProb * 100),
  };
}

// ── Local verdict for final prediction ──
function localVerdict(form) {
  const r = analyzeAllFeatures(form);
  return { status: r.status, riskLevel: r.riskLevel, prob: r.totalProb, accountType: r.accountType };
}

function buildReasons(form, verdict) {
  const analysis = analyzeAllFeatures(form);
  const reasons  = [];
  analysis.features.forEach(f => {
    if (verdict.status === 'REAL'  && f.level === 'success') reasons.push(f.desc);
    if (verdict.status !== 'REAL'  && (f.level === 'danger' || f.level === 'warning') && f.score > 20)
      reasons.push(f.desc);
  });
  return reasons.slice(0, 5);
}

export default function AnalyzeAccount({ user }) {
  const navigate = useNavigate();
  const fileRef  = useRef();

  const [form, setForm] = useState({
    username: '', platform: 'Instagram',
    followers: '', following: '', posts: '', mutualFriends: '',
    hasBio: false, hasProfilePic: false, hasExtLink: false, hasThreads: false,
  });
  const [result,        setResult]        = useState(null);
  const [loading,       setLoading]       = useState(false);
  const [error,         setError]         = useState('');
  const [screenshot,    setScreenshot]    = useState(null);
  const [screenshotMsg, setScreenshotMsg] = useState('');
  const [genReport,     setGenReport]     = useState(false);
  const [usedLocal,     setUsedLocal]     = useState(false);
  const [liveAnalysis,  setLiveAnalysis]  = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // ── Live analysis updates as user types ──
  useEffect(() => {
    const hasAnyData = form.followers || form.following || form.posts || form.username;
    if (hasAnyData) {
      setLiveAnalysis(analyzeAllFeatures(form));
    } else {
      setLiveAnalysis(null);
    }
  }, [form]);

  const handleScreenshot = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setScreenshot(URL.createObjectURL(file));
    setScreenshotMsg('Screenshot uploaded ✓ — enter the numbers you see below');
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res  = await fetch(`${ML_API}/upload-screenshot`, { method: 'POST', body: fd });
      const data = await res.json();
      setScreenshotMsg(data.analysis_note || 'Screenshot received — fill in values manually');
    } catch { setScreenshotMsg('Screenshot saved. Enter the profile numbers below.'); }
  };

  const analyze = async (e) => {
    e.preventDefault();
    if (!form.username || !form.followers || !form.following)
      return setError('Username, Followers and Following are required');

    setLoading(true); setError(''); setResult(null); setUsedLocal(false);
    const followers = parseFloat(form.followers) || 0;
    const following = parseFloat(form.following) || 0;
    const posts     = parseFloat(form.posts)     || 0;

    try {
      const res = await fetch(`${API}/api/profiles/analyze`, {
        method : 'POST', headers: { 'Content-Type': 'application/json' },
        body   : JSON.stringify({
          username: form.username, platform: form.platform,
          followers, following, followingRatio: following/(followers+1),
          posts, postsRatio: posts/(followers+1),
          hasBio: form.hasBio?1:0, hasProfilePic: form.hasProfilePic?1:0,
          hasExtLink: form.hasExtLink?1:0, mutualFriends: parseFloat(form.mutualFriends)||0,
          hasThreads: form.hasThreads?1:0,
        }),
      });
      if (!res.ok) throw new Error('server');
      const data = await res.json();

      if (!data.status || data.status === 'UNKNOWN' || data.riskLevel === 'UNKNOWN') {
        const local = localVerdict(form);
        setResult({ ...data, username:form.username, platform:form.platform, followers, following, posts,
          mutualFriends:parseFloat(form.mutualFriends)||0, hasBio:form.hasBio?1:0,
          hasProfilePic:form.hasProfilePic?1:0, hasExtLink:form.hasExtLink?1:0, hasThreads:form.hasThreads?1:0,
          status:local.status, riskLevel:local.riskLevel, fakeProbability:local.prob,
          riskScore:Math.round(local.prob*100), accountType:local.accountType,
          reasons:buildReasons(form,local),
        });
        setUsedLocal(true);
      } else {
        const fixedType = data.status==='REAL' ? 'Genuine Account'
          : !data.accountType||data.accountType==='UNKNOWN' ? localVerdict(form).accountType
          : data.accountType;
        const reasons = data.reasons?.length > 0 ? data.reasons : buildReasons(form,{status:data.status});
        setResult({ ...data, accountType:fixedType, reasons });
      }
    } catch {
      const local = localVerdict(form);
      setResult({ username:form.username, platform:form.platform, followers, following, posts,
        mutualFriends:parseFloat(form.mutualFriends)||0, hasBio:form.hasBio?1:0,
        hasProfilePic:form.hasProfilePic?1:0, hasExtLink:form.hasExtLink?1:0, hasThreads:form.hasThreads?1:0,
        status:local.status, riskLevel:local.riskLevel, fakeProbability:local.prob,
        riskScore:Math.round(local.prob*100), accountType:local.accountType,
        reasons:buildReasons(form,local),
      });
      setUsedLocal(true); setError('');
    }
    setLoading(false);
  };

  const downloadReport = () => {
    if (!result) return;
    const now       = new Date();
    const prob      = Math.round((result.fakeProbability||0)*100);
    const color     = result.status==='FAKE'?'#dc2626':result.status==='SUSPICIOUS'?'#d97706':'#059669';
    const riskColor = result.riskLevel==='HIGH'?'#dc2626':result.riskLevel==='MEDIUM'?'#d97706':'#059669';
    const analysis  = analyzeAllFeatures(form);

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>FakeShield Report — @${result.username}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{font-family:'Plus Jakarta Sans',sans-serif;background:#f1f5f9;color:#1e293b;font-size:13px}
.page{max-width:820px;margin:0 auto;background:white;box-shadow:0 0 40px rgba(0,0,0,0.08)}
.header{background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%);color:white;padding:36px 48px}
.header-row{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px}
.brand{display:flex;align-items:center;gap:14px}
.brand-mark{width:46px;height:46px;background:linear-gradient(135deg,#f5a623,#e07b00);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:22px;box-shadow:0 4px 12px rgba(245,166,35,0.4)}
.brand-name{font-size:24px;font-weight:800;letter-spacing:-0.3px}
.brand-sub{font-size:11px;color:rgba(255,255,255,0.45);letter-spacing:1.5px;margin-top:2px}
.badge{background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.15);padding:7px 16px;border-radius:99px;font-size:11px;font-weight:600;letter-spacing:1px}
.header-title{font-size:12px;color:rgba(255,255,255,0.5);letter-spacing:2px;text-transform:uppercase;margin-bottom:8px}
.header-account{font-size:32px;font-weight:800;letter-spacing:-0.5px}
.meta-row{display:grid;grid-template-columns:repeat(4,1fr);gap:24px;margin-top:28px;padding-top:24px;border-top:1px solid rgba(255,255,255,0.08)}
.meta-item label{font-size:10px;color:rgba(255,255,255,0.4);letter-spacing:1px;text-transform:uppercase;display:block;margin-bottom:4px}
.meta-item span{font-size:13px;font-weight:600;color:white;font-family:'JetBrains Mono',monospace}
.verdict-wrap{margin:32px 48px}
.verdict-box{padding:28px 32px;border-radius:16px;border:2px solid ${color}33;background:${color}06;display:flex;justify-content:space-between;align-items:center}
.v-left label{font-size:10px;color:#94a3b8;letter-spacing:1.5px;text-transform:uppercase;display:block;margin-bottom:8px}
.v-status{font-size:46px;font-weight:800;color:${color};line-height:1;letter-spacing:-1px}
.v-type{font-size:14px;font-weight:600;color:${color};margin-top:6px}
.v-right{text-align:right}
.v-right label{font-size:10px;color:#94a3b8;letter-spacing:1.5px;text-transform:uppercase;display:block;margin-bottom:4px}
.v-prob{font-size:56px;font-weight:800;color:${color};line-height:1}
.v-bar{height:6px;background:#f1f5f9;border-radius:99px;margin:24px 0 0;overflow:hidden}
.v-bar-fill{height:100%;background:${color};border-radius:99px;width:${prob}%}
.kpi-row{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:0 48px 32px}
.kpi{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 18px}
.kpi label{font-size:10px;color:#94a3b8;letter-spacing:1px;text-transform:uppercase;display:block;margin-bottom:5px}
.kpi span{font-size:18px;font-weight:700;font-family:'JetBrains Mono',monospace}
.section{margin:0 48px 28px}
.s-title{font-size:11px;font-weight:700;color:#94a3b8;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:14px;display:flex;align-items:center;gap:8px;padding-bottom:10px;border-bottom:2px solid #f1f5f9}
.s-title::before{content:'';width:3px;height:14px;background:${color};border-radius:2px;display:inline-block}
.feat-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.feat-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px}
.feat-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}
.feat-name{font-size:11px;color:#64748b;font-weight:600}
.feat-badge{font-size:10px;font-weight:700;padding:2px 8px;border-radius:99px;font-family:'JetBrains Mono',monospace}
.feat-badge.danger {background:#fef2f2;color:#dc2626}
.feat-badge.warning{background:#fffbeb;color:#d97706}
.feat-badge.success{background:#f0fdf4;color:#059669}
.feat-desc{font-size:11px;color:#94a3b8;line-height:1.5}
.feat-bar{height:3px;background:#e2e8f0;border-radius:99px;margin-top:8px;overflow:hidden}
.feat-bar-fill{height:100%;border-radius:99px}
.feat-bar-fill.danger {background:#ef4444}
.feat-bar-fill.warning{background:#f59e0b}
.feat-bar-fill.success{background:#10b981}
.data-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.data-row{display:flex;justify-content:space-between;padding:9px 12px;background:#f8fafc;border-radius:6px}
.data-row span:first-child{font-size:12px;color:#64748b}
.data-row span:last-child{font-size:12px;font-weight:600;font-family:'JetBrains Mono',monospace}
.reason{display:flex;gap:10px;padding:10px 14px;background:#f8fafc;border-radius:8px;margin-bottom:8px;border-left:3px solid ${color}}
.r-dot{width:6px;height:6px;border-radius:50%;background:${color};flex-shrink:0;margin-top:4px}
.r-text{font-size:12px;color:#475569;line-height:1.6}
.recommend{background:${color}06;border:1px solid ${color}20;border-radius:10px;padding:18px 20px;margin:0 48px 28px}
.confidential{background:#fef2f2;border:1px solid #fecaca;color:#dc2626;padding:10px;font-size:11px;font-weight:600;text-align:center;margin:0 48px 24px;border-radius:8px;letter-spacing:0.5px}
.footer{background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 48px;display:flex;justify-content:space-between}
.footer div{font-size:11px;color:#94a3b8}
</style></head><body><div class="page">
<div class="header">
  <div class="header-row">
    <div class="brand"><div class="brand-mark">🛡</div><div><div class="brand-name">FakeShield</div><div class="brand-sub">INTELLIGENCE PLATFORM</div></div></div>
    <div class="badge">INVESTIGATION REPORT</div>
  </div>
  <div class="header-title">Account Analysis Report</div>
  <div class="header-account">@${result.username}</div>
  <div class="meta-row">
    <div class="meta-item"><label>Date</label><span>${now.toLocaleDateString()}</span></div>
    <div class="meta-item"><label>Time</label><span>${now.toLocaleTimeString()}</span></div>
    <div class="meta-item"><label>Platform</label><span>${result.platform||'Instagram'}</span></div>
    <div class="meta-item"><label>Analyst</label><span>${user?.username||'SYSTEM'}</span></div>
  </div>
</div>
<div class="verdict-wrap">
  <div class="verdict-box">
    <div class="v-left"><label>ML Verdict</label><div class="v-status">${result.status}</div><div class="v-type">${result.accountType}</div></div>
    <div class="v-right"><label>Fake Probability</label><div class="v-prob">${prob}%</div></div>
  </div>
  <div class="v-bar"><div class="v-bar-fill"></div></div>
</div>
<div class="kpi-row">
  <div class="kpi"><label>Risk Level</label><span style="color:${riskColor}">${result.riskLevel}</span></div>
  <div class="kpi"><label>Risk Score</label><span>${result.riskScore||prob}/100</span></div>
  <div class="kpi"><label>Account Type</label><span style="color:${color}">${result.accountType}</span></div>
</div>
<div class="section">
  <div class="s-title">Multi-Feature Analysis (8 Signals)</div>
  <div class="feat-grid">
    ${analysis.features.map(f=>`
      <div class="feat-box">
        <div class="feat-header">
          <span class="feat-name">${f.name}</span>
          <span class="feat-badge ${f.level}">${f.signal}</span>
        </div>
        <div class="feat-desc">${f.desc}</div>
        <div class="feat-bar"><div class="feat-bar-fill ${f.level}" style="width:${f.score}%"></div></div>
      </div>
    `).join('')}
  </div>
</div>
<div class="section">
  <div class="s-title">Profile Intelligence Data</div>
  <div class="data-grid">
    <div class="data-row"><span>Followers</span><span>${result.followers?.toLocaleString()||'—'}</span></div>
    <div class="data-row"><span>Following</span><span>${result.following?.toLocaleString()||'—'}</span></div>
    <div class="data-row"><span>Posts</span><span>${result.posts?.toLocaleString()||'0'}</span></div>
    <div class="data-row"><span>Mutual Friends</span><span>${result.mutualFriends||'0'}</span></div>
    <div class="data-row"><span>Has Bio</span><span>${result.hasBio?'Yes':'No'}</span></div>
    <div class="data-row"><span>Profile Picture</span><span>${result.hasProfilePic?'Yes':'No'}</span></div>
    <div class="data-row"><span>External Link</span><span>${result.hasExtLink?'Yes':'No'}</span></div>
    <div class="data-row"><span>Active on Threads</span><span>${result.hasThreads?'Yes':'No'}</span></div>
  </div>
</div>
<div class="section">
  <div class="s-title">Key Findings</div>
  ${(result.reasons||['Analysis complete']).map(r=>`<div class="reason"><div class="r-dot"></div><div class="r-text">${r}</div></div>`).join('')}
</div>
<div class="recommend">
  <div style="font-size:10px;font-weight:700;color:#94a3b8;letter-spacing:1px;text-transform:uppercase;margin-bottom:8px">Recommended Action</div>
  <p style="font-size:13px;color:#475569;line-height:1.7">${result.status==='FAKE'?'Immediate action required. Report and block this account. Create formal investigation case.':result.status==='SUSPICIOUS'?'Manual review recommended. Monitor account activity. Assign to investigator for deeper analysis.':'No action required. Account appears to be a genuine user.'}</p>
</div>
<div class="confidential">🔒 CONFIDENTIAL — FOR AUTHORIZED INVESTIGATIVE USE ONLY</div>
<div class="footer">
  <div><strong>FakeShield Intelligence Platform</strong><br>${now.toLocaleString()}</div>
  <div style="text-align:right"><strong>Generated by ${user?.username||'System'}</strong><br>${user?.role||'ANALYST'} · FakeShield v3.0</div>
</div>
</div></body></html>`;

    const blob=new Blob([html],{type:'text/html'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url; a.download=`FakeShield_${result.username}_${now.toISOString().slice(0,10)}.html`;
    a.click(); URL.revokeObjectURL(url);
    setGenReport(true); setTimeout(()=>setGenReport(false),3000);
  };

  const prob       = result ? Math.round((result.fakeProbability||0)*100) : 0;
  const dispStatus = result?.status || '';
  const vc         = dispStatus==='FAKE'?'fake':dispStatus==='SUSPICIOUS'?'suspicious':dispStatus==='REAL'?'real':null;
  const vcol       = vc==='fake'?'var(--danger)':vc==='suspicious'?'var(--warning)':vc==='real'?'var(--success)':'var(--text-muted)';
  const progClass  = vc==='fake'?'danger':vc==='suspicious'?'warning':vc==='real'?'success':'danger';
  const statusIcon = vc==='fake'?'❌':vc==='suspicious'?'⚠️':vc==='real'?'✅':'—';
  const statusLabel= vc==='fake'?'FAKE ACCOUNT':vc==='suspicious'?'SUSPICIOUS':vc==='real'?'GENUINE ACCOUNT':'—';

  // Live score color
  const liveScore   = liveAnalysis ? Math.round(liveAnalysis.totalProb*100) : 0;
  const liveVc      = liveAnalysis?.status==='FAKE'?'fake':liveAnalysis?.status==='SUSPICIOUS'?'suspicious':liveAnalysis?.status==='REAL'?'real':'';
  const liveBgColor = liveVc==='fake'?'rgba(220,38,38,0.05)':liveVc==='suspicious'?'rgba(217,119,6,0.05)':liveVc==='real'?'rgba(5,150,105,0.05)':'';
  const liveBorder  = liveVc==='fake'?'rgba(220,38,38,0.2)':liveVc==='suspicious'?'rgba(217,119,6,0.2)':liveVc==='real'?'rgba(5,150,105,0.2)':'var(--border)';

  return (
    <div className="page-content">
      <div className="page-hd fade-up" style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
        <div>
          <h1 className="page-hd-title">Scan Account</h1>
          <p className="page-hd-sub">All 8 signals analyzed in real-time as you type</p>
        </div>
        {liveAnalysis && (
          <div style={{display:'flex',alignItems:'center',gap:'8px',padding:'8px 16px',background:liveBgColor,border:`1px solid ${liveBorder}`,borderRadius:'var(--radius-md)',transition:'all 0.3s'}}>
            <span style={{fontSize:'12px',color:'var(--text-muted)',fontFamily:'var(--font-mono)'}}>LIVE SCORE</span>
            <span style={{fontFamily:'var(--font-display)',fontSize:'20px',fontWeight:'800',
              color:liveVc==='fake'?'var(--danger)':liveVc==='suspicious'?'var(--warning)':'var(--success)'}}>
              {liveScore}%
            </span>
            <span style={{fontSize:'11px',fontWeight:'600',
              color:liveVc==='fake'?'var(--danger)':liveVc==='suspicious'?'var(--warning)':'var(--success)'}}>
              {liveAnalysis.accountType}
            </span>
          </div>
        )}
      </div>

      <div style={{display:'grid',gridTemplateColumns:result?'1fr 420px':'1fr',gap:'20px'}}>
        <div>
          {error && <div className="alert alert-danger fade-up">{error}</div>}

          {/* ── LIVE FEATURE ANALYSIS PANEL ── */}
          {liveAnalysis && (
            <div className="glass-card fade-up" style={{marginBottom:'16px',border:`1px solid ${liveBorder}`,background:liveBgColor}}>
              <div className="card-header">
                <div className="card-title">
                  <div className="card-title-icon">⚡</div>
                  Real-Time Feature Analysis
                </div>
                <div style={{display:'flex',alignItems:'center',gap:'6px'}}>
                  <div style={{width:'7px',height:'7px',borderRadius:'50%',background:'var(--success)',animation:'pulse-dot 1.5s infinite'}}/>
                  <span style={{fontSize:'11px',color:'var(--success)',fontFamily:'var(--font-mono)'}}>ANALYZING LIVE</span>
                </div>
              </div>
              <div style={{padding:'16px 20px'}}>
                {/* Overall live score bar */}
                <div style={{marginBottom:'16px'}}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:'6px'}}>
                    <span style={{fontSize:'11px',color:'var(--text-muted)',fontFamily:'var(--font-mono)',letterSpacing:'1px'}}>OVERALL FAKE PROBABILITY</span>
                    <span style={{fontFamily:'var(--font-display)',fontSize:'16px',fontWeight:'800',
                      color:liveVc==='fake'?'var(--danger)':liveVc==='suspicious'?'var(--warning)':'var(--success)'}}>
                      {liveScore}% — {liveAnalysis.accountType}
                    </span>
                  </div>
                  <div className="prog-bar" style={{height:'8px'}}>
                    <div className={`prog-fill ${liveVc==='fake'?'danger':liveVc==='suspicious'?'warning':'success'}`}
                      style={{width:`${liveScore}%`,transition:'width 0.5s ease'}}/>
                  </div>
                </div>

                {/* 8 feature bars */}
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px'}}>
                  {liveAnalysis.features.map((f,i) => (
                    <div key={i} style={{background:'var(--bg-deep)',borderRadius:'var(--radius-sm)',padding:'10px 12px',border:'1px solid var(--border-subtle)',transition:'all 0.3s'}}>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'5px'}}>
                        <span style={{fontSize:'10px',color:'var(--text-muted)',fontFamily:'var(--font-mono)',letterSpacing:'0.5px',fontWeight:'500'}}>
                          {f.name.toUpperCase()}
                        </span>
                        <span style={{
                          fontSize:'9px',fontWeight:'700',fontFamily:'var(--font-mono)',
                          padding:'1px 7px',borderRadius:'99px',
                          background: f.level==='danger'?'rgba(220,38,38,0.15)':f.level==='warning'?'rgba(217,119,6,0.15)':'rgba(5,150,105,0.12)',
                          color: f.level==='danger'?'var(--danger)':f.level==='warning'?'var(--warning)':'var(--success)',
                          border: `1px solid ${f.level==='danger'?'rgba(220,38,38,0.25)':f.level==='warning'?'rgba(217,119,6,0.25)':'rgba(5,150,105,0.2)'}`,
                        }}>
                          {f.signal}
                        </span>
                      </div>
                      <div style={{fontSize:'12px',fontWeight:'600',color:'var(--text-primary)',marginBottom:'6px',fontFamily:'var(--font-mono)'}}>
                        {f.value}
                      </div>
                      <div className="prog-bar" style={{height:'3px'}}>
                        <div className={`prog-fill ${f.level}`}
                          style={{width:`${f.score}%`,transition:'width 0.5s ease'}}/>
                      </div>
                      <div style={{fontSize:'10px',color:'var(--text-muted)',marginTop:'5px',lineHeight:'1.4'}}>
                        {f.desc.length > 55 ? f.desc.substring(0,55)+'…' : f.desc}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── SCREENSHOT UPLOAD ── */}
          <div className="glass-card fade-up" style={{marginBottom:'16px'}}>
            <div className="card-header">
              <div className="card-title"><div className="card-title-icon">📷</div>Upload Screenshot (Optional)</div>
            </div>
            <div className="card-body">
              <div onClick={()=>fileRef.current.click()} style={{border:'2px dashed var(--border)',borderRadius:'var(--radius-md)',padding:'16px',textAlign:'center',cursor:'pointer',transition:'all 0.2s',background:'var(--bg-input)'}}
                onMouseEnter={e=>e.currentTarget.style.borderColor='rgba(245,166,35,0.4)'}
                onMouseLeave={e=>e.currentTarget.style.borderColor='var(--border)'}>
                {screenshot
                  ? <img src={screenshot} alt="ss" style={{maxWidth:'100%',maxHeight:'120px',borderRadius:'6px',objectFit:'contain'}}/>
                  : <div>
                      <div style={{fontSize:'24px',opacity:0.4,marginBottom:'6px'}}>📸</div>
                      <div style={{fontSize:'12px',color:'var(--text-secondary)',fontWeight:'500'}}>Click to upload Instagram profile screenshot</div>
                    </div>
                }
              </div>
              <input ref={fileRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleScreenshot}/>
              {screenshotMsg && <div className="alert alert-gold" style={{marginTop:'10px',marginBottom:0,fontSize:'12px'}}>💡 {screenshotMsg}</div>}
            </div>
          </div>

          {/* ── PROFILE FORM ── */}
          <div className="glass-card fade-up-1">
            <div className="card-header">
              <div className="card-title"><div className="card-title-icon">⊕</div>Profile Data</div>
              {result && <button className="btn btn-ghost btn-sm" onClick={()=>{setResult(null);setError('');setUsedLocal(false);}}>↺ Clear</button>}
            </div>
            <div className="card-body">
              <form onSubmit={analyze}>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">Username *</label>
                    <input className="form-input" placeholder="e.g. username123"
                      value={form.username} onChange={e=>set('username',e.target.value)}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Platform</label>
                    <select className="form-select" value={form.platform} onChange={e=>set('platform',e.target.value)}>
                      <option>Instagram</option><option>Twitter</option>
                      <option>Facebook</option><option>YouTube</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-3">
                  <div className="form-group">
                    <label className="form-label">Followers *</label>
                    <input className="form-input" type="number" min="0" placeholder="0"
                      value={form.followers} onChange={e=>set('followers',e.target.value)}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Following *</label>
                    <input className="form-input" type="number" min="0" placeholder="0"
                      value={form.following} onChange={e=>set('following',e.target.value)}/>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Posts</label>
                    <input className="form-input" type="number" min="0" placeholder="0"
                      value={form.posts} onChange={e=>set('posts',e.target.value)}/>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Mutual Friends</label>
                  <input className="form-input" type="number" min="0" placeholder="0"
                    value={form.mutualFriends} onChange={e=>set('mutualFriends',e.target.value)}/>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    Profile Completeness Indicators
                    <span style={{color:'var(--text-muted)',fontWeight:'400',marginLeft:'8px',fontSize:'10px'}}>— tick all that apply</span>
                  </label>
                  <div className="toggle-grid">
                    {[
                      {key:'hasBio',        label:'📝 Has Bio Description'},
                      {key:'hasProfilePic', label:'📷 Has Profile Picture'},
                      {key:'hasExtLink',    label:'🔗 Has External Link'},
                      {key:'hasThreads',    label:'🧵 Active on Threads'},
                    ].map(cb=>(
                      <div key={cb.key} className={`toggle-item ${form[cb.key]?'checked':''}`}
                        onClick={()=>set(cb.key,!form[cb.key])}>
                        <div className="toggle-box">
                          {form[cb.key] && <span style={{fontSize:'10px',color:'#000',fontWeight:'700'}}>✓</span>}
                        </div>
                        <span className="toggle-label">{cb.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button type="submit" className="btn btn-gold btn-full btn-lg" disabled={loading}>
                  {loading ? <><span className="spinner"/> Analyzing all 8 signals...</> : '🔍 Analyze Account'}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* ── RESULT COLUMN ── */}
        {result && vc && (
          <div style={{display:'flex',flexDirection:'column',gap:'16px'}}>

            {usedLocal && (
              <div className="alert alert-warning fade-up" style={{marginBottom:0}}>
                ⚠ ML service offline — local 8-signal engine used
              </div>
            )}

            {/* Verdict */}
            <div className={`verdict-card ${vc} fade-up`}>
              <div style={{position:'absolute',top:'14px',right:'16px'}}>
                <span style={{fontFamily:'var(--font-mono)',fontSize:'10px',
                  background:vc==='fake'?'rgba(220,38,38,0.15)':vc==='suspicious'?'rgba(217,119,6,0.15)':'rgba(5,150,105,0.15)',
                  color:vcol,padding:'3px 10px',borderRadius:'99px',border:`1px solid ${vcol}44`}}>
                  {result.confidence||(usedLocal?'LOCAL ENGINE':'ML ENGINE')}
                </span>
              </div>

              <div style={{marginBottom:'16px'}}>
                <div style={{fontSize:'11px',color:'var(--text-muted)',fontFamily:'var(--font-mono)',letterSpacing:'1px',marginBottom:'10px'}}>
                  VERDICT · @{result.username}
                </div>
                <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'6px'}}>
                  <span style={{fontSize:'26px'}}>{statusIcon}</span>
                  <div style={{fontFamily:'var(--font-display)',fontSize:'28px',fontWeight:'800',color:vcol,lineHeight:1,letterSpacing:'-0.5px'}}>
                    {statusLabel}
                  </div>
                </div>
                <div style={{fontSize:'13px',fontWeight:'600',color:vcol,opacity:0.85,marginLeft:'36px'}}>
                  {result.accountType}
                </div>
              </div>

              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'8px'}}>
                <span style={{fontSize:'11px',color:'var(--text-muted)',fontFamily:'var(--font-mono)'}}>FAKE PROBABILITY</span>
                <span style={{fontFamily:'var(--font-display)',fontSize:'28px',fontWeight:'800',color:vcol}}>{prob}%</span>
              </div>
              <div className="prog-bar" style={{height:'8px',marginBottom:'16px'}}>
                <div className={`prog-fill ${progClass}`} style={{width:`${prob}%`}}/>
              </div>

              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'8px'}}>
                {[
                  {label:'RISK SCORE', val:`${result.riskScore||prob}/100`},
                  {label:'RISK LEVEL', val:result.riskLevel},
                  {label:'POSTS',      val:result.posts??'0'},
                  {label:'MUTUAL',     val:result.mutualFriends??'0'},
                ].map(m=>(
                  <div key={m.label} style={{background:'rgba(0,0,0,0.2)',borderRadius:'var(--radius-sm)',padding:'9px 10px'}}>
                    <div style={{fontSize:'9px',color:'var(--text-muted)',fontFamily:'var(--font-mono)',marginBottom:'2px'}}>{m.label}</div>
                    <div style={{fontSize:'13px',fontFamily:'var(--font-display)',fontWeight:'700',color:vcol}}>{String(m.val)}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 8 Signal breakdown */}
            {liveAnalysis && (
              <div className="glass-card fade-up-1">
                <div className="card-header">
                  <div className="card-title"><div className="card-title-icon">📊</div>8 Signal Breakdown</div>
                </div>
                <div className="card-body" style={{paddingTop:'12px'}}>
                  {liveAnalysis.features.map((f,i)=>(
                    <div key={i} style={{marginBottom:'10px',paddingBottom:'10px',borderBottom:i<7?'1px solid var(--border-subtle)':'none'}}>
                      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'4px'}}>
                        <span style={{fontSize:'12px',fontWeight:'600',color:'var(--text-primary)'}}>{f.name}</span>
                        <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
                          <span style={{fontFamily:'var(--font-mono)',fontSize:'11px',color:'var(--text-muted)'}}>{f.value}</span>
                          <span style={{fontSize:'10px',fontWeight:'700',padding:'1px 8px',borderRadius:'99px',
                            background:f.level==='danger'?'rgba(220,38,38,0.1)':f.level==='warning'?'rgba(217,119,6,0.1)':'rgba(5,150,105,0.1)',
                            color:f.level==='danger'?'var(--danger)':f.level==='warning'?'var(--warning)':'var(--success)',
                            border:`1px solid ${f.level==='danger'?'rgba(220,38,38,0.2)':f.level==='warning'?'rgba(217,119,6,0.2)':'rgba(5,150,105,0.2)'}`,
                          }}>{f.signal}</span>
                        </div>
                      </div>
                      <div className="prog-bar" style={{height:'4px',marginBottom:'4px'}}>
                        <div className={`prog-fill ${f.level}`} style={{width:`${f.score}%`}}/>
                      </div>
                      <div style={{fontSize:'11px',color:'var(--text-muted)',lineHeight:'1.4'}}>{f.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Reasons */}
            {result.reasons?.length > 0 && (
              <div className="glass-card fade-up-2">
                <div className="card-header">
                  <div className="card-title"><div className="card-title-icon">🔍</div>Key Findings</div>
                </div>
                <div className="card-body" style={{paddingTop:'12px'}}>
                  {result.reasons.map((r,i)=>(
                    <div key={i} style={{display:'flex',alignItems:'flex-start',gap:'10px',padding:'9px 12px',marginBottom:'8px',background:'var(--bg-input)',borderRadius:'var(--radius-sm)',borderLeft:`3px solid ${vcol}`}}>
                      <div style={{width:'6px',height:'6px',borderRadius:'50%',background:vcol,marginTop:'5px',flexShrink:0}}/>
                      <span style={{fontSize:'12px',color:'var(--text-secondary)',lineHeight:'1.5'}}>{r}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Report */}
            <div className="glass-card fade-up-3">
              <div className="card-header">
                <div className="card-title"><div className="card-title-icon">📄</div>Investigation Report</div>
              </div>
              <div className="card-body">
                <p style={{fontSize:'12px',color:'var(--text-secondary)',marginBottom:'12px',lineHeight:'1.6'}}>
                  Detailed report with all 8 signal scores included.
                </p>
                <button className="btn btn-gold btn-full" onClick={downloadReport}>
                  {genReport?'✓ Downloaded!':'⬇ Download Report (HTML)'}
                </button>
                <div style={{marginTop:'8px',fontSize:'11px',color:'var(--text-muted)',textAlign:'center'}}>
                  Open in browser → Ctrl+P → Save as PDF
                </div>
                {result.riskLevel==='HIGH' && (
                  <div className="alert alert-gold" style={{marginTop:'12px',marginBottom:0}}>
                    🛡 Auto case created — check Case Files
                  </div>
                )}
                <button className="btn btn-ghost btn-full" style={{marginTop:'10px'}} onClick={()=>navigate('/cases')}>
                  View Case Files →
                </button>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
