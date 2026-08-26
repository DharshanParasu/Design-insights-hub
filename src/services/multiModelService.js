/**
 * MultiModelService.js
 * 
 * A dedicated service responsible for extracting, flattening, and standardizing
 * property data across all models loaded within an Autodesk.Viewing.AggregatedView.
 * 
 * This ensures that before any external data joins happen, every element has a
 * consistent schema including `_sourceModelUrn`, `_sourceModelName`, and a unified
 * `_modelDbId`.
 */

class MultiModelService {

    /**
     * Extracts properties for all elements across all loaded models.
     * 
     * @param {Autodesk.Viewing.Viewer3D} viewer 
     * @param {string[]} propertyNames - List of property names to extract.
     * @returns {Promise<Array>} Flattened array of element property objects.
     */
    async extractAllModelData(viewer, propertyNames) {
        if (!viewer) return [];

        const models = viewer.getAllModels ? viewer.getAllModels() : (viewer.model ? [viewer.model] : []);
        if (!models || models.length === 0) return [];

        let allExtractedData = [];

        // Iterate through each loaded model
        for (const model of models) {
            const modelData = await this._extractDataForModel(model, propertyNames);
            allExtractedData = allExtractedData.concat(modelData);
        }

        return allExtractedData;
    }

    /**
     * Helper to extract data for a single model instance.
     * 
     * @param {Autodesk.Viewing.Model} model 
     * @param {string[]} propertyNames 
     * @returns {Promise<Array>} Array of element objects with composite IDs.
     */
    async _extractDataForModel(model, propertyNames) {
        // 1. Wait for instance tree to be available
        const instanceTree = await this._waitForInstanceTree(model);
        if (!instanceTree) {
            console.warn(`[MultiModelService] Timed out waiting for instance tree for model:`, model.getSeedUrn());
            return [];
        }

        return new Promise((resolve) => {
            // Extract model identifiers
            const modelUrn = model.getSeedUrn() || model.myData?.urn || 'unknown-urn';
            const modelName = model.getDocumentNode()?.name() || 'Model'; 

            const leafDbIds = [];
            instanceTree.enumNodeChildren(instanceTree.getRootId(), (dbId) => {
                if (instanceTree.getChildCount(dbId) === 0) {
                    leafDbIds.push(dbId);
                }
            }, true);

            if (leafDbIds.length === 0) {
                console.warn(`[MultiModelService] No leaf nodes found for model:`, modelUrn);
                return resolve([]);
            }

            console.log(`[MultiModelService] Extracting properties for ${leafDbIds.length} elements in model: ${modelName}`);

            model.getBulkProperties(leafDbIds, { propFilter: propertyNames, ignoreHidden: false }, (results) => {
                const standardizedData = results.map(res => {
                    const rowData = {
                        dbId: res.dbId, 
                        _modelDbId: `${modelUrn}-${res.dbId}`, 
                        _sourceModelUrn: modelUrn,
                        _sourceModelName: modelName,
                        name: res.name
                    };

                    if (res.properties) {
                        res.properties.forEach(prop => {
                            rowData[prop.displayName] = prop.displayValue;
                        });
                    }
                    return rowData;
                });
                resolve(standardizedData);
            }, (err) => {
                console.error(`[MultiModelService] getBulkProperties failed for model ${modelUrn}:`, err);
                resolve([]);
            });
        });
    }

    /**
     * Waits for the instance tree to be available on a model.
     * @param {Autodesk.Viewing.Model} model 
     * @returns {Promise<Autodesk.Viewing.InstanceTree|null>}
     */
    _waitForInstanceTree(model) {
        return new Promise((resolve) => {
            const tree = model.getInstanceTree();
            if (tree) return resolve(tree);

            const onGeometryLoaded = (event) => {
                if (event.model === model) {
                    model.viewer.removeEventListener(window.Autodesk.Viewing.GEOMETRY_LOADED_EVENT, onGeometryLoaded);
                    resolve(model.getInstanceTree());
                }
            };

            model.viewer.addEventListener(window.Autodesk.Viewing.GEOMETRY_LOADED_EVENT, onGeometryLoaded);

            // Safety timeout (60 seconds for large models)
            setTimeout(() => {
                model.viewer.removeEventListener(window.Autodesk.Viewing.GEOMETRY_LOADED_EVENT, onGeometryLoaded);
                resolve(model.getInstanceTree()); // Try one last time
            }, 60000);
        });
    }

