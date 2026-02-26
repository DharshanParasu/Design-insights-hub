import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import axios from 'axios';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Load APS credentials from environment
const APS_CLIENT_ID = process.env.APS_CLIENT_ID;
// NOTE: Client Secret MUST be stored in Azure App Settings as APS_CLIENT_SECRET
const APS_CLIENT_SECRET = process.env.APS_CLIENT_SECRET;
const APS_CALLBACK_URL = process.env.APS_REDIRECT_URL || process.env.APS_CALLBACK_URL || `http://localhost:${PORT}/api/auth/callback`;

// Validate setup on start
if (!APS_CLIENT_ID || !APS_CLIENT_SECRET) {
    console.warn('WARNING: Missing APS_CLIENT_ID or APS_CLIENT_SECRET. Authentication will fail.');
}

// ==============================
// 1. API ROUTES
// ==============================

// Route 1: Direct user to Autodesk Login
app.get('/api/auth/login', (req, res) => {
    const scopes = 'data:read viewables:read data:write data:create data:search account:read'.split(' ');
    // We also read an optional redirect parameter from the frontend to know where to send the user back after login
    const returnTo = req.query.returnTo || '/';

    // Store this in a temporary cookie or pass it in 'state' (using state is better)
    const state = Buffer.from(JSON.stringify({ returnTo })).toString('base64');

    // Construct the Autodesk Auth URL (Traditional Web App flow, NOT PKCE)
    const url = `https://developer.api.autodesk.com/authentication/v2/authorize?response_type=code&client_id=${APS_CLIENT_ID}&redirect_uri=${encodeURIComponent(APS_CALLBACK_URL)}&scope=${encodeURIComponent(scopes.join(' '))}&state=${state}`;

    res.redirect(url);
});

// Route 2: Handle Autodesk Callback & Exchange Code for Token
app.get('/api/auth/callback', async (req, res) => {
    const { code, state } = req.query;

    if (!code) {
        return res.status(400).send('Authorization code missing from Autodesk callback.');
    }

    try {
        // Exchange the code for an access token using the securely stored Client Secret
        const response = await axios({
            method: 'POST',
            url: 'https://developer.api.autodesk.com/authentication/v2/token',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json'
            },
            data: new URLSearchParams({
                grant_type: 'authorization_code',
                code: code,
                client_id: APS_CLIENT_ID,
                client_secret: APS_CLIENT_SECRET, // Protected secret directly used here
                redirect_uri: APS_CALLBACK_URL
            })
        });

        const { access_token, expires_in } = response.data;

        // Let's figure out where to send the user back to
        let returnPath = '/';
        if (state) {
            try {
                const decodedState = JSON.parse(Buffer.from(state, 'base64').toString('ascii'));
                if (decodedState.returnTo) returnPath = decodedState.returnTo;
            } catch (e) { /* ignore state parse errors */ }
        }

        // Redirect back to the FRONTEND with the token
        // returnPath may be a full URL (e.g. "http://localhost:3000/") or just a path (e.g. "/")
        const FRONTEND_URL = process.env.APS_FRONTEND_URL || 'http://localhost:3000';
        const base = returnPath.startsWith('http') ? returnPath.replace(/\/$/, '') : `${FRONTEND_URL}${returnPath}`;
        const redirectTo = `${base}#access_token=${access_token}&expires_in=${expires_in}`;
        res.redirect(redirectTo);

    } catch (error) {
        console.error('Error exchanging code for token:', error.response?.data || error.message);
        res.status(500).send('Authentication failed.');
    }
});


// ==============================
// 2. SERVE FRONTEND (AZURE APP SERVICE MODE)
// ==============================
// Serve static files from the React dist folder (if they exist)
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

// Fallback all other GET requests to the React app's index.html
// In Express 5, string wildcards '*' throw Missing Parameter Name errors. We must use a pure Regex.
app.get(/^\/.*$/, (req, res) => {
    // Exclude /api routes from this fallback
    if (req.url.startsWith('/api/')) {
        return res.status(404).json({ error: 'API Endpoint not found' });
    }

    res.sendFile(path.join(distPath, 'index.html'));
});

// Start the server
app.listen(PORT, () => {
    console.log(`Backend Server listening on port ${PORT}`);
    console.log(`Callback URL configured as: ${APS_CALLBACK_URL}`);
});
