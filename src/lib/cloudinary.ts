const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();

function getUploadEndpoint() {
  if (!cloudName) {
    throw new Error('Missing VITE_CLOUDINARY_CLOUD_NAME.');
  }

  if (!uploadPreset) {
    throw new Error('Missing VITE_CLOUDINARY_UPLOAD_PRESET.');
  }

  return `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
}

export interface CloudinaryUploadResult {
  image: string;
  imagePublicId: string;
  imageAssetId: string;
}

export async function uploadImageToCloudinary(file: File): Promise<CloudinaryUploadResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset ?? '');

  const response = await fetch(getUploadEndpoint(), {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Cloudinary upload failed: ${response.status} ${errorBody}`);
  }

  const payload = (await response.json()) as {
    asset_id?: string;
    public_id?: string;
    secure_url?: string;
  };

  if (!payload.secure_url || !payload.public_id || !payload.asset_id) {
    throw new Error('Cloudinary upload response was missing required fields.');
  }

  return {
    image: payload.secure_url,
    imagePublicId: payload.public_id,
    imageAssetId: payload.asset_id,
  };
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(cloudName && uploadPreset);
}

export async function uploadPdfToCloudinary(
  blob: Blob,
  filename: string
): Promise<{ url: string; publicId: string }> {
  if (!cloudName) {
    throw new Error('Missing VITE_CLOUDINARY_CLOUD_NAME.');
  }

  if (!uploadPreset) {
    throw new Error('Missing VITE_CLOUDINARY_UPLOAD_PRESET.');
  }

  const formData = new FormData();
  formData.append('file', blob, filename);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Cloudinary PDF upload failed: ${response.status} ${errorBody}`);
  }

  const payload = (await response.json()) as {
    public_id?: string;
    secure_url?: string;
  };

  if (!payload.secure_url || !payload.public_id) {
    throw new Error('Cloudinary upload response was missing secure_url.');
  }

  return {
    url: payload.secure_url,
    publicId: payload.public_id,
  };
}
