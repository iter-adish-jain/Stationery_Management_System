package com.stationery.requestservice.dto;

import lombok.Data;

import java.util.List;

@Data
public class RequestDto {

    private Long userId;

    private Long itemId;
    private Integer quantity;

    private List<RequestItemDto> items;
}