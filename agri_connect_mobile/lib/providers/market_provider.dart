import 'package:flutter/material.dart';
import 'package:dio/dio.dart';
import '../core/api_client.dart';
import '../core/constants.dart';

class MarketPrice {
  final String cropName;
  final double currentPrice;
  final double previousPrice;
  final String unit;
  final String marketName;

  MarketPrice({
    required this.cropName,
    required this.currentPrice,
    required this.previousPrice,
    required this.unit,
    required this.marketName,
  });

  bool get isUp => currentPrice >= previousPrice;
  double get percentageChange {
    if (previousPrice == 0) return 0.0;
    return ((currentPrice - previousPrice) / previousPrice) * 100;
  }
}

class MarketProvider extends ChangeNotifier {
  final ApiClient _apiClient = ApiClient();
  List<MarketPrice> _prices = [];
  bool _isLoading = false;
  String? _errorMessage;

  List<MarketPrice> get prices => _prices;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  Future<void> fetchPrices() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final response = await _apiClient.dio.get(AppConstants.pricesEndpoint);

      if (response.statusCode == 200) {
        final List<dynamic> data = response.data;
        _prices = data.map((item) {
          double parsePrice(dynamic val) {
            if (val == null) return 0.0;
            if (val is double) return val;
            if (val is int) return val.toDouble();
            return double.tryParse(val.toString()) ?? 0.0;
          }

          return MarketPrice(
            cropName: item['crop_name'] ?? 'Unknown',
            currentPrice: parsePrice(item['price']),
            previousPrice: parsePrice(item['previous_price'] ?? item['price']),
            unit: item['unit'] ?? 'kg',
            marketName: item['market_name'] ?? 'Local Market',
          );
        }).toList();
      }
    } catch (e) {
      _errorMessage = 'Failed to fetch market prices';
      print('Market API Error: $e');

      // Fallback data
      _prices = [
        MarketPrice(cropName: 'Teff', currentPrice: 50.0, previousPrice: 48.5, unit: 'kg', marketName: 'Addis Mercato'),
        MarketPrice(cropName: 'Coffee', currentPrice: 120.0, previousPrice: 125.0, unit: 'kg', marketName: 'Jimma Market'),
        MarketPrice(cropName: 'Wheat', currentPrice: 35.0, previousPrice: 35.0, unit: 'kg', marketName: 'Addis Mercato'),
        MarketPrice(cropName: 'Maize', currentPrice: 20.0, previousPrice: 18.0, unit: 'kg', marketName: 'Awassa Market'),
      ];
    }

    _isLoading = false;
    notifyListeners();
  }
}
