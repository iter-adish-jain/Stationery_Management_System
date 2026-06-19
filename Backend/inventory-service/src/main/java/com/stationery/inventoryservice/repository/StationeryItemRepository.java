package com.stationery.inventoryservice.repository;

import com.stationery.inventoryservice.entity.StationeryItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StationeryItemRepository extends JpaRepository<StationeryItem, Long> {
}