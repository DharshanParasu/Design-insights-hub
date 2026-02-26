# APS Security & Architecture Guide

This document provides a comprehensive overview of the Autodesk Platform Services (APS) authentication mechanisms, API usage, and security architecture implemented in the Design Insights Hub. It is intended for IT and Security teams to understand how data is accessed, transmitted, and secured.

---

## 1. Authentication Mechanisms (OAuth 2.0)

Autodesk Platform Services uses standard OAuth 2.0 to control access to its APIs. The application utilizes two primary authentication flows depending on the required level of access.

### 1.1 Client Credentials (2-Legged OAuth)
**Use Case:** Server-to-Server communication where the application acts on its own behalf (e.g., automated backend processes, webhook processing, or translating a model).
*   **Mechanism:** 
    1. The application's Backend server directly authenticates with the APS Authentication API (`POST https://developer.api.autodesk.com/authentication/v2/token`).
    2. It sends the `APS_CLIENT_ID` and `APS_CLIENT_SECRET` in the request headers (Basic Auth string) using the `client_credentials` grant type.
    3. APS returns an Access Token.
*   **Security Perspective:** 
    *   The `APS_CLIENT_SECRET` **never** leaves the backend server. It is stored securely in environment variables (e.g., Azure Key Vault or `.env` files).
    *   Tokens generated this way are scoped tightly (e.g., `data:read`, `data:write`, `bucket:read`) based strictly on what the backend needs to perform.
    *   These tokens are *not* exposed to the frontend browser.

### 1.2 Authorization Code (3-Legged OAuth)
**Use Case:** User-facing application access. The application accesses Autodesk Construction Cloud (ACC) or BIM 360 data *on behalf of the logged-in user*.
*   **Mechanism:**
    1. The user clicks "Login" and is redirected to the Autodesk login page.
    2. Autodesk prompts the user to grant the "Design Insights Hub" application permission to read their ACC data.
    3. Upon consent, Autodesk redirects back to our application's backend `/api/auth/callback` with a temporary Authorization Code.
    4. The backend securely exchanges this code + `APS_CLIENT_ID` + `APS_CLIENT_SECRET` for an Access Token and a Refresh Token via the APS Authentication API.
    5. The backend issues a short-lived token to the frontend (often stripped of write permissions and scoped strictly for the Viewer).
*   **Security Perspective:**
    *   **Delegated Access:** The application can only access data that the specific logged-in user has permission to see in ACC. If a user loses access in ACC, they lose access in the app immediately.
    *   **No Password Access:** The application never sees, handles, or stores the user's Autodesk password.
    *   **Refresh Tokens:** The backend stores the refresh token securely (typically encrypted in session or DB) to maintain the session without re-prompting the user. Refresh tokens are never sent to the browser.
    *   **Frontend Token Downscoping:** The token sent to the frontend browser (for the APS Viewer) is deliberately requested with only `viewables:read` scope. Even if intercepted, this token cannot be used to modify data, download source files, or view projects the user isn't authorized for.

---

## 2. API Usage & Scenarios

The platform interacts with a specific subset of APS APIs.

### 2.1 Authentication API (`authentication/v2/`)
*   **Scenario:** Logging users in, renewing expired sessions, obtaining tokens for the backend to fetch data or translate models.
*   **Security:** Enforces OAuth 2.0. Handled exclusively server-side.

### 2.2 Data Management API (`data/v1/projects`, `hubs/v1/`)
*   **Scenario:** Navigating the ACC/BIM 360 folder structure. Fetching lists of projects, folders, and identifying the specific Revit/Navisworks files (`item` and `version` urns) the user selects for their dashboard.
*   **Security:** Requires 3-legged user tokens (scopes: `data:read`). Respects the user's ACC permissions. A user cannot query projects they are not invited to on the ACC portal.

### 2.3 Model Derivative API (`modelderivative/v2/designdata/`)
*   **Scenario:** Extracting metadata from the 3D models. When a model is selected, the backend uses this API to fetch the hierarchical tree of elements (walls, floors, pipes) and their specific properties (volume, material, cost codes) to populate the analytics dashboards.
*   **Security:** Analyzes pre-extracted metadata. Source files (e.g., the actual `.rvt` file) are not downloaded to the backend or frontend; only the derivative JSON metadata representations are fetched.

### 2.4 APS Viewer (Frontend Javascript SDK)
*   **Scenario:** Rendering the 3D model in the browser. The Viewer SDK requests SVF/SVF2 derivatives directly from Autodesk servers.
*   **Security:**
    *   The viewer requires a token to load the model. Our backend provides an endpoint (`/api/auth/token`) that issues a token specifically scoped to `viewables:read`.
    *   The 3D model geometry is streamed directly from Autodesk servers to the client browser over HTTPS. It does not pass through our backend, reducing load and preventing intermediate interception.

---

## 3. Top Security Controls & Configurations

When presenting to IT and InfoSec, highlight the following architectural guarantees:

1.  **Secret Isolation:** The `APS_CLIENT_SECRET` exists ONLY on the secure backend server. It is never compiled into the frontend code, stored in local storage, or transmitted to the client.
2.  **Principle of Least Privilege (Token Scoping):**
    *   Backend tokens request only the scopes necessary for background processing (e.g., `data:read`).
    *   Frontend Viewer tokens are generated specifically with `viewables:read`. If a malicious actor extracts the token from the browser console, they cannot use it to download the source Revit/CAD files or delete data.
3.  **CORS & Authorized Domains:** The APS App configuration inside the Autodesk Developer Portal restricts callback URLs to explicitly allowlisted domains (e.g., only `https://your-production-url.com/api/auth/callback` and `http://localhost:3000` for dev). This prevents authorization code interception attacks.
4.  **No Persistent Storage of Source Files:** The application does not store `.rvt`, `.dwg`, or `.nwd` files on its own servers. It only temporarily caches metadata required for the PowerBI/Analytics charts. The source of truth remains secure within Autodesk Construction Cloud.
5.  **HTTPS Enforcement:** All communication between the frontend, the backend, and Autodesk's servers is encrypted in transit using TLS 1.2+ via HTTPS.

---

### Summary Checklist for IT
- [x] Client Secret is secured via Environment Variables.
- [x] Public tokens are stripped of write/download permissions (`viewables:read` only).
- [x] Application relies on ACC native permissions (users only see what their Autodesk account permits).
- [x] Application does not store user passwords.
- [x] Authorized redirect URIs strictly match the deployed environment.
