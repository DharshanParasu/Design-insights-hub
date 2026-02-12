using System;
using System.IO;

namespace RevitBridge
{
    /// <summary>
    /// Simple file logger for debugging the plugin.
    /// Logs are written to %APPDATA%\RevitBridge\bridge.log
    /// </summary>
    public static class Logger
    {
        private static readonly string LogDir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),
            "RevitBridge");
        
        private static readonly string LogFile = Path.Combine(LogDir, "bridge.log");

        static Logger()
        {
            if (!Directory.Exists(LogDir))
                Directory.CreateDirectory(LogDir);
        }

        public static void Log(string message)
        {
            try
            {
                var line = $"[{DateTime.Now:yyyy-MM-dd HH:mm:ss}] {message}";
                File.AppendAllText(LogFile, line + Environment.NewLine);
                System.Diagnostics.Debug.WriteLine($"[RevitBridge] {message}");
            }
            catch
            {
                // Swallow logging errors — never crash the plugin
            }
        }
    }
}
