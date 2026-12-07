package com.refira.landing.common.exception;

import org.springframework.http.HttpStatus;

import java.util.Map;

/**
 * Domain error carrying an HTTP status and optional field errors.
 */
public class BusinessException extends RuntimeException {

    private final HttpStatus status;
    private final Map<String, String> fieldErrors;

    public BusinessException(HttpStatus status, String message) {
        this(status, message, null);
    }

    public BusinessException(HttpStatus status, String message, Map<String, String> fieldErrors) {
        super(message);
        this.status = status;
        this.fieldErrors = fieldErrors;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public Map<String, String> getFieldErrors() {
        return fieldErrors;
    }
}
