package com.example.demo.repository;

import com.example.demo.model.Case;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface CaseRepository extends JpaRepository<Case, Long> {
    Optional<Case> findByCaseId(String caseId);
    List<Case> findByUsername(String username);
    List<Case> findByCaseStatus(String caseStatus);
    List<Case> findByPriority(String priority);
}