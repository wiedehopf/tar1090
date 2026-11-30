# Modern interface development and preview

Classic is the default on every host. Modern is enabled explicitly through
Display settings -> Interface appearance, or with `?interface=modern` in the URL.
A saved browser choice is honored; switching back restores Classic styling.
The existing settings gear remains available in Classic. Modern uses a hamburger
in the same toolbar position. There is no separate top banner.

## Behavior

- Light/Dark panels, table and controls share the native dark-mode preference.
- Standard, Positron and Dark basemaps are independent of the interface theme.
  The map controls reuse existing layers, attribution and browser preferences.
- Aircraft table columns, source colors, selection and emergency highlights remain
  visible. Empty cells have a visual dash; valid zero values are preserved.
- Modern aircraft silhouettes retain native type mappings, dimensions, headings
  and altitude colors. Specialist symbols retain their original artwork.
- Aircraft and track-extension labels share a medium-weight system font with
  white text and a dark outline. No label boxes or borders are added. Fields,
  units, arrows, timestamps, warnings and special track-leg colors are preserved.
  Native label visibility and overlap behavior remain in use.
- Classic uses the original aircraft artwork and label styles. Existing track
  labels are rebuilt when switching interfaces.

There are no new browser runtime dependencies, downloaded fonts or per-aircraft
image requests. New control icons and silhouettes are original SVG artwork.
Existing upstream assets and license notices remain unchanged.

## Upstream development workflow

The project README documents testing a local checkout with `./install.sh test`.
Use a separate test installation for that workflow; it installs files and can
change the selected installation. The optional tools below support additional
local validation without running the installer.

## Read-only loopback preview

Requires Node.js with built-in fetch support. Configure an existing tar1090
base URL explicitly; no receiver address or database revision is assumed.

PowerShell:

```powershell
./Start-Preview.ps1 -Upstream 'http://receiver.example/tar1090/'
./Stop-Preview.ps1
```

Other shells:

```sh
TAR1090_PREVIEW_UPSTREAM=http://receiver.example/tar1090/ node preview-server.mjs
```

Open <http://127.0.0.1:5190/?interface=modern>. For full labels, use
<http://127.0.0.1:5190/?interface=modern&enableLabels&extendedLabels=2>.
The server binds only to loopback, discovers the receiver database version, and
makes GET requests for receiver data/configuration/history and database assets.
It never installs or writes to the receiver. External map tiles require internet.
`TAR1090_PREVIEW_PORT` can select another local port.

## Validation and assets

```sh
node --test tests/*.test.mjs
node build-modern-aircraft.mjs
```

The regression checks cover label text and Classic restoration, Classic-default
appearance selection, static/worker asset references and preview configuration.
The atlas builder checks upstream slot IDs and dimensions, then regenerates
`html/images/modern-aircraft.svg` and the illustrative icon comparison page at
`/aircraft-icons-preview.html`. That page contains symbols, not live observations.

Modern files are included in the native installer's `cachebust.list`. The optional
`build-production.mjs` utility uses that same list to package static assets. Pass
the installed database directory and an empty output directory explicitly:

```sh
node build-production.mjs db-example /path/to/empty-output
```

The package excludes config.js and the comparison page. It does not copy a
receiver database or deploy anything; the existing configuration and matching
database must be retained by whoever installs the package. The native installer
remains the documented installation workflow.
