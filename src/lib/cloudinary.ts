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

export interface CloudinaryPdfUploadResult {
  url: string;
  publicId: string;
  resourceType: 'raw' | 'auto';
}

export async function uploadPdfToCloudinary(
  blob: Blob,
  filename: string
): Promise<CloudinaryPdfUploadResult> {
  if (!cloudName) {
    throw new Error('Missing VITE_CLOUDINARY_CLOUD_NAME.');
  }

  if (!uploadPreset) {
    throw new Error('Missing VITE_CLOUDINARY_UPLOAD_PRESET.');
  }

  const baseName = filename.replace(/\.pdf$/i, '').replace(/[^A-Za-z0-9_-]/g, '-');
  const timestamp = Date.now();
  const publicId = `${baseName}-${timestamp}`;
  const folder = 'sparetech-reports';

  const attemptUpload = async (
    resourceType: 'raw' | 'auto',
    includeFolderAndPublicId: boolean
  ): Promise<CloudinaryPdfUploadResult> => {
    const formData = new FormData();
    formData.append('file', blob, `${publicId}.pdf`);
    formData.append('upload_preset', uploadPreset);
    if (includeFolderAndPublicId) {
      formData.append('folder', folder);
      formData.append('public_id', publicId);
    }

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      let detail = errorBody;
      try {
        const parsed = JSON.parse(errorBody) as { error?: { message?: string } };
        if (parsed?.error?.message) {
          detail = parsed.error.message;
        }
      } catch {
        // keep raw text
      }
      throw new Error(`Cloudinary ${resourceType}/upload failed (${response.status}): ${detail}`);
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
      resourceType,
    };
  };

  // Try raw upload first (best for PDF download links), then auto, then preset-default folder/id if preset forbids overrides.
  const errors: string[] = [];
  const attempts: Array<['raw' | 'auto', boolean]> = [
    ['raw', true],
    ['auto', true],
    ['raw', false],
    ['auto', false],
  ];

  for (const [resourceType, withOverrides] of attempts) {
    try {
      return await attemptUpload(resourceType, withOverrides);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(message);

      // If the preset explicitly rejects PDF/file format, no point retrying redundant overrides.
      const lower = message.toLowerCase();
      if (
        !withOverrides &&
        (lower.includes('not allowed') || lower.includes('unsupported') || lower.includes('format'))
      ) {
        break;
      }
    }
  }

  throw new Error(errors[errors.length - 1] || 'Cloudinary PDF upload failed.');
}
