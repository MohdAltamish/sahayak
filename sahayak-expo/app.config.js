// Extends app.json. Plain http:// (a laptop on the same Wi-Fi) is allowed in
// development and preview builds so the APK can reach `node server.mjs` on the LAN.
// Production builds keep Android's default and require an https:// server.
module.exports = ({ config }) => {
  const profile = process.env.EAS_BUILD_PROFILE || process.env.APP_VARIANT || 'development';
  const allowCleartext = profile !== 'production';
  return {
    ...config,
    plugins: [
      ...(config.plugins || []),
      ['expo-build-properties', { android: { usesCleartextTraffic: allowCleartext } }],
    ],
  };
};
