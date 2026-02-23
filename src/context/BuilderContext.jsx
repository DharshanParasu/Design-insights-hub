import { createContext, useContext, useState, useCallback } from 'react';

const BuilderContext = createContext(null);

export const BuilderProvider = ({ children }) => {
    const [builderState, setBuilderState] = useState({
        isActive: false,
        pages: [],
        activePageId: null,
        callbacks: {
            onPageSelect: null,
            onAddPage: null,
            onDeletePage: null,
            onSave: null,
            onPreview: null,
            onPublish: null,
            onAddComponent: null,
            onOpenSources: null,
            onOpenSettings: null,
            onExit: null,
        },
        activeTab: 'components', // 'components', 'datasources', 'settings'
    });

    const setBuilderActive = useCallback((isActive) => {
        setBuilderState(prev => ({ ...prev, isActive }));
    }, []);

    const setBuilderPages = useCallback((pages) => {
        setBuilderState(prev => ({ ...prev, pages }));
    }, []);

    const setActivePageId = useCallback((activePageId) => {
        setBuilderState(prev => ({ ...prev, activePageId }));
    }, []);

    const setBuilderCallbacks = useCallback((callbacks) => {
        setBuilderState(prev => ({
            ...prev,
            callbacks: { ...prev.callbacks, ...callbacks }
        }));
    }, []);

    const setBuilderActiveTab = useCallback((activeTab) => {
        setBuilderState(prev => ({ ...prev, activeTab }));
    }, []);

    const resetBuilder = useCallback(() => {
        setBuilderState({
            isActive: false,
            pages: [],
            activePageId: null,
            callbacks: {
                onPageSelect: null,
                onAddPage: null,
                onDeletePage: null,
                onSave: null,
                onPreview: null,
                onPublish: null,
                onAddComponent: null,
                onOpenSources: null,
                onOpenSettings: null,
                onExit: null,
            },
            activeTab: 'components'
        });
    }, []);

    return (
        <BuilderContext.Provider value={{
            ...builderState,
            setBuilderActive,
            setBuilderPages,
            setActivePageId,
            setBuilderCallbacks,
            setBuilderActiveTab,
            resetBuilder,
        }}>
            {children}
        </BuilderContext.Provider>
    );
};

export const useBuilder = () => {
    const context = useContext(BuilderContext);
    if (!context) {
        // Return default values if not within provider
        return {
            isActive: false,
            pages: [],
            activePageId: null,
            callbacks: {},
            setBuilderActive: () => { },
            setBuilderPages: () => { },
            setActivePageId: () => { },
            setBuilderCallbacks: () => { },
            resetBuilder: () => { },
        };
    }
    return context;
};

export default BuilderContext;
