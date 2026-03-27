package com.example.demo.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "profiles")
public class Profile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String username;
    private String platform;
    private Long followers;
    private Long following;
    private Double followingRatio;
    private Long posts;
    private Double postsRatio;
    private Integer hasBio;
    private Integer hasProfilePic;
    private Integer hasExtLink;
    private Long mutualFriends;
    private Integer hasThreads;

    // ML Results
    private Double fakeProbability;
    private Integer riskScore;
    private String status;       // FAKE, SUSPICIOUS, REAL
    private String riskLevel;    // HIGH, MEDIUM, LOW

    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
    }

    // ---- Getters and Setters ----

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPlatform() { return platform; }
    public void setPlatform(String platform) { this.platform = platform; }

    public Long getFollowers() { return followers; }
    public void setFollowers(Long followers) { this.followers = followers; }

    public Long getFollowing() { return following; }
    public void setFollowing(Long following) { this.following = following; }

    public Double getFollowingRatio() { return followingRatio; }
    public void setFollowingRatio(Double followingRatio) { this.followingRatio = followingRatio; }

    public Long getPosts() { return posts; }
    public void setPosts(Long posts) { this.posts = posts; }

    public Double getPostsRatio() { return postsRatio; }
    public void setPostsRatio(Double postsRatio) { this.postsRatio = postsRatio; }

    public Integer getHasBio() { return hasBio; }
    public void setHasBio(Integer hasBio) { this.hasBio = hasBio; }

    public Integer getHasProfilePic() { return hasProfilePic; }
    public void setHasProfilePic(Integer hasProfilePic) { this.hasProfilePic = hasProfilePic; }

    public Integer getHasExtLink() { return hasExtLink; }
    public void setHasExtLink(Integer hasExtLink) { this.hasExtLink = hasExtLink; }

    public Long getMutualFriends() { return mutualFriends; }
    public void setMutualFriends(Long mutualFriends) { this.mutualFriends = mutualFriends; }

    public Integer getHasThreads() { return hasThreads; }
    public void setHasThreads(Integer hasThreads) { this.hasThreads = hasThreads; }

    public Double getFakeProbability() { return fakeProbability; }
    public void setFakeProbability(Double fakeProbability) { this.fakeProbability = fakeProbability; }

    public Integer getRiskScore() { return riskScore; }
    public void setRiskScore(Integer riskScore) { this.riskScore = riskScore; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}