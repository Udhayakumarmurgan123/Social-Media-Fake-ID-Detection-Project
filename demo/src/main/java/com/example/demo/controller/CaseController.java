package com.example.demo.controller;

import com.example.demo.model.Case;
import com.example.demo.model.CaseHistory;
import com.example.demo.repository.CaseRepository;
import com.example.demo.repository.CaseHistoryRepository;
import com.example.demo.service.BlockchainService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/cases")
@CrossOrigin(origins = "http://localhost:3000")
public class CaseController {

    @Autowired private CaseRepository        caseRepository;
    @Autowired private CaseHistoryRepository historyRepository;
    @Autowired private BlockchainService     blockchainService;

    // ─────────────────────────────────────────────
    // GET ALL CASES - with optional status filter
    // GET /api/cases
    // GET /api/cases?status=OPEN
    // ─────────────────────────────────────────────
    @GetMapping
    public ResponseEntity<List<Case>> getAllCases(
        @RequestParam(required = false) String status
    ) {
        List<Case> cases;
        if (status != null && !status.isEmpty()) {
            cases = caseRepository.findByCaseStatus(status);
        } else {
            cases = caseRepository.findAll();  // ALL past cases ✅
        }
        // Sort by createdAt descending (newest first)
        cases.sort((a, b) -> {
            if (a.getCreatedAt() == null || b.getCreatedAt() == null) return 0;
            return b.getCreatedAt().compareTo(a.getCreatedAt());
        });
        return ResponseEntity.ok(cases);
    }

