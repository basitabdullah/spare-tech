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

## Monthly sales report email (EmailJS + Firebase Storage link)

The **Send Report** modal generates a compressed PDF, uploads it to Firebase Storage under `reports/YYYY-MM/`, and sends the compact summary plus download link through [EmailJS](https://www.emailjs.com/) so it stays well within EmailJS's 50 KB variables limit. **Download PDF** + **Open Mail Draft** (`mailto:`) remain available as a fallback.

### Setup steps

1. Create a free EmailJS account at https://www.emailjs.com/.
2. Under **Email Services**, connect your **Gmail** account and copy the **Service ID**.
3. Under **Email Templates**, create a new template:
   - **To Email:** `{{to_email}}`
   - **Subject:** `{{subject}}`
   - **Body:** `{{summary}}` *(already includes totals, profit allocations, and `Download PDF report: {{pdf_url}}`)*
   - **No attachment variable is needed.**
   - Save and copy the **Template ID**.
4. Under **Account → General**, copy your **Public Key**.
5. Add these three variables to your local `.env` file (see `.env.example`) and to your hosting environment (e.g., Vercel Production):

   ```env
   VITE_EMAILJS_SERVICE_ID=your-emailjs-service-id
   VITE_EMAILJS_TEMPLATE_ID=your-emailjs-template-id
   VITE_EMAILJS_PUBLIC_KEY=your-emailjs-public-key
   ```

6. Ensure **Firebase Storage** is enabled for your project with `VITE_FIREBASE_STORAGE_BUCKET` set, and publish the updated `storage.rules` allowing admin writes to `/reports/{allPaths=**}` (`allow read: if true; allow write: if isAdmin();`).
7. Restart the dev server (`npm run dev`).

> **Plan limits note:** EmailJS free plans enforce monthly email request quotas and a 50 KB template variables limit. Because reports are uploaded to Firebase Storage and emailed as links instead of base64 attachments, template payloads stay tiny. Check your EmailJS dashboard for your plan's current quotas.
