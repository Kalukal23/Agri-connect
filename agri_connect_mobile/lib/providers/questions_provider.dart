import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import '../core/api_client.dart';
import '../core/constants.dart';

class QuestionModel {
  final String id;
  final String question;
  final String category;
  final int answerCount;
  final String createdAt;

  QuestionModel({
    required this.id,
    required this.question,
    required this.category,
    required this.answerCount,
    required this.createdAt,
  });
}

class QuestionsProvider extends ChangeNotifier {
  final ApiClient _apiClient = ApiClient();
  List<QuestionModel> _questions = [];
  bool _isLoading = false;
  String? _errorMessage;

  List<QuestionModel> get questions => _questions;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchQuestions() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final response = await _apiClient.dio.get(AppConstants.questionsEndpoint);

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        _questions = data.map((item) => QuestionModel(
          id: item['id']?.toString() ?? '',
          question: item['question'] ?? '',
          category: item['category'] ?? 'General',
          answerCount: item['answer_count'] ?? 0,
          createdAt: item['created_at'] ?? '',
        )).toList();
      }
    } catch (e) {
      _errorMessage = 'Failed to fetch questions';
      print('Questions API Error: $e');

      // Fallback
      _questions = [
        QuestionModel(
          id: '1',
          question: 'የጤፍ ዘር መቼ ብዘራ ጥሩ ነው?',
          category: 'ጥያቄ',
          answerCount: 2,
          createdAt: 'ሚያዝያ 28 2026',
        )
      ];
    }

    _isLoading = false;
    notifyListeners();
  }

  Future<bool> askQuestion(String question) async {
    try {
      _errorMessage = null;
      notifyListeners();

      final response = await _apiClient.dio.post(
        AppConstants.questionsEndpoint,
        data: {
          'question': question,
          'category': 'General',
        },
      );

      if (response.statusCode == 201) {
        await fetchQuestions();
        return true;
      }
      return false;
    } catch (e) {
      if (e is DioException) {
        _errorMessage = e.response?.data?['error'] ?? e.message;
        print('Post Question Error: $_errorMessage');
      }
      notifyListeners();
      return false;
    }
  }
}