    // ─────────────────────────────────────────────
    // GET CASE BY CASE ID
    // GET /api/cases/{caseId}
    // ─────────────────────────────────────────────
    @GetMapping("/{caseId}")
    public ResponseEntity<Case> getCaseByCaseId(
        @PathVariable String caseId
    ) {
        Optional<Case> c = caseRepository.findByCaseId(caseId);
        return c.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ─────────────────────────────────────────────
    // UPDATE CASE DECISION - FIXED ✅
    // PUT /api/cases/{caseId}/decision
    // Body: { "decision": "CONFIRMED_FAKE",
    //         "note": "...", "officerId": "..." }
    // ─────────────────────────────────────────────
    @PutMapping("/{caseId}/decision")
    public ResponseEntity<Case> updateDecision(
        @PathVariable String caseId,
        @RequestBody Map<String, String> body
    ) {
        Optional<Case> caseOpt = caseRepository.findByCaseId(caseId);
        if (caseOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Case c = caseOpt.get();

        String oldStatus = c.getCaseStatus();
        String newStatus = body.get("decision");
        String note      = body.get("note");
        String officerId = body.getOrDefault("officerId", "INVESTIGATOR");

        // Update case fields
        c.setCaseStatus(newStatus);
        c.setInvestigatorNote(note);
        c.setOfficerId(officerId);

        // Save updated case
        Case saved = caseRepository.save(c);

        // Save history record ✅
        CaseHistory history = new CaseHistory();
        history.setCaseId(caseId);
        history.setAction("DECISION_UPDATED");
        history.setOldStatus(oldStatus);
        history.setNewStatus(newStatus);
        history.setPerformedBy(officerId);
        history.setNotes(note);
        historyRepository.save(history);

        return ResponseEntity.ok(saved);
    }

    // ─────────────────────────────────────────────
    // ANCHOR TO BLOCKCHAIN
    // POST /api/cases/{caseId}/verify
    // ─────────────────────────────────────────────
    @PostMapping("/{caseId}/verify")
    public ResponseEntity<Case> verifyOnBlockchain(
        @PathVariable String caseId,
        @RequestBody Map<String, String> body
    ) {
        try {
            String officerId = body.getOrDefault("officerId", "INVESTIGATOR");
            Case result = blockchainService.anchorToBlockchain(
                caseId, officerId
            );

            // Save history record
            CaseHistory history = new CaseHistory();
            history.setCaseId(caseId);
            history.setAction("BLOCKCHAIN_ANCHORED");
            history.setOldStatus("Pending");
            history.setNewStatus("Verified");
            history.setPerformedBy(officerId);
            history.setNotes("Report anchored to blockchain. TX: " + result.getTxHash());
            historyRepository.save(history);

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    // ─────────────────────────────────────────────
    // CHECK INTEGRITY
    // GET /api/cases/{caseId}/integrity
    // ─────────────────────────────────────────────
    @GetMapping("/{caseId}/integrity")
    public ResponseEntity<Map<String, Object>> checkIntegrity(
        @PathVariable String caseId
    ) {
        Map<String, Object> response = new HashMap<>();
        try {
            boolean isAuthentic = blockchainService.verifyIntegrity(caseId);

            response.put("caseId",    caseId);
            response.put("authentic", isAuthentic);
            response.put("status",    isAuthentic ? "VERIFIED" : "TAMPERED");
            response.put("message",   isAuthentic
                ? "Report integrity verified. Not tampered."
                : "INTEGRITY VIOLATION! Report has been tampered.");

            // Save history
            CaseHistory history = new CaseHistory();
            history.setCaseId(caseId);
            history.setAction("INTEGRITY_CHECKED");
            history.setNewStatus(isAuthentic ? "VERIFIED" : "TAMPERED");
            history.setPerformedBy("SYSTEM");
            history.setNotes(isAuthentic
                ? "Integrity check passed"
                : "WARNING: Tampering detected!");
            historyRepository.save(history);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(response);
        }
    }

    // ─────────────────────────────────────────────
    // GET CASE HISTORY - All past actions ✅
    // GET /api/cases/{caseId}/history
    // ─────────────────────────────────────────────
    @GetMapping("/{caseId}/history")
    public ResponseEntity<List<CaseHistory>> getCaseHistory(
        @PathVariable String caseId
    ) {
        List<CaseHistory> history =
            historyRepository.findByCaseIdOrderByTimestampAsc(caseId);
        return ResponseEntity.ok(history);
    }

    // ─────────────────────────────────────────────
    // GET ALL HISTORY - Every action ever done ✅
    // GET /api/cases/history/all
    // ─────────────────────────────────────────────
    @GetMapping("/history/all")
    public ResponseEntity<List<CaseHistory>> getAllHistory() {
        List<CaseHistory> all = historyRepository.findAll();
        all.sort((a, b) -> {
            if (a.getTimestamp() == null || b.getTimestamp() == null) return 0;
            return b.getTimestamp().compareTo(a.getTimestamp());
        });
        return ResponseEntity.ok(all);
    }

    // ─────────────────────────────────────────────
    // GET CASES BY STATUS
    // GET /api/cases/status/{status}
    // ─────────────────────────────────────────────
    @GetMapping("/status/{status}")
    public ResponseEntity<List<Case>> getCasesByStatus(
        @PathVariable String status
    ) {
        return ResponseEntity.ok(
            caseRepository.findByCaseStatus(status)
        );
    }

    // ─────────────────────────────────────────────
    // GET CASES STATS SUMMARY
    // GET /api/cases/stats
    // ─────────────────────────────────────────────
    @GetMapping("/stats/summary")
    public ResponseEntity<Map<String, Object>> getStats() {
        List<Case> all = caseRepository.findAll();
        Map<String, Object> stats = new HashMap<>();

        stats.put("total",          all.size());
        stats.put("open",           all.stream().filter(c -> "OPEN".equals(c.getCaseStatus())).count());
        stats.put("confirmed_fake", all.stream().filter(c -> "CONFIRMED_FAKE".equals(c.getCaseStatus())).count());
        stats.put("genuine",        all.stream().filter(c -> "GENUINE".equals(c.getCaseStatus())).count());
        stats.put("monitoring",     all.stream().filter(c -> "MONITORING".equals(c.getCaseStatus())).count());
        stats.put("blockchain_verified", all.stream().filter(c -> Boolean.TRUE.equals(c.getBlockchainVerified())).count());
        stats.put("high_priority",  all.stream().filter(c -> "HIGH".equals(c.getPriority())).count());

        return ResponseEntity.ok(stats);
    }
}
