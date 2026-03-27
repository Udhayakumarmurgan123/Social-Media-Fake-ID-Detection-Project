package com.example.demo.service;


import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.stereotype.Service;

import java.security.MessageDigest;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class HashService {

    private final ObjectMapper objectMapper;

    public HashService() {
        objectMapper = new ObjectMapper();
        objectMapper.configure(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS, true);
    }

    // ✅ Step 1: Create Canonical JSON
    public String createCanonicalJson(
            String caseId,
            String username,
            double probability,
            String status,
            String officer,
            String timestamp
    ) {
        try {
            Map<String, Object> data = new LinkedHashMap<>();

            // ORDER MATTERS — keep it fixed forever
            data.put("caseId", caseId);
            data.put("username", username);
            data.put("probability", probability);
            data.put("status", status);
            data.put("officer", officer);
            data.put("timestamp", timestamp);

            return objectMapper.writeValueAsString(data);

        } catch (Exception e) {
            throw new RuntimeException("Error creating canonical JSON", e);
        }
    }

    // ✅ Step 2: Generate SHA-256 Hash
    public String generateHash(String data) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(data.getBytes("UTF-8"));

            StringBuilder hex = new StringBuilder();
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }

            return hex.toString();

        } catch (Exception e) {
            throw new RuntimeException("Error generating hash", e);
        }
    }
}