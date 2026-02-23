// Autodesk Platform Services Configuration
// NOTE: Credentials (Client ID, Secret, Redirect URL) are now securely managed 
// by the Node.js backend. The frontend operates with Zero-Knowledge of these secrets.

export const apsConfig = {
    callbackUrl: `${window.location.origin}/`,
    scopes: ['data:read', 'viewables:read', 'data:write', 'data:create', 'data:search', 'account:read'],
    environment: 'AutodeskProduction'
};

export default apsConfig;
