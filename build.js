// Builds dist/PicoDeck-win32-x64/PicoDeck.exe
const pkg = require('@electron/packager');
const packager = pkg.packager || pkg.default || pkg;
const { compileHelper } = require('./native/compile');

compileHelper();   // bin/btpair.exe (Bluetooth set-up) and bin/micmute.exe (microphone mute)

packager({
  dir: __dirname,
  name: 'PicoDeck',
  executableName: 'PicoDeck',
  platform: 'win32',
  arch: 'x64',
  out: 'dist',
  overwrite: true,
  icon: 'assets/icon.ico',
  asar: { unpack: '**/{*.node,*.exe}' },
  ignore: [/^\/dist($|\/)/, /^\/tools($|\/)/, /^\/native($|\/)/, /^\/build\.js$/, /^\/\.claude($|\/)/],
  appCopyright: 'PicoDeck',
  win32metadata: { CompanyName: 'PicoDeck', FileDescription: 'PicoDeck', ProductName: 'PicoDeck' },
}).then((paths) => console.log('Built:', paths.join(', ')))
  .catch((e) => { console.error(e); process.exit(1); });
