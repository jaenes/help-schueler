// Metro-Konfiguration: MSAL nutzt "exports"-Felder in package.json.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
config.resolver.unstable_enablePackageExports = true;

// @azure/msal-common/browser zeigt per Ordner-package.json auf eine Datei, die es nicht gibt.
// Darum direkt auf den Browser-Build umleiten.
const standard = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@azure/msal-common/browser') {
    return {
      type: 'sourceFile',
      filePath: path.join(__dirname, 'node_modules/@azure/msal-common/dist-browser/index-browser.mjs'),
    };
  }
  return (standard ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
