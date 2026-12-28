// Wraps app.json. Store/preview builds must know where the API lives, over https;
// otherwise the app would ship pointing at localhost.
const RELEASE_PROFILES = ['production', 'preview'];

module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE || '';
  const url = process.env.EXPO_PUBLIC_API_URL || '';
  if (RELEASE_PROFILES.includes(profile) && !/^https:\/\/[^/\s]+/.test(url)) {
    throw new Error(
      `EXPO_PUBLIC_API_URL must be set to the https address of the API for the "${profile}" build ` +
        '(for example https://api.yourdomain.com). Add it with: eas env:create'
    );
  }
  return config;
};
