const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// IPA models, Python environments, corpora and exports are not app source.
// Keep Metro from crawling/watching gigabytes of research artifacts.
const artifacts = path.resolve(__dirname, '.artifacts').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const previous = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(previous) ? previous : previous ? [previous] : []),
  new RegExp(`^${artifacts}(?:[\\\\/].*)?$`),
];

module.exports = config;
