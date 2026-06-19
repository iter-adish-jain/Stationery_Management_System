package com.stationery.requestservice.controller;

import com.stationery.requestservice.dto.RequestDto;
import com.stationery.requestservice.entity.RequestItem;
import com.stationery.requestservice.entity.StationeryRequest;
import com.stationery.requestservice.service.RequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/request")
@RequiredArgsConstructor
public class RequestController {

    private final RequestService requestService;

    @PostMapping
    public StationeryRequest createRequest(
            @RequestHeader("X-User-Role") String role,
            @RequestBody RequestDto dto) {

        if (!role.equals("STUDENT")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only STUDENT can create requests");
        }

        return requestService.createRequest(dto);
    }

    @GetMapping
    public List<StationeryRequest> getAllRequests(
            @RequestHeader("X-User-Role") String role) {

        if (!role.equals("ADMIN")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only ADMIN can view all requests");
        }

        return requestService.getAllRequests();
    }

    @PutMapping("/approve/{id}")
    public StationeryRequest approve(
            @RequestHeader("X-User-Role") String role,
            @PathVariable Long id) {

        if (!role.equals("ADMIN")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only ADMIN can approve requests");
        }

        return requestService.approveRequest(id);
    }

    @PutMapping("/reject/{id}")
    public StationeryRequest reject(
            @RequestHeader("X-User-Role") String role,
            @PathVariable Long id) {

        if (!role.equals("ADMIN")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only ADMIN can reject requests");
        }

        return requestService.rejectRequest(id);
    }

    @GetMapping("/my")
    public List<StationeryRequest> getMyRequests(
            @RequestHeader("X-User-Role") String role,
            @RequestHeader("X-User-Id") Long userId) {

        if (!role.equals("STUDENT")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only STUDENT can view own requests");
        }

        return requestService.getMyRequests(userId);
    }

    @PutMapping("/items/approve/{id}")
    public RequestItem approveItem(
            @RequestHeader("X-User-Role") String role,
            @PathVariable Long id) {

        if (!role.equals("ADMIN")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only ADMIN can approve request items");
        }

        return requestService.approveRequestItem(id);
    }

    @PutMapping("/items/reject/{id}")
    public RequestItem rejectItem(
            @RequestHeader("X-User-Role") String role,
            @PathVariable Long id) {

        if (!role.equals("ADMIN")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only ADMIN can reject request items");
        }

        return requestService.rejectRequestItem(id);
    }
}