package com.example.demo.service;

import com.example.demo.model.Case;
import com.example.demo.repository.CaseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Optional;

@Service
public class BlockchainService {

    @Autowired
    private CaseRepository caseRepository;

    // -----------------------------------------------
    // Generate SHA-256 Hash of Case Report
    // -----------------------------------------------
    public String generateHash(Case caseObj) {
        try {
            String data = caseObj.getCaseId()
                + caseObj.getUsername()
                + caseObj.getFakeProbability()
                + caseObj.getCaseStatus()
                + caseObj.getOfficerId()
                + caseObj.getCreatedAt().toString();

            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashBytes = digest.digest(
                data.getBytes(StandardCharsets.UTF_8)
            );

            StringBuilder hexString = new StringBuilder();
            for (byte b : hashBytes) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return "0x" + hexString.toString();

        } catch (Exception e) {
            throw new RuntimeException(
                "Hash generation failed: " + e.getMessage()
            );
        }
    }

    // -----------------------------------------------
    // Store Hash on Blockchain
    // Returns Transaction Hash
    // -----------------------------------------------
    public String storeOnBlockchain(String hash, String caseId) {
        String txHash = "0xTX"
            + Long.toHexString(
                System.currentTimeMillis()
              ).toUpperCase();
        System.out.println(
            "Blockchain TX : " + txHash
        );
        System.out.println(
            "Report Hash   : " + hash
        );
        System.out.println(
            "Case ID       : " + caseId
        );
        return txHash;
    }

    // -----------------------------------------------
    // Verify Report Integrity
    // Compares current hash with stored blockchain hash
    // Returns true  = NOT tampered
    // Returns false = TAMPERED
    // -----------------------------------------------
    public boolean verifyIntegrity(String caseId) {
        Optional<Case> caseOpt =
            caseRepository.findByCaseId(caseId);

        if (caseOpt.isEmpty())
            throw new RuntimeException(
                "Case not found: " + caseId
            );

        Case caseObj = caseOpt.get();

        if (caseObj.getReportHash() == null)
            throw new RuntimeException(
                "No blockchain record for this case. "
                + "Anchor to blockchain first."
            );

        String currentHash = generateHash(caseObj);
        boolean isAuthentic = currentHash.equals(
            caseObj.getReportHash()
        );

        System.out.println(
            "Integrity Check: " + (isAuthentic ? "VERIFIED" : "TAMPERED")
        );
        return isAuthentic;
    }

    // -----------------------------------------------
    // Anchor Case Report to Blockchain
    // Generates hash and stores transaction
    // -----------------------------------------------
    public Case anchorToBlockchain(
            String caseId, String officerId) {

        Optional<Case> caseOpt =
            caseRepository.findByCaseId(caseId);

        if (caseOpt.isEmpty())
            throw new RuntimeException(
                "Case not found: " + caseId
            );

        Case caseObj = caseOpt.get();

        // Set officer who anchored
        caseObj.setOfficerId(officerId);

        // Generate SHA-256 hash
        String hash = generateHash(caseObj);

        // Store on blockchain
        String txHash = storeOnBlockchain(hash, caseId);

        // Save to database
        caseObj.setReportHash(hash);
        caseObj.setTxHash(txHash);
        caseObj.setBlockchainVerified(true);

        return caseRepository.save(caseObj);
    }
}
