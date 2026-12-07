package com.refira.dashboard.booking.repository;

import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.entity.BookingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    Page<Booking> findByClinicIdOrderByCreatedAtDesc(Long clinicId, Pageable pageable);
    Page<Booking> findByClinicIdAndStatusOrderByCreatedAtDesc(Long clinicId, BookingStatus status, Pageable pageable);
    Page<Booking> findByStatusOrderByCreatedAtDesc(BookingStatus status, Pageable pageable);
    Page<Booking> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Optional<Booking> findByIdAndClinicId(Long id, Long clinicId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.bookingCode = :bookingCode AND b.clinicId = :clinicId")
    Optional<Booking> findByBookingCodeAndClinicIdForUpdate(String bookingCode, Long clinicId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.qrToken = :qrToken AND b.clinicId = :clinicId")
    Optional<Booking> findByQrTokenAndClinicIdForUpdate(String qrToken, Long clinicId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.id = :id")
    Optional<Booking> findByIdForUpdate(Long id);

    List<Booking> findByAffiliateLinkIdOrderByCreatedAtDesc(Long affiliateLinkId);
    List<Booking> findByBloggerUserIdOrderByCreatedAtDesc(Long bloggerUserId);

    List<Booking> findByClinicIdAndStatusInAndCreatedAtAfter(Long clinicId, Collection<BookingStatus> statuses, Instant after);
    List<Booking> findByBloggerUserIdAndCreatedAtAfter(Long bloggerUserId, Instant after);

    @Query("""
            SELECT b FROM Booking b
            WHERE b.clinicId = :clinicId
              AND b.settledWithClinic = false
              AND b.status IN ('COMPLETED', 'FORCE_COMPLETED')
            ORDER BY b.checkedInAt ASC
            """)
    List<Booking> findUnsettledCompletedByClinicId(Long clinicId);

    long countByClinicId(Long clinicId);
    long countByClinicIdAndStatusIn(Long clinicId, Collection<BookingStatus> statuses);
    long countByAffiliateLinkId(Long affiliateLinkId);
    long countByAffiliateLinkIdAndStatusIn(Long affiliateLinkId, Collection<BookingStatus> statuses);
}
