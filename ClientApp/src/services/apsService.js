// APS Service for Autodesk Platform Services integration
import apsConfig from '../config/aps.config';

class APSService {
    constructor() {
        this.accessToken = localStorage.getItem('aps_access_token');
        const expiry = localStorage.getItem('aps_token_expiry');
        this.tokenExpiry = expiry ? parseInt(expiry) : null;
    }

    // --- Backend OAuth Methods ---

    login() {
        // Save current path so the backend knows where to return the user
        // We use absolute URL to ensure we return to the correct port (e.g. 3000 instead of 8080 locally)
        const currentUrl = window.location.origin + window.location.pathname + window.location.search;
        sessionStorage.setItem('aps_redirect_path', currentUrl);

        // Redirect to our own secure backend
        // In local development, Vite proxies /api to localhost:8080
        // In Azure production, they run on the same origin
        window.location.assign(`/api/auth/login?returnTo=${encodeURIComponent(currentUrl)}`);
    }

    async handleCallback() {
        // The backend redirects back to us with the token in the URL hash
        // Example: http://localhost:3000/#access_token=abcd&expires_in=3599
        const hash = window.location.hash.substring(1);
        const params = new URLSearchParams(hash);

        const accessToken = params.get('access_token');
        const expiresIn = params.get('expires_in');

        if (accessToken) {
            this.accessToken = accessToken;
            // Subtract 60 seconds from expiry for safety margin
            this.tokenExpiry = Date.now() + (parseInt(expiresIn) * 1000) - 60000;

            localStorage.setItem('aps_access_token', this.accessToken);
            localStorage.setItem('aps_token_expiry', this.tokenExpiry.toString());

            // Clear the hash from the URL without reloading the page
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
            return true;
        }

        // Also check if there's an error in the query string
        const queryParams = new URLSearchParams(window.location.search);
        if (queryParams.has('error')) {
            console.error('OAuth Error from backend:', queryParams.get('error'));
        }

        return false;
    }

    async setDirectToken(token) {
        if (token) {
            this.accessToken = token;
            // Set a generous expiry for manual tokens (1 hour)
            this.tokenExpiry = Date.now() + (3600 * 1000);

            localStorage.setItem('aps_access_token', this.accessToken);
            localStorage.setItem('aps_token_expiry', this.tokenExpiry.toString());
            return true;
        }
        return false;
    }

    // handleCallback logic replaced by the single function above

