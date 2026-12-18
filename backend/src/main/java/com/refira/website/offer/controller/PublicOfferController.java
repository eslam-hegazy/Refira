package com.refira.website.offer.controller;

import com.refira.website.common.response.ApiResponse;
import com.refira.website.offer.service.PublicCatalogService;
import com.refira.website.offer.service.PublicCatalogService.*;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/v1/public")
public class PublicOfferController {

    private static final CacheControl PUBLIC_CACHE = CacheControl.maxAge(30, TimeUnit.SECONDS).cachePublic().staleWhileRevalidate(60, TimeUnit.SECONDS);

    private final PublicCatalogService catalog;

    public PublicOfferController(PublicCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/offers")
    public ResponseEntity<ApiResponse<List<PublicOfferView>>> listOffers(
            @RequestParam(required = false) String specialty,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sort) {
        return ResponseEntity.ok().cacheControl(PUBLIC_CACHE).body(ApiResponse.ok(catalog.listOffers(specialty, city, q, sort)));
    }

    @GetMapping("/offers/featured")
    public ResponseEntity<ApiResponse<List<PublicOfferView>>> listFeaturedOffers() {
        return ResponseEntity.ok().cacheControl(PUBLIC_CACHE).body(ApiResponse.ok(catalog.listFeaturedOffers()));
    }

    @GetMapping("/offers/{offerToken}")
    public ResponseEntity<ApiResponse<PublicOfferView>> getOffer(@PathVariable String offerToken) {
        return ResponseEntity.ok().cacheControl(PUBLIC_CACHE).body(ApiResponse.ok(catalog.getOffer(offerToken)));
    }

    @GetMapping("/clinics")
    public ResponseEntity<ApiResponse<List<PublicClinicSummary>>> listClinics(
            @RequestParam(required = false) String specialty,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String q) {
        return ResponseEntity.ok().cacheControl(PUBLIC_CACHE).body(ApiResponse.ok(catalog.listClinics(specialty, city, q)));
    }

    @GetMapping("/clinics/{clinicToken}")
    public ResponseEntity<ApiResponse<PublicClinicView>> getClinic(@PathVariable String clinicToken) {
        return ResponseEntity.ok().cacheControl(PUBLIC_CACHE).body(ApiResponse.ok(catalog.getClinic(clinicToken)));
    }
}
