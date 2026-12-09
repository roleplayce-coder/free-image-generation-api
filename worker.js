
export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        // Health check
        if (request.method === "GET" && url.pathname === "/health") {
            return json({
                status: "ok",
                service: "image-generation-api",
                primary_model: "flux-2-klein-9b",
                fallback_model: "flux-1-schnell"
            });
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
            const body = await request.json();
            const prompt = body.prompt;

            if (typeof prompt !== "string" || !prompt.trim()) {
                return json({ error: "A valid prompt is required" }, 400);
            }

            if (prompt.length > 2048) {
                return json({
                    error: "Prompt must be 2048 characters or fewer"
                }, 400);
            }

            const cleanPrompt = prompt.trim();

            // PRIMARY MODEL: FLUX.2 Klein 9B
            try {
                const form = new FormData();
                form.append("prompt", cleanPrompt);
                form.append("width", "1024");
                form.append("height", "1024");

                // Create multipart request with the correct boundary
                const formResponse = new Response(form);

                const result = await env.AI.run(
                    "@cf/black-forest-labs/flux-2-klein-9b",
                    {
                        multipart: {
                            body: formResponse.body,
                            contentType: formResponse.headers.get("content-type")
                        }
                    }
                );

                if (result && result.image) {
                    console.log("Image generated using FLUX.2 Klein 9B");
                    return imageResponse(result.image, "flux-2-klein-9b");
                }

                throw new Error("Klein 9B returned no image");

            } catch (primaryError) {
                console.error(
                    "Klein 9B failed. Trying fallback model:",
                    primaryError
                );
            }

            // FALLBACK MODEL: FLUX.1 Schnell
            try {
                const fallbackResult = await env.AI.run(
                    "@cf/black-forest-labs/flux-1-schnell",
                    {
                        prompt: cleanPrompt,
                        steps: 4
                    }
                );

                if (!fallbackResult || !fallbackResult.image) {
                    throw new Error("Schnell returned no image");
                }

                console.log("Image generated using FLUX.1 Schnell fallback");

                return imageResponse(
                    fallbackResult.image,
                    "flux-1-schnell"
                );

            } catch (fallbackError) {
                console.error("Both image models failed:", fallbackError);

                return json({
                    error: "Both image generation models failed. Please try again."
                }, 500);
            }

        } catch (err) {
            console.error("Image generation request failed:", err);

            return json({
                error: "Image generation failed. Please try again."
            }, 500);
        }
    },
};

// Convert base64 image into an HTTP image response
function imageResponse(base64Image, model) {
    const binary = atob(base64Image);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return new Response(bytes, {
        headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "no-store",
            "X-Image-Model": model
        }
    });
}

// JSON response helper
function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json"
        }
    });
}
