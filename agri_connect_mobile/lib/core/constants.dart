class AppConstants {
  static const String appName = 'AgriConnect';
  
  // Base URL provided by the user
  static const String baseUrl = 'https://agriconnect-backend-chvf.onrender.com/api';

  // Endpoints
  static const String loginEndpoint = '/auth/login';
  static const String registerEndpoint = '/auth/register';
  static const String weatherEndpoint = '/weather';
  static const String weatherAlertsEndpoint = '/weather-alerts';
  static const String pricesEndpoint = '/prices';
  static const String forumEndpoint = '/forum/posts';
  static const String adviceEndpoint = '/farmers/advice';
  static const String questionsEndpoint = '/farmers/questions';
  
  // Storage Keys
  static const String tokenKey = 'jwt_token';
  static const String userKey = 'user_data';
}
