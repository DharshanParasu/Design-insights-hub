import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Draggable from 'react-draggable';
import { X, Camera, Wand2, Download, RotateCcw, ChevronRight, Image as ImageIcon, Sparkles } from 'lucide-react';
import nanoBanaService from '../../services/nanoBanaService';

const AIRenderOverlay = ({ onCapture, isOpen, onClose }) => {
    const [step, setStep] = useState('prompt'); // 'prompt' | 'processing' | 'result'
    const [prompt, setPrompt] = useState('');
    const [style, setStyle] = useState('photorealistic');
    const [snapshot, setSnapshot] = useState(null);
    const [resultImage, setResultImage] = useState(null);
    const [error, setError] = useState(null);
    const nodeRef = useRef(null);

    const styles = [
        { id: 'photorealistic', label: 'Photorealistic', icon: '📸' },
        { id: 'watercolor', label: 'Watercolor', icon: '🎨' },
        { id: 'blueprint', label: 'Blueprint', icon: '📐' },
        { id: 'cyberpunk', label: 'Cyberpunk', icon: '🌃' },
        { id: 'sketch', label: 'Hand Sketch', icon: '✏️' }
    ];

    const handleCaptureAndProcess = async () => {
        if (!prompt.trim()) {
            setError("Please enter a prompt first.");
            return;
        }

        setError(null);
        setStep('processing');

        try {
            // 1. Capture the current view from the parent
            const imageBase64 = await onCapture();
            setSnapshot(imageBase64);

            // 2. Send to Nano Bana
            const result = await nanoBanaService.generateRender(imageBase64, prompt, style);

            setResultImage(result.imageUrl);
            setStep('result');
        } catch (err) {
            setError(err.message);
            setStep('prompt');
        }
    };

    const handleReset = () => {
        setStep('prompt');
        setResultImage(null);
        setSnapshot(null);
        setError(null);
    };

    if (!isOpen) return null;

    return (
        <Draggable nodeRef={nodeRef} handle=".drag-handle" bounds="parent">
            <motion.div
                ref={nodeRef}
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                style={{
                    position: 'absolute',
                    top: '20px',
                    right: '20px',
                    width: '320px',
                    background: 'rgba(15, 23, 42, 0.9)',
                    backdropFilter: 'blur(16px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '16px',
                    zIndex: 2000,
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                    color: 'white',
                    overflow: 'hidden'
                }}
            >
                {/* Header */}
                <div className="drag-handle" style={{
                    padding: '12px 16px',
                    background: 'rgba(56, 189, 248, 0.1)',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'grab'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Sparkles size={16} className="text-sky-400" />
                        <span style={{ fontSize: '12px', fontWeight: '800', letterSpacing: '0.05em' }}>NANO BANA RENDER</span>
                    </div>
                    <button onClick={onClose} className="hover:text-red-400 transition-colors">
                        <X size={16} />
                    </button>
                </div>

                <div style={{ padding: '20px' }}>
                    {step === 'prompt' && (
                        <div className="space-y-4">
                            <div>
                                <label style={{ fontSize: '10px', color: 'var(--color-text-muted)', fontWeight: 'bold', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>
                                    Visual Prompt
                                </label>
                                <textarea
                                    value={prompt}
                                    onChange={(e) => setPrompt(e.target.value)}
                                    placeholder="Describe your vision (e.g. realistic morning light, steel and glass materials)..."
                                    style={{
                                        width: '100%',
                                        height: '80px',
                                        background: 'rgba(0,0,0,0.3)',
                                        border: '1px solid rgba(255,255,255,0.1)',
                                        borderRadius: '8px',
                                        padding: '12px',
                                        fontSize: '13px',
                                        color: 'white',
                                        resize: 'none',
                                        outline: 'none'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: '10px', color: 'var(--color-text-muted)', fontWeight: 'bold', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>
                                    Style Preset
                                </label>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                    {styles.map(s => (
                                        <button
                                            key={s.id}
                                            onClick={() => setStyle(s.id)}
                                            style={{
                                                padding: '6px 12px',
                                                borderRadius: '20px',
                                                fontSize: '11px',
                                                background: style === s.id ? 'var(--color-primary)' : 'rgba(255,255,255,0.05)',
                                                color: style === s.id ? 'black' : 'white',
                                                border: '1px solid rgba(255,255,255,0.1)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px',
                                                transition: 'all 0.2s'
                                            }}
                                        >
                                            <span>{s.icon}</span>
                                            {s.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {error && (
                                <div style={{ color: '#ef4444', fontSize: '11px', background: 'rgba(239, 68, 68, 0.1)', padding: '8px', borderRadius: '4px' }}>
                                    {error}
                                </div>
                            )}

                            <button
                                onClick={handleCaptureAndProcess}
                                disabled={!prompt.trim()}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    borderRadius: '8px',
                                    background: 'var(--color-primary)',
                                    color: 'black',
                                    fontWeight: 'bold',
                                    fontSize: '13px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px'
                                }}
                                className="hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                            >
                                <Camera size={18} />
                                CAPTURE & RENDER
                            </button>
                        </div>
                    )}

                    {step === 'processing' && (
                        <div style={{ padding: '40px 0', textAlign: 'center' }}>
                            <motion.div
                                animate={{
                                    scale: [1, 1.1, 1],
                                    rotate: [0, 180, 360]
                                }}
                                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                                style={{ margin: '0 auto 20px', width: '48px', height: '48px', color: 'var(--color-primary)' }}
                            >
                                <Wand2 size={48} />
                            </motion.div>
                            <h3 style={{ fontSize: '14px', fontWeight: 'bold' }}>Nano Bana is Rendering...</h3>
                            <p style={{ fontSize: '11px', color: 'var(--color-text-muted)', marginTop: '8px' }}>
                                Capturing your view and applying {style} style.
                            </p>
                        </div>
                    )}

                    {step === 'result' && (
                        <div className="space-y-4">
                            <div style={{
                                position: 'relative',
                                borderRadius: '12px',
                                overflow: 'hidden',
                                border: '1px solid rgba(255,255,255,0.2)',
                                background: '#000'
                            }}>
                                <img
                                    src={resultImage}
                                    alt="AI Render"
                                    style={{ width: '100%', height: '200px', objectFit: 'cover' }}
                                />
                                <div style={{
                                    position: 'absolute',
                                    bottom: 0,
                                    left: 0,
                                    right: 0,
                                    padding: '10px',
                                    background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
                                    fontSize: '11px'
                                }}>
                                    Generated: {style}
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                <button
                                    onClick={() => window.open(resultImage, '_blank')}
                                    style={{
                                        padding: '10px',
                                        borderRadius: '8px',
                                        background: 'rgba(255,255,255,0.1)',
                                        fontSize: '12px',
                                        fontWeight: 'bold',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px'
                                    }}
                                    className="hover:bg-white/20 transition-all"
                                >
                                    <Download size={16} /> DOWNLOAD
                                </button>
                                <button
                                    onClick={handleReset}
                                    style={{
                                        padding: '10px',
                                        borderRadius: '8px',
                                        background: 'rgba(255,255,255,0.1)',
                                        fontSize: '12px',
                                        fontWeight: 'bold',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px'
                                    }}
                                    className="hover:bg-white/20 transition-all"
                                >
                                    <RotateCcw size={16} /> NEW RENDER
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </motion.div>
        </Draggable>
    );
};

export default AIRenderOverlay;
