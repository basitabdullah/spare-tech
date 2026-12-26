# spare-tech

[![Open in Bolt](https://bolt.new/static/open-in-bolt.svg)](https://bolt.new/~/sb1-cunkmjo6)

## Image storage

Product images upload directly from the browser to Cloudinary instead of Firebase Storage.

Add these environment variables before using the product image uploader:

```env
VITE_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-unsigned-upload-preset
```

The upload preset must be configured in Cloudinary as an unsigned preset that accepts image uploads.
If you want uploads grouped into a folder, set that inside the preset itself.

## Daily & monthly sales reports (EmailJS)

Both **Daily Report** and **Monthly Report** send detailed **HTML + plain-text** sales reports directly via [EmailJS](https://www.emailjs.com/) (no PDF attachments or cloud PDF links in emails). Local PDF download remains available via the **Download PDF** button inside **Monthly Report**.

### Setup steps

1. Create a free EmailJS account at https://www.emailjs.com/.
2. Under **Email Services**, connect your **Gmail** account and copy the **Service ID**.
3. Under **Email Templates**, configure your template:
   - **To Email:** `{{to_email}}`
   - **Subject:** `{{subject}}`
   - **From Name:** `SpareTech`
   - **Body (recommended — branded HTML):** paste `{{{message}}}` (triple braces — see [docs/emailjs-template.html](docs/emailjs-template.html)) to render the styled KPI cards, 35/35/30 allocation table, and 6-column items table with totals row.
   - **Body (plain-text fallback):** `{{summary}}` carries the formatted plain-text version.
   - Save and copy the **Template ID**.
4. Under **Account → General**, copy your **Public Key**.
5. Add these three variables to your local `.env` file (see `.env.example`) and to Vercel Production:

   ```env
   VITE_EMAILJS_SERVICE_ID=your-emailjs-service-id
   VITE_EMAILJS_TEMPLATE_ID=your-emailjs-template-id
   VITE_EMAILJS_PUBLIC_KEY=your-emailjs-public-key
   ```

6. Restart the dev server (`npm run dev`).
