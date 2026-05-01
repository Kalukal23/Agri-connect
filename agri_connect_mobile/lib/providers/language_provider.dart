import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LanguageProvider extends ChangeNotifier {
  bool _isAmharic = true; // Default to Amharic based on user request

  bool get isAmharic => _isAmharic;

  LanguageProvider() {
    _loadLanguage();
  }

  Future<void> _loadLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    _isAmharic = prefs.getBool('isAmharic') ?? true;
    notifyListeners();
  }

  Future<void> toggleLanguage() async {
    _isAmharic = !_isAmharic;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('isAmharic', _isAmharic);
    notifyListeners();
  }

  // Translation helper
  String translate(String englishKey, String amharicKey) {
    return _isAmharic ? amharicKey : englishKey;
  }
}
