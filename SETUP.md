# ArchiveNoesis owner setup

**Start here** · Windows, GitHub Pages and Cloudflare Workers

Run `node preview.mjs` and open http://127.0.0.1:8000/admin.html#demo to try the editor locally. Changes stay in this browser. The demo cannot publish to GitHub. The steps below connect the real editor.

## 1. Choose the hosting layout

Use GitHub Pages for the public library and a Cloudflare Worker for owner sign-in and editing. Readers can use the public library without an account. GitHub holds the catalog, covers and revision history. Firebase Authentication supports GitHub too, but it would still need a trusted write service to commit to this repository. Consider Firebase if you later want many student accounts and synchronized personal data.

Extract **ArchiveNoesis-Project.zip** into a folder such as `C:\ArchiveNoesis`. Open that folder in File Explorer. You should see these items together.

| Item | Purpose |
|---|---|
| .github/workflows/pages.yml | Publishes the site on pushes to main |
| dist | Files for the public GitHub Pages site, including art and library.json |
| backend | Owner API and mock tests, deployed separately to Cloudflare |
| wrangler.jsonc | Cloudflare deployment settings and the allowed numeric GitHub ID |
| SETUP.md | This guide |

The code targets the GitHub user **archivenoesis**, numeric ID **367373196**, and the repository **archivenoesis.github.io** on branch **main**. Sign in to that account. If your account or target differs, change the configuration and URLs in the source before deploying.

## 2. Create the public library repository

