package com.example.demo.controller;

import com.example.demo.model.Profile;
import com.example.demo.service.ProfileService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/profiles")
@CrossOrigin(origins = "http://localhost:3000")
public class ProfileController {

    @Autowired
    private ProfileService profileService;

    // ============================================
    // POST /api/profiles/analyze
    // Submit profile for fake detection
    // ============================================
    @PostMapping("/analyze")
    public ResponseEntity<Profile> analyzeProfile(@RequestBody Profile profile) {
        Profile result = profileService.analyzeProfile(profile);
        return ResponseEntity.ok(result);
    }

    // ============================================
    // GET /api/profiles
    // Get all profiles
    // ============================================
    @GetMapping
    public ResponseEntity<List<Profile>> getAllProfiles() {
        return ResponseEntity.ok(profileService.getAllProfiles());
    }

    // ============================================
    // GET /api/profiles/{username}
    // Get profile by username
    // ============================================
    @GetMapping("/{username}")
    public ResponseEntity<Profile> getProfile(@PathVariable String username) {
        Optional<Profile> profile = profileService.getProfileByUsername(username);
        return profile.map(ResponseEntity::ok)
                      .orElse(ResponseEntity.notFound().build());
    }

    // ============================================
    // GET /api/profiles/risk/{level}
    // Get profiles by risk level
    // ============================================

    public ResponseEntity<List<Profile>> getByRisk(@PathVariable String level) {
        return ResponseEntity.ok(profileService.getProfilesByRisk(level.toUpperCase()));
    }
}