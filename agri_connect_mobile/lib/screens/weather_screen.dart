import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/weather_provider.dart';
import '../providers/language_provider.dart';
import '../core/theme.dart';

class WeatherScreen extends StatefulWidget {
  const WeatherScreen({Key? key}) : super(key: key);

  @override
  State<WeatherScreen> createState() => _WeatherScreenState();
}

class _WeatherScreenState extends State<WeatherScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      Provider.of<WeatherProvider>(context, listen: false).fetchWeather(9.03, 38.74);
    });
  }

  @override
  Widget build(BuildContext context) {
    final lang = Provider.of<LanguageProvider>(context);

    return Scaffold(
      body: Consumer<WeatherProvider>(
        builder: (context, provider, child) {
          if (provider.isLoading && provider.weatherData == null) {
            return const Center(child: CircularProgressIndicator());
          }

          final weather = provider.weatherData;
          if (weather == null) {
            return Center(child: Text(lang.translate('No weather data available.', 'የአየር ሁኔታ መረጃ የለም።')));
          }

          return RefreshIndicator(
            onRefresh: () => provider.fetchWeather(9.03, 38.74),
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16.0),
              physics: const AlwaysScrollableScrollPhysics(),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    lang.translate('Weather Forecast', 'የአየር ሁኔታ ትንበያ'),
                    style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${lang.translate("Current Weather", "የአሁኑ አየር ሁኔታ")} ${weather.locationName}',
                    style: TextStyle(color: Colors.grey.shade600),
                  ),
                  const SizedBox(height: 16),
                  
                  // Main Weather Card
                  _buildMainWeatherCard(context, weather, lang),
                  const SizedBox(height: 16),
                  
                  // Optimal Conditions Alert
                  _buildOptimalConditionsAlert(lang),
                  const SizedBox(height: 16),
                  
                  // 7-Day Forecast
                  Text(
                    lang.translate('7-Day Forecast', 'የ7 ቀን ትንበያ'),
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 12),
                  _buildForecastList(weather.forecast),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildMainWeatherCard(BuildContext context, WeatherData weather, LanguageProvider lang) {
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.wb_sunny, color: Colors.orange, size: 80),
              const SizedBox(width: 24),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    weather.temperature.toStringAsFixed(2),
                    style: const TextStyle(fontSize: 48, fontWeight: FontWeight.bold),
                  ),
                  const Padding(
                    padding: EdgeInsets.only(top: 8.0),
                    child: Text('°C', style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 24),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceAround,
            children: [
              _buildWeatherDetailItem(lang.translate('HUMIDITY', 'እርጥበት'), '${weather.humidity}%'),
              _buildWeatherDetailItem(lang.translate('WIND SPEED', 'የንፋስ ፍጥነት'), '${weather.windSpeed} m/s'),
              _buildWeatherDetailItem(lang.translate('RAINFALL', 'የዝናብ መጠን'), '${weather.rainfall.toStringAsFixed(2)} mm'),
              _buildWeatherDetailItem(lang.translate('FEELS LIKE', 'እንደሚሰማው'), '${weather.temperature.toStringAsFixed(2)}°C'),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildWeatherDetailItem(String label, String value) {
    return Column(
      children: [
        Text(label, style: TextStyle(color: Colors.grey.shade600, fontSize: 10, fontWeight: FontWeight.bold)),
        const SizedBox(height: 4),
        Text(value, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
      ],
    );
  }

  Widget _buildOptimalConditionsAlert(LanguageProvider lang) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFFE8F5E9), // Light green background
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.green.shade200),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(4),
            decoration: const BoxDecoration(color: Colors.green, shape: BoxShape.circle),
            child: const Icon(Icons.check, color: Colors.white, size: 16),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  lang.translate('Optimal Farming Conditions', 'ምቹ የእርሻ ሁኔታ'),
                  style: const TextStyle(color: Colors.green, fontWeight: FontWeight.bold, fontSize: 16),
                ),
                const SizedBox(height: 4),
                Text(
                  lang.translate(
                    'Great weather for farming activities! Perfect time for planting, weeding, and general field work.',
                    'ለእርሻ ስራ ጥሩ አየር ሁኔታ ነው! ለመትከል፣ ለማረም እና ለተለያዩ የእርሻ ስራዎች ምቹ ጊዜ ነው።'
                  ),
                  style: TextStyle(color: Colors.green.shade800, fontSize: 14),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildForecastList(List<DailyForecast> forecast) {
    return SizedBox(
      height: 140,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        itemCount: forecast.length,
        itemBuilder: (context, index) {
          final day = forecast[index];
          final isToday = index == 0;
          return Container(
            width: 100,
            margin: const EdgeInsets.only(right: 12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: isToday ? Colors.green.shade300 : Colors.grey.shade200, width: isToday ? 2 : 1),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  day.dayName,
                  style: TextStyle(fontWeight: isToday ? FontWeight.bold : FontWeight.normal),
                ),
                const SizedBox(height: 8),
                Icon(
                  day.condition.contains('Rain') ? Icons.grain : Icons.cloud,
                  color: Colors.grey.shade600,
                  size: 32,
                ),
                const SizedBox(height: 8),
                Text(
                  '${day.temp.toInt()}°',
                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18),
                ),
                Text(
                  day.condition,
                  style: TextStyle(color: Colors.grey.shade500, fontSize: 10),
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
