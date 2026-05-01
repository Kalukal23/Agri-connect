import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../core/api_client.dart';
import '../core/constants.dart';
import '../models/user_model.dart';

class AuthProvider extends ChangeNotifier {
  final ApiClient _apiClient = ApiClient();
  User? _currentUser;
  bool _isLoading = false;

  bool get isAuthenticated => _currentUser != null;
  User? get currentUser => _currentUser;
  bool get isLoading => _isLoading;

  AuthProvider() {
    _loadUser();
  }

  Future<void> _loadUser() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(AppConstants.tokenKey);
    final userJsonStr = prefs.getString(AppConstants.userKey);

    if (token != null && userJsonStr != null) {
      try {
        _currentUser = User.fromJson(jsonDecode(userJsonStr));
        notifyListeners();
      } catch (e) {
        // Handle invalid json gracefully
        logout();
      }
    }
  }

  Future<bool> login(String email, String password) async {
    _isLoading = true;
    notifyListeners();

    try {
      final response = await _apiClient.dio.post(
        AppConstants.loginEndpoint,
        data: {
          'email': email,
          'password': password,
        },
      );

      if (response.statusCode == 200) {
        final data = response.data;
        final token = data['token'];
        final userData = data['user'];

        if (token != null && userData != null) {
          final user = User.fromJson(userData);
          
          final prefs = await SharedPreferences.getInstance();
          await prefs.setString(AppConstants.tokenKey, token);
          await prefs.setString(AppConstants.userKey, jsonEncode(user.toJson()));

          _currentUser = user;
          _isLoading = false;
          notifyListeners();
          return true;
        }
      }
    } on DioException catch (e) {
      print('Login error: ${e.response?.data}');
    } catch (e) {
      print('Unknown login error: $e');
    }

    _isLoading = false;
    notifyListeners();
    return false;
  }

  Future<bool> register({
    required String name,
    required String email,
    required String phone,
    required String password,
    required String location,
    required String role,
  }) async {
    _isLoading = true;
    notifyListeners();

    try {
      final response = await _apiClient.dio.post(
        AppConstants.registerEndpoint,
        data: {
          'name': name,
          'email': email,
          'phone': phone,
          'password': password,
          'location': location,
          'role': role,
        },
      );

      if (response.statusCode == 201) {
        _isLoading = false;
        notifyListeners();
        return true;
      }
    } on DioException catch (e) {
      print('Registration error: ${e.response?.data}');
    } catch (e) {
      print('Unknown registration error: $e');
    }

    _isLoading = false;
    notifyListeners();
    return false;
  }

  Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(AppConstants.tokenKey);
    await prefs.remove(AppConstants.userKey);
    
    _currentUser = null;
    notifyListeners();
  }
}
