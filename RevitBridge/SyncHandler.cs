using System;
using System.Collections.Generic;
using System.Linq;
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;

namespace RevitBridge
{
    /// <summary>
    /// Handles incoming sync commands on Revit's main thread via ExternalEvent.
    /// This is the ONLY safe way to interact with the Revit API from external threads.
    /// </summary>
    public class SyncHandler : IExternalEventHandler
    {
        private readonly object _lock = new object();
        private SyncCommand _pendingCommand;

        /// <summary>
        /// Queue a command for execution on the next Revit idle cycle.
        /// </summary>
        public void SetCommand(SyncCommand cmd)
        {
            lock (_lock)
            {
                _pendingCommand = cmd;
            }
        }

        /// <summary>
        /// Called by Revit on the main thread when ExternalEvent.Raise() is triggered.
        /// </summary>
        public void Execute(UIApplication app)
        {
            SyncCommand cmd;
            lock (_lock)
            {
                cmd = _pendingCommand;
                _pendingCommand = null;
            }

            if (cmd == null) return;

            try
            {
                var uiDoc = app.ActiveUIDocument;
                if (uiDoc == null)
                {
                    Logger.Log("No active document in Revit.");
                    App.SendStatus("error", "No active document open in Revit.", cmd.SessionId, 0);
                    return;
                }

                var doc = uiDoc.Document;

                switch (cmd.Action?.ToLower())
                {
                    case "highlight":
                        HighlightElements(uiDoc, doc, cmd);
                        break;

                    case "isolate":
                        IsolateElements(uiDoc, doc, cmd);
                        break;

                    case "apply_colors":
                        ApplyColors(uiDoc, doc, cmd);
                        break;

                    case "reset":
                        ResetView(uiDoc, doc, cmd);
                        break;

                    default:
                        Logger.Log($"Unknown action: {cmd.Action}");
                        App.SendStatus("error", $"Unknown action: {cmd.Action}", cmd.SessionId, 0);
                        break;
                }
            }
            catch (Exception ex)
            {
                Logger.Log($"Error executing sync command: {ex.Message}");
                App.SendStatus("error", ex.Message, cmd.SessionId, 0);
            }
        }

        /// <summary>
        /// Select (highlight) elements by their UniqueIds.
        /// </summary>
        private void HighlightElements(UIDocument uiDoc, Document doc, SyncCommand cmd)
        {
            var elementIds = ResolveElementIds(doc, cmd.ElementIds);

            if (elementIds.Count == 0)
            {
                Logger.Log("No matching elements found for highlight.");
                App.SendStatus("warning", "No matching elements found in the current model.", cmd.SessionId, 0);
                return;
            }

            // Set the selection — this highlights elements with Revit's blue selection color
            uiDoc.Selection.SetElementIds(elementIds);

            // Zoom to fit the selected elements
            uiDoc.ShowElements(elementIds);

            Logger.Log($"Highlighted {elementIds.Count} elements.");
            App.SendStatus("success", $"Highlighted {elementIds.Count} elements.", cmd.SessionId, elementIds.Count);
        }

        /// <summary>
        /// Isolate elements — hide everything except the specified elements.
        /// </summary>
        private void IsolateElements(UIDocument uiDoc, Document doc, SyncCommand cmd)
        {
            var elementIds = ResolveElementIds(doc, cmd.ElementIds);

            if (elementIds.Count == 0)
            {
                Logger.Log("No matching elements found for isolation.");
                App.SendStatus("warning", "No matching elements found in the current model.", cmd.SessionId, 0);
                return;
            }

            var activeView = doc.ActiveView;

            using (var tx = new Transaction(doc, "ACC Bridge - Isolate Elements"))
            {
                tx.Start();
                activeView.IsolateElementsTemporary(elementIds);
                tx.Commit();
            }

            // Also select and zoom to the elements
            uiDoc.Selection.SetElementIds(elementIds);

            Logger.Log($"Isolated {elementIds.Count} elements.");
            App.SendStatus("success", $"Isolated {elementIds.Count} elements.", cmd.SessionId, elementIds.Count);
        }

        /// <summary>
        /// Reset the view — remove temporary isolation and clear selection.
        /// </summary>
        private void ResetView(UIDocument uiDoc, Document doc, SyncCommand cmd)
        {
            var activeView = doc.ActiveView;

            using (var tx = new Transaction(doc, "ACC Bridge - Reset View"))
            {
                tx.Start();
                activeView.DisableTemporaryViewMode(TemporaryViewMode.TemporaryHideIsolate);
                
                // Also clear all overrides (colors)
                var elementsInView = new FilteredElementCollector(doc, activeView.Id).ToElementIds();
                var emptySettings = new OverrideGraphicSettings();
                foreach (var eid in elementsInView)
                {
                    try { activeView.SetElementOverrides(eid, emptySettings); } catch { }
                }

                tx.Commit();
            }

            // Clear selection
            uiDoc.Selection.SetElementIds(new List<ElementId>());

            Logger.Log("View reset — isolation cleared, selection cleared.");
            App.SendStatus("success", "View reset.", cmd.SessionId, 0);
        }

