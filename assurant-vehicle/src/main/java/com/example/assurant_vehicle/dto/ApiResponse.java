package com.example.assurant_vehicle.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Generic API response wrapper used by all controllers.
 * Shape: { "data": T }
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ApiResponse<T> {
    private T data;

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(data);
    }
}
