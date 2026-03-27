// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

// ============================================
// ProfileVerification Smart Contract
// Project: Fake Account Detection System
// Deploy on: Ganache (local) or Sepolia testnet
// ============================================

contract ProfileVerification {

    // ---- Struct to store verification record ----
    struct VerificationRecord {
        bytes32 reportHash;    // SHA-256 hash of investigation report
        uint256 timestamp;     // When it was stored
        string  caseId;        // Case ID e.g. CASE_1042
        string  officerId;     // Officer who verified
        address verifier;      // Wallet address of officer
        bool    exists;        // Check if record exists
    }

    // ---- Mapping: caseId → VerificationRecord ----
    mapping(string => VerificationRecord) public records;

    // ---- Owner of contract ----
    address public owner;

    // ---- Events ----
    event ProfileVerified(
        string  indexed caseId,
        bytes32 reportHash,
        uint256 timestamp,
        string  officerId
    );

    event TamperDetected(
        string  indexed caseId,
        bytes32 storedHash,
        bytes32 newHash
    );

    // ---- Constructor ----
    constructor() {
        owner = msg.sender;
    }

    // ---- Modifier: only owner can call ----
    modifier onlyOwner() {
        require(msg.sender == owner, "Not authorized");
        _;
    }

    // ============================================
    // Store verification record on blockchain
    // Called by Spring Boot backend via Web3j
    // ============================================
    function verifyReport(
        string  memory caseId,
        bytes32 reportHash,
        string  memory officerId
    ) public {
        // Prevent overwriting existing records
        require(!records[caseId].exists, "Case already verified on blockchain");

        // Store record
        records[caseId] = VerificationRecord({
            reportHash : reportHash,
            timestamp  : block.timestamp,
            caseId     : caseId,
            officerId  : officerId,
            verifier   : msg.sender,
            exists     : true
        });

        // Emit event
        emit ProfileVerified(caseId, reportHash, block.timestamp, officerId);
    }

    // ============================================
    // Get verification record by caseId
    // ============================================
    function getRecord(string memory caseId)
        public view
        returns (
            bytes32 reportHash,
            uint256 timestamp,
            string  memory officerId,
            address verifier,
            bool    exists
        )
    {
        VerificationRecord memory r = records[caseId];
        return (r.reportHash, r.timestamp, r.officerId, r.verifier, r.exists);
    }

    // ============================================
    // Check if case exists on blockchain
    // ============================================
    function caseExists(string memory caseId) public view returns (bool) {
        return records[caseId].exists;
    }

    // ============================================
    // Verify integrity: compare stored hash with new hash
    // Returns true if authentic, false if tampered
    // ============================================
    function checkIntegrity(
        string  memory caseId,
        bytes32 currentHash
    ) public returns (bool authentic) {
        require(records[caseId].exists, "No blockchain record for this case");

        bytes32 storedHash = records[caseId].reportHash;
        authentic = (storedHash == currentHash);

        if (!authentic) {
            emit TamperDetected(caseId, storedHash, currentHash);
        }

        return authentic;
    }

    // ============================================
    // Get stored hash for a case
    // ============================================
    function getStoredHash(string memory caseId) public view returns (bytes32) {
        require(records[caseId].exists, "No record found");
        return records[caseId].reportHash;
    }
}