        /// <summary>
        /// Apply thematic colors to elements by overriding Graphics in the active view.
        /// </summary>
        private void ApplyColors(UIDocument uiDoc, Document doc, SyncCommand cmd)
        {
            var activeView = doc.ActiveView;
            int totalColorsApplied = 0;

            if (cmd.ColorMapping == null) cmd.ColorMapping = new Dictionary<string, List<string>>();

            using (var tx = new Transaction(doc, "ACC Bridge - Sync Colors"))
            {
                tx.Start();

                // Clear existing overrides in the active view first
                var elementsInView = new FilteredElementCollector(doc, activeView.Id).ToElementIds();
                var emptySettings = new OverrideGraphicSettings();
                foreach (var eid in elementsInView)
                {
                    try { activeView.SetElementOverrides(eid, emptySettings); } catch { }
                }

                // Find a solid fill pattern for the surface foreground
                ElementId solidFillId = GetSolidFillPatternId(doc);

                foreach (var kvp in cmd.ColorMapping)
                {
                    string hexColor = kvp.Key;
                    List<string> uniqueIds = kvp.Value;

                    var elementIds = ResolveElementIds(doc, uniqueIds);
                    if (elementIds.Count == 0) continue;

                    Color revitColor = ParseHexColor(hexColor);
                    if (revitColor == null) continue;

                    OverrideGraphicSettings ogs = new OverrideGraphicSettings();
                    ogs.SetProjectionLineColor(revitColor);
                    ogs.SetSurfaceForegroundPatternColor(revitColor);
                    
                    if (solidFillId != ElementId.InvalidElementId)
                    {
                        ogs.SetSurfaceForegroundPatternId(solidFillId);
                    }

                    foreach (var id in elementIds)
                    {
                        try
                        {
                            activeView.SetElementOverrides(id, ogs);
                            totalColorsApplied++;
                        }
                        catch (Exception ex)
                        {
                             Logger.Log($"Error applying color to element {id}: {ex.Message}");
                        }
                    }
                }

                tx.Commit();
            }

            Logger.Log($"Applied thematic colors to {totalColorsApplied} elements.");
            App.SendStatus("success", $"Applied thematic colors to {totalColorsApplied} elements.", cmd.SessionId, totalColorsApplied);
        }

        private Color ParseHexColor(string hex)
        {
            try
            {
                if (hex.StartsWith("#")) hex = hex.Substring(1);
                if (hex.Length == 6 || hex.Length == 8)
                {
                    byte r = Convert.ToByte(hex.Substring(0, 2), 16);
                    byte g = Convert.ToByte(hex.Substring(2, 2), 16);
                    byte b = Convert.ToByte(hex.Substring(4, 2), 16);
                    return new Color(r, g, b);
                }
                return null;
            }
            catch
            {
                return null;
            }
        }

        private ElementId GetSolidFillPatternId(Document doc)
        {
            var fillPatterns = new FilteredElementCollector(doc)
                .OfClass(typeof(FillPatternElement))
                .Cast<FillPatternElement>();

            foreach (var fp in fillPatterns)
            {
                if (fp.GetFillPattern().IsSolidFill)
                {
                    return fp.Id;
                }
            }
            return ElementId.InvalidElementId;
        }

        /// <summary>
        /// Resolve Revit UniqueIds (externalIds from APS) to ElementIds.
        /// </summary>
        private IList<ElementId> ResolveElementIds(Document doc, List<string> uniqueIds)
        {
            if (uniqueIds == null || uniqueIds.Count == 0)
                return new List<ElementId>();

            var result = new List<ElementId>();

            foreach (var uid in uniqueIds)
            {
                try
                {
                    var element = doc.GetElement(uid);
                    if (element != null)
                    {
                        result.Add(element.Id);
                    }
                    else
                    {
                        Logger.Log($"Element not found for UniqueId: {uid}");
                    }
                }
                catch (Exception ex)
                {
                    Logger.Log($"Error resolving UniqueId '{uid}': {ex.Message}");
                }
            }

            return result;
        }

        public string GetName()
        {
            return "ACC-RevitBridge-SyncHandler";
        }
    }
}
