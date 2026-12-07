package com.refira.dashboard.config;

import com.refira.dashboard.affiliate.entity.AffiliateLink;
import com.refira.dashboard.affiliate.entity.AffiliateLinkStatus;
import com.refira.dashboard.affiliate.repository.AffiliateLinkRepository;
import com.refira.dashboard.booking.audit.BookingAuditLog;
import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.entity.BookingStatus;
import com.refira.dashboard.booking.repository.BookingAuditLogRepository;
import com.refira.dashboard.booking.repository.BookingRepository;
import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.ledger.entity.LedgerTransaction;
import com.refira.dashboard.ledger.repository.LedgerTransactionRepository;
import com.refira.dashboard.payout.entity.PayoutRequest;
import com.refira.dashboard.payout.repository.PayoutRequestRepository;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.service.entity.ClinicService;
import com.refira.dashboard.service.entity.ServiceApprovalStatus;
import com.refira.dashboard.service.entity.ServiceStatus;
import com.refira.dashboard.service.repository.ClinicServiceRepository;
import com.refira.dashboard.settlement.entity.ClinicSettlement;
import com.refira.dashboard.settlement.repository.ClinicSettlementRepository;
import com.refira.dashboard.staff.entity.ClinicStaff;
import com.refira.dashboard.staff.repository.ClinicStaffRepository;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import com.refira.dashboard.wallet.entity.Wallet;
import com.refira.dashboard.wallet.repository.WalletRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Seeds an idempotent, end-to-end demo dataset when refira.seed.demo-enabled=true
 * so every role (Admin, Doctor, Receptionist, Blogger) and full booking/settlement/payout cycle
 * can be tested immediately.
 */
