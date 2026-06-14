package com.example.assurant_vehicle.controller;

import com.example.assurant_vehicle.dto.ApiResponse;
import com.example.assurant_vehicle.dto.CreatePolicyRequest;
import com.example.assurant_vehicle.dto.PolicyDto;
import com.example.assurant_vehicle.service.PolicyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST controller for main.policies.
 * All operations now read and write real data via PolicyService (JPA + PostgreSQL main schema).
 */
@RestController
@RequestMapping("/api/v1/policies")
@RequiredArgsConstructor
public class PolicyController {

    private final PolicyService policyService;

    // ── GET /api/v1/policies?user_id=1 ────────────────────────────────────────
    @GetMapping
    public ResponseEntity<ApiResponse<List<PolicyDto>>> listPolicies(
            @RequestParam(required = false) Integer userId) {

        List<PolicyDto> policies = userId != null
                ? policyService.listByUserId(userId)
                : policyService.listAll();

        return ResponseEntity.ok(ApiResponse.ok(policies));
    }

    // ── GET /api/v1/policies/{id} ─────────────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PolicyDto>> getPolicy(@PathVariable Long id) {
        return policyService.findById(id)
                .map(dto -> ResponseEntity.ok(ApiResponse.ok(dto)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ── POST /api/v1/policies — real checkout persistence ─────────────────────
    @PostMapping
    public ResponseEntity<?> createPolicy(@RequestBody CreatePolicyRequest request) {
        try {
            PolicyDto created = policyService.createPolicy(request);
            return ResponseEntity.status(201).body(ApiResponse.ok(created));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}

