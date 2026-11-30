// PicoDeck Bluetooth helper: finds classic Bluetooth devices and pairs with a PIN,
// so PicoDeck can set up its wireless link without the Windows settings app.
//   btpair.exe scan 12              -> one JSON line per device, then {"done":true}
//   btpair.exe pair A22A09070DF0 1234 -> {"ok":true} or {"ok":false,"error":"..."}
//   btpair.exe unpair A22A09070DF0  -> {"ok":true}
// Compiled by build.js with the C# compiler that comes with Windows (.NET Framework 4).
using System;
using System.Collections.Generic;
using System.Threading;
using Windows.Foundation;
using Windows.Devices.Bluetooth;
using Windows.Devices.Enumeration;

class BtPair
{
    const string ClassicProtocol = "{e0cbf06c-cd8b-4647-bb8a-263b43f0f974}";
    static readonly object Lock = new object();

    static T Wait<T>(IAsyncOperation<T> op)
    {
        while (op.Status == AsyncStatus.Started) Thread.Sleep(30);
        if (op.Status != AsyncStatus.Completed) throw new Exception(op.ErrorCode != null ? op.ErrorCode.Message : op.Status.ToString());
        return op.GetResults();
    }

    static string Json(string s) { return "\"" + (s ?? "").Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", " ").Replace("\n", " ") + "\""; }
    static void Out(string line) { lock (Lock) { Console.WriteLine(line); Console.Out.Flush(); } }

    static int Main(string[] args)
    {
        try
        {
            if (args.Length >= 1 && args[0] == "scan") return Scan(args.Length > 1 ? int.Parse(args[1]) : 12);
            if (args.Length >= 3 && args[0] == "pair") return Pair(args[1], args[2]);
            if (args.Length >= 2 && args[0] == "unpair") return Unpair(args[1]);
            Out("{\"ok\":false,\"error\":\"usage: scan [seconds] | pair ADDRESS PIN | unpair ADDRESS\"}");
            return 1;
        }
        catch (Exception e) { Out("{\"ok\":false,\"error\":" + Json(e.Message) + "}"); return 1; }
    }

    static string Addr(object v) { return v == null ? "" : v.ToString().Replace(":", "").Replace("-", "").ToUpperInvariant(); }

    static int Scan(int seconds)
    {
        string sel = "System.Devices.Aep.ProtocolId:=\"" + ClassicProtocol + "\"";
        var props = new List<string> { "System.Devices.Aep.DeviceAddress", "System.Devices.Aep.IsPaired", "System.Devices.Aep.IsPresent" };
        DeviceWatcher w = DeviceInformation.CreateWatcher(sel, props, DeviceInformationKind.AssociationEndpoint);
        var names = new Dictionary<string, DeviceInformation>();
        TypedEventHandler<DeviceWatcher, DeviceInformation> added = (s, d) =>
        {
            lock (Lock) names[d.Id] = d;
            Report(d);
        };
        TypedEventHandler<DeviceWatcher, DeviceInformationUpdate> updated = (s, u) =>
        {
            DeviceInformation d;
            lock (Lock) { if (!names.TryGetValue(u.Id, out d)) return; }
            d.Update(u);
            Report(d);
        };
        w.Added += added;
        w.Updated += updated;
        w.Start();
        Thread.Sleep(seconds * 1000);
        try { w.Stop(); } catch { }
        Out("{\"done\":true}");
        return 0;
    }

    static void Report(DeviceInformation d)
    {
        object a, p, n;
        d.Properties.TryGetValue("System.Devices.Aep.DeviceAddress", out a);
        d.Properties.TryGetValue("System.Devices.Aep.IsPaired", out p);
        d.Properties.TryGetValue("System.Devices.Aep.IsPresent", out n);
        string addr = Addr(a);
        if (addr.Length != 12) return;
        Out("{\"address\":" + Json(addr) + ",\"name\":" + Json(d.Name) + ",\"paired\":" + ((p is bool && (bool)p) ? "true" : "false")
            + ",\"present\":" + ((n is bool && (bool)n) ? "true" : "false") + "}");
    }

    static BluetoothDevice Find(string address)
    {
        ulong addr = Convert.ToUInt64(address.Replace(":", ""), 16);
        BluetoothDevice dev = Wait(BluetoothDevice.FromBluetoothAddressAsync(addr));
        if (dev == null) throw new Exception("Bluetooth device not found. Is it switched on?");
        return dev;
    }

    static int Pair(string address, string pin)
    {
        BluetoothDevice dev = Find(address);
        DeviceInformation info = dev.DeviceInformation;
        if (info.Pairing.IsPaired) { Out("{\"ok\":true,\"name\":" + Json(dev.Name) + ",\"already\":true}"); return 0; }
        DeviceInformationCustomPairing cp = info.Pairing.Custom;
        cp.PairingRequested += (s, e) =>
        {
            if (e.PairingKind == DevicePairingKinds.ProvidePin) e.Accept(pin); else e.Accept();
        };
        DevicePairingResult r = Wait(cp.PairAsync(
            DevicePairingKinds.ProvidePin | DevicePairingKinds.ConfirmOnly | DevicePairingKinds.ConfirmPinMatch,
            DevicePairingProtectionLevel.None));
        bool ok = r.Status == DevicePairingResultStatus.Paired || r.Status == DevicePairingResultStatus.AlreadyPaired;
        Out(ok ? "{\"ok\":true,\"name\":" + Json(dev.Name) + "}" : "{\"ok\":false,\"error\":" + Json(Explain(r.Status)) + "}");
        return ok ? 0 : 2;
    }

    static string Explain(DevicePairingResultStatus s)
    {
        if (s == DevicePairingResultStatus.AuthenticationFailure || s == DevicePairingResultStatus.AuthenticationTimeout) return "Wrong PIN";
        if (s == DevicePairingResultStatus.ConnectionRejected || s == DevicePairingResultStatus.NoSupportedProfiles) return "The device refused to pair";
        if (s == DevicePairingResultStatus.NotReadyToPair) return "The device is busy. Make sure nothing else is connected to it";
        return "Pairing failed (" + s + ")";
    }

    static int Unpair(string address)
    {
        BluetoothDevice dev = Find(address);
        if (!dev.DeviceInformation.Pairing.IsPaired) { Out("{\"ok\":true}"); return 0; }
        DeviceUnpairingResult r = Wait(dev.DeviceInformation.Pairing.UnpairAsync());
        bool ok = r.Status == DeviceUnpairingResultStatus.Unpaired || r.Status == DeviceUnpairingResultStatus.AlreadyUnpaired;
        Out(ok ? "{\"ok\":true}" : "{\"ok\":false,\"error\":" + Json("Could not remove it (" + r.Status + ")") + "}");
        return ok ? 0 : 2;
    }
}
