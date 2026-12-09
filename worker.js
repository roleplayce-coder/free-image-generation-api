
export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        // Health check
        if (request.method === "GET" && url.pathname === "/health") {
            return json({ status: "ok", service: "image-generation-api" });
        }

        // Only accept POST requests to /
        if (request.method !== "POST" || url.pathname !== "/") {
            return json({ error: "Not found or method not allowed" }, 404);
        }

        // Check API key configuration
        if (!env.API_KEY) {
            return json({ error: "API key is not configured" }, 500);
        }

        // Authenticate request
        const auth = request.headers.get("Authorization");

        if (auth !== `Bearer ${env.API_KEY}`) {
            return json({ error: "Unauthorized" }, 401);
        }

        try {
            // Read and validate request body
            const body = await request.json();
            const prompt = body.prompt;

            if (typeof prompt !== "string" || !prompt.trim()) {
                return json({ error: "A valid prompt is required" }, 400);
            }

            if (prompt.length > 2048) {
                return json({ error: "Prompt must be 2048 characters or fewer" }, 400);
            }

            // Generate image using Cloudflare Workers AI
            const result = await env.AI.run(
                "@cf/black-forest-labs/flux-1-schnell",
                {
                    prompt: prompt.trim(),
                    steps: 4
                }
            );

            // Convert the returned base64 image into binary data
            if (!result || !result.image) {
                throw new Error("The AI model returned no image");
            }

            const binary = atob(result.image);
            const bytes = new Uint8Array(binary.length);

            for (let i = 0; i < binary.length; i++) {
                bytes[i] = binary.charCodeAt(i);
            }

            return new Response(bytes, {
                headers: {
                    "Content-Type": "image/jpeg",
                    "Cache-Control": "no-store"
                }
            });

        } catch (err) {
            console.error("Image generation failed:", err);

            return json({
                error: "Image generation failed. Please try again."
            }, 500);
        }
    },
};

// Helper function for JSON responses
function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json"
        }
    });
}
