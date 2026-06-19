package com.stationery.inventoryservice.service;

import com.stationery.inventoryservice.dto.StationeryItemRequest;
import com.stationery.inventoryservice.entity.StationeryItem;
import com.stationery.inventoryservice.repository.StationeryItemRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class InventoryServiceImpl implements InventoryService {

    private final StationeryItemRepository repository;

    @Override
    public StationeryItem addItem(StationeryItemRequest request) {
        StationeryItem item = StationeryItem.builder()
                .name(request.getName())
                .category(request.getCategory())
                .unit(request.getUnit())
                .availableQuantity(request.getAvailableQuantity())
                .minimumQuantity(request.getMinimumQuantity())
                .build();

        StationeryItem savedItem = repository.save(item);

        log.info("AUDIT: Inventory item added. itemId={}, name={}, quantity={}",
                savedItem.getId(), savedItem.getName(), savedItem.getAvailableQuantity());

        return savedItem;
    }

    @Override
    public List<StationeryItem> getAllItems() {
        return repository.findAll();
    }

    @Override
    public Page<StationeryItem> getAllItemsPaginated(
            int page,
            int size,
            String sortBy,
            String direction) {

        Sort sort = direction.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();

        return repository.findAll(PageRequest.of(page, size, sort));
    }

    @Override
    public StationeryItem updateItem(Long id, StationeryItemRequest request) {
        StationeryItem item = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Item not found"));

        Integer oldQuantity = item.getAvailableQuantity();

        item.setName(request.getName());
        item.setCategory(request.getCategory());
        item.setUnit(request.getUnit());
        item.setAvailableQuantity(request.getAvailableQuantity());
        item.setMinimumQuantity(request.getMinimumQuantity());

        StationeryItem updatedItem = repository.save(item);

        log.info("AUDIT: Inventory item updated. itemId={}, oldQuantity={}, newQuantity={}",
                updatedItem.getId(), oldQuantity, updatedItem.getAvailableQuantity());

        return updatedItem;
    }

    @Override
    public void deleteItem(Long id) {
        StationeryItem item = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Item not found"));

        repository.deleteById(id);

        log.info("AUDIT: Inventory item deleted. itemId={}, name={}",
                item.getId(), item.getName());
    }

    @Override
    public void deductQuantity(Long itemId, Integer quantity) {
        StationeryItem item = repository.findById(itemId)
                .orElseThrow(() -> new RuntimeException("Item not found"));

        if (item.getAvailableQuantity() < quantity) {
            log.warn("AUDIT: Inventory deduction failed due to insufficient stock. itemId={}, requested={}, available={}",
                    itemId, quantity, item.getAvailableQuantity());

            throw new RuntimeException("Insufficient stock");
        }

        Integer oldQuantity = item.getAvailableQuantity();

        item.setAvailableQuantity(item.getAvailableQuantity() - quantity);
        StationeryItem updatedItem = repository.save(item);

        log.info("AUDIT: Inventory quantity deducted. itemId={}, deducted={}, oldQuantity={}, newQuantity={}",
                itemId, quantity, oldQuantity, updatedItem.getAvailableQuantity());
    }
}