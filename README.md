# applets

SvelteKit applets hosted on GitHub Pages at https://jaduruch.github.io/applets/.

## Development

Use Node.js 26.13 or newer (required by the locked compute-engine dependency).

```sh
npm ci
npm run dev
```

## GitHub Pages

In the repository settings, open **Pages** and set **Source** to **GitHub Actions**.
The workflow in `.github/workflows/deploy-pages.yml` checks, builds and deploys
the `build` directory on pushes to `main`, or when started manually in Actions.
It obtains `BASE_PATH` from GitHub Pages, supporting both `/applets` and a custom domain.

To verify the project path locally in PowerShell:

```powershell
npm run check
$env:BASE_PATH = '/applets'
npm run build
npm run preview
```

Open the preview URL with `/applets/` appended. Each app is prerendered into
its own directory so direct links and reloads work on GitHub Pages.
