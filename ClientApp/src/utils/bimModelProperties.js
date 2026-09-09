/**
 * bimModelProperties.js
 * Standard BIM Model Properties, Categories & Values Catalog
 * 
 * Provides standard BIM parameters and values derived from industry BIM Execution Plans (BEP),
 * Autodesk Revit / IFC models, plus dynamic extraction from project model datasets.
 */
import { storageService } from '../services/storageService';

export const STANDARD_CATEGORIES = [
    'Walls', 'Doors', 'Windows', 'Floors', 'Ceilings', 'Roofs',
    'Structural Framing', 'Structural Columns', 'Structural Foundations', 'Rebar',
    'Ducts', 'Duct Fittings', 'Duct Accessories', 'Pipes', 'Pipe Fittings', 'Pipe Accessories',
    'Mechanical Equipment', 'Electrical Equipment', 'Lighting Fixtures', 'Plumbing Fixtures',
    'Air Terminals', 'Cable Trays', 'Conduits', 'Railings', 'Stairs',
    'Curtain Panels', 'Curtain Wall Mullions', 'Rooms', 'Spaces', 'Site', 'Topography',
    'Generic Models', 'Furniture', 'Specialty Equipment'
];

export const STANDARD_PROPERTIES = [
    'Category', 'Family Name', 'Type Name', 'Mark', 'Material', 'Comments',
    'Volume', 'Area', 'Length', 'Level', 'Phase Created', 'Phase Demolished',
    'System Name', 'System Classification', 'Fire Rating', 'Acoustic Rating',
    'Thermal Transmittance', 'Structural Usage', 'Workset', 'Discipline',
    'OmniClass Title', 'OmniClass Number', 'Uniclass Title', 'Uniclass Code',
    'Classification Code', 'Assembly Code', 'Keynote', 'Manufacturer', 'Model',
    'Asset Tag', 'Cost', 'Embodied Carbon'
];

/**
 * Standard default values found in real-world BIM models for standard properties
 */
export const BIM_PROPERTY_VALUES = {
    'Category': STANDARD_CATEGORIES,

    'Family Name': [
        'Basic Wall', 'Curtain Wall', 'Stacked Wall',
        'Single-Flush', 'Double-Flush', 'M_Door-Exterior-Double', 'M_Door-Passage-Single',
        'Fixed Window', 'Double-Hung Window', 'Casement Window',
        'M_Concrete-Round-Column', 'M_Concrete-Rectangular-Column', 'UC-Universal-Column',
        'UB-Universal-Beam', 'M_W-Wide-Flange', 'Concrete-Rectangular-Beam',
        'Standard Duct', 'Rectangular Duct', 'Round Duct', 'Oval Duct',
        'Standard Pipe', 'Carbon Steel Pipe', 'Copper Pipe', 'PVC Pipe',
        'Air Handling Unit', 'Rooftop Unit', 'Chiller - Water Cooled', 'Boiler',
        'Centrifugal Pump', 'In-Line Pump', 'VAV Unit - Parallel Fan Powered',
        'Diffuser - 600x600 Face', 'Linear Slot Diffuser', 'Return Grille',
        'Floor - Generic', 'Compound Ceiling', 'Standard Stair', 'Model Text',
        'Generic Model', 'Lighting Fixture - Recessed Troffer', 'Downlight - Recessed',
        'Lavatory', 'Water Closet', 'Sprinkler - Pendent', 'Sprinkler - Upright'
    ],

    'Type Name': [
        'Generic - 200mm', 'Generic - 150mm', 'Exterior - Brick on Block', 'Interior - 100mm Partition',
        'Interior - 70mm Metal Stud', 'Retaining - 300mm Concrete', 'Foundation - 400mm Concrete',
        '0915 x 2134mm', '1800 x 2100mm', '0800 x 2000mm', '1000 x 2100mm',
        '0610 x 1220mm', '0915 x 1525mm', '1220 x 1525mm',
        'UC 305x305x97', 'UC 254x254x73', 'UC 203x203x46',
        'UB 406x178x74', 'UB 457x152x60', 'UB 305x165x40',
        '600x600 Grid', '1200x600 Grid', 'Monolithic - 150mm',
        'Supply Air', 'Return Air', 'Exhaust Air', 'Standard', 'Default'
    ],

    'Level': [
        'Basement', 'Foundation Level', 'Ground Floor', 'Level 1', 'Level 2',
        'Level 3', 'Level 4', 'Level 5', 'Mezzanine', 'Roof', 'Parapet'
    ],

    'Phase Created': [
        'Existing', 'Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'New Construction', 'Demolition'
    ],

    'Phase Demolished': [
        'None', 'Existing', 'Phase 1', 'Phase 2', 'Phase 3', 'New Construction'
    ],

    'System Name': [
        'Supply Air', 'Return Air', 'Exhaust Air', 'Fresh Air',
        'Domestic Cold Water', 'Domestic Hot Water', 'Sanitary Sewer', 'Storm Drainage',
        'Fire Protection', 'Hydronic Supply', 'Hydronic Return', 'Condenser Water Supply'
    ],

    'System Classification': [
        'Supply Air', 'Return Air', 'Exhaust Air', 'Domestic Cold Water',
        'Domestic Hot Water', 'Sanitary', 'Storm', 'Fire Protection Wet', 'Hydronic Supply'
    ],

    'Material': [
        'Concrete - Cast-in-Place', 'Concrete - Precast', 'Steel - ASTM A992',
        'Structural Steel', 'Timber', 'Glass', 'Brick - Common', 'Gypsum Wall Board',
        'Aluminum', 'Copper', 'PVC', 'Mineral Wool Insulation', 'Metal Deck'
    ],

    'Fire Rating': [
        'Non-rated', '30', '40', '60', '90', '120', '180', '240',
        '30 min', '40 min', '60 min', '90 min', '120 min',
        'FR-30', 'FR-40', 'FR-60', 'FR-90', 'FR-120'
    ],

    'Acoustic Rating': [
        'Rw 35', 'Rw 40', 'Rw 45', 'Rw 50', 'Rw 55', 'STC 35', 'STC 45', 'STC 50', 'STC 55'
    ],

    'Structural Usage': [
        'Bearing', 'Non-bearing', 'Shear', 'Retaining', 'Lateral', 'Combined', 'Gravity'
    ],

    'Workset': [
        'Shared Levels and Grids', 'Workset1', 'Architecture', 'Structure',
        'Mechanical (HVAC)', 'Plumbing', 'Electrical', 'Core and Shell', 'Interior Fitout', 'Site'
    ],

    'Discipline': [
        'Architecture', 'Structure', 'Mechanical', 'Electrical', 'Plumbing', 'Civil', 'Fire Protection'
    ],

    'OmniClass Title': [
        'Walls', 'Doors', 'Windows', 'Floor Construction', 'Roof Construction',
        'Structural Framing', 'HVAC Distribution', 'Plumbing Fixtures and Equipment'
    ],

    'Uniclass Title': [
        'Wall and barrier elements', 'Door and window elements', 'Floor elements',
        'Roof elements', 'Frame elements', 'Piped supply systems', 'Ventilation systems'
    ]
};

