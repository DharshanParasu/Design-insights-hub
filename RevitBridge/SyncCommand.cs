using System;
using System.Collections.Generic;

namespace RevitBridge
{
    /// <summary>
    /// Command sent from the web app to control Revit element visibility.
    /// </summary>
    public class SyncCommand
    {
        /// <summary>
        /// The action to perform: "highlight", "isolate", or "reset"
        /// </summary>
        public string Action { get; set; }

        /// <summary>
        /// List of Revit UniqueIds (externalIds from APS Viewer).
        /// </summary>
        public List<string> ElementIds { get; set; }

        /// <summary>
        /// Session ID for multi-user relay routing.
        /// </summary>
        public string SessionId { get; set; }

        /// <summary>
        /// Map of Hex Colors to Lists of Revit UniqueIds.
        /// Used for apply_colors action.
        /// </summary>
        public Dictionary<string, List<string>> ColorMapping { get; set; }

        /// <summary>
        /// Message type identifier (e.g. "sync-to-revit", "register")
        /// </summary>
        public string Type { get; set; }
    }

    /// <summary>
    /// Status response sent back from Revit to the web app.
    /// </summary>
    public class SyncStatus
    {
        public string Type { get; set; } = "sync-status";
        public string Status { get; set; }
        public string Message { get; set; }
        public string SessionId { get; set; }
        public int ElementCount { get; set; }
    }
}
