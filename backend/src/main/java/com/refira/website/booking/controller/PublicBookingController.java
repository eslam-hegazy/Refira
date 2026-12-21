package com.refira.website.booking.controller;

import com.refira.website.booking.service.PublicBookingService;
import com.refira.website.booking.service.PublicBookingService.*;
import com.refira.website.common.response.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/bookings")
public class PublicBookingController {

    private final PublicBookingService bookingService;

    public PublicBookingController(PublicBookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PublicBookingConfirmation>> create(@Valid @RequestBody CreatePublicBookingRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Booking confirmed", bookingService.createBooking(req)));
    }

    @GetMapping("/by-phone")
    public ApiResponse<java.util.List<PatientBookingHistoryItem>> listByPhone(@RequestParam String phone) {
        return ApiResponse.ok(bookingService.listByPatientPhone(phone));
    }
}
