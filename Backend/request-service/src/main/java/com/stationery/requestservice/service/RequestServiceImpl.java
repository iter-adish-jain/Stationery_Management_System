package com.stationery.requestservice.service;

import com.stationery.requestservice.client.InventoryClient;
import com.stationery.requestservice.dto.RequestDto;
import com.stationery.requestservice.entity.RequestItem;
import com.stationery.requestservice.entity.RequestStatus;
import com.stationery.requestservice.entity.StationeryRequest;
import com.stationery.requestservice.repository.RequestItemRepository;
import com.stationery.requestservice.repository.RequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RequestServiceImpl implements RequestService {

    private final RequestRepository repository;
    private final RequestItemRepository itemRepository;
    private final InventoryClient inventoryClient;

    @Override
    @Transactional
    public StationeryRequest createRequest(RequestDto dto) {
        StationeryRequest parent = StationeryRequest.builder()
                .userId(dto.getUserId())
                .status(RequestStatus.PENDING)
                .createdAt(LocalDateTime.now())
                .items(new ArrayList<>())
                .build();

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            List<RequestItem> requestItems = dto.getItems().stream()
                    .map(itemDto -> RequestItem.builder()
                            .itemId(itemDto.getItemId())
                            .quantity(itemDto.getQuantity())
                            .status(RequestStatus.PENDING)
                            .request(parent)
                            .build())
                    .toList();
            parent.getItems().addAll(requestItems);
        } else if (dto.getItemId() != null && dto.getQuantity() != null) {
            // Legacy single-item support
            RequestItem requestItem = RequestItem.builder()
                    .itemId(dto.getItemId())
                    .quantity(dto.getQuantity())
                    .status(RequestStatus.PENDING)
                    .request(parent)
                    .build();
            parent.getItems().add(requestItem);
        }

        return repository.save(parent);
    }

    @Override
    public List<StationeryRequest> getAllRequests() {
        return repository.findAll();
    }

    @Override
    @Transactional
    public StationeryRequest approveRequest(Long id) {
        StationeryRequest request = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        if (request.getItems() != null) {
            for (RequestItem item : request.getItems()) {
                if (item.getStatus() == RequestStatus.PENDING) {
                    inventoryClient.deductQuantity(item.getItemId(), item.getQuantity());
                    item.setStatus(RequestStatus.APPROVED);
                }
            }
        }
        request.setStatus(RequestStatus.APPROVED);
        return repository.save(request);
    }

    @Override
    @Transactional
    public StationeryRequest rejectRequest(Long id) {
        StationeryRequest request = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Request not found"));

        if (request.getItems() != null) {
            for (RequestItem item : request.getItems()) {
                if (item.getStatus() == RequestStatus.PENDING) {
                    item.setStatus(RequestStatus.REJECTED);
                }
            }
        }
        request.setStatus(RequestStatus.REJECTED);
        return repository.save(request);
    }

    @Override
    public List<StationeryRequest> getMyRequests(Long userId) {
        return repository.findByUserId(userId);
    }

    @Override
    @Transactional
    public RequestItem approveRequestItem(Long requestItemId) {
        RequestItem item = itemRepository.findById(requestItemId)
                .orElseThrow(() -> new RuntimeException("Request item not found"));

        if (item.getStatus() == RequestStatus.PENDING) {
            inventoryClient.deductQuantity(item.getItemId(), item.getQuantity());
            item.setStatus(RequestStatus.APPROVED);
            item = itemRepository.save(item);

            // Update parent request status if necessary
            updateParentStatus(item.getRequest());
        }

        return item;
    }

    @Override
    @Transactional
    public RequestItem rejectRequestItem(Long requestItemId) {
        RequestItem item = itemRepository.findById(requestItemId)
                .orElseThrow(() -> new RuntimeException("Request item not found"));

        if (item.getStatus() == RequestStatus.PENDING) {
            item.setStatus(RequestStatus.REJECTED);
            item = itemRepository.save(item);

            // Update parent request status if necessary
            updateParentStatus(item.getRequest());
        }

        return item;
    }

    private void updateParentStatus(StationeryRequest request) {
        if (request == null || request.getItems() == null || request.getItems().isEmpty()) {
            return;
        }

        boolean anyPending = false;
        boolean anyApproved = false;
        boolean allRejected = true;

        for (RequestItem item : request.getItems()) {
            if (item.getStatus() == RequestStatus.PENDING) {
                anyPending = true;
            }
            if (item.getStatus() == RequestStatus.APPROVED) {
                anyApproved = true;
            }
            if (item.getStatus() != RequestStatus.REJECTED) {
                allRejected = false;
            }
        }

        if (anyPending) {
            request.setStatus(RequestStatus.PENDING);
        } else if (allRejected) {
            request.setStatus(RequestStatus.REJECTED);
        } else if (anyApproved) {
            request.setStatus(RequestStatus.APPROVED);
        }

        repository.save(request);
    }
}