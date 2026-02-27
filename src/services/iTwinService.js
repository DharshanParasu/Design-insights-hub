// iTwin Service — Bentley Platform Services integration
// Replaces apsService.js. Uses Bentley iModels API and IMS OAuth.

const BENTLEY_API_BASE = 'https://api.bentley.com';
const IMS_URL = 'https://ims.bentley.com';

class ITwinService {
    constructor() {
        this.accessToken = localStorage.getItem('itwin_access_token');
        const expiry = localStorage.getItem('itwin_token_expiry');
        this.tokenExpiry = expiry ? parseInt(expiry) : null;

        // PKCE state
        this._codeVerifier = sessionStorage.getItem('itwin_code_verifier');
    }

    // ─── Auth Helpers ───────────────────────────────────────────────

    /** Generate cryptographically random string for PKCE */
    _generateRandom(length = 64) {
        const array = new Uint8Array(length);
        crypto.getRandomValues(array);
        return Array.from(array, b => b.toString(16).padStart(2, '0')).join('').slice(0, length);
    }

    /** SHA-256 hash → base64url (for PKCE code challenge) */
    async _sha256Base64url(str) {
        const encoder = new TextEncoder();
        const data = encoder.encode(str);
        const hash = await crypto.subtle.digest('SHA-256', data);
        return btoa(String.fromCharCode(...new Uint8Array(hash)))
            .replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    }

    // ─── IMS OIDC Login (PKCE) ──────────────────────────────────────

    async login() {
        const clientId = import.meta.env.VITE_ITWIN_CLIENT_ID || 'itwin-design-insights-hub';
        const redirectUri = import.meta.env.VITE_ITWIN_REDIRECT_URI || `${window.location.origin}/callback`;
        const scope = import.meta.env.VITE_ITWIN_SCOPE || 'imodels:read itwins:read profile openid email';

        const codeVerifier = this._generateRandom(64);
        const codeChallenge = await this._sha256Base64url(codeVerifier);

        sessionStorage.setItem('itwin_code_verifier', codeVerifier);
        this._codeVerifier = codeVerifier;

        const params = new URLSearchParams({
            response_type: 'code',
            client_id: clientId,
            redirect_uri: redirectUri,
            scope,
            code_challenge: codeChallenge,
            code_challenge_method: 'S256',
        });

        window.location.assign(`${IMS_URL}/connect/authorize?${params}`);
    }

