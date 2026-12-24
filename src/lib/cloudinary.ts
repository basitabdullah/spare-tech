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
  downloadUrl: string;
  inlineUrl: string;
  publicId: string;
  resourceType: 'raw' | 'image' | 'auto';
  contentType?: string;
  deliveryMode: 'inline-pdf' | 'attachment-download';
}

function normalizePdfUrls(secureUrl: string, filename: string): {
  inlineUrl: string;
  attachmentUrl: string;
} {
  let cleanUrl = secureUrl;

  if (cleanUrl.includes('/image/upload/')) {
    if (!/\.pdf(\?|$)/i.test(cleanUrl)) {
      cleanUrl = `${cleanUrl}.pdf`;
    }
    const safeName = filename.replace(/\.pdf$/i, '').replace(/[^A-Za-z0-9_-]/g, '-');
    const attachmentUrl = cleanUrl.includes('/upload/fl_attachment')
      ? cleanUrl
      : cleanUrl.replace('/image/upload/', `/image/upload/fl_attachment:${safeName}/`);
    return { inlineUrl: cleanUrl, attachmentUrl };
  }

  // Raw uploads keep their literal public_id (with .pdf extension set on upload).
  // Do NOT inject fl_attachment on raw URLs as Cloudinary treats raw transformations inconsistently on iOS Safari.
  return { inlineUrl: cleanUrl, attachmentUrl: cleanUrl };
}

async function probePdfUrl(
  url: string
): Promise<{ ok: boolean; status: number; contentType: string; cldError: string }> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    return {
      ok: response.ok,
      status: response.status,
      contentType: (response.headers.get('content-type') || '').toLowerCase(),
      cldError: response.headers.get('x-cld-error') || '',
    };
  } catch {
    // Network/CORS failure on HEAD probe: treat as unknown (caller keeps the URL without blocking).
    return { ok: true, status: 0, contentType: '', cldError: '' };
  }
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
  const basePublicId = `${baseName}-${timestamp}`;
  const pdfFilename = `${basePublicId}.pdf`;
  const folder = 'sparetech-reports';
  const pdfBlob =
    blob.type === 'application/pdf'
      ? blob
      : new Blob([blob], { type: 'application/pdf' });

  const attemptUpload = async (
    resourceType: 'image' | 'auto' | 'raw',
    includeFolderAndPublicId: boolean
  ): Promise<CloudinaryPdfUploadResult> => {
    const formData = new FormData();
    formData.append('file', pdfBlob, pdfFilename);
    formData.append('upload_preset', uploadPreset);
    if (includeFolderAndPublicId) {
      formData.append('folder', folder);
      // raw/upload stores public_id verbatim so it MUST include .pdf;
      // image/auto uploads assign format=pdf automatically.
      formData.append('public_id', resourceType === 'raw' ? pdfFilename : basePublicId);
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
      resource_type?: 'raw' | 'image' | 'auto';
    };

    if (!payload.secure_url || !payload.public_id) {
      throw new Error('Cloudinary upload response was missing secure_url.');
    }

    const { inlineUrl, attachmentUrl } = normalizePdfUrls(payload.secure_url, pdfFilename);
    const resolvedType = payload.resource_type ?? resourceType;

    // Prefer inline URL if HEAD confirms 200 OK + application/pdf (opens natively in iPhone Safari);
    // otherwise fall back to fl_attachment download URL on image uploads.
    const inlineProbe = await probePdfUrl(inlineUrl);

    if (inlineProbe.status === 401 || inlineProbe.status === 403) {
      const reason =
        inlineProbe.cldError ||
        'PDF delivery is blocked by Cloudinary security settings. Enable "Allow delivery of PDF and ZIP files" in Cloudinary Console > Settings > Security.';
      throw new Error(`Cloudinary PDF delivery blocked (${inlineProbe.status}): ${reason}`);
    }

    if (
      inlineProbe.ok &&
      (inlineProbe.status === 0 || inlineProbe.contentType.includes('application/pdf'))
    ) {
      return {
        url: inlineUrl,
        inlineUrl,
        downloadUrl: inlineUrl,
        publicId: payload.public_id,
        resourceType: resolvedType,
        contentType: inlineProbe.contentType || undefined,
        deliveryMode: 'inline-pdf',
      };
    }

    // Inline did not confirm application/pdf — probe fl_attachment fallback (image URLs).
    if (attachmentUrl !== inlineUrl) {
      const attProbe = await probePdfUrl(attachmentUrl);
      if (attProbe.ok) {
        return {
          url: attachmentUrl,
          inlineUrl,
          downloadUrl: attachmentUrl,
          publicId: payload.public_id,
          resourceType: resolvedType,
          contentType: attProbe.contentType || undefined,
          deliveryMode: 'attachment-download',
        };
      }
    }

    // If raw/upload returned non-PDF content-type, let outer loop try next resource type.
    if (resourceType === 'raw' && inlineProbe.contentType && !inlineProbe.contentType.includes('application/pdf')) {
      throw new Error(
        `Cloudinary raw PDF returned unexpected Content-Type: ${inlineProbe.contentType}`
      );
    }

    return {
      url: attachmentUrl,
      inlineUrl,
      downloadUrl: attachmentUrl,
      publicId: payload.public_id,
      resourceType: resolvedType,
      contentType: inlineProbe.contentType || undefined,
      deliveryMode: attachmentUrl !== inlineUrl ? 'attachment-download' : 'inline-pdf',
    };
  };

  // Prefer auto/image first (Cloudinary serves proper Content-Type: application/pdf and supports fl_attachment
  // fallback on mobile/iOS Safari), then raw (explicit .pdf extension).
  const errors: string[] = [];
  const attempts: Array<['image' | 'auto' | 'raw', boolean]> = [
    ['auto', true],
    ['raw', true],
    ['auto', false],
    ['raw', false],
  ];

  for (const [resourceType, withOverrides] of attempts) {
    try {
      return await attemptUpload(resourceType, withOverrides);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(message);

      const lower = message.toLowerCase();
      if (lower.includes('delivery blocked') || lower.includes('allow delivery of pdf')) {
        break;
      }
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
