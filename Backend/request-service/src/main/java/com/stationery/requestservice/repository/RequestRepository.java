package com.stationery.requestservice.repository;

import com.stationery.requestservice.entity.StationeryRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RequestRepository extends JpaRepository<StationeryRequest, Long> {

    List<StationeryRequest> findByUserId(Long userId);
}