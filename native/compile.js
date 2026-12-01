// Compiles native/btpair.cs to bin/btpair.exe with the C# compiler built into Windows.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function compileHelper() {
  const win = process.env.SystemRoot || 'C:\\Windows';
  const fw = path.join(win, 'Microsoft.NET', 'Framework64', 'v4.0.30319');
  const wm = path.join(win, 'System32', 'WinMetadata');
  const out = path.join(__dirname, '..', 'bin', 'btpair.exe');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const refs = ['System.Runtime.dll', 'System.Runtime.WindowsRuntime.dll', 'System.Runtime.InteropServices.WindowsRuntime.dll', 'System.Threading.Tasks.dll']
    .map((f) => '/r:' + path.join(fw, f))
    .concat(['Windows.Devices.winmd', 'Windows.Foundation.winmd'].map((f) => '/r:' + path.join(wm, f)));
  execFileSync(path.join(fw, 'csc.exe'), ['/nologo', '/optimize+', '/out:' + out, ...refs, path.join(__dirname, 'btpair.cs')], { stdio: 'inherit' });
  // micmute.exe: plain COM (Core Audio), no Windows Runtime references needed
  const mic = path.join(path.dirname(out), 'micmute.exe');
  execFileSync(path.join(fw, 'csc.exe'), ['/nologo', '/optimize+', '/out:' + mic, path.join(__dirname, 'micmute.cs')], { stdio: 'inherit' });
  return out + ', ' + mic;
}

module.exports = { compileHelper };
if (require.main === module) console.log('Built:', compileHelper());
