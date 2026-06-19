package com.stationery.requestservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "inventory-service")
public interface InventoryClient {

    @PutMapping("/api/inventory/deduct/{itemId}/{quantity}")
    void deductQuantity(@PathVariable Long itemId, @PathVariable Integer quantity);
}