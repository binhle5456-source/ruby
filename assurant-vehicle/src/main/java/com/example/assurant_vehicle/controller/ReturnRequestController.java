package com.example.assurant_vehicle.controller;

import com.example.assurant_vehicle.dto.ApiResponse;
import com.example.assurant_vehicle.dto.QueueStatsDto;
import com.example.assurant_vehicle.dto.ReturnRequestDto;
import com.example.assurant_vehicle.entity.ReturnRequest;
import com.example.assurant_vehicle.service.ReturnRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST controller for main.return_requests.
 * GET operations (including /stats) read real data via ReturnRequestService.
 * POST and PATCH are mocked — real logic will be implemented later.
 */
@RestController
@RequestMapping("/api/v1/return_requests")
@RequiredArgsConstructor
public class ReturnRequestController {

    private final ReturnRequestService returnRequestService;

    // ── GET /api/v1/return_requests/stats  (declared BEFORE /{id}) ────────────
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<QueueStatsDto>> getStats() {
        return ResponseEntity.ok(ApiResponse.ok(returnRequestService.getStats()));
    }

    // ── GET /api/v1/return_requests?status=PENDING ────────────────────────────
    @GetMapping
    public ResponseEntity<ApiResponse<List<ReturnRequestDto>>> listRequests(
            @RequestParam(required = false) String status) {

        List<ReturnRequestDto> list;
        if (status != null) {
            try {
                ReturnRequest.ReturnStatus enumStatus = ReturnRequest.ReturnStatus.valueOf(status.toUpperCase());
                list = returnRequestService.listByStatus(enumStatus);
            } catch (IllegalArgumentException e) {
                // Unknown status value — return empty list
                list = List.of();
            }
        } else {
            list = returnRequestService.listAll();
        }

        return ResponseEntity.ok(ApiResponse.ok(list));
    }

    // ── GET /api/v1/return_requests/{id} ──────────────────────────────────────
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ReturnRequestDto>> getRequest(@PathVariable Long id) {
        return returnRequestService.findById(id)
                .map(dto -> ResponseEntity.ok(ApiResponse.ok(dto)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ── POST /api/v1/return_requests — mock ───────────────────────────────────
    @PostMapping
    public ResponseEntity<Map<String, Object>> createRequest(@RequestBody Map<String, Object> body) {
        return ResponseEntity.status(201).body(Map.of(
                "message", "Return request submitted (mock — real validation pending)",
                "data", Map.of("request_id", System.currentTimeMillis(), "status", "PENDING")
        ));
    }

    // ── PATCH /api/v1/return_requests/{id}/decision — mock ────────────────────
    @PatchMapping("/{id}/decision")
    public ResponseEntity<Map<String, Object>> recordDecision(@PathVariable Long id,
                                                               @RequestBody Map<String, Object> body) {
        return ResponseEntity.ok(Map.of(
                "message", "Decision recorded (mock — real update pending)",
                "data", Map.of("request_id", id, "status", body.getOrDefault("status", "APPROVED"))
        ));
    }
}
