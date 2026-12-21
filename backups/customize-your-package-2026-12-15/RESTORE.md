# Old /customize-your-package page

Moved here on 2026-12-15 when the page was rebuilt as the CRM-priced trip builder.
It read the CRM's `/api/website/packages` API, which the CRM removed on 2026-09-28,
so its itinerary and hotel parts could no longer load.

To restore it, stop the dev server, then:

```powershell
Remove-Item -Recurse -Force "src/app/(marketing)/customize-your-package"
Copy-Item -Recurse "backups/customize-your-package-2026-12-15" "src/app/(marketing)/customize-your-package"
Remove-Item "src/app/(marketing)/customize-your-package/RESTORE.md"
```

and remove `'/customize-your-package'` from `OWN_CHROME_PATHS` in `src/components/site/chrome-routes.ts`.
Clear `.next` before starting the dev server again.
