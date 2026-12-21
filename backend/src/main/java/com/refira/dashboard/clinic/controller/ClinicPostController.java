package com.refira.dashboard.clinic.controller;

import com.refira.dashboard.clinic.entity.ClinicPost;
import com.refira.dashboard.clinic.repository.ClinicPostRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.CacheConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.website.offer.service.PublicCatalogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/doctor/clinic/posts")
public class ClinicPostController {

    public record CreateClinicPostRequest(
            @NotBlank @Size(min = 2, max = 180) String title,
            @Size(max = 1000) String description,
            @Size(max = 80) String specialty,
            @Size(max = 500) String beforeImageUrl,
            @NotBlank @Size(max = 500) String afterImageUrl
    ) {}

    private final ClinicPostRepository postRepository;
    private final PublicCatalogService publicCatalogService;

    public ClinicPostController(ClinicPostRepository postRepository, PublicCatalogService publicCatalogService) {
        this.postRepository = postRepository;
        this.publicCatalogService = publicCatalogService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('CLINIC_MANAGE')")
    @Transactional(readOnly = true)
    public ApiResponse<List<ClinicPost>> listMyPosts(@AuthenticationPrincipal AuthenticatedUser doctor) {
        return ApiResponse.ok(postRepository.findByClinicIdOrderByCreatedAtDesc(doctor.requireClinicId()));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('CLINIC_MANAGE')")
    @Transactional
    @CacheEvict(value = {CacheConfig.CACHE_BLOGGER_CLINIC}, allEntries = true)
    public ResponseEntity<ApiResponse<ClinicPost>> createPost(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                              @Valid @RequestBody CreateClinicPostRequest req) {
        ClinicPost post = new ClinicPost();
        post.setClinicId(doctor.requireClinicId());
        post.setTitle(req.title().trim());
        post.setDescription(req.description() != null && !req.description().isBlank() ? req.description().trim() : null);
        post.setSpecialty(req.specialty() != null && !req.specialty().isBlank() ? req.specialty().trim() : null);
        post.setBeforeImageUrl(req.beforeImageUrl() != null && !req.beforeImageUrl().isBlank() ? req.beforeImageUrl().trim() : null);
        post.setAfterImageUrl(req.afterImageUrl().trim());
        ClinicPost saved = postRepository.save(post);
        publicCatalogService.evictAll();
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Post published", saved));
    }

    @PutMapping("/{postId}")
    @PreAuthorize("hasAuthority('CLINIC_MANAGE')")
    @Transactional
    @CacheEvict(value = {CacheConfig.CACHE_BLOGGER_CLINIC}, allEntries = true)
    public ApiResponse<ClinicPost> updatePost(@AuthenticationPrincipal AuthenticatedUser doctor,
                                              @PathVariable Long postId,
                                              @Valid @RequestBody CreateClinicPostRequest req) {
        ClinicPost post = postRepository.findByIdAndClinicId(postId, doctor.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Post not found"));
        post.setTitle(req.title().trim());
        post.setDescription(req.description() != null && !req.description().isBlank() ? req.description().trim() : null);
        if (req.specialty() != null && !req.specialty().isBlank()) {
            post.setSpecialty(req.specialty().trim());
        }
        post.setBeforeImageUrl(req.beforeImageUrl() != null && !req.beforeImageUrl().isBlank() ? req.beforeImageUrl().trim() : null);
        post.setAfterImageUrl(req.afterImageUrl().trim());
        ClinicPost saved = postRepository.save(post);
        publicCatalogService.evictAll();
        return ApiResponse.ok("Post updated", saved);
    }

    @DeleteMapping("/{postId}")
    @PreAuthorize("hasAuthority('CLINIC_MANAGE')")
    @Transactional
    @CacheEvict(value = {CacheConfig.CACHE_BLOGGER_CLINIC}, allEntries = true)
    public ApiResponse<Void> deletePost(@AuthenticationPrincipal AuthenticatedUser doctor, @PathVariable Long postId) {
        ClinicPost post = postRepository.findByIdAndClinicId(postId, doctor.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Post not found"));
        postRepository.delete(post);
        publicCatalogService.evictAll();
        return ApiResponse.ok("Post deleted", null);
    }
}
