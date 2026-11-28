# Citation Detective

An interactive, anonymous student exercise: select a thesis, obtain five citations from an AI model, verify every source, and view the aggregated results from the last three months.

## Run the site

The site is static and works on GitHub Pages or any FTP server. For a local preview, run:

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080/`.

## Connect Google Sheets

1. Create a blank Google Sheet.
2. Choose **Extensions → Apps Script**.
3. Paste the contents of `apps-script/Code.gs` and save it.
4. Choose **Deploy → New deployment → Web app**.
5. Set “Execute as” to yourself and “Who has access” to “Anyone”, then deploy.
6. Copy the URL ending in `/exec` and paste it into `config.js` as `appsScriptUrl`.

The `Responses` sheet and its headers will be created automatically on the first read or submission.

## GitHub Pages

In the repository settings, choose **Pages → Deploy from a branch**, select the `main` branch and `/ (root)` folder. The student exercise starts at `index.html`; the standalone dashboard is `dashboard.html`.

## Thesis bank

Edit `questions.js` to change the thesis statements. The site randomly selects five statements on every fresh page load.

## Privacy

The form does not collect names, email addresses, or student identifiers. Google Apps Script stores only the timestamp, selected thesis, AI model, optional verification tool, completion time, citations, and verdicts.
