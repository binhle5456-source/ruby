package com.example.assurant_vehicle.controller;

import com.example.assurant_vehicle.dto.ApiResponse;
import com.example.assurant_vehicle.dto.CreateReturnRequestRequest;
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
 * All operations now read and write real data via ReturnRequestService.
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

    // ── POST /api/v1/return_requests — real persistence ───────────────────────
    @PostMapping
    public ResponseEntity<?> createRequest(@RequestBody CreateReturnRequestRequest request) {
        try {
            ReturnRequestDto created = returnRequestService.createReturnRequest(request);
            return ResponseEntity.status(201).body(ApiResponse.ok(created));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ── PATCH /api/v1/return_requests/{id}/decision — real decision recording ──
    @PatchMapping("/{id}/decision")
    public ResponseEntity<?> recordDecision(@PathVariable Long id,
                                            @RequestBody Map<String, Object> body) {
        try {
            String status = (String) body.getOrDefault("status", "APPROVED");
            String adminNotes = (String) body.get("admin_notes");
            ReturnRequestDto updated = returnRequestService.recordDecision(id, status, adminNotes);
            return ResponseEntity.ok(ApiResponse.ok(updated));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
