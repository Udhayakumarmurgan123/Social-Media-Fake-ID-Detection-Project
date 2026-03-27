package com.example.demo.repository;

import com.example.demo.model.CaseHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CaseHistoryRepository extends JpaRepository<CaseHistory, Long> {
    List<CaseHistory> findByCaseIdOrderByTimestampAsc(String caseId);
    List<CaseHistory> findByPerformedByOrderByTimestampDesc(String performedBy);
}
