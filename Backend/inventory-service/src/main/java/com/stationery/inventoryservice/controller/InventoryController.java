package com.stationery.inventoryservice.controller;

import com.stationery.inventoryservice.dto.StationeryItemRequest;
import com.stationery.inventoryservice.entity.StationeryItem;
import com.stationery.inventoryservice.service.InventoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    @PostMapping
    public StationeryItem addItem(
            @RequestHeader("X-User-Role") String role,
            @Valid @RequestBody StationeryItemRequest request) {

        if (!role.equals("ADMIN")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only ADMIN can add items");
        }

        return inventoryService.addItem(request);
    }

    @GetMapping
    public Page<StationeryItem> getAllItems(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String direction) {

        return inventoryService.getAllItemsPaginated(page, size, sortBy, direction);
    }

    @PutMapping("/{id}")
    public StationeryItem updateItem(
            @RequestHeader("X-User-Role") String role,
            @PathVariable Long id,
            @Valid @RequestBody StationeryItemRequest request) {

        if (!role.equals("ADMIN")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only ADMIN can update items");
        }

        return inventoryService.updateItem(id, request);
    }

    @DeleteMapping("/{id}")
    public String deleteItem(
            @RequestHeader("X-User-Role") String role,
            @PathVariable Long id) {

        if (!role.equals("ADMIN")) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only ADMIN can delete items");
        }

        inventoryService.deleteItem(id);
        return "Item deleted successfully";
    }

    @PutMapping("/deduct/{itemId}/{quantity}")
    public String deductQuantity(@PathVariable Long itemId, @PathVariable Integer quantity) {
        inventoryService.deductQuantity(itemId, quantity);
        return "Quantity deducted successfully";
    }
}