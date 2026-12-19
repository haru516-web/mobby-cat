const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('html'); // オリジナルモビー作成のページ（assets/maker/）を、素材として同梱する

module.exports = config;
