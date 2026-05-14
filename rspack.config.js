const { ModuleFederationPlugin } = require('@module-federation/enhanced/rspack');
const rspack = require('@rspack/core');
const path = require('node:path');

const REMOTE_PORT = 51873;
const TREE_SHAKING_MODE = 'runtime-infer';

const buildTarget = process.env.BUILD_TARGET || 'remote';

const isHost = buildTarget === 'host';

const providedShared = {
  nanoid: {
    singleton: false,
    treeShaking: {
      mode: TREE_SHAKING_MODE,
      usedExports: ['nanoid'],
    },
  },
};

const remoteMf = {
  name: 'remoteMf',
  filename: 'remoteEntry.js',
  manifest: {
    fileName: 'mf-manifest.json',
  },
  exposes: {
    './entry': './src/index.mjs',
  },
  dts: false,
  shared: providedShared,
  shareStrategy: 'loaded-first',
  injectTreeShakingUsedExports: true,
  treeShakingDir: 'independent-packages',
  treeShakingSharedExcludePlugins: [
    'ModuleFederationPlugin',
    'RspackModuleFederationPlugin',
    'FederationModulesPlugin',
    'FederationRuntimePlugin',
    'SharePlugin',
    'ConsumeSharedPlugin',
    'ProvideSharedPlugin',
    'IndependentSharedPlugin',
    'TreeShakingSharedPlugin',
    'RspackTreeShakingSharedPlugin',
  ],
};

const hostMfConfig = {
  name: 'host',
  remotes: {
    remoteMf: `remoteMf@http://127.0.0.1:${REMOTE_PORT}/mf-manifest.json`,
  },
  dts: false,
  shareStrategy: 'loaded-first',
  shared: {
    nanoid: {
      requiredVersion: '5.1.6',
      singleton: false,
    },
  },
};

const mfConfig = isHost ? hostMfConfig : remoteMf;

module.exports = {
  mode: 'production',
  entry: {
    main: isHost ? './src/host.jsx' : './src/index.mjs',
  },
  module: {
    rules: [
      {
        test: /\.jsx$/,
        loader: 'builtin:swc-loader',
        options: {
          jsc: {
            parser: {
              syntax: 'ecmascript',
              jsx: true,
            },
            transform: {
              react: {
                runtime: 'automatic',
              },
            },
          },
        },
      },
    ],
  },
  output: {
    uniqueName: isHost ? 'host' : 'remoteMf',
    path: path.resolve(__dirname, isHost ? 'dist-host' : 'dist'),
    publicPath: 'auto',
    filename: `${buildTarget}-[contenthash].js`,
  },
  plugins: [
    new ModuleFederationPlugin(mfConfig),
    isHost &&
      new rspack.HtmlRspackPlugin({
        templateContent:
          '<!doctype html><html><head><meta charset="utf-8"><title>Rspack MF Repro</title></head><body><div id="root"></div></body></html>',
      }),
  ].filter(Boolean),
  devtool: 'source-map',
};