    /**
     * Parses composite _modelDbId strings back into model-grouped integer dbIds.
     * @param {Autodesk.Viewing.Viewer3D} viewer 
     * @param {string[]} compositeIds 
     * @returns {Array<{ model: Autodesk.Viewing.Model, dbIds: number[] }>}
     */
    groupCompositeIds(viewer, compositeIds) {
        if (!viewer || !compositeIds || compositeIds.length === 0) return [];
        const models = viewer.getAllModels ? viewer.getAllModels() : (viewer.model ? [viewer.model] : []);
        const groups = new Map();

        compositeIds.forEach(cid => {
            const cidStr = String(cid);
            const lastDashIndex = cidStr.lastIndexOf('-');
            
            if (lastDashIndex === -1) {
                // Fallback for single model legacy ints
                const model = models[0];
                if (model) {
                    if (!groups.has(model)) groups.set(model, []);
                    groups.get(model).push(parseInt(cidStr));
                }
                return;
            }

            const urn = cidStr.substring(0, lastDashIndex);
            const dbId = parseInt(cidStr.substring(lastDashIndex + 1));

            const model = models.find(m => (m.getSeedUrn() || m.myData?.urn) === urn) || models[0];
            if (model) {
                if (!groups.has(model)) groups.set(model, []);
                groups.get(model).push(dbId);
            }
        });

        return Array.from(groups.entries()).map(([model, dbIds]) => ({ model, dbIds }));
    }

    /**
     * Applies selection and optionally isolation/fitToView across all models using composite IDs.
     */
    applySelection(viewer, compositeIds, isolate = true, fitToView = true) {
        if (!viewer) return;
        if (!compositeIds || compositeIds.length === 0) {
            viewer.clearSelection();
            if (isolate) viewer.isolate(0);
            if (fitToView) viewer.navigation.setRequestHomeView(true);
            return;
        }

        const groups = this.groupCompositeIds(viewer, compositeIds);
        
        // Multi-model selection requires using aggregate selection API
        const aggregateSelection = groups.map(g => ({ model: g.model, selection: g.dbIds }));
        
        viewer.clearSelection(); // Clear first
        viewer.setAggregateSelection(aggregateSelection);

        if (isolate) {
            viewer.isolate(0); // Clear isolation first
            groups.forEach(g => {
                viewer.isolate(g.dbIds, g.model);
            });
        }

        if (fitToView) {
            viewer.fitToView(compositeIds.map(c => parseInt(String(c).split('-').pop())), groups[0].model); 
            // Note: fitToView for multi-models is tricky, we use first model as fallback, or use viewer.fitToView(aggregateSelection) if supported by APS.
            // APS Viewer 7.x+ supports passing array of objects to fitToView!
            viewer.fitToView(aggregateSelection);
        }
    }

    /**
     * Applies thematic colors across all models using composite IDs.
     */
    applyThemingColors(viewer, colorMapWithCompositeIds) {
        if (!viewer) return;
        viewer.clearThemingColors();

        // colorMapWithCompositeIds format: { "#ff0000": ["urn-1", "urn-2"] }
        Object.entries(colorMapWithCompositeIds).forEach(([colorHex, compositeIds]) => {
            if (!compositeIds || compositeIds.length === 0) return;

            const r = parseInt(colorHex.slice(1, 3), 16) / 255;
            const g = parseInt(colorHex.slice(3, 5), 16) / 255;
            const b = parseInt(colorHex.slice(5, 7), 16) / 255;
            const vec4 = new window.THREE.Vector4(r, g, b, 0.7);

            const groups = this.groupCompositeIds(viewer, compositeIds);
            groups.forEach(g => {
                g.dbIds.forEach(id => {
                    viewer.setThemingColor(id, vec4, g.model, true);
                });
            });
        });
    }

}

export const multiModelService = new MultiModelService();
export default multiModelService;
