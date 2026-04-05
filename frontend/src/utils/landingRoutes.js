/**
 * Role-aware targets for landing / footer feature links (all paths must exist in App.jsx).
 */
export function dashboardPathForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'extension_officer') return '/extension';
  return '/dashboard';
}

export function landingFeaturePath(feature, role, isAuthenticated) {
  if (!isAuthenticated) return '/register';

  if (role === 'admin') {
    switch (feature) {
      case 'marketPrices':
      case 'priceTrends':
        return '/prices';
      case 'weather':
        return '/weather';
      case 'advice':
        return '/advice';
      case 'forum':
        return '/forum';
      case 'sms':
        return '/admin';
      default:
        return '/register';
    }
  }

  if (role === 'extension_officer') {
    switch (feature) {
      case 'marketPrices':
      case 'priceTrends':
        return '/extension/crops-prices';
      case 'weather':
        return '/extension/weather-alerts';
      case 'sms':
        return '/extension/sms';
      case 'advice':
        return '/extension/advice';
      case 'forum':
        return '/forum';
      default:
        return '/register';
    }
  }

  // farmer (and any other role treated as farmer app)
  switch (feature) {
    case 'marketPrices':
    case 'priceTrends':
      return '/prices';
    case 'weather':
      return '/weather';
    case 'advice':
      return '/advice';
    case 'forum':
      return '/forum';
    case 'sms':
      return '/dashboard';
    default:
      return '/register';
  }
}
