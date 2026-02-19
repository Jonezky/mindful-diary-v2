# Deployment Guide

## Quick Start

1. **Build the app:**
   ```bash
   npm run build
   ```

2. **Deploy the `dist` folder** to any static hosting service

## Important Requirements

### ✅ HTTPS is Required
**Service workers (PWA features) only work over HTTPS** (or localhost for development). Your hosting must support HTTPS.

### ✅ SPA Routing Configuration
Since this is a Single Page Application (SPA), you need to configure your server to serve `index.html` for all routes. This ensures client-side routing works correctly.

## Platform-Specific Instructions

### Vercel
No configuration needed! Vercel automatically handles SPA routing.

1. Connect your repository to Vercel
2. Build command: `npm run build`
3. Output directory: `dist`
4. Deploy!

### Netlify
Create a `netlify.toml` file (already included):

```toml
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

Then:
1. Connect your repository to Netlify
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Deploy!

### GitHub Pages
1. Build the app: `npm run build`
2. Deploy the `dist` folder contents to the `gh-pages` branch
3. Enable GitHub Pages in repository settings

**Note:** You'll need to update `vite.config.ts` base path if using a subdirectory:
```ts
export default defineConfig({
  base: '/your-repo-name/',
  // ... rest of config
})
```

### Apache (.htaccess)
If using Apache, use the included `.htaccess` file which handles:
- SPA routing (fallback to index.html)
- Service worker MIME types
- Gzip compression

### Nginx
Add this to your Nginx configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist;
    index index.html;

    # SPA routing - fallback to index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Service worker MIME type
    location ~* \.(js|mjs)$ {
        add_header Content-Type application/javascript;
    }

    # Cache static assets
    location ~* \.(jpg|jpeg|png|gif|ico|css|js|svg|woff|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### Cloudflare Pages
1. Connect your repository
2. Build command: `npm run build`
3. Output directory: `dist`
4. Cloudflare automatically handles SPA routing

### AWS S3 + CloudFront
1. Build: `npm run build`
2. Upload `dist` folder contents to S3 bucket
3. Configure CloudFront with:
   - Default root object: `index.html`
   - Custom error response: 404 → `/index.html` (200)
4. Enable HTTPS in CloudFront

## What Gets Built

The `npm run build` command creates a `dist` folder containing:
- `index.html` - Main HTML file
- `assets/` - JavaScript and CSS bundles
- `manifest.webmanifest` - PWA manifest (auto-generated)
- `sw.js` - Service worker file (auto-generated)
- `workbox-*.js` - Workbox service worker files
- `icon.svg`, `maskable-icon.svg` - App icons

## Testing Before Deployment

1. **Test the build locally:**
   ```bash
   npm run build
   npm run preview
   ```

2. **Verify PWA features:**
   - Open DevTools → Application → Service Workers (should see registered)
   - Check Application → Manifest (should show app details)
   - Test offline mode (DevTools → Network → Offline)

3. **Check HTTPS:**
   - Service workers won't work on HTTP (except localhost)
   - Ensure your hosting provides HTTPS

## Troubleshooting

### Service Worker Not Registering
- ✅ Ensure you're using HTTPS (or localhost)
- ✅ Check browser console for errors
- ✅ Verify `sw.js` is accessible at the root

### Routes Not Working (404 errors)
- ✅ Configure SPA fallback to `index.html`
- ✅ Check server configuration matches platform instructions above

### PWA Install Prompt Not Showing
- ✅ Must be served over HTTPS
- ✅ Must have valid manifest
- ✅ User must visit site at least once
- ✅ Some browsers require user interaction first

## Environment Variables

If you need environment variables, create a `.env.production` file:
```
VITE_API_URL=https://api.example.com
```

Access in code with `import.meta.env.VITE_API_URL`
