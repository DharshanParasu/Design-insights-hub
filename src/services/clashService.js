/**
 * Clash Service
 * Parses Navisworks XML clash reports and (Phase 2) fetches from ACC Model Coordination API.
 * 
 * Navisworks XML structure:
 *   <clashdoc>
 *     <clashtests>
 *       <clashtest name="..." status="..." test1="..." test2="...">
 *         <clashresults>
 *           <clashresult guid="..." name="..." status="new|active|reviewed|approved" distance="..." ...>
 *             <clashobjects>
 *               <clashobject><objectattribute name="smarttag">GUID1</objectattribute></clashobject>
 *               <clashobject><objectattribute name="smarttag">GUID2</objectattribute></clashobject>
 *             </clashobjects>
 *           </clashresult>
 *         </clashresults>
 *       </clashtest>
 *     </clashtests>
 *   </clashdoc>
 */

const STATUS_COLORS = {
    new: '#60a5fa',       // Blue
    active: '#f87171',    // Red
    reviewed: '#fbbf24',  // Amber
    approved: '#4ade80',  // Green
};

const STATUS_LABELS = {
    new: 'New',
    active: 'Active',
    reviewed: 'Reviewed',
    approved: 'Approved',
};

class ClashService {

    /**
     * Parse a Navisworks XML clash report string into a normalized clash data object.
     * @param {string} xmlString - Raw XML content from a Navisworks XML export.
     * @returns {{ clashes: Array, tests: Array, summary: object }}
     */
    parseNavisworksXML(xmlString) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlString, 'application/xml');

        const parseError = doc.querySelector('parsererror');
        if (parseError) {
            throw new Error('Invalid XML file. Please export a valid Navisworks Clash Detective XML report.');
        }

        const clashTests = Array.from(doc.querySelectorAll('clashtest'));
        if (clashTests.length === 0) {
            // Try nwf format
            const allClashes = doc.querySelectorAll('clash');
            if (allClashes.length === 0) {
                throw new Error('No clash tests found. Ensure you export from Clash Detective in XML format.');
            }
        }

        const tests = [];
        const clashes = [];
        let idCounter = 0;

        for (const test of clashTests) {
            const testName = test.getAttribute('name') || 'Unnamed Test';
            const selectionAName = test.getAttribute('test1') || 'Selection A';
            const selectionBName = test.getAttribute('test2') || 'Selection B';

            const testClashes = [];
            const clashResults = test.querySelectorAll('clashresult');

            for (const result of clashResults) {
                const status = (result.getAttribute('status') || 'active').toLowerCase();
                const guids = this._extractGuids(result);

                const clash = {
                    id: result.getAttribute('guid') || `clash-${idCounter++}`,
                    name: result.getAttribute('name') || `Clash ${idCounter}`,
                    status,
                    distance: parseFloat(result.getAttribute('distance') || '0').toFixed(3),
                    testName,
                    selectionAName,
                    selectionBName,
                    element1Guid: guids[0] || null,
                    element2Guid: guids[1] || null,
                    statusColor: STATUS_COLORS[status] || STATUS_COLORS.active,
                    statusLabel: STATUS_LABELS[status] || 'Active',
                    // Try to get any other useful attributes
                    clashPoint: this._extractClashPoint(result),
                };

                testClashes.push(clash);
                clashes.push(clash);
            }

            tests.push({
                name: testName,
                selectionAName,
                selectionBName,
                total: testClashes.length,
                active: testClashes.filter(c => c.status === 'active' || c.status === 'new').length,
                reviewed: testClashes.filter(c => c.status === 'reviewed').length,
                approved: testClashes.filter(c => c.status === 'approved').length,
            });
        }

        const summary = {
            total: clashes.length,
            new: clashes.filter(c => c.status === 'new').length,
            active: clashes.filter(c => c.status === 'active').length,
            reviewed: clashes.filter(c => c.status === 'reviewed').length,
            approved: clashes.filter(c => c.status === 'approved').length,
            testCount: tests.length,
        };

        return { clashes, tests, summary };
    }

    /**
     * Build a thematic color map of { hexColor: [element_guid, ...] } for Revit Bridge sync.
     * @param {Array} clashes - Parsed clash array
     * @param {object} viewer - APS viewer instance (used to map GUIDs to dbIds)
     */
    async buildThematicColorMap(clashes, viewer) {
        if (!viewer || !viewer.model) return {};

        // Get the external ID mapping once
        const externalIdMapping = await new Promise((resolve, reject) => {
            viewer.model.getExternalIdMapping(resolve, reject);
        });

        // Invert the map: externalId -> dbId
        const externalIdToDbId = {};
        for (const [externalId, dbId] of Object.entries(externalIdMapping)) {
            externalIdToDbId[externalId] = dbId;
        }

        const colorMap = {}; // { hexColor: Set<dbId> }

        for (const clash of clashes) {
            const color = clash.statusColor;
            if (!colorMap[color]) colorMap[color] = new Set();

            if (clash.element1Guid) {
                const dbId = externalIdToDbId[clash.element1Guid];
                if (dbId) colorMap[color].add(dbId);
            }
            if (clash.element2Guid) {
                const dbId = externalIdToDbId[clash.element2Guid];
                if (dbId) colorMap[color].add(dbId);
            }
        }

        // Convert Sets to Arrays
        const result = {};
        for (const [color, dbIds] of Object.entries(colorMap)) {
            result[color] = Array.from(dbIds);
        }
        return result;
    }

    /**
     * Apply thematic colors to the viewer for the given clashes.
     */
    async applyClashColorsToViewer(viewer, clashes) {
        if (!viewer || !viewer.model) return;

        const colorMap = await this.buildThematicColorMap(clashes, viewer);
        viewer.clearThemingColors();

        const statusToVector = {
            '#60a5fa': new window.THREE.Vector4(0.38, 0.65, 0.98, 0.85), // Blue - New
            '#f87171': new window.THREE.Vector4(0.97, 0.44, 0.44, 0.85), // Red - Active
            '#fbbf24': new window.THREE.Vector4(0.98, 0.75, 0.14, 0.85), // Amber - Reviewed
            '#4ade80': new window.THREE.Vector4(0.29, 0.87, 0.50, 0.85), // Green - Approved
        };

        for (const [color, dbIds] of Object.entries(colorMap)) {
            const vector = statusToVector[color];
            if (vector) {
                dbIds.forEach(id => viewer.setThemingColor(id, vector));
            }
        }

        return colorMap;
    }

    /** Extract element GUIDs from a clashresult node */
    _extractGuids(resultNode) {
        const guids = [];
        const objects = resultNode.querySelectorAll('clashobject');
        for (const obj of objects) {
            // Try smarttag attribute which holds the element GUID
            const smartTag = obj.querySelector('objectattribute[name="smarttag"]');
            if (smartTag) {
                guids.push(smartTag.textContent.trim());
                continue;
            }
            // Fallback: any text content that looks like a GUID
            const attrs = obj.querySelectorAll('objectattribute');
            for (const attr of attrs) {
                const text = attr.textContent.trim();
                if (text.length >= 20) { // GUIDs are long strings
                    guids.push(text);
                    break;
                }
            }
        }
        return guids;
    }

    /** Extract the clash point coordinates */
    _extractClashPoint(resultNode) {
        const point = resultNode.querySelector('clashpoint pos3f');
        if (!point) return null;
        return {
            x: parseFloat(point.getAttribute('x') || 0),
            y: parseFloat(point.getAttribute('y') || 0),
            z: parseFloat(point.getAttribute('z') || 0),
        };
    }

    /** Get the color for a given status string */
    getStatusColor(status) {
        return STATUS_COLORS[status?.toLowerCase()] || STATUS_COLORS.active;
    }
}

export const clashService = new ClashService();
export default clashService;
