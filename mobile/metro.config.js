const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// Distance, opening-hour and roadside rules are shared with the website.
config.watchFolders = [path.resolve(__dirname, '../src/lib')];

module.exports = config;