1. Go to [GitHub New repository](https://github.com/new). Select **archivenoesis**, name the public repository **archivenoesis.github.io**, and initialize it with a README. If the repository already exists, use it and back up its files first.
2. Install [GitHub Desktop](https://desktop.github.com/), sign in, then use **File → Clone repository**. Clone the landing-page repo into a separate folder, such as `C:\GitHub\archivenoesis.github.io`. Confirm the current branch is **main**.
3. Fetch and pull the latest main branch. In the repository’s **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. The [Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) will publish only `dist/` at the site root. All committed files are visible in a public repository.
4. Extract the **entire project** into the clone. Make sure `.github/workflows/pages.yml`, `.gitignore`, `backend/`, `dist/` and `wrangler.jsonc` sit directly inside the clone, without an extra enclosing folder. Keep the clone’s .git folder. Never commit local secrets or node_modules.
5. **If the site already exists**, preserve its current catalog, Worker address and uploads. For a former root-level site, copy the live `library.json`, `config.js`, `covers/` and any custom `CNAME` into `dist/` before committing. If already using dist, keep those live files when extracting. Pause dashboard edits during migration and redeploy the updated Worker before resuming. Older root-level revisions remain available in History.
6. In GitHub Desktop, review the changes, choose **Commit to main** and **Push origin**. Check **Actions → Publish ArchiveNoesis**. If the workflow was pushed before enabling Pages, use **Run workflow** on main after selecting GitHub Actions.
7. Wait for the Pages deployment to succeed. Open [the public site](https://archivenoesis.github.io/) and [the catalog](https://archivenoesis.github.io/library.json). A new catalog should show `{"entries":[]}`. The five original courses come from automatic discovery and bundled defaults.

## 3. Create the Cloudflare Worker

1. Create or sign in to a [Cloudflare account](https://dash.cloudflare.com/). Install [Node.js 24 LTS](https://nodejs.org/) with npm. Open a new Windows Terminal or PowerShell window.
2. Change to the extracted project folder containing wrangler.jsonc. Adjust this command if you extracted elsewhere.

```powershell
Set-Location "C:\ArchiveNoesis"
node --version
node backend/test.mjs
npx.cmd --yes wrangler@4 login
npx.cmd --yes wrangler@4 deploy
```

3. Authorize Wrangler in the browser. Choose the desired Cloudflare account if asked. If workers.dev is not configured, follow the subdomain prompt in Workers & Pages, then rerun the deploy command.
4. Copy the exact production URL printed by the deploy command. In this guide, `https://archivenoesis-owner.YOUR-SUBDOMAIN.workers.dev` is only an example. Use your real URL everywhere.
5. Visit that URL followed by `/api/session`. Before adding secrets, expect `{"ready":false}`. A Worker that already has this name may be updated by deploy. If you use the name for another project, choose a new unique name in wrangler.jsonc first.

## 4. Register GitHub login

1. Open [New OAuth App](https://github.com/settings/applications/new) under the archivenoesis account. This project uses an OAuth App.
2. Enter the following values. Replace the example host with your deployed Worker host.

| GitHub setting | Value |
|---|---|
| Application name | ArchiveNoesis Owner |
| Homepage URL | https://archivenoesis.github.io/ |
| Authorization callback URL | https://archivenoesis-owner.YOUR-SUBDOMAIN.workers.dev/auth/callback |
| Device Flow | Leave disabled |

3. Select **Register application**. Copy the **Client ID**. Choose **Generate a new client secret** and save the secret privately. The callback ends in `/auth/callback` with no extra slash.
4. The Worker checks the signed-in account's numeric ID after GitHub authorization. It requests no repository write scope during login. The next step creates a separate narrow publishing credential.

## 5. Limit publishing access

Open [Fine-grained personal access tokens](https://github.com/settings/personal-access-tokens/new) on the archivenoesis account.

1. Name the token **ArchiveNoesis catalog writer**. Choose an expiry date and set a renewal reminder.
2. Set resource owner to **archivenoesis**. Select **Only select repositories** and choose **archivenoesis.github.io** alone.
3. Under repository permissions, grant **Contents → Read and write**. Keep the automatically required metadata access. No workflow or administration permissions are needed.
4. Generate the token and store it privately. This permission can write repository contents beyond the catalog. The supplied Worker limits its write routes to dist/library.json and hashed files under dist/covers/. Protect the token accordingly.
5. Direct commits to main must be allowed for the publishing identity. If you require pull requests, keep the protection in place and adapt the publishing workflow before using this editor.

## 6. Add the three Worker secrets

From the same project folder run these commands, one at a time. Each command asks for its value interactively. Paste the matching value only at that prompt.

```powershell
npx.cmd --yes wrangler@4 secret put GITHUB_CLIENT_ID
npx.cmd --yes wrangler@4 secret put GITHUB_CLIENT_SECRET
npx.cmd --yes wrangler@4 secret put GITHUB_WRITE_TOKEN
```

Use the OAuth Client ID, OAuth client secret, then fine-grained token, in that order. Never put secret values in config.js, wrangler.jsonc, source control, screenshots or chat. Each secret update deploys a Worker version. Reload `/api/session` on the Worker. Before login, expect ready to be true and owner to be false.

## 7. Connect the public owner button

1. Open `dist/config.js` with a text editor. Set the public Worker address between the quotes. Use your exact HTTPS origin, without a trailing slash, path or credentials.

```javascript
const ownerURL = 'https://archivenoesis-owner.YOUR-SUBDOMAIN.workers.dev'
```

2. Commit `dist/config.js` and push to main. GitHub Actions publishes it as `/config.js`.
3. When Pages finishes, select **Owner dashboard** in the public site footer. Alternatively, open your Worker address followed by `/admin.html`. Select **Sign in with GitHub** and authorize the app as archivenoesis. The session lasts one hour. Use **Sign out** when finished.
4. If you update the editor source later, deploy the Worker again from your project folder. Ordinary catalog edits need no Wrangler deployment.

## 8. Publish a first edit

1. Select an existing course and change its description. Check the live card preview. Use **Test destination** to check the HTTPS link.
2. Select **Apply to draft**. Repeat for any other cards. Draft edits are in memory until you publish. Reloading or leaving discards unpublished changes.
3. Click **Publish changes** and confirm. Check that a commit appeared on main in the landing-page repository. Wait for the Pages build, then reload the public library in another browser.
4. Try **+ Add link** to add an independent HTTPS resource with its own title, code, category and cover. Set a custom destination on a discovered course to change where its main card opens. Its separate Source link still leads to the repo.
5. Use **History** to load one of the last 30 catalog commits as a draft. Review and publish it to restore those overrides. This does not roll back source files, uploaded images, or GitHub repository discovery.

## Set up private links

1. Open the [owner dashboard](https://archivenoesis-owner.archivenoesis-library.workers.dev/admin.html) and sign in with GitHub. Select **Private links** beside History. This opens a separate owner page. The public **+ Add link** button still saves to GitHub.
2. Set and confirm a unique shared password of 12 to 256 characters. Share it privately with readers. Until you set it, the collection stays locked. You can replace it from **Change shared password** without knowing the old one.
3. Enter a title, an HTTPS destination and an optional description. Choose **Add private link**. Edits and removals take effect for new unlocks immediately, without publishing the public catalog. A conflict means another change was saved first. Reload and review the collection.
4. Readers select **Private** in Lite or **Private links** in the Full directory. After unlocking, use **Lock now** on shared devices. The reader list clears on refresh, when leaving, or after 15 minutes. Open tabs and copied destinations remain usable. Password changes apply to future unlocks.

Only the list is protected. Put access controls on sensitive destinations too. Hiding or removing a previously published URL cannot erase GitHub history. Do not paste passwords into links.

Private titles, descriptions, URLs and a salted password verifier are stored in a SQLite-backed Durable Object on the owner Worker. Keep the Worker name, existing migration and PRIVATE_LINKS binding when redeploying. PRIVATE_LIMIT throttles unlock attempts. Never copy private content to dist, the public catalog, demo data or commits. Run `node backend/test.mjs`, `node test-private.mjs` and `node test-owner.mjs` before deploying. The browser tests use Chrome and playwright-core.

## Choose a category and 3D bookshelf

1. Open a subject and choose **Category** or select **+ New category** and enter a name. Select **Apply to draft** to make that name available to other subjects. A custom category stays in the menu while a subject or link uses it.
2. For a GitHub subject, leave **3D bookshelf** on **Automatic** or choose a numbered case under a room and floor. Check the location below the menu. For example, **29A** means case 29, side A. The side, row and position follow title order and can change when books are added.
3. Each case holds one category and up to 54 books. Choosing a case reserves a place for this subject. Automatic books in that category fill available places there first. Other automatic categories can move. To move a book to a case reserved by a different category, release the existing assignments there first by choosing **Automatic** and applying each edit.
4. Select **Apply to draft**, then **Publish changes**. Check the category filter in Lite and the numbered case in the Full directory. Independent links use categories and appear in the directory and search without a physical bookshelf.

When installing this editor update, publish the updated public site and redeploy the owner Worker. Both need the shared `dist/shelves.js` module. Ordinary category and shelf edits then use the existing catalog publishing flow.

## Editing rules and limits

- **Discovery** reads public repositories on page load, caching results for five minutes. Use **Refresh repositories** in the editor to bypass that cache. GitHub rate limits or network failures can delay new subjects. The catalog skips the landing-page repository and .github.
- **Overrides** are stored separately from discovered values. Reset to GitHub removes an override. The five original cards use curated defaults. Deleting or renaming a repo can leave its old override inactive. Manual links are independent.
- **Visibility** is a display setting. Hidden entries, their destinations, and earlier revisions can still be read in the public repository. Never store confidential material.
- **Ordering** puts featured subjects first, then sorts by ascending order number and course code. The default order is 500. Use 10, 20 and 30 to leave gaps.
- **Covers** include 134 built-in choices. Custom JPG, PNG and WebP images up to 5 MB are converted to square WebP in the browser. Applying a draft with a custom image commits the image publicly after confirmation, even before catalog publication. It may take a Pages rebuild to appear. The published catalog has a 900 KB size guard and a 3,000-entry limit for custom entries and overrides. Unedited detected repos do not count toward that limit.
- **Maintenance** requires pulling the latest public repository before making source updates. Preserve dist/library.json, dist/config.js and dist/covers/. Never copy the starter library.json over a live catalog.

## Troubleshooting

| Symptom | Check |
|---|---|
| Public 404 | Confirm the spelling of archivenoesis.github.io, branch main and dist/index.html and the GitHub Actions source. Review Pages deployment logs. |
| Only local demo appears | Open /admin.html on the deployed Worker. Check /api/session and your public config.js. |
| Login expired or callback error | Use the exact Worker origin and callback path, enable cookies, then start sign-in again. Verify the OAuth ID and secret belong to the same app. |
| Owner rejected | Check which GitHub account authorized the login. Only numeric ID 367373196 is accepted. |
| GitHub error 401, 403 or 404 | Check token expiry, selected repo, Contents permission, branch rules and dist/library.json on main. Rotate with the secret put command for GITHUB_WRITE_TOKEN. |
| Save conflict | Another edit changed the catalog. Copy unsaved text somewhere safe, reload, reapply the edits and publish. |
| Session ended | Sign in again. If secrets leak, revoke the exposed credentials immediately and replace them on Cloudflare. Rotating the OAuth secret also invalidates existing signed sessions. |

## Official references

[GitHub Pages publication](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [GitHub OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) · [Web authorization flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) · [Fine-grained tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) · [Repository contents](https://docs.github.com/en/rest/repos/contents) · [Workers setup](https://developers.cloudflare.com/workers/get-started/guide/) · [Workers secrets](https://developers.cloudflare.com/workers/configuration/secrets/) · [Firebase GitHub sign-in](https://firebase.google.com/docs/auth/web/github-auth)
