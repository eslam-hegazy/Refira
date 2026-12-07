package com.refira.website.offer.controller;

import com.refira.website.common.response.ApiResponse;
import com.refira.website.offer.service.PublicCatalogService;
import com.refira.website.offer.service.PublicCatalogService.*;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/public")
public class PublicOfferController {

    private final PublicCatalogService catalog;

    public PublicOfferController(PublicCatalogService catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/offers")
    public ApiResponse<List<PublicOfferView>> listOffers(
            @RequestParam(required = false) String specialty,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String sort) {
        return ApiResponse.ok(catalog.listOffers(specialty, city, q, sort));
    }

    @GetMapping("/offers/{offerToken}")
    public ApiResponse<PublicOfferView> getOffer(@PathVariable String offerToken) {
        return ApiResponse.ok(catalog.getOffer(offerToken));
    }

    @GetMapping("/clinics/{clinicToken}")
    public ApiResponse<PublicClinicView> getClinic(@PathVariable String clinicToken) {
        return ApiResponse.ok(catalog.getClinic(clinicToken));
    }
}
