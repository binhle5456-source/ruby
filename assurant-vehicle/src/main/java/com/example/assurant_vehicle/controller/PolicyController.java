package com.example.assurant_vehicle.controller;

import com.example.assurant_vehicle.dto.ApiResponse;
import com.example.assurant_vehicle.dto.PolicyDto;
import com.example.assurant_vehicle.service.PolicyService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST controller for main.policies.
 * GET operations read real data via PolicyService (JPA + PostgreSQL main schema).
 * POST is mocked — real checkout logic will be implemented later.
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

    // ── POST /api/v1/policies — mock ──────────────────────────────────────────
    @PostMapping
    public ResponseEntity<Map<String, Object>> createPolicy(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(201).body(Map.of(
                "message", "Policy created (mock — real checkout logic pending)",
                "data", Map.of(
                        "policy_id", "POL-" + System.currentTimeMillis(),
                        "status", "ACTIVE"
                )
        ));
    }
}
