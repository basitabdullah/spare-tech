# spare-tech

[![Open in Bolt](https://bolt.new/static/open-in-bolt.svg)](https://bolt.new/~/sb1-cunkmjo6)

## Image storage

Product images now upload directly from the browser to Cloudinary instead of Firebase Storage.

Add these environment variables before using the product image uploader:

```env
VITE_CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-unsigned-upload-preset
```

The upload preset must be configured in Cloudinary as an unsigned preset that accepts image uploads.
If you want uploads grouped into a folder, set that inside the preset itself.

## Monthly sales report email (EmailJS + fallback chain)

The **Send Report** modal uses [EmailJS](https://www.emailjs.com/) with an automatic 4-tier delivery chain so payloads always stay under EmailJS's 50 KB template variables limit:

1. **Inline compressed PDF attachment** (single `attachment` param) when base64 length `< 40,000` chars.
2. **Firebase Storage upload** (`reports/YYYY-MM/`) with download URL inside `{{summary}}` and `{{pdf_url}}` (if Storage is enabled and rules published).
3. **Cloudinary unsigned upload** (`auto/upload`) using `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` for a PDF link.
4. **Summary-only email** with totals, profit allocations, and concise item list (plus **Download PDF** / **Open Mail Draft** fallbacks).

### Setup steps

1. Create a free EmailJS account at https://www.emailjs.com/.
2. Under **Email Services**, connect your **Gmail** account and copy the **Service ID**.
3. Under **Email Templates**, create a new template:
   - **To Email:** `{{to_email}}`
   - **Subject:** `{{subject}}`
   - **Body:** `{{summary}}`
   - **Optional Attachment:** variable parameter `attachment` with filename `{{filename}}` (if your plan supports attachments).
   - Save and copy the **Template ID**.
4. Under **Account → General**, copy your **Public Key**.
5. Add these three variables to your local `.env` file (see `.env.example`) and to your hosting environment (e.g., Vercel Production):

   ```env
   VITE_EMAILJS_SERVICE_ID=your-emailjs-service-id
   VITE_EMAILJS_TEMPLATE_ID=your-emailjs-template-id
   VITE_EMAILJS_PUBLIC_KEY=your-emailjs-public-key
   ```

6. *(Optional, for large reports)* Enable **Firebase Storage** in Firebase Console and publish `storage.rules` allowing admin writes under `/reports/{allPaths=**}`.
7. Restart the dev server (`npm run dev`).
