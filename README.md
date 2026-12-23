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

## Monthly sales report email (EmailJS)

The **Send Report** modal sends monthly PDF sales reports directly from the browser using [EmailJS](https://www.emailjs.com/), with **Download PDF** + **Open Mail Draft** (`mailto:`) available as a manual fallback if EmailJS is not configured yet.

### Setup steps

1. Create a free EmailJS account at https://www.emailjs.com/.
2. Under **Email Services**, connect your **Gmail** account and copy the **Service ID**.
3. Under **Email Templates**, create a new template:
   - **To Email:** `{{to_email}}`
   - **Subject:** `{{subject}}`
   - **Body:** `{{summary}}`
   - **Attachment:** Add a variable attachment configured with parameter name `attachment` (or `attachment_base64`) and filename `{{filename}}`.
   - Save and copy the **Template ID**.
4. Under **Account → General**, copy your **Public Key**.
5. Add these three variables to your local `.env` file (see `.env.example`):

   ```env
   VITE_EMAILJS_SERVICE_ID=your-emailjs-service-id
   VITE_EMAILJS_TEMPLATE_ID=your-emailjs-template-id
   VITE_EMAILJS_PUBLIC_KEY=your-emailjs-public-key
   ```

6. Restart the dev server (`npm run dev`).

> **Plan limits note:** EmailJS free plans enforce monthly email request quotas and restrictions on dynamic/file attachments and attachment sizes. Check your EmailJS account dashboard for your plan's current limits; if a PDF attachment is rejected by your plan, use the **Download PDF** + **Open Mail Draft** fallback to attach the report manually.
