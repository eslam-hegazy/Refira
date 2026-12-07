package com.refira.dashboard.staff.service;

import com.refira.dashboard.auth.repository.RefreshTokenRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.staff.entity.ClinicStaff;
import com.refira.dashboard.staff.repository.ClinicStaffRepository;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class StaffService {

    public record CreateReceptionistRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @Size(max = 20) String whatsappPhone
    ) {}

    public record StaffMemberResponse(
            Long staffId,
            Long userId,
            String fullName,
            String email,
            String whatsappPhone,
            boolean active,
            Instant createdAt
    ) {}

    private final ClinicStaffRepository staffRepository;
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;

    public StaffService(ClinicStaffRepository staffRepository,
                        UserRepository userRepository,
                        RefreshTokenRepository refreshTokenRepository,
                        PasswordEncoder passwordEncoder) {
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<StaffMemberResponse> listMyStaff(AuthenticatedUser doctor) {
        Long clinicId = doctor.requireClinicId();
        return staffRepository.findByClinicId(clinicId).stream()
                .map(cs -> {
                    User u = userRepository.findById(cs.getUserId()).orElseThrow();
                    return new StaffMemberResponse(
                            cs.getId(), u.getId(), u.getFullName(), u.getEmail(),
                            u.getWhatsappPhone(), cs.isActive() && u.getStatus() == UserStatus.ACTIVE, cs.getCreatedAt()
                    );
                })
                .toList();
    }

    @Transactional
    public StaffMemberResponse createReceptionist(AuthenticatedUser doctor, CreateReceptionistRequest req) {
        Long clinicId = doctor.requireClinicId();
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException(HttpStatus.CONFLICT, "Email is already registered");
        }

        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setFullName(req.fullName().trim());
        u.setWhatsappPhone(req.whatsappPhone());
        u.setRole(Role.RECEPTIONIST);
        u.setStatus(UserStatus.ACTIVE);
        u.setMustChangePassword(true);
        u = userRepository.save(u);

        ClinicStaff cs = new ClinicStaff();
        cs.setClinicId(clinicId);
        cs.setUserId(u.getId());
        cs.setActive(true);
        cs = staffRepository.save(cs);

        return new StaffMemberResponse(
                cs.getId(), u.getId(), u.getFullName(), u.getEmail(),
                u.getWhatsappPhone(), true, cs.getCreatedAt()
        );
    }

    @Transactional
    public StaffMemberResponse setActive(AuthenticatedUser doctor, Long staffUserId, boolean active) {
        Long clinicId = doctor.requireClinicId();
        ClinicStaff cs = staffRepository.findByUserIdAndClinicId(staffUserId, clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Staff member not found in your clinic"));
        User u = userRepository.findById(staffUserId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "User not found"));

        cs.setActive(active);
        staffRepository.save(cs);

        u.setStatus(active ? UserStatus.ACTIVE : UserStatus.INACTIVE);
        userRepository.save(u);

        // Instant session revocation when receptionist is deactivated
        if (!active) {
            refreshTokenRepository.revokeAllByUserId(u.getId());
        }

        return new StaffMemberResponse(
                cs.getId(), u.getId(), u.getFullName(), u.getEmail(),
                u.getWhatsappPhone(), active, cs.getCreatedAt()
        );
    }
}
