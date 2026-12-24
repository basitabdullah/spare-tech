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

## Monthly sales report email (Cloudinary PDF link + EmailJS)

EmailJS Free plan ignores attachment parameters, so **Send Report** always uploads the compressed PDF to **Cloudinary** (unsigned upload under `sparetech-reports`) and sends only small text/link parameters via [EmailJS](https://www.emailjs.com/):

1. **Cloudinary unsigned upload** (`raw/upload` → `auto/upload` fallback, folder `sparetech-reports`, timestamped `public_id`) using `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET`.
2. **Firebase Storage fallback** (`reports/YYYY-MM/`) if Cloudinary upload fails.
3. **Summary-only EmailJS email** (totals, 35/35/30 allocation, items list + clear warning) if neither upload succeeds.

### Setup steps

1. Create a free EmailJS account at https://www.emailjs.com/.
2. Under **Email Services**, connect your **Gmail** account and copy the **Service ID**.
3. Under **Email Templates**, create a new template:
   - **To Email:** `{{to_email}}`
   - **Subject:** `{{subject}}`
   - **Body:** `{{summary}}` *(includes totals, 35/35/30 profit allocation, item list, and `Download PDF report: {{pdf_url}}`)*
   - **No attachment variable needed.**
   - Save and copy the **Template ID**.
4. Under **Account → General**, copy your **Public Key**.
5. Add these three variables to your local `.env` file (see `.env.example`) and to Vercel Production:

   ```env
   VITE_EMAILJS_SERVICE_ID=your-emailjs-service-id
   VITE_EMAILJS_TEMPLATE_ID=your-emailjs-template-id
   VITE_EMAILJS_PUBLIC_KEY=your-emailjs-public-key
   ```

6. Ensure your Cloudinary unsigned upload preset allows PDF/raw uploads (otherwise reports fall back to Firebase Storage or summary-only email).
7. Restart the dev server (`npm run dev`).
