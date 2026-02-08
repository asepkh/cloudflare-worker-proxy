# Cloudflare Proxy

A simple HTTP proxy for Cloudflare Workers. Bypass CORS restrictions by proxying requests through Cloudflare's edge network.

Inspired by [vercel-proxy](https://github.com/TBXark/vercel-proxy).

## Features

- Simple URL-based proxying
- CORS headers automatically added
- Supports all HTTP methods (GET, POST, PUT, DELETE, PATCH, etc.)
- Preserves query parameters
- Serverless deployment on Cloudflare Workers
- Zero configuration required

## Deploy

### One-Click Deploy

[![Deploy to Cloudflare Workers](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/YOUR_USERNAME/cloudflare-proxy)

### Manual Deploy

1. Clone this repository:
```bash
git clone https://github.com/YOUR_USERNAME/cloudflare-proxy.git
cd cloudflare-proxy
```

2. Install dependencies:
```bash
npm install
```

3. Login to Cloudflare:
```bash
npx wrangler login
```

4. Deploy:
```bash
npm run deploy
```

## Usage

Prepend your worker URL to the target URL:

```
https://your-worker.workers.dev/https://example.com
```

### Examples

```javascript
// Simple GET request
fetch("https://your-worker.workers.dev/https://api.github.com/users/octocat")
  .then(res => res.json())
  .then(data => console.log(data));

// With query parameters
fetch("https://your-worker.workers.dev/https://httpbin.org/get?foo=bar&baz=qux")
  .then(res => res.json())
  .then(data => console.log(data));

// POST request with JSON body
fetch("https://your-worker.workers.dev/https://httpbin.org/post", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ hello: "world" })
})
  .then(res => res.json())
  .then(data => console.log(data));
```

### URL Format

```
https://your-worker.workers.dev/{target_url}
```

- With protocol: `https://your-worker.workers.dev/https://example.com/path`
- Without protocol (defaults to https): `https://your-worker.workers.dev/example.com/path`

## Development

Start local development server:

```bash
npm run dev
```

This will start a local server at `http://localhost:8787`.

## Configuration

Edit `wrangler.toml` to customize:

```toml
name = "cloudflare-proxy"
main = "src/index.ts"
compatibility_date = "2024-02-09"

# Add custom routes
# routes = [
#   { pattern = "proxy.example.com/*", zone_name = "example.com" }
# ]

# Environment variables
# [vars]
# ALLOWED_ORIGINS = "*"
```

## License

MIT
