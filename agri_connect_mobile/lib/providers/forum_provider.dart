import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import '../core/api_client.dart';
import '../core/constants.dart';

class ForumPost {
  final String id;
  final String title;
  final String content;
  final String authorName;
  final int likesCount;
  final int commentsCount;
  final String createdAt;

  ForumPost({
    required this.id,
    required this.title,
    required this.content,
    required this.authorName,
    required this.likesCount,
    required this.commentsCount,
    required this.createdAt,
  });
}

class ForumProvider extends ChangeNotifier {
  final ApiClient _apiClient = ApiClient();
  List<ForumPost> _posts = [];
  bool _isLoading = false;
  String? _errorMessage;

  List<ForumPost> get posts => _posts;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchPosts() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final response = await _apiClient.dio.get(AppConstants.forumEndpoint);

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        _posts = data.map((item) => ForumPost(
          id: item['id']?.toString() ?? '',
          title: item['title'] ?? 'No Title',
          content: item['content'] ?? '',
          authorName: item['author_name'] ?? 'Anonymous',
          likesCount: item['likes_count'] ?? 0,
          commentsCount: item['comments_count'] ?? 0,
          createdAt: item['created_at'] ?? '',
        )).toList();
      }
    } catch (e) {
      _errorMessage = 'Failed to fetch forum posts';
      print('Forum API Error: $e');

      // Fallback data
      _posts = [
        ForumPost(
          id: '1',
          title: 'Best fertilizer for Teff in rainy season?',
          content: 'I am planning to sow Teff next week, but the rains are heavy. What is the recommended fertilizer application method?',
          authorName: 'Alemayehu',
          likesCount: 12,
          commentsCount: 5,
          createdAt: '2 hours ago',
        ),
        ForumPost(
          id: '2',
          title: 'Coffee berry disease outbreak in Jimma',
          content: 'We are noticing early signs of CBD in our farms. Extension officers, please advise on immediate preventive measures.',
          authorName: 'Tadesse',
          likesCount: 34,
          commentsCount: 18,
          createdAt: '5 hours ago',
        ),
      ];
    }

    _isLoading = false;
    notifyListeners();
  }
  Future<bool> createPost(String title, String content) async {
    try {
      final response = await _apiClient.dio.post(
        AppConstants.forumEndpoint,
        data: {
          'title': title,
          'content': content,
        },
      );

      if (response.statusCode == 201) {
        fetchPosts();
        return true;
      }
      return false;
    } catch (e) {
      print('Failed to create forum post: $e');
      return false;
    }
  }
}
