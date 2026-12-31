// The Windows app. It carries the game's files inside it, hands them to an Edge window, and stops when that window closes.
// Build it with "Build app.cmd". The compiler that comes with Windows only knows C# 5.
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Late Na Ko!")]
[assembly: AssemblyProduct("Late Na Ko!")]

static class LateNaKo {
  const string Title = "Late Na Ko!";
  // Without these, Edge signs itself in with the Windows account and copies the owner's passwords and history into the game's folder.
  const string NoAccount = "--disable-features=msImplicitSignin --allow-browser-signin=false --disable-sync";
  // Never change this number. Edge keeps the money records under this address, so a new one would open with empty records.
  const int Port = 47825;
  static readonly string Records = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Late Na Ko");
  static readonly Dictionary<string, string> Types = new Dictionary<string, string> {
    { ".html", "text/html; charset=utf-8" }, { ".js", "text/javascript; charset=utf-8" }, { ".css", "text/css; charset=utf-8" }, { ".ico", "image/x-icon" },
  };

  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string kind, string title);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
  [DllImport("user32.dll")] static extern bool IsWindow(IntPtr window);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr window);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr window, int how);

  [STAThread]
  static int Main(string[] args) {
    using (var only = new Mutex(false, "Late Na Ko app")) {
      // Opened twice: show the game that is already running, or wait for one that is still closing.
      while (!Take(only)) if (Show()) return 0;
      for (var tries = 1; ; tries++) {
        try { Serve(); break; }
        catch (SocketException) {
          // A copy that has only just closed can hold the address a moment longer.
          if (tries == 20) return Fail("Another program is using the address this game needs.\n\nRestart the laptop, then open the game again.");
          Thread.Sleep(250);
        }
      }
      var edge = FindEdge();
      if (edge == null) return Fail("Microsoft Edge was not found, and the game needs it.\n\nInstall Microsoft Edge, then open the game again.");
      // Extra arguments go to Edge. The checks of this app use them.
      var flags = string.Format("--app=http://127.0.0.1:{0}/ \"--user-data-dir={1}\" --start-fullscreen --no-first-run --no-default-browser-check --disable-background-mode --hide-crash-restore-bubble {2} {3}", Port, Records, NoAccount, string.Join(" ", args));
      using (var process = Process.Start(new ProcessStartInfo(edge, flags) { UseShellExecute = false })) Follow(process);
      return 0;
    }
  }

  static bool Take(Mutex only) {
    try { return only.WaitOne(250); }
    catch (AbandonedMutexException) { return true; } // The other copy was ended by force.
  }

  // Returns once the game's window is closed and Edge has stopped.
  static void Follow(Process edge) {
    // Edge can hand the window to another of its processes, so also ask the folder whether it is in use.
    Func<bool> running = () => !edge.HasExited || InUse(Path.Combine(Records, "lockfile"));
    while (!Show() && running()) Thread.Sleep(100);
    for (var window = Find(); window != IntPtr.Zero; window = Find()) while (IsWindow(window)) Thread.Sleep(250);
    // Edge sometimes stays behind without a window. It gets 10 seconds to save the records.
    for (var i = 0; i < 40 && running(); i++) Thread.Sleep(250);
    try { if (!edge.HasExited) edge.Kill(); }
    catch (InvalidOperationException) { }
    catch (Win32Exception) { }
  }

  static IntPtr Find() { return FindWindow("Chrome_WidgetWin_1", Title); }

  // Brings the game to the front: controllers only work in the window in front.
  static bool Show() {
    var window = Find();
    if (window == IntPtr.Zero) return false;
    if (IsIconic(window)) ShowWindow(window, 9);
    SetForegroundWindow(window);
    return true;
  }

  static int Fail(string text) {
    MessageBox.Show(text, Title, MessageBoxButtons.OK, MessageBoxIcon.Warning);
    return 1;
  }

  // Edge holds this file while it runs. One left behind by a power cut can be deleted.
  static bool InUse(string file) {
    if (!File.Exists(file)) return false;
    try { File.Delete(file); return false; }
    catch (IOException) { return true; }
    catch (UnauthorizedAccessException) { return true; }
  }

  static string FindEdge() {
    foreach (var root in new[] { Registry.CurrentUser, Registry.LocalMachine })
      using (var key = root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe")) {
        var path = key == null ? null : key.GetValue(null) as string;
        if (path != null && File.Exists(path.Trim('"'))) return path.Trim('"');
      }
    foreach (var folder in new[] { "ProgramFiles(x86)", "ProgramFiles", "LocalAppData" }) {
      var path = Path.Combine(Environment.GetEnvironmentVariable(folder) ?? "", @"Microsoft\Edge\Application\msedge.exe");
      if (File.Exists(path)) return path;
    }
    return null;
  }

  // Only programs on this laptop can reach this address, and it only ever gives out the game's own files.
  static void Serve() {
    var listener = new TcpListener(IPAddress.Loopback, Port) { ExclusiveAddressUse = true };
    listener.Start();
    new Thread(() => {
      while (true) {
        var client = listener.AcceptTcpClient();
        new Thread(() => { using (client) try { Answer(client); } catch (IOException) { } catch (SocketException) { } }) { IsBackground = true }.Start();
      }
    }) { IsBackground = true }.Start();
  }

  static void Answer(TcpClient client) {
    client.ReceiveTimeout = client.SendTimeout = 10000;
    var stream = client.GetStream();
    var reader = new StreamReader(stream, Encoding.ASCII);
    var request = (reader.ReadLine() ?? "").Split(' ');
    if (request.Length < 2) return;
    for (var line = reader.ReadLine(); !string.IsNullOrEmpty(line); line = reader.ReadLine()) { }

    var name = request[1].Split('?')[0].TrimStart('/');
    if (name == "") name = "index.html";
    var body = new MemoryStream();
    string type;
    using (var file = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)) {
      if (file == null || !Types.TryGetValue(Path.GetExtension(name), out type)) type = null;
      else file.CopyTo(body);
    }
    // Never cached, so a rebuilt app shows the new game at once.
    var head = Encoding.ASCII.GetBytes(string.Format("HTTP/1.1 {0}\r\nContent-Type: {1}\r\nContent-Length: {2}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n", type == null ? "404 Not Found" : "200 OK", type ?? "text/plain", body.Length));
    stream.Write(head, 0, head.Length);
    body.WriteTo(stream);
  }
}
