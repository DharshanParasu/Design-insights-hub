using System;
using System.Collections.Generic;
using Autodesk.Revit.DB;
using Autodesk.Revit.UI;
using Fleck;
using Newtonsoft.Json;

namespace RevitBridge
{
    /// <summary>
    /// Main Revit Add-in Application.
    /// Starts a local WebSocket server on port 9001 when Revit launches.
    /// The web app connects to ws://localhost:9001 to send sync commands.
    /// </summary>
    public class App : IExternalApplication
    {
        private const int WS_PORT = 9001;
        
        private WebSocketServer _server;
        private static ExternalEvent _externalEvent;
        private static SyncHandler _syncHandler;
        private static readonly List<IWebSocketConnection> _clients = new List<IWebSocketConnection>();
        private static readonly object _clientLock = new object();

        public Result OnStartup(UIControlledApplication application)
        {
            try
            {
                Logger.Log("=== Design Insights Hub - Revit Bridge Starting ===");

                // Create Ribbon UI for visibility
                CreateRibbonUI(application);

                // Create the ExternalEvent handler for thread-safe Revit API access
                _syncHandler = new SyncHandler();
                _externalEvent = ExternalEvent.Create(_syncHandler);

                // Start the WebSocket server
                StartWebSocketServer();

                Logger.Log($"Bridge started successfully. WebSocket server on ws://localhost:{WS_PORT}");
                return Result.Succeeded;
            }
            catch (Exception ex)
            {
                Logger.Log($"Failed to start bridge: {ex.Message}\n{ex.StackTrace}");
                return Result.Failed;
            }
        }

        private void CreateRibbonUI(UIControlledApplication app)
        {
            string tabName = "ACC Hub";
            string panelName = "Revit Bridge";

            // Create custom tab
            try
            {
                app.CreateRibbonTab(tabName);
            }
            catch (Exception)
            {
                // Tab might already exist from another add-in or session
            }

            // Create panel in our custom tab
            RibbonPanel panel = app.CreateRibbonPanel(tabName, panelName);

            // Add a button (shows diagostics when clicked)
            PushButtonData btnData = new PushButtonData(
                "RevitBridgeBtn",
                "Revit Bridge\n(Connected)",
                System.Reflection.Assembly.GetExecutingAssembly().Location,
                "RevitBridge.AboutCommand"
            );
            
            PushButton btn = panel.AddItem(btnData) as PushButton;
            btn.ToolTip = "WebSocket Bridge to Design Insights Hub is running on port 9001.";
            btn.Enabled = true;
        }

        public Result OnShutdown(UIControlledApplication application)
        {
            try
            {
                Logger.Log("Bridge shutting down...");

                // Close all client connections
                lock (_clientLock)
                {
                    foreach (var client in _clients)
                    {
                        try { client.Close(); } catch { }
                    }
                    _clients.Clear();
                }

                // Stop the WebSocket server
                _server?.Dispose();
                _server = null;

                Logger.Log("Bridge stopped.");
                return Result.Succeeded;
            }
            catch (Exception ex)
            {
                Logger.Log($"Error during shutdown: {ex.Message}");
                return Result.Succeeded; // Don't block Revit shutdown
            }
        }

        private void StartWebSocketServer()
        {
            _server = new WebSocketServer($"ws://0.0.0.0:{WS_PORT}");
            
            // Allow connections from any origin (needed for web app access)
            _server.Start(socket =>
            {
                socket.OnOpen = () =>
                {
                    Logger.Log($"Client connected: {socket.ConnectionInfo.ClientIpAddress}");
                    lock (_clientLock)
                    {
                        _clients.Add(socket);
                    }

                    // Send a welcome/status message
                    var welcome = JsonConvert.SerializeObject(new SyncStatus
                    {
                        Type = "connected",
                        Status = "connected",
                        Message = "Connected to Revit Bridge",
                        SessionId = ""
                    });
                    socket.Send(welcome);
                };

                socket.OnClose = () =>
                {
                    Logger.Log("Client disconnected.");
                    lock (_clientLock)
                    {
                        _clients.Remove(socket);
                    }
                };

                socket.OnMessage = message =>
                {
                    Logger.Log($"Received: {message}");
                    HandleMessage(message, socket);
                };

                socket.OnError = error =>
                {
                    Logger.Log($"WebSocket error: {error.Message}");
                };
            });
        }

        private void HandleMessage(string rawMessage, IWebSocketConnection sender)
        {
            try
            {
                var cmd = JsonConvert.DeserializeObject<SyncCommand>(rawMessage);

                if (cmd == null)
                {
                    Logger.Log("Failed to parse message.");
                    return;
                }

                switch (cmd.Type?.ToLower())
                {
                    case "register":
                        Logger.Log($"Client registered with session: {cmd.SessionId}");
                        break;

                    case "sync-to-revit":
                        Logger.Log($"Sync command: {cmd.Action} with {cmd.ElementIds?.Count ?? 0} elements");
                        _syncHandler.SetCommand(cmd);
                        _externalEvent.Raise();
                        break;

                    case "ping":
                        sender.Send(JsonConvert.SerializeObject(new SyncStatus
                        {
                            Type = "pong",
                            Status = "alive",
                            Message = "Revit Bridge is running",
                            SessionId = cmd.SessionId
                        }));
                        break;

                    default:
                        Logger.Log($"Unknown message type: {cmd.Type}");
                        break;
                }
            }
            catch (Exception ex)
            {
                Logger.Log($"Error handling message: {ex.Message}");
            }
        }

        /// <summary>
        /// Send a status message to all connected clients.
        /// Called by SyncHandler after executing a command.
        /// </summary>
        public static void SendStatus(string status, string message, string sessionId, int elementCount)
        {
            var response = JsonConvert.SerializeObject(new SyncStatus
            {
                Type = "sync-status",
                Status = status,
                Message = message,
                SessionId = sessionId,
                ElementCount = elementCount
            });

            lock (_clientLock)
            {
                foreach (var client in _clients)
                {
                    try
                    {
                        if (client.IsAvailable)
                            client.Send(response);
                    }
                    catch (Exception ex)
                    {
                        Logger.Log($"Error sending status to client: {ex.Message}");
                    }
                }
            }
        }
    }

    /// <summary>
    /// Simple command to show bridge status when the Ribbon button is clicked.
    /// </summary>
    [Autodesk.Revit.Attributes.Transaction(Autodesk.Revit.Attributes.TransactionMode.Manual)]
    public class AboutCommand : IExternalCommand
    {
        public Result Execute(ExternalCommandData commandData, ref string message, ElementSet elements)
        {
            TaskDialog.Show("Revit Bridge", "Design Insights Hub Bridge is running.\n\nWebSocket Server: ws://localhost:9001\nLogs: %APPDATA%\\RevitBridge\\bridge.log");
            return Result.Succeeded;
        }
    }
}