/**
 * Extract model properties and unique values dynamically from project data,
 * merged with industry BIM standard values.
 * 
 * @param {string} projectId 
 * @returns {{ availableProperties: string[], propertyValuesMap: Object.<string, string[]> }}
 */
export function extractModelPropertiesAndValues(projectId) {
    const propsSet = new Set(STANDARD_PROPERTIES);
    const propValuesMap = {};

    // 1. Initialize with standard BIM values
    Object.entries(BIM_PROPERTY_VALUES).forEach(([prop, vals]) => {
        propValuesMap[prop] = new Set(vals);
    });

    try {
        // 2. Scan project data from storageService
        const proj = storageService.getProject(projectId);
        if (proj?.availableProperties && Array.isArray(proj.availableProperties)) {
            proj.availableProperties.forEach(p => propsSet.add(p));
        }

        // 3. Scan dashboards configured for this project
        const dashboards = storageService.getDashboardsByProject(projectId) || [];
        dashboards.forEach(d => {
            if (d.projectData?.availableProperties && Array.isArray(d.projectData.availableProperties)) {
                d.projectData.availableProperties.forEach(p => propsSet.add(p));
            }

            // Extract real unique values from masterData if present
            if (d.projectData?.masterData && Array.isArray(d.projectData.masterData)) {
                d.projectData.masterData.forEach(row => {
                    if (row && typeof row === 'object') {
                        Object.entries(row).forEach(([key, val]) => {
                            if (val !== undefined && val !== null && val !== '') {
                                propsSet.add(key);
                                if (!propValuesMap[key]) {
                                    propValuesMap[key] = new Set();
                                }
                                if (propValuesMap[key].size < 100) {
                                    propValuesMap[key].add(String(val).trim());
                                }
                            }
                        });
                    }
                });
            }
        });

        // 4. Scan localStorage for any cached model audit details
        const prefix = `dih_headless_audit_${projectId}_model_`;
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith(prefix)) {
                try {
                    const cached = JSON.parse(localStorage.getItem(key));
                    if (cached?.warnings?.highImpact) {
                        cached.warnings.highImpact.forEach(hi => {
                            if (hi.elements) {
                                hi.elements.forEach(el => {
                                    if (el.name) {
                                        if (!propValuesMap['Family Name']) propValuesMap['Family Name'] = new Set();
                                        propValuesMap['Family Name'].add(el.name.split(':')[0].trim());
                                    }
                                    if (el.level) {
                                        if (!propValuesMap['Level']) propValuesMap['Level'] = new Set();
                                        propValuesMap['Level'].add(el.level);
                                    }
                                });
                            }
                        });
                    }
                } catch {
                    // ignore JSON parse failures
                }
            }
        }
    } catch (err) {
        console.warn('[bimModelProperties] Failed to extract dynamic project properties:', err);
    }

    // Convert Sets to sorted Arrays
    const finalValuesMap = {};
    Object.entries(propValuesMap).forEach(([prop, set]) => {
        finalValuesMap[prop] = Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    });

    return {
        availableProperties: Array.from(propsSet).sort(),
        propertyValuesMap: finalValuesMap
    };
}
