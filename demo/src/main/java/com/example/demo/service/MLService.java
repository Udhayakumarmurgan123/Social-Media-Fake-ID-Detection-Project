package com.example.demo.service;

import com.example.demo.model.Profile;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;
import java.util.HashMap;
import java.util.Map;

@Service
public class MLService {

    @Value("${ml.service.url}")
    private String mlServiceUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    // ============================================
    // Call Python FastAPI /predict endpoint
    // ============================================
    public Map<String, Object> predict(Profile profile) {
        try {
            String url = mlServiceUrl + "/predict";

            // Build request body
            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("username",         profile.getUsername());
            requestBody.put("followers",         profile.getFollowers());
            requestBody.put("following",         profile.getFollowing());
            requestBody.put("following_ratio",   profile.getFollowingRatio());
            requestBody.put("posts",             profile.getPosts());
            requestBody.put("posts_ratio",       profile.getPostsRatio());
            requestBody.put("has_bio",           profile.getHasBio());
            requestBody.put("has_profile_pic",   profile.getHasProfilePic());
            requestBody.put("has_ext_link",      profile.getHasExtLink());
            requestBody.put("mutual_friends",    profile.getMutualFriends());
            requestBody.put("has_threads",       profile.getHasThreads());

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(requestBody, headers);

            // Call Python FastAPI
            ResponseEntity<Map> response = restTemplate.postForEntity(
                url, request, Map.class
            );

            return response.getBody();

        } catch (Exception e) {
            // If ML service is down, return default
            Map<String, Object> fallback = new HashMap<>();
            fallback.put("fake_probability", 0.0);
            fallback.put("risk_score",       0);
            fallback.put("status",           "UNKNOWN");
            fallback.put("risk_level",       "UNKNOWN");
            fallback.put("message",          "ML service unavailable: " + e.getMessage());
            return fallback;
        }
    }
}