// PicoDeck microphone helper: mutes the Windows default microphone, so it is muted in every app.
//   micmute.exe get      -> {"ok":true,"muted":false,"name":"Microphone (USB)"}
//   micmute.exe toggle   -> {"ok":true,"muted":true,...}
//   micmute.exe mute | unmute
//   micmute.exe watch    -> prints a line like the above every time the mute state changes (until killed)
using System;
using System.Runtime.InteropServices;
using System.Threading;

class MicMute
{
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator { }

    [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDeviceEnumerator
    {
        int EnumAudioEndpoints(int dataFlow, int stateMask, out IntPtr devices);
        int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
    }

    [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDevice
    {
        int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object iface);
        int OpenPropertyStore(int access, out IPropertyStore store);
    }

    [Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IPropertyStore
    {
        int GetCount(out int count);
        int GetAt(int i, out PropKey key);
        int GetValue(ref PropKey key, out PropVariant value);
    }

    [StructLayout(LayoutKind.Sequential)] struct PropKey { public Guid fmtid; public int pid; }
    [StructLayout(LayoutKind.Sequential)] struct PropVariant { public short vt; short r1, r2, r3; public IntPtr p; IntPtr p2; }

    [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioEndpointVolume
    {
        int RegisterControlChangeNotify(IntPtr n);
        int UnregisterControlChangeNotify(IntPtr n);
        int GetChannelCount(out int c);
        int SetMasterVolumeLevel(float l, ref Guid ctx);
        int SetMasterVolumeLevelScalar(float l, ref Guid ctx);
        int GetMasterVolumeLevel(out float l);
        int GetMasterVolumeLevelScalar(out float l);
        int SetChannelVolumeLevel(int ch, float l, ref Guid ctx);
        int SetChannelVolumeLevelScalar(int ch, float l, ref Guid ctx);
        int GetChannelVolumeLevel(int ch, out float l);
        int GetChannelVolumeLevelScalar(int ch, out float l);
        int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid ctx);
        int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
    }

    const int eCapture = 1, eCommunications = 2, CLSCTX_ALL = 23;

    static IMMDevice Mic()
    {
        var en = (IMMDeviceEnumerator)new MMDeviceEnumerator();
        IMMDevice dev;
        if (en.GetDefaultAudioEndpoint(eCapture, eCommunications, out dev) != 0 || dev == null)
            if (en.GetDefaultAudioEndpoint(eCapture, 0, out dev) != 0 || dev == null)
                throw new Exception("No microphone found");
        return dev;
    }

    static IAudioEndpointVolume Volume(IMMDevice dev)
    {
        Guid iid = typeof(IAudioEndpointVolume).GUID;
        object o;
        Marshal.ThrowExceptionForHR(dev.Activate(ref iid, CLSCTX_ALL, IntPtr.Zero, out o));
        return (IAudioEndpointVolume)o;
    }

    static string Name(IMMDevice dev)
    {
        try
        {
            IPropertyStore ps;
            if (dev.OpenPropertyStore(0, out ps) != 0) return "";
            var key = new PropKey { fmtid = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"), pid = 14 };
            PropVariant v;
            if (ps.GetValue(ref key, out v) != 0 || v.vt != 31) return "";
            return Marshal.PtrToStringUni(v.p) ?? "";
        }
        catch { return ""; }
    }

    static string Json(string s) { return "\"" + (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"") + "\""; }

    static string State()
    {
        IMMDevice dev = Mic();
        bool m; Volume(dev).GetMute(out m);
        return "{\"ok\":true,\"muted\":" + (m ? "true" : "false") + ",\"name\":" + Json(Name(dev)) + "}";
    }

    static int Main(string[] args)
    {
        Console.OutputEncoding = new System.Text.UTF8Encoding(false);   // device names in any language
        string cmd = args.Length > 0 ? args[0] : "get";
        try
        {
            if (cmd == "watch")
            {
                string last = null;
                while (true)
                {
                    string s;
                    try { s = State(); } catch (Exception e) { s = "{\"ok\":false,\"error\":" + Json(e.Message) + "}"; }
                    if (s != last) { Console.WriteLine(s); Console.Out.Flush(); last = s; }
                    Thread.Sleep(250);
                }
            }
            if (cmd == "volume")   // speakers: micmute.exe volume 30  (0..100)
            {
                IMMDevice spk;
                var en = (IMMDeviceEnumerator)new MMDeviceEnumerator();
                Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0, 0, out spk));
                var v = Volume(spk);
                Guid ctx = Guid.Empty;
                float level;
                if (args.Length < 2) { v.GetMasterVolumeLevelScalar(out level); }   // no number: just read it
                else
                {
                    level = Math.Max(0, Math.Min(100, float.Parse(args[1], System.Globalization.CultureInfo.InvariantCulture))) / 100f;
                    Marshal.ThrowExceptionForHR(v.SetMasterVolumeLevelScalar(level, ref ctx));
                    if (level > 0) v.SetMute(false, ref ctx);
                }
                Console.WriteLine("{\"ok\":true,\"volume\":" + Math.Round(level * 100) + ",\"name\":" + Json(Name(spk)) + "}");
                return 0;
            }
            if (cmd == "toggle" || cmd == "mute" || cmd == "unmute")
            {
                var vol = Volume(Mic());
                bool m; vol.GetMute(out m);
                bool want = cmd == "toggle" ? !m : cmd == "mute";
                Guid ctx = Guid.Empty;
                Marshal.ThrowExceptionForHR(vol.SetMute(want, ref ctx));
            }
            Console.WriteLine(State());
            return 0;
        }
        catch (Exception e)
        {
            Console.WriteLine("{\"ok\":false,\"error\":" + Json(e.Message) + "}");
            return 1;
        }
    }
}
