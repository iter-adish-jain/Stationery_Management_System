package com.stationery.requestservice.service;

import com.stationery.requestservice.dto.RequestDto;
import com.stationery.requestservice.entity.StationeryRequest;
import com.stationery.requestservice.entity.RequestItem;

import java.util.List;

public interface RequestService {

    StationeryRequest createRequest(RequestDto dto);

    List<StationeryRequest> getAllRequests();

    StationeryRequest approveRequest(Long id);

    StationeryRequest rejectRequest(Long id);

    List<StationeryRequest> getMyRequests(Long userId);

    RequestItem approveRequestItem(Long itemId);

    RequestItem rejectRequestItem(Long itemId);
}