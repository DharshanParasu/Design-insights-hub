import apsService from './apsService';
import offlineSyncQueue from './offlineSyncQueue';

const STORAGE_KEY = 'analytical_hub_dashboards';
const CLOUD_FOLDER_NAME = '.analytical-hub';
const INDEX_FILE_NAME = 'dashboards-index.json';

// Migration helper: converts legacy flat dashboards to multi-page format
const migrateDashboard = (dashboard) => {
    if (!dashboard) return dashboard;
    // Already migrated
    if (dashboard.pages && Array.isArray(dashboard.pages)) return dashboard;
    // Legacy format: flat components/layout → wrap into a default page
    const defaultPage = {
        id: `page-${Date.now()}`,
        name: 'Page 1',
        components: dashboard.components || [],
        layout: dashboard.layout || []
    };
    const migrated = {
        ...dashboard,
        activePageId: defaultPage.id,
        pages: [defaultPage]
    };
    // Remove legacy top-level keys
    delete migrated.components;
    delete migrated.layout;
    return migrated;
};

export const storageService = {
    // --- Projects ---
    getProjects() {
        try {
            const data = localStorage.getItem('analytical_hub_projects');
            // Background sync with database API
            this.syncProjectsFromDb().catch(() => {});
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('Error loading projects:', error);
            return [];
        }
    },

    async syncProjectsFromDb() {
        try {
            const res = await fetch('/api/projects');
            if (res.ok) {
                const dbProjects = await res.json();
                if (Array.isArray(dbProjects) && dbProjects.length > 0) {
                    const local = (() => {
                        try { return JSON.parse(localStorage.getItem('analytical_hub_projects')) || []; }
                        catch { return []; }
                    })();
                    const map = new Map();
                    local.forEach(p => map.set(p.id, p));
                    dbProjects.forEach(p => map.set(p.id, { ...map.get(p.id), ...p }));
                    const merged = Array.from(map.values());
                    localStorage.setItem('analytical_hub_projects', JSON.stringify(merged));
                    return merged;
                }
            }
        } catch (e) {
            // Offline or server not ready
        }
        return [];
    },

    getProject(id) {
        const projects = this.getProjects();
        return projects.find(p => p.id === id);
    },

    saveProject(project) {
        try {
            const projects = this.getProjects();
            const existingIndex = projects.findIndex(p => p.id === project.id);

            const updatedProject = {
                ...project,
                updatedAt: new Date().toISOString()
            };

            if (existingIndex >= 0) {
                projects[existingIndex] = updatedProject;
            } else {
                projects.push({
                    ...updatedProject,
                    createdAt: new Date().toISOString()
                });
            }

            localStorage.setItem('analytical_hub_projects', JSON.stringify(projects));

            // Hybrid: sync to backend DB with offline fallback queue
            offlineSyncQueue.sendWithFallback('/api/projects', 'POST', updatedProject);

            return updatedProject;
        } catch (error) {
            console.error('Error saving project:', error);
            throw error;
        }
    },

    deleteProject(id) {
        try {
            const projects = this.getProjects();
            const filtered = projects.filter(p => p.id !== id);
            localStorage.setItem('analytical_hub_projects', JSON.stringify(filtered));

            // Also delete associated dashboards
            const dashboards = this.getAllDashboards();
            const filteredDashboards = dashboards.filter(d => d.projectId !== id);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredDashboards));

            // Hybrid: delete from backend DB with offline fallback queue
            offlineSyncQueue.sendWithFallback(`/api/projects/${id}`, 'DELETE');

            return true;
        } catch (error) {
            console.error('Error deleting project:', error);
            return false;
        }
    },

    // --- Dashboards ---

    // Get all dashboards (internal use)
    getAllDashboards() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            const dashboards = data ? JSON.parse(data) : [];
            return dashboards.map(migrateDashboard);
        } catch (error) {
            console.error('Error loading dashboards:', error);
            return [];
        }
    },

    // Get dashboards for a specific project
    getDashboardsByProject(projectId) {
        const dashboards = this.getAllDashboards();
        return dashboards.filter(d => d.projectId === projectId);
    },

    // Get dashboard by ID (auto-migrates legacy format)
    getDashboard(id) {
        const dashboards = this.getAllDashboards();
        return dashboards.find(d => d.id === id);
    },

    // Save dashboard
    createDashboard(projectId, name, description) {
        // Validation
        if (!name || !name.trim()) {
            throw new Error('Dashboard name is required');
        }

        const dashboards = this.getDashboardsByProject(projectId);
        const duplicate = dashboards.find(d =>
            d.name.toLowerCase() === name.trim().toLowerCase()
        );

        if (duplicate) {
            throw new Error(`A dashboard named "${name}" already exists in this project.`);
        }

        // Default Content
        const defaultViewer = {
            id: `viewer-${crypto.randomUUID()}`,
            type: 'viewer',
            config: { title: '3D Viewer' }
        };
        const defaultPage = {
            id: `page-${crypto.randomUUID()}`,
            name: 'Page 1',
            components: [defaultViewer],
            layout: [{ i: defaultViewer.id, x: 0, y: 0, w: 6, h: 4 }]
        };

        const newDashboard = {
            id: crypto.randomUUID(),
            projectId,
            name: name.trim(),
            description: description || '',
            pages: [defaultPage],
            activePageId: defaultPage.id,
            projectData: {
                model: null,
                sources: {},
                calculations: [],
                validationRules: [],
                schemaConfig: { properties: {} }
            },
            thumbnail: '🏗️',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        dashboards.push(newDashboard);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dashboards));

        // Hybrid: sync to DB with offline fallback queue
        offlineSyncQueue.sendWithFallback('/api/dashboards', 'POST', newDashboard);

        return newDashboard;
    },

    saveDashboard(dashboard) {
        try {
            const dashboards = this.getAllDashboards();
            const existingIndex = dashboards.findIndex(d => d.id === dashboard.id);

            const updatedDashboard = {
                ...dashboard,
                updatedAt: new Date().toISOString()
            };

            if (existingIndex >= 0) {
                dashboards[existingIndex] = updatedDashboard;
            } else {
                dashboards.push({
                    ...updatedDashboard,
                    createdAt: new Date().toISOString()
                });
            }

            localStorage.setItem(STORAGE_KEY, JSON.stringify(dashboards));

            // Hybrid: sync to DB with offline fallback queue
            offlineSyncQueue.sendWithFallback('/api/dashboards', 'POST', updatedDashboard);

            return updatedDashboard;
        } catch (error) {
            console.error('Error saving dashboard:', error);
            throw error;
        }
    },

    // Delete dashboard
    deleteDashboard(id) {
        try {
            const dashboards = this.getAllDashboards();
            const filtered = dashboards.filter(d => d.id !== id);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));

            // Hybrid: delete from DB with offline fallback queue
            offlineSyncQueue.sendWithFallback(`/api/dashboards/${id}`, 'DELETE');

            return true;
        } catch (error) {
            console.error('Error deleting dashboard:', error);
            return false;
        }
    },

    // Create sample dashboards (for demo)
    createSampleDashboards() {
        // Ensure a default project exists for samples
        const projects = this.getProjects();
        let sampleProjectId = 'sample-project-1';

        if (!projects.some(p => p.id === sampleProjectId)) {
            this.saveProject({
                id: sampleProjectId,
                name: 'Sample ACC Project',
                hubId: 'mock-hub',
                hubName: 'Mock Hub',
                accProjectId: 'mock-project',
                thumbnail: '🏗️'
            });
        }

        const samples = [
            {
                id: 'sample-1',
                projectId: sampleProjectId,
                name: 'Construction Analytics',
                description: 'Building component analysis from BIM model',
                components: [
                    { type: 'viewer', id: 'viewer-1', config: {} },
                    { type: 'pie', id: 'pie-1', config: { title: 'Materials Distribution' } },
                    { type: 'bar', id: 'bar-1', config: { title: 'Cost by Category' } }
                ],
                thumbnail: '🏗️',
                createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 'sample-2',
                projectId: sampleProjectId,
                name: 'Project Timeline',
                description: 'Schedule and progress tracking',
                components: [
                    { type: 'line', id: 'line-1', config: { title: 'Progress Over Time' } },
                    { type: 'kpi', id: 'kpi-1', config: { title: 'Completion %' } },
                    { type: 'kpi', id: 'kpi-2', config: { title: 'Days Remaining' } }
                ],
                thumbnail: '📈',
                createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
                id: 'sample-3',
                projectId: sampleProjectId,
                name: 'Resource Allocation',
                description: 'Team and equipment utilization',
                components: [
                    { type: 'bar', id: 'bar-2', config: { title: 'Resource Usage' } },
                    { type: 'table', id: 'table-1', config: { title: 'Resource Details' } }
                ],
                thumbnail: '👥',
                createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
                updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
            }
        ];

        // Only create samples if no dashboards exist
        const existing = this.getAllDashboards();
        if (existing.length === 0) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(samples));
        }
    },

    // --- Cloud Sync ---

    async syncToCloud(localProjectId, accProjectId, hubId) {
        try {
            console.log(`Syncing dashboards for project ${localProjectId} (ACC: ${accProjectId}) to ACC...`);

            // 1. Find/Create the .analytical-hub folder
            const topFolders = await apsService.getTopFolders(hubId, accProjectId);
            const projectFiles = topFolders.find(f => f.attributes.displayName === 'Project Files');
            if (!projectFiles) throw new Error('Could not find Project Files folder');

            const cloudFolderId = await apsService.findOrCreateFolder(accProjectId, projectFiles.id, CLOUD_FOLDER_NAME);

            // 2. Prepare data
            const dashboards = this.getDashboardsByProject(localProjectId);
            const index = dashboards.map(d => {
                const safeName = d.name.replace(/[^a-z0-9]/gi, '-').toLowerCase();
                return {
                    id: d.id,
                    name: d.name,
                    fileName: `dashboard-${safeName}-${d.id}.json`,
                    updatedAt: d.updatedAt
                };
            });

            // 3. Upload Dashboards
            for (let i = 0; i < dashboards.length; i++) {
                const dashboard = dashboards[i];
                const fileName = index[i].fileName;
                // Check if file exists in folder to update vs create
                const folderContents = await apsService.getFolderContents(accProjectId, cloudFolderId);
                const existingItem = folderContents.find(item => item.attributes.displayName === fileName);

                const storageId = await apsService.createStorageObject(accProjectId, cloudFolderId, fileName);
                await apsService.uploadToSignedUrl(storageId, dashboard);

                if (existingItem) {
                    await apsService.createNewVersion(accProjectId, existingItem.id, fileName, storageId);
                } else {
                    await apsService.createFirstVersion(accProjectId, cloudFolderId, fileName, storageId);
                }
            }

            // 4. Upload Index
            const indexStorageId = await apsService.createStorageObject(accProjectId, cloudFolderId, INDEX_FILE_NAME);
            await apsService.uploadToSignedUrl(indexStorageId, index);

            const folderContents = await apsService.getFolderContents(accProjectId, cloudFolderId);
            const existingIndex = folderContents.find(item => item.attributes.displayName === INDEX_FILE_NAME);

            if (existingIndex) {
                await apsService.createNewVersion(accProjectId, existingIndex.id, INDEX_FILE_NAME, indexStorageId);
            } else {
                await apsService.createFirstVersion(accProjectId, cloudFolderId, INDEX_FILE_NAME, indexStorageId);
            }

            return true;
        } catch (error) {
            console.error('Cloud sync failed:', error);
            throw error;
        }
    },

    async loadFromCloud(localProjectId, accProjectId, hubId) {
        try {
            console.log(`Loading dashboards for project ${localProjectId} (ACC: ${accProjectId}) from ACC...`);

            // 1. Find the .analytical-hub folder
            const topFolders = await apsService.getTopFolders(hubId, accProjectId);
            const projectFiles = topFolders.find(f => f.attributes.displayName === 'Project Files');
            if (!projectFiles) return [];

            const contents = await apsService.getFolderContents(accProjectId, projectFiles.id);
            const cloudFolder = contents.find(f => f.attributes.displayName === CLOUD_FOLDER_NAME);
            if (!cloudFolder) return [];

            // 2. Get the Index
            const folderContents = await apsService.getFolderContents(accProjectId, cloudFolder.id);
            const indexFile = folderContents.find(f => f.attributes.displayName === INDEX_FILE_NAME);
            if (!indexFile) return [];

            // Download index
            const indexData = await apsService.getFileContent(accProjectId, indexFile.relationships.tip.data.id);
            const decoder = new TextDecoder();
            const index = JSON.parse(decoder.decode(indexData));

            // 3. Download each dashboard
            const remoteDashboards = [];
            for (const item of index) {
                // Compatibility check: index might have old-style filenames or new ones
                const targetFileName = item.fileName || `dashboard-${item.id}.json`;
                const fileItem = folderContents.find(f => f.attributes.displayName === targetFileName);
                if (fileItem) {
                    const dashData = await apsService.getFileContent(accProjectId, fileItem.relationships.tip.data.id);
                    const dashboard = JSON.parse(decoder.decode(dashData));
                    remoteDashboards.push(dashboard);
                }
            }

            // 4. Merge with local
            const localDashboards = this.getAllDashboards();
            const otherDashboards = localDashboards.filter(d => d.projectId !== localProjectId);

            const merged = [...otherDashboards, ...remoteDashboards];
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));

            return remoteDashboards;
        } catch (error) {
            console.error('Cloud load failed:', error);
            throw error;
        }
    }
};