    async getUserProfile() {
        const token = await this.getAccessToken();
        if (!token) return null;
        try {
            const response = await fetch('https://developer.api.autodesk.com/userprofile/v1/userinfo', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!response.ok) return null;
            const profile = await response.json();

            // Hybrid: Sync user profile to backend database
            try {
                fetch('/api/users/sync', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        autodeskUserId: profile.sub || profile.userId,
                        email: profile.emailId || profile.email,
                        displayName: profile.userName || profile.name,
                        avatarUrl: profile.profileImages?.sizeX40 || profile.picture
                    })
                }).catch(() => {});
            } catch (e) {}

            return profile;
        } catch (error) {
            console.error('Error fetching user profile:', error);
            return null;
        }
    }

    // Get access token (prioritizes 3-legged user token)
    async getAccessToken() {
        if (this.isTokenExpired()) {
            return null;
        }

        // Diagnostic: Log scopes if not already logged
        if (this.accessToken && !window._aps_scopes_logged) {
            try {
                const parts = this.accessToken.split('.');
                if (parts.length === 3) {
                    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
                    console.log('--- APS Token Diagnostics ---');
                    console.log('Client ID:', payload.client_id);
                    console.log('Scopes:', payload.scope);
                    console.log('---------------------------');
                    window._aps_scopes_logged = true;
                }
            } catch (e) {
                console.warn('Failed to decode token for diagnostics');
            }
        }

        return this.accessToken;
    }

    isTokenExpired() {
        if (!this.accessToken || !this.tokenExpiry) return true;
        return Date.now() >= this.tokenExpiry;
    }

    clearToken() {
        this.accessToken = null;
        this.tokenExpiry = null;
        localStorage.removeItem('aps_access_token');
        localStorage.removeItem('aps_token_expiry');
    }

    logout() {
        // Clear all authentication data
        this.clearToken();
        sessionStorage.removeItem('aps_redirect_path');
        sessionStorage.removeItem('aps_code_verifier');

        // Redirect to home page
        window.location.href = '/';
    }

    // --- Data Management API Methods ---

    async getHubs() {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');
        const response = await fetch('https://developer.api.autodesk.com/project/v1/hubs', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error('Failed to fetch hubs');
        const data = await response.json();
        return data.data;
    }

    async getProjects(hubId) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');
        const response = await fetch(`https://developer.api.autodesk.com/project/v1/hubs/${hubId}/projects`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error('Failed to fetch projects');
        const data = await response.json();
        return data.data;
    }

    async getTopFolders(hubId, projectId) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');
        const response = await fetch(`https://developer.api.autodesk.com/project/v1/hubs/${hubId}/projects/${projectId}/topFolders`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error('Failed to fetch top folders');
        const data = await response.json();
        return data.data;
    }

    async getFolderContents(projectId, folderId) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');

        // Normalize ACC / BIM 360 project ID: ensure 'b.' prefix if GUID
        let targetProjectId = projectId;
        if (targetProjectId && !targetProjectId.startsWith('b.') && !targetProjectId.startsWith('a.') && /^[0-9a-fA-F-]{36}$/.test(targetProjectId)) {
            targetProjectId = `b.${targetProjectId}`;
        }

        let response = await fetch(`https://developer.api.autodesk.com/data/v1/projects/${targetProjectId}/folders/${folderId}/contents`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        // Fallback retry if 404 and we normalized prefix
        if (!response.ok && response.status === 404 && targetProjectId !== projectId) {
            const fallbackResponse = await fetch(`https://developer.api.autodesk.com/data/v1/projects/${projectId}/folders/${folderId}/contents`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (fallbackResponse.ok) {
                response = fallbackResponse;
            }
        }

        if (!response.ok) {
            let errorDetail = '';
            try {
                const errJson = await response.json();
                errorDetail = errJson?.errors?.[0]?.detail || errJson?.message || errJson?.developerMessage || '';
            } catch {
                errorDetail = response.statusText;
            }
            throw new Error(`Failed to fetch folder contents (${response.status}${errorDetail ? ': ' + errorDetail : ''})`);
        }
        const data = await response.json();

        // Merge attributes from included tip versions (e.g. storageSize, versionNumber)
        if (data.data && Array.isArray(data.included)) {
            const versionMap = new Map();
            data.included.forEach(inc => {
                if (inc.type === 'versions' && inc.id) {
                    versionMap.set(inc.id, inc.attributes || {});
                }
            });

            data.data.forEach(item => {
                const tipVersionId = item.relationships?.tip?.data?.id;
                if (tipVersionId && versionMap.has(tipVersionId)) {
                    const vAttr = versionMap.get(tipVersionId);
                    item.attributes = {
                        ...item.attributes,
                        storageSize: item.attributes.storageSize || vAttr.storageSize,
                        versionNumber: item.attributes.versionNumber || vAttr.versionNumber
                    };
                }
            });
        }

        return data.data;
    }

    // --- File Upload & Folder Management ---

    async findOrCreateFolder(projectId, parentFolderId, folderName) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');

        // 1. Try to find the folder
        const contents = await this.getFolderContents(projectId, parentFolderId);
        const folder = contents.find(item =>
            item.attributes.displayName === folderName &&
            item.type === 'folders'
        );

        if (folder) return folder.id;

        // 2. Create if not found
        const response = await fetch(`https://developer.api.autodesk.com/data/v1/projects/${projectId}/folders`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                jsonapi: { version: '1.0' },
                data: {
                    type: 'folders',
                    attributes: {
                        name: folderName,
                        extension: {
                            type: 'folders:autodesk.bim360:Folder',
                            version: '1.0'
                        }
                    },
                    relationships: {
                        parent: {
                            data: { type: 'folders', id: parentFolderId }
                        }
                    }
                }
            })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            console.error('Folder creation failed:', err);
            const detail = err.errors?.[0]?.detail || response.statusText;
            throw new Error(`Failed to create folder: ${detail}`);
        }

        const data = await response.json();
        return data.data.id;
    }

    async createStorageObject(projectId, folderId, fileName) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');

        const response = await fetch(`https://developer.api.autodesk.com/data/v1/projects/${projectId}/storage`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                jsonapi: { version: '1.0' },
                data: {
                    type: 'objects',
                    attributes: {
                        name: fileName
                    },
                    relationships: {
                        target: {
                            data: { type: 'folders', id: folderId }
                        }
                    }
                }
            })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            console.error('Storage creation failed:', err);
            const detail = err.errors?.[0]?.detail || response.statusText;
            throw new Error(`Failed to create storage object: ${detail}`);
        }
        const data = await response.json();
        return data.data.id; // storageId
    }

    async uploadToSignedUrl(storageId, content) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');

        const bucketKey = storageId.split('/')[0].split(':')[3];
        const objectId = storageId.split('/')[1];

        // 1. Get Signed S3 Upload URL
        const signedRes = await fetch(`https://developer.api.autodesk.com/oss/v2/buckets/${bucketKey}/objects/${objectId}/signeds3upload`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!signedRes.ok) {
            const err = await signedRes.json().catch(() => ({}));
            console.error('Failed to get signed upload URL:', err);
            const detail = err.errors?.[0]?.detail || signedRes.statusText;
            throw new Error(`Failed to get signed upload URL: ${detail}`);
        }
        const signedData = await signedRes.json();

        // 2. Upload content
        const uploadRes = await fetch(signedData.urls[0], {
            method: 'PUT',
            body: typeof content === 'string' ? content : JSON.stringify(content)
        });

        if (!uploadRes.ok) {
            const detail = await uploadRes.text().catch(() => uploadRes.statusText);
            console.error('S3 upload failed:', detail);
            throw new Error(`S3 upload failed: ${detail}`);
        }

        // 3. Complete upload
        const completeRes = await fetch(`https://developer.api.autodesk.com/oss/v2/buckets/${bucketKey}/objects/${objectId}/signeds3upload`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ uploadKey: signedData.uploadKey })
        });

        if (!completeRes.ok) {
            const detail = await completeRes.text().catch(() => completeRes.statusText);
            console.error('Failed to complete upload:', detail);
            throw new Error(`Failed to complete upload: ${detail}`);
        }
        return true;
    }

    async createFirstVersion(projectId, folderId, fileName, storageId) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');

        const response = await fetch(`https://developer.api.autodesk.com/data/v1/projects/${projectId}/items`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                jsonapi: { version: '1.0' },
                data: {
                    type: 'items',
                    attributes: {
                        displayName: fileName,
                        extension: {
                            type: 'items:autodesk.bim360:File',
                            version: '1.0'
                        }
                    },
                    relationships: {
                        tip: {
                            data: { type: 'versions', id: '1' }
                        },
                        parent: {
                            data: { type: 'folders', id: folderId }
                        }
                    }
                },
                included: [
                    {
                        type: 'versions',
                        id: '1',
                        attributes: {
                            name: fileName,
                            extension: {
                                type: 'versions:autodesk.bim360:File',
                                version: '1.0'
                            }
                        },
                        relationships: {
                            storage: {
                                data: { type: 'objects', id: storageId }
                            }
                        }
                    }
                ]
            })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            console.error('Create item failed:', err);
            const detail = err.errors?.[0]?.detail || response.statusText;
            throw new Error(`Failed to create item: ${detail}`);
        }
        const data = await response.json();
        return data.data.id; // itemId
    }

    async createNewVersion(projectId, itemId, fileName, storageId) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');

        const response = await fetch(`https://developer.api.autodesk.com/data/v1/projects/${projectId}/versions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                jsonapi: { version: '1.0' },
                data: {
                    type: 'versions',
                    attributes: {
                        name: fileName,
                        extension: {
                            type: 'versions:autodesk.bim360:File',
                            version: '1.0'
                        }
                    },
                    relationships: {
                        item: {
                            data: { type: 'items', id: itemId }
                        },
                        storage: {
                            data: { type: 'objects', id: storageId }
                        }
                    }
                }
            })
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            console.error('New version creation failed:', err);
            const detail = err.errors?.[0]?.detail || response.statusText;
            throw new Error(`Failed to create new version: ${detail}`);
        }
        return true;
    }

    async downloadFile(urn) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');

        // Clean URN if needed
        let safeUrn = urn;
        if (safeUrn.includes('=')) safeUrn = safeUrn.replace(/=/g, '');

        // 1. Get Download URL
        // Note: For OSS files (buckets), it's different. For ACC/BIM360 (WiP), we usually need the version ID.
        // Assuming the passed 'urn' is actually the Version ID (urn:adsk.wipprod:fs.file:vf...) 
        // OR a derivative URN.
        // If it comes from FileExplorer, it might be the Version ID.

        // Strategy: Use the Data Management API to get the storage location
        // GET projects/:project_id/versions/:version_id

        // Ideally, we need project ID and version ID.
        // If we only have the Lineage URN, we need to resolve to tip version.

        // Simpler approach for now: Try to get the download URL via the version details endpoint if it's a version ID.
        try {
            // First, try direct download if it's an OSS URN (unlikely for ACC files but possible)
            // But usually for ACC, we get the storage relationship.

            // Let's assume we pass the FULL Item/Version ID as 'urn' to this function.
            // Example: urn:adsk.wipprod:fs.file:vf.123...
            const projectId = urn.split(':')[4]?.split('/')[0]; // rough parsing, might be fragile
            // Better: FileExplorer passes the item.

            // Let's rely on the caller passing the "download URL" or we fetch it here.
            // Actually, `GET /data/v1/projects/:project_id/versions/:version_id` returns a `storage` relationship.
            // Then `GET /oss/v2/buckets/:bucketKey/objects/:objectName` to download.

            // Let's keep it simple: We will expect the caller to pass the Project ID and Version ID (urn).
        } catch (e) {
            console.error("Error parsing URN", e);
        }

        // Implementation for downloading content via OSS
        // We need the S3 signed url.
        // If we use the derivative URN, we can use GET /modelderivative/v2/designdata/:urn/manifest to find resources? No.

        // Correct approach for ACC files:
        // 1. GET project/version to find properties.storage.data.id
        // 2. The storage ID is essentially the LOSS URN (urn:adsk.objects:os.object:wip.dm.prod/...)
        // 3. Request a signed URL for that object. 
        // 4. Download.

        // However, APS has a direct "download" logic.
        // Let's try downloading via the storage endpoint directly.

        // For this MVP, let's assume we can get the S3 URL if we have the Version ID.
        // GET https://developer.api.autodesk.com/data/v1/projects/:project_id/versions/:version_id

        // Wait, the FileExplorer provides the Item. 
        // Let's just fetch the generic 'download' if available in relationships?
        // Usually `relationships.storage.meta.link.href`? No.

        // We will implement a helper that takes the Storage URN (if available) or Version ID.

        // Hack: Authorization header + fetch(url) works if we have the signed URL.
        // We need to get the signed URL.

        // Let's TRY simple OSS download if we know the Object Key.
        // But we don't.

        // fallback: If we can't easily download, we might need a workaround.
        // BUT, if we have the version ID, we can get the details.
    }

    // Revised: simpler method
    async getFileContent(projectId, versionId) {
        const token = await this.getAccessToken();
        if (!token) throw new Error("No token");

        // 1. Get Version Details to find Storage URN
        const verRes = await fetch(`https://developer.api.autodesk.com/data/v1/projects/${projectId}/versions/${encodeURIComponent(versionId)}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!verRes.ok) throw new Error("Failed to get version details");
        const verData = await verRes.json();

        const storageUrn = verData.data.relationships.storage.data.id;
        // storageUrn example: urn:adsk.objects:os.object:wip.dm.prod/98f3...

        const objectId = storageUrn.split('/')[1];
        const bucketKey = storageUrn.split('/')[0].split(':')[3]; // wip.dm.prod

        // 2. Get Signed S3 URL
        // GET https://developer.api.autodesk.com/oss/v2/buckets/:bucketKey/objects/:objectKey/signeds3download
        const signedRes = await fetch(`https://developer.api.autodesk.com/oss/v2/buckets/${bucketKey}/objects/${objectId}/signeds3download`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!signedRes.ok) throw new Error("Failed to get signed URL");
        const signedData = await signedRes.json();
        const downloadUrl = signedData.url;

        // 3. Download Content
        const fileRes = await fetch(downloadUrl);
        return await fileRes.arrayBuffer();
    }

    // Get model metadata
    async getModelMetadata(modelUrn) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('No access token available');

        try {
            // Call APS API to get model metadata
            const response = await fetch(
                `https://developer.api.autodesk.com/modelderivative/v2/designdata/${modelUrn}/metadata`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                }
            );

            if (!response.ok) {
                throw new Error('Failed to fetch model metadata');
            }

            return await response.json();
        } catch (error) {
            console.error('Error fetching model metadata:', error);
            throw error;
        }
    }

    // Extract properties from model for analytics
    async extractModelProperties(modelUrn) {
        try {
            const metadata = await this.getModelMetadata(modelUrn);

            // Process metadata to extract useful properties
            // This is where you would parse the model data
            // and create datasets for charts

            return {
                materials: this.extractMaterials(metadata),
                costs: this.extractCosts(metadata),
                quantities: this.extractQuantities(metadata)
            };
        } catch (error) {
            console.error('Error extracting model properties:', error);
            return null;
        }
    }

    // Helper methods to extract specific data
    extractMaterials(metadata) {
        // Parse metadata to extract material information
        // Return data suitable for pie charts
        return {
            labels: ['Concrete', 'Steel', 'Glass', 'Wood', 'Other'],
            data: [35, 25, 15, 15, 10]
        };
    }

    extractCosts(metadata) {
        // Parse metadata to extract cost information
        // Return data suitable for bar charts
        return {
            labels: ['Foundation', 'Structure', 'Walls', 'Roof', 'MEP', 'Finishes'],
            data: [450, 680, 320, 280, 520, 380]
        };
    }

    extractQuantities(metadata) {
        // Parse metadata to extract quantity information
        // Return data suitable for tables
        return {
            headers: ['Component', 'Quantity', 'Material', 'Cost', 'Status'],
            rows: [
                ['Columns', '24', 'Concrete', '$45,000', '✅ Complete'],
                ['Beams', '48', 'Steel', '$68,000', '✅ Complete'],
                ['Walls', '156', 'Brick', '$32,000', '🔄 In Progress']
            ]
        };
    }

    // --- AEC Data Model GraphQL API ---

    async queryAECDataModel(query, variables = {}) {
        const token = await this.getAccessToken();
        if (!token) throw new Error('Not authenticated');

        try {
            const response = await fetch('https://developer.api.autodesk.com/aecdatamodel/v1/graphql', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ query, variables })
            });

            if (!response.ok) {
                const errorText = await response.text();
                let errorJson;
                try {
                    errorJson = JSON.parse(errorText);
                } catch (e) {
                    errorJson = { message: errorText };
                }
                console.error('[APSService] AEC Data Model API Error:', {
                    status: response.status,
                    statusText: response.statusText,
                    error: errorJson
                });
                throw new Error(`AEC Data Model query failed (${response.status}): ${errorText}`);
            }

            const data = await response.json();
            if (data.errors) {
                console.warn('[APSService] GraphQL Errors:', data.errors);
            }
            return data;
        } catch (error) {
            console.error('[APSService] Error in AEC Data Model query:', error);
            throw error;
        }
    }
}

export const apsService = new APSService();
export default apsService;
