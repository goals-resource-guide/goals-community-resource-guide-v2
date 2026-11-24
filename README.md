# GOALS Community Resource Guide

## Add a resource

1. Sign in to Google Drive with the account GOALS uses to maintain its directory. Open **GOALS Community Resources**. Use the original spreadsheet, which has an editable toolbar.
2. Open the published resource tab. Its first row has the following nine column headings. Add your program beneath the existing rows and leave the header in place.

   | Name | Category | County | City | Address | Phone | Website | Details | Active |
   | --- | --- | --- | --- | --- | --- | --- | --- | --- |
   | Program name | One service category | County served | City | Street address or intake instructions | Public phone | Full provider URL | Service offered, who can use it, and how to apply | TRUE |

3. Use one row per county. If one program serves Pierce and King, enter one row for Pierce County and another for King County. Choose a specific category such as **Food banks**, **Diapers**, **Rent assistance**, **Job training**, or **IDs & documents** so clients can filter directly for it. The six GOALS service counties are Pierce, King, Snohomish, Whatcom, Skagit, and Grant.
4. Set **Active** to **TRUE** when the listing is ready for clients. A checkbox works. Set it to **FALSE** to hide the row. To correct a phone number, description, or website, edit the existing row.
5. After Google publishes the change, open the guide and select **Refresh listings**. Look for **Updated from Google Sheets** and search for the program name. Open **Resource Chat** and ask for the program to check the same row there.

The site checks the sheet at page load and every five minutes while the tab is visible. Google may take a few minutes to publish an edit. If an edit never appears, open **File → Share → Publish to web → Published content & settings** in the original spreadsheet and check that automatic republishing is enabled for the directory tab. The guide keeps the last successful list on the device and displays its date if a refresh fails.

The importer also accepts your nine-column format **Program, Category, County, City, Address/Intake, Phone, URL, Description, Verified**. When a sheet has both **Active** and **Verified**, both must be true. The current GOALS sheet already has the required headers. When pasting new batches, paste data rows only. An optional **Listing ID** column can hold a unique, permanent value per new row if staff need links to survive a future program rename, category change, or move. Each county row needs its own value.

[Find the spreadsheet in Google Drive](https://drive.google.com/drive/search?q=GOALS%20Community%20Resources) · [Google’s publishing instructions](https://support.google.com/docs/answer/183965)

## Try the revised project

To preview the source in AI Studio, open a new Build app. In the Code view, open the file explorer’s **+** menu and choose **Upload Zip file** if available. Select this project archive and open the preview. You can also put the source files in GitHub and use **Import from GitHub** from the **+** menu in AI Studio Build. A preview lets staff check the changes before publishing them to the public site.

The included **dist/** folder is the built version for a static host such as GitHub Pages. Serve the contents together, including **assets/**, from your site’s publishing directory. The paths support sites hosted under a repository name. The source code works on a Node host or in AI Studio.

[Google AI Studio Build documentation](https://aistudio.google.com/docs/aistudio-build-mode)

## Chat behavior

Chat uses the list currently shown in the directory. It understands common English and Spanish requests, remembers the service when a visitor adds a county, and quotes source text for questions about hours, intake, and eligibility. “Show more” returns additional matching listings. Type **local only** to exclude broad regional and statewide results. A program name, provider phone number, or eligibility answer comes from a listing. The directory cannot confirm real-time availability.

On a Node host, an optional Gemini model can interpret unfamiliar wording as search criteria. Most searches run in the browser. The catalog supplies the contact information and program descriptions. On static hosting, or if Gemini is unavailable, local chat still works.

## Run the source locally

Use Node.js 22.12 or later. Start the development server from the project folder.

```sh
npm ci
npm run dev
```

Open **http://localhost:3000**. The following commands check and build the production app, then start it.

```sh
npm test
npm run lint
npm run build
npm start
```

Configure **GEMINI_API_KEY** only in server-side secrets or in **.env.local** to enable optional language interpretation. **GEMINI_MODEL** overrides the default model. If GOALS moves its listings to a different sheet, set **VITE_RESOURCE_CSV_URL** to the new published CSV address during build and on the Node host, then rebuild once. Routine spreadsheet edits do not require rebuilding.