    async handleCallback() {
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        if (!code) return false;

        const clientId = import.meta.env.VITE_ITWIN_CLIENT_ID || 'itwin-design-insights-hub';
        const redirectUri = import.meta.env.VITE_ITWIN_REDIRECT_URI || `${window.location.origin}/callback`;
        const codeVerifier = sessionStorage.getItem('itwin_code_verifier');

        if (!codeVerifier) {
            console.error('[iTwinService] Missing PKCE code verifier');
            return false;
        }

        try {
            const res = await fetch(`${IMS_URL}/connect/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    grant_type: 'authorization_code',
                    client_id: clientId,
                    code,
                    redirect_uri: redirectUri,
                    code_verifier: codeVerifier,
                }),
            });

            if (!res.ok) {
                console.error('[iTwinService] Token exchange failed:', await res.text());
                return false;
            }

            const data = await res.json();
            this._storeToken(data.access_token, data.expires_in);
            sessionStorage.removeItem('itwin_code_verifier');
            window.history.replaceState(null, '', '/');
            return true;
        } catch (err) {
            console.error('[iTwinService] Callback error:', err);
            return false;
        }
    }

    /** Direct token entry — paste a Bentley bearer token */
    setDirectToken(token, expiresIn = 3600) {
        if (!token) return false;
        this._storeToken(token, expiresIn);
        return true;
    }

    _storeToken(token, expiresIn = 3600) {
        this.accessToken = token;
        this.tokenExpiry = Date.now() + (parseInt(expiresIn) * 1000) - 60000;
        localStorage.setItem('itwin_access_token', token);
        localStorage.setItem('itwin_token_expiry', this.tokenExpiry.toString());
    }

    async getAccessToken() {
        if (this.isTokenExpired()) return "";
        return `Bearer ${this.accessToken}`;
    }

    isTokenExpired() {
        if (!this.accessToken || !this.tokenExpiry) return true;
        return Date.now() >= this.tokenExpiry;
    }

    clearToken() {
        this.accessToken = null;
        this.tokenExpiry = null;
        localStorage.removeItem('itwin_access_token');
        localStorage.removeItem('itwin_token_expiry');
    }

    logout() {
        this.clearToken();
        sessionStorage.removeItem('itwin_code_verifier');
        window.location.href = '/';
    }

    // ─── User Profile ───────────────────────────────────────────────

    async getUserProfile() {
        const token = await this.getAccessToken();
        if (!token) return null;
        try {
            // Decode JWT to get basic profile (no extra network call)
            const parts = token.split('.');
            if (parts.length === 3) {
                const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
                return {
                    userName: payload.name || payload.preferred_username || 'iTwin User',
                    emailId: payload.email || '',
                    picture: payload.picture || null,
                };
            }
        } catch (e) {
            // fallback
        }
        return { userName: 'iTwin User', emailId: '' };
    }

    // ─── Core API Helper ────────────────────────────────────────────

    async _fetch(path, options = {}) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');

        // Bentley APIs use different Accept versions depending on the service
        let acceptHeader = 'application/vnd.bentley.itwin-platform.v1+json';
        if (path.startsWith('/imodels')) {
            acceptHeader = 'application/vnd.bentley.itwin-platform.v2+json';
        } else if (path.startsWith('/savedviews')) {
            acceptHeader = 'application/vnd.bentley.itwin-platform.v1+json';
        }

        const res = await fetch(`${BENTLEY_API_BASE}${path}`, {
            ...options,
            headers: {
                'Authorization': token,
                'Accept': acceptHeader,
                'Content-Type': 'application/json',
                ...(options.headers || {}),
            },
        });

        if (!res.ok) {
            const body = await res.text();
            console.error(`[iTwinService] API error ${res.status} on ${path}:`, body);
            throw new Error(`API error ${res.status}: ${body}`);
        }

        return res.json();
    }

    // ─── iTwins (Projects) ──────────────────────────────────────────

    async getITwins() {
        // Fetch ALL iTwins the user has access to without any subClass filter.
        // The subClass=Project filter was hiding iTwins created natively in the iTwin portal.
        try {
            const data = await this._fetch('/itwins?$top=100');
            if (data.iTwins && data.iTwins.length > 0) {
                return data.iTwins;
            }
            // If no results without filter, try with Project subClass as fallback
            const projData = await this._fetch('/itwins?subClass=Project&status=active&$top=100');
            return projData.iTwins || [];
        } catch (err) {
            console.error('[iTwinService] Failed to fetch iTwins:', err);
            return [];
        }
    }

    // ─── iModels ────────────────────────────────────────────────────

    async getIModels(iTwinId) {
        const data = await this._fetch(`/imodels?iTwinId=${encodeURIComponent(iTwinId)}&$top=100`);
        return data.iModels || [];
    }

    async getIModelById(iModelId) {
        const data = await this._fetch(`/imodels/${iModelId}`);
        return data.iModel || null;
    }

    // ─── Model Properties (Grouping & Mapping REST) ─────────────────

    /**
     * Get element properties from iModel via Grouping & Mapping API.
     * Falls back to returning mock category summary if API is unavailable.
     */
    async getModelProperties(iModelId) {
        try {
            const data = await this._fetch(`/grouping-and-mapping/datasources/imodel-mappings?iModelId=${iModelId}`);
            return data.mappings || [];
        } catch (err) {
            console.warn('[iTwinService] Grouping & Mapping API unavailable, using mock data');
            return this._getMockProperties();
        }
    }

    _getMockProperties() {
        return {
            categories: [
                { name: 'Structural', count: 140, color: '#6366f1' },
                { name: 'Architectural', count: 98, color: '#22d3ee' },
                { name: 'MEP', count: 72, color: '#a3e635' },
                { name: 'Civil', count: 55, color: '#f59e0b' },
                { name: 'Other', count: 35, color: '#8b5cf6' },
            ],
            elements: [
                { category: 'Structural', label: 'Column', count: 48, material: 'Concrete' },
                { category: 'Structural', label: 'Beam', count: 92, material: 'Steel' },
                { category: 'Architectural', label: 'Wall', count: 156, material: 'Brick' },
                { category: 'Architectural', label: 'Door', count: 34, material: 'Timber' },
                { category: 'MEP', label: 'Duct', count: 72, material: 'Sheet Metal' },
            ],
        };
    }

    // ─── Saved Views ────────────────────────────────────────────────

    async getSavedViews(iModelId, iTwinId) {
        try {
            const data = await this._fetch(`/savedviews?iModelId=${iModelId}&iTwinId=${iTwinId}`);
            return data.savedViews || [];
        } catch (err) {
            console.warn('[iTwinService] Saved Views API error:', err);
            return [];
        }
    }
}

export const iTwinService = new ITwinService();
export const iTwinAuthClient = {
    getAccessToken: () => iTwinService.getAccessToken()
};
export default iTwinService;
