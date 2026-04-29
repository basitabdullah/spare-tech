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
