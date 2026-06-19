package com.stationery.inventoryservice.service;

import com.stationery.inventoryservice.dto.StationeryItemRequest;
import com.stationery.inventoryservice.entity.StationeryItem;
import org.springframework.data.domain.Page;

import java.util.List;

public interface InventoryService {

    StationeryItem addItem(StationeryItemRequest request);

    List<StationeryItem> getAllItems();

    Page<StationeryItem> getAllItemsPaginated(int page, int size, String sortBy, String direction);

    StationeryItem updateItem(Long id, StationeryItemRequest request);

    void deleteItem(Long id);

    void deductQuantity(Long itemId, Integer quantity);
}