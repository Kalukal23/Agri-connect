import i18n from './config';

/**
 * Format a date according to the current locale
 * @param {Date|string|number} date - The date to format
 * @param {string} format - 'long' or 'short' format
 * @returns {string} Formatted date string
 */
export const formatDate = (date, format = 'long', includeTime = false) => {
  try {
    const d = new Date(date);
    if (i18n.language === 'am') {
      const day = d.getDate();
      const monthIndex = d.getMonth();
      const year = d.getFullYear();
      const weekdayIndex = d.getDay();
      
      const monthKeys = [
        'january', 'february', 'march', 'april', 'may', 'june',
        'july', 'august', 'september', 'october', 'november', 'december'
      ];
      const dayKeys = [
        'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'
      ];
      
      const amharicMonth = i18n.t(`time.months.${monthKeys[monthIndex]}`);
      const amharicDay = i18n.t(`time.days.${dayKeys[weekdayIndex]}`);
      
      if (format === 'weekday') {
        return amharicDay;
      }
      
      let formatted = `${amharicMonth} ${day} ${year}`;
      
      if (includeTime) {
        const hours = d.getHours();
        const minutes = d.getMinutes().toString().padStart(2, '0');
        const period = hours >= 12 ? 'ከሰዓት በኋላ' : 'ጥዋት';
        const displayHours = hours % 12 || 12;
        formatted += ` ${displayHours}:${minutes} ${period}`;
      }
      
      return formatted;
    }
    
    const options = {
      year: format === 'weekday' ? undefined : 'numeric',
      month: format === 'long' ? 'long' : format === 'short' ? 'short' : undefined,
      day: format === 'weekday' ? undefined : 'numeric',
      weekday: format === 'weekday' ? 'short' : undefined
    };
    
    if (includeTime) {
      options.hour = '2-digit';
      options.minute = '2-digit';
    }
    
    return d.toLocaleDateString('en-US', options);
  } catch (error) {
    console.error('Date formatting error:', error);
    return String(date);
  }
};

/**
 * Format relative time (e.g., "2 hours ago")
 * @param {Date|string|number} date - The past date
 * @returns {string} Relative time string
 */
export const formatRelativeTime = (date) => {
  try {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now - past;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    const diffWeeks = Math.floor(diffMs / 604800000);
    const diffMonths = Math.floor(diffMs / 2592000000);
    const diffYears = Math.floor(diffMs / 31536000000);
    
    if (diffMins < 1) return i18n.t('time.justNow');
    if (diffMins < 60) return i18n.t('time.minutesAgo', { count: diffMins });
    if (diffHours < 24) return i18n.t('time.hoursAgo', { count: diffHours });
    if (diffDays < 7) return i18n.t('time.daysAgo', { count: diffDays });
    if (diffWeeks < 4) return i18n.t('time.weeksAgo', { count: diffWeeks });
    if (diffMonths < 12) return i18n.t('time.monthsAgo', { count: diffMonths });
    return i18n.t('time.yearsAgo', { count: diffYears });
  } catch (error) {
    console.error('Relative time formatting error:', error);
    return formatDate(date, 'short');
  }
};

/**
 * Format a number according to the current locale
 * @param {number} number - The number to format
 * @returns {string} Formatted number string
 */
export const formatNumber = (number) => {
  try {
    const locale = i18n.language === 'am' ? 'am-ET' : 'en-US';
    return new Intl.NumberFormat(locale).format(number);
  } catch (error) {
    console.error('Number formatting error:', error);
    return String(number);
  }
};

/**
 * Format currency (Ethiopian Birr)
 * @param {number} amount - The amount to format
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount) => {
  try {
    const locale = i18n.language === 'am' ? 'am-ET' : 'en-US';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'ETB',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  } catch (error) {
    console.error('Currency formatting error:', error);
    return `${amount} ETB`;
  }
};

/**
 * Translate dynamic content with fallback
 * @param {string} key - The translation key (without 'dynamic.' prefix)
 * @param {string} fallback - Fallback value if translation not found
 * @returns {string} Translated string or fallback
 */
export const translateDynamic = (key, fallback) => {
  try {
    const fullKey = `dynamic.${key}`;
    const exists = i18n.exists(fullKey);
    
    if (!exists) {
      if (process.env.NODE_ENV === 'development') {
        console.warn(`Missing dynamic translation: ${fullKey}`);
      }
      return fallback;
    }
    
    return i18n.t(fullKey);
  } catch (error) {
    console.error('Dynamic translation error:', error);
    return fallback;
  }
};