@Component
@Order(2)
public class DemoDataSeedRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeedRunner.class);

    private final AppProperties props;
    private final UserRepository userRepository;
    private final ClinicRepository clinicRepository;
    private final ClinicStaffRepository staffRepository;
    private final ClinicServiceRepository serviceRepository;
    private final AffiliateLinkRepository linkRepository;
    private final BookingRepository bookingRepository;
    private final BookingAuditLogRepository auditRepository;
    private final WalletRepository walletRepository;
    private final LedgerTransactionRepository ledgerRepository;
    private final ClinicSettlementRepository settlementRepository;
    private final PayoutRequestRepository payoutRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbc;

    public DemoDataSeedRunner(AppProperties props,
                              UserRepository userRepository,
                              ClinicRepository clinicRepository,
                              ClinicStaffRepository staffRepository,
                              ClinicServiceRepository serviceRepository,
                              AffiliateLinkRepository linkRepository,
                              BookingRepository bookingRepository,
                              BookingAuditLogRepository auditRepository,
                              WalletRepository walletRepository,
                              LedgerTransactionRepository ledgerRepository,
                              ClinicSettlementRepository settlementRepository,
                              PayoutRequestRepository payoutRepository,
                              PasswordEncoder passwordEncoder,
                              JdbcTemplate jdbc) {
        this.props = props;
        this.userRepository = userRepository;
        this.clinicRepository = clinicRepository;
        this.staffRepository = staffRepository;
        this.serviceRepository = serviceRepository;
        this.linkRepository = linkRepository;
        this.bookingRepository = bookingRepository;
        this.auditRepository = auditRepository;
        this.walletRepository = walletRepository;
        this.ledgerRepository = ledgerRepository;
        this.settlementRepository = settlementRepository;
        this.payoutRepository = payoutRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbc = jdbc;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!props.seed().demoEnabled()) {
            return;
        }
        if (userRepository.existsByEmailIgnoreCase("doctor@refira.com")) {
            return;
        }

        // 1. Active Doctor + Verified Clinic
        User doctor = saveUser("doctor@refira.com", "Doctor@123456", "د. أحمد المنصور", "01012345678", Role.DOCTOR, UserStatus.ACTIVE);

        Clinic clinic = new Clinic();
        clinic.setOwnerUserId(doctor.getId());
        clinic.setName("عيادة النور للجلدية والليزر");
        clinic.setSpecialty("DERMATOLOGY");
        clinic.setCity("Cairo");
        clinic.setAddress("المعادي، شارع 9، برج النور الطبي");
        clinic.setLocationUrl("https://maps.google.com/?q=30.0444,31.2357");
        clinic.setPhone("01012345678");
        clinic.setAdditionalPhones("01112223344,01223334455");
        clinic.setLicenseNumber("EG-MED-44821");
        clinic.setVerifiedAt(Instant.now().minus(10, ChronoUnit.DAYS));
        clinic.setCreditLimit(new BigDecimal("5000.00"));
        clinic.setCurrentDebt(new BigDecimal("340.00")); // Matches unsettled COMPLETED booking REF-100004 (240 + 100)
        clinic.setPrepaidBalance(BigDecimal.ZERO);
        clinic.setStatus(ClinicStatus.ACTIVE);
        clinic.setAcceptingBookings(true);
        clinic = clinicRepository.save(clinic);

        // 2. Receptionist bound to Al-Nour Clinic
        User receptionist = saveUser("reception@refira.com", "Reception@123456", "منى حسن (استقبال)", "01098765432", Role.RECEPTIONIST, UserStatus.ACTIVE);
        ClinicStaff staff = new ClinicStaff();
        staff.setClinicId(clinic.getId());
        staff.setUserId(receptionist.getId());
        staff.setActive(true);
        staffRepository.save(staff);

        // 3. Active Blogger + Wallet
        User blogger = saveUser("blogger@refira.com", "Blogger@123456", "سارة بيوتي (بلوجر)", "01122334455", Role.BLOGGER, UserStatus.ACTIVE);
        Wallet wallet = new Wallet();
        wallet.setUserId(blogger.getId());
        wallet.setPendingBalance(new BigDecimal("240.00"));   // From unsettled REF-100004
        wallet.setAvailableBalance(new BigDecimal("300.00")); // Free to withdraw
        wallet.setLockedBalance(new BigDecimal("150.00"));    // Locked for pending payout request
        wallet.setTotalEarned(new BigDecimal("890.00"));
        wallet.setTotalWithdrawn(new BigDecimal("200.00"));
        wallet = walletRepository.save(wallet);

        // 4. Pending Self-Registered Doctor (so Admin sees pending approvals)
        User pendingDoc = saveUser("pending.doctor@refira.com", "Doctor@123456", "د. كريم سامي (قيد المراجعة)", "01233445566", Role.DOCTOR, UserStatus.PENDING_APPROVAL);
        Clinic pendingClinic = new Clinic();
        pendingClinic.setOwnerUserId(pendingDoc.getId());
        pendingClinic.setName("عيادة سمايل للأسنان");
        pendingClinic.setSpecialty("DENTAL");
        pendingClinic.setCity("Alexandria");
        pendingClinic.setPhone("01233445566");
        pendingClinic.setLicenseNumber("EG-DEN-99102");
        pendingClinic.setStatus(ClinicStatus.PENDING_APPROVAL);
        clinicRepository.save(pendingClinic);

        // 5. Services (2 Approved + 1 Pending Review)
        ClinicService hydra = saveService(clinic.getId(), "جلسة هيدرافيشل + تنظيف عميق للبشرة",
                "تنظيف عميق للبشرة بأحدث أجهزة الهيدرافيشل مع ماسك الكولاجين", "DERMATOLOGY",
                new BigDecimal("1800.00"), new BigDecimal("1200.00"), new BigDecimal("15.00"), 15, ServiceApprovalStatus.APPROVED,
                15,
                "[{\"day\":\"SAT\",\"from\":\"14:00\",\"to\":\"20:00\",\"slotMinutes\":30},{\"day\":\"MON\",\"from\":\"16:00\",\"to\":\"21:00\",\"slotMinutes\":30},{\"day\":\"WED\",\"from\":\"14:00\",\"to\":\"20:00\",\"slotMinutes\":30}]",
                "[{\"name\":\"د. أحمد المنصور\",\"title\":\"استشاري الجلدية والليزر\"},{\"name\":\"د. نهى سامي\",\"title\":\"أخصائية العناية بالبشرة\"}]");

        ClinicService laser = saveService(clinic.getId(), "جلسة ليزر إزالة شعر (جسم كامل)",
                "جهاز كانديلا الأصلي مع متابعة مجانية بعد أسبوعين", "DERMATOLOGY",
                new BigDecimal("2800.00"), new BigDecimal("2000.00"), new BigDecimal("12.00"), 10, ServiceApprovalStatus.APPROVED,
                20,
                "[{\"day\":\"SUN\",\"from\":\"13:00\",\"to\":\"19:00\",\"slotMinutes\":45},{\"day\":\"TUE\",\"from\":\"15:00\",\"to\":\"21:00\",\"slotMinutes\":45},{\"day\":\"THU\",\"from\":\"13:00\",\"to\":\"19:00\",\"slotMinutes\":45}]",
                "[{\"name\":\"د. نهى سامي\",\"title\":\"أخصائية الليزر والتجميل\"}]");

        saveService(clinic.getId(), "حقن فيلر شفايف (1 مل)",
                "فيلر أوروبي معتمد — عرض خاص لفترة محدودة", "DERMATOLOGY",
                new BigDecimal("4500.00"), new BigDecimal("3500.00"), new BigDecimal("10.00"), 5, ServiceApprovalStatus.PENDING_REVIEW,
                10,
                "[{\"day\":\"SAT\",\"from\":\"17:00\",\"to\":\"21:00\",\"slotMinutes\":30}]",
                "[{\"name\":\"د. أحمد المنصور\",\"title\":\"استشاري الجلدية والتجميل\"}]");

        // 6. Affiliate Links for Blogger
        AffiliateLink hydraLink = saveLink(blogger.getId(), hydra.getId(), clinic.getId(), "rf-hydra01", "SARA15", 142);
        AffiliateLink laserLink = saveLink(blogger.getId(), laser.getId(), clinic.getId(), "rf-laser02", "SARA12", 88);

        // 7. Bookings covering the full lifecycle (with easy-to-test codes & OTPs!)
        // Ready to follow up & check in (NEW)
        saveBooking("REF-100001", "111111", "qr-demo-ref-100001", clinic.getId(), hydra.getId(), hydraLink.getId(), blogger.getId(),
                "نور محمد", "01011112222", LocalDate.now().plusDays(1),
                new BigDecimal("1200.00"), new BigDecimal("15.00"), new BigDecimal("180.00"), new BigDecimal("5.00"), new BigDecimal("60.00"),
                BookingStatus.NEW, null, null, null, false);

        // Contacted
        Booking b2 = saveBooking("REF-100002", "222222", "qr-demo-ref-100002", clinic.getId(), laser.getId(), laserLink.getId(), blogger.getId(),
                "مريم طارق", "01122223333", LocalDate.now().plusDays(2),
                new BigDecimal("2000.00"), new BigDecimal("12.00"), new BigDecimal("240.00"), new BigDecimal("5.00"), new BigDecimal("100.00"),
                BookingStatus.CONTACTED, "تم الاتصال والمريضة هتأكد الميعاد مساءً", null, null, false);
        saveAudit(b2.getId(), BookingStatus.NEW, BookingStatus.CONTACTED, receptionist.getId(), "تم الاتصال والمريضة هتأكد الميعاد مساءً");

        // Confirmed — ready for Check-In right now!
        Booking b3 = saveBooking("REF-100003", "333333", "qr-demo-ref-100003", clinic.getId(), hydra.getId(), hydraLink.getId(), blogger.getId(),
                "ياسمين خالد", "01233334444", LocalDate.now(),
                new BigDecimal("1200.00"), new BigDecimal("15.00"), new BigDecimal("180.00"), new BigDecimal("5.00"), new BigDecimal("60.00"),
                BookingStatus.CONFIRMED, "ميعاد مؤكد الساعة 5 مساءً اليوم", null, null, false);
        saveAudit(b3.getId(), BookingStatus.NEW, BookingStatus.CONFIRMED, receptionist.getId(), "ميعاد مؤكد الساعة 5 مساءً اليوم");

        // Completed & UNSETTLED (240 EGP blogger pending, 340 EGP clinic debt)
        Booking b4 = saveBooking("REF-100004", "444444", "qr-demo-ref-100004", clinic.getId(), laser.getId(), laserLink.getId(), blogger.getId(),
                "هبة محمود", "01544445555", LocalDate.now().minusDays(1),
                new BigDecimal("2000.00"), new BigDecimal("12.00"), new BigDecimal("240.00"), new BigDecimal("5.00"), new BigDecimal("100.00"),
                BookingStatus.COMPLETED, "حضرت في الميعاد وتم الكشف", receptionist.getId(), Instant.now().minus(1, ChronoUnit.DAYS), false);
        saveAudit(b4.getId(), BookingStatus.CONFIRMED, BookingStatus.COMPLETED, receptionist.getId(), "Checked in via manual code + OTP");

        // Completed & SETTLED (already released to blogger available balance)
        Booking b5 = saveBooking("REF-100005", "555555", "qr-demo-ref-100005", clinic.getId(), hydra.getId(), hydraLink.getId(), blogger.getId(),
                "دينا علي", "01055556666", LocalDate.now().minusDays(3),
                new BigDecimal("1200.00"), new BigDecimal("15.00"), new BigDecimal("180.00"), new BigDecimal("5.00"), new BigDecimal("60.00"),
                BookingStatus.COMPLETED, "تمت الجلسة بنجاح", receptionist.getId(), Instant.now().minus(3, ChronoUnit.DAYS), true);
        saveAudit(b5.getId(), BookingStatus.CONFIRMED, BookingStatus.COMPLETED, receptionist.getId(), "Checked in via QR scan");

        // NO_SHOW booking (for testing Admin audit / force-complete / strike)
        Booking b6 = saveBooking("REF-100006", "666666", "qr-demo-ref-100006", clinic.getId(), hydra.getId(), hydraLink.getId(), blogger.getId(),
                "سلمى وائل", "01066667777", LocalDate.now().minusDays(2),
                new BigDecimal("1200.00"), new BigDecimal("15.00"), new BigDecimal("180.00"), new BigDecimal("5.00"), new BigDecimal("60.00"),
                BookingStatus.NO_SHOW, "لم تحضر في الميعاد المحدد", null, null, false);
        saveAudit(b6.getId(), BookingStatus.CONFIRMED, BookingStatus.NO_SHOW, receptionist.getId(), "لم تحضر في الميعاد المحدد");

        // 8. Clinic Settlements: 1 APPROVED (240 EGP for REF-100005) + 1 PENDING (340 EGP for REF-100004)
        ClinicSettlement paidSettlement = new ClinicSettlement();
        paidSettlement.setClinicId(clinic.getId());
        paidSettlement.setAmount(new BigDecimal("240.00"));
        paidSettlement.setSettlementType("DEBT_PAYMENT");
        paidSettlement.setPaymentMethod("INSTAPAY");
        paidSettlement.setSenderAccount("dr.ahmed@instapay");
        paidSettlement.setTransferReference("IP-DEMO-77102");
        paidSettlement.setStatus("APPROVED");
        paidSettlement.setSubmittedByUserId(doctor.getId());
        paidSettlement.setReviewedAt(Instant.now().minus(2, ChronoUnit.DAYS));
        settlementRepository.save(paidSettlement);

        ClinicSettlement settlement = new ClinicSettlement();
        settlement.setClinicId(clinic.getId());
        settlement.setAmount(new BigDecimal("340.00"));
        settlement.setSettlementType("DEBT_PAYMENT");
        settlement.setPaymentMethod("INSTAPAY");
        settlement.setSenderAccount("dr.ahmed@instapay");
        settlement.setTransferReference("IP-DEMO-99881");
        settlement.setStatus("PENDING");
        settlement.setSubmittedByUserId(doctor.getId());
        settlementRepository.save(settlement);

        // 9. Blogger Payouts: 1 APPROVED (200 EGP) + 1 PENDING (150 EGP matching locked_balance)
        PayoutRequest paidPayout = new PayoutRequest();
        paidPayout.setWalletId(wallet.getId());
        paidPayout.setBloggerUserId(blogger.getId());
        paidPayout.setAmount(new BigDecimal("200.00"));
        paidPayout.setPaymentMethod("INSTAPAY");
        paidPayout.setDestinationAccount("sara.beauty@instapay");
        paidPayout.setTransferReference("IP-OUT-55210");
        paidPayout.setStatus("APPROVED");
        paidPayout.setReviewedAt(Instant.now().minus(1, ChronoUnit.DAYS));
        payoutRepository.save(paidPayout);

        PayoutRequest payout = new PayoutRequest();
        payout.setWalletId(wallet.getId());
        payout.setBloggerUserId(blogger.getId());
        payout.setAmount(new BigDecimal("150.00"));
        payout.setPaymentMethod("INSTAPAY");
        payout.setDestinationAccount("sara.beauty@instapay");
        payout.setStatus("PENDING");
        payoutRepository.save(payout);

        // 10. Ledger Transactions for Blogger Wallet history (both CREDIT and DEBIT)
        saveLedger("BLOGGER_COMMISSION_RELEASED", null, wallet.getId(), b5.getId(), new BigDecimal("180.00"), "CREDIT",
                "Released to available balance after clinic settlement for REF-100005", doctor.getId());
        saveLedger("BLOGGER_COMMISSION_PENDING", null, wallet.getId(), b4.getId(), new BigDecimal("240.00"), "CREDIT",
                "Blogger commission (pending clinic settlement) for REF-100004", receptionist.getId());
        saveLedger("BLOGGER_PAYOUT_APPROVED", null, wallet.getId(), null, new BigDecimal("200.00"), "DEBIT",
                "Payout sent via INSTAPAY (ref: IP-OUT-55210)", doctor.getId());

        // 11. Sample Landing Leads (V1__create_landing_tables.sql already created the tables)
        seedDemoLandingLeads();

        log.info("Seeded Refira DEMO dataset: doctor@refira.com, reception@refira.com, blogger@refira.com, 6 bookings, settlement & payout.");
    }

    private void seedDemoLandingLeads() {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM landing_leads", Integer.class);
        if (count != null && count == 0) {
            jdbc.update("""
                    INSERT INTO landing_leads (lead_type, full_name, entity_name, specialty_or_niche, city, whatsapp_phone)
                    VALUES ('DOCTOR', 'د. طارق العشري', 'عيادة رويال للأسنان', 'DENTAL', 'Giza', '01099887766')
                    """);
            jdbc.update("""
                    INSERT INTO landing_leads (lead_type, full_name, entity_name, specialty_or_niche, city, whatsapp_phone, platform, social_url, followers_count)
                    VALUES ('BLOGGER', 'ندى لايف ستايل', 'Nada Lifestyle', 'BEAUTY', 'Cairo', '01188776655', 'INSTAGRAM', 'https://instagram.com/nada.lifestyle', 125000)
                    """);
            Long bloggerLeadId = jdbc.queryForObject("SELECT MAX(id) FROM landing_leads WHERE lead_type = 'BLOGGER'", Long.class);
            if (bloggerLeadId != null) {
                jdbc.update("INSERT INTO landing_lead_social_accounts (lead_id, platform, profile_url, followers_count) VALUES (?, 'INSTAGRAM', 'https://instagram.com/nada.lifestyle', 125000)", bloggerLeadId);
                jdbc.update("INSERT INTO landing_lead_social_accounts (lead_id, platform, profile_url, followers_count) VALUES (?, 'TIKTOK', 'https://tiktok.com/@nada.lifestyle', 210000)", bloggerLeadId);
            }
        }
    }

    private User saveUser(String email, String rawPassword, String fullName, String phone, Role role, UserStatus status) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setFullName(fullName);
        u.setWhatsappPhone(phone);
        u.setRole(role);
        u.setStatus(status);
        u.setMustChangePassword(false);
        return userRepository.save(u);
    }

    private ClinicService saveService(Long clinicId, String title, String desc, String specialty,
                                      BigDecimal orig, BigDecimal offer, BigDecimal commPct, int maxDaily, ServiceApprovalStatus approval,
                                      Integer waitMins, String slotsJson, String doctorsJson) {
        ClinicService s = new ClinicService();
        s.setClinicId(clinicId);
        s.setTitle(title);
        s.setDescription(desc);
        s.setSpecialty(specialty);
        s.setOriginalPrice(orig);
        s.setOfferPrice(offer);
        s.setBloggerCommissionPercent(commPct);
        s.setMaxDailyBookings(maxDaily);
        s.setWaitingTimeMinutes(waitMins);
        s.setAvailableSlots(slotsJson);
        s.setPerformingDoctors(doctorsJson);
        s.setApprovalStatus(approval);
        s.setStatus(ServiceStatus.ACTIVE);
        return serviceRepository.save(s);
    }

    private AffiliateLink saveLink(Long bloggerId, Long serviceId, Long clinicId, String refCode, String promoCode, long clicks) {
        AffiliateLink l = new AffiliateLink();
        l.setBloggerUserId(bloggerId);
        l.setServiceId(serviceId);
        l.setClinicId(clinicId);
        l.setRefCode(refCode);
        l.setPromoCode(promoCode);
        l.setClicksCount(clicks);
        l.setStatus(AffiliateLinkStatus.ACTIVE);
        return linkRepository.save(l);
    }

    private Booking saveBooking(String code, String otp, String qr, Long clinicId, Long serviceId, Long linkId, Long bloggerId,
                                String patientName, String patientPhone, LocalDate preferredDate,
                                BigDecimal price, BigDecimal commPct, BigDecimal commAmt, BigDecimal feePct, BigDecimal feeAmt,
                                BookingStatus status, String notes, Long checkedInBy, Instant checkedInAt, boolean settled) {
        Booking b = new Booking();
        b.setBookingCode(code);
        b.setOtpCode(otp);
        b.setQrToken(qr);
        b.setClinicId(clinicId);
        b.setServiceId(serviceId);
        b.setAffiliateLinkId(linkId);
        b.setBloggerUserId(bloggerId);
        b.setPatientName(patientName);
        b.setPatientPhone(patientPhone);
        b.setPreferredDate(preferredDate);
        b.setPriceSnapshot(price);
        b.setBloggerCommissionPercentSnapshot(commPct);
        b.setBloggerCommissionAmount(commAmt);
        b.setPlatformFeePercentSnapshot(feePct);
        b.setPlatformFeeAmount(feeAmt);
        b.setStatus(status);
        b.setReceptionNotes(notes);
        b.setCheckedInByUserId(checkedInBy);
        b.setCheckedInAt(checkedInAt);
        b.setSettledWithClinic(settled);
        return bookingRepository.save(b);
    }

    private void saveAudit(Long bookingId, BookingStatus from, BookingStatus to, Long userId, String note) {
        BookingAuditLog logEntry = new BookingAuditLog();
        logEntry.setBookingId(bookingId);
        logEntry.setFromStatus(from);
        logEntry.setToStatus(to);
        logEntry.setChangedByUserId(userId);
        logEntry.setNote(note);
        auditRepository.save(logEntry);
    }

    private void saveLedger(String txType, Long clinicId, Long walletId, Long bookingId, BigDecimal amount, String dir, String desc, Long actorId) {
        LedgerTransaction tx = new LedgerTransaction();
        tx.setTxType(txType);
        tx.setClinicId(clinicId);
        tx.setWalletId(walletId);
        tx.setBookingId(bookingId);
        tx.setAmount(amount);
        tx.setDirection(dir);
        tx.setDescription(desc);
        tx.setCreatedByUserId(actorId);
        ledgerRepository.save(tx);
    }
}
