export interface Env {
  ALLOWED_ORIGINS?: string;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Max-Age": "86400",
};

function handleOptions(request: Request): Response {
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
}

function extractTargetUrl(request: Request): URL | null {
  const url = new URL(request.url);
  let targetPath = url.pathname.slice(1); // Remove leading slash

  if (!targetPath) {
    return null;
  }

  // Handle URL without protocol (e.g., /example.com/path)
  if (!targetPath.startsWith("http://") && !targetPath.startsWith("https://")) {
    targetPath = "https://" + targetPath;
  }

  try {
    const targetUrl = new URL(targetPath);
    // Preserve query parameters
    url.searchParams.forEach((value, key) => {
      targetUrl.searchParams.append(key, value);
    });
    return targetUrl;
  } catch {
    return null;
  }
}

function createProxyRequest(request: Request, targetUrl: URL): Request {
  const headers = new Headers(request.headers);

  // Remove Cloudflare-specific headers
  headers.delete("cf-connecting-ip");
  headers.delete("cf-ipcountry");
  headers.delete("cf-ray");
  headers.delete("cf-visitor");
  headers.delete("x-forwarded-proto");
  headers.delete("x-real-ip");

  // Set the correct host header
  headers.set("Host", targetUrl.host);

  // Remove origin to avoid CORS issues on target
  headers.delete("Origin");

  return new Request(targetUrl.toString(), {
    method: request.method,
    headers,
    body: request.body,
    redirect: "follow",
  });
}

function createProxyResponse(response: Response): Response {
  const headers = new Headers(response.headers);

  // Add CORS headers
  Object.entries(corsHeaders).forEach(([key, value]) => {
    headers.set(key, value);
  });

  // Remove problematic headers
  headers.delete("content-security-policy");
  headers.delete("content-security-policy-report-only");
  headers.delete("x-frame-options");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function createErrorResponse(message: string, status: number = 400): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders,
    },
  });
}

function createHelpResponse(): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cloudflare Proxy</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 2rem;
      background: #0d1117;
      color: #c9d1d9;
    }
    h1 { color: #58a6ff; }
    code {
      background: #161b22;
      padding: 0.2rem 0.5rem;
      border-radius: 4px;
      font-family: 'SF Mono', Monaco, 'Courier New', monospace;
    }
    pre {
      background: #161b22;
      padding: 1rem;
      border-radius: 8px;
      overflow-x: auto;
    }
    .example { color: #7ee787; }
  </style>
</head>
<body>
  <h1>Cloudflare Proxy</h1>
  <p>A simple HTTP proxy running on Cloudflare Workers.</p>

  <h2>Usage</h2>
  <p>Append the target URL to this worker's URL:</p>
  <pre><code class="example">https://your-worker.workers.dev/https://example.com</code></pre>

  <h2>Examples</h2>
  <pre><code class="example"># Proxy a simple GET request
https://your-worker.workers.dev/https://api.github.com/users/octocat

# With query parameters
https://your-worker.workers.dev/https://httpbin.org/get?foo=bar

# Without protocol (defaults to https)
https://your-worker.workers.dev/example.com/path</code></pre>

  <h2>JavaScript Example</h2>
  <pre><code>fetch("https://your-worker.workers.dev/https://api.example.com/data")
  .then(res => res.json())
  .then(data => console.log(data));</code></pre>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html;charset=UTF-8",
      ...corsHeaders,
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return handleOptions(request);
    }

    // Extract target URL
    const targetUrl = extractTargetUrl(request);

    // Show help page if no target URL
    if (!targetUrl) {
      return createHelpResponse();
    }

    try {
      // Create and send proxy request
      const proxyRequest = createProxyRequest(request, targetUrl);
      const response = await fetch(proxyRequest);

      return createProxyResponse(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      return createErrorResponse(`Proxy error: ${message}`, 502);
    }
  },
};
