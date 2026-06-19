package com.stationery.inventoryservice.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "stationery_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StationeryItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    
    @Enumerated(EnumType.STRING)
    private Category category;

    private String unit;
    private Integer availableQuantity;
    private Integer minimumQuantity;
}