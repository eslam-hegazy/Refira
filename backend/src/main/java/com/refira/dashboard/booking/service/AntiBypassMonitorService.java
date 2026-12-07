package com.refira.dashboard.booking.service;

import com.refira.dashboard.booking.entity.BookingStatus;
import com.refira.dashboard.booking.repository.BookingRepository;
import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.config.settings.PlatformSettingService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Anti-bypass risk monitor: detects abnormal NO_SHOW / CANCELLED / EXPIRED rates per clinic
 * and surfaces risk alerts for Admin review (never auto-strikes without Admin verification).
 */
@Service
public class AntiBypassMonitorService {

    private static final Logger log = LoggerFactory.getLogger(AntiBypassMonitorService.class);
    private static final int MIN_BOOKINGS_FOR_ALERT = 3;
    private static final Set<BookingStatus> RISK_STATUSES = Set.of(
            BookingStatus.NO_SHOW, BookingStatus.CANCELLED, BookingStatus.EXPIRED
    );

    public record ClinicRiskAlert(
            Long clinicId,
            String clinicName,
            ClinicStatus clinicStatus,
            int strikesCount,
            long totalBookings,
            long noShowOrCancelledCount,
            double riskRatePercent,
            int thresholdPercent
    ) {}

    private final ClinicRepository clinicRepository;
    private final BookingRepository bookingRepository;
    private final PlatformSettingService settingService;

    public AntiBypassMonitorService(ClinicRepository clinicRepository,
                                    BookingRepository bookingRepository,
                                    PlatformSettingService settingService) {
        this.clinicRepository = clinicRepository;
        this.bookingRepository = bookingRepository;
        this.settingService = settingService;
    }

    @Scheduled(fixedDelayString = "${refira.anti-bypass-check-ms:3600000}", initialDelay = 60000)
    @Transactional(readOnly = true)
    public void scheduledScan() {
        List<ClinicRiskAlert> alerts = computeRiskAlerts();
        for (ClinicRiskAlert alert : alerts) {
            log.warn("ANTI-BYPASS RISK ALERT: clinic={} (id={}) riskRate={}% (threshold={}%), noShow/cancel={}/{}",
                    alert.clinicName(), alert.clinicId(), alert.riskRatePercent(),
                    alert.thresholdPercent(), alert.noShowOrCancelledCount(), alert.totalBookings());
        }
    }

    @Transactional(readOnly = true)
    public List<ClinicRiskAlert> computeRiskAlerts() {
        int threshold = settingService.getInt(PlatformSettingService.NO_SHOW_THRESHOLD, 40);
        List<ClinicRiskAlert> alerts = new ArrayList<>();
        for (Clinic clinic : clinicRepository.findAll()) {
            if (clinic.getStatus() == ClinicStatus.ARCHIVED || clinic.getStatus() == ClinicStatus.PENDING_APPROVAL) {
                continue;
            }
            long total = bookingRepository.countByClinicId(clinic.getId());
            if (total < MIN_BOOKINGS_FOR_ALERT) {
                continue;
            }
            long riskCount = bookingRepository.countByClinicIdAndStatusIn(clinic.getId(), RISK_STATUSES);
            double rate = Math.round((riskCount * 10000.0) / total) / 100.0;
            if (rate >= threshold) {
                alerts.add(new ClinicRiskAlert(
                        clinic.getId(),
                        clinic.getName(),
                        clinic.getStatus(),
                        clinic.getStrikesCount(),
                        total,
                        riskCount,
                        rate,
                        threshold
                ));
            }
        }
        return alerts;
    }
}
