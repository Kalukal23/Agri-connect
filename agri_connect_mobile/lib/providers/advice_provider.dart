import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import '../core/api_client.dart';
import '../core/constants.dart';

class AdviceModel {
  final String title;
  final String content;
  final String category;
  final String authorName;
  final String createdAt;

  AdviceModel({
    required this.title,
    required this.content,
    required this.category,
    required this.authorName,
    required this.createdAt,
  });
}

class AdviceProvider extends ChangeNotifier {
  final ApiClient _apiClient = ApiClient();
  List<AdviceModel> _adviceList = [];
  bool _isLoading = false;
  String? _errorMessage;

  List<AdviceModel> get adviceList => _adviceList;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchAdvice() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final response = await _apiClient.dio.get(AppConstants.adviceEndpoint);

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        _adviceList = data.map((item) => AdviceModel(
          title: item['title'] ?? '',
          content: item['content'] ?? '',
          category: item['category'] ?? 'General',
          authorName: item['author_name'] ?? 'Officer',
          createdAt: item['created_at'] ?? '',
        )).toList();
      }
    } catch (e) {
      _errorMessage = 'Failed to fetch advice';
      print('Advice API Error: $e');

      // Fallback matching the screenshot
      _adviceList = [
        AdviceModel(
          title: 'Water Management During Dry Season',
          content: 'Efficient water use is crucial during dry seasons. Tips: 1) Use drip irrigation...',
          category: 'የውሃ አስተዳደር',
          authorName: 'Extension Officer',
          createdAt: 'ሚያዝያ 30 2026',
        ),
        AdviceModel(
          title: 'Pest Control for Coffee Plants',
          content: 'Coffee berry disease is a major threat. Use integrated pest management: 1) Regul...',
          category: 'የተባይ መቆጣጠሪያ',
          authorName: 'Extension Officer',
          createdAt: 'ሚያዝያ 30 2026',
        ),
        AdviceModel(
          title: 'Best Practices for Teff Cultivation',
          content: 'Teff is a staple crop in Ethiopia. Here are the best practices for growing teff:...',
          category: 'የሰብል አስተዳደር',
          authorName: 'Extension Officer',
          createdAt: 'ሚያዝያ 30 2026',
        ),
      ];
    }

    _isLoading = false;
    notifyListeners();
  }
}
