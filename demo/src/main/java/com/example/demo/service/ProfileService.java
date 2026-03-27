package com.example.demo.service;

import com.example.demo.model.Profile;
import com.example.demo.model.Case;
import com.example.demo.repository.ProfileRepository;
import com.example.demo.repository.CaseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class ProfileService {

    @Autowired
    private ProfileRepository profileRepository;

    @Autowired
    private CaseRepository caseRepository;

    @Autowired
    private MLService mlService;

    // ============================================
    // Submit and Analyze Profile
    // ============================================
    public Profile analyzeProfile(Profile profile) {

        // Calculate ratio fields
        double followingRatio = profile.getFollowing() > 0
            ? (double) profile.getFollowing() / (profile.getFollowers() + 1)
            : 0;
        double postsRatio = profile.getFollowers() > 0
            ? (double) profile.getPosts() / (profile.getFollowers() + 1)
            : 0;

        profile.setFollowingRatio(followingRatio);
        profile.setPostsRatio(postsRatio);

        // Call ML Service
        Map<String, Object> mlResult = mlService.predict(profile);

        // Set ML results on profile
        profile.setFakeProbability(
            ((Number) mlResult.get("fake_probability")).doubleValue()
        );
        profile.setRiskScore(
            ((Number) mlResult.get("risk_score")).intValue()
        );
        profile.setStatus((String) mlResult.get("status"));
        profile.setRiskLevel((String) mlResult.get("risk_level"));

        // Save profile to database
        Profile savedProfile = profileRepository.save(profile);

        // Auto-create case if HIGH RISK
        if ("HIGH".equals(profile.getRiskLevel())) {
            autoCreateCase(savedProfile);
        }

        return savedProfile;
    }

    // ============================================
    // Auto Create Case for High Risk Profiles
    // ============================================
    private void autoCreateCase(Profile profile) {
        Case newCase = new Case();
        newCase.setCaseId("CASE_" + System.currentTimeMillis());
        newCase.setUsername(profile.getUsername());
        newCase.setOfficerId("AUTO_SYSTEM");
        newCase.setPriority("HIGH");
        newCase.setCaseStatus("OPEN");
        newCase.setFakeProbability(profile.getFakeProbability());
        newCase.setInvestigatorNote("Auto-created: High risk account detected.");
        newCase.setBlockchainVerified(false);
        caseRepository.save(newCase);
    }

    // ============================================
    // Get All Profiles
    // ============================================
    public List<Profile> getAllProfiles() {
        return profileRepository.findAll();
    }

    // ============================================
    // Get Profile By Username
    // ============================================
    public Optional<Profile> getProfileByUsername(String username) {
        return profileRepository.findByUsername(username);
    }

    // ============================================
    // Get Profiles By Risk Level
    // ============================================
    public List<Profile> getProfilesByRisk(String riskLevel) {
        return profileRepository.findByRiskLevel(riskLevel);
    }
}