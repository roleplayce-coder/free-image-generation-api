# Cloudflare AI Image Generation API

A lightweight, authenticated image-generation API powered by Cloudflare Workers AI.

Generate images using FLUX.2 Klein 9B, with FLUX.1 Schnell configured as an automatic fallback.

## Features

- AI image generation through Cloudflare Workers AI.
- FLUX.2 Klein 9B as the primary model.
- FLUX.1 Schnell as the fallback model.
- Bearer token authentication.
- JSON-based API requests.
- JPEG image responses.
- Health-check endpoint.
- No separate backend server required.

## Live API

**Base URL**

`https://cloudflare-image-generation-api.roleplayce.workers.dev`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Check API status |
| POST | `/` | Generate an image |

## Authentication

All image-generation requests require an API key.

Include your key in the request header:

```http
Authorization: Bearer YOUR_API_KEY
```

Never expose your API key in public repositories, frontend code, or screenshots.

## Generate an Image

### Request

**POST** `/`

Content-Type: `application/json`

```json
{
  "prompt": "A futuristic city at sunset, cinematic lighting, highly detailed digital art"
}
```

### Example using Python

```python
import urllib.request
from getpass import getpass

API_URL = "https://cloudflare-image-generation-api.roleplayce.workers.dev/"

api_key = getpass("Enter API key: ")
prompt = input("Enter image prompt: ")

request = urllib.request.Request(
    API_URL,
    data=__import__("json").dumps({
        "prompt": prompt
    }).encode("utf-8"),
    headers={
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "User-Agent": "image-generation-api-client/1.0"
    },
    method="POST"
)

with urllib.request.urlopen(request, timeout=180) as response:
    image_data = response.read()

with open("generated_image.jpg", "wb") as image:
    image.write(image_data)

print("Image saved successfully!")
```

The API returns the generated image as JPEG binary data.

## AI Models

| Model | Purpose |
|---|---|
| FLUX.2 Klein 9B | Primary image-generation model |
| FLUX.1 Schnell | Automatic fallback |

If the primary model fails, the Worker attempts generation using the fallback model.

## Health Check

**GET** `/health`

Example:

```bash
curl https://cloudflare-image-generation-api.roleplayce.workers.dev/health
```

Expected response:

```json
{
  "status": "ok",
  "service": "image-generation-api",
  "primary_model": "flux-2-klein-9b",
  "fallback_model": "flux-1-schnell"
}
```

## Deployment

This project uses Cloudflare Workers and Workers AI.

### Requirements

- A Cloudflare account.
- Node.js and npm.
- Wrangler CLI.
- Cloudflare Workers AI access.

### Install and authenticate

```bash
npm install -D wrangler
npx wrangler login
```

### Configure the API secret

```bash
npx wrangler secret put API_KEY
```

Enter a strong, private API key when prompted.

### Deploy

```bash
npx wrangler deploy
```

## Configuration

The project uses `wrangler.jsonc` to configure the Worker and its Workers AI binding.

Keep the AI binding configured as:

```json
{
  "ai": {
    "binding": "AI"
  }
}
```

## Error Responses

| HTTP status | Meaning |
|---|---|
| 400 | Invalid or missing prompt |
| 401 | Invalid API key |
| 404 | Unknown endpoint |
| 500 | Configuration or image-generation failure |

## Usage and Pricing

Image generation consumes Cloudflare Workers AI resources. Usage limits and model pricing depend on your Cloudflare account and selected model.

Check the current Cloudflare Workers AI pricing before using the API at scale.

## Security

- API authentication is enforced by the Worker.
- API keys are stored as Cloudflare Worker secrets.
- Never commit API keys to GitHub.
- Use HTTPS for API requests.

## License

Check the original repository's license before redistributing or relicensing this fork.

---

**Built with Cloudflare Workers AI.**
