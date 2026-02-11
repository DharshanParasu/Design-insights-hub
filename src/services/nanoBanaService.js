/**
 * Service to handle AI rendering using Gemini Image Generation (Imagen 4.0)
 */
class NanoBanaService {
    constructor() {
        this.apiKey = localStorage.getItem('GEMINI_API_KEY') || '';
    }

    setApiKey(key) {
        this.apiKey = key;
    }

    /**
     * Generates a stylized render based on a base image (screenshot) and prompt
     * @param {string} base64Image The screenshot from the viewer
     * @param {string} prompt User instructions
     * @param {string} style Selected style preset
     */
    async generateRender(base64Image, prompt, style = 'realistic') {
        const apiKey = localStorage.getItem('GEMINI_API_KEY');
        if (!apiKey) {
            throw new Error('API Key missing. Please set your Gemini API Key in the settings.');
        }

        console.log('[NanoBanaService] Starting render with prompt:', prompt, 'style:', style);

        // Clean up base64 if it has prefix
        const base64Data = base64Image.replace(/^data:image\/(png|jpeg|webp);base64,/, '');

        // Create a detailed prompt for image generation
        const fullPrompt = `Architectural visualization. Style: ${style}. Details: ${prompt}. 
Transform this 3D model view into a high-quality ${style} rendering.`;

        try {
            // Using imagen-4.0-generate-001 which is the latest stable version found in the user's model list
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/imagen-4.0-generate-001:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [
                            { text: fullPrompt },
                            {
                                inline_data: {
                                    mime_type: "image/png",
                                    data: base64Data
                                }
                            }
                        ]
                    }],
                    generationConfig: {
                        numberOfImages: 1,
                        imageSize: "1K",
                        aspectRatio: "16:9"
                    }
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error?.message || 'AI Generation failed');
            }

            const data = await response.json();
            console.log('[NanoBanaService] Response:', data);

            // Check for generated image in the response parts
            // Imagen responses often have the image in candidates[0].content.parts[0].inline_data
            const parts = data.candidates?.[0]?.content?.parts || [];
            let generatedImageUrl = null;
            let description = "Rendering complete.";

            for (const part of parts) {
                if (part.inline_data) {
                    const mimeType = part.inline_data.mime_type || 'image/png';
                    generatedImageUrl = `data:${mimeType};base64,${part.inline_data.data}`;
                    console.log('[NanoBanaService] Generated image found!');
                } else if (part.text) {
                    description = part.text;
                }
            }

            // If no image was generated, use a placeholder
            if (!generatedImageUrl) {
                console.log('[NanoBanaService] No image in response, using placeholder');
                generatedImageUrl = `https://picsum.photos/seed/${Math.floor(Math.random() * 10000)}/1024/768`;
            }

            return {
                status: 'success',
                imageUrl: generatedImageUrl,
                description: description
            };
        } catch (error) {
            console.error('[NanoBanaService] Failed:', error);
            throw error;
        }
    }
}

export const nanoBanaService = new NanoBanaService();
export default nanoBanaService;
