package com.refira.dashboard.service.service;

import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.notify.PlatformNotificationService;
import com.refira.dashboard.common.util.MessageResolver;
import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.service.entity.ClinicService;
import com.refira.dashboard.service.entity.ServiceApprovalStatus;
import com.refira.dashboard.service.entity.ServiceStatus;
import com.refira.dashboard.service.repository.ClinicServiceRepository;
import com.refira.website.offer.service.PublicCatalogService;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
public class ClinicOfferService {

    public record UpsertServiceRequest(
            @NotBlank @Size(min = 3, max = 160) String title,
            @Size(max = 1000) String description,
            @NotBlank @Size(max = 80) String specialty,
            @DecimalMin("0.01") BigDecimal originalPrice,
            @NotNull @DecimalMin("1.00") BigDecimal offerPrice,
            @NotNull @DecimalMin("1.00") @DecimalMax("80.00") BigDecimal bloggerCommissionPercent,
            @Min(1) Integer maxDailyBookings,
            @Min(0) @Max(240) Integer waitingTimeMinutes,
            @Size(max = 2000) String availableSlots,
            @Size(max = 1000) String performingDoctors
    ) {}

    public record ReviewServiceRequest(
            @NotNull ServiceApprovalStatus decision, // APPROVED or REJECTED
            @Size(max = 300) String rejectionReason
    ) {}

    private final ClinicServiceRepository repository;
    private final ClinicRepository clinicRepository;
    private final PlatformSettingService settingService;
    private final MessageResolver messages;
    private final PublicCatalogService publicCatalogService;
    private final PlatformNotificationService notificationService;

    public ClinicOfferService(ClinicServiceRepository repository,
                              ClinicRepository clinicRepository,
                              PlatformSettingService settingService,
                              MessageResolver messages,
                              PublicCatalogService publicCatalogService,
                              PlatformNotificationService notificationService) {
        this.repository = repository;
        this.clinicRepository = clinicRepository;
        this.settingService = settingService;
        this.messages = messages;
        this.publicCatalogService = publicCatalogService;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<ClinicService> listMyServices(AuthenticatedUser doctor) {
        return repository.findByClinicIdAndStatusNot(doctor.requireClinicId(), ServiceStatus.ARCHIVED);
    }

    @Transactional
    public ClinicService create(AuthenticatedUser doctor, UpsertServiceRequest req) {
        Clinic clinic = clinicRepository.findById(doctor.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (clinic.getStatus() != ClinicStatus.ACTIVE) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Your clinic must be verified and active before creating services");
        }
        validateCommissionFloor(req.bloggerCommissionPercent());
        ClinicService s = new ClinicService();
        s.setClinicId(doctor.requireClinicId());
        s.setTitle(req.title().trim());
        s.setDescription(req.description());
        s.setSpecialty(req.specialty().trim());
        s.setOriginalPrice(req.originalPrice());
        s.setOfferPrice(req.offerPrice());
        s.setBloggerCommissionPercent(req.bloggerCommissionPercent());
        s.setMaxDailyBookings(req.maxDailyBookings());
        s.setWaitingTimeMinutes(req.waitingTimeMinutes());
        s.setAvailableSlots(req.availableSlots());
        s.setPerformingDoctors(req.performingDoctors());
        s.setApprovalStatus(ServiceApprovalStatus.PENDING_REVIEW);
        s.setStatus(ServiceStatus.ACTIVE);
        ClinicService saved = repository.save(s);
        notificationService.notifyAdminPendingApproval(
                "عرض / خدمة جديدة بانتظار المراجعة",
                "🏥 العيادة: " + clinic.getName() + "\n✨ العرض: " + saved.getTitle() + "\n💵 السعر: " + saved.getOfferPrice() + " ج.م (عمولة البلوجر: " + saved.getBloggerCommissionPercent() + "%)",
                "/admin/approvals"
        );
        return saved;
    }

    @Transactional
    public ClinicService update(AuthenticatedUser doctor, Long serviceId, UpsertServiceRequest req) {
        validateCommissionFloor(req.bloggerCommissionPercent());
        ClinicService s = repository.findByIdAndClinicId(serviceId, doctor.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Service not found in your clinic"));

        boolean priceOrCommissionChanged =
                s.getOfferPrice().compareTo(req.offerPrice()) != 0
                        || s.getBloggerCommissionPercent().compareTo(req.bloggerCommissionPercent()) != 0;

        s.setTitle(req.title().trim());
        s.setDescription(req.description());
        s.setSpecialty(req.specialty().trim());
        s.setOriginalPrice(req.originalPrice());
        s.setOfferPrice(req.offerPrice());
        s.setBloggerCommissionPercent(req.bloggerCommissionPercent());
        s.setMaxDailyBookings(req.maxDailyBookings());
        s.setWaitingTimeMinutes(req.waitingTimeMinutes());
        s.setAvailableSlots(req.availableSlots());
        s.setPerformingDoctors(req.performingDoctors());

        // Prevent fake price inflation: any price/commission change requires Admin re-approval
        if (priceOrCommissionChanged) {
            s.setApprovalStatus(ServiceApprovalStatus.PENDING_REVIEW);
            s.setRejectionReason(null);
        }
        ClinicService saved = repository.save(s);
        publicCatalogService.evictAll();
        return saved;
    }

    @Transactional
    public ClinicService updateStatus(AuthenticatedUser doctor, Long serviceId, ServiceStatus status) {
        ClinicService s = repository.findByIdAndClinicId(serviceId, doctor.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Service not found in your clinic"));
        s.setStatus(status);
        ClinicService saved = repository.save(s);
        publicCatalogService.evictAll();
        return saved;
    }

    @Transactional(readOnly = true)
    public Page<ClinicService> listForAdmin(ServiceApprovalStatus approvalStatus, Pageable pageable) {
        return approvalStatus != null
                ? repository.findByApprovalStatus(approvalStatus, pageable)
                : repository.findAll(pageable);
    }

    @Transactional
    public ClinicService review(Long serviceId, ReviewServiceRequest req) {
        if (req.decision() != ServiceApprovalStatus.APPROVED && req.decision() != ServiceApprovalStatus.REJECTED) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Decision must be APPROVED or REJECTED");
        }
        ClinicService s = repository.findById(serviceId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Service not found"));
        s.setApprovalStatus(req.decision());
        s.setRejectionReason(req.decision() == ServiceApprovalStatus.REJECTED ? req.rejectionReason() : null);
        ClinicService saved = repository.save(s);
        publicCatalogService.evictAll();
        return saved;
    }

    private void validateCommissionFloor(BigDecimal commissionPercent) {
        BigDecimal minFloor = settingService.getDecimal(
                PlatformSettingService.MIN_BLOGGER_COMMISSION, new BigDecimal("10.00")
        );
        if (commissionPercent.compareTo(minFloor) < 0) {
            String msg = messages.get("service.commission.below.min", minFloor.stripTrailingZeros().toPlainString());
            throw new BusinessException(HttpStatus.BAD_REQUEST, msg, Map.of("bloggerCommissionPercent", msg));
        }
    }
}
