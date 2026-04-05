/**
 * Returns the proper image URL, handling both full external URLs (like Cloudinary) 
 * and local legacy/fallback paths.
 * 
 * @param {string} photoPath - The stored path or URL of the image.
 * @param {string} fallbackFolder - The folder to default to if it's a local fallback (e.g., 'profiles', 'media').
 */
export const getImageUrl = (photoPath, fallbackFolder = 'profiles') => {
  if (!photoPath) return null;
  // If the path is a full URL (like from Cloudinary), just return it
  if (photoPath.startsWith('http://') || photoPath.startsWith('https://')) {
    return photoPath;
  }
  // Otherwise, it was probably a legacy local upload, append local backend path
  return `/api/uploads/${fallbackFolder}/${photoPath}`;
};
