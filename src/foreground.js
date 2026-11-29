// Tells which program is in front (e.g. "obs64.exe"), for smart profiles.
const koffi = require('koffi');
const path = require('path');

const user32 = koffi.load('user32.dll');
const kernel32 = koffi.load('kernel32.dll');

const GetForegroundWindow = user32.func('void * __stdcall GetForegroundWindow()');
const GetWindowThreadProcessId = user32.func('uint32_t __stdcall GetWindowThreadProcessId(void *hWnd, _Out_ uint32_t *lpdwProcessId)');
const OpenProcess = kernel32.func('void * __stdcall OpenProcess(uint32_t dwDesiredAccess, bool bInheritHandle, uint32_t dwProcessId)');
const QueryFullProcessImageNameW = kernel32.func('bool __stdcall QueryFullProcessImageNameW(void *hProcess, uint32_t dwFlags, _Out_ uint16_t *lpExeName, _Inout_ uint32_t *lpdwSize)');
const CloseHandle = kernel32.func('bool __stdcall CloseHandle(void *hObject)');

const PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;

function foregroundExe() {
  try {
    const hwnd = GetForegroundWindow();
    if (!hwnd) return '';
    const pid = [0];
    GetWindowThreadProcessId(hwnd, pid);
    if (!pid[0]) return '';
    const h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid[0]);
    if (!h) return '';
    try {
      const buf = new Uint16Array(1024);
      const size = [buf.length];
      if (!QueryFullProcessImageNameW(h, 0, buf, size)) return '';
      const full = String.fromCharCode(...buf.subarray(0, size[0]));
      return path.basename(full).toLowerCase();
    } finally {
      CloseHandle(h);
    }
  } catch {
    return '';
  }
}

module.exports = { foregroundExe };
