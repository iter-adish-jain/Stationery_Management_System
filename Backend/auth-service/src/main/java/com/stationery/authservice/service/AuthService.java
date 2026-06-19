package com.stationery.authservice.service;

import com.stationery.authservice.dto.AuthResponse;
import com.stationery.authservice.dto.LoginRequest;
import com.stationery.authservice.dto.RegisterRequest;

public interface AuthService {
    String register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
}